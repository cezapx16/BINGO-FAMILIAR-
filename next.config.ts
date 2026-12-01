import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // En desarrollo el celular entra por el túnel de Cloudflare o por la IP de la red local; sin esto Next bloquea sus recursos.
  allowedDevOrigins: ["*.trycloudflare.com", "192.168.*.*", "10.*.*.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
