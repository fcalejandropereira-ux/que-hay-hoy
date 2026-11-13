"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { cityDate } from "@/lib/datetime";

import type { FeedPost } from "../types";
import { Boleto } from "./boleto";
import { TarjetaMomento } from "./tarjeta-momento";

const NOMBRE = "Tu negocio";
const OFERTA = "Pupusas de loroco al 2x1";

/**
 * «Así sale lo tuyo», en `/para-negocios`: dos piezas de ejemplo con los
 * componentes de verdad —el cartel de una oferta y un boleto de «Solo hoy»—
 * que **llevan el nombre que escriba el dueño**.
 *
 * Antes eran un ejemplo quieto con «Tu negocio». Ver el nombre propio en la
 * web, con su oferta, antes de dar el correo, es el argumento que no se
 * puede escribir: por eso los dos campos están aquí y no en un formulario.
 * No se guarda ni se envía nada; vive en la pantalla y se va con ella.
 *
 * Los campos van **debajo** de las piezas: en un móvil, el teclado sube el
 * campo que se está escribiendo y deja el ejemplo a la vista justo encima.
 * Las piezas son `inert`: se miran, no se pulsan.
 */
export function AsiSaleLoTuyo({
  ahora: instante,
}: {
  /** El instante con el que pintó el servidor, en ISO. */
  ahora: string;
}) {
  const [nombre, setNombre] = useState("");
  const [oferta, setOferta] = useState("");

  const ahora = new Date(instante);
  const inicio = new Date(ahora.getTime() + 45 * 60_000);
  const ocurrencia = {
    dia: cityDate(inicio),
    inicio: inicio.toISOString(),
    fin: new Date(inicio.getTime() + 2 * 60 * 60_000).toISOString(),
    todoElDia: false,
  };

  const ejemplo: FeedPost = {
    id: "00000000-0000-4000-8000-000000000000",
    business_id: "00000000-0000-4000-8000-000000000000",
    type: "promotion",
    title: oferta.trim() || OFERTA,
    body: null,
    image_url: null,
    product_id: null,
    starts_at: instante,
    ends_at: null,
    schedule: "day",
    occurs_on: cityDate(ahora),
    weekdays: null,
    time_start: null,
    duration_minutes: null,
    status: "published",
    is_hidden: false,
    hidden_note: null,
    created_at: instante,
    updated_at: instante,
    created_by: null,
    product: null,
    promotion: {
      post_id: "00000000-0000-4000-8000-000000000000",
      post_type: "promotion",
      discount_type: "freebie",
      discount_value: null,
      promo_price: null,
      conditions: null,
      code: null,
      stock: null,
      created_at: instante,
      updated_at: instante,
    },
    business: {
      id: "00000000-0000-4000-8000-000000000000",
      slug: "tu-negocio",
      name: nombre.trim() || NOMBRE,
      logo_url: null,
      is_verified: true,
      whatsapp: null,
    },
  };

  return (
    <div className="relative mx-auto w-full max-w-sm md:max-w-md">
      <p className="mb-3 text-center text-sm font-bold text-muted-foreground md:text-left">
        Así sale lo tuyo
      </p>

      <div inert className="grid gap-5 select-none">
        <TarjetaMomento
          post={ejemplo}
          ahora={ahora}
          className="mx-auto w-[72%] -rotate-3"
        />
        <Boleto
          post={{
            ...ejemplo,
            title: "Música en vivo esta noche",
            type: "event",
            promotion: null,
          }}
          ocurrencia={ocurrencia}
          ahora={ahora}
          className="rotate-1 shadow-tarjeta"
        />
      </div>

      <div className="mt-7 grid gap-2.5">
        <p className="sello text-muted-foreground">Pruébalo con el tuyo</p>
        <Input
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          maxLength={40}
          autoComplete="organization"
          autoCapitalize="words"
          enterKeyHint="next"
          placeholder="El nombre de tu negocio"
          aria-label="El nombre de tu negocio"
          // 16 px también en el ordenador: es una prueba, no un formulario.
          className="md:text-base"
        />
        <Input
          value={oferta}
          onChange={(evento) => setOferta(evento.target.value)}
          maxLength={60}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="Lo que tienes hoy: un 2x1, el menú…"
          aria-label="Lo que tienes hoy"
          className="md:text-base"
        />
      </div>
    </div>
  );
}
