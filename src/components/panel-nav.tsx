"use client";

import { ChartColumnIcon, MailIcon, PackageIcon, TagIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { ViewLink } from "@/components/view-switch";

const pages = [
  { href: "/panel", name: "Przegląd", Icon: ChartColumnIcon },
  { href: "/panel/zamowienia", name: "Zamówienia", Icon: PackageIcon },
  { href: "/panel/oferta", name: "Oferta", Icon: TagIcon },
  { href: "/panel/wiadomosci", name: "Wiadomości", Icon: MailIcon },
];

// Te same czasy co w zakładkach akcesoriów: przednia krawędź rusza od razu, a tylna ją dogania.
const front = { duration: 250, easing: "ease-out" };
const back = { duration: 300, easing: "ease-in-out", delay: 60, fill: "backwards" } as const;

export function PanelNav() {
  const path = usePathname();
  const line = useRef<HTMLSpanElement>(null);
  const last = useRef<Element>(null);

  // To linki, a nie zakładki z Base UI, więc podkreślenie samo przejeżdża z poprzedniego linku.
  useLayoutEffect(() => {
    const link = line.current?.parentElement;
    if (!link) return;
    const from = last.current?.getBoundingClientRect();
    last.current = link;
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = link.getBoundingClientRect();
    const forward = to.left > from.left;
    line.current!.animate({ left: [`${from.left - to.left}px`, "0px"] }, forward ? back : front);
    line.current!.animate({ right: [`${to.right - from.right}px`, "0px"] }, forward ? front : back);
  }, [path]);

  return (
    <nav aria-label="Panel" className="mt-6 flex gap-3 border-b text-[0.9375rem] max-[22rem]:gap-2 max-[22rem]:text-sm max-[22rem]:tracking-tight sm:gap-5 sm:text-base lg:gap-7">
      {pages.map(({ href, name, Icon }) => (
        <ViewLink
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="relative -mb-px flex h-12 items-center gap-2 font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current]:text-foreground"
        >
          <Icon aria-hidden className="size-4 max-sm:hidden" />
          {name}
          {path === href && <span ref={line} className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />}
        </ViewLink>
      ))}
    </nav>
  );
}
