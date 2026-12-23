import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { products, stock } from "@/db/schema";
import type { Offer } from "@/lib/products";

export const OFFER_TAG = "oferta";

/** Ceny i stany prosto z bazy: do zamówienia i do panelu. */
export async function readOffer() {
  const rows = await db.select().from(stock).innerJoin(products, eq(stock.productId, products.id));
  const offer: Offer = {};
  for (const { products: p, stock: s } of rows) {
    offer[p.id] ??= { price: p.price, oldPrice: p.oldPrice, stock: {} };
    offer[p.id].stock[s.variantId] = s.quantity;
  }
  return offer;
}

/** To samo dla sklepu, ale z pamięci. Odświeża ją zamówienie i zmiana w panelu. */
export async function getOffer() {
  "use cache";
  cacheTag(OFFER_TAG);
  cacheLife("minutes");
  return readOffer();
}
