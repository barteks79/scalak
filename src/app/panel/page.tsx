import { count, inArray, sql } from "drizzle-orm";
import { ArrowRightIcon, MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Line, Loading } from "@/components/loading";
import { CategoryPie } from "@/components/panel-charts";
import { Pills, PillsSkeleton } from "@/components/pills";
import { SalesChart } from "@/components/sales-chart";
import { Skeleton } from "@/components/ui/skeleton";
import { Results } from "@/components/view-switch";
import { db } from "@/db";
import { orders, stock } from "@/db/schema";
import { visibleOrders } from "@/lib/demo";
import { readOffer } from "@/lib/offer";
import { OPEN, orderNumber } from "@/lib/order";
import { catalogue, categories, formatPrice, isLow, photo, plural, variantsOf, withOffer } from "@/lib/products";
import { requireAdmin } from "@/lib/session";
import { pl } from "@/lib/shop";
import { change, DEMO_ORDERS, ranges, summarize, type Day, type Range } from "@/lib/stats";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Panel admina" };

const DEFAULT_RANGE: Range = 7;

type Source = Awaited<ReturnType<typeof visibleOrders>>;
const today = sql`(now() at time zone 'Europe/Warsaw')::date`;

/** Dwa okresy dzień po dniu, także dni bez sprzedaży. Dzień zaczyna się o północy w Polsce. */
const salesByDay = (source: Source, range: Range) =>
  db.execute<Day>(sql`
    with orders as (${source._.sql})
    select to_char(day, 'YYYY-MM-DD') as day,
           count(${orders.id})::int as orders,
           coalesce(sum(${orders.total}), 0)::int as revenue
    from generate_series(${today} - ${range * 2 - 1}::int, ${today}, interval '1 day') as day
    left join ${orders} on ${orders.status} <> 'anulowane'
      and ${orders.createdAt} >= day at time zone 'Europe/Warsaw'
      and ${orders.createdAt} < (day + interval '1 day') at time zone 'Europe/Warsaw'
    group by day order by day`);

/** Sprzedaż produktów bez dostawy. Kolory liczą się razem. */
const salesByProduct = (source: Source, range: Range) =>
  db.execute<{ id: string; pieces: number; revenue: number }>(sql`
    with orders as (${source._.sql})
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
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: Pick<PageProps<"/panel">, "searchParams">) {
  await requireAdmin();
  const asked = Number((await searchParams).dni);
  const range: Range = asked in ranges ? (asked as Range) : DEFAULT_RANGE;

  const source = await visibleOrders();
  const [days, sold, open, offer] = await Promise.all([
    salesByDay(source, range),
    salesByProduct(source, range),
    db
      .with(source)
      .select({ status: orders.status, n: count() })
      .from(orders)
      .where(inArray(orders.status, OPEN))
      .groupBy(orders.status),
    readOffer(),
  ]);
  const { now, before, bars } = summarize(days, range);
  const waiting = (status: string) => open.find((o) => o.status === status)?.n ?? 0;
  const low = withOffer(offer).filter((p) => variantsOf(p).some(isLow)).length;
  const fresh = waiting("nowe");
  const working = waiting("realizacja");

  const products = sold.flatMap((s) => {
    const product = catalogue.find((p) => p.id === s.id);
    return product ? [{ ...s, name: product.name, category: product.category, image: photo(variantsOf(product)[0]) }] : [];
  });
  const total = products.reduce((n, p) => n + p.revenue, 0);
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
  const withShare = <T extends { name: string; revenue: number }>(row: T) => ({
    ...row,
    name: pl(row.name),
    share: Math.round((row.revenue / total) * 100),
  });
  const nothing = total === 0 && (
    <p className="mt-4 text-muted-foreground">W&nbsp;tym okresie nic się nie sprzedało.</p>
  );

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
            href: Number(days) === DEFAULT_RANGE ? "/panel" : `/panel?dni=${days}`,
            name,
            active: Number(days) === range,
          }))}
        />
      </div>

      <Results skeleton={<StatsSkeleton />}>
        <div className="grid gap-5 lg:grid-cols-3">
          <section className={cn(card, "relative min-w-0 lg:col-span-2")}>
            <h3 className="text-lg text-muted-foreground">Sprzedaż w&nbsp;złotych</h3>
            <p className="mt-2 text-5xl font-semibold tracking-tight">{formatPrice(now.revenue)}</p>
            <Trend now={now.revenue} before={before.revenue} range={range} />
            <SalesChart bars={bars} />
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
              {nothing || <CategoryPie rows={byCategory.map(withShare)} />}
            </section>
          </div>
          <section className={cn(card, "lg:col-span-3")}>
            <h3 className="text-lg text-muted-foreground">Najlepiej sprzedają się</h3>
            {nothing || <Bestsellers rows={products.slice(0, 6).map(withShare)} />}
          </section>
        </div>
      </Results>
      <p className="mt-6 max-w-[75ch] text-muted-foreground">
        Bez anulowanych zamówień. Sprzedaż obejmuje dostawę, a&nbsp;rankingi tylko produkty. Zamówienia do{" "}
        <span className="whitespace-nowrap">{orderNumber(DEMO_ORDERS)}</span> są przykładowe.
      </p>
    </>
  );
}

const card = "rounded-2xl border p-5 sm:p-6";

/** Najpierw lewa kolumna, potem prawa. */
const ranking = "mt-5 grid gap-x-12 gap-y-6 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-3";

/** Najdłuższy pasek ma pierwszy produkt, a reszta jest do niego porównana. */
function Bestsellers({
  rows,
}: {
  rows: { id: string; name: string; image: string; pieces: number; revenue: number; share: number }[];
}) {
  return (
    <ol className={ranking}>
      {rows.map((r) => (
        <li key={r.id} className="flex items-center gap-3 sm:gap-4">
          <Image src={r.image} alt="" width={800} height={800} sizes="64px" className="size-14 shrink-0 rounded-xl bg-tile sm:size-16" />
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline justify-between gap-2 font-medium">
              {r.name}
              <span className="whitespace-nowrap">{formatPrice(r.revenue)}</span>
            </p>
            <div aria-hidden className="my-1.5 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary duration-1000 motion-safe:animate-in motion-safe:slide-in-from-left motion-safe:transition-[width]"
                style={{ width: `${(r.revenue / rows[0].revenue) * 100}%` }}
              />
            </div>
            <p className="flex justify-between gap-4 text-sm text-muted-foreground">
              {r.pieces}&nbsp;szt.
              <span>{r.share}% sprzedaży</span>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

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

function OverviewSkeleton() {
  return (
    <Loading>
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl bg-muted p-5">
            <Line className="w-5 text-3xl" />
            <Line className="w-32" />
          </div>
        ))}
      </div>
      <div className="mt-12 mb-5 flex flex-wrap items-center justify-between gap-4">
        <Line className="w-24 text-2xl lg:text-3xl" />
        <PillsSkeleton widths={["w-18", "w-20", "w-28"]} />
      </div>
      <StatsSkeleton />
      <Line className="mt-6 w-[65ch]" />
    </Loading>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className={cn(card, "relative min-w-0 lg:col-span-2")}>
        <StatSkeleton className="w-48 text-5xl" />
        <Skeleton className="mt-4 h-10 w-54 rounded-lg sm:absolute sm:top-6 sm:right-6 sm:mt-0" />
        <div className="mt-6 flex h-64 flex-col gap-4 lg:h-104">
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="min-h-0 w-full flex-1 fill-foreground/10 motion-safe:animate-pulse"
          >
            <path d="M0 40V26C8 26 10 12 18 12S28 30 36 30 46 20 54 20 62 4 70 4 80 28 88 28 96 18 100 18V40Z" />
          </svg>
          <Line className="mx-auto w-56 text-sm" />
        </div>
        <Line className="mt-4 w-44" />
      </div>
      <div className="grid gap-5 sm:max-lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr]">
        <div className={card}>
          <StatSkeleton className="w-14 text-4xl" />
        </div>
        <div className={card}>
          <StatSkeleton className="w-28 text-4xl" />
        </div>
        <div className={cn(card, "sm:max-lg:col-span-2")}>
          <Line className="w-24 text-lg" />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
            <Skeleton className="size-40 shrink-0 rounded-full" />
            <div className="grid flex-1 basis-28 grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>
                  <Line className="w-24" />
                  <Line className="w-28 text-sm" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className={cn(card, "lg:col-span-3")}>
        <Line className="w-44 text-lg" />
        <div className={ranking}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-3 sm:gap-4">
              <Skeleton className="size-14 shrink-0 rounded-xl sm:size-16" />
              <div className="flex-1">
                <Line className="w-32" />
                <Skeleton className="my-1.5 h-2 rounded-full" />
                <Line className="w-14 text-sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatSkeleton({ className }: { className: string }) {
  return (
    <>
      <Line className="w-36 text-lg" />
      <Line className={cn("mt-2", className)} />
      <Line className="mt-2 w-60" />
    </>
  );
}
