"use client";

import { Tabs } from "@base-ui/react/tabs";
import {
  BadgePercentIcon,
  CableIcon,
  CheckIcon,
  HeadphonesIcon,
  LayoutGridIcon,
  MinusIcon,
  PhoneIcon,
  PlugIcon,
  PlusIcon,
  SearchIcon,
  SmartphoneIcon,
} from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useCart } from "@/components/cart";
import { Price } from "@/components/price";
import { Reveal } from "@/components/reveal";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  categories,
  countLabel,
  discount,
  families,
  findProducts,
  isAvailable,
  isLow,
  models,
  photo,
  portHint,
  PROMO,
  sorts,
  variant,
  variantsOf,
  type Product,
  type SortId,
} from "@/lib/products";
import { pl, shop } from "@/lib/shop";
import { cn } from "@/lib/utils";

type Filters = { model: string | null; typ: string | null; sort: string | null; dostepne: string | null };

/** Filtry żyją w adresie, więc wynik można wysłać linkiem, a „wstecz” działa. Szukany tekst zostaje na stronie. */
export function Catalog() {
  const params = useSearchParams();
  return (
    <CatalogView
      model={params.get("model")}
      typ={params.get("typ")}
      sort={params.get("sort")}
      dostepne={params.get("dostepne")}
    />
  );
}

function setFilter(key: keyof Filters, value: string | null) {
  const url = new URL(location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  history.replaceState(null, "", url);
}

const ALL = "wszystkie";
const tabs = [
  { id: ALL, name: "Wszystkie", Icon: LayoutGridIcon },
  ...categories.map((c) => ({
    ...c,
    Icon: { przewody: CableIcon, ladowarki: PlugIcon, pokrowce: SmartphoneIcon, sluchawki: HeadphonesIcon }[c.id],
  })),
  { id: PROMO, name: "Promocje", Icon: BadgePercentIcon },
];
const deviceNames: Record<string, string> = {
  [ALL]: "Wszystkie urządzenia",
  ...Object.fromEntries(families.map((f) => [f.id, `Każdy ${f.name}`])),
  ...Object.fromEntries(models.map((m) => [m.id, m.name])),
};

export function CatalogView({ model, typ, sort, dostepne }: Filters) {
  const { products } = useCart();
  const [query, setQuery] = useState("");
  const found = findProducts(products, model, typ, sort, query, dostepne === "tak");
  const chosen = models.find((m) => m.id === model);
  const tab = tabs.find((t) => t.id === typ)?.id ?? ALL;
  const trigger = "gap-2 bg-card px-3.5 text-base font-medium data-[size=default]:h-11 max-sm:w-full";
  const item = "py-2.5 pl-3 text-base";

  return (
    <Tabs.Root value={tab} onValueChange={(v) => setFilter("typ", v === ALL ? null : v)}>
      <div className="flex items-center justify-between gap-6 border-b">
        <div className="-mb-px overflow-x-auto [scrollbar-width:none]">
          <Tabs.List aria-label="Rodzaj" className="relative flex w-max gap-5 lg:gap-7">
            {tabs.map(({ id, name, Icon }) => (
              <Tabs.Tab
                key={id}
                value={id}
                className="flex h-12 items-center gap-2 font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-selected:text-foreground"
              >
                <Icon aria-hidden className="size-4" />
                {name}
              </Tabs.Tab>
            ))}
            {/* Przednia krawędź rusza od razu, a tylna ją dogania, więc podkreślenie wydłuża się i skraca. */}
            <Tabs.Indicator
              renderBeforeHydration
              className="absolute right-(--active-tab-right) bottom-0 left-(--active-tab-left) h-0.5 bg-primary motion-safe:data-[activation-direction=left]:[transition:left_250ms_ease-out,right_300ms_ease-in-out_60ms] motion-safe:data-[activation-direction=right]:[transition:right_250ms_ease-out,left_300ms_ease-in-out_60ms]"
            />
          </Tabs.List>
        </div>
        <p aria-live="polite" className="shrink-0 text-muted-foreground max-md:sr-only">
          {countLabel(found.length)}
        </p>
      </div>

      <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap sm:gap-3">
        <label className="relative sm:w-64">
          <span className="sr-only">Szukaj akcesoriów</span>
          <SearchIcon aria-hidden className="absolute top-3.5 left-3.5 size-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Szukaj"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 w-full appearance-none rounded-lg border border-input bg-card pr-3 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>
        <Select
          items={deviceNames}
          value={model && model in deviceNames ? model : ALL}
          onValueChange={(v) => setFilter("model", v === ALL ? null : v)}
        >
          <SelectTrigger aria-label="Twoje urządzenie" className={trigger}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} align="start" className="max-h-96 min-w-72">
            <SelectItem value={ALL} className={item}>
              {deviceNames[ALL]}
            </SelectItem>
            {families.map((f) => (
              <SelectGroup key={f.id}>
                <SelectLabel className="px-3 pt-3 text-sm">{f.name}</SelectLabel>
                {[f.id, ...models.filter((m) => m.family === f.id).map((m) => m.id)].map((id) => (
                  <SelectItem key={id} value={id} className={item}>
                    {deviceNames[id]}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        <label className="flex h-11 cursor-pointer items-center gap-2.5 px-1 font-medium">
          <input
            type="checkbox"
            checked={dostepne === "tak"}
            onChange={(e) => setFilter("dostepne", e.target.checked ? "tak" : null)}
            className="size-5 cursor-pointer accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          Tylko dostępne
        </label>
        <Select
          items={sorts}
          value={sort && sort in sorts ? (sort as SortId) : "polecane"}
          onValueChange={(v) => setFilter("sort", v === "polecane" ? null : v)}
        >
          <SelectTrigger aria-label="Kolejność" className={cn(trigger, "lg:ml-auto")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} align="end" className="min-w-52">
            {Object.entries(sorts).map(([id, name]) => (
              <SelectItem key={id} value={id} className={item}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs.Panel value={tab} className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {chosen && (
          <p className="mt-4 text-muted-foreground">{pl(portHint(chosen))} Resztę ukryliśmy, bo nie pasuje.</p>
        )}

        {found.length === 0 ? (
          <div className="mt-5 rounded-xl border bg-muted p-8 sm:p-12">
            <p className="max-w-[40ch] text-2xl font-medium">Nic nie pasuje do tych filtrów.</p>
            <Button
              variant="outline"
              size="xl"
              className="mt-6"
              onClick={() => {
                setQuery("");
                setFilter("typ", null);
                setFilter("dostepne", null);
              }}
            >
              Pokaż inne akcesoria
            </Button>
          </div>
        ) : (
          <ul className="mt-5 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-12">
            {found.map((p, i) => (
              <ProductCard key={p.id} product={p} first={i < 3} />
            ))}
          </ul>
        )}
      </Tabs.Panel>
      {/* Reveal szuka elementów tylko przy montowaniu, więc nowa lista kart potrzebuje nowego. */}
      <Reveal key={found.map((p) => p.id).join()} />
    </Tabs.Root>
  );
}

/** `first` to karty widoczne od razu, więc ich zdjęcia nie czekają na przewijanie. */
function ProductCard({ product: p, first }: { product: Product; first: boolean }) {
  const { cart, change } = useCart();
  const plus = useRef<HTMLButtonElement>(null);
  // Na start pierwszy dostępny kolor, żeby karta nie pokazywała braku, gdy inne są na miejscu.
  const [color, setColor] = useState(p.colors?.find((c) => variant(p, c).stock > 0) ?? p.colors?.[0]);
  const v = variant(p, color);
  const inCart = cart[v.id] ?? 0;
  // Id, a nie tak/nie: po zmianie koloru w trakcie animacji znaczek nie przechodzi na inny wariant.
  const [added, setAdded] = useState<string | null>(null);
  const confirming = added === v.id;
  const open = inCart > 0 && !confirming;
  const add = () => {
    change(v.id, 1);
    if (inCart > 0) return;
    setAdded(v.id);
    setTimeout(() => setAdded((id) => (id === v.id ? null : id)), 900);
  };
  const available = v.stock > 0;
  const badge = available ? isLow(v) && "Ostatnie sztuki" : isAvailable(p) ? "Brak tego koloru" : "Brak w magazynie";

  const round =
    "size-12 rounded-full bg-transparent hover:bg-white/15 focus-visible:ring-white/70 focus-visible:ring-inset [&_svg]:size-5!";

  return (
    <li data-reveal className="group">
      <div className="relative overflow-hidden rounded-2xl bg-tile shadow-[inset_0_1px_1px_#fff,inset_0_-1px_2px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.07)]">
        {/* Zdjęcia wszystkich kolorów leżą jedno na drugim i wczytują się razem, więc zmiana koloru jest natychmiastowa. */}
        <div className="grid *:col-start-1 *:row-start-1">
          {variantsOf(p).map(({ id }) => (
            <Image
              key={id}
              src={photo({ id })}
              alt=""
              width={800}
              height={800}
              sizes="(min-width: 64rem) 371px, (min-width: 40rem) 50vw, 100vw"
              loading={first ? "eager" : "lazy"}
              fetchPriority={id !== v.id ? "low" : first ? "high" : "auto"}
              // Bez tego przeglądarka rozpakowuje zdjęcie dopiero po odsłonięciu i miga puste tło.
              decoding="sync"
              className={cn("w-full", !available && "opacity-45", id !== v.id && "invisible")}
            />
          ))}
        </div>
        <div className="absolute top-4 left-4 flex gap-1.5 text-sm font-medium *:rounded-full *:px-3 *:py-1">
          {p.oldPrice && <span className="bg-green-700 text-white">−{discount(p)}%</span>}
          {badge && <span className="bg-card">{pl(badge)}</span>}
        </div>
        {p.colors && (
          <fieldset className="absolute top-1/2 right-2.5 -translate-y-1/2">
            <legend className="sr-only">Kolor: {p.name}</legend>
            {p.colors.map((c) => (
              <label key={c.id} title={c.name} className="relative grid size-9 cursor-pointer place-items-center">
                <input
                  type="radio"
                  name={`kolor-${p.id}`}
                  checked={c.id === color?.id}
                  onChange={() => setColor(c)}
                  className="peer sr-only"
                />
                {/* Obwódka z odstępem oznacza kolor ze zdjęcia, cienka linia trzyma jasne kropki na jasnym tle. */}
                <span
                  aria-hidden
                  style={{ backgroundColor: c.hex }}
                  className="size-5 rounded-full ring-1 ring-navy/25 ring-offset-tile transition-shadow peer-checked:ring-2 peer-checked:ring-navy peer-checked:ring-offset-2 peer-focus-visible:ring-3 peer-focus-visible:ring-ring"
                />
                <span className="sr-only">{c.name}</span>
              </label>
            ))}
          </fieldset>
        )}
        {available ? (
          // Plus zostaje pod kursorem, a liczba i minus wysuwają się w prawo, więc można klikać dalej.
          <div
            className={cn(
              "absolute bottom-4 left-4 flex rounded-full text-white transition-colors duration-300",
              // Światło pada z góry: jasna górna krawędź, ciemniejsza dolna i miękki cień pod spodem.
              "shadow-[inset_0_1px_1px_rgb(255_255_255/0.45),inset_0_-2px_2px_rgb(0_0_0/0.2),0_1px_2px_rgb(0_0_0/0.15),0_4px_10px_-3px_rgb(0_0_0/0.3)]",
              confirming ? "bg-green-600" : "bg-primary",
            )}
          >
            <Button ref={plus} className={round} disabled={inCart >= v.stock && !confirming} onClick={add}>
              <span aria-hidden className="grid *:col-start-1 *:row-start-1 *:transition *:duration-300">
                <PlusIcon className={cn(confirming && "scale-0 rotate-90 opacity-0")} />
                <CheckIcon
                  strokeWidth={3}
                  className={cn("ease-[cubic-bezier(0.34,1.56,0.64,1)]", !confirming && "scale-0 -rotate-45 opacity-0")}
                />
              </span>
              <span className="sr-only">{inCart > 0 ? "Dodaj sztukę" : "Do koszyka"}: {v.name}</span>
            </Button>
            <div
              inert={!open}
              className={cn(
                "flex items-center overflow-hidden rounded-r-full transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none",
                open ? "w-20" : "w-0 opacity-0",
              )}
            >
              {/* Przy chowaniu licznik nie miga zerem. */}
              <span className="w-8 shrink-0 text-center font-medium tabular-nums">{inCart || 1}</span>
              <Button
                className={round}
                onClick={() => {
                  // Minus zaraz zniknie, więc fokus klawiatury przechodzi na plus.
                  if (inCart === 1) plus.current?.focus();
                  change(v.id, -1);
                }}
              >
                <MinusIcon aria-hidden />
                <span className="sr-only">Usuń sztukę: {v.name}</span>
              </Button>
            </div>
          </div>
        ) : (
          <a
            href={shop.phoneHref}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "absolute bottom-4 left-4 h-12 rounded-full px-4 text-base",
            )}
          >
            <PhoneIcon aria-hidden />
            Zapytaj<span className="sr-only"> telefonicznie: {v.name}</span>
          </a>
        )}
      </div>
      {/* Ten sam ruch co na kartach napraw: tekst się unosi, a zdjęcie stoi. */}
      <div className="pt-4 transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-[1.5px]">
        <h2 className="text-xl leading-snug tracking-tight">{pl(p.name)}</h2>
        <p className="mt-1 text-muted-foreground">{pl(p.spec)}</p>
        <p className="mt-2 text-lg font-medium">
          <Price product={p} />
        </p>
      </div>
    </li>
  );
}
