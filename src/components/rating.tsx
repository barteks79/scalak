"use client";

import { StarIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Dots } from "@/components/dots";
import { rating } from "@/lib/shop";
import { cn } from "@/lib/utils";

const DURATION = 1800;
const format = (x: number) => x.toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function Stars({ className }: { className?: string }) {
  return (
    <span className={cn("flex w-max gap-1", className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} strokeWidth={0} className="size-6 fill-current lg:size-7" />
      ))}
    </span>
  );
}

/** Ocena, gwiazdki i liczba opinii naliczają się raz, po wejściu na ekran, a kropki w tle karty robią się niebieskie. Bez JS od razu widać wynik. */
export function Rating() {
  const root = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(1);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let waiting = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          // Zeruje tylko to, czego jeszcze nie było widać.
          if (entry.boundingClientRect.top > 0) {
            waiting = true;
            setT(0);
          }
          return;
        }
        observer.disconnect();
        if (!waiting) return;
        let start = 0;
        const tick = (now: number) => {
          start ||= now;
          const p = Math.min((now - start) / DURATION, 1);
          setT(1 - (1 - p) ** 3);
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(root.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <Dots t={t} className="absolute top-0 right-0 h-full w-[72%] max-sm:opacity-60" />
      <div ref={root} className="relative">
        <p className="sr-only">
          Ocena {format(rating.value)} na 5, {rating.count} opinii
        </p>
        <div aria-hidden className="tabular-nums">
          <p className="text-[5.5rem] leading-none font-medium tracking-[-0.05em] lg:text-[8.5rem]">
            {format(rating.value * t)}
          </p>
          <div className="relative mt-4 w-max">
            <Stars className="text-border" />
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${(rating.value / 5) * t * 100}%` }}>
              <Stars className="text-amber-400" />
            </div>
          </div>
          <p className="mt-4 text-xl font-medium">{Math.round(rating.count * t)} opinii</p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Przykładowe dane</p>
      </div>
    </>
  );
}
