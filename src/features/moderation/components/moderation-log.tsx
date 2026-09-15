import Link from "next/link";

import { formatDateTime } from "@/lib/datetime";

import type { ModerationEntry } from "../types";
import { MODERATION_ACTION_LABEL, nombreDelActor } from "../utils";

/**
 * Qué se ha hecho, en orden inverso.
 *
 * Existe para que una decisión de retirada nunca sea anónima. Es de solo
 * lectura y no hay forma de escribirlo desde la aplicación: las filas las
 * ponen las funciones `admin_*`, en la misma transacción que el cambio.
 */
export function ModerationLog({
  entries,
  currentUserId,
}: {
  entries: ModerationEntry[];
  currentUserId: string;
}) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Todavía no se ha moderado nada.
      </p>
    );
  }

  return (
    <ol className="grid gap-3">
      {entries.map((entry) => (
        <li key={entry.id} className="text-sm">
          <p>
            <span className="font-medium">
              {MODERATION_ACTION_LABEL[entry.action]}
            </span>
            {entry.business && (
              <>
                {" · "}
                <Link
                  href={`/admin/negocios/${entry.business.id}`}
                  className="underline underline-offset-4 hover:text-foreground"
                >
                  {entry.business.name}
                </Link>
              </>
            )}
            {entry.post && (
              <>
                {" · "}
                {entry.post.title}
              </>
            )}
          </p>

          <p className="text-muted-foreground">
            {nombreDelActor(entry.actor_id, currentUserId)}
            {" · "}
            {formatDateTime(entry.created_at)}
          </p>

          {entry.note && (
            <p className="mt-1 text-muted-foreground">«{entry.note}»</p>
          )}
        </li>
      ))}
    </ol>
  );
}
