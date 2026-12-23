"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, Pie, PieChart, usePlotArea, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatPrice, type CategoryId } from "@/lib/products";
import { cn } from "@/lib/utils";

const number = new Intl.NumberFormat("pl-PL");

// Wykres przyjmuje fokus (strzałki przesuwają dymek), a styl z shadcn chowa jego obrys.
const base = "aspect-auto w-full rounded-lg text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

const sales = {
  current: { label: "Ten okres", color: "var(--primary)" },
  previous: { label: "Poprzedni okres", color: "var(--muted-foreground)" },
} satisfies ChartConfig;

/** Daty przychodzą gotowe z serwera, bo przeglądarka może je zapisać trochę inaczej. */
export type SalesPoint = { tick: string; title: string; current: number; previous: number };

/** Czas rysowania i wymazywania linii w milisekundach. */
const DRAW = 1000;

/** Maska na linię poprzedniego okresu. Przesuwana w prawo wymazuje ją od lewej. */
function Eraser({ mask }: { mask: RefObject<SVGRectElement | null> }) {
  const plot = usePlotArea();
  return (
    <clipPath id="sales-eraser">
      <rect ref={mask} x={plot?.x} width={plot?.width} height="100%" />
    </clipPath>
  );
}

export function SalesArea({ points }: { points: SalesPoint[] }) {
  const [compare, setCompare] = useState(true);
  const [erasing, setErasing] = useState(false);
  const [round, setRound] = useState(0);
  const mask = useRef<SVGRectElement>(null);

  // Recharts animuje tylko pojawianie się linii. Znikanie ma ten sam czas i tempo.
  useEffect(() => {
    const rect = mask.current;
    if (!erasing || !rect) return;
    // Animacja bez klatek służy za zegar, a maskę przesuwa atrybut, tak jak w Recharts.
    const clock = rect.animate(null, { duration: DRAW, easing: "ease" });
    clock.onfinish = () => setErasing(false);
    let frame = requestAnimationFrame(function step() {
      const progress = clock.effect?.getComputedTiming().progress ?? 1;
      rect.setAttribute("transform", `translate(${progress * rect.width.baseVal.value} 0)`);
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      clock.cancel();
      rect.removeAttribute("transform");
    };
  }, [erasing]);

  function toggle() {
    setCompare(!compare);
    setErasing(compare && !matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!compare) setRound(round + 1);
  }

  const Icon = compare ? EyeOffIcon : EyeIcon;
  return (
    <>
      <Button
        variant="outline"
        className="mt-4 h-10 px-4 text-base sm:absolute sm:top-6 sm:right-6 sm:mt-0"
        onClick={toggle}
      >
        <Icon aria-hidden data-icon="inline-start" />
        {compare ? "Ukryj" : "Pokaż"} poprzedni okres
      </Button>
      <ChartContainer config={sales} className={cn(base, "mt-6 h-64 lg:h-104")}>
        <AreaChart data={points} aria-label="Wykres sprzedaży" margin={{ left: 0, right: 28, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-current)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--color-current)" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <Eraser mask={mask} />
          <CartesianGrid vertical={false} />
          <XAxis dataKey="tick" tickLine={false} axisLine={false} tickMargin={10} minTickGap={16} interval="equidistantPreserveStart" />
          <YAxis width="auto" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v: number) => number.format(v)} />
          <ChartTooltip
            itemSorter={(item) => (item.dataKey === "current" ? 0 : 1)}
            content={
              <ChartTooltipContent
                className="text-sm"
                labelFormatter={(_, payload) => payload[0]?.payload.title}
                formatter={(value, name, item) => (
                  <>
                    <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: item.color }} />
                    <span className="text-muted-foreground">{sales[name as keyof typeof sales].label}</span>
                    <span className="ml-auto pl-3 font-medium tabular-nums">{formatPrice(Number(value))}</span>
                  </>
                )}
              />
            }
          />
          {/* Legenda zostaje także po ukryciu linii, bo bez niej wykres zmieniałby wysokość. */}
          <ChartLegend content={<ChartLegendContent className={cn("text-sm", !compare && "[&>:last-child]:opacity-50")} />} />
          {/* Poprzedni okres jest pod spodem, żeby nie zasłaniał bieżącego. */}
          <Area
            // Nowy klucz rysuje linię od początku, także po kliknięciu w trakcie znikania.
            key={round}
            dataKey="previous"
            hide={!compare && !erasing}
            zIndex={50}
            className="[clip-path:url(#sales-eraser)]"
            type="monotone"
            fill="none"
            stroke="var(--color-previous)"
            strokeOpacity={0.7}
            strokeWidth={1.5}
            strokeDasharray="5 4"
            animationDuration={DRAW}
          />
          <Area
            dataKey="current"
            type="monotone"
            fill="url(#sales-fill)"
            stroke="var(--color-current)"
            strokeWidth={2}
            animationDuration={DRAW}
          />
        </AreaChart>
      </ChartContainer>
    </>
  );
}

type Row = { name: string; pieces: number; revenue: number; share: number };

// Kolor należy do kategorii, więc nie zmienia się razem z kolejnością.
const categoryColors = {
  sluchawki: { color: "var(--chart-1)" },
  pokrowce: { color: "var(--chart-2)" },
  przewody: { color: "var(--chart-3)" },
  ladowarki: { color: "var(--chart-4)" },
} satisfies Record<CategoryId, { color: string }>;

export function CategoryPie({ rows }: { rows: (Row & { id: CategoryId })[] }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
      {/* Czytnik ekranu dostaje listę obok, z tymi samymi liczbami. */}
      <ChartContainer aria-hidden config={categoryColors} className="aspect-square size-40 shrink-0">
        <PieChart accessibilityLayer={false} margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
          <ChartTooltip
            content={
              <ChartTooltipContent
                hideLabel
                className="text-sm"
                formatter={(_, name, item) => (
                  <span>
                    {name}, <span className="font-medium">{item.payload.pieces}&nbsp;szt.</span>
                  </span>
                )}
              />
            }
          />
          <Pie
            data={rows.map((r) => ({ ...r, fill: `var(--color-${r.id})` }))}
            dataKey="revenue"
            nameKey="name"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
            stroke="var(--background)"
            strokeWidth={2}
            rootTabIndex={-1}
            animationBegin={0}
            animationDuration={DRAW}
          />
        </PieChart>
      </ChartContainer>
      <ul className="grid flex-1 basis-28 grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-3">
        {rows.map((r) => (
          <li key={r.id} className="flex gap-2">
            <span className="mt-1.5 size-3 shrink-0 rounded-[3px]" style={{ backgroundColor: categoryColors[r.id].color }} />
            <span>
              <span className="block font-medium">{r.name}</span>
              <span className="block text-sm text-muted-foreground">
                {formatPrice(r.revenue)}, {r.share}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ranking = { revenue: { label: "Sprzedaż", color: "var(--primary)" } } satisfies ChartConfig;

export function RankingBars({ rows, label, nameWidth }: { rows: Row[]; label: string; nameWidth: number }) {
  return (
    <ChartContainer config={ranking} className={cn(base, "mt-4")} style={{ height: rows.length * 48 }}>
      <BarChart data={rows} layout="vertical" aria-label={label} margin={{ left: 0, right: 76, top: 0, bottom: 0 }}>
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          width={nameWidth}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
          tick={{ lineHeight: "1.2em" }}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              className="text-sm"
              labelFormatter={(_, payload) => payload[0]?.payload.name}
              formatter={(value, _, item) => (
                <span>
                  <span className="font-medium">{formatPrice(Number(value))}</span>
                  <span className="text-muted-foreground">
                    , {item.payload.pieces}&nbsp;szt., {item.payload.share}% sprzedaży
                  </span>
                </span>
              )}
            />
          }
        />
        <Bar dataKey="revenue" fill="var(--color-revenue)" radius={5} maxBarSize={22}>
          <LabelList
            dataKey="revenue"
            position="right"
            offset={8}
            className="fill-foreground font-medium"
            formatter={(v) => formatPrice(Number(v))}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
