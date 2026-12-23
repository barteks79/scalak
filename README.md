# Scalak

Strona serwisu sprzętu Apple ze sklepem z akcesoriami. To projekt koncepcyjny: marka, adres, opinie, ceny i stany magazynowe są zmyślone.

![Hero przed naprawą: iPhone z rozbitym ekranem i szare kropki w tle](docs/hero-rozbity.webp)

![Hero po naprawie: iPhone z działającym ekranem i niebieskie kropki w tle](docs/hero-naprawiony.webp)

## Co tu jest

- **Hero, w którym telefon się naprawia.** Przy przewijaniu na płótnie zmieniają się 84 klatki wyrenderowane w Blenderze, a tło z kropek przechodzi z szarego w niebieskie. Przy włączonym ograniczeniu ruchu animacji nie ma.
- **Etapy naprawy** podświetlane w trakcie przewijania.
- **Katalog akcesoriów** z filtrem po modelu urządzenia, kategoriami, promocjami, sortowaniem i wyszukiwarką, która pomija polskie znaki.
- **Koszyk**, który pilnuje stanu magazynowego i przetrwa odświeżenie strony.
- **Zamówienie w czterech etapach**: dane, dostawa, płatność i potwierdzenie. Płatność jest udawana, a zamówienie zapisuje się w bazie. Serwer liczy kwotę sam i odrzuca zamówienie, w którym coś się nie zgadza.
- **Panel admina** pod `/panel` z listą zamówień. Nie ma rejestracji, jest jedno konto pokazowe, a strona logowania ma jego dane już wpisane.

![Sekcja z czterema etapami naprawy](docs/etapy.webp)

## Technologie

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Base UI i shadcn/ui. Baza to lokalne Supabase (Postgres) z Drizzle ORM, a logowanie obsługuje Better Auth.

## Uruchomienie

Potrzebny jest działający Docker.

```bash
pnpm install
cp .env.example .env.local   # i wpisz własny BETTER_AUTH_SECRET
pnpm db:start                # lokalne Supabase
pnpm db:setup                # migracje i konto pokazowe
pnpm dev
```

Strona działa pod adresem [localhost:3000](http://localhost:3000), a podgląd bazy pod [localhost:54323](http://localhost:54323). Testy:

```bash
pnpm test
```

Po zmianie `src/db/schema.ts` nową migrację tworzy `pnpm exec drizzle-kit generate`.

## Zdjęcia i znaki towarowe

Zdjęcia produktów w `public/akcesoria/produkty` pochodzą ze sklepu Apple i należą do Apple Inc. Projekt nie jest powiązany z Apple. Apple, iPhone, iPad, iMac, MacBook i AirPods to znaki towarowe Apple Inc.
