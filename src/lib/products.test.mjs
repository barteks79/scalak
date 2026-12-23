// Uruchomienie: node --test src/lib/products.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { categories, discount, findProducts, photo, products, PROMO, variants } from "./products.ts";

const ids = (query, device = null) => findProducts(device, null, null, query).map((p) => p.id);

test("szukanie pomija polskie znaki, wielkość liter i myślnik", () => {
  assert.deepEqual(ids("ladowarka 35w"), ["ladowarka-35w"]);
  assert.deepEqual(ids("usbc lightning"), ids("USB-C Lightning"));
  assert.deepEqual(ids("ŁADOWARKA 35 W"), ["ladowarka-35w"]);
});

test("puste szukanie nic nie ukrywa, a nieznane słowo ukrywa wszystko", () => {
  assert.equal(ids("  ").length, products.length);
  assert.equal(ids("samsung").length, 0);
});

test("„tylko dostępne” ukrywa dokładnie te produkty, których nie ma w magazynie", () => {
  const available = findProducts(null, null, null, "", true);
  assert.ok(available.length < products.length);
  assert.deepEqual(available, products.filter((p) => p.stock > 0));
});

test("niedostępne są zawsze na końcu, a w obu grupach zostaje wybrana kolejność", () => {
  const order = { polecane: () => 0, najtansze: (a, b) => a.price - b.price, najdrozsze: (a, b) => b.price - a.price };
  for (const [sort, by] of Object.entries(order)) {
    const expected = [products.filter((p) => p.stock > 0), products.filter((p) => p.stock === 0)];
    assert.deepEqual(findProducts(null, null, sort), expected.flatMap((group) => group.sort(by)), sort);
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
  const promo = findProducts(null, PROMO, null);
  assert.deepEqual(promo, products.filter((p) => p.oldPrice));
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
