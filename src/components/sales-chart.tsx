import { SalesArea } from "@/components/panel-charts";
import { formatPrice, plural } from "@/lib/products";
import type { Bar } from "@/lib/stats";

const date = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" });
const period = (b: Bar) => date.formatRange(new Date(b.from), new Date(b.to));
const count = (n: number) => `${n} ${plural(n, "zamówienie", "zamówienia", "zamówień")}`;

/** Wykres sprzedaży i te same liczby w tabeli. */
export function SalesChart({ bars }: { bars: Bar[] }) {
  return (
    <>
      <SalesArea
        points={bars.map((b) => ({
          tick: date.format(new Date(b.from)),
          title: `${period(b)}, ${count(b.orders)}`,
          current: b.revenue,
          previous: b.previous,
        }))}
      />
      <details className="mt-4">
        <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          Pokaż liczby w tabeli
        </summary>
        <div role="region" aria-label="Sprzedaż w tabeli" tabIndex={0} className="mt-3 max-h-72 overflow-auto">
          <table className="w-full text-left whitespace-nowrap tabular-nums [&_td]:py-2 [&_td]:pl-4 [&_td]:text-right [&_th]:py-2 [&_th]:font-medium [&_th+th]:pl-4">
            <thead className="text-sm text-muted-foreground">
              <tr>
                <th scope="col">Data</th>
                <th scope="col" className="text-right">Zamówienia</th>
                <th scope="col" className="text-right">Sprzedaż</th>
                <th scope="col" className="text-right">Poprzednio</th>
              </tr>
            </thead>
            <tbody className="divide-y border-t">
              {bars.map((b) => (
                <tr key={b.from}>
                  <th scope="row">{period(b)}</th>
                  <td>{b.orders}</td>
                  <td>{formatPrice(b.revenue)}</td>
                  <td>{formatPrice(b.previous)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
