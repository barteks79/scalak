"use server";

import { eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { db } from "@/db";
import { orders, products, stock } from "@/db/schema";
import { readVisitor, savesToDatabase, visibleOrders, writeOrders, writeVisitor } from "@/lib/demo";
import { OFFER_TAG, readOffer } from "@/lib/offer";
import { nextStatuses, type OrderStatus } from "@/lib/order";
import { parseOffer, type OfferChange } from "@/lib/products";
import { requireAdmin } from "@/lib/session";
import { moveStock } from "@/lib/visitor";

/** Zwraca false, gdy takiej zmiany nie wolno zrobić, np. bo ktoś w międzyczasie anulował zamówienie. `makeRoom` jak w `placeOrder`. */
export async function setOrderStatus(id: number, status: OrderStatus, makeRoom = false) {
  await requireAdmin();
  if (!savesToDatabase) return setStatusForVisitor(id, status, makeRoom);
  const saved = await db.transaction(async (tx) => {
    // Blokada wiersza: dwa anulowania naraz nie zwrócą produktów dwa razy.
    const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for("update");
    if (!order || !nextStatuses(order.status, order.delivery).includes(status)) return false;
    await tx.update(orders).set({ status }).where(eq(orders.id, id));
    if (status === "anulowane")
      for (const item of order.items)
        await tx
          .update(stock)
          .set({ quantity: sql`${stock.quantity} + ${item.quantity}` })
          .where(eq(stock.variantId, item.id));
    return true;
  });
  if (status === "anulowane") updateTag(OFFER_TAG);
  else refresh();
  return saved;
}

/** To samo w ciasteczkach gościa. */
async function setStatusForVisitor(id: number, status: OrderStatus, makeRoom: boolean) {
  const [visitor, offer, source] = await Promise.all([readVisitor(), readOffer(), visibleOrders()]);
  const [order] = await db.with(source).select().from(orders).where(eq(orders.id, id));
  if (!order || !nextStatuses(order.status, order.delivery).includes(status)) return false;
  const own = visitor.orders.find((o) => o.id === order.id);
  if (own) own.status = status;
  else visitor.statuses[order.id] = status;
  if (status === "anulowane") Object.assign(visitor.offer, moveStock(offer, order.items, 1));
  return (await writeOrders(visitor, order.id, offer, makeRoom)) ?? true;
}

export async function saveOffer(productId: string, input: OfferChange) {
  await requireAdmin();
  const change = parseOffer(productId, input);
  if (!change) return false;
  const { price, oldPrice } = change;
  if (!savesToDatabase) {
    const [visitor, offer] = await Promise.all([readVisitor(), readOffer()]);
    // Produktu spoza bazy nie da się kupić, więc nie ma też czego zmieniać.
    if (!offer[productId]) return false;
    visitor.offer[productId] = { price, oldPrice, stock: { ...offer[productId].stock, ...change.stock } };
    await writeVisitor(visitor);
    return true;
  }
  await db.transaction(async (tx) => {
    await tx.update(products).set({ price, oldPrice }).where(eq(products.id, productId));
    for (const [variantId, quantity] of Object.entries(change.stock))
      await tx.update(stock).set({ quantity }).where(eq(stock.variantId, variantId));
  });
  updateTag(OFFER_TAG);
  return true;
}
