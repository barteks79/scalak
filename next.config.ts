import type { NextConfig } from "next";
import { env } from "./src/env.ts";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // 84 klatki telefonu: przez 20 minut przeglądarka nie pyta o nie serwera.
  headers: async () => [
    { source: "/naprawa/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=1200" }] },
    // Tylko next dev: adres CSS się nie zmienia, więc Safari pokazywało stare style po edycji.
    ...(env.NODE_ENV === "development"
      ? [{ source: "/_next/static/:path*.css", headers: [{ key: "Cache-Control", value: "no-store" }] }]
      : []),
  ],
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
