import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { db } from "../db/index.ts";
import * as schema from "../db/schema.ts";
import { env } from "../env.ts";

/** Rejestracji nie ma, konta zakłada i nadaje im role tylko scripts/seed.ts. */
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: {
    additionalFields: {
      role: { type: ["customer", "admin"], required: true, defaultValue: "customer", input: false },
    },
  },
});
