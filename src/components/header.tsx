import { PhoneIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CartButton } from "@/components/cart";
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
import { categories, PROMO } from "@/lib/products";
import { shop } from "@/lib/shop";
import { cn } from "@/lib/utils";

/** Kolejność jak sekcji na stronie głównej. */
const links = [
  { href: "/#naprawy", label: "Naprawy" },
  { href: "/#onas", label: "O nas" },
  {
    href: "/akcesoria",
    label: "Akcesoria",
    menu: [
      { href: "/akcesoria", label: "Wszystkie" },
      ...categories.map((c) => ({ href: `/akcesoria?typ=${c.id}`, label: c.name })),
      { href: `/akcesoria?typ=${PROMO}`, label: "Promocje" },
    ],
  },
  { href: "/#kontakt", label: "Kontakt" },
];

const item = "px-2 text-[0.9375rem] text-foreground/80 hover:text-foreground data-popup-open:text-foreground lg:px-3.5";

export function Header() {
  return (
    // Kreska to ::after, bo border nie umie zanikać. Wystaje po 10rem za treść kontenera i tam znika.
    <header className="sticky top-0 z-40 h-(--header) overflow-x-clip bg-background after:absolute after:inset-x-0 after:bottom-0 after:mx-auto after:max-w-[92rem] after:border-b after:border-dashed after:border-input/45 after:mask-x-from-[calc(100%-min(14rem,35%))]">
      <div className="wrap flex h-16 items-center gap-2 md:h-full">
        <Link href="/" className="flex shrink-0 items-center gap-2 py-1 lg:gap-2.5" aria-label="Scalak, strona główna">
          <Image src="/logo.svg" alt="" width={48} height={48} className="size-8 lg:size-9" />
          <span className="text-[1.375rem] font-semibold tracking-[-0.035em] lg:text-2xl">Scalak</span>
        </Link>
        <NavigationMenu aria-label="Główna" className="ml-auto hidden flex-none md:flex">
          <NavigationMenuList>
            {links.map(({ href, label, menu }) => (
              <NavigationMenuItem key={href}>
                {menu ? (
                  <>
                    <NavigationMenuTrigger className={item}>{label}</NavigationMenuTrigger>
                    <NavigationMenuContent className="min-w-48 p-1.5">
                      <ul>
                        {menu.map((m) => (
                          <li key={m.href}>
                            <NavigationMenuLink
                              closeOnClick
                              render={<Link href={m.href} />}
                              className="px-3 py-2.5 text-[0.9375rem] font-medium"
                            >
                              {m.label}
                            </NavigationMenuLink>
                          </li>
                        ))}
                      </ul>
                    </NavigationMenuContent>
                  </>
                ) : (
                  <NavigationMenuLink render={<Link href={href} />} className={cn(navigationMenuTriggerStyle(), item)}>
                    {label}
                  </NavigationMenuLink>
                )}
              </NavigationMenuItem>
            ))}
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
