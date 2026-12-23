"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatPrice } from "@/lib/products";
import { cn } from "@/lib/utils";

const number = new Intl.NumberFormat("pl-PL");

// Wykres przyjmuje fokus (strzałki przesuwają dymek), a styl z shadcn chowa jego obrys.
const base = "aspect-auto w-full rounded-lg text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

const config = { revenue: { label: "Sprzedaż", color: "var(--primary)" } } satisfies ChartConfig;

/** Dymek: na górze pole `title`, niżej kwota i pole `note`. Funkcja, a nie komponent, bo Recharts sam dokłada dane do elementu. */
const tip = (title: string, note: string) => (
  <ChartTooltipContent
    className="text-sm"
    labelFormatter={(_, payload) => payload[0]?.payload[title]}
    formatter={(value, _, item) => (
      <span>
        <span className="font-medium">{formatPrice(Number(value))}</span>
        <span className="text-muted-foreground">, {item.payload[note]}</span>
      </span>
    )}
  />
);

/** Daty przychodzą gotowe z serwera, bo przeglądarka może je zapisać trochę inaczej. */
export type SalesPoint = { tick: string; period: string; orders: string; revenue: number };

export function SalesArea({ points }: { points: SalesPoint[] }) {
  return (
    <ChartContainer config={config} className={cn(base, "mt-6 h-64 lg:h-104")}>
      <AreaChart data={points} aria-label="Wykres sprzedaży" margin={{ left: 0, right: 28, top: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.35} />
            <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="tick" tickLine={false} axisLine={false} tickMargin={10} minTickGap={16} interval="equidistantPreserveStart" />
        <YAxis width="auto" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v: number) => number.format(v)} />
        <ChartTooltip content={tip("period", "orders")} />
        <Area dataKey="revenue" type="monotone" fill="url(#sales-fill)" stroke="var(--color-revenue)" strokeWidth={2} />
      </AreaChart>
    </ChartContainer>
  );
}

export type RankingRow = { name: string; details: string; revenue: number };

export function RankingBars({ rows, label, nameWidth }: { rows: RankingRow[]; label: string; nameWidth: number }) {
  return (
    <ChartContainer config={config} className={cn(base, "mt-4")} style={{ height: rows.length * 48 }}>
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
        <ChartTooltip content={tip("name", "details")} />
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
