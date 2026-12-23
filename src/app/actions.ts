"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { TransactionRollbackError } from "drizzle-orm/errors";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { orders, stock } from "@/db/schema";
import { OFFER_TAG, readOffer } from "@/lib/offer";
import { parseOrder, type OrderInput } from "@/lib/order";
import { variantsOf, withOffer } from "@/lib/products";
import { getUser } from "@/lib/session";

/** Zwraca numer zamówienia, "changed", gdy nie zgadza się cena albo stan, lub null, gdy nikt nie jest zalogowany. */
// shortcut: brak limitu zamówień na osobę, dodać przed prawdziwą sprzedażą.
export async function placeOrder(input: OrderInput) {
  const user = await getUser();
  if (!user) return null;
  const order = parseOrder(input, withOffer(await readOffer()).flatMap(variantsOf));
  const id = order && (await save({ ...order, userId: user.id }));
  // Także po odmowie: okno zamówienia pokazuje wtedy od razu aktualne ceny i stany.
  updateTag(OFFER_TAG);
  return id ?? "changed";
}

/** Zdejmuje sztuki ze stanu i zapisuje zamówienie. Gdy choć jednej brakuje, nie zmienia niczego i zwraca null. */
async function save(order: typeof orders.$inferInsert) {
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
