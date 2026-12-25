import assert from "node:assert/strict";
import { test } from "node:test";
import * as rules from "./order.ts";
import { catalogue, variantsOf } from "./products.ts";

const { check, linesTotal, nextStatuses, paymentState, shortName } = rules;
const variants = catalogue.flatMap(variantsOf);
const cartLines = (cart) => rules.cartLines(cart, variants);
const cleanCart = (raw) => rules.cleanCart(raw, variants);
const parseOrder = (input) => rules.parseOrder(input, variants);

const details = {
  name: " Jan Kowalski ",
  email: "jan@poczta.example",
  phone: "000 000 000",
  street: "ul. Przykładowa 1",
  postcode: "00-000",
  city: "Warszawa",
  locker: "waw00a",
};
// 2 × 99 zł + 1 × 199 zł
const cart = { "kabel-usbc-1m": 2, "etui-silikon-granat": 1 };
const order = { details, delivery: "kurier", payment: "blik", cart, total: 397 + 15 };

test("poprawne zamówienie dostaje ceny z oferty i adres zależny od dostawy", () => {
  const parsed = parseOrder(order);
  assert.equal(parsed.name, "Jan Kowalski");
  assert.equal(parsed.phone, "000000000");
  assert.equal(parsed.address, "ul. Przykładowa 1, 00-000 Warszawa");
  assert.deepEqual(parsed.items.map((l) => [l.id, l.price, l.quantity]), [["kabel-usbc-1m", 99, 2], ["etui-silikon-granat", 199, 1]]);
  assert.equal(parseOrder({ ...order, delivery: "automat", total: 397 + 12 }).address, "WAW00A");
  assert.equal(parseOrder({ ...order, delivery: "odbior", total: 397 }).address, null);
});

test("adres jest wymagany tylko tam, gdzie dostawa go potrzebuje", () => {
  const bare = { name: details.name, email: details.email, phone: details.phone };
  assert.ok(parseOrder({ ...order, details: bare, delivery: "odbior", total: 397 }));
  assert.equal(parseOrder({ ...order, details: bare }), null);
});

test("serwer odrzuca zmienioną kwotę, puste i zmyślone zamówienie", () => {
  assert.equal(parseOrder({ ...order, total: 1 }), null);
  assert.equal(parseOrder({ ...order, cart: {}, total: 15 }), null);
  assert.equal(parseOrder({ ...order, cart: { "nie-ma-takiego": 1 }, total: 15 }), null);
  assert.equal(parseOrder({ ...order, delivery: "toString" }), null);
  assert.equal(parseOrder({ ...order, payment: "za-darmo" }), null);
  assert.equal(parseOrder({ ...order, delivery: ["kurier"] }), null);
  assert.equal(parseOrder({ ...order, payment: ["blik"] }), null);
  assert.equal(parseOrder({ ...order, details: { ...details, name: ["Jan", "Kowalski"] } }), null);
  assert.equal(parseOrder({ ...order, details: { ...details, city: "x".repeat(101) } }), null);
  for (const junk of [undefined, null, "x", 1, []]) assert.equal(parseOrder(junk), null);
});

test("koszyk z przeglądarki jest czyszczony ze śmieci i przycinany do stanu magazynu", () => {
  assert.deepEqual(cleanCart({ "ladowarka-140w": 99, "podstawka-magnetyczna": 1, "kabel-usbc-1m": 1.5, "kabel-usbc-2m": -1, "kabel-lightning": "2", obcy: 1 }), { "ladowarka-140w": 2 });
  for (const junk of [undefined, null, "tekst", 7, []]) assert.deepEqual(cleanCart(junk), {});
  assert.equal(linesTotal(cartLines(cart)), 397);
});

test("pola przyjmują zwykłe polskie zapisy", () => {
  for (const phone of ["500100200", "500 100 200", "+48 500-100-200"]) assert.equal(check("phone", phone), null, phone);
  for (const phone of ["12345", "abc", "5001002001"]) assert.ok(check("phone", phone), phone);
  for (const name of ["Jan\0 Kowalski", "Jan Kowal\nski", "Jan \ud83d"]) assert.ok(check("name", name), JSON.stringify(name));
  for (const street of ["Długa 5", "ul. 3 Maja 12/4", "Łąki 7a"]) assert.equal(check("street", street), null, street);
  for (const [field, value] of [["name", "Jan"], ["email", "jan@"], ["street", "Długa"], ["postcode", "00000"], ["city", "  "], ["locker", "1"]]) {
    assert.ok(check(field, value), field);
  }
});

test("panel skraca nazwisko do inicjału", () => {
  assert.equal(shortName("Jan Kowalski"), "Jan K.");
  assert.equal(shortName(" Anna Maria Nowak-Lis "), "Anna N.");
  assert.equal(shortName("Jan"), "Jan");
});

test("anulować można tylko przed wysyłką i nie da się tego cofnąć", () => {
  assert.deepEqual(nextStatuses("nowe", "kurier"), ["realizacja", "wyslane", "zakonczone", "anulowane"]);
  assert.deepEqual(nextStatuses("realizacja", "odbior"), ["nowe", "zakonczone", "anulowane"]);
  assert.deepEqual(nextStatuses("wyslane", "kurier"), ["nowe", "realizacja", "zakonczone"]);
  assert.deepEqual(nextStatuses("anulowane", "kurier"), []);
});

test("płatność przy odbiorze jest opłacona dopiero po zakończeniu", () => {
  assert.equal(paymentState("pobranie", "wyslane"), "Do zapłaty");
  assert.equal(paymentState("pobranie", "zakonczone"), "Opłacone");
  assert.equal(paymentState("pobranie", "anulowane"), "Bez płatności");
  assert.equal(paymentState("blik", "nowe"), "Opłacone");
  assert.equal(paymentState("blik", "anulowane"), "Zwrócone");
});
