// Zakłada konto pokazowe. Uruchomienie: pnpm db:setup
import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { user } from "../src/db/schema.ts";
import { auth } from "../src/lib/auth.ts";
import { demoAdmin } from "../src/lib/demo-admin.ts";

if (await db.$count(user, eq(user.email, demoAdmin.email))) {
  console.log("Konto admina już istnieje.");
} else {
  // Ta sama konfiguracja, tylko z rejestracją, której aplikacja nie wystawia.
  await betterAuth({ ...auth.options, emailAndPassword: { enabled: true } }).api.signUpEmail({ body: demoAdmin });
  console.log("Konto admina założone.");
}
await db.$client.end();
