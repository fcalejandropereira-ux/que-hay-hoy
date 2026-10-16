import type { Metadata } from "next";
import Link from "next/link";

import { DeleteButton } from "@/components/form/delete-button";
import { Pantalla } from "@/components/layout/pantalla";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireMyBusiness } from "@/features/businesses";
import {
  PostForm,
  deletePostAction,
  requirePost,
  updatePostAction,
} from "@/features/posts";
import { getBusinessProducts } from "@/features/products";
import { cityDate, isoToLocalInput } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Editar publicación",
};

export default async function EditarPublicacionPage(
  props: PageProps<"/mi-negocio/[id]/publicaciones/[postId]">,
) {
  const { id, postId } = await props.params;
  const { business } = await requireMyBusiness(id);
  const post = await requirePost(business.id, postId);
  const products = await getBusinessProducts(business.id);

  return (
    <Pantalla className="mx-auto grid w-full max-w-2xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Link
        href={`/mi-negocio/${business.id}/publicaciones`}
        className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        ← Publicaciones
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>{post.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <PostForm
            action={updatePostAction}
            businessId={business.id}
            products={products}
            post={post}
            defaultStartsAt={isoToLocalInput(post.starts_at)}
            defaultDay={cityDate()}
            submitLabel="Guardar cambios"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Eliminar</CardTitle>
          <CardDescription>
            La publicación desaparece para siempre. Si solo quieres dejar de
            mostrarla, cámbiala a borrador o ponle fecha de fin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={deletePostAction}>
            <input type="hidden" name="businessId" value={business.id} />
            <input type="hidden" name="postId" value={post.id} />
            <DeleteButton confirmText={`¿Eliminar "${post.title}"?`}>
              Eliminar publicación
            </DeleteButton>
          </form>
        </CardContent>
      </Card>
    </Pantalla>
  );
}
