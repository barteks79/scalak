import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_BODY } from "./message.ts";
import { catalogue, variantsOf } from "./products.ts";
import {
  COOKIE_LIMIT,
  fitMessages,
  fitOrders,
  moveStock,
  orderRows,
  packMessages,
  packOffer,
  packOrders,
  unpackMessages,
  unpackOffer,
  unpackOrders,
} from "./visitor.ts";

const [cable] = variantsOf(catalogue[0]);
const order = (id, extra) => ({
  id,
  userId: "klient",
  createdAt: 1_766_500_000,
  name: "Łucja Ż.",
  delivery: "kurier",
  payment: "blik",
  status: "nowe",
  items: [{ id: cable.id, name: cable.name, quantity: 2, price: 99 }],
  ...extra,
});
const offer = Object.fromEntries(catalogue.map((p) => [p.id, { price: p.price, oldPrice: p.oldPrice ?? null, stock: p.stock }]));
const forge = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

test("zmiany gościa wracają z ciasteczka takie same", () => {
  const changes = { orders: [order(1005), order(1006, { status: "wyslane" })], statuses: { 998: "anulowane" } };
  assert.deepEqual(unpackOrders(packOrders(changes)), changes);
  assert.deepEqual(unpackOffer(packOffer(offer)), offer);
  assert.ok(packOffer(offer).length < COOKIE_LIMIT);
});

/** Pełne ciasteczko: jeszcze jedno takie samo zamówienie już się nie mieści. */
const full = (statuses) => {
  const orders = [];
  while (fitOrders({ orders: [...orders, order(1001 + orders.length)], statuses }, 0).removed === 0) orders.push(order(1001 + orders.length));
  return orders;
};

test("dopóki zmiany się mieszczą, nic nie trzeba usuwać", () => {
  const orders = full({ 998: "wyslane" });
  assert.ok(orders.length >= 10);
  assert.deepEqual(fitOrders({ orders, statuses: { 998: "wyslane" } }, 1001), { orders, statuses: { 998: "wyslane" }, removed: 0 });
});

test("gdy brakuje miejsca, ustępuje 5 najstarszych zamówień, ale nie to, którego dotyczy zmiana", () => {
  const before = full({ 998: "wyslane" });
  const orders = [...before, order(1001 + before.length)];
  const newest = fitOrders({ orders, statuses: { 998: "wyslane" } }, orders.at(-1).id);
  assert.equal(newest.removed, 5);
  assert.deepEqual(newest.orders, orders.slice(5));
  assert.deepEqual(newest.statuses, { 998: "wyslane" });

  const oldest = fitOrders({ orders, statuses: {} }, 1001);
  assert.deepEqual(oldest.orders, [orders[0], ...orders.slice(6)]);
});

test("bez własnych zamówień ustępują statusy, a gdy 5 to za mało, znika więcej", () => {
  const statuses = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [500 + i, "realizacja"]));
  const kept = fitOrders({ orders: [order(1005)], statuses }, 500);
  assert.ok(kept.removed > 5);
  assert.ok(packOrders(kept).length <= COOKIE_LIMIT);
  assert.deepEqual(kept.orders, []);
  assert.equal(kept.statuses[500], "realizacja");
  assert.equal(kept.statuses[501], undefined);
  assert.equal(kept.statuses[699], "realizacja");
});

test("uszkodzone i podrobione ciasteczko niczego nie psuje", () => {
  const nothing = { orders: [], statuses: {} };
  for (const text of [undefined, "", "%%%", forge(null), forge("tekst"), forge([1, 2]), forge([[[1005]], null])])
    assert.deepEqual(unpackOrders(text), nothing);
  assert.deepEqual(unpackOrders(forge([[], { 998: "zmyslony", abc: "nowe" }])), nothing);
  assert.deepEqual(unpackOrders(packOrders({ orders: [order(1005, { name: "a\0b" })], statuses: {} })), nothing);

  const id = catalogue[0].id;
  for (const row of [null, [], [-5, 0, 1], [99, 0, 1.5], [99, 0, "1"], [99, 50, 1]])
    assert.deepEqual(unpackOffer(forge({ [id]: row })), {});
  assert.deepEqual(unpackOffer(forge({ zmyslony: [99, 0, 1] })), {});
});

test("wiadomości wracają takie same, a najdłuższa możliwa mieści się w ciasteczku", () => {
  const message = (body, name = "Łucja Ż.") => ({ createdAt: 1_766_500_000, name, body });
  const few = [message("Zalany iPad.\n„Nie działa”"), message("Dziękuję 👋")];
  assert.deepEqual(unpackMessages(packMessages(few)), few);

  const longest = message("修".repeat(MAX_BODY), "修".repeat(100));
  const kept = fitMessages([...few, ...few, longest]);
  assert.ok(packMessages(kept.messages).length <= COOKIE_LIMIT);
  assert.deepEqual(kept, { messages: [longest], removed: 4 });
  assert.deepEqual(fitMessages(few), { messages: few, removed: 0 });

  for (const text of [undefined, "%%%", forge(null), forge([[1], [1, "Jan K.", "a\0b"], [1, "Jan K.", " "], ["1", "Jan K.", "a"]])])
    assert.deepEqual(unpackMessages(text), []);
});

test("zamówienie zdejmuje sztuki, a anulowanie je oddaje", () => {
  const { items } = order(1005);
  const productId = catalogue[0].id;
  const before = offer[productId].stock[cable.id];
  const taken = moveStock(offer, items, -1);
  assert.deepEqual(Object.keys(taken), [productId]);
  assert.equal(taken[productId].stock[cable.id], before - 2);
  assert.equal(offer[productId].stock[cable.id], before);
  assert.deepEqual(moveStock({ ...offer, ...taken }, items, 1)[productId], offer[productId]);
});

test("wiersz do tabeli zamówień ma kwotę z dostawą i żadnych danych kontaktowych", () => {
  const [row] = orderRows([order(1005)]);
  assert.equal(row.total, 2 * 99 + 15);
  assert.deepEqual([row.email, row.phone, row.address], ["", "", null]);
});
