import { formatPrice, type Product } from "@/lib/products";

/** Czytniki ekranu zwykle pomijają samo przekreślenie, stąd ukryte podpisy. */
export function Price({ product: p }: { product: Product }) {
  if (!p.oldPrice) return formatPrice(p.price);
  return (
    <>
      <span className="sr-only">Cena promocyjna: </span>
      <span className="font-semibold text-green-700">{formatPrice(p.price)}</span>{" "}
      <span className="sr-only">zamiast </span>
      <s className="ml-1 text-[0.85em] font-normal text-muted-foreground">{formatPrice(p.oldPrice)}</s>
    </>
  );
}
