import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_BODY } from "./message.ts";
import { catalogue, variantsOf } from "./products.ts";
import {
  COOKIE_LIMIT,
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

test("pełne ciasteczko gubi najstarsze zamówienia, a nie najnowsze", () => {
  const orders = Array.from({ length: 100 }, (_, i) => order(1001 + i));
  const packed = packOrders({ orders, statuses: { 998: "wyslane" } });
  const kept = unpackOrders(packed);
  assert.ok(packed.length <= COOKIE_LIMIT);
  assert.ok(kept.orders.length >= 10);
  assert.equal(kept.orders.at(-1).id, 1100);
  assert.deepEqual(kept.statuses, { 998: "wyslane" });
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
  const packed = packMessages([...few, longest]);
  assert.ok(packed.length <= COOKIE_LIMIT);
  assert.deepEqual(unpackMessages(packed).at(-1), longest);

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
