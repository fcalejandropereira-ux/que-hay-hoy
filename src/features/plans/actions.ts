"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { isPlatformAdmin } from "@/features/moderation/queries";
import { readField, type FormState } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

import { addSubscriptionSchema, voidSubscriptionSchema } from "./schemas";

/**
 * Registrar y anular pagos.
 *
 * Como en moderación, ninguna acción escribe en la tabla: `authenticated` no
 * tiene privilegio sobre `subscriptions`. Pasan por `admin_add_subscription`
 * y `admin_void_subscription`, que comprueban en su primera línea que quien
 * llama es administrador. La comprobación de aquí arriba es solo para dar un
 * mensaje decente.
 */

const NO_AUTORIZADO = "No tienes permiso para hacer esto.";
const FALLO_GENERICO = "No pudimos completar la acción. Inténtalo de nuevo.";

function revalidarPlan() {
  revalidatePath("/mi-negocio", "layout");
  revalidatePath("/admin", "layout");
}

export async function addSubscriptionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isPlatformAdmin())) return { error: NO_AUTORIZADO };

  const parsed = addSubscriptionSchema.safeParse({
    businessId: readField(formData, "businessId"),
    months: readField(formData, "months"),
    amount: readField(formData, "amount"),
    paymentMethod: readField(formData, "paymentMethod"),
    note: readField(formData, "note") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { businessId, months, amount, paymentMethod, note } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.rpc("admin_add_subscription", {
    p_business_id: businessId,
    p_months: months,
    p_amount: amount,
    p_payment_method: paymentMethod,
    p_note: note,
  });

  if (error) {
    if (error.code === "42501") return { error: NO_AUTORIZADO };
    if (error.code === "P0002") return { error: "El negocio ya no existe." };
    return { error: FALLO_GENERICO };
  }

  revalidarPlan();

  return {
    success: `Pago registrado: ${months} ${months === 1 ? "mes" : "meses"} de Pro.`,
  };
}

export async function voidSubscriptionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isPlatformAdmin())) return { error: NO_AUTORIZADO };

  const parsed = voidSubscriptionSchema.safeParse({
    subscriptionId: readField(formData, "subscriptionId"),
    note: readField(formData, "note"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();

  const { error } = await supabase.rpc("admin_void_subscription", {
    p_subscription_id: parsed.data.subscriptionId,
    p_note: parsed.data.note,
  });

  if (error) {
    if (error.code === "42501") return { error: NO_AUTORIZADO };
    if (error.code === "P0002") {
      return { error: "Ese pago ya estaba anulado o no existe." };
    }
    return { error: FALLO_GENERICO };
  }

  revalidarPlan();

  return { success: "Pago anulado." };
}
