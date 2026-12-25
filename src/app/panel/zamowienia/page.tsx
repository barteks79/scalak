import { and, count, eq, or, sql } from "drizzle-orm";
import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Line, Loading } from "@/components/loading";
import { Orders, OrdersSkeleton } from "@/components/orders";
import { Pills, PillsSkeleton } from "@/components/pills";
import { Skeleton } from "@/components/ui/skeleton";
import { ViewForm } from "@/components/view-switch";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { visibleOrders } from "@/lib/demo";
import { statuses, type OrderStatus } from "@/lib/order";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Zamówienia w panelu" };

/** Numer („SC-1003” albo „1003”) lub fragment nazwy produktu. */
function matching(query: string) {
  const number = query.replace(/^sc-?/i, "");
  const like = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    /^\d{1,9}$/.test(number) ? eq(orders.id, Number(number)) : undefined,
    sql`exists (select from jsonb_array_elements(${orders.items}) as item where item ->> 'name' ilike ${like})`,
  );
}

export default function ManageOrdersPage({ searchParams }: PageProps<"/panel/zamowienia">) {
  return (
    <Suspense fallback={<ManageOrdersSkeleton />}>
      <ManageOrders searchParams={searchParams} />
    </Suspense>
  );
}

async function ManageOrders({ searchParams }: Pick<PageProps<"/panel/zamowienia">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const status = Object.hasOwn(statuses, String(params.status)) ? (params.status as OrderStatus) : undefined;
  // Postgres nie przyjmuje znaku zerowego.
  const query = String(params.szukaj ?? "").replaceAll("\0", "").trim().slice(0, 100);
  const found = query ? matching(query) : undefined;

  const counts = await db
    .with(await visibleOrders())
    .select({ status: orders.status, n: count() })
    .from(orders)
    .where(found)
    .groupBy(orders.status);
  const href = (to: { status?: string; page?: number }) => {
    const search = new URLSearchParams();
    if (to.status) search.set("status", to.status);
    if (query) search.set("szukaj", query);
    if (to.page) search.set("strona", String(to.page));
    // Bez parametrów to ten sam adres co zakładka panelu, więc po jej kliknięciu filtr też od razu się zaznacza.
    return search.size ? `/panel/zamowienia?${search}` : "/panel/zamowienia";
  };

  return (
    <>
      <h2 className="sr-only">Zamówienia</h2>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Pills
          label="Status"
          items={[
            { href: href({}), name: "Wszystkie", count: counts.reduce((sum, c) => sum + c.n, 0), active: !status },
            ...Object.entries(statuses).map(([id, name]) => ({
              href: href({ status: id }),
              name,
              count: counts.find((c) => c.status === id)?.n ?? 0,
              active: id === status,
            })),
          ]}
        />
        <ViewForm action="/panel/zamowienia" role="search" className="relative max-sm:w-full sm:w-64">
          {status && <input type="hidden" name="status" value={status} />}
          <SearchIcon aria-hidden className="absolute top-3.5 left-3.5 size-4 text-muted-foreground" />
          <input
            key={query}
            type="search"
            name="szukaj"
            defaultValue={query}
            maxLength={100}
            aria-label="Szukaj zamówienia po numerze albo produkcie"
            placeholder="Numer albo produkt"
            className="h-11 w-full appearance-none rounded-lg border border-input bg-card pr-3 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </ViewForm>
      </div>
      <Orders
        manage
        where={and(status && eq(orders.status, status), found)}
        page={params.strona}
        href={(page) => href({ status, page })}
        empty={query ? "Nic nie pasuje do tego wyszukiwania." : "Nie ma zamówień z tym statusem."}
      />
      <p className="mt-6 text-muted-foreground">
        Adresy i&nbsp;telefony są ukryte, bo hasło do tego konta jest jawne.
      </p>
    </>
  );
}

function ManageOrdersSkeleton() {
  return (
    <Loading>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PillsSkeleton widths={["w-38", "w-24", "w-34", "w-30", "w-42", "w-37"]} />
        <Skeleton className="h-11 rounded-lg max-sm:w-full sm:w-64" />
      </div>
      <OrdersSkeleton manage rows={10} />
      <Line className="mt-6 w-lg" />
    </Loading>
  );
}
