import { formatPrice, plural } from "@/lib/products";
import { ticks, type Bar } from "@/lib/stats";
import { cn } from "@/lib/utils";

const date = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" });
const period = (b: Bar) => date.formatRange(new Date(b.from), new Date(b.to));
const count = (n: number) => `${n} ${plural(n, "zamówienie", "zamówienia", "zamówień")}`;
const number = new Intl.NumberFormat("pl-PL");

/** Słupki sprzedaży. `every` mówi, co który słupek ma podpis z datą. */
export function SalesChart({ bars, every }: { bars: Bar[]; every: number }) {
  const axis = ticks(Math.max(...bars.map((b) => b.revenue)));
  const top = axis[axis.length - 1] || 1;
  const height = (value: number) => `${(value / top) * 100}%`;

  return (
    <>
      {/* Czytnik ekranu dostaje te same liczby w tabeli pod wykresem. */}
      <div aria-hidden className="mt-8 grid grid-cols-[auto_1fr] gap-x-3 text-sm text-muted-foreground tabular-nums">
        <div className="relative h-56 lg:h-96">
          {/* Niewidoczna najdłuższa liczba ustala szerokość osi. */}
          <span className="invisible">{number.format(top)}</span>
          {axis.map((value) => (
            <span key={value} className="absolute right-0 translate-y-1/2" style={{ bottom: height(value) }}>
              {number.format(value)}
            </span>
          ))}
        </div>
        <div className="relative">
          {axis.map((value) => (
            <span key={value} className="absolute inset-x-0 border-t" style={{ bottom: height(value) }} />
          ))}
          <div className="absolute inset-0 flex">
            {bars.map((b, i) => (
              // Na najechanie reaguje cała kolumna, bo niski słupek trudno trafić.
              <div key={b.from} className="group relative flex flex-1 items-end justify-center px-px">
                <span
                  className="w-full max-w-6 rounded-t-[4px] bg-primary transition-colors group-hover:bg-foreground"
                  style={{ height: height(b.revenue) }}
                />
                <span
                  className={cn(
                    "pointer-events-none absolute z-10 mb-2 hidden rounded-lg bg-foreground px-3 py-2 whitespace-nowrap text-white shadow-lg group-hover:block",
                    // Dymek przy brzegu wykresu otwiera się do środka.
                    i < bars.length / 3 ? "left-0" : i >= (bars.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                  style={{ bottom: height(b.revenue) }}
                >
                  <span className="block text-base font-semibold">{formatPrice(b.revenue)}</span>
                  <span className="opacity-75">
                    {period(b)}, {count(b.orders)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="col-start-2 mt-2 flex h-5">
          {bars.map((b, i) => {
            const nth = (bars.length - 1 - i) / every;
            return (
              <span key={b.from} className="flex flex-1 justify-center whitespace-nowrap">
                {/* Podpis jest szerszy niż słupek, więc nie zajmuje miejsca i wystaje równo na boki. */}
                {Number.isInteger(nth) && (
                  // Na telefonie więcej niż cztery daty nachodzą na siebie, więc zostaje co druga.
                  <span className={cn("w-0", nth % 2 === 1 && bars.length / every > 4 && "max-sm:hidden")}>
                    <span className="block w-20 -translate-x-1/2 text-center">{date.format(new Date(b.from))}</span>
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>
      <details className="mt-4">
        <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          Pokaż liczby w tabeli
        </summary>
        <div role="region" aria-label="Sprzedaż w tabeli" tabIndex={0} className="mt-3 max-h-72 overflow-y-auto">
          <table className="w-full text-left tabular-nums [&_td]:py-2 [&_td]:text-right [&_th]:py-2 [&_th]:font-medium">
            <thead className="text-sm text-muted-foreground">
              <tr>
                <th scope="col">Data</th>
                <th scope="col" className="text-right">Zamówienia</th>
                <th scope="col" className="text-right">Sprzedaż</th>
              </tr>
            </thead>
            <tbody className="divide-y border-t">
              {bars.map((b) => (
                <tr key={b.from}>
                  <th scope="row">{period(b)}</th>
                  <td>{b.orders}</td>
                  <td>{formatPrice(b.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
