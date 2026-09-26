import Link from "next/link";
import { redirect } from "next/navigation";

import {
  ArrowLeftIcon,
  ClockIcon,
  MessageCircleIcon,
  TimerIcon,
} from "lucide-react";

import { Chispas, Logo, Wordmark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { getCurrentUser } from "@/features/auth";

/**
 * Área de autenticación. Quien ya tiene sesión no tiene nada que hacer aquí,
 * así que se le envía a su perfil.
 *
 * En el ordenador la pantalla se parte en dos: a la izquierda, de noche, lo
 * que se gana entrando; a la derecha, el formulario. En el móvil solo queda
 * el formulario, bajo el logo: nadie quiere desplazarse para poder
 * registrarse.
 */
const VENTAJAS = [
  {
    icono: TimerIcon,
    texto: "Las promociones de hoy, con su cuenta atrás.",
  },
  {
    icono: ClockIcon,
    texto: "Quién está abierto ahora mismo, sin llamar.",
  },
  {
    icono: MessageCircleIcon,
    texto: "Cada negocio, a un toque de WhatsApp.",
  },
];

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (user) {
    redirect("/perfil");
  }

  return (
    <div className="grid flex-1 lg:grid-cols-[1fr_1fr]">
      <aside className="dark marca-grano relative hidden flex-col justify-between overflow-hidden bg-background p-12 text-foreground lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <Logo size="sm" decorative className="h-10 w-auto" />
          <Wordmark className="text-xl" />
        </Link>

        <div className="relative z-10 max-w-md">
          <p className="font-display text-5xl leading-[0.98] font-black text-balance">
            Lo que hay hoy en {siteConfig.city.name},{" "}
            <span className="text-marca-ambar">antes de que se acabe.</span>
          </p>
          <ul className="mt-10 grid gap-5">
            {VENTAJAS.map(({ icono: Icono, texto }) => (
              <li key={texto} className="flex items-center gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <Icono className="size-5" aria-hidden />
                </span>
                <span className="text-lg text-foreground/90">{texto}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="sello flex items-center gap-2 text-muted-foreground">
          <Chispas className="size-4" />
          {siteConfig.city.name}, {siteConfig.city.country}
        </p>

        <Logo
          size="xl"
          decorative
          className="pointer-events-none absolute -right-16 -bottom-16 h-80 w-auto rotate-12 opacity-15"
        />
      </aside>

      <div className="marca-sol marca-grano flex flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
        <Link href="/" className="mb-8 lg:hidden">
          <Logo size="lg" className="h-28 w-auto" />
        </Link>
        <div className="w-full max-w-sm">{children}</div>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
          Volver a lo que hay hoy
        </Link>
      </div>
    </div>
  );
}
