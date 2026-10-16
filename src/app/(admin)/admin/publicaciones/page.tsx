import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import {
  PostModerationForm,
  getPostsForReview,
  requireAdmin,
} from "@/features/moderation";
import { POST_TYPE_LABEL } from "@/features/posts";
import { formatDate } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Contenido · Administración",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * La cola de contenido.
 *
 * No es una cola de trabajo como las otras dos: nadie tiene que revisar cada
 * publicación. Está para poder actuar cuando una denuncia apunta a algo, y
 * para poder repasar lo ya retirado, que es donde se corrigen los errores de
 * moderación.
 */
export default async function AdminPublicacionesPage(
  props: PageProps<"/admin/publicaciones">,
) {
  await requireAdmin();

  const searchParams = await props.searchParams;
  const soloRetiradas = first(searchParams.filtro) === "retiradas";

  const posts = await getPostsForReview({ onlyHidden: soloRetiradas });

  return (
    <Pantalla className="mx-auto grid w-full max-w-3xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
          Contenido
        </h1>
        <p className="mt-1 text-muted-foreground">
          Retirar una publicación no la borra: su negocio la sigue viendo, con
          el motivo, y la decisión se puede deshacer.
        </p>
      </div>

      <nav className="flex flex-wrap gap-2">
        {[
          {
            href: "/admin/publicaciones",
            label: "Todo",
            activo: !soloRetiradas,
          },
          {
            href: "/admin/publicaciones?filtro=retiradas",
            label: "Retiradas",
            activo: soloRetiradas,
          },
        ].map((filtro) => (
          <Link
            key={filtro.href}
            href={filtro.href}
            aria-current={filtro.activo ? "page" : undefined}
            className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-foreground/40 aria-[current=page]:text-foreground"
          >
            {filtro.label}
          </Link>
        ))}
      </nav>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            {soloRetiradas
              ? "No se ha retirado nada."
              : "Todavía no hay publicaciones."}
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {posts.map((post) => (
            <li key={post.id}>
              <Card>
                <CardContent className="grid gap-2 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{post.title}</span>
                    <Badge variant="outline">
                      {POST_TYPE_LABEL[post.type]}
                    </Badge>
                    {post.is_hidden && (
                      <Badge variant="destructive">Retirada</Badge>
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {post.business ? (
                      <Link
                        href={`/admin/negocios/${post.business.id}`}
                        className="underline underline-offset-4 hover:text-foreground"
                      >
                        {post.business.name}
                      </Link>
                    ) : (
                      "Negocio no visible"
                    )}
                    {" · "}
                    {formatDate(post.created_at)}
                  </p>

                  {post.body && (
                    <p className="line-clamp-3 text-sm text-muted-foreground">
                      {post.body}
                    </p>
                  )}

                  {post.hidden_note && (
                    <p className="text-sm text-muted-foreground">
                      Motivo: «{post.hidden_note}»
                    </p>
                  )}

                  <PostModerationForm
                    postId={post.id}
                    isHidden={post.is_hidden}
                  />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Pantalla>
  );
}
