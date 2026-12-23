"use client";

import { ChartColumnIcon, PackageIcon, TagIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/panel", name: "Przegląd", Icon: ChartColumnIcon },
  { href: "/panel/zamowienia", name: "Zamówienia", Icon: PackageIcon },
  { href: "/panel/oferta", name: "Oferta", Icon: TagIcon },
];

export function PanelNav() {
  const path = usePathname();
  return (
    <nav aria-label="Panel" className="mt-6 flex gap-5 border-b max-[22rem]:gap-3 lg:gap-7">
      {pages.map(({ href, name, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="-mb-px flex h-12 items-center gap-2 border-b-2 border-transparent font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current]:border-primary aria-[current]:text-foreground"
        >
          <Icon aria-hidden className="size-4 max-[22rem]:hidden" />
          {name}
        </Link>
      ))}
    </nav>
  );
}
