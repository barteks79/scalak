import { count, inArray, sql } from "drizzle-orm";
import { ArrowRightIcon, MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Pills } from "@/components/pills";
import { SalesChart } from "@/components/sales-chart";
import { db } from "@/db";
import { orders, stock } from "@/db/schema";
import { readOffer } from "@/lib/offer";
import { OPEN, orderNumber } from "@/lib/order";
import { catalogue, categories, formatPrice, isLow, plural, variantsOf, withOffer } from "@/lib/products";
import { requireAdmin } from "@/lib/session";
import { pl } from "@/lib/shop";
import { change, DEMO_ORDERS, ranges, summarize, type Day, type Range } from "@/lib/stats";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Panel admina" };

const today = sql`(now() at time zone 'Europe/Warsaw')::date`;

/** Dwa okresy dzień po dniu, także dni bez sprzedaży. Dzień zaczyna się o północy w Polsce. */
const salesByDay = (range: Range) =>
  db.execute<Day>(sql`
    select to_char(day, 'YYYY-MM-DD') as day,
           count(${orders.id})::int as orders,
           coalesce(sum(${orders.total}), 0)::int as revenue
    from generate_series(${today} - ${range * 2 - 1}::int, ${today}, interval '1 day') as day
    left join ${orders} on ${orders.status} <> 'anulowane'
      and ${orders.createdAt} >= day at time zone 'Europe/Warsaw'
      and ${orders.createdAt} < (day + interval '1 day') at time zone 'Europe/Warsaw'
    group by day order by day`);

/** Sprzedaż produktów bez dostawy. Kolory liczą się razem. */
const salesByProduct = (range: Range) =>
  db.execute<{ id: string; pieces: number; revenue: number }>(sql`
    select ${stock.productId} as id,
           sum((item ->> 'quantity')::int)::int as pieces,
           sum((item ->> 'quantity')::int * (item ->> 'price')::int)::int as revenue
    from ${orders}
    cross join jsonb_array_elements(${orders.items}) as item
    join ${stock} on ${stock.variantId} = item ->> 'id'
    where ${orders.status} <> 'anulowane'
      and ${orders.createdAt} >= (${today} - ${range - 1}::int)::timestamp at time zone 'Europe/Warsaw'
    group by 1 order by 3 desc`);

export default function OverviewPage({ searchParams }: PageProps<"/panel">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Ładowanie…</p>}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: Pick<PageProps<"/panel">, "searchParams">) {
  await requireAdmin();
  const asked = Number((await searchParams).dni);
  const range: Range = asked in ranges ? (asked as Range) : 30;

  const [days, sold, open, offer] = await Promise.all([
    salesByDay(range),
    salesByProduct(range),
    db.select({ status: orders.status, n: count() }).from(orders).where(inArray(orders.status, OPEN)).groupBy(orders.status),
    readOffer(),
  ]);
  const { now, before, bars } = summarize(days, range);
  const waiting = (status: string) => open.find((o) => o.status === status)?.n ?? 0;
  const low = withOffer(offer).filter((p) => variantsOf(p).some(isLow)).length;
  const fresh = waiting("nowe");
  const working = waiting("realizacja");

  const products = sold.flatMap((s) => {
    const product = catalogue.find((p) => p.id === s.id);
    return product ? [{ ...s, name: product.name, category: product.category }] : [];
  });
  const byCategory = categories
    .map((c) => {
      const own = products.filter((p) => p.category === c.id);
      return {
        id: c.id,
        name: c.name,
        pieces: own.reduce((n, p) => n + p.pieces, 0),
        revenue: own.reduce((n, p) => n + p.revenue, 0),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  return (
    <>
      <h2 className="sr-only">Do zrobienia</h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        <Todo n={fresh} href="/panel/zamowienia?status=nowe">
          {plural(fresh, "nowe zamówienie", "nowe zamówienia", "nowych zamówień")}
        </Todo>
        <Todo n={working} href="/panel/zamowienia?status=realizacja">
          w&nbsp;realizacji
        </Todo>
        <Todo n={low} href="/panel/oferta?stan=niski">
          {plural(low, "produkt", "produkty", "produktów")} do uzupełnienia
        </Todo>
      </ul>

      <div className="mt-12 mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl lg:text-3xl">Wyniki</h2>
        <Pills
          label="Okres"
          items={Object.entries(ranges).map(([days, { name }]) => ({
            href: `/panel?dni=${days}`,
            name,
            active: Number(days) === range,
          }))}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className={cn(card, "lg:col-span-2")}>
          <h3 className="text-lg text-muted-foreground">Sprzedaż w&nbsp;złotych</h3>
          <p className="mt-2 text-5xl font-semibold tracking-tight">{formatPrice(now.revenue)}</p>
          <Trend now={now.revenue} before={before.revenue} range={range} />
          <SalesChart bars={bars} every={{ 7: 1, 30: 5, 84: 3 }[range]} />
        </section>
        <div className="grid gap-5 sm:max-lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr]">
          <section className={card}>
            <h3 className="text-lg text-muted-foreground">Zamówienia</h3>
            <p className="mt-2 text-4xl font-semibold tracking-tight">{now.orders}</p>
            <Trend now={now.orders} before={before.orders} range={range} />
          </section>
          <section className={card}>
            <h3 className="text-lg text-muted-foreground">Średnie zamówienie</h3>
            <p className="mt-2 text-4xl font-semibold tracking-tight">{formatPrice(now.average)}</p>
            <Trend now={now.average} before={before.average} range={range} />
          </section>
          <section className={cn(card, "sm:max-lg:col-span-2")}>
            <h3 className="text-lg text-muted-foreground">Kategorie</h3>
            <Ranking rows={byCategory} />
          </section>
        </div>
        <section className={cn(card, "lg:col-span-3")}>
          <h3 className="text-lg text-muted-foreground">Najlepiej sprzedają się</h3>
          <Ranking rows={products.slice(0, 6)} className="lg:grid-cols-2 lg:gap-x-12" />
        </section>
      </div>
      <p className="mt-6 max-w-[75ch] text-muted-foreground">
        Bez anulowanych zamówień. Sprzedaż obejmuje dostawę, a&nbsp;rankingi tylko produkty. Zamówienia do{" "}
        <span className="whitespace-nowrap">{orderNumber(DEMO_ORDERS)}</span> są przykładowe.
      </p>
    </>
  );
}

const card = "rounded-2xl border p-5 sm:p-6";

function Todo({ n, href, children }: { n: number; href: string; children: ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="group flex h-full items-center gap-3 rounded-2xl bg-muted p-5 transition-colors outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="text-3xl font-semibold tracking-tight">{n}</span>
        <span className="flex-1 font-medium">{children}</span>
        <ArrowRightIcon aria-hidden className="size-5 shrink-0 transition-transform motion-safe:group-hover:translate-x-1" />
      </Link>
    </li>
  );
}

function Trend({ now, before, range }: { now: number; before: number; range: Range }) {
  const percent = change(now, before);
  if (percent === null) return <p className="mt-2 text-muted-foreground">Brak wcześniejszych danych</p>;
  const Icon = percent > 0 ? TrendingUpIcon : percent < 0 ? TrendingDownIcon : MinusIcon;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
      <span
        className={cn(
          "flex items-center gap-1.5 font-medium",
          percent > 0 ? "text-green-700" : percent < 0 ? "text-destructive" : "text-foreground",
        )}
      >
        <Icon aria-hidden className="size-4" />
        {percent > 0 && "+"}
        {String(percent).replace("-", "−")}%
      </span>
      wobec {ranges[range].before}
    </p>
  );
}

function Ranking({
  rows,
  className,
}: {
  rows: { id: string; name: string; pieces: number; revenue: number }[];
  className?: string;
}) {
  const most = Math.max(...rows.map((r) => r.revenue), 1);
  if (rows.length === 0) return <p className="mt-4 text-muted-foreground">W&nbsp;tym okresie nic się nie sprzedało.</p>;
  return (
    <ol className={cn("mt-5 grid gap-4", className)}>
      {rows.map((r) => (
        <li key={r.id}>
          <p className="flex items-baseline justify-between gap-4">
            <span className="min-w-0">
              {pl(r.name)} <span className="whitespace-nowrap text-muted-foreground">{r.pieces} szt.</span>
            </span>
            <span className="font-medium whitespace-nowrap">{formatPrice(r.revenue)}</span>
          </p>
          <span aria-hidden className="mt-1.5 block h-2 rounded-r-[4px] bg-primary" style={{ width: `${(r.revenue / most) * 100}%` }} />
        </li>
      ))}
    </ol>
  );
}
