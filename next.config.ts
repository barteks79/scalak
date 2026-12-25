import type { NextConfig } from "next";
import { env } from "./src/env.ts";

const isDev = env.NODE_ENV === "development";

/** 'unsafe-inline' musi zostać: strony powstają przy buildzie, więc skrypty Next nie mogą dostać jednorazowego klucza. */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Testy E2E budują stronę obok, żeby nie podmienić builda dla `pnpm start` ani nie dopisywać się do tsconfig.json.
  distDir: process.env.DIST_DIR,
  typescript: { tsconfigPath: process.env.DIST_DIR && "e2e/tsconfig.json" },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Powrót na odwiedzoną stronę panelu albo profilu jest natychmiastowy. Każdy zapis czyści tę pamięć.
  experimental: { staleTimes: { dynamic: 300 } },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    // 84 klatki telefonu: przez 20 minut przeglądarka nie pyta o nie serwera.
    { source: "/naprawa/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=1200" }] },
    // Tylko next dev: adres CSS się nie zmienia, więc Safari pokazywało stare style po edycji.
    ...(isDev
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
