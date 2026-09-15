import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/features/products/utils";
import { formatDateTime } from "@/lib/datetime";

import type { PostWithProduct } from "../types";
import { POST_TYPE_LABEL } from "../utils";

/** Publicación tal como la ve el público en el perfil del negocio. */
export function PostCard({ post }: { post: PostWithProduct }) {
  return (
    <article className="overflow-hidden rounded-xl border border-border/60">
      {post.image_url && (
        <div className="relative aspect-[16/9] bg-muted">
          <Image
            src={post.image_url}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 640px"
            className="object-cover"
          />
        </div>
      )}

      <div className="grid gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{POST_TYPE_LABEL[post.type]}</Badge>
          <span className="text-xs text-muted-foreground">
            {formatDateTime(post.starts_at)}
          </span>
        </div>

        <h3 className="font-medium">{post.title}</h3>

        {post.body && (
          <p className="text-sm whitespace-pre-line text-muted-foreground">
            {post.body}
          </p>
        )}

        {post.product && (
          <div className="mt-1 flex items-center gap-3 rounded-lg border border-border/60 p-2">
            {post.product.image_url && (
              <div className="relative size-12 shrink-0 overflow-hidden rounded bg-muted">
                <Image
                  src={post.product.image_url}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {post.product.name}
              </p>
              {formatPrice(post.product.price) && (
                <p className="text-sm text-muted-foreground">
                  {formatPrice(post.product.price)}
                </p>
              )}
            </div>
          </div>
        )}

        {post.ends_at && (
          <p className="text-xs text-muted-foreground">
            Disponible hasta el {formatDateTime(post.ends_at)}
          </p>
        )}
      </div>
    </article>
  );
}
