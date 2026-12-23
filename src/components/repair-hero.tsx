"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { preload } from "react-dom";
import { CELL, dotPainter, noise, smooth } from "@/lib/dots";
import { END, START, steer } from "@/lib/repair";

const COUNT = 84;
/** Czas całego przejścia w ms. */
const DURATION = 1800;
/** Od tej klatki telefon stoi już nieruchomo, a ekran świeci pełną jasnością. */
const STILL = 78;
/** Tylko ten fragment klatki 1000 × 1250 nie jest pusty. Wielokrotności 25 pasują też do rozmiarów 640 i 1600. */
const BOX = { x: 125, y: 50, w: 700, h: 1150 };
const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
// Na obu końcach telefon przez chwilę stoi nieruchomo.
const frameAt = (p: number) => Math.round(clamp((p - 0.03) / 0.84) * (COUNT - 1));

/** Najpierw początek i koniec, potem coraz gęściej, żeby szybkie przewinięcie od razu miało co pokazać. */
const order = [...new Set([0, COUNT - 1, ...[8, 4, 2, 1].flatMap((step) => [...Array(COUNT).keys()].filter((i) => i % step === 0))])];

/** Duże kropki trzymają się telefonu i nie wchodzą pod tekst, rzadka siatka leży pod całością. */
function heroDots(dots: HTMLCanvasElement, phone: HTMLElement) {
  const area = dots.getBoundingClientRect();
  const column = phone.parentElement!.getBoundingClientRect();
  const box = phone.getBoundingClientRect();
  const { width: w, height: h } = area;
  const cx = box.left + box.width / 2 - area.left;
  const cy = box.top + box.height / 2 - area.top;
  const wide = matchMedia("(width >= 64rem)").matches;
  const margin = (w - 1200) / 2;
  // Na komputerze wzór jest przypięty do telefonu. 112 i 41 to komórka jego środka na ekranie 1440 × 900.
  const shift: [number, number] = wide ? [112 - Math.round(cx / CELL), 41 - Math.round(cy / CELL)] : [0, 0];
  return dotPainter(dots, {
    shift,
    // Zmiana rozchodzi się od miejsca uderzenia w szybę.
    from: [cx + box.width * 0.1, cy - box.height * 0.28],
    reach: box.height * 0.95,
    density: (x, y) => {
      const edge = (noise((x + shift[0] * CELL) / 95, (y + shift[1] * CELL) / 95, 11) - 0.5) * 0.75;
      const body = 1 - smooth(0.5, 1.12, Math.hypot((x - cx) / (box.width * 0.66), (y - cy) / (h * 0.66)) + edge);
      return body * (wide ? smooth(-10, 110, x - column.left + area.left) : smooth(0, 50, y - column.top + area.top));
    },
    fade: (x, y) =>
      smooth(0.01, 0.22, y / h) *
      smooth(0.01, 0.2, 1 - y / h) *
      (wide ? smooth(Math.max(0, margin - 160), Math.max(90, margin - 16), Math.min(x, w - x)) : 1),
    gridFade: (x, y) => 1 - smooth(0.7, 1, Math.hypot((x - w / 2) / Math.min(w * 0.64, 840), (y - h / 2) / (h * 0.53))),
  });
}

export function RepairHero({ children }: { children: ReactNode }) {
  // Tło płótna, czyli pierwszy widoczny obraz strony. Bez tego przeglądarka znajduje go dopiero w CSS.
  preload("/naprawa/l/000.webp", { as: "image", fetchPriority: "high" });
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = root.current!;
    const pinned = stage.current!;
    const cv = canvas.current!;
    // Przy zmianie strony React zeruje refy, zanim odłączy ResizeObserver, więc element trzeba zapamiętać tutaj.
    const dots = backdrop.current!;
    const ctx = cv.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const size = cv.clientWidth * devicePixelRatio > 700 ? "l" : "s";
    const frames: ImageBitmap[] = [];
    // Ostre wersje stanów spoczynkowych, gdy ekran pokaże więcej niż 1250 px zwykłej klatki.
    const still: { start?: ImageBitmap; end?: ImageBitmap } = {};
    const sharp = cv.clientHeight * devicePixelRatio > 1250;
    let p = -1;
    let paint: ReturnType<typeof dotPainter> | undefined;
    let painted = -1;
    let shown: ImageBitmap | undefined;
    let raf = 0;
    let before = 0;
    let scrolled = 0;
    let held = false;
    let gone = false;

    const measure = () => {
      const outer = section.getBoundingClientRect();
      const inner = pinned.getBoundingClientRect();
      const travel = outer.height - inner.height;
      return { s: clamp((inner.top - outer.top) / travel), travel };
    };
    const { s } = measure();
    let course = { end: s > START, last: s };

    const draw = () => {
      const want = frameAt(p);
      let best = -1;
      for (const i of frames.keys()) if (frames[i] && (best < 0 || Math.abs(i - want) < Math.abs(best - want))) best = i;
      const img = (want === 0 ? still.start : want >= STILL ? still.end : undefined) ?? frames[best];
      if (!img || img === shown) return;
      const at = (x: number) => (x * img.width) / BOX.w;
      if (!shown || cv.width !== at(1000)) {
        cv.width = at(1000);
        cv.height = at(1250);
        cv.style.backgroundImage = "none";
      }
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, at(BOX.x), at(BOX.y));
      shown = img;
    };

    const drawDots = () => {
      const t = clamp((p - 0.12) / 0.8);
      if (t === painted) return;
      paint?.(t);
      painted = t;
    };
    // Zmiana rozmiaru czyści płótno, więc od razu rysuje je na nowo.
    const resize = new ResizeObserver(() => {
      paint = heroDots(dots, cv);
      painted = -1;
      drawDots();
    });

    const tick = (now: number) => {
      const { s, travel } = measure();
      course = steer(course, s);
      const { end } = course;
      const dt = before ? now - before : 16;
      // Przy ograniczonym ruchu: od razu stan „przed” albo „po”, bez animacji.
      const target = end ? 1 : 0;
      const step = (target - p) * (1 - Math.exp(-dt / 90));
      const limit = dt / DURATION;
      p = p < 0 || reduced.matches || Math.abs(target - p) < 0.0005 ? target : p + Math.min(Math.max(step, -limit), limit);
      section.style.setProperty("--p", p.toFixed(4));
      draw();
      drawDots();

      // Po zakończeniu przeskakuje na brzeg przypiętej sekcji. Obraz stoi, więc tego nie widać,
      // a następny ruch od razu prowadzi dalej zamiast przez pusty odcinek.
      const midway = s > START && s < END;
      if (midway && !held && now - scrolled > 150 && (!end || p > 0.9))
        scrollBy({ top: (end ? 1 - s : -s) * travel, behavior: "instant" });

      before = p === target && !midway ? 0 : now;
      raf = before && requestAnimationFrame(tick);
    };
    const wake = () => {
      raf ||= requestAnimationFrame(tick);
    };
    const onScroll = () => {
      scrolled = performance.now();
      wake();
    };
    const onTouch = (e: TouchEvent) => {
      held = e.touches.length > 0;
    };

    const load = (file: string, priority: "high" | "low", done: (img: ImageBitmap) => void) => {
      const img = new Image();
      img.fetchPriority = priority;
      img.src = `/naprawa/${file}.webp`;
      // Safari dekoduje obraz od nowa przy każdym rysowaniu, a bitmapa jest już gotowa.
      const crop = () => {
        const at = (x: number) => (x * img.naturalWidth) / 1000;
        return createImageBitmap(img, at(BOX.x), at(BOX.y), at(BOX.w), at(BOX.h));
      };
      return img.decode().then(crop).then(
        (bitmap) => {
          if (gone) return bitmap.close();
          done(bitmap);
          wake();
        },
        () => {}, // brakującą klatkę zastępuje najbliższa wczytana
      );
    };
    // Po kilka naraz: dekodowanie kompletu za jednym razem blokowało słabszy telefon na prawie 2 sekundy.
    const queue = [...order];
    const pull = async () => {
      for (let i = queue.shift(); i !== undefined && !gone; i = queue.shift()) {
        const at = i;
        await load(`${size}/${String(at).padStart(3, "0")}`, at ? "low" : "high", (img) => (frames[at] = img));
      }
    };
    for (let n = 0; n < 6; n++) pull();
    if (sharp) {
      load("hd/000", "high", (img) => (still.start = img));
      load("hd/083", "low", (img) => (still.end = img));
    }

    resize.observe(pinned);
    wake();
    const touches = ["touchstart", "touchend", "touchcancel"] as const;
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", wake);
    for (const t of touches) addEventListener(t, onTouch, { passive: true });
    return () => {
      gone = true;
      for (const b of [...frames, still.start, still.end]) b?.close();
      cancelAnimationFrame(raf);
      resize.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", wake);
      for (const t of touches) removeEventListener(t, onTouch);
    };
  }, []);

  return (
    <section ref={root} className="relative h-[300svh]" style={{ "--p": 0 } as CSSProperties}>
      <div
        ref={stage}
        className="sticky top-(--header) h-[calc(100svh-var(--header))] min-h-[30rem] overflow-hidden lg:min-h-[34rem]"
      >
        <canvas ref={backdrop} aria-hidden className="absolute inset-0 size-full" />
        <div className="wrap relative flex h-full flex-col lg:grid lg:grid-cols-[1.08fr_1fr] lg:items-center lg:gap-6">
          {children}
          <div className="relative min-h-0 flex-1 lg:h-full">
            {/* 23,5% to pusty margines ostatniej klatki po prawej: naprawiony telefon dotyka krawędzi wrappera.
                Gdy wrapper sięga brzegu ekranu, telefon odsuwa się od niego, żeby kropki zmieściły się z obu stron. */}
            <canvas
              ref={canvas}
              role="img"
              aria-label="iPhone z rozbitym ekranem. W miarę przewijania strony szkło wraca na miejsce, a ekran się włącza."
              width={1000}
              height={1250}
              className="absolute top-1/2 left-1/2 aspect-4/5 h-[99%] max-w-none -translate-1/2 bg-[url(/naprawa/l/000.webp)] bg-contain lg:right-[clamp(0rem,43rem-50vw,5.5rem)] lg:left-auto lg:h-[min(99%,53rem,68vw)] lg:translate-x-[23.5%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
