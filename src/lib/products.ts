// Przykładowy asortyment. Aktualne ceny i stany są w bazie, a tutaj tylko te na start.
export type FamilyId = "iphone" | "ipad" | "macbook";
export type Port = "usbc" | "lightning" | "magsafe";
export type Model = { id: string; name: string; family: FamilyId; ports: Port[] };

export const families: { id: FamilyId; name: string }[] = [
  { id: "iphone", name: "iPhone" },
  { id: "ipad", name: "iPad" },
  { id: "macbook", name: "MacBook" },
];

const model = (family: FamilyId, id: string, name: string, ...ports: Port[]): Model => ({ id, name, family, ports });
export const models: Model[] = [
  model("iphone", "iphone-17", "iPhone 17", "usbc"),
  model("iphone", "iphone-16", "iPhone 16", "usbc"),
  model("iphone", "iphone-15", "iPhone 15", "usbc"),
  model("iphone", "iphone-14", "iPhone 14", "lightning"),
  model("iphone", "iphone-13", "iPhone 13", "lightning"),
  model("ipad", "ipad-pro-11", "iPad Pro 11″", "usbc"),
  model("ipad", "ipad-air-11", "iPad Air 11″", "usbc"),
  model("ipad", "ipad-10", "iPad 10. generacji", "usbc"),
  model("ipad", "ipad-9", "iPad 9. generacji", "lightning"),
  model("macbook", "macbook-air-13", "MacBook Air 13″ (M2 i nowsze)", "magsafe", "usbc"),
  model("macbook", "macbook-air-m1", "MacBook Air 13″ (M1)", "usbc"),
  model("macbook", "macbook-air-15", "MacBook Air 15″", "magsafe", "usbc"),
  model("macbook", "macbook-pro-14", "MacBook Pro 14″", "magsafe", "usbc"),
  model("macbook", "macbook-pro-16", "MacBook Pro 16″", "magsafe", "usbc"),
];

export type CategoryId = "przewody" | "ladowarki" | "pokrowce" | "sluchawki";
/** cover to id wariantu, którego zdjęcie przedstawia kategorię na stronie głównej. */
export const categories: { id: CategoryId; name: string; cover: string }[] = [
  { id: "przewody", name: "Przewody", cover: "kabel-usbc-1m" },
  { id: "ladowarki", name: "Ładowarki", cover: "ladowarka-20w" },
  { id: "pokrowce", name: "Pokrowce", cover: "etui-silikon-granat" },
  { id: "sluchawki", name: "Słuchawki", cover: "sluchawki-tws" },
];

export type Color = { id: string; name: string; hex: string };
export type Product = {
  id: string;
  name: string;
  spec: string;
  price: number;
  /** Cena sprzed obniżki. Jest tylko przy przecenionych produktach. */
  oldPrice?: number;
  /** Sztuki według id wariantu. */
  stock: Record<string, number>;
  category: CategoryId;
  /** Pierwszy kolor jest domyślny. */
  colors?: Color[];
  fits: (m: Model) => boolean;
};

const port = (p: Port) => (m: Model) => m.ports.includes(p);
const family = (...f: FamilyId[]) => (m: Model) => f.includes(m.family);
const only = (...ids: string[]) => (m: Model) => ids.includes(m.id);
const any = () => true;

/** `stock` to tutaj liczba sztuk w każdym kolorze. */
const start: (Omit<Product, "stock"> & { stock: number })[] = [
  { id: "kabel-usbc-1m", name: "Przewód USB-C, 60 W", spec: "1 m, w oplocie", price: 99, stock: 42, category: "przewody", fits: port("usbc") },
  {
    id: "etui-silikon", name: "Etui silikonowe", spec: "iPhone 13–17, z MagSafe", price: 199, oldPrice: 249, stock: 18, category: "pokrowce", fits: family("iphone"),
    colors: [{ id: "granat", name: "granatowy", hex: "#55626e" }, { id: "oliwka", name: "zielony", hex: "#88966e" }, { id: "fiolet", name: "fioletowy", hex: "#5b516f" }, { id: "czern", name: "czarny", hex: "#303436" }, { id: "roz", name: "różowy", hex: "#de8bc4" }],
  },
  { id: "ladowarka-35w", name: "Ładowarka 35 W", spec: "Dwa porty USB-C", price: 319, stock: 24, category: "ladowarki", fits: (m) => m.family !== "macbook" || m.id.startsWith("macbook-air") },
  {
    id: "sluchawki-nauszne", name: "AirPods Max", spec: "Nauszne, bezprzewodowe", price: 1999, oldPrice: 2499, stock: 3, category: "sluchawki", fits: any,
    colors: [{ id: "polnoc", name: "północ", hex: "#575e66" }, { id: "niebieski", name: "niebieski", hex: "#a9bec8" }, { id: "fiolet", name: "fioletowy", hex: "#c1b8ce" }, { id: "pomarancz", name: "pomarańczowy", hex: "#deae9b" }, { id: "poswiata", name: "księżycowa poświata", hex: "#d4c8bc" }],
  },
  {
    id: "kabel-magsafe", name: "Przewód USB-C do MagSafe 3", spec: "2 m, w oplocie", price: 249, stock: 31, category: "przewody", fits: port("magsafe"),
    colors: [{ id: "polnoc", name: "północ", hex: "#595e69" }, { id: "srebro", name: "srebrny", hex: "#e2e3e5" }, { id: "szarosc", name: "gwiezdna szarość", hex: "#c1c1c1" }, { id: "poswiata", name: "księżycowa poświata", hex: "#e4e1db" }],
  },
  { id: "podstawka-magnetyczna", name: "Ładowarka MagSafe", spec: "Bezprzewodowa, przewód 1 m", price: 199, stock: 0, category: "ladowarki", fits: family("iphone") },
  { id: "pokrowiec-14", name: "Pokrowiec Rains Puffer 14″", spec: "MacBook 13–14″, czarny", price: 399, stock: 12, category: "pokrowce", fits: only("macbook-air-13", "macbook-air-m1", "macbook-pro-14") },
  { id: "sluchawki-tws", name: "AirPods 5", spec: "Bezprzewodowe, z etui ładującym", price: 649, stock: 9, category: "sluchawki", fits: any },
  { id: "kabel-lightning", name: "Przewód USB-C do Lightning", spec: "1 m, biały", price: 49, oldPrice: 99, stock: 27, category: "przewody", fits: port("lightning") },
  { id: "ladowarka-20w", name: "Ładowarka 20 W", spec: "Jeden port USB-C", price: 99, stock: 36, category: "ladowarki", fits: family("iphone", "ipad") },
  { id: "etui-przezroczyste", name: "Etui przezroczyste", spec: "iPhone 13–17, z MagSafe", price: 249, stock: 22, category: "pokrowce", fits: family("iphone") },
  {
    id: "etui-ipad", name: "Etui Smart Folio", spec: "iPad 10. generacji, Air i Pro 11″", price: 299, oldPrice: 429, stock: 5, category: "pokrowce", fits: only("ipad-10", "ipad-air-11", "ipad-pro-11"),
    colors: [{ id: "denim", name: "denim", hex: "#819eaf" }, { id: "czern", name: "czarny", hex: "#494c4e" }, { id: "fiolek", name: "jasny fiołkowy", hex: "#c9c9e4" }, { id: "szalwia", name: "szałwiowy", hex: "#b4b697" }],
  },
  { id: "kabel-usbc-2m", name: "Przewód USB-C, 240 W", spec: "2 m, w oplocie", price: 149, stock: 16, category: "przewody", fits: port("usbc") },
  { id: "ladowarka-70w", name: "Ładowarka 70 W", spec: "Jeden port USB-C", price: 239, oldPrice: 319, stock: 8, category: "ladowarki", fits: only("macbook-air-13", "macbook-air-m1", "macbook-air-15", "macbook-pro-14") },
  {
    id: "etui-techwoven", name: "Etui TechWoven", spec: "iPhone 13–17, z tkaniny", price: 299, stock: 0, category: "pokrowce", fits: family("iphone"),
    colors: [{ id: "bez", name: "beżowy", hex: "#746a5a" }, { id: "bordo", name: "bordowy", hex: "#633534" }, { id: "oliwka", name: "oliwkowy", hex: "#5a5437" }, { id: "niebieski", name: "niebieski", hex: "#5d6774" }],
  },
  { id: "sluchawki-usbc", name: "EarPods USB-C", spec: "Przewodowe, białe", price: 99, stock: 14, category: "sluchawki", fits: port("usbc") },
  { id: "ladowarka-140w", name: "Ładowarka 140 W", spec: "Jeden port USB-C", price: 499, stock: 2, category: "ladowarki", fits: only("macbook-pro-14", "macbook-pro-16") },
  { id: "pokrowiec-16", name: "Pokrowiec Rains Puffer 16″", spec: "MacBook 15–16″, czarny", price: 399, stock: 7, category: "pokrowce", fits: only("macbook-air-15", "macbook-pro-16") },
  { id: "sluchawki-lightning", name: "EarPods Lightning", spec: "Przewodowe, białe", price: 99, stock: 0, category: "sluchawki", fits: port("lightning") },
];

const variantId = (productId: string, color?: Color) => (color ? `${productId}-${color.id}` : productId);

/** To, co trafia do koszyka: produkt w konkretnym kolorze. */
export const variant = (product: Product, color?: Color) => {
  const id = variantId(product.id, color);
  return {
    id,
    name: color ? `${product.name}, ${color.name}` : product.name,
    product,
    color,
    stock: product.stock[id] ?? 0,
  };
};
export type Variant = ReturnType<typeof variant>;
export const variantsOf = (p: Product) => p.colors?.map((c) => variant(p, c)) ?? [variant(p)];

/** Katalog z cenami i stanami na start. Sklep i serwer używają `withOffer`. */
export const catalogue: Product[] = start.map((p) => ({
  ...p,
  stock: Object.fromEntries((p.colors ?? [undefined]).map((c) => [variantId(p.id, c), p.stock])),
}));

/** Ceny i stany z bazy według id produktu. */
export type Offer = Record<string, { price: number; oldPrice: number | null; stock: Record<string, number> }>;
/** Produktu, którego nie ma w bazie, nie da się kupić. */
export const withOffer = (offer: Offer): Product[] =>
  catalogue.map((p) => {
    const live = offer[p.id];
    return live ? { ...p, ...live, oldPrice: live.oldPrice ?? undefined } : { ...p, stock: {} };
  });

export const whole = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;

export type OfferChange = Offer[string];
/** Zmiana wpisana w panelu, gotowa do zapisu, albo null. Stany mogą dotyczyć tylko części kolorów. */
export function parseOffer(productId: string, input: OfferChange): OfferChange | null {
  const product = catalogue.find((p) => p.id === productId);
  const { price, oldPrice, stock } = Object(input) as OfferChange;
  if (!product || !whole(price, 1, MAX_PRICE)) return null;
  if (oldPrice !== null && !whole(oldPrice, price + 1, MAX_PRICE)) return null;
  const known = Object.entries(Object(stock) as Record<string, number>).every(
    ([id, n]) => Object.hasOwn(product.stock, id) && whole(n, 0, MAX_STOCK),
  );
  return known ? { price, oldPrice, stock: { ...stock } } : null;
}
export const MAX_PRICE = 20_000;
export const MAX_STOCK = 999;

/** Zdjęcia pochodzą ze sklepu Apple i należą do Apple. Informacja o tym jest też w stopce i README. */
export const photo = (v: Pick<Variant, "id">) => `/akcesoria/produkty/${v.id}.webp`;

/** device to id modelu albo całej rodziny ("iphone"). Nieznana wartość nie filtruje. */
export function matches(product: Product, device: string | null) {
  const chosen = models.filter((m) => m.id === device || m.family === device);
  return chosen.length === 0 || chosen.some(product.fits);
}

export const sorts = { polecane: "Polecane", najtansze: "Od najtańszych", najdrozsze: "Od najdroższych" } as const;
export type SortId = keyof typeof sorts;

/** „Ładowarka USB-C” i „ladowarka usbc” mają znaleźć to samo. NFD nie rozkłada „ł”. */
const plain = (text: string) =>
  text.toLowerCase().replaceAll("ł", "l").normalize("NFD").replace(/[^a-z0-9\s]/g, "");

function mentions(p: Product, query: string) {
  const category = categories.find((c) => c.id === p.category)?.name;
  const fitting = models.filter(p.fits).map((m) => m.name);
  const text = plain([p.name, p.spec, category, ...fitting, ...(p.colors ?? []).map((c) => c.name)].join(" ")).replace(/\s/g, "");
  return plain(query).split(/\s+/).every((word) => text.includes(word));
}

/** Zakładka obok kategorii: zbiera przecenione produkty ze wszystkich. */
export const PROMO = "promocje";
/** W dół, żeby plakietka nigdy nie obiecywała większej obniżki niż prawdziwa. */
export const discount = (p: Product) => (p.oldPrice ? Math.floor(((p.oldPrice - p.price) * 100) / p.oldPrice) : 0);

export const isAvailable = (p: Product) => variantsOf(p).some((v) => v.stock > 0);

export function findProducts(
  products: Product[],
  device: string | null,
  category: string | null,
  sort: string | null,
  query = "",
  onlyAvailable = false,
) {
  const known = categories.some((c) => c.id === category);
  const found = products.filter(
    (p) =>
      matches(p, device) &&
      (category === PROMO ? discount(p) > 0 : !known || p.category === category) &&
      (!onlyAvailable || isAvailable(p)) &&
      mentions(p, query),
  );
  if (sort === "najtansze") found.sort((a, b) => a.price - b.price);
  if (sort === "najdrozsze") found.sort((a, b) => b.price - a.price);
  // Niedostępne zawsze na końcu. Sortowanie jest stabilne, więc kolejność wybrana wyżej zostaje w obu grupach.
  return found.sort((a, b) => Number(isAvailable(b)) - Number(isAvailable(a)));
}

const LOW_STOCK = 5;
export const isLow = (v: Variant) => v.stock <= LOW_STOCK;

const portNames: Record<Port, string> = { usbc: "USB-C", lightning: "Lightning", magsafe: "MagSafe 3" };
export const portHint = (m: Model) =>
  m.ports.length > 1
    ? `${m.name} ma złącza ${m.ports.map((p) => portNames[p]).join(" i\u00a0")}.`
    : `${m.name} ma złącze ${portNames[m.ports[0]]}.`;

const money = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
export const formatPrice = (value: number) => money.format(value);

export function plural(n: number, one: string, few: string, many: string) {
  const isFew = n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14);
  return n === 1 ? one : isFew ? few : many;
}
export const countLabel = (n: number) => `${n} ${plural(n, "produkt", "produkty", "produktów")}`;
