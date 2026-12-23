/** Fikcyjna marka. Domena .example, numer z samych zer i kod 00-000 nie należą do nikogo. */
export const shop = {
  name: "Scalak",
  phone: "22 000 00 00",
  phoneHref: "tel:+48220000000",
  email: "kontakt@scalak.example",
  street: "ul. Lutownicza\u00a08",
  city: "00-000 Warszawa",
  hours: "Pon.–pt., 10:00–18:00",
  github: "https://github.com/barteks79/scalak",
};

export const warranty = "12\u00a0miesięcy";

/** Przykładowe liczby, tak też są podpisane na stronie. */
export const rating = { value: 4.9, count: 312 };

/** Bez łamania po jednoliterowych spójnikach i przyimkach oraz w środku „USB-C”. */
export const pl = (text: string) =>
  text.replace(/(^|[\s(])([aiouwz]) /gi, "$1$2\u00a0").replaceAll("USB-C", "USB-\u2060C");

export type DeviceId = "iphone" | "macbook" | "ipad" | "imac";
export type Device = { id: DeviceId; name: string; faults: { name: string; fix: string }[] };

export const devices: Device[] = [
  {
    id: "iphone",
    name: "iPhone",
    faults: [
      { name: "Rozbity ekran", fix: "Zakładamy nowy ekran, a potem sprawdzamy dotyk, kolory i czujniki." },
      { name: "Słaba bateria", fix: "Mierzymy pobór prądu. Jeśli winna jest bateria, wymieniamy ją od ręki." },
      { name: "Zalany telefon", fix: "Wyłącz go i nie ładuj. Otworzymy go, usuniemy wilgoć i sprawdzimy, które części ucierpiały." },
      { name: "Nie ładuje się", fix: "Zaczynamy od czyszczenia portu, bo często to wystarcza. Jeśli nie, wymieniamy gniazdo." },
      { name: "Aparat nie działa", fix: "Sprawdzamy moduł aparatu i jego złącze, a potem wymieniamy uszkodzoną część." },
      { name: "Brak dźwięku", fix: "Testujemy głośniki, mikrofony i układ audio, żeby nie wymieniać niczego na próbę." },
    ],
  },
  {
    id: "macbook",
    name: "MacBook",
    faults: [
      { name: "Zalany laptop", fix: "Odłącz zasilanie i nie próbuj go uruchamiać. Im szybciej wyczyścimy płytę, tym większa szansa na naprawę." },
      { name: "Słaba bateria", fix: "Odczytujemy liczbę cykli i pojemność. Zużytą albo spuchniętą baterię wymieniamy." },
      { name: "Brak obrazu", fix: "Podłączamy zewnętrzny monitor i ustalamy, czy zawiódł ekran, taśma czy płyta główna." },
      { name: "Nie ładuje się", fix: "Sprawdzamy zasilacz, przewód i port. Dopiero potem szukamy usterki na płycie." },
      { name: "Nie działa klawiatura", fix: "Czyścimy ją, a jeśli to nie pomoże, wymieniamy na nową." },
      { name: "Przegrzewa się", fix: "Usuwamy kurz, nakładamy nową pastę i sprawdzamy wentylatory pod obciążeniem." },
      { name: "Uszkodzona płyta", fix: "Szukamy uszkodzonego układu pod mikroskopem i wymieniamy tylko jego." },
    ],
  },
  {
    id: "ipad",
    name: "iPad",
    faults: [
      { name: "Rozbita szybka", fix: "Wymieniamy szybkę, a gdy ekran też jest uszkodzony, cały wyświetlacz." },
      { name: "Słaba bateria", fix: "Sprawdzamy jej stan i wkładamy nową, jeśli nie trzyma już ładunku." },
      { name: "Nie ładuje się", fix: "Czyścimy albo wymieniamy port i testujemy ładowanie z różnymi przewodami." },
      { name: "Zalany iPad", fix: "Nie podłączaj go do ładowarki. Osuszymy go w środku i sprawdzimy każde złącze." },
      { name: "Aparat nie działa", fix: "Ustalamy, czy zawiódł aparat, czy oprogramowanie, i usuwamy przyczynę." },
      { name: "Brak dźwięku", fix: "Sprawdzamy głośniki i ich połączenie z płytą, potem naprawiamy to, co nie działa." },
    ],
  },
  {
    id: "imac",
    name: "iMac",
    faults: [
      { name: "Działa wolno", fix: "Testujemy dysk i pamięć. W starszych modelach najwięcej daje szybszy dysk." },
      { name: "Przegrzewa się", fix: "Otwieramy obudowę, usuwamy kurz i wymieniamy pastę na procesorze." },
      { name: "Brak obrazu", fix: "Ustalamy, czy problem leży w ekranie, zasilaniu czy grafice, i podajemy koszt każdej opcji." },
      { name: "Zalany iMac", fix: "Wyjmij wtyczkę z gniazdka. Rozbierzemy go, wyczyścimy i sprawdzimy zasilacz." },
      { name: "Uszkodzona płyta", fix: "Mierzymy napięcia krok po kroku, aż znajdziemy część, która zawiodła." },
    ],
  },
];
