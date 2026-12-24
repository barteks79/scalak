import { blues, CELL, noise, smooth } from "./dots";

const DURATION = 1100;
/** Połowa czasu, przez który widać jeden kwadrat, jako część całej fali. */
const LIFE = 0.13;

/** Fala kwadratów idzie od dołu w górę i zabiera ze sobą treść. Przy ograniczonym ruchu nie robi nic. */
export async function dissolve(content: HTMLElement, canvas: HTMLCanvasElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { clientWidth: w, clientHeight: h } = canvas;
  const ctx = canvas.getContext("2d")!;
  canvas.width = w * devicePixelRatio;
  canvas.height = h * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);

  const squares: { x: number; y: number; at: number; color: string; alpha: number }[] = [];
  for (let y = CELL / 2; y < h; y += CELL)
    for (let x = CELL / 2; x < w; x += CELL)
      squares.push({
        x,
        y,
        // Chwila, w której maska niżej dochodzi do tej wysokości.
        at: (1.25 - y / h) / 1.5 + (Math.random() - 0.5) * 0.08,
        color: `rgb(${blues[Math.floor(noise(x / 60, y / 60, 9) * 2.99)]})`,
        alpha: smooth(0, 0.16, x / w) * smooth(0, 0.3, 1 - x / w),
      });

  const draw = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    for (const { x, y, at, color, alpha } of squares) {
      const size = 8.4 * (1 - smooth(0, 1, Math.abs(t - at) / LIFE));
      if (size < 0.3) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.32);
      ctx.fill();
    }
  };

  content.style.mask = "linear-gradient(#000 45%, transparent 55%) 0 0 / 100% 250%";
  const wave = content.animate(
    { maskPosition: ["0 0", "0 100%"] },
    { duration: DURATION, easing: "cubic-bezier(0.4, 0.1, 0.6, 0.9)", fill: "forwards" },
  );
  requestAnimationFrame(function tick() {
    if (wave.playState !== "running") return;
    draw(wave.effect!.getComputedTiming().progress!);
    requestAnimationFrame(tick);
  });
  await wave.finished;
  ctx.clearRect(0, 0, w, h);
}
