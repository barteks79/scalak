# Scalak

Strona serwisu sprzętu Apple ze sklepem z akcesoriami. To projekt koncepcyjny: marka, adres, opinie, ceny i stany magazynowe są zmyślone.

![Hero przed naprawą: iPhone z rozbitym ekranem i szare kropki w tle](docs/hero-rozbity.webp)

![Hero po naprawie: iPhone z działającym ekranem i niebieskie kropki w tle](docs/hero-naprawiony.webp)

## Co tu jest

- **Hero, w którym telefon się naprawia.** Przy przewijaniu na płótnie zmieniają się 84 klatki wyrenderowane w Blenderze, a tło z kropek przechodzi z szarego w niebieskie. Przy włączonym ograniczeniu ruchu animacji nie ma.
- **Etapy naprawy** podświetlane w trakcie przewijania.
- **Katalog akcesoriów** z filtrem po modelu urządzenia, kategoriami, promocjami, sortowaniem i wyszukiwarką, która pomija polskie znaki.
- **Koszyk**, który pilnuje stanu magazynowego i przetrwa odświeżenie strony.
- **Zamówienie w pięciu etapach**: konto, dane, dostawa, płatność i potwierdzenie. Kto jest już zalogowany, zaczyna od danych. Płatność jest udawana. Serwer liczy kwotę sam i odrzuca zamówienie, w którym coś się nie zgadza.
- **Dwa konta pokazowe**, klient i administrator. Rejestracji nie ma, a formularz logowania sam wpisuje dane wybranego konta. Klient ma w `/profil` swoje zamówienia i ich statusy.
- **Panel administratora** (`/panel`): sprzedaż z wykresem i porównaniem z poprzednim okresem, najlepiej sprzedające się produkty, statusy i anulowanie zamówień oraz edycja cen, promocji i stanów. Zmiana od razu działa w sklepie, a zamówienie zdejmuje sztuki ze stanu.
- **Formularz kontaktowy** na stronie głównej. Wysłane wiadomości administrator czyta w panelu. Zdjęcie obok formularza to własny render z Blendera.
- **Wersja pokazowa, w której każdy zmienia dane tylko u siebie.** Hasło administratora jest jawne, więc na publicznej stronie baza jest tylko czytana, a zmiany gościa trafiają do jego ciasteczek. Serwer nakłada je na dane z bazy w samym zapytaniu, dzięki czemu listy, wyszukiwarka i wykresy zawsze się zgadzają.

![Sekcja z czterema etapami naprawy](docs/etapy.webp)

## Technologie

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Base UI i shadcn/ui. Baza to lokalne Supabase (Postgres) z Drizzle ORM, a logowanie obsługuje Better Auth.

## Uruchomienie

Potrzebny jest działający Docker.

```bash
pnpm install
cp .env.example .env.development.local   # i wpisz własny BETTER_AUTH_SECRET
pnpm db:start                            # lokalne Supabase
pnpm db:setup                            # migracje, konta, oferta i przykładowe zamówienia
pnpm dev
```

### Gdzie trafiają zmiany

Decyduje o tym `DATABASE_WRITES`. Ustaw je w `.env.development.local`, a w `.env.production.local` pomiń:

| | `DATABASE_WRITES=true` (`pnpm dev`) | bez tego ustawienia (publiczna strona) |
|---|---|---|
| Zamówienia, statusy, wiadomości, ceny i stany | zapisują się w bazie | zapisują się w ciasteczkach gościa na 30 dni |
| Kto widzi zmiany | wszyscy | tylko ten gość, do kliknięcia „Przywróć dane początkowe” |
| Daty zamówień | prawdziwe | przesunięte tak, żeby ostatnie było z ostatniej doby |

W ciasteczkach mieści się kilkanaście zamówień i wiadomości. Gdy skończy się miejsce, strona pyta, czy usunąć 5 najstarszych zmian, i dopiero wtedy zapisuje nową. Logowanie w obu wersjach zapisuje sesję w bazie. Wersję publiczną można obejrzeć u siebie. Potrzebuje własnego pliku ze zmiennymi:

```bash
cp .env.example .env.production.local   # wpisz BETTER_AUTH_SECRET i usuń DATABASE_WRITES
pnpm build
pnpm start
```

Bazę w sieci wpisaną w `.env.production.local` przygotuje `pnpm db:setup:prod`. Jej adres musi kończyć się na `?sslmode=require` (albo `verify-full`), bo inaczej połączenie nie byłoby szyfrowane i build się zatrzyma. Pliku `.env.local` lepiej nie zakładać, bo Next wczytuje go w obu trybach.

Supabase podaje kilka adresów tej samej bazy (przycisk **Connect**):

| Gdzie | Adres | Port |
|---|---|---|
| `.env.production.local`, czyli `pnpm db:setup:prod`, `pnpm build` i `pnpm start` u siebie | Session pooler | 5432 |
| `DATABASE_URL` na hostingu takim jak Vercel | Transaction pooler | 6543 |

### Adresy i testy

Strona działa pod adresem [localhost:3000](http://localhost:3000), a podgląd bazy pod [localhost:54323](http://localhost:54323). Testy:

```bash
pnpm test                                    # zasady zamówień, wiadomości, oferty i statystyk
pnpm exec playwright install chromium webkit # przeglądarki do testów E2E, tylko za pierwszym razem
pnpm test:e2e                                # cała strona w Chromium i WebKit, czyli silniku Safari
```

Testy E2E sprawdzają obie wersje zapisu i zabezpieczenia. Potrzebują działającego Supabase, ale tworzą w nim własne bazy (`scalak_e2e_…`), więc nie ruszają Twoich danych.

Ceny i stany są w bazie, więc `pnpm build` też jej potrzebuje. Po zmianie `src/db/schema.ts` nową migrację tworzy `pnpm db:generate`.

## Zdjęcia i znaki towarowe

Zdjęcia produktów w `public/akcesoria/produkty` pochodzą ze sklepu Apple i należą do Apple Inc. Projekt nie jest powiązany z Apple. Apple, iPhone, iPad, iMac, MacBook i AirPods to znaki towarowe Apple Inc.
