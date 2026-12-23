// Uruchomienie: node --test src/lib/products.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { catalogue, categories, discount, findProducts, isAvailable, parseOffer, photo, PROMO, variantsOf, withOffer } from "./products.ts";

const variants = catalogue.flatMap(variantsOf);

const ids = (query, device = null) => findProducts(catalogue, device, null, null, query).map((p) => p.id);

test("szukanie pomija polskie znaki, wielkość liter i myślnik", () => {
  assert.deepEqual(ids("ladowarka 35w"), ["ladowarka-35w"]);
  assert.deepEqual(ids("usbc lightning"), ids("USB-C Lightning"));
  assert.deepEqual(ids("ŁADOWARKA 35 W"), ["ladowarka-35w"]);
});

test("puste szukanie nic nie ukrywa, a nieznane słowo ukrywa wszystko", () => {
  assert.equal(ids("  ").length, catalogue.length);
  assert.equal(ids("samsung").length, 0);
});

test("„tylko dostępne” ukrywa dokładnie te produkty, których nie ma w magazynie", () => {
  const available = findProducts(catalogue, null, null, null, "", true);
  assert.ok(available.length < catalogue.length);
  assert.deepEqual(available, catalogue.filter((p) => isAvailable(p)));
});

test("niedostępne są zawsze na końcu, a w obu grupach zostaje wybrana kolejność", () => {
  const order = { polecane: () => 0, najtansze: (a, b) => a.price - b.price, najdrozsze: (a, b) => b.price - a.price };
  for (const [sort, by] of Object.entries(order)) {
    const expected = [catalogue.filter((p) => isAvailable(p)), catalogue.filter((p) => !isAvailable(p))];
    assert.deepEqual(findProducts(catalogue, null, null, sort), expected.flatMap((group) => group.sort(by)), sort);
  }
});

test("szukanie łączy się z wybranym modelem", () => {
  assert.deepEqual(ids("lightning", "iphone-17"), []);
});

test("każdy produkt w każdym kolorze ma zdjęcie i własne id", () => {
  for (const v of variants) assert.ok(existsSync(`public${photo(v)}`), v.id);
  assert.equal(new Set(variants.map((v) => v.id)).size, variants.length);
});

test("promocje zbierają tylko przecenione produkty, a procent nie jest zawyżony", () => {
  const promo = findProducts(catalogue, null, PROMO, null);
  assert.deepEqual(promo, catalogue.filter((p) => p.oldPrice));
  assert.ok(promo.length > 0 && promo.every((p) => p.oldPrice > p.price));
  assert.equal(discount({ price: 49, oldPrice: 99 }), 50);
  assert.equal(discount({ price: 90, oldPrice: 100 }), 10);
  assert.equal(discount({ price: 90 }), 0);
});

test("okładka kategorii to produkt z tej kategorii", () => {
  for (const c of categories) assert.equal(variants.find((v) => v.id === c.cover)?.product.category, c.id);
});

test("szukanie znajduje produkt po kolorze", () => {
  assert.deepEqual(ids("etui różowy"), ["etui-silikon"]);
});

test("cena i stan z bazy zastępują początkowe, a produktu spoza bazy nie da się kupić", () => {
  const live = withOffer({ "etui-silikon": { price: 150, oldPrice: null, stock: { "etui-silikon-granat": 0, "etui-silikon-roz": 2 } } });
  const etui = live.find((p) => p.id === "etui-silikon");
  assert.equal(etui.price, 150);
  assert.equal(discount(etui), 0);
  assert.deepEqual(variantsOf(etui).map((v) => v.stock), [0, 0, 0, 0, 2]);
  assert.deepEqual(live.filter(isAvailable), [etui]);
});

test("panel przyjmuje tylko sensowne ceny i stany znanych produktów", () => {
  const change = { price: 100, oldPrice: 150, stock: { "etui-silikon-granat": 3 } };
  assert.deepEqual(parseOffer("etui-silikon", change), change);
  assert.ok(parseOffer("etui-silikon", { ...change, oldPrice: null, stock: {} }));
  for (const bad of [
    { price: 0 }, { price: 9.5 }, { price: "100" }, { price: 20_001 }, { oldPrice: 100 }, { oldPrice: undefined },
    { stock: { "etui-silikon-granat": -1 } }, { stock: { "etui-silikon-granat": 1000 } }, { stock: { "kabel-usbc-1m": 1 } }, { stock: { toString: 1 } },
  ]) assert.equal(parseOffer("etui-silikon", { ...change, ...bad }), null, JSON.stringify(bad));
  assert.equal(parseOffer("nie-ma", change), null);
  for (const junk of [undefined, null, "x", []]) assert.equal(parseOffer("etui-silikon", junk), null);
});
