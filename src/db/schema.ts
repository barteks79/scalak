import { sql } from "drizzle-orm";
import { bigint, check, index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { DeliveryId, OrderLine, OrderStatus, PaymentId } from "../lib/order.ts";
import { user } from "./auth-schema.ts";

export * from "./auth-schema.ts";

export const orders = pgTable.withRLS(
  "orders",
  {
    /** Od 1001, bo to zarazem numer zamówienia dla klienta. */
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ startWith: 1001 }),
    /** Zamówienie zostaje w bazie także po usunięciu konta. */
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    delivery: text("delivery").$type<DeliveryId>().notNull(),
    /** Adres kuriera albo kod automatu. Pusty przy odbiorze w serwisie. */
    address: text("address"),
    payment: text("payment").$type<PaymentId>().notNull(),
    items: jsonb("items").$type<OrderLine[]>().notNull(),
    /** W złotych, razem z dostawą. Wszystkie ceny w sklepie są całkowite. */
    total: integer("total").notNull(),
    status: text("status").$type<OrderStatus>().default("nowe").notNull(),
  },
  (table) => [index("orders_user_id_idx").on(table.userId)],
);

/** Wiadomości z formularza kontaktowego. */
export const messages = pgTable.withRLS("messages", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  body: text("body").notNull(),
});

/** Tylko to, co zmienia się w panelu. Nazwy, kolory i dopasowanie do modeli są w `src/lib/products.ts`. */
export const products = pgTable.withRLS(
  "products",
  {
    id: text("id").primaryKey(),
    price: integer("price").notNull(),
    oldPrice: integer("old_price"),
  },
  (table) => [
    check("products_price_check", sql`${table.price} > 0`),
    check("products_old_price_check", sql`${table.oldPrice} > ${table.price}`),
  ],
);

export const stock = pgTable.withRLS(
  "stock",
  {
    variantId: text("variant_id").primaryKey(),
    productId: text("product_id")
      .references(() => products.id, { onDelete: "cascade" })
      .notNull(),
    quantity: integer("quantity").notNull(),
  },
  (table) => [index("stock_product_id_idx").on(table.productId), check("stock_quantity_check", sql`${table.quantity} >= 0`)],
);
