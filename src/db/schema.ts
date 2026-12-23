import { bigint, index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { DeliveryId, OrderLine, PaymentId } from "../lib/order.ts";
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
  },
  (table) => [index("orders_user_id_idx").on(table.userId)],
);
