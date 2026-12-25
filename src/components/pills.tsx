"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useTarget, ViewLink } from "@/components/view-switch";
import { cn } from "@/lib/utils";

/** Filtr w adresie: wynik można odświeżyć i wysłać linkiem. */
export function Pills({
  label,
  items,
}: {
  label: string;
  items: { href: string; name: string; count?: number; active: boolean }[];
}) {
  const target = useTarget();
  // Wyszukiwarka i numer strony nie zmieniają wybranego filtra.
  const chosen = items.find((i) => i.href === target) ?? items.find((i) => i.active);
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {items.map(({ href, name, count }) => (
        <ViewLink
          key={href}
          href={href}
          scroll={false}
          aria-current={href === chosen?.href ? "page" : undefined}
          className="flex h-10 items-center gap-2 rounded-full border px-4 font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:border-foreground aria-[current]:bg-foreground aria-[current]:text-white"
        >
          {name}
          {count !== undefined && <span className="tabular-nums opacity-65">{count}</span>}
        </ViewLink>
      ))}
    </nav>
  );
}

export function PillsSkeleton({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {widths.map((width, i) => (
        <Skeleton key={i} className={cn("h-10 rounded-full", width)} />
      ))}
    </div>
  );
}
