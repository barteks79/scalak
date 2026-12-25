import { count, desc, type SQL } from "drizzle-orm";
import { Line } from "@/components/loading";
import { StatusName, StatusSelect } from "@/components/order-status";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Results, ViewLink } from "@/components/view-switch";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { visibleOrders } from "@/lib/demo";
import { deliveries, orderNumber, payments, paymentState, shortName } from "@/lib/order";
import { formatPrice } from "@/lib/products";
import { pl } from "@/lib/shop";
import { cn } from "@/lib/utils";

const PAGE = 20;
const frame = "mt-6 overflow-x-auto rounded-xl border";
const table =
  "w-full min-w-5xl text-left [&_td]:px-4 [&_td]:py-4 [&_td]:align-top [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium";
export const date = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Warsaw" });
const states = { "Do zapłaty": "bg-secondary", Opłacone: "bg-green-700 text-white" } as Record<string, string>;

/** Zamówienia od najnowszych. `manage` to widok admina: pokazuje klientów i pozwala zmieniać status. */
export async function Orders({
  where,
  page,
  href,
  empty,
  manage = false,
}: {
  where?: SQL;
  /** Numer strony prosto z adresu. */
  page: unknown;
  href: (page: number) => string;
  empty: string;
  manage?: boolean;
}) {
  const source = await visibleOrders();
  const [{ all }] = await db.with(source).select({ all: count() }).from(orders).where(where);
  const skeleton = <OrdersSkeleton manage={manage} rows={10} />;
  if (all === 0)
    return (
      <Results skeleton={skeleton}>
        <p className="mt-6 rounded-xl border bg-muted p-8 text-2xl font-medium">{pl(empty)}</p>
      </Results>
    );

  const pages = Math.ceil(all / PAGE);
  const current = Math.min(Math.max(Math.trunc(Number(page)) || 1, 1), pages);
  // Bez e-maila, telefonu i adresu: hasła do kont pokazowych są jawne, więc tę listę może obejrzeć każdy.
  const shown = await db
    .with(source)
    .select({
      id: orders.id,
      createdAt: orders.createdAt,
      name: orders.name,
      items: orders.items,
      delivery: orders.delivery,
      payment: orders.payment,
      total: orders.total,
      status: orders.status,
    })
    .from(orders)
    .where(where)
    .orderBy(desc(orders.id))
    .limit(PAGE)
    .offset((current - 1) * PAGE);

  return (
    <>
      <Results skeleton={skeleton}>
        <div role="region" aria-label="Lista zamówień" tabIndex={0} className={frame}>
          <table className={table}>
            <thead className="bg-muted text-sm text-muted-foreground">
              <tr>
                <th scope="col">Numer</th>
                <th scope="col">Status</th>
                {manage && <th scope="col">Klient</th>}
                <th scope="col">Produkty</th>
                <th scope="col">Dostawa</th>
                <th scope="col">Płatność</th>
                <th scope="col" className="text-right">
                  Kwota
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((o) => {
                const state = paymentState(o.payment, o.status);
                return (
                  <tr key={o.id}>
                    <th scope="row" className="align-top whitespace-nowrap">
                      {orderNumber(o.id)}
                      <span className="block text-sm font-normal text-muted-foreground">{date.format(o.createdAt)}</span>
                    </th>
                    <td>
                      {manage ? (
                        <StatusSelect id={o.id} status={o.status} delivery={o.delivery} />
                      ) : (
                        <StatusName status={o.status} />
                      )}
                    </td>
                    {manage && <td className="whitespace-nowrap">{shortName(o.name)}</td>}
                    <td>
                      <ul>
                        {o.items.map((l) => (
                          <li key={l.id}>
                            {l.quantity} × {pl(l.name)}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="whitespace-nowrap">{deliveries[o.delivery].name}</td>
                    <td className="whitespace-nowrap">
                      {payments[o.payment].name}
                      <span className={cn("mt-1 block w-fit rounded-full px-2.5 py-0.5 text-sm", states[state] ?? "bg-muted")}>
                        {state}
                      </span>
                    </td>
                    <td className="text-right font-medium whitespace-nowrap">{formatPrice(o.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Results>
      {pages > 1 && (
        <nav aria-label="Strony" className="mt-5 flex items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Strona {current} z&nbsp;{pages}
          </p>
          <div className="flex gap-2">
            {[
              { to: current - 1, name: "Nowsze" },
              { to: current + 1, name: "Starsze" },
            ].map(
              ({ to, name }) =>
                to >= 1 &&
                to <= pages && (
                  <ViewLink key={name} href={href(to)} className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base")}>
                    {name}
                  </ViewLink>
                ),
            )}
          </div>
        </nav>
      )}
    </>
  );
}

export function OrdersSkeleton({ rows, manage = false }: { rows: number; manage?: boolean }) {
  return (
    <div className={cn(frame, "overflow-hidden")}>
      <table className={table}>
        <thead className="bg-muted text-sm">
          <tr>
            {Array.from({ length: manage ? 7 : 6 }, (_, i) => (
              <th key={i}>
                <Line className="w-12" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i}>
              <th className="align-top">
                <Line className="w-20" />
                <Line className="w-32 text-sm" />
              </th>
              <td>{manage ? <Skeleton className="h-10 w-40" /> : <Line className="w-28" />}</td>
              {manage && (
                <td>
                  <Line className="w-18" />
                </td>
              )}
              <td className="w-full">
                <Line className={i % 3 ? "w-48" : "w-60"} />
              </td>
              <td>
                <Line className="w-36" />
              </td>
              <td>
                <Line className="w-28" />
                <Skeleton className="mt-1 h-6 w-20 rounded-full" />
              </td>
              <td>
                <Line className="w-12" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
