import "server-only";

import { createClient } from "@/lib/supabase/server";

import type { AudienceDay, AudienceTotals, ContactBreakdown } from "./types";

/**
 * Lecturas del panel de audiencia.
 *
 * Las tres pasan por funciones SECURITY DEFINER de la base de datos, y es la
 * única forma de leer nada de `analytics_events`: la tabla no tiene política
 * de SELECT y no la va a tener. Esas funciones comprueban la pertenencia al
 * negocio en su primera línea y devuelven exclusivamente agregados. Ver
 * ADR 0019.
 *
 * Si quien pregunta no pertenece al negocio, la función lanza un 42501. Aquí
 * se traduce a ceros y a listas vacías en lugar de reventar: la pantalla ya
 * exige pertenencia con `requireMyBusiness`, así que llegar aquí sin permiso
 * significa que algo raro pasó, no que haya que enseñar un error.
 */

const SIN_DATOS: AudienceTotals = {
  personas: 0,
  contactos: 0,
  personasPrevias: 0,
  contactosPrevios: 0,
};

export async function getAudienceTotals(
  businessId: string,
  days: number,
): Promise<AudienceTotals> {
  const supabase = await createClient();

  const { data } = await supabase.rpc("business_audience_totals", {
    p_business_id: businessId,
    p_days: days,
  });

  const fila = data?.[0];
  if (!fila) return SIN_DATOS;

  return {
    personas: fila.personas,
    contactos: fila.contactos,
    personasPrevias: fila.personas_previas,
    contactosPrevios: fila.contactos_previos,
  };
}

export async function getAudienceDaily(
  businessId: string,
  days: number,
): Promise<AudienceDay[]> {
  const supabase = await createClient();

  const { data } = await supabase.rpc("business_audience_daily", {
    p_business_id: businessId,
    p_days: days,
  });

  return data ?? [];
}

export async function getContactBreakdown(
  businessId: string,
  days: number,
): Promise<ContactBreakdown[]> {
  const supabase = await createClient();

  const { data } = await supabase.rpc("business_contact_methods", {
    p_business_id: businessId,
    p_days: days,
  });

  return data ?? [];
}
