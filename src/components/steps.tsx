"use client";

import { CheckIcon, MapPinIcon, PackageIcon, TruckIcon } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { pl, warranty } from "@/lib/shop";
import { cn } from "@/lib/utils";

/** Podglądy są tylko ilustracją kroku, treść niosą tytuł i opis. */
const steps = [
  {
    title: "Oddajesz sprzęt",
    text: "Przynosisz go albo zamawiasz kuriera.",
    preview: (
      <ul className="px-4">
        {[
          { icon: MapPinIcon, label: "Lutownicza 8" },
          { icon: TruckIcon, label: "Odbiór w Warszawie" },
          { icon: PackageIcon, label: "Darmowy kurier" },
        ].map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-3 border-b py-2.5 last:border-b-0">
            <Icon strokeWidth={1.6} className="size-4 shrink-0 text-primary" />
            {label}
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: "Dostajesz kosztorys",
    text: "Wiesz, co jest do zrobienia i za ile.",
    preview: (
      <div className="grid gap-2 px-4">
        <p className="flex justify-between gap-3 rounded-lg bg-muted px-3 py-2">
          Diagnoza <span className="font-medium">0 zł</span>
        </p>
        <p className="flex justify-between gap-3 rounded-lg bg-secondary px-3 py-2">
          Naprawa <span className="font-medium">Wycena</span>
        </p>
        <p className="px-3 text-muted-foreground">Czeka na Twoją decyzję</p>
      </div>
    ),
  },
  {
    title: "Akceptujesz",
    text: "Zaczynamy dopiero po Twojej zgodzie.",
    preview: (
      <div className="grid flex-1 place-items-center bg-[radial-gradient(75%_80%_at_50%_100%,--alpha(var(--primary)/38%),transparent)]">
        <p className="flex items-center gap-2 rounded-xl bg-linear-to-b from-navy to-foreground px-4 py-3 font-medium text-white shadow-lg shadow-primary/30">
          <CheckIcon className="size-4" />
          Akceptuję kosztorys
        </p>
      </div>
    ),
  },
  {
    title: "Odbierasz",
    text: `Dajemy ${warranty} gwarancji.`,
    preview: (
      <div className="px-4">
        <p className="flex items-center gap-2 font-medium">
          <Image src="/logo.svg" alt="" width={48} height={48} className="size-6" />
          Scalak
        </p>
        <p className="mt-2">Twój iPhone jest gotowy. Możesz go odebrać.</p>
        <p className="mt-2.5 inline-block rounded-md bg-secondary px-2 py-1 text-xs font-medium">{warranty} gwarancji</p>
      </div>
    ),
  },
];

/** Sekcja stoi w miejscu, a przewijanie podświetla kolejne kroki. Bez wariantu pin to zwykła lista kolorowych kart. */
export function Steps() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const outer = track.current!;
    const update = () => {
      const o = outer.getBoundingClientRect();
      const i = outer.firstElementChild!.getBoundingClientRect();
      const travel = o.height - i.height;
      const p = travel > 1 ? Math.min(Math.max((i.top - o.top) / travel, 0), 1) : 0;
      outer.style.setProperty("--p", p.toFixed(4));
      setActive(Math.min(Math.floor(p * steps.length), steps.length - 1));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  return (
    <div ref={track} className="steps lg:pin:h-[calc(30rem+180svh)]">
      {/* 30rem to przybliżona wysokość treści, dzięki niej sekcja stoi na środku ekranu pod nagłówkiem. */}
      <div className="steps-pinned pin:sticky lg:pin:top-[max(var(--header)+1rem,(100svh+var(--header)-30rem)/2)]">
        <div data-reveal className="grid gap-x-16 gap-y-3 lg:grid-cols-2 lg:items-end">
          <h2 className="text-3xl lg:text-[2.6rem]">
            Najpierw kosztorys.
            <br />
            Potem naprawa.
          </h2>
          <p className="max-w-[44ch] text-lg text-muted-foreground max-lg:pin:text-base lg:justify-self-end">
            Diagnoza i&nbsp;kurier w&nbsp;obie strony za darmo, nawet gdy zrezygnujesz.
          </p>
        </div>

        {/* Paski wchodzą razem z kartami. Same leżą za nisko, żeby Reveal je zauważył. */}
        <div data-reveal>
          <div
            data-at={active === 0 ? "start" : active === steps.length - 1 ? "end" : "middle"}
            className="steps-window mt-8 max-lg:pin:mt-5 lg:mt-10"
          >
            <ol
              style={{ "--i": active } as CSSProperties}
              className="steps-list grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4"
            >
              {steps.map(({ title, text, preview }, i) => (
                <li
                  key={title}
                  className={cn(
                    "flex flex-col rounded-2xl border bg-muted p-1.5 transition-[opacity,filter,background-color,border-color,box-shadow] duration-500 motion-reduce:transition-none",
                    i === active
                      ? "pin:border-primary/35 pin:bg-secondary lg:pin:shadow-xl lg:pin:shadow-primary/10"
                      : "pin:opacity-55 pin:grayscale",
                  )}
                >
                  <div
                    aria-hidden
                    className="flex h-40 flex-col justify-center overflow-hidden rounded-[0.7rem] bg-card text-sm shadow-sm max-lg:pin:h-auto max-lg:pin:flex-1"
                  >
                    {preview}
                  </div>
                  <div className="px-3 pt-4 pb-3.5 max-lg:pin:pt-3 max-lg:pin:pb-2.5">
                    <h3 className="text-lg">{title}</h3>
                    <p className="mt-1 text-muted-foreground max-sm:pin:mt-0.5 max-sm:pin:text-sm">{pl(text)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div aria-hidden className="mt-5 hidden grid-cols-4 gap-2 pin:grid lg:mt-6 lg:gap-4">
            {steps.map(({ title }, i) => (
              <span key={title} className="h-1 overflow-hidden rounded-full bg-border">
                <span
                  style={{ "--i": i } as CSSProperties}
                  className="block h-full origin-left scale-x-[clamp(0,var(--p,0)*4-var(--i),1)] rounded-full bg-primary"
                />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
