import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // Sirve todos los assets (_next/static) desde el dominio propio del juego
  // para que funcione correctamente cuando se proxea desde eibertek.com.ar/democrazy
  assetPrefix: isProd ? "https://democrazy.eibertek.com.ar" : "",

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' https://eibertek.com.ar https://www.eibertek.com.ar http://localhost:3000",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
