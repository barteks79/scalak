import { sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { env } from "@/env";
import type { Offer } from "@/lib/products";
import {
  fitOrders,
  MESSAGES_COOKIE,
  moveStock,
  OFFER_COOKIE,
  orderRows,
  ORDERS_COOKIE,
  packMessages,
  packOffer,
  packOrders,
  unpackMessages,
  unpackOffer,
  unpackOrders,
  type Visitor,
} from "@/lib/visitor";

/**
 * Hasła do kont są jawne, więc na publicznej stronie nikt nie może zmieniać wspólnych danych. Bez tego ustawienia
 * zmiany gościa trafiają do jego ciasteczek, a baza jest tylko czytana (poza sesjami logowania).
 */
export const savesToDatabase = env.DATABASE_WRITES;

export async function readVisitor(): Promise<Visitor> {
  if (savesToDatabase) return { orders: [], statuses: {}, offer: {}, messages: [] };
  const jar = await cookies();
  return {
    ...unpackOrders(jar.get(ORDERS_COOKIE)?.value),
    offer: unpackOffer(jar.get(OFFER_COOKIE)?.value),
    messages: unpackMessages(jar.get(MESSAGES_COOKIE)?.value),
  };
}

export async function writeVisitor(visitor: Visitor) {
  const jar = await cookies();
  const options = { maxAge: 30 * 86_400, sameSite: "lax" } as const;
  jar.set(ORDERS_COOKIE, packOrders(visitor), { ...options, httpOnly: true });
  jar.set(MESSAGES_COOKIE, packMessages(visitor.messages), { ...options, httpOnly: true });
  // Ceny w sklepie nakłada przeglądarka, więc to ciasteczko musi widzieć.
  jar.set(OFFER_COOKIE, packOffer(visitor.offer), options);
}

/** Nowa zmiana się nie mieści. Zapisze się, gdy gość zgodzi się usunąć tyle najstarszych. */
export type Full = { full: number };

/**
 * Zapisuje zamówienia i statusy gościa po zmianie zamówienia `id`. Gdy się nie mieszczą, bez zgody `makeRoom` nie zapisuje
 * niczego. `offer` to oferta sprzed tej zmiany.
 */
// shortcut: usunięty status „Anulowane” nie zabiera sztuk z powrotem, dodać, gdy przykładowych zamówień do anulowania będzie więcej.
export async function writeOrders(visitor: Visitor, id: number, offer: Offer, makeRoom: boolean): Promise<Full | null> {
  const { removed, ...kept } = fitOrders(visitor, id);
  // Argument akcji serwera może być czymkolwiek, stąd porównanie z true.
  if (removed && makeRoom !== true) return { full: removed };
  // Usunięte zamówienie oddaje sztuki, tak jak anulowane.
  for (const order of visitor.orders)
    if (order.status !== "anulowane" && !kept.orders.includes(order))
      Object.assign(visitor.offer, moveStock({ ...offer, ...visitor.offer }, order.items, 1));
  await writeVisitor({ ...visitor, ...kept });
  return null;
}

/**
 * Zamówienia, które widzi gość: z bazy i jego własne. Użyte w `db.with(…)` zasłania tabelę `orders`, więc reszta
 * zapytania wygląda tak samo jak bez wersji pokazowej.
 */
export async function visibleOrders() {
  const { orders, statuses } = await readVisitor();
  const columns = sql.raw("name, email, phone, delivery, address, payment, items, total, user_id");
  // Przykładowe zamówienia przesuwają się o pełne dni, żeby ostatnie było zawsze z ostatniej doby, a statystyki nie pustoszały.
  const query = savesToDatabase
    ? sql`select * from public.orders`
    : sql`
      select id, created_at + date_trunc('day', now() - (select max(created_at) from public.orders)) as created_at,
             ${columns}, coalesce(${JSON.stringify(statuses)}::text::jsonb ->> id::text, status) as status
      from public.orders
      union all
      select id, created_at, ${columns}, status
      from jsonb_populate_recordset(null::public.orders, ${JSON.stringify(orderRows(orders))}::text::jsonb)`;
  return db.$with("orders", {}).as(query);
}
