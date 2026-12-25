"use client";

import { BadgePercentIcon, LayoutGridIcon, PhoneIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";
import { CartButton, useCart } from "@/components/cart";
import { ProfileLink } from "@/components/profile-link";
import { buttonVariants } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { categories, countLabel, discount, photo, PROMO } from "@/lib/products";
import { shop } from "@/lib/shop";
import { cn } from "@/lib/utils";

const SHOP = "/akcesoria";

/** Sekcje w kolejności ze strony głównej, a sklep na końcu. */
const links = [
  { href: "/#naprawy", label: "Naprawy" },
  { href: "/#onas", label: "O nas" },
  { href: "/#kontakt", label: "Kontakt" },
  { href: SHOP, label: "Akcesoria" },
];

const item = "px-2 text-[0.9375rem] text-foreground/80 hover:text-foreground data-popup-open:text-foreground lg:px-3.5";
/** Wiersz pod kafelkami. */
const row = "min-h-11 gap-2.5 px-3 text-[0.9375rem] font-medium [&_svg]:text-muted-foreground";

export function Header() {
  const { products } = useCart();
  const promo = Math.max(...products.map(discount));
  const [open, setOpen] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Base UI łapie najechanie tylko na strzałce, a menu ma otwierać też napis. Opóźnienie pozwala przejechać przez szparę nad panelem. */
  const hover = (value: string | null, delay: number) => (event: PointerEvent) => {
    // Najechanie sprzed załadowania skryptów React odtwarza dopiero po kliknięciu, czyli już na stronie sklepu.
    if (event.pointerType !== "mouse" || !event.isTrusted) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(setOpen, delay, value);
  };

  return (
    // Kreska to ::after, bo border nie umie zanikać. Wystaje po 10rem za treść kontenera i tam znika.
    <header className="sticky top-0 z-40 h-(--header) overflow-x-clip bg-background after:absolute after:inset-x-0 after:bottom-0 after:mx-auto after:max-w-[92rem] after:border-b after:border-dashed after:border-input/45 after:mask-x-from-[calc(100%-min(14rem,35%))]">
      <div className="wrap flex h-16 items-center gap-2 md:h-full">
        <Link href="/" className="flex shrink-0 items-center gap-2 py-1 lg:gap-2.5" aria-label="Scalak, strona główna">
          <Image src="/logo.svg" alt="" width={48} height={48} className="size-8 lg:size-9" />
          <span className="text-[1.375rem] font-semibold tracking-[-0.035em] lg:text-2xl">Scalak</span>
        </Link>
        <NavigationMenu
          aria-label="Główna"
          align="center"
          className="ml-auto hidden flex-none md:flex"
          value={open}
          onValueChange={(value, { reason }) => {
            if (reason === "trigger-hover") return;
            clearTimeout(timer.current);
            setOpen(value);
          }}
        >
          <NavigationMenuList>
            {links.map(({ href, label }) =>
              href === SHOP ? (
                <NavigationMenuItem
                  key={href}
                  value={href}
                  className="flex rounded-lg transition-colors hover:bg-muted has-data-popup-open:bg-muted"
                  onPointerEnter={hover(href, 60)}
                  onPointerLeave={hover(null, 180)}
                >
                  <NavigationMenuLink
                    closeOnClick
                    // Szybki klik wyprzedza najechanie i menu otwierałoby się już na stronie sklepu.
                    onClick={() => clearTimeout(timer.current)}
                    render={<Link href={href} />}
                    className={cn(navigationMenuTriggerStyle(), item, "pr-1 lg:pr-1")}
                  >
                    {label}
                  </NavigationMenuLink>
                  {/* Osobny przycisk, bo na tablecie nie ma najechania, a napis prowadzi do sklepu. */}
                  <NavigationMenuTrigger
                    className="relative w-8 px-0 pointer-coarse:w-11 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1"
                    // Base UI wyłącza wtedy klikanie poza strzałką, czyli także w napis obok.
                    onMouseEnter={(event) => event.preventBaseUIHandler()}
                  >
                    <span className="sr-only">Kategorie akcesoriów</span>
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="w-166 p-2.5">
                    <ul className="grid grid-cols-4 gap-2">
                      {categories.map((c) => (
                        <li key={c.id}>
                          <NavigationMenuLink
                            closeOnClick
                            render={<Link href={`${SHOP}?typ=${c.id}`} />}
                            className="group/tile block overflow-hidden bg-tile p-0 text-base font-medium hover:bg-[#eaebed] focus:bg-[#eaebed] in-data-[slot=navigation-menu-content]:rounded-lg"
                          >
                            <Image
                              src={photo({ id: c.cover })}
                              alt=""
                              width={800}
                              height={800}
                              sizes="160px"
                              className="w-full transition-transform duration-500 ease-out motion-safe:group-hover/tile:scale-105"
                            />
                            <span className="block px-3.5 pb-3">{c.name}</span>
                          </NavigationMenuLink>
                        </li>
                      ))}
                    </ul>
                    <ul className="mt-2.5 grid grid-cols-2 gap-2 border-t border-dashed border-input/45 pt-2">
                      <li>
                        <NavigationMenuLink closeOnClick render={<Link href={SHOP} />} className={row}>
                          <LayoutGridIcon aria-hidden />
                          Wszystkie
                          <span className="ml-auto font-normal text-muted-foreground">{countLabel(products.length)}</span>
                        </NavigationMenuLink>
                      </li>
                      <li>
                        <NavigationMenuLink closeOnClick render={<Link href={`${SHOP}?typ=${PROMO}`} />} className={row}>
                          <BadgePercentIcon aria-hidden />
                          Promocje
                          {promo > 0 && (
                            <span className="ml-auto rounded-full bg-green-700 px-2.5 py-0.5 text-sm text-white">do −{promo}%</span>
                          )}
                        </NavigationMenuLink>
                      </li>
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              ) : (
                <NavigationMenuItem key={href}>
                  <NavigationMenuLink render={<Link href={href} />} className={cn(navigationMenuTriggerStyle(), item)}>
                    {label}
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ),
            )}
          </NavigationMenuList>
        </NavigationMenu>
        {/* z-1: fala kwadracików z koszyka chowa się pod tym przyciskiem. */}
        <a
          href={shop.phoneHref}
          className={cn(
            buttonVariants({ variant: "secondary", size: "xl" }),
            "relative z-1 h-11 rounded-lg px-3.5 text-[0.9375rem] max-md:ml-auto md:h-10 lg:ml-3",
          )}
        >
          <PhoneIcon aria-hidden />
          <span className="max-sm:sr-only md:max-lg:sr-only">{shop.phone}</span>
        </a>
        <ProfileLink />
        <CartButton />
      </div>
      {/* Na telefonie nie ma najechania, a kategorie są zakładkami na stronie akcesoriów. */}
      <nav aria-label="Główna" className="wrap border-t md:hidden">
        <ul className="-mx-2 flex justify-between">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="block rounded-lg px-2 py-2.5 font-medium whitespace-nowrap text-foreground/80">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
