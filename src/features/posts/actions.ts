"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { conMensaje } from "@/components/form/flash";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { getPlanStatus } from "@/features/plans/queries";
import {
  hasRoom,
  limitMessage,
  planLimitMessage,
} from "@/features/plans/utils";
import {
  addDays,
  cityDate,
  cityWallToIso,
  isCalendarDay,
  localInputToIso,
  weekdayOf,
} from "@/lib/datetime";
import { readField, readFields, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import { ocurrenciaDelDia } from "./agenda";
import {
  POST_IMAGE_MAX_BYTES,
  POST_IMAGE_MIME_TYPES,
  horarioSchema,
  postSchema,
  promotionSchema,
} from "./schemas";
import type { PostSchedule } from "./types";

type Supabase = SupabaseClient<Database>;

const BUCKET = "post-images";

async function isMember(
  supabase: Supabase,
  businessId: string,
): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  const { data } = await supabase
    .from("business_members")
    .select("user_id")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  return Boolean(data);
}

type DatosPromocion = z.infer<typeof promotionSchema>;

/**
 * Convierte el formulario en las columnas de la tabla.
 *
 * Las fechas llegan como hora de pared sin zona y se interpretan en la zona de
 * la ciudad, no en la del servidor. Ver `src/lib/datetime.ts`.
 *
 * Si es una promoción, sus campos se validan **aquí**, antes de escribir nada.
 * Hasta la revisión del 2026-09-25 se validaban después de crear el post: un
 * porcentaje vacío dejaba la publicación creada y sin descuento, y al
 * corregirlo y guardar otra vez, el plan Gratis respondía que la única
 * promoción ya estaba ocupada — por la que había quedado a medias.
 */
function parsePost(formData: FormData) {
  const parsed = postSchema.safeParse({
    type: readField(formData, "type"),
    title: readField(formData, "title"),
    body: readField(formData, "body") || undefined,
    productId: readField(formData, "productId"),
    startsAt: readField(formData, "startsAt"),
    endsAt: readField(formData, "endsAt") || undefined,
    status: readField(formData, "status"),
  });

  // Un formulario abierto antes de que existiera la agenda no manda
  // `schedule`: se guarda como lo que era entonces, varios días.
  const horario = horarioSchema.safeParse({
    schedule: readField(formData, "schedule") || "range",
    occursOn: readField(formData, "occursOn"),
    weekdays: readFields(formData, "weekdays"),
    conHora: readField(formData, "horario") === "hora",
    timeStart: readField(formData, "timeStart"),
    duration: readField(formData, "duration"),
    until: readField(formData, "until"),
  });

  // Los dos a la vez: quien se equivoca en el título y en la hora tiene que
  // enterarse de las dos cosas en un solo envío.
  if (!parsed.success || !horario.success) {
    return {
      errores: {
        ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors),
        ...(horario.success ? {} : z.flattenError(horario.error).fieldErrors),
      } as Record<string, string[]>,
    };
  }

  const startsAt = localInputToIso(parsed.data.startsAt);
  if (!startsAt) {
    return { errores: { startsAt: ["La fecha de publicación no es válida."] } };
  }

  const vigencia = parseVigencia(
    horario.data,
    parsed.data.endsAt,
    startsAt,
    parsed.data.status === "published",
  );
  if ("errores" in vigencia) {
    return { errores: vigencia.errores };
  }

  let promocion: DatosPromocion | null = null;
  if (parsed.data.type === "promotion") {
    const oferta = parsePromotion(formData);
    if (!oferta.success) {
      return {
        errores: z.flattenError(oferta.error).fieldErrors as Record<
          string,
          string[]
        >,
      };
    }
    promocion = oferta.data;
  }

  return {
    promocion,
    valores: {
      type: parsed.data.type,
      title: parsed.data.title,
      body: parsed.data.body ?? null,
      product_id:
        parsed.data.type === "product" ? (parsed.data.productId ?? null) : null,
      starts_at: startsAt,
      status: parsed.data.status,
      ...vigencia.valores,
    },
  };
}

type Vigencia = {
  schedule: PostSchedule;
  occurs_on: string | null;
  weekdays: number[] | null;
  time_start: string | null;
  duration_minutes: number | null;
  ends_at: string | null;
};

/**
 * Cuándo ocurre y hasta cuándo se ve, según la forma elegida (ADR 0030).
 *
 * - **Varios días**: la fecha de fin la escribe el negocio, como siempre.
 * - **Un día**: la fecha de fin es el final de lo que se anuncia. La base de
 *   datos la vuelve a calcular con la misma regla, así que aquí se calcula
 *   para validar y para que el plan cuente bien el hueco.
 * - **Cada semana**: se ve hasta el final del día «hasta», o siempre.
 *
 * Lo que ya pasó se rechaza solo si se va a publicar: guardar como borrador
 * o archivar un evento de la semana pasada tiene que seguir funcionando.
 */
function parseVigencia(
  horario: z.infer<typeof horarioSchema>,
  endsAtLocal: string | undefined,
  startsAt: string,
  publicada: boolean,
): { valores: Vigencia } | { errores: Record<string, string[]> } {
  const ahora = Date.now();
  const sinAgenda = {
    occurs_on: null,
    weekdays: null,
    time_start: null,
    duration_minutes: null,
  };

  if (horario.schedule === "range") {
    let endsAt: string | null = null;
    if (endsAtLocal) {
      endsAt = localInputToIso(endsAtLocal);
      if (!endsAt) {
        return { errores: { endsAt: ["La fecha de fin no es válida."] } };
      }
      if (new Date(endsAt) <= new Date(startsAt)) {
        return {
          errores: {
            endsAt: ["La fecha de fin debe ser posterior a la publicación."],
          },
        };
      }
    }
    return { valores: { schedule: "range", ...sinAgenda, ends_at: endsAt } };
  }

  const hora = horario.conHora
    ? {
        time_start: horario.timeStart,
        duration_minutes: Number(horario.duration),
      }
    : { time_start: null, duration_minutes: null };

  if (horario.schedule === "day") {
    if (!isCalendarDay(horario.occursOn)) {
      return { errores: { occursOn: ["Ese día no existe."] } };
    }

    // La ocurrencia tal cual, sin recortarla por la publicación: se compara
    // con ella justo debajo para poder explicar qué falla.
    const ocurrencia = ocurrenciaDelDia(
      {
        schedule: "day",
        occurs_on: horario.occursOn,
        weekdays: null,
        ...hora,
        starts_at: new Date(0).toISOString(),
        ends_at: null,
      },
      horario.occursOn,
    );
    if (!ocurrencia) {
      return { errores: { occursOn: ["Ese día no es válido."] } };
    }

    const fin = Date.parse(ocurrencia.fin);
    if (publicada && fin <= ahora) {
      return {
        errores: {
          occursOn: [
            horario.conHora
              ? "Ese día y esa hora ya pasaron. Elige hoy más tarde o un día que venga."
              : "Ese día ya pasó. Elige hoy o un día que venga.",
          ],
        },
      };
    }
    if (fin <= Date.parse(startsAt)) {
      return {
        errores: {
          startsAt: [
            "Así se publicaría cuando ya ha terminado. Pon una fecha de publicación anterior.",
          ],
        },
      };
    }

    return {
      valores: {
        schedule: "day",
        occurs_on: horario.occursOn,
        weekdays: null,
        ...hora,
        ends_at: ocurrencia.fin,
      },
    };
  }

  const dias = [...new Set(horario.weekdays.map(Number))].sort((a, b) => a - b);

  let endsAt: string | null = null;
  if (horario.until) {
    endsAt = isCalendarDay(horario.until)
      ? cityWallToIso(addDays(horario.until, 1), "00:00")
      : null;
    if (!endsAt) {
      return { errores: { until: ["Esa fecha no existe."] } };
    }
    if (publicada && Date.parse(endsAt) <= ahora) {
      return { errores: { until: ["Esa fecha ya pasó."] } };
    }
    if (Date.parse(endsAt) <= Date.parse(startsAt)) {
      return {
        errores: { until: ["Tiene que ser posterior a la publicación."] },
      };
    }

    // Entre la publicación y el «hasta» tiene que caer al menos uno de los
    // días elegidos; si no, se vería «cada martes» y no llegaría nunca.
    const desde = cityDate(new Date(startsAt));
    let cae = false;
    for (let i = 0; i < 7 && addDays(desde, i) <= horario.until; i++) {
      if (dias.includes(weekdayOf(addDays(desde, i)))) cae = true;
    }
    if (!cae) {
      return {
        errores: {
          until: ["Antes de esa fecha no cae ninguno de los días elegidos."],
        },
      };
    }
  }

  return {
    valores: {
      schedule: "weekly",
      occurs_on: null,
      weekdays: dias,
      ...hora,
      ends_at: endsAt,
    },
  };
}

export async function createPostAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");
  const parsed = parsePost(formData);

  if ("errores" in parsed) {
    return { fieldErrors: parsed.errores };
  }

  const supabase = await createClient();

  if (!(await isMember(supabase, businessId))) {
    return { error: "No tienes permiso para publicar en este negocio." };
  }

  // Antes de subir la imagen: si el plan no deja publicar, la foto se
  // quedaría en el bucket sin publicación que la use. El trigger de la base
  // de datos vuelve a comprobarlo, y es el que manda.
  const sinSitio = await planBlocksPost(businessId, parsed.valores);
  if (sinSitio) return { error: sinSitio };

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  const { data: creada, error } = await supabase
    .from("posts")
    .insert({
      business_id: businessId,
      ...parsed.valores,
      ...(imagen ? { image_url: imagen.url } : {}),
    })
    .select("id")
    .single();

  if (error || !creada) {
    return {
      error:
        planLimitMessage(error) ??
        "No pudimos guardar la publicación. Inténtalo de nuevo.",
    };
  }

  if (parsed.promocion) {
    const errores = await syncPromotion(supabase, creada.id, parsed.promocion);
    if (errores) {
      // Sin su oferta, la promoción no está completa: se deshace para que
      // volver a intentarlo no deje dos, ni ocupe el cupo del plan Gratis.
      await supabase.from("posts").delete().eq("id", creada.id);
      return { fieldErrors: errores };
    }
  }

  revalidarDondeSeVe();
  redirect(
    conMensaje(`/mi-negocio/${businessId}/publicaciones`, "publicacion-creada"),
  );
}

export async function updatePostAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = readField(formData, "businessId");
  const postId = readField(formData, "postId");
  const parsed = parsePost(formData);

  if ("errores" in parsed) {
    return { fieldErrors: parsed.errores };
  }

  const supabase = await createClient();

  if (!(await isMember(supabase, businessId))) {
    return { error: "No tienes permiso para publicar en este negocio." };
  }

  const imagen = await maybeUploadImage(supabase, businessId, formData);
  if (imagen && "error" in imagen) {
    return { fieldErrors: { image: [imagen.error] } };
  }

  // Si deja de ser promoción hay que soltar la fila satélite ANTES: la clave
  // ajena compuesta bloquea el cambio de tipo mientras exista.
  if (!parsed.promocion) {
    await removePromotion(supabase, postId);
  }

  const { error } = await supabase
    .from("posts")
    .update({
      ...parsed.valores,
      ...(imagen ? { image_url: imagen.url } : {}),
    })
    .eq("id", postId)
    .eq("business_id", businessId);

  if (error) {
    return {
      error:
        planLimitMessage(error) ??
        "No pudimos guardar los cambios. Inténtalo de nuevo.",
    };
  }

  // Y si lo es, después: la fila necesita que el post ya sea de tipo promoción.
  if (parsed.promocion) {
    const errores = await syncPromotion(supabase, postId, parsed.promocion);
    if (errores) return { fieldErrors: errores };
  }

  revalidarDondeSeVe();

  return { success: "Publicación actualizada." };
}

export async function deletePostAction(formData: FormData): Promise<void> {
  const businessId = readField(formData, "businessId");
  const postId = readField(formData, "postId");

  const supabase = await createClient();

  // Se guarda si de verdad se borró: el mensaje de confirmación tiene que
  // describir lo que pasó, no lo que se intentó.
  const borrada = await isMember(supabase, businessId);

  if (borrada) {
    await supabase
      .from("posts")
      .delete()
      .eq("id", postId)
      .eq("business_id", businessId);
  }

  revalidarDondeSeVe();
  redirect(
    borrada
      ? conMensaje(
          `/mi-negocio/${businessId}/publicaciones`,
          "publicacion-borrada",
        )
      : `/mi-negocio/${businessId}/publicaciones`,
  );
}

/** Todas las pantallas en las que puede salir una publicación. */
function revalidarDondeSeVe() {
  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/negocios", "layout");
  revalidatePath("/", "page");
  revalidatePath("/hoy", "page");
  revalidatePath("/promociones", "page");
  revalidatePath("/categorias", "layout");
}

/**
 * ¿El plan impide que esta publicación nueva salga vigente? Devuelve el
 * mensaje, o null si hay sitio. Un borrador o algo ya caducado no ocupa sitio.
 */
async function planBlocksPost(
  businessId: string,
  valores: { type: string; status: string; ends_at: string | null },
): Promise<string | null> {
  const vigente =
    valores.status === "published" &&
    (valores.ends_at === null || new Date(valores.ends_at) > new Date());
  if (!vigente) return null;

  const plan = await getPlanStatus(businessId);

  if (!hasRoom(plan.posts)) return limitMessage("posts");
  if (valores.type === "promotion" && !hasRoom(plan.promotions)) {
    return limitMessage("promotions");
  }
  return null;
}

async function maybeUploadImage(
  supabase: Supabase,
  businessId: string,
  formData: FormData,
): Promise<{ url: string } | { error: string } | null> {
  const file = formData.get("image");

  if (!(file instanceof File) || file.size === 0) {
    return null;
  }

  if (!POST_IMAGE_MIME_TYPES.includes(file.type)) {
    return { error: "La imagen debe ser JPG, PNG o WebP." };
  }

  if (file.size > POST_IMAGE_MAX_BYTES) {
    return { error: "La imagen no puede pesar más de 3 MB." };
  }

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `${businessId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    return { error: "No pudimos subir la imagen. Inténtalo de nuevo." };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(path);

  return { url: publicUrl };
}

/** Los campos de la promoción tal como llegan del formulario. */
function parsePromotion(formData: FormData) {
  return promotionSchema.safeParse({
    discountType: readField(formData, "discountType") || "other",
    discountValue: readField(formData, "discountValue"),
    promoPrice: readField(formData, "promoPrice"),
    conditions: readField(formData, "conditions") || undefined,
    code: readField(formData, "code"),
    stock: readField(formData, "stock"),
  });
}

/**
 * Deja la promoción del post exactamente como dice el formulario, con los
 * datos **ya validados** por `parsePost`.
 *
 * Devuelve errores por campo, o null si fue bien. A estas alturas solo puede
 * fallar la base de datos.
 *
 * El orden importa y no es intercambiable: la clave ajena compuesta impide
 * cambiar el tipo de una publicación mientras tenga fila en `promotions`. Por
 * eso, cuando deja de ser promoción, primero se borra la fila y después se
 * actualiza el post; y cuando pasa a serlo, al revés.
 *
 * **Actualizar y, si no había fila, insertar — nunca `upsert`.** Hasta la
 * revisión del 2026-09-25 era un `upsert`, y PostgREST lo traduce a
 * `INSERT … ON CONFLICT DO UPDATE SET post_id = …, discount_type = …`: pide
 * permiso para *actualizar* `post_id`, y la migración de promociones solo lo
 * concede para *insertarla* (una oferta no se muda de publicación). Postgres
 * rechazaba la sentencia entera con un 42501, así que **ninguna promoción
 * guardó nunca su descuento, su código ni sus condiciones**: la publicación
 * se creaba y la oferta no. Reproducido en SQL con la cuenta de un negocio:
 * el `upsert` falla y la actualización sin `post_id` funciona.
 */
async function syncPromotion(
  supabase: Supabase,
  postId: string,
  promocion: DatosPromocion,
): Promise<Record<string, string[]> | null> {
  const datos = {
    discount_type: promocion.discountType,
    discount_value: promocion.discountValue ?? null,
    promo_price: promocion.promoPrice ?? null,
    conditions: promocion.conditions ?? null,
    code: promocion.code ? promocion.code : null,
    stock: promocion.stock ?? null,
  };

  // Se pide la fila de vuelta para saber si existía: sin ella, un UPDATE que
  // no encuentra nada no da error y no habría forma de distinguirlo.
  const { data: actualizadas, error: errorActualizar } = await supabase
    .from("promotions")
    .update(datos)
    .eq("post_id", postId)
    .select("post_id");

  let error = errorActualizar;

  if (!error && (actualizadas?.length ?? 0) === 0) {
    ({ error } = await supabase
      .from("promotions")
      .insert({ post_id: postId, ...datos }));
  }

  if (error) {
    // Que quede en el registro del servidor: un mensaje genérico en pantalla
    // y nada en el registro es justo lo que escondió este fallo diez días.
    console.warn(
      `[promociones] no se pudo guardar la oferta (${error.code}): ${error.message}`,
    );
    return { discountType: ["No pudimos guardar los datos de la promoción."] };
  }

  return null;
}

/** Quita la fila de promoción, si la hay. Necesario antes de cambiar de tipo. */
async function removePromotion(
  supabase: Supabase,
  postId: string,
): Promise<void> {
  await supabase.from("promotions").delete().eq("post_id", postId);
}
