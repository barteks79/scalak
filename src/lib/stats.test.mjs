import assert from "node:assert/strict";
import { test } from "node:test";
import { change, summarize, ticks } from "./stats.ts";

const days = (n, value) =>
  Array.from({ length: n }, (_, i) => ({ day: `d${i}`, orders: 1, revenue: value(i) }));

test("okres bieżący i poprzedni nie mieszają się", () => {
  const { now, before, bars } = summarize(days(14, (i) => (i < 7 ? 100 : 300)), 7);
  assert.deepEqual(now, { orders: 7, revenue: 2100, average: 300 });
  assert.deepEqual(before, { orders: 7, revenue: 700, average: 100 });
  assert.deepEqual(bars.map((b) => b.from), ["d7", "d8", "d9", "d10", "d11", "d12", "d13"]);
});

test("12 tygodni to 12 słupków, a ich suma zgadza się z całością", () => {
  const { now, bars } = summarize(days(168, (i) => i), 84);
  assert.equal(bars.length, 12);
  assert.deepEqual([bars[0].from, bars[0].to, bars[11].to], ["d84", "d90", "d167"]);
  assert.equal(bars.reduce((n, b) => n + b.revenue, 0), now.revenue);
});

test("brak sprzedaży nie dzieli przez zero", () => {
  assert.equal(summarize([], 7).now.average, 0);
  assert.equal(change(100, 0), null);
  assert.equal(change(150, 100), 50);
  assert.equal(change(0, 100), -100);
});

test("podziałka jest okrągła i mieści największą wartość", () => {
  assert.deepEqual(ticks(0), [0]);
  assert.deepEqual(ticks(3), [0, 1, 2, 3]);
  assert.deepEqual(ticks(1999), [0, 500, 1000, 1500, 2000]);
  for (const max of [1, 7, 99, 812, 2400, 98_765]) {
    const all = ticks(max);
    assert.ok(all.at(-1) >= max && all.length <= 6, `${max}: ${all}`);
  }
});
