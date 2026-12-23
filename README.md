# Scalak

Strona serwisu sprzętu Apple ze sklepem z akcesoriami. To projekt koncepcyjny: marka, adres, opinie, ceny i stany magazynowe są zmyślone.

![Hero przed naprawą: iPhone z rozbitym ekranem i szare kropki w tle](docs/hero-rozbity.webp)

![Hero po naprawie: iPhone z działającym ekranem i niebieskie kropki w tle](docs/hero-naprawiony.webp)

## Co tu jest

- **Hero, w którym telefon się naprawia.** Przy przewijaniu na płótnie zmieniają się 84 klatki wyrenderowane w Blenderze, a tło z kropek przechodzi z szarego w niebieskie. Przy włączonym ograniczeniu ruchu animacji nie ma.
- **Etapy naprawy** podświetlane w trakcie przewijania.
- **Katalog akcesoriów** z filtrem po modelu urządzenia, kategoriami, promocjami, sortowaniem i wyszukiwarką, która pomija polskie znaki.
- **Koszyk**, który pilnuje stanu magazynowego. Działa tylko w pamięci przeglądarki i nie wysyła zamówień.

![Sekcja z czterema etapami naprawy](docs/etapy.webp)

## Technologie

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Base UI i shadcn/ui.

## Uruchomienie

```bash
pnpm install
pnpm dev
```

Strona działa pod adresem [localhost:3000](http://localhost:3000). Testy katalogu:

```bash
node --test src/lib/products.test.mjs
```

## Zdjęcia i znaki towarowe

Zdjęcia produktów w `public/akcesoria/produkty` pochodzą ze sklepu Apple i należą do Apple Inc. Projekt nie jest powiązany z Apple. Apple, iPhone, iPad, iMac, MacBook i AirPods to znaki towarowe Apple Inc.
