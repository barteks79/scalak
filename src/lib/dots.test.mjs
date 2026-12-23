import assert from "node:assert/strict";
import { test } from "node:test";
import { makeDots } from "./dots.ts";

const field = { density: () => 0.7, from: [0, 0], reach: 400 };
const client = [0, 0];
const admin = [600, 0];
/** Widoczne kropki: miejsce, rozmiar i kolor. */
const visible = (dots, side) => dots.filter((d) => d[side][0]).map((d) => [d.x, d.y, ...d[side]]);
const settled = (shift) => visible(makeDots(300, 300, { ...field, shift }), "after");

test("przejście zaczyna się od jednego wzoru, a kończy na drugim", () => {
  const change = makeDots(300, 300, { ...field, previous: client, shift: admin });
  assert.deepEqual(visible(change, "before"), settled(client));
  assert.deepEqual(visible(change, "after"), settled(admin));
  assert.notDeepEqual(settled(client), settled(admin));
});

test("przy zmianie wzoru rzadka siatka stoi w miejscu", () => {
  const grid = (shift) => makeDots(300, 300, { ...field, shift }).filter((d) => d.grid).map((d) => [d.x, d.y]);
  assert.deepEqual(grid(client), grid(admin));
});
