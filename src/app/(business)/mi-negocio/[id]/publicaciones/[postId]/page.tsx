import type { Metadata } from "next";
import Link from "next/link";

import { DeleteButton } from "@/components/form/delete-button";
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
import { isoToLocalInput } from "@/lib/datetime";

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
    <div className="mx-auto grid w-full max-w-xl gap-6 px-6 py-12">
      <Link
        href={`/mi-negocio/${business.id}/publicaciones`}
        className="text-sm text-muted-foreground hover:underline"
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
    </div>
  );
}
