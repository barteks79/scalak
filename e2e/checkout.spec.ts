import { expect } from "@playwright/test";
import { addToCart, finishOrder, openCheckout, orderRow, signIn, test } from "./helpers.ts";

test("gość loguje się w trakcie zamawiania, a zamówienie trafia do jego profilu", async ({ page }) => {
  await addToCart(page, "Ładowarka 20 W");
  const dialog = await openCheckout(page);
  await dialog.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(dialog.getByLabel("Imię i nazwisko")).toHaveValue("Jan Kowalski");
  const number = await finishOrder(page);
  await dialog.getByRole("link", { name: "Zobacz w profilu" }).click();
  await expect(page).toHaveURL("/profil");
  await expect(orderRow(page, number)).toContainText("Ładowarka 20 W");
  await expect(orderRow(page, number)).toContainText("99 zł");
  await expect(page.getByRole("button", { name: /^Koszyk/ })).toContainText("0 produktów w koszyku");
});

test("kurier i BLIK: błędne pola zatrzymują zamówienie, a suma obejmuje dostawę", async ({ page }) => {
  await signIn(page, "customer");
  await addToCart(page, "Ładowarka 20 W");
  const dialog = await openCheckout(page);
  await dialog.getByLabel("Telefon").fill("12");
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await expect(dialog.getByText("Wpisz 9 cyfr numeru telefonu.")).toBeVisible();
  await dialog.getByLabel("Telefon").fill("600 700 800");
  await dialog.getByRole("button", { name: "Dalej" }).click();

  await dialog.getByLabel("Ulica i numer").fill("Długa 5");
  await dialog.getByLabel("Kod", { exact: true }).fill("00950");
  await dialog.getByLabel("Miejscowość").fill("Warszawa");
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await expect(dialog.getByText("Wpisz kod w postaci 00-000.")).toBeVisible();
  await dialog.getByLabel("Kod", { exact: true }).fill("00-950");
  await dialog.getByRole("button", { name: "Dalej" }).click();

  const pay = dialog.getByRole("button", { name: "Zamawiam i płacę 114 zł" });
  await pay.click();
  await expect(dialog.getByText("Wpisz 6 cyfr.")).toBeVisible();
  // Kod BLIK ma zostać w przeglądarce.
  const sent: string[] = [];
  page.on("request", (request) => request.method() === "POST" && sent.push(request.postData() ?? ""));
  await dialog.getByLabel("Kod BLIK").fill("918273");
  await pay.click();
  await expect(dialog.getByText(/^SC-\d+$/)).toBeVisible({ timeout: 15_000 });
  await expect(dialog.getByText("Długa 5, 00-950 Warszawa")).toBeVisible();
  expect(sent.length).toBeGreaterThan(0);
  expect(sent.join()).not.toContain("918273");
});

test("sesja, która wygasła przed płatnością, prosi o logowanie i zachowuje dane", async ({ page, context }) => {
  await signIn(page, "customer");
  await addToCart(page, "Ładowarka 20 W");
  const dialog = await openCheckout(page);
  await dialog.getByRole("button", { name: "Wstaw przykładowe" }).click();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByRole("radio", { name: /Odbiór w serwisie/ }).check();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByRole("radio", { name: /Karta płatnicza/ }).check();
  await context.clearCookies({ name: /session/ });
  await dialog.getByRole("button", { name: /^Zamawiam i płacę/ }).click();
  await dialog.getByRole("button", { name: "Zaloguj się" }).click({ timeout: 15_000 });
  await dialog.getByRole("button", { name: /^Zamawiam i płacę/ }).click();
  await expect(dialog.getByText(/^SC-\d+$/)).toBeVisible({ timeout: 15_000 });
});

test("żaden etap zamówienia nie przewija się w bok na wąskim telefonie", async ({ page }) => {
  await addToCart(page, "Ładowarka 20 W");
  const dialog = await openCheckout(page);
  const fits = async (title: string) => {
    await expect(dialog.getByRole("heading", { name: title, exact: true })).toBeVisible({ timeout: 15_000 });
    for (const width of [320, 360, 384, 390]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth), `${title}, ${width} px`).toBe(0);
      // Strona pod oknem: fala przy koszyku potrafiła wystawać poza ekran.
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `strona, ${width} px`).toBeLessThanOrEqual(width);
    }
  };
  await fits("Zaloguj się, żeby zamówić");
  await dialog.getByRole("button", { name: "Zaloguj się" }).click();
  await fits("Twoje dane");
  await dialog.getByRole("button", { name: "Wstaw przykładowe" }).click();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await fits("Dostawa");
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await fits("Płatność");
  await dialog.getByLabel("Kod BLIK").fill("123456");
  await dialog.getByRole("button", { name: /^Zamawiam i płacę/ }).click();
  await fits("Dziękujemy za zamówienie");
});
