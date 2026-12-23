import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOut } from "@/components/sign-out";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { auth } from "@/lib/auth";
import { deliveries, orderNumber, payments, shortName } from "@/lib/order";
import { formatPrice } from "@/lib/products";
import { pl } from "@/lib/shop";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Zamówienia" };

export default function PanelPage() {
  return (
    <div className="wrap py-8 lg:py-14">
      <Suspense fallback={<p className="text-muted-foreground">Ładowanie panelu…</p>}>
        <Panel />
      </Suspense>
    </div>
  );
}

const date = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Warsaw" });

async function Panel() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/logowanie");

  // Bez e-maila, telefonu i adresu: hasło do konta pokazowego jest jawne, więc tę listę może obejrzeć każdy.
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
    .orderBy(desc(orders.id))
    .limit(50);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl lg:text-[3.25rem]">Zamówienia</h1>
          <p className="mt-4 text-lg text-muted-foreground">Zalogowano jako {session.user.email}.</p>
        </div>
        <SignOut />
      </div>

      {recent.length === 0 ? (
        <p className="mt-8 rounded-xl border bg-muted p-8 text-2xl font-medium">
          Nie ma jeszcze zamówień. Złóż pierwsze w&nbsp;sklepie.
        </p>
      ) : (
        <div role="region" aria-label="Lista zamówień" tabIndex={0} className="mt-8 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-4xl text-left [&_td]:px-4 [&_td]:py-4 [&_td]:align-top [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
            <thead className="bg-muted text-sm text-muted-foreground">
              <tr>
                <th scope="col">Numer</th>
                <th scope="col">Klient</th>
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
                  <td className="whitespace-nowrap">{shortName(o.name)}</td>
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
      )}
    </>
  );
}
