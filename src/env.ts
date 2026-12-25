import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/** Bez `sslmode` klient bazy łączy się przez sieć bez szyfrowania i o tym nie mówi, więc sesje i dane klientów dałoby się podsłuchać. */
const isLocalOrEncrypted = (url: string) =>
  /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url) || /[?&]sslmode=(require|verify-full)(&|$)/.test(url);

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z
      .url({ protocol: /^postgres(ql)?$/ })
      .refine(isLocalOrEncrypted, "Adres bazy w sieci musi mieć na końcu ?sslmode=require albo ?sslmode=verify-full."),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    DATABASE_WRITES: z.stringbool().default(false),
  },
  experimental__runtimeEnv: {},
  emptyStringAsUndefined: true,
});
