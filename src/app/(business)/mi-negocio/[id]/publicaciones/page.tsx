import type { Metadata } from "next";
import Link from "next/link";

import { MegaphoneIcon, PlusIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Flash } from "@/components/form/flash";
import { Button } from "@/components/ui/button";
import { requireMyBusiness } from "@/features/businesses";
import { PlanLimitNotice, getPlanStatus, hasRoom } from "@/features/plans";
import {
  POST_TYPE_LABEL,
  VIGENCIA_LABEL,
  getBusinessPosts,
  postVigencia,
} from "@/features/posts";
import { formatDateTime } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Publicaciones",
};

export default async function PublicacionesPage(
  props: PageProps<"/mi-negocio/[id]/publicaciones">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);
  const [posts, plan] = await Promise.all([
    getBusinessPosts(business.id),
    getPlanStatus(business.id),
  ]);
  const searchParams = await props.searchParams;

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-12">
      <Link
        href={`/mi-negocio/${business.id}`}
        className="text-sm text-muted-foreground hover:underline"
      >
        ← {business.name}
      </Link>

      <div className="mt-4">
        <Flash clave={searchParams.hecho} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Publicaciones
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Novedades y productos que quieres destacar.
            {plan.posts.limit !== null &&
              ` Vigentes: ${plan.posts.used} de ${plan.posts.limit}.`}
          </p>
        </div>

        <Button asChild>
          <Link href={`/mi-negocio/${business.id}/publicaciones/nuevo`}>
            <PlusIcon aria-hidden />
            Nueva publicación
          </Link>
        </Button>
      </div>

      {!hasRoom(plan.posts) && (
        <div className="mt-6">
          <PlanLimitNotice businessId={business.id}>
            Tienes {plan.posts.used} publicaciones vigentes, el máximo del plan
            Gratis. Puedes guardar borradores; para publicar otra, archiva una o
            pásate a Pro.
          </PlanLimitNotice>
        </div>
      )}

      <div className="mt-8 grid gap-3">
        {posts.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
            <MegaphoneIcon
              className="size-6 text-muted-foreground"
              aria-hidden
            />
            <p className="text-sm text-muted-foreground">
              Cuenta lo que pasa hoy en tu negocio.
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const vigencia = postVigencia(post);

            return (
              <Link
                key={post.id}
                href={`/mi-negocio/${business.id}/publicaciones/${post.id}`}
                className="grid gap-2 rounded-xl border border-border p-4 transition-colors hover:bg-muted/40"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{POST_TYPE_LABEL[post.type]}</Badge>
                  <Badge
                    variant={
                      vigencia === "retirada"
                        ? "destructive"
                        : vigencia === "activa"
                          ? "default"
                          : "secondary"
                    }
                  >
                    {VIGENCIA_LABEL[vigencia]}
                  </Badge>
                </div>

                <span className="font-medium">{post.title}</span>

                <span className="text-sm text-muted-foreground">
                  {formatDateTime(post.starts_at)}
                  {post.ends_at ? ` — ${formatDateTime(post.ends_at)}` : ""}
                </span>

                {/*
                  Si la plataforma retiró la publicación, el negocio lee aquí
                  por qué. Enterarse de que algo tuyo dejó de verse y no poder
                  saber la razón es la peor versión de la moderación.
                */}
                {post.is_hidden && (
                  <span className="text-sm text-muted-foreground">
                    La retiramos del público
                    {post.hidden_note ? `: «${post.hidden_note}»` : "."}
                  </span>
                )}
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
