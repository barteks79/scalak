import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { desc, inArray, lt, or } from "drizzle-orm";
import { db } from "../db/index.ts";
import * as schema from "../db/schema.ts";
import { env } from "../env.ts";

/** Hasła są jawne, więc zalogować się może każdy i dowolnie wiele razy. Najstarsze sesje ponad ten limit znikają. */
const MAX_SESSIONS = 10_000;

/** Rejestracji nie ma, konta zakłada i nadaje im role tylko src/db/seed.ts. */
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  databaseHooks: {
    session: {
      create: {
        // Nazwa przeglądarki to dowolny tekst od gościa, nawet 12 kB. Adres IP to dane osobowe. Strona nie używa żadnego z nich.
        before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }),
        after: async () => {
          const { id, createdAt, expiresAt } = schema.session;
          const excess = db.select({ id }).from(schema.session).orderBy(desc(createdAt)).offset(MAX_SESSIONS);
          await db.delete(schema.session).where(or(lt(expiresAt, new Date()), inArray(id, excess)));
        },
      },
    },
  },
  user: {
    additionalFields: {
      role: { type: ["customer", "admin"], required: true, defaultValue: "customer", input: false },
    },
  },
});
