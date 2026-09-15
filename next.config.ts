import type { NextConfig } from "next";

/**
 * Hostname del proyecto de Supabase. Se declara aquí para que `next/image`
 * pueda optimizar las imágenes públicas de Supabase Storage (logos, portadas,
 * fotos de producto) en cuanto empecemos a subirlas.
 */
const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseHostname
      ? [
          {
            protocol: "https",
            hostname: supabaseHostname,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
};

export default nextConfig;
