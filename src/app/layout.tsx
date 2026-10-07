import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Nunito } from "next/font/google";

import { ReportarErrores } from "@/components/errores/reportar-errores";
import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * La tipografía de los titulares.
 *
 * El logo está escrito en una geométrica redonda de trazo muy grueso, y Nunito
 * es lo más parecido que hay en un catálogo gratuito: misma redondez en los
 * remates, misma caja ancha. Con ella, un titular y el logo parecen de la
 * misma familia sin tener que poner el logo en todas partes.
 *
 * Es variable, así que los pesos 700–900 viajan en un solo archivo. Solo se
 * usa en titulares; el cuerpo se queda en Geist.
 */
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: `${siteConfig.name} — ${siteConfig.city.name}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // Al añadirla a la pantalla de inicio de un iPhone: su nombre corto y sin
  // la barra de Safari, como en Android (`app/manifest.ts`).
  appleWebApp: {
    capable: true,
    title: siteConfig.shortName,
    statusBarStyle: "default",
  },
  openGraph: {
    type: "website",
    locale: "es_SV",
    url: env.siteUrl,
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.city.name}`,
    description: siteConfig.description,
  },
};

export const viewport: Viewport = {
  // El color con el que Android pinta la barra del navegador. Es el papel de
  // la marca, no un blanco cualquiera: en un móvil, la barra y la página se
  // funden en una sola superficie.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fdfaf3" },
    { media: "(prefers-color-scheme: dark)", color: "#14110d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ReportarErrores />
        {children}
      </body>
    </html>
  );
}
