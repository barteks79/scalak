import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { products, stock } from "@/db/schema";
import { readVisitor } from "@/lib/demo";
import type { Offer } from "@/lib/products";

export const OFFER_TAG = "oferta";

async function offerFromDatabase() {
  const rows = await db.select().from(stock).innerJoin(products, eq(stock.productId, products.id));
  const offer: Offer = {};
  for (const { products: p, stock: s } of rows) {
    offer[p.id] ??= { price: p.price, oldPrice: p.oldPrice, stock: {} };
    offer[p.id].stock[s.variantId] = s.quantity;
  }
  return offer;
}

/** Aktualne ceny i stany razem ze zmianami gościa: do zamówienia i do panelu. */
export async function readOffer(): Promise<Offer> {
  const [offer, visitor] = await Promise.all([offerFromDatabase(), readVisitor()]);
  return { ...offer, ...visitor.offer };
}

/** Wspólna oferta dla sklepu, z pamięci. Odświeża ją zapis w bazie, a zmiany gościa nakłada `CartProvider`. */
export async function getOffer() {
  "use cache";
  cacheTag(OFFER_TAG);
  cacheLife("minutes");
  return offerFromDatabase();
}
