"use client";

import { LaptopIcon, MonitorIcon, PhoneIcon, SmartphoneIcon, TabletIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { devices, pl, shop } from "@/lib/shop";
import { cn } from "@/lib/utils";

const icons = { iphone: SmartphoneIcon, macbook: LaptopIcon, ipad: TabletIcon, imac: MonitorIcon };

export function Repairs() {
  return (
    <ul className="mt-7 grid grid-cols-2 gap-3 lg:mt-10 lg:grid-cols-4 lg:gap-5">
      {devices.map((d) => {
        const Icon = icons[d.id];
        return (
          <li
            key={d.id}
            id={d.id}
            data-reveal
            // Światło idzie za kursorem, rysuje je ::before.
            onPointerMove={({ currentTarget: card, clientX, clientY }) => {
              const { left, top } = card.getBoundingClientRect();
              card.style.setProperty("--x", `${clientX - left}px`);
              card.style.setProperty("--y", `${clientY - top}px`);
            }}
            className="group relative flex scroll-mt-32 flex-col rounded-2xl border p-4 lg:scroll-mt-80 transition-colors before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-[radial-gradient(9rem_circle_at_var(--x,50%)_var(--y,50%),--alpha(var(--primary)/10%),transparent)] before:opacity-0 before:transition-opacity before:duration-300 hover:border-primary/30 hover:before:opacity-100 lg:p-6"
          >
            <Icon aria-hidden strokeWidth={1.4} className="relative size-9 text-primary" />
            <div className="relative flex flex-1 flex-col transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-[1.5px]">
              <h3 className="mt-4 mb-2 text-xl lg:mt-5 lg:text-2xl">{d.name}</h3>
              <ul className="mb-3 text-muted-foreground">
                {d.faults.slice(0, 3).map((f) => (
                  <li key={f.name} className="py-0.5">
                    {f.name}
                  </li>
                ))}
              </ul>
              <Sheet>
                <SheetTrigger
                  render={
                    <Button
                      variant="link"
                      className="mt-auto h-auto min-h-11 justify-start p-0 text-left text-base font-medium whitespace-normal"
                    />
                  }
                >
                  Naprawy {d.name}
                </SheetTrigger>
                <SheetContent className="text-base data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
                  <SheetHeader className="p-6 pb-2">
                    <SheetTitle className="text-2xl">Naprawy {d.name}</SheetTitle>
                    <SheetDescription className="text-base">
                      Po bezpłatnej diagnozie dostaniesz kosztorys. Jeśli się nie zdecydujesz, nic nie płacisz.
                    </SheetDescription>
                  </SheetHeader>
                  <dl className="flex-1 divide-y overflow-y-auto px-6">
                    {d.faults.map((f) => (
                      <div key={f.name} className="py-4">
                        <dt className="text-lg font-semibold">{f.name}</dt>
                        <dd className="mt-1 text-muted-foreground">{pl(f.fix)}</dd>
                      </div>
                    ))}
                  </dl>
                  <SheetFooter className="gap-3 p-6">
                    <a href={shop.phoneHref} className={cn(buttonVariants({ size: "xl" }))}>
                      <PhoneIcon aria-hidden />
                      {shop.phone}
                    </a>
                    <a
                      href={`mailto:${shop.email}?subject=${encodeURIComponent(`Naprawa: ${d.name}`)}`}
                      className={cn(buttonVariants({ variant: "outline", size: "xl" }))}
                    >
                      Opisz usterkę w&nbsp;e-mailu
                    </a>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
