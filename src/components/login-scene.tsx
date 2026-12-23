"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { LoginForm } from "@/components/login-form";
import type { Role } from "@/lib/accounts";
import { dotPainter, noise, smooth } from "@/lib/dots";

/** Czas przejścia między wzorami w ms. */
const DURATION = 1000;
/** Każde konto ma własny, stały wzór. Przesunięcie o wielokrotność 6 komórek nie rusza rzadkiej siatki w tle. */
const patterns: Record<Role, [number, number]> = { customer: [0, 0], admin: [600, 0] };

/** Kwadraty obok formularza. Po zmianie konta fala od jego strony opróżnia stary wzór i wypełnia nowy. */
function AccountDots({ role, className }: { role: Role; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Trwające przejście: z którego wzoru, do którego i jak daleko zaszło (0–1). */
  const change = useRef({ from: role, to: role, t: 0 });
  const paint = useRef<ReturnType<typeof dotPainter>>(null);

  const prepare = () => {
    const cv = canvas.current!;
    const { clientWidth: w, clientHeight: h } = cv;
    const { from, to, t } = change.current;
    paint.current = dotPainter(cv, {
      density: (x, y) => smooth(-0.35, 0.95, x / w + (noise(x / 80, y / 80, 12) - 0.5) * 0.5),
      from: [0, h / 2],
      reach: Math.hypot(w, h / 2),
      previous: patterns[from],
      shift: patterns[to],
    });
    paint.current(t);
  };

  useEffect(() => {
    const resize = new ResizeObserver(prepare);
    resize.observe(canvas.current!);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    const now = change.current;
    // Powrót w trakcie cofa trwającą falę, zamiast zaczynać nową od połowy wypełnionych kwadratów.
    const back = role === now.from;
    if (!back && role !== now.to) {
      now.to = role;
      prepare();
    }
    const goal = back ? 0 : 1;
    if (now.t === goal) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = 0;
    let raf = requestAnimationFrame(function tick(time) {
      const step = still ? 1 : (time - (last || time)) / DURATION;
      last = time;
      now.t = back ? Math.max(now.t - step, 0) : Math.min(now.t + step, 1);
      paint.current?.(now.t);
      if (now.t !== goal) {
        raf = requestAnimationFrame(tick);
        return;
      }
      // Następna zmiana ma ruszyć od wzoru, który właśnie został na ekranie.
      change.current = { from: role, to: role, t: 0 };
    });
    return () => cancelAnimationFrame(raf);
  }, [role]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}

/** Formularz logowania z kwadratami, które zależą od wybranego konta. */
export function LoginScene({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("customer");

  return (
    <div className="relative">
      {/* Jak w hero: kropki zanikają z każdej strony. Zaczynają się za formularzem, a kończą do 120 px poza wrapperem. */}
      <div className="absolute inset-y-0 right-[max(0px,50%-45rem)] left-[max(29.5rem,50%-8rem)] mask-y-from-70% mask-r-from-70% mask-l-from-75% max-lg:hidden">
        <AccountDots role={role} className="size-full" />
      </div>
      <div className="wrap relative py-8 lg:py-20">
        <div className="max-w-md">
          {children}
          <LoginForm onChoose={setRole} />
        </div>
      </div>
    </div>
  );
}
