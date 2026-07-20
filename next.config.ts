import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite que el site principal embeba esta app vía rewrite/iframe
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "ALLOW-FROM https://eibertek.com",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' https://eibertek.com http://localhost:3000",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
