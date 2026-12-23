"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { LoginForm } from "@/components/login-form";
import type { Role } from "@/lib/accounts";
import { CELL, dotPainter, noise, smooth } from "@/lib/dots";

/** Czas przejścia między wzorami w ms. */
const DURATION = 1000;
/** Każde konto ma własny, stały wzór. Przesunięcie o wielokrotność 6 komórek nie rusza rzadkiej siatki w tle. */
const patterns: Record<Role, number> = { customer: 0, admin: 600 };

/** Jak w hero: miejsce jest mierzone, a zanikanie liczone przy rysowaniu. Wzór zaczyna się za formularzem, a kończy do 120 px poza wrapperem. */
function accountDots(dots: HTMLCanvasElement, form: HTMLElement, from: Role, to: Role) {
  const { clientWidth: w, clientHeight: h } = dots;
  const column = Math.round((form.getBoundingClientRect().right - dots.getBoundingClientRect().left) / CELL);
  const left = column * CELL;
  const span = Math.min(w, w / 2 + 720) - left;
  const fade = (x: number, y: number) => {
    const u = (x - left) / span;
    return smooth(0, 0.25, u) * smooth(0, 0.3, 1 - u) * smooth(0, 0.3, y / h) * smooth(0, 0.3, 1 - y / h);
  };
  return dotPainter(dots, {
    density: (x, y) => smooth(-0.35, 0.95, (x - left) / span + (noise((x - left) / 80, y / 80, 12) - 0.5) * 0.5),
    // Zmiana wzoru rozchodzi się od formularza.
    from: [left, h / 2],
    reach: Math.hypot(span, h / 2),
    fade,
    gridFade: fade,
    previous: [patterns[from] - column, 0],
    shift: [patterns[to] - column, 0],
  });
}

/** Formularz logowania, a obok kwadraty. Po zmianie konta fala opróżnia stary wzór i wypełnia nowy. */
export function LoginScene({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("customer");
  const form = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useRef<ReturnType<typeof dotPainter>>(null);
  /** Trwające przejście: z którego wzoru, do którego i jak daleko zaszło (0–1). */
  const change = useRef({ from: role, to: role, t: 0 });

  useEffect(() => {
    const resize = new ResizeObserver(() => {
      const { from, to, t } = change.current;
      paint.current = accountDots(canvas.current!, form.current!, from, to);
      paint.current(t);
    });
    resize.observe(canvas.current!);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    const now = change.current;
    // Powrót w trakcie cofa trwającą falę, zamiast zaczynać nową od połowy wypełnionych kwadratów.
    const back = role === now.from;
    if (!back && role !== now.to) {
      now.to = role;
      paint.current = accountDots(canvas.current!, form.current!, now.from, role);
      paint.current(now.t);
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

  return (
    <div className="relative">
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full max-lg:hidden" />
      <div className="wrap relative py-8 lg:py-20">
        <div ref={form} className="max-w-md">
          {children}
          <LoginForm onChoose={setRole} />
        </div>
      </div>
    </div>
  );
}
