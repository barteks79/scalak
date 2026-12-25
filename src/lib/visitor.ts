// Zmiany gościa w wersji pokazowej. Mieszczą się w trzech ciasteczkach, więc są zapisane krótko, a przy odczycie sprawdzane od nowa.
import { checkBody } from "./message.ts";
import { deliveries, linesTotal, payments, statuses, type DeliveryId, type OrderLine, type OrderStatus, type PaymentId } from "./order.ts";
import { catalogue, MAX_PRICE, MAX_STOCK, parseOffer, variantsOf, whole, type Offer } from "./products.ts";

export const ORDERS_COOKIE = "zmiany-zamowien";
export const OFFER_COOKIE = "zmiany-oferty";
export const MESSAGES_COOKIE = "wiadomosci";
/** Przeglądarki przyjmują 4096 bajtów razem z nazwą. */
export const COOKIE_LIMIT = 3800;
/** Tyle najstarszych zmian ustępuje naraz, gdy na nową nie ma miejsca. */
const AT_ONCE = 5;

/** Bez e-maila, telefonu i adresu, bo strona nigdzie ich potem nie pokazuje. */
export type VisitorOrder = {
  id: number;
  userId: string;
  /** Sekundy od 1970 roku. */
  createdAt: number;
  name: string;
  delivery: DeliveryId;
  payment: PaymentId;
  status: OrderStatus;
  items: OrderLine[];
};
/** Bez e-maila, z tego samego powodu co zamówienie. */
export type VisitorMessage = {
  /** Sekundy od 1970 roku. */
  createdAt: number;
  name: string;
  body: string;
};
export type Visitor = {
  /** Od najstarszego. */
  orders: VisitorOrder[];
  /** Nowe statusy zamówień, które są w bazie. */
  statuses: Record<string, OrderStatus>;
  /** Tylko zmienione produkty, za to z kompletem cen i stanów. */
  offer: Offer;
  /** Od najstarszej. */
  messages: VisitorMessage[];
};

const encode = (value: unknown) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

function decode(text = ""): unknown {
  try {
    const bytes = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bytes, (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const entries = (value: unknown) => Object.entries(Object(value) as Record<string, unknown>);
const oneOf = (options: object, value: unknown) => typeof value === "string" && Object.hasOwn(options, value);
/** Postgres nie przyjmuje w JSON-ie znaku zerowego ani połówek znaków. */
const isText = (value: unknown) => typeof value === "string" && /^[^\p{Cc}\p{Cs}]{1,100}$/u.test(value);

const variantNames = new Map(catalogue.flatMap(variantsOf).map((v) => [v.id, v.name]));

/** Ile najstarszych wpisów usunąć, żeby reszta się zmieściła: 0, gdy mieszczą się wszystkie, a inaczej co najmniej 5. */
function excess(removable: number, packWithout: (removed: number) => string) {
  if (packWithout(0).length <= COOKIE_LIMIT) return 0;
  let removed = Math.min(AT_ONCE, removable);
  while (removed < removable && packWithout(removed).length > COOKIE_LIMIT) removed++;
  return removed;
}

export const packOrders = ({ orders, statuses }: Pick<Visitor, "orders" | "statuses">) =>
  encode([
    orders.map((o) => [
      o.id,
      o.userId,
      o.createdAt,
      o.name,
      o.delivery,
      o.payment,
      o.status,
      o.items.map((l) => [l.id, l.quantity, l.price]),
    ]),
    statuses,
  ]);

/**
 * Najpierw ustępują najstarsze zamówienia gościa, potem statusy najstarszych zamówień z bazy. Zamówienie `keep`, którego
 * dotyczy właśnie robiona zmiana, zostaje.
 */
export function fitOrders({ orders, statuses }: Pick<Visitor, "orders" | "statuses">, keep: number) {
  const oldest = [...orders.map((o) => o.id), ...Object.keys(statuses).map(Number)].filter((id) => id !== keep);
  const without = (removed: number) => {
    const gone = new Set(oldest.slice(0, removed));
    return {
      orders: orders.filter((o) => !gone.has(o.id)),
      statuses: Object.fromEntries(Object.entries(statuses).filter(([id]) => !gone.has(Number(id)))),
    };
  };
  const removed = excess(oldest.length, (n) => packOrders(without(n)));
  return { ...without(removed), removed };
}

export function unpackOrders(text?: string): Pick<Visitor, "orders" | "statuses"> {
  const [orders, changed] = list(decode(text));
  return {
    orders: list(orders).flatMap((raw) => {
      const [id, userId, createdAt, name, delivery, payment, status, rows] = list(raw);
      const items = list(rows).map((row) => {
        const [id, quantity, price] = list(row) as [string, number, number];
        return { id, name: variantNames.get(id) ?? "", quantity, price };
      });
      const valid =
        whole(id, 1, 2 ** 31 - 1) &&
        whole(createdAt, 1, 2 ** 32) &&
        isText(userId) &&
        isText(name) &&
        oneOf(deliveries, delivery) &&
        oneOf(payments, payment) &&
        oneOf(statuses, status) &&
        items.length > 0 &&
        items.every((l) => l.name && whole(l.quantity, 1, MAX_STOCK) && whole(l.price, 1, MAX_PRICE));
      return valid ? [{ id, userId, createdAt, name, delivery, payment, status, items } as VisitorOrder] : [];
    }),
    statuses: Object.fromEntries(
      entries(changed).filter(([id, status]) => /^\d{1,9}$/.test(id) && oneOf(statuses, status)),
    ) as Visitor["statuses"],
  };
}

export const packMessages = (messages: VisitorMessage[]) => encode(messages.map((m) => [m.createdAt, m.name, m.body]));

/** Ustępują najstarsze wiadomości. Ostatnia, właśnie wysyłana, zostaje. */
export function fitMessages(messages: VisitorMessage[]) {
  const removed = excess(messages.length - 1, (n) => packMessages(messages.slice(n)));
  return { messages: messages.slice(removed), removed };
}

export const unpackMessages = (text?: string): VisitorMessage[] =>
  list(decode(text)).flatMap((raw) => {
    const [createdAt, name, body] = list(raw);
    const valid = whole(createdAt, 1, 2 ** 32) && isText(name) && typeof body === "string" && !checkBody(body);
    return valid ? [{ createdAt, name, body } as VisitorMessage] : [];
  });

/** Produkt to cena, cena sprzed obniżki (0, gdy jej nie ma) i stany w kolejności kolorów. */
export const packOffer = (offer: Offer) =>
  encode(
    Object.fromEntries(
      catalogue.flatMap((p) => {
        const live = offer[p.id];
        return live ? [[p.id, [live.price, live.oldPrice ?? 0, ...variantsOf(p).map((v) => live.stock[v.id] ?? 0)]]] : [];
      }),
    ),
  );

export function unpackOffer(text?: string): Offer {
  return Object.fromEntries(
    entries(decode(text)).flatMap(([id, raw]) => {
      const product = catalogue.find((p) => p.id === id);
      const [price, oldPrice, ...stock] = list(raw) as number[];
      const live =
        product &&
        parseOffer(id, {
          price,
          oldPrice: oldPrice || null,
          stock: Object.fromEntries(variantsOf(product).map((v, i) => [v.id, stock[i]])),
        });
      return live ? [[id, live]] : [];
    }),
  );
}

/** Zdejmuje sztuki ze stanu (-1) albo na niego zwraca (1). Oddaje tylko produkty, które się zmieniły. */
export function moveStock(offer: Offer, items: OrderLine[], direction: 1 | -1): Offer {
  const changed: Offer = {};
  for (const { id, quantity } of items) {
    const found = Object.entries(offer).find(([, live]) => Object.hasOwn(live.stock, id));
    if (!found) continue;
    const [productId, live] = found;
    changed[productId] ??= { ...live, stock: { ...live.stock } };
    const left = changed[productId].stock[id] + direction * quantity;
    changed[productId].stock[id] = Math.min(Math.max(left, 0), MAX_STOCK);
  }
  return changed;
}

/** Zamówienia gościa jako wiersze tabeli `orders`. */
export const orderRows = (orders: VisitorOrder[]) =>
  orders.map(({ userId, createdAt, ...order }) => ({
    ...order,
    user_id: userId,
    created_at: new Date(createdAt * 1000).toISOString(),
    email: "",
    phone: "",
    address: null,
    total: linesTotal(order.items) + deliveries[order.delivery].price,
  }));
