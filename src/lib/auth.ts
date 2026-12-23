import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { db } from "../db/index.ts";
import * as schema from "../db/schema.ts";

/** Rejestracji nie ma, konto zakłada tylko scripts/seed.ts. Dlatego każda ważna sesja to sesja admina. */
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, disableSignUp: true },
});
