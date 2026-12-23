"use server";

import { db } from "@/db";
import { orders } from "@/db/schema";
import { parseOrder, type OrderInput } from "@/lib/order";

/** Zwraca numer zamówienia albo null, gdy dane się nie zgadzają. */
// shortcut: brak limitu zamówień i stan magazynu się nie zmniejsza, dodać jedno i drugie przed prawdziwą sprzedażą.
export async function placeOrder(input: OrderInput) {
  const order = parseOrder(input);
  if (!order) return null;
  const [{ id }] = await db.insert(orders).values(order).returning({ id: orders.id });
  return id;
}
