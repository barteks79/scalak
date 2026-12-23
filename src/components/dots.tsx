"use client";

import { useEffect, useRef } from "react";
import { dotPainter, noise, smooth } from "@/lib/dots";

/**
 * Kropki gęstniejące w prawo. Wraz z t (0–1) zmieniają się z szarych w niebieskie, od lewego górnego rogu.
 * start to miejsce, od którego gęstnieją, jako część szerokości. Ujemny: są już przy lewej krawędzi.
 * pattern to numer układu kwadratów. Ten sam numer zawsze daje ten sam wzór.
 */
export function Dots({
  t,
  start = 0.2,
  pattern = 0,
  className,
}: {
  t: number;
  start?: number;
  pattern?: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useRef<ReturnType<typeof dotPainter>>(null);
  const latest = useRef(t);

  useEffect(() => {
    latest.current = t;
    paint.current?.(t);
  }, [t]);

  useEffect(() => {
    const cv = canvas.current!;
    const resize = new ResizeObserver(() => {
      const w = cv.clientWidth;
      paint.current = dotPainter(cv, {
        density: (x, y) => smooth(start, 0.95, x / w + (noise(x / 80, y / 80, 12) - 0.5) * 0.5),
        from: [0, 0],
        reach: w,
        // Wielokrotność 6 komórek zmienia kwadraty, a rzadka siatka zostaje na swoim miejscu.
        shift: [pattern * 600, 0],
      });
      paint.current(latest.current);
    });
    resize.observe(cv);
    return () => resize.disconnect();
  }, [start, pattern]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
