import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { OfferEditor } from "@/components/offer-editor";
import { Pills } from "@/components/pills";
import { Price } from "@/components/price";
import { readOffer } from "@/lib/offer";
import { isAvailable, isLow, photo, variantsOf, withOffer } from "@/lib/products";
import { requireAdmin } from "@/lib/session";
import { pl } from "@/lib/shop";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Oferta w panelu" };

export default function OfferPage({ searchParams }: PageProps<"/panel/oferta">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Ładowanie…</p>}>
      <OfferTable searchParams={searchParams} />
    </Suspense>
  );
}

async function OfferTable({ searchParams }: Pick<PageProps<"/panel/oferta">, "searchParams">) {
  await requireAdmin();
  const onlyLow = (await searchParams).stan === "niski";
  const products = withOffer(await readOffer());
  const low = products.filter((p) => variantsOf(p).some(isLow));

  return (
    <>
      <h2 className="sr-only">Oferta</h2>
      <Pills
        label="Stan magazynu"
        items={[
          { href: "/panel/oferta", name: "Wszystkie", count: products.length, active: !onlyLow },
          { href: "/panel/oferta?stan=niski", name: "Do uzupełnienia", count: low.length, active: onlyLow },
        ]}
      />
      {onlyLow && low.length === 0 ? (
        <p className="mt-6 rounded-xl border bg-muted p-8 text-2xl font-medium">Niczego nie brakuje.</p>
      ) : (
        <div role="region" aria-label="Lista produktów" tabIndex={0} className="relative mt-6 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-3xl text-left [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
            <thead className="bg-muted text-sm text-muted-foreground">
              <tr>
                <th scope="col">Produkt</th>
                <th scope="col">Cena</th>
                <th scope="col">Sztuki</th>
                <th scope="col">
                  <span className="sr-only">Edycja</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(onlyLow ? low : products).map((p) => {
                const variants = variantsOf(p);
                return (
                  <tr key={p.id}>
                    <th scope="row">
                      <span className="flex items-center gap-4">
                        <Image src={photo(variants[0])} alt="" width={56} height={56} className="rounded-lg bg-tile" />
                        <span>
                          {pl(p.name)}
                          <span className="block text-sm font-normal text-muted-foreground">{pl(p.spec)}</span>
                        </span>
                      </span>
                    </th>
                    <td className="whitespace-nowrap">
                      <Price product={p} />
                    </td>
                    <td>
                      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        {variants.map((v) => (
                          <li key={v.id} title={v.color?.name} className="flex items-center gap-1.5 tabular-nums">
                            {v.color && (
                              <span
                                aria-hidden
                                style={{ backgroundColor: v.color.hex }}
                                className="size-3.5 rounded-full ring-1 ring-navy/25"
                              />
                            )}
                            {v.color && <span className="sr-only">{v.color.name}: </span>}
                            {v.stock}
                          </li>
                        ))}
                        {variants.some(isLow) && (
                          <li
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-sm",
                              isAvailable(p) ? "bg-amber-100 text-amber-950" : "bg-destructive/10 text-destructive",
                            )}
                          >
                            {isAvailable(p) ? "Kończy się" : "Brak"}
                          </li>
                        )}
                      </ul>
                    </td>
                    <td className="text-right">
                      <OfferEditor
                        id={p.id}
                        name={p.name}
                        price={p.price}
                        oldPrice={p.oldPrice}
                        variants={variants.map((v) => ({ id: v.id, color: v.color?.name, stock: v.stock }))}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
