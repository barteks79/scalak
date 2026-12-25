import { expect } from "@playwright/test";
import { addToCart, asksBeforeUnload, baseURL, finishOrder, holdData, openCheckout, orderRow, ready, signIn, test } from "./helpers.ts";

test.beforeEach(({ page }) => signIn(page, "admin"));

test("przegląd startuje od 7 dni, a okres i linię porównania da się zmienić", async ({ page }) => {
  await page.goto("/panel");
  const period = page.getByRole("navigation", { name: "Okres" });
  await expect(period.getByRole("link", { name: "7 dni" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Najlepiej sprzedają się" })).toBeVisible();
  await expect(page.locator("[data-slot=chart]").first()).toBeVisible();

  const box = () => page.locator("[data-slot=chart]").first().boundingBox();
  const before = await box();
  await page.getByRole("button", { name: "Ukryj poprzedni okres" }).click();
  await expect(page.getByRole("button", { name: "Pokaż poprzedni okres" })).toBeVisible();
  expect(await box()).toEqual(before);

  await period.getByRole("link", { name: "12 tygodni" }).click();
  await expect(page).toHaveURL("/panel?dni=84");
  await expect(period.getByRole("link", { name: "12 tygodni" })).toHaveAttribute("aria-current", "page");
  // Szkielet na czas wczytywania nie kasuje ustawień wykresu.
  await expect(page.getByRole("button", { name: "Pokaż poprzedni okres" })).toBeVisible();
  // Sprzedaż w złotych to suma słupków z tabeli pod wykresem.
  await page.getByText("Pokaż liczby w tabeli").click();
  const sum = await page.locator("details tbody tr").evaluateAll((rows) =>
    rows.reduce((total, row) => total + Number(row.children[2].textContent!.replace(/\D/g, "")), 0),
  );
  const shown = await page.getByRole("heading", { name: "Sprzedaż w złotych" }).locator("+ p").innerText();
  expect(Number(shown.replace(/\D/g, ""))).toBe(sum);
});

test("zakładki panelu przenoszą między stronami", async ({ page }) => {
  await page.goto("/panel");
  const nav = page.getByRole("navigation", { name: "Panel" });
  for (const [name, path] of [["Zamówienia", "/panel/zamowienia"], ["Oferta", "/panel/oferta"], ["Wiadomości", "/panel/wiadomosci"], ["Przegląd", "/panel"]]) {
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
});

test("powrót na zakładkę panelu nie pyta serwera, a nowe zamówienie od razu odświeża wszystkie", async ({ page }) => {
  await addToCart(page, "Ładowarka 20 W");
  await page.goto("/panel/zamowienia");
  const nav = page.getByRole("navigation", { name: "Panel" });
  const orders = page.getByRole("row").filter({ hasText: "SC-" });
  await expect(orders.first()).toBeVisible();
  await nav.getByRole("link", { name: "Przegląd" }).click();
  const waiting = page.getByRole("link", { name: /^\d+\s*now/ });
  const before = parseInt(await waiting.innerText());

  const asked: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/panel") && request.method() === "GET") asked.push(url.pathname);
  });
  await nav.getByRole("link", { name: "Zamówienia" }).click();
  await expect(orders.first()).toBeVisible();
  await nav.getByRole("link", { name: "Przegląd" }).click();
  await expect(waiting).toBeVisible();
  expect(asked).toEqual([]);

  await openCheckout(page);
  const number = await finishOrder(page);
  await page.keyboard.press("Escape");
  await expect(waiting).toHaveText(new RegExp(`^${before + 1}\\D`));
  await nav.getByRole("link", { name: "Zamówienia" }).click();
  await expect(orderRow(page, number)).toBeVisible();
});

test("wybór w panelu widać od razu, a do przyjścia danych jest szkielet", async ({ page }) => {
  const loading = page.locator("main").getByText("Ładowanie…");
  const link = (nav: string, name: string | RegExp) => page.getByRole("navigation", { name: nav }).getByRole("link", { name });
  const orders = page.getByRole("region", { name: "Lista zamówień" });
  const search = page.getByPlaceholder("Numer albo produkt");
  const cases = [
    {
      path: "/panel/oferta",
      old: page.getByRole("region", { name: "Lista produktów" }),
      choose: () => link("Stan magazynu", "Do uzupełnienia").click(),
      chosen: link("Stan magazynu", "Do uzupełnienia"),
      url: "/panel/oferta?stan=niski",
    },
    {
      path: "/panel",
      old: page.getByRole("heading", { name: "Najlepiej sprzedają się" }),
      choose: () => link("Okres", "12 tygodni").click(),
      chosen: link("Okres", "12 tygodni"),
      url: "/panel?dni=84",
    },
    {
      path: "/panel/zamowienia",
      old: orders,
      choose: () => link("Status", /^Zakończone/).click(),
      chosen: link("Status", /^Zakończone/),
      url: "/panel/zamowienia?status=zakonczone",
    },
    // Zakładka panelu prowadzi tu na tę samą stronę bez filtra.
    {
      path: "/panel/zamowienia?status=zakonczone",
      old: orders,
      choose: () => link("Panel", "Zamówienia").click(),
      chosen: link("Status", /^Wszystkie/),
      url: "/panel/zamowienia",
    },
    {
      path: "/panel/zamowienia",
      old: orders,
      choose: () => link("Strony", "Starsze").click(),
      chosen: link("Status", /^Wszystkie/),
      url: "/panel/zamowienia?strona=2",
    },
    {
      path: "/panel/zamowienia",
      old: orders,
      choose: async () => {
        await search.fill("SC-1000");
        await search.press("Enter");
      },
      chosen: link("Status", /^Wszystkie/),
      url: "/panel/zamowienia?szukaj=SC-1000",
    },
  ];
  for (const { path, old, choose, chosen, url } of cases)
    await test.step(url, async () => {
      await page.goto(path);
      await expect(old).toBeVisible();
      await ready(chosen);
      const release = await holdData(page);
      await choose();
      await expect(chosen).toHaveAttribute("aria-current", "page");
      await expect(loading).toBeAttached();
      await expect(old).toBeHidden();
      expect(await page.evaluate(() => scrollY)).toBe(0);
      release();
      await expect(page).toHaveURL(url);
      await expect(old).toBeVisible();
      await expect(loading).toHaveCount(0);
      await page.unrouteAll({ behavior: "wait" });
    });
});

test("zamówienia: filtr, wyszukiwarka i brak wyników", async ({ page }) => {
  await page.goto("/panel/zamowienia");
  const search = page.getByPlaceholder("Numer albo produkt");
  await search.fill("SC-999");
  await search.press("Enter");
  await expect(page.getByRole("row").filter({ hasText: "SC-" })).toHaveCount(1);
  await search.fill("lodówka");
  await search.press("Enter");
  await expect(page.getByText("Nic nie pasuje do tego wyszukiwania.")).toBeVisible();
  await page.goto("/panel/zamowienia?status=anulowane");
  await expect(page.getByRole("row").filter({ hasText: "SC-" }).first()).toBeVisible();
  expect(await page.getByRole("combobox", { name: /Status zamówienia/ }).count()).toBe(0);
});

test("zmiany gościa widzi tylko on, a przycisk przywraca dane początkowe", async ({ page, browser }) => {
  await addToCart(page, "Ładowarka 20 W");
  await openCheckout(page);
  const number = await finishOrder(page);

  await page.goto("/panel/oferta");
  await page.getByRole("button", { name: /Edytuj ?: Ładowarka 20 W/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Cena w złotych").fill("77");
  await dialog.getByRole("button", { name: "Zapisz" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("row").filter({ hasText: "Ładowarka 20 W" })).toContainText("77 zł");

  await page.goto("/panel/zamowienia");
  await page.getByRole("combobox", { name: `Status zamówienia ${number}` }).click();
  await page.getByRole("option", { name: "W realizacji" }).click();
  await expect(page.getByRole("combobox", { name: `Status zamówienia ${number}` })).toContainText("W realizacji");
  await page.goto("/akcesoria");
  const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Ładowarka 20 W" }) });
  await expect(card).toContainText("77 zł");

  // Inna osoba na tym samym koncie.
  const other = await browser.newPage({ baseURL: baseURL() });
  await signIn(other, "admin");
  await other.goto("/panel/zamowienia");
  await expect(other.getByRole("row").filter({ hasText: "SC-1000" })).toBeVisible();
  await expect(orderRow(other, number)).toHaveCount(0);
  await other.goto("/panel/oferta");
  await expect(other.getByRole("row").filter({ hasText: "Ładowarka 20 W" })).toContainText("99 zł");
  await other.close();

  await page.goto("/panel/oferta");
  await page.getByRole("button", { name: "Przywróć dane początkowe" }).click();
  await expect(page.getByRole("row").filter({ hasText: "Ładowarka 20 W" })).toContainText("99 zł");
  await page.goto("/panel/zamowienia");
  await expect(page.getByRole("row").filter({ hasText: "SC-1000" })).toBeVisible();
  await expect(orderRow(page, number)).toHaveCount(0);
});

test("edycja oferty pyta przed odrzuceniem zmian", async ({ page }) => {
  await page.goto("/panel/oferta");
  const edit = page.getByRole("button", { name: /Edytuj ?: Ładowarka 20 W/ });
  const dialog = page.getByRole("dialog");
  const price = dialog.getByLabel("Cena w złotych");
  const question = page.getByRole("alertdialog", { name: "Odrzucić zmiany?" });
  await edit.click();
  await dialog.getByRole("button", { name: "Anuluj" }).click();
  await expect(dialog).toBeHidden();

  await edit.click();
  await price.fill("77");
  expect(await asksBeforeUnload(page)).toBe(true);
  await dialog.getByRole("button", { name: "Anuluj" }).click();
  await question.getByRole("button", { name: "Wróć do edycji" }).click();
  await expect(price).toHaveValue("77");
  await page.keyboard.press("Escape");
  await question.getByRole("button", { name: "Odrzuć zmiany" }).click();
  await expect(dialog).toBeHidden();
  expect(await asksBeforeUnload(page)).toBe(false);

  await edit.click();
  await expect(price).toHaveValue("99");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

for (const path of ["/panel", "/panel/zamowienia", "/panel/oferta", "/panel/wiadomosci", "/profil"])
  test(`${path} mieści się na wąskim telefonie i nie zgłasza błędów`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(errors).toEqual([]);
  });
