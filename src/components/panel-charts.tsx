"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatPrice } from "@/lib/products";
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

export function SalesArea({ points }: { points: SalesPoint[] }) {
  const [compare, setCompare] = useState(true);
  const Icon = compare ? EyeOffIcon : EyeIcon;
  return (
    <>
      <Button
        variant="outline"
        className="mt-4 h-10 px-4 text-base sm:absolute sm:top-6 sm:right-6 sm:mt-0"
        onClick={() => setCompare(!compare)}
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
            dataKey="previous"
            hide={!compare}
            type="monotone"
            fill="none"
            stroke="var(--color-previous)"
            strokeOpacity={0.7}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          <Area dataKey="current" type="monotone" fill="url(#sales-fill)" stroke="var(--color-current)" strokeWidth={2} />
        </AreaChart>
      </ChartContainer>
    </>
  );
}

const ranking = { revenue: { label: "Sprzedaż", color: "var(--primary)" } } satisfies ChartConfig;

export type RankingRow = { name: string; details: string; revenue: number };

export function RankingBars({ rows, label, nameWidth }: { rows: RankingRow[]; label: string; nameWidth: number }) {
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
                  <span className="text-muted-foreground">, {item.payload.details}</span>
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
