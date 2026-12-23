// Zakłada konta pokazowe, ofertę i przykładową historię zamówień. Można uruchamiać wiele razy. Uruchomienie: pnpm db:setup
import { betterAuth } from "better-auth";
import { eq, inArray, lte, min } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { orders, products, stock, user } from "../src/db/schema.ts";
import { demoAccounts, type Role } from "../src/lib/accounts.ts";
import { auth } from "../src/lib/auth.ts";
import { cartLines, deliveries, linesTotal, type DeliveryId, type OrderStatus, type PaymentId } from "../src/lib/order.ts";
import { catalogue, variantsOf } from "../src/lib/products.ts";
import { DEMO_ORDERS } from "../src/lib/stats.ts";

// Ta sama konfiguracja, tylko z rejestracją, której aplikacja nie wystawia.
const { api } = betterAuth({ ...auth.options, emailAndPassword: { enabled: true } });

for (const role of Object.keys(demoAccounts) as Role[]) {
  const { name, email, password } = demoAccounts[role];
  const exists = await db.$count(user, eq(user.email, email));
  if (!exists) await api.signUpEmail({ body: { name, email, password } });
  await db.update(user).set({ name, role }).where(eq(user.email, email));
  console.log(`${email}: ${exists ? "konto już było" : "konto założone"}, rola ${role}.`);
}

// Ceny i stany zmienione już w panelu zostają.
const variants = catalogue.flatMap(variantsOf);
await db
  .insert(products)
  .values(catalogue.map(({ id, price, oldPrice }) => ({ id, price, oldPrice })))
  .onConflictDoNothing();
await db
  .insert(stock)
  .values(variants.map((v) => ({ variantId: v.id, productId: v.product.id, quantity: v.stock })))
  .onConflictDoNothing();

/** Dwa razy po 12 tygodni, żeby najdłuższy zakres w panelu miał się z czym porównać. */
const DAYS = 168;
const DAY = 86_400_000;
const names = ["Adam", "Beata", "Celina", "Dawid", "Ewa", "Filip", "Greta", "Hubert", "Iga", "Kamil", "Lena", "Marek", "Ola", "Piotr"];
const surnames = ["Brzoza", "Dudek", "Gajda", "Jasik", "Lis", "Mazur", "Olszak", "Pawlak", "Sowa", "Wilk", "Zych"];
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

if ((await db.$count(orders, lte(orders.id, DEMO_ORDERS))) === 0) {
  // Przykładowe zamówienia mają niższe numery, więc muszą być też starsze od prawdziwych.
  const [{ first }] = await db.select({ first: min(orders.createdAt) }).from(orders);
  const end = (first ?? new Date()).getTime();
  // Tanie rzeczy sprzedają się częściej: produkt trafia na listę tym więcej razy, im jest tańszy.
  const popular = variants.flatMap((v) => Array<typeof v>(Math.ceil(600 / v.product.price)).fill(v));

  const history = Array.from({ length: DAYS }, (_, i) => DAYS - 1 - i).flatMap((ago) => {
    const growth = 1.6 - ago / DAYS;
    return Array.from({ length: Math.round(Math.random() * 2.6 * growth) }).flatMap(() => {
      const createdAt = new Date(end - ago * DAY);
      createdAt.setHours(8 + Math.random() * 14, Math.random() * 60);
      const age = (end - createdAt.getTime()) / DAY;
      if (age <= 0) return [];
      const delivery = pick<DeliveryId>(["kurier", "automat", "automat", "odbior"]);
      const payment = pick<PaymentId>(["blik", "blik", "blik", "karta", "karta", "pobranie"]);
      const cart = Object.fromEntries(
        Array.from({ length: pick([1, 1, 1, 2, 2, 3]) }, () => [pick(popular).id, pick([1, 1, 1, 1, 2])]),
      );
      const items = cartLines(cart, variants);
      const status: OrderStatus =
        Math.random() < 0.05 ? "anulowane" : age > 5 ? "zakonczone" : age > 3 && delivery !== "odbior" ? "wyslane" : age > 1 ? "realizacja" : "nowe";
      return {
        createdAt,
        name: `${pick(names)} ${pick(surnames)}`,
        email: "klient@example.com",
        phone: "000000000",
        delivery,
        address: { kurier: "ul. Przykładowa 1, 00-000 Warszawa", automat: "WAW00A", odbior: null }[delivery],
        payment,
        items,
        total: linesTotal(items) + deliveries[delivery].price,
        status,
      };
    });
  });
  history.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  await db
    .insert(orders)
    .overridingSystemValue()
    .values(history.map((order, i) => ({ ...order, id: DEMO_ORDERS - history.length + 1 + i })));
  console.log(`Przykładowe zamówienia: ${history.length}.`);
}

// Kilka z nich dostaje klient pokazowy, żeby jego profil nie był pusty.
const { name, email } = demoAccounts.customer;
const [customer] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
await db
  .update(orders)
  .set({ userId: customer.id, name })
  .where(inArray(orders.id, [1, 12, 37, 80, 121].map((back) => DEMO_ORDERS - back)));
await db.$client.end();
