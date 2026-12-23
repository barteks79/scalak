// Obliczenia do panelu. Liczby z bazy przychodzą dzień po dniu, tu powstają z nich okresy i słupki.

/** Zamówienia do tego numeru są przykładowe, dodane przez `pnpm db:setup`. Prawdziwe zaczynają się od następnego. */
export const DEMO_ORDERS = 1000;

/** Zakresy do wyboru: ile dni obejmują i ile dni ma jeden słupek. */
export const ranges = {
  7: { name: "7 dni", before: "poprzednich 7 dni", bucket: 1 },
  30: { name: "30 dni", before: "poprzednich 30 dni", bucket: 1 },
  84: { name: "12 tygodni", before: "poprzednich 12 tygodni", bucket: 7 },
};
export type Range = keyof typeof ranges;

export type Day = { day: string; orders: number; revenue: number };
export type Bar = { from: string; to: string; orders: number; revenue: number };

const sum = (days: Day[]) => {
  const orders = days.reduce((n, d) => n + d.orders, 0);
  const revenue = days.reduce((n, d) => n + d.revenue, 0);
  return { orders, revenue, average: orders ? Math.round(revenue / orders) : 0 };
};

/** `days` to dwa pełne okresy dzień po dniu, od najstarszego. Drugi jest bieżący, a pierwszy służy do porównania. */
export function summarize(days: Day[], range: Range) {
  const current = days.slice(-range);
  const { bucket } = ranges[range];
  const bars: Bar[] = [];
  for (let i = 0; i < current.length; i += bucket) {
    const part = current.slice(i, i + bucket);
    const { orders, revenue } = sum(part);
    bars.push({ from: part[0].day, to: part[part.length - 1].day, orders, revenue });
  }
  return { now: sum(current), before: sum(days.slice(0, -range)), bars };
}

/** Zmiana w procentach albo null, gdy nie ma z czym porównać. */
export const change = (now: number, before: number) => (before ? Math.round(((now - before) / before) * 100) : null);

/** Okrągłe podziałki osi od zera, z ostatnią nie niższą niż największa wartość. */
export function ticks(max: number) {
  const rough = Math.max(max, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough)!);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
