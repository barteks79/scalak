import nextEnv from "@next/env";

// Next sam wczytuje .env.local. Tu chodzi o drizzle-kit i scripts/seed.ts, które działają poza nim.
if (!process.env.NEXT_RUNTIME) nextEnv.loadEnvConfig(process.cwd());

const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET, DATABASE_WRITES } = process.env;

const required = { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET };
const missing = Object.entries(required).flatMap(([name, value]) => (value ? [] : [name]));
if (missing.length > 0)
  throw new Error(`Brakuje zmiennych środowiskowych: ${missing.join(", ")}. Wzór jest w .env.example.`);

/** Wszystkie zmienne środowiskowe aplikacji. Tylko dla serwera, przeglądarka ich nie dostaje. */
export const env = {
  ...(required as Record<keyof typeof required, string>),
  DATABASE_WRITES: DATABASE_WRITES === "true",
};
