"use client";

import { MinusIcon, PlusIcon, ShoppingBagIcon } from "lucide-react";
import Image from "next/image";
import { createContext, use, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Checkout } from "@/components/checkout";
import { Price } from "@/components/price";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { blues } from "@/lib/dots";
import { cleanCart, type Cart } from "@/lib/order";
import {
  countLabel,
  formatPrice,
  photo,
  variantsOf,
  withOffer,
  type Offer,
  type Product,
  type Variant,
} from "@/lib/products";
import { pl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { OFFER_COOKIE, unpackOffer } from "@/lib/visitor";

const KEY = "koszyk";
/** Zapas na wypadek, gdy przeglądarka blokuje localStorage. Koszyk żyje wtedy do odświeżenia strony. */
let memory = "{}";
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return memory;
  }
};
const parse = (json: string, variants: Variant[]) => {
  try {
    return cleanCart(JSON.parse(json), variants);
  } catch {
    return {};
  }
};
/** Zdarzenie "storage" przeglądarka wysyła tylko do innych kart, więc tę powiadamiamy sami. */
const write = (cart: Cart) => {
  memory = JSON.stringify(cart);
  try {
    localStorage.setItem(KEY, memory);
  } catch {}
  dispatchEvent(new Event("storage"));
};
const subscribe = (listener: () => void) => {
  addEventListener("storage", listener);
  return () => removeEventListener("storage", listener);
};

const readOwnOffer = () =>
  document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${OFFER_COOKIE}=`))
    ?.slice(OFFER_COOKIE.length + 1) ?? "";

const CartContext = createContext<{
  /** Katalog z aktualnymi cenami i stanami. */
  products: Product[];
  variants: Variant[];
  cart: Cart;
  change: (id: string, by: number) => void;
  clear: () => void;
  adds: number;
} | null>(null);

export function useCart() {
  const value = use(CartContext);
  if (!value) throw new Error("useCart wymaga CartProvider");
  return value;
}

/** `visitorChanges` nakłada na wspólną ofertę zmiany z ciasteczka. Dzięki temu strona sklepu może być gotowa z góry. */
export function CartProvider({
  offer,
  visitorChanges,
  children,
}: {
  offer: Offer;
  visitorChanges: boolean;
  children: ReactNode;
}) {
  const own = useSyncExternalStore(subscribe, readOwnOffer, () => "");
  const products = withOffer(visitorChanges ? { ...offer, ...unpackOffer(own) } : offer);
  const variants = products.flatMap(variantsOf);
  const cart = parse(useSyncExternalStore(subscribe, read, () => "{}"), variants);
  const [adds, setAdds] = useState(0);
  const change = (id: string, by: number) => {
    const now = parse(read(), variants);
    write(cleanCart({ ...now, [id]: (now[id] ?? 0) + by }, variants));
    if (by > 0) setAdds((n) => n + 1);
  };
  return (
    <CartContext value={{ products, variants, cart, change, clear: () => write({}), adds }}>{children}</CartContext>
  );
}

/** Fala kwadracików jak w tle strony głównej, tylko drobniejsza. Rozchodzi się raz od krawędzi przycisku. */
function DotWave() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cell = 5;
    const reach = 14;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const width = cv.clientWidth;
    const height = cv.clientHeight;
    cv.width = width * devicePixelRatio;
    cv.height = height * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);

    // Płótno wystaje 16 px poza przycisk o rogach zaokrąglonych promieniem r (rounded-lg).
    const r = 12;
    const dots: { x: number; y: number; start: number; color: string }[] = [];
    for (let y = cell / 2; y < height; y += cell)
      for (let x = cell / 2; x < width; x += cell) {
        const dx = Math.max(Math.abs(x - width / 2) - (width / 2 - 16 - r), 0);
        const dy = Math.max(Math.abs(y - height / 2) - (height / 2 - 16 - r), 0);
        const away = (Math.hypot(dx, dy) - r) / reach;
        if (away < 0.2 || away > 1 || Math.random() < away * 0.7) continue;
        const color = `rgb(${blues[Math.floor(Math.random() * blues.length)]})`;
        dots.push({ x, y, start: away * 0.45 + Math.random() * 0.15, color });
      }

    let raf = 0;
    let began = 0;
    const tick = (now: number) => {
      began ||= now;
      const t = (now - began) / 800;
      ctx.clearRect(0, 0, width, height);
      for (const d of dots) {
        const u = (t - d.start) / 0.4;
        if (u <= 0 || u >= 1) continue;
        const size = 3.8 * Math.sin(u * Math.PI);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.roundRect(d.x - size / 2, d.y - size / 2, size, size, size * 0.32);
        ctx.fill();
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute -top-4 -left-4 size-[calc(100%+2rem)]" />;
}

/** Liczba przewija się w górę, gdy rośnie, i w dół, gdy maleje. */
function RollingCount({ value }: { value: number }) {
  const [{ now, before }, setShown] = useState({ now: value, before: value });
  if (value !== now) setShown({ now: value, before: now });
  const up = now > before;

  return (
    // Stałe miejsce na dwie cyfry, żeby zmiana liczby nie przesuwała nawigacji.
    <span aria-hidden className="grid min-w-5.5 justify-items-center overflow-hidden tabular-nums *:col-start-1 *:row-start-1 *:duration-300 *:ease-out">
      {before !== now && (
        <span
          key={`stara-${before}`}
          className={cn(
            "animate-out fade-out fill-mode-forwards motion-reduce:hidden",
            up ? "slide-out-to-top-full" : "slide-out-to-bottom-full",
          )}
        >
          {before}
        </span>
      )}
      <span
        key={now}
        className={cn(
          before !== now && "motion-safe:animate-in motion-safe:fade-in",
          up ? "slide-in-from-bottom-full" : "slide-in-from-top-full",
        )}
      >
        {now}
      </span>
    </span>
  );
}

export function CartButton() {
  const { variants, cart, change, clear, adds } = useCart();
  const lines = variants.filter((v) => cart[v.id] > 0);
  const count = lines.reduce((sum, v) => sum + cart[v.id], 0);
  const total = lines.reduce((sum, v) => sum + cart[v.id] * v.product.price, 0);

  // Dialog otwiera się dopiero po zamknięciu panelu ("leaving"), żeby nie walczyły o fokus klawiatury.
  const [view, setView] = useState<"cart" | "leaving" | "checkout" | null>(null);

  return (
    <>
      <Sheet
        open={view === "cart"}
        onOpenChange={(open) => setView(open ? "cart" : null)}
        onOpenChangeComplete={(open) => !open && setView((v) => (v === "leaving" ? "checkout" : v))}
      >
        <SheetTrigger
          render={
            <Button
              size="xl"
              className="relative h-11 rounded-lg bg-foreground px-3.5 text-[0.9375rem] hover:bg-foreground/85 md:h-10"
            />
          }
        >
          {/* Nowy klucz odtwarza falę od początku przy każdym dodaniu. */}
          {adds > 0 && <DotWave key={adds} />}
          <ShoppingBagIcon aria-hidden />
          <span className="max-sm:sr-only">Koszyk</span>
          <RollingCount value={count} />
          <span className="sr-only" aria-live="polite">
            {countLabel(count)} w koszyku
          </span>
        </SheetTrigger>
        <SheetContent className="text-base data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader className="p-6 pb-0">
            <SheetTitle className="text-2xl">Koszyk</SheetTitle>
            <SheetDescription className="text-base">
              {count === 0 ? "Nic tu jeszcze nie ma." : countLabel(count)}
            </SheetDescription>
          </SheetHeader>
          <ul className="flex-1 overflow-y-auto px-6">
            {lines.map((v) => (
              <li key={v.id} className="flex items-center gap-4 border-b py-4">
                <Image src={photo(v)} alt="" width={72} height={72} className="rounded-lg bg-tile" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{pl(v.product.name)}</p>
                  {v.color && <p className="text-muted-foreground">Kolor: {v.color.name}</p>}
                  <p className="text-muted-foreground">
                    <Price product={v.product} />
                  </p>
                </div>
                <div className="flex items-center">
                  <Button variant="ghost" className="size-11" aria-label={`Usuń sztukę: ${v.name}`} onClick={() => change(v.id, -1)}>
                    <MinusIcon />
                  </Button>
                  <span className="w-6 text-center">{cart[v.id]}</span>
                  <Button variant="ghost" className="size-11" aria-label={`Dodaj sztukę: ${v.name}`} disabled={cart[v.id] >= v.stock} onClick={() => change(v.id, 1)}>
                    <PlusIcon />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <SheetFooter className="gap-4 p-6">
            {count > 0 && (
              <>
                <p className="flex items-baseline justify-between text-xl font-semibold">
                  Razem <span>{formatPrice(total)}</span>
                </p>
                <Button size="xl" onClick={() => setView("leaving")}>
                  Zamawiam
                </Button>
              </>
            )}
            <p className="text-sm text-muted-foreground">
              Wersja pokazowa: płatność jest udawana, a&nbsp;paczka nie zostanie wysłana.
            </p>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Checkout cart={cart} variants={variants} open={view === "checkout"} onClose={() => setView(null)} onOrdered={clear} />
    </>
  );
}
