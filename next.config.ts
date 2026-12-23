import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // 84 klatki telefonu: przez 20 minut przeglądarka nie pyta o nie serwera.
  headers: async () => [
    { source: "/naprawa/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=1200" }] },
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
