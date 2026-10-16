import type { Metadata, Viewport } from "next";
import { Nunito, Nunito_Sans } from "next/font/google";

import { ReportarErrores } from "@/components/errores/reportar-errores";
import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";

import "./globals.css";

/**
 * Las dos tipografías, de una misma familia (rediseño de octubre de 2026).
 *
 * **Nunito** para lo que se lee de lejos —titulares, el día del almanaque,
 * horas y precios—: es la geométrica redonda más cercana a las letras del
 * logo. **Nunito Sans** para todo lo demás: la misma caja y las mismas
 * proporciones sin el remate redondo, que en párrafo y en una pantalla barata
 * se lee mejor. Al ser hermanas, un titular y su texto parecen escritos por
 * la misma mano sin tener que pensarlo.
 *
 * Las dos son variables: todos los pesos viajan en un archivo por familia, y
 * el día del almanaque puede ir a 1000 sin descargar nada más. Sustituyen a
 * Geist, que era la letra por defecto de Next.js y la de media internet.
 */
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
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
  // La barra de abajo flota sobre la zona del gesto de inicio del iPhone, y
  // eso solo se puede medir (`env(safe-area-inset-bottom)`) si la página
  // ocupa la pantalla entera.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#14110d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${nunito.variable} ${nunitoSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ReportarErrores />
        {children}
      </body>
    </html>
  );
}
