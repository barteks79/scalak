"use server";

import { and, eq, gte, max, sql } from "drizzle-orm";
import { TransactionRollbackError } from "drizzle-orm/errors";
import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import { messages, orders, stock } from "@/db/schema";
import { readVisitor, savesToDatabase, writeOrders, writeVisitor } from "@/lib/demo";
import { parseMessage, type MessageInput } from "@/lib/message";
import { OFFER_TAG, readOffer } from "@/lib/offer";
import { parseOrder, shortName, type OrderInput } from "@/lib/order";
import { variantsOf, withOffer, type Offer } from "@/lib/products";
import { getUser } from "@/lib/session";
import { fitMessages, MESSAGES_COOKIE, moveStock, OFFER_COOKIE, ORDERS_COOKIE } from "@/lib/visitor";

/**
 * Zwraca numer zamówienia, "changed", gdy nie zgadza się cena albo stan, lub null, gdy nikt nie jest zalogowany. Gdy zmiany
 * gościa się nie mieszczą, zwraca, ile najstarszych trzeba usunąć, a usuwa je dopiero z `makeRoom`.
 */
// shortcut: przy zapisie do bazy brak limitu zamówień na osobę, dodać przed prawdziwą sprzedażą.
export async function placeOrder(input: OrderInput, makeRoom = false) {
  const user = await getUser();
  if (!user) return null;
  const offer = await readOffer();
  const order = parseOrder(input, withOffer(offer).flatMap(variantsOf));
  if (!savesToDatabase) {
    if (order) return saveForVisitor({ ...order, userId: user.id }, offer, makeRoom);
    refresh();
    return "changed";
  }
  const id = order && (await save({ ...order, userId: user.id }));
  // Także po odmowie: okno zamówienia pokazuje wtedy od razu aktualne ceny i stany.
  updateTag(OFFER_TAG);
  return id ?? "changed";
}

type NewOrder = NonNullable<ReturnType<typeof parseOrder>> & { userId: string };

/** To samo co `save`, tylko w ciasteczkach gościa. Stan sprawdził już `parseOrder`. */
async function saveForVisitor({ userId, name, delivery, payment, items }: NewOrder, offer: Offer, makeRoom: boolean) {
  const visitor = await readVisitor();
  const [{ last }] = await db.select({ last: max(orders.id) }).from(orders);
  const id = Math.max(last ?? 0, ...visitor.orders.map((o) => o.id)) + 1;
  const createdAt = Math.floor(Date.now() / 1000);
  visitor.orders.push({ id, userId, createdAt, name: shortName(name), delivery, payment, status: "nowe", items });
  Object.assign(visitor.offer, moveStock(offer, items, -1));
  return (await writeOrders(visitor, id, offer, makeRoom)) ?? id;
}

/** Zdejmuje sztuki ze stanu i zapisuje zamówienie. Gdy choć jednej brakuje, nie zmienia niczego i zwraca null. */
async function save(order: NewOrder) {
  try {
    return await db.transaction(async (tx) => {
      for (const { id, quantity } of order.items) {
        const taken = await tx
          .update(stock)
          .set({ quantity: sql`${stock.quantity} - ${quantity}` })
          .where(and(eq(stock.variantId, id), gte(stock.quantity, quantity)))
          .returning({ id: stock.variantId });
        if (taken.length === 0) tx.rollback();
      }
      const [{ id }] = await tx.insert(orders).values(order).returning({ id: orders.id });
      return id;
    });
  } catch (error) {
    if (error instanceof TransactionRollbackError) return null;
    throw error;
  }
}

/** Zapisuje wiadomość z formularza kontaktowego, także bez logowania. Zwraca false, gdy coś się w niej nie zgadza. `makeRoom` jak w `placeOrder`. */
// shortcut: przy zapisie do bazy brak limitu wiadomości, dodać przed włączeniem DATABASE_WRITES na publicznej stronie.
export async function sendMessage(input: MessageInput, makeRoom = false) {
  const message = parseMessage(input);
  if (!message) return false;
  if (savesToDatabase) {
    await db.insert(messages).values(message);
    // Lista wiadomości otwarta wcześniej w panelu czeka w pamięci przeglądarki.
    refresh();
    return true;
  }
  const visitor = await readVisitor();
  visitor.messages.push({ createdAt: Math.floor(Date.now() / 1000), name: shortName(message.name), body: message.body });
  const { messages: kept, removed } = fitMessages(visitor.messages);
  if (removed && makeRoom !== true) return { full: removed };
  await writeVisitor({ ...visitor, messages: kept });
  return true;
}

/** Usuwa zmiany gościa, więc znowu widać dane z bazy. */
export async function resetVisitor() {
  const jar = await cookies();
  jar.delete(ORDERS_COOKIE);
  jar.delete(OFFER_COOKIE);
  jar.delete(MESSAGES_COOKIE);
}
