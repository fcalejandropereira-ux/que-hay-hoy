import type { Tables } from "@/types/database";

/** Fila de `public.profiles`. Derivada del esquema, no escrita a mano. */
export type Profile = Tables<"profiles">;
