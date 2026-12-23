import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { deliveries, orderNumber, payments, shortName } from "@/lib/order";
import { formatPrice } from "@/lib/products";
import { pl } from "@/lib/shop";
import { cn } from "@/lib/utils";

const date = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Warsaw" });

/** Ostatnie zamówienia jednej osoby (`of` to jej id) albo wszystkich. */
export async function Orders({ of }: { of: string }) {
  const everyone = of === "everyone";
  // Bez e-maila, telefonu i adresu: hasła do kont pokazowych są jawne, więc tę listę może obejrzeć każdy.
  // shortcut: tylko 50 ostatnich zamówień, dodać stronicowanie, gdy będzie ich więcej.
  const recent = await db
    .select({
      id: orders.id,
      createdAt: orders.createdAt,
      name: orders.name,
      items: orders.items,
      delivery: orders.delivery,
      payment: orders.payment,
      total: orders.total,
    })
    .from(orders)
    .where(everyone ? undefined : eq(orders.userId, of))
    .orderBy(desc(orders.id))
    .limit(50);

  return recent.length === 0 ? (
    <p className="mt-8 rounded-xl border bg-muted p-8 text-2xl font-medium">
      Nie ma jeszcze zamówień. Złóż pierwsze w&nbsp;sklepie.
    </p>
  ) : (
    <div role="region" aria-label="Lista zamówień" tabIndex={0} className="mt-8 overflow-x-auto rounded-xl border">
      <table className="w-full min-w-4xl text-left [&_td]:px-4 [&_td]:py-4 [&_td]:align-top [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
        <thead className="bg-muted text-sm text-muted-foreground">
          <tr>
            <th scope="col">Numer</th>
            {everyone && <th scope="col">Klient</th>}
            <th scope="col">Produkty</th>
            <th scope="col">Dostawa</th>
            <th scope="col">Płatność</th>
            <th scope="col" className="text-right">
              Kwota
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {recent.map((o) => (
            <tr key={o.id}>
              <th scope="row" className="align-top whitespace-nowrap">
                {orderNumber(o.id)}
                <span className="block text-sm font-normal text-muted-foreground">{date.format(o.createdAt)}</span>
              </th>
              {everyone && <td className="whitespace-nowrap">{shortName(o.name)}</td>}
              <td>
                <ul>
                  {o.items.map((l) => (
                    <li key={l.id}>
                      {l.quantity} × {pl(l.name)}
                    </li>
                  ))}
                </ul>
              </td>
              <td>{deliveries[o.delivery].name}</td>
              <td>
                {payments[o.payment].name}
                <span
                  className={cn(
                    "mt-1 block w-fit rounded-full px-2.5 py-0.5 text-sm",
                    o.payment === "pobranie" ? "bg-secondary" : "bg-green-700 text-white",
                  )}
                >
                  {o.payment === "pobranie" ? "Do zapłaty" : "Opłacone"}
                </span>
              </td>
              <td className="text-right font-medium whitespace-nowrap">{formatPrice(o.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
