// Zakłada konta pokazowe i nadaje im role. Uruchomienie: pnpm db:setup
import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { user } from "../src/db/schema.ts";
import { demoAccounts, type Role } from "../src/lib/accounts.ts";
import { auth } from "../src/lib/auth.ts";

// Ta sama konfiguracja, tylko z rejestracją, której aplikacja nie wystawia.
const { api } = betterAuth({ ...auth.options, emailAndPassword: { enabled: true } });

for (const role of Object.keys(demoAccounts) as Role[]) {
  const { name, email, password } = demoAccounts[role];
  const exists = await db.$count(user, eq(user.email, email));
  if (!exists) await api.signUpEmail({ body: { name, email, password } });
  await db.update(user).set({ name, role }).where(eq(user.email, email));
  console.log(`${email}: ${exists ? "konto już było" : "konto założone"}, rola ${role}.`);
}
await db.$client.end();
