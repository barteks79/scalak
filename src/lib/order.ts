// Zasady zamówienia wspólne dla formularza i serwera. Serwer sprawdza wszystko jeszcze raz, bo przeglądarce nie można ufać.
import type { Variant } from "./products.ts";
import { shop } from "./shop.ts";

/** Klucz to id wariantu, czyli produktu w konkretnym kolorze. */
export type Cart = Record<string, number>;
/** Wiersz zamówienia. Trafia do bazy razem z nazwą i ceną, więc późniejsza zmiana cennika go nie ruszy. */
export type OrderLine = { id: string; name: string; price: number; quantity: number };

export const deliveries = {
  kurier: { name: "Kurier", note: "Pod drzwi, w 1–2 dni robocze", price: 15 },
  automat: { name: "Automat paczkowy", note: "Do skrytki, w 2–3 dni robocze", price: 12 },
  odbior: { name: "Odbiór w serwisie", note: `${shop.street}, następnego dnia roboczego`, price: 0 },
};
export type DeliveryId = keyof typeof deliveries;

export const payments = {
  blik: { name: "BLIK", note: "Kod z aplikacji banku" },
  karta: { name: "Karta płatnicza", note: "Visa albo Mastercard" },
  pobranie: { name: "Przy odbiorze", note: "Gotówką albo kartą" },
};
export type PaymentId = keyof typeof payments;

export const statuses = {
  nowe: "Nowe",
  realizacja: "W realizacji",
  wyslane: "Wysłane",
  zakonczone: "Zakończone",
  anulowane: "Anulowane",
};
export type OrderStatus = keyof typeof statuses;
/** Zamówienie, którego paczka jeszcze nie wyszła. Tylko takie można anulować. */
export const OPEN: OrderStatus[] = ["nowe", "realizacja"];

/** Na co można zmienić status. Anulowanie jest ostateczne, bo produkty wracają wtedy do sprzedaży. */
export const nextStatuses = (status: OrderStatus, delivery: DeliveryId) =>
  status === "anulowane"
    ? []
    : (Object.keys(statuses) as OrderStatus[]).filter(
        (next) =>
          next !== status &&
          (next !== "wyslane" || delivery !== "odbior") &&
          (next !== "anulowane" || OPEN.includes(status)),
      );

export function paymentState(payment: PaymentId, status: OrderStatus) {
  if (status === "anulowane") return payment === "pobranie" ? "Bez płatności" : "Zwrócone";
  return payment === "pobranie" && status !== "zakonczone" ? "Do zapłaty" : "Opłacone";
}

const checks = {
  name: (v: string) => (/\S\s+\S/.test(v) ? null : "Wpisz imię i nazwisko."),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : "Wpisz pełny adres, np. jan@poczta.example."),
  phone: (v: string) => (/^(\+48)?\d{9}$/.test(v.replace(/[\s-]/g, "")) ? null : "Wpisz 9 cyfr numeru telefonu."),
  street: (v: string) => (/\D.*\d/.test(v) ? null : "Wpisz ulicę i numer."),
  postcode: (v: string) => (/^\d{2}-\d{3}$/.test(v) ? null : "Wpisz kod w postaci 00-000."),
  city: (v: string) => (v ? null : "Wpisz miejscowość."),
  locker: (v: string) => (/^[a-z]{3}\d{2,3}[a-z]{0,3}$/i.test(v) ? null : "Wpisz kod automatu, np. WAW00A."),
};
export type Detail = keyof typeof checks;
export type Details = Record<Detail, string>;

/** Komunikat błędu albo null, gdy wartość jest poprawna. */
export const check = (field: Detail, value: string) =>
  value.length > 100
    ? "Skróć do 100 znaków."
    : /[\p{Cc}\p{Cs}]/u.test(value.trim())
      ? "Usuń znaki specjalne."
      : checks[field](value.trim());

const addressDetails: Record<DeliveryId, Detail[]> = {
  kurier: ["street", "postcode", "city"],
  automat: ["locker"],
  odbior: [],
};

/** Lista z jednym id też pasuje do klucza obiektu, a zapisana w bazie psuje listę zamówień, stąd wymóg tekstu. */
export const oneOf = (options: object, value: unknown) => typeof value === "string" && Object.hasOwn(options, value);

/** Zostawia tylko znane produkty w ilości, którą mamy. Koszyk z pamięci przeglądarki może być stary albo uszkodzony. */
export function cleanCart(raw: unknown, variants: Variant[]): Cart {
  const cart = Object(raw) as Record<string, unknown>;
  return Object.fromEntries(
    variants.flatMap(({ id, stock }) => {
      const wanted = cart[id];
      const quantity = Number.isInteger(wanted) ? Math.min(wanted as number, stock) : 0;
      return quantity > 0 ? [[id, quantity]] : [];
    }),
  );
}

export const cartLines = (cart: Cart, variants: Variant[]): OrderLine[] =>
  variants.flatMap(({ id, name, product }) =>
    cart[id] > 0 ? [{ id, name, price: product.price, quantity: cart[id] }] : [],
  );

export const linesTotal = (lines: OrderLine[]) => lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

export type OrderInput = {
  details: Details;
  delivery: DeliveryId;
  payment: PaymentId;
  cart: Cart;
  /** Kwota, którą klient widział przy zamawianiu. */
  total: number;
};

/** Zamówienie gotowe do zapisu albo null, gdy coś się nie zgadza. Ceny bierze z oferty, a nie z przeglądarki. */
export function parseOrder(input: OrderInput, variants: Variant[]) {
  const { details, delivery, payment, cart, total } = Object(input) as OrderInput;
  if (!oneOf(deliveries, delivery) || !oneOf(payments, payment)) return null;

  const required: Detail[] = ["name", "email", "phone", ...addressDetails[delivery]];
  const given = Object(details) as Details;
  if (required.some((field) => typeof given[field] !== "string" || check(field, given[field]))) return null;

  const items = cartLines(cleanCart(cart, variants), variants);
  // Inna kwota to znak, że cena albo stan magazynu zmieniły się w trakcie zamawiania.
  if (items.length === 0 || linesTotal(items) + deliveries[delivery].price !== total) return null;

  const value = (field: Detail) => given[field].trim();
  return {
    name: value("name"),
    email: value("email"),
    phone: value("phone").replace(/[\s-]/g, ""),
    delivery,
    address: {
      kurier: () => `${value("street")}, ${value("postcode")} ${value("city")}`,
      automat: () => value("locker").toUpperCase(),
      odbior: () => null,
    }[delivery](),
    payment,
    items,
    total,
  };
}

export const orderNumber = (id: number) => `SC-${id}`;

/** „Jan Kowalski” to w panelu „Jan K.”, bo hasło do konta pokazowego jest jawne. */
export function shortName(name: string) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return [first, ...rest.slice(-1).map((last) => `${last[0]}.`)].join(" ");
}
