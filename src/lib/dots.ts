/** Tło z kropek: szare przed naprawą, po niej część zmienia się w niebieskie kształty. Może też przejść z jednego wzoru w drugi. */

export const CELL = 10;
/** Co trzeci punkt należy też do rzadkiej siatki w tle. */
const EVERY = 3;
/** Bok klocka, z którego składają się kształty. */
const BLOCK = 2;
const BLUE = 6.8;
/** Jasne kropki wyglądają na mniejsze, więc są odrobinę większe od niebieskich. */
const GREY = 8.2;
const REST = 2.6;
const GRID = 1.7;

type Rgb = [number, number, number];
const greys: Rgb[] = [[201, 210, 218], [216, 223, 229], [183, 195, 205]];
export const blues: Rgb[] = [[28, 116, 171], [75, 159, 210], [147, 201, 232]];
const restColor: Rgb = [194, 206, 216];
const gridColor: Rgb = [195, 208, 219];

/** Bok i kolor kropki. */
type Dot = [number, Rgb];
type At = (x: number, y: number) => number;
export type DotField = {
  /** Gęstość dużych kropek w punkcie, 0–1. */
  density: At;
  /** Skąd rozchodzi się zmiana koloru i jak daleko sięga. */
  from: [number, number];
  reach: number;
  /** Krycie dużych kropek i rzadkiej siatki, 0–1. */
  fade?: At;
  gridFade?: At;
  /** O ile komórek przesunąć wzór, żeby trzymał się obiektu, a nie rogu płótna. */
  shift?: [number, number];
  /** Przesunięcie wzoru, z którego zaczyna się zmiana. Bez niego zaczyna się od szarych kropek. */
  previous?: [number, number];
};

const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Stała „losowość”: ten sam punkt zawsze wygląda tak samo. */
const hash = (x: number, y: number, seed: number) => {
  let h = Math.imul(x + 4096, 374761393) ^ Math.imul(y + 4096, 668265263) ^ Math.imul(seed + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x: number, y: number, seed: number) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = smooth(0, 1, x - i);
  const v = smooth(0, 1, y - j);
  const a = hash(i, j, seed);
  const b = hash(i + 1, j, seed);
  const c = hash(i, j + 1, seed);
  const d = hash(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

export function makeDots(
  width: number,
  height: number,
  { density, from, reach, fade = () => 1, gridFade = () => 1, shift = [0, 0], previous }: DotField,
) {
  const [si, sj] = shift;
  /** Co wzór o danym przesunięciu ma w kolumnie i wierszu płótna. */
  const look = (col: number, row: number, [di, dj]: [number, number]) => {
    const i = col + di;
    const j = row + dj;
    const bi = Math.floor(i / BLOCK);
    const bj = Math.floor(j / BLOCK);
    const d = density(((bi + 0.5) * BLOCK - di) * CELL, ((bj + 0.5) * BLOCK - dj) * CELL);
    const shape = noise(bi / 3.2, bj / 4.2, 7) * 0.56 + hash(bi, bj, 8) * 0.44;
    const gap = hash(i, j, 1);
    const tone = Math.floor((hash(bi, bj, 9) * 0.5 + noise(bi / 4, bj / 4, 9) * 0.5) * 2.99);
    const grey = gap < 0.9 && hash(bi, bj, 1) < d * (0.22 + 0.7 * smooth(0.3, 0.7, noise(bi / 3, bj / 3, 2)));
    const blue = gap < 0.93 && d > 0.1 && shape * (0.6 + 0.4 * d) > 0.5;
    const done: Dot = blue ? [BLUE, blues[tone]] : [grey ? REST : 0, restColor];
    return { start: [grey ? GREY : 0, greys[tone]] as Dot, done, blue };
  };
  const dots = [];
  for (let j = sj; (j - sj) * CELL < height; j++)
    for (let i = si; (i - si) * CELL < width; i++) {
      const x = (i - si + 0.5) * CELL;
      const y = (j - sj + 0.5) * CELL;
      const { start, done: after, blue } = look(i - si, j - sj, shift);
      const before = previous ? look(i - si, j - sj, previous).done : start;
      const grid = i % EVERY === 0 && j % EVERY === 0;
      if (!before[0] && !after[0] && !grid) continue;
      dots.push({
        x,
        y,
        // Kwadrat, który pojawia się w pustym miejscu albo z niego znika, ma od razu swój kolor.
        before: previous && !before[0] ? ([0, after[1]] as Dot) : before,
        after: previous && !after[0] ? ([0, before[1]] as Dot) : after,
        blue,
        grid,
        alpha: fade(x, y),
        gridAlpha: gridFade(x, y),
        start: clamp(Math.hypot(x - from[0], y - from[1]) / reach) * 0.62 + hash(i, j, 10) * 0.14,
      });
    }
  return dots;
}

/** Dopasowuje płótno do rozmiaru na stronie i zwraca funkcję rysującą stan naprawy t, 0–1. */
export function dotPainter(canvas: HTMLCanvasElement, field: DotField) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ctx = canvas.getContext("2d")!;
  const dots = makeDots(width, height, field).map((d) => ({ ...d, drawn: -1 }));
  canvas.width = width * devicePixelRatio;
  canvas.height = height * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);

  return (t: number) => {
    for (const d of dots) {
      const [size0, color0] = d.before;
      const [size1, color1] = d.after;
      const u = size0 || size1 ? smooth(0, 1, (t - d.start) / 0.24) : 0;
      // Kropka nie wychodzi poza swoją komórkę, więc wystarczy odświeżyć te, które się zmieniły.
      if (u === d.drawn) continue;
      d.drawn = u;
      ctx.clearRect(d.x - CELL / 2, d.y - CELL / 2, CELL, CELL);
      let size = size0 + (size1 - size0) * u + (d.blue ? Math.sin(u * Math.PI) * 1.8 : 0);
      let color = color0.map((v, k) => v + (color1[k] - v) * u);
      ctx.globalAlpha = d.alpha;
      if (d.grid && size <= GRID) {
        size = GRID;
        color = gridColor;
        ctx.globalAlpha = d.gridAlpha;
      }
      if (size < 0.2 || ctx.globalAlpha < 0.01) continue;
      ctx.fillStyle = `rgb(${color.map(Math.round)})`;
      ctx.beginPath();
      ctx.roundRect(d.x - size / 2, d.y - size / 2, size, size, size * 0.32);
      ctx.fill();
    }
  };
}
