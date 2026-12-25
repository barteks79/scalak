import { expect } from "@playwright/test";
import { addToCart, asksBeforeUnload, finishOrder, openCheckout, orderRow, ready, signIn, test } from "./helpers.ts";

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

test("gość odesłany z panelu do logowania wejdzie do niego po zalogowaniu w oknie zamówienia", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("contentinfo").getByRole("link", { name: "Panel admina" });
  await ready(panel);
  await panel.click();
  await expect(page).toHaveURL("/logowanie");
  await page.getByRole("banner").getByRole("link", { name: "Akcesoria", exact: true }).click();
  await page.getByRole("button", { name: "Do koszyka: Ładowarka 20 W" }).click();
  const dialog = await openCheckout(page);
  await dialog.getByRole("radio", { name: /Administrator/ }).check();
  await dialog.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(dialog.getByRole("button", { name: "Wstaw przykładowe" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await panel.click();
  await expect(page.getByRole("heading", { name: "Wyniki" })).toBeVisible();
  await expect(page).toHaveURL("/panel");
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

test("niewysłane zamówienie pyta przed zamknięciem okna, a wpisane dane czekają", async ({ page }) => {
  await signIn(page, "customer");
  await addToCart(page, "Ładowarka 20 W");
  const dialog = await openCheckout(page);
  const phone = dialog.getByLabel("Telefon");
  const question = page.getByRole("alertdialog", { name: "Przerwać zamówienie?" });
  await expect(phone).toBeVisible();
  expect(await asksBeforeUnload(page)).toBe(false);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await openCheckout(page);
  await phone.fill("600 700 800");
  expect(await asksBeforeUnload(page)).toBe(true);
  for (const close of [
    () => page.keyboard.press("Escape"),
    () => dialog.getByRole("button", { name: "Zamknij" }).click(),
    () => page.mouse.click(5, 5),
  ]) {
    await close();
    await expect(question.getByRole("button", { name: "Wróć do zamówienia" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(question).toBeHidden();
    await expect(phone).toHaveValue("600 700 800");
  }

  // Escape w pytaniu zamyka tylko pytanie.
  await page.keyboard.press("Escape");
  await expect(question).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await question.getByRole("button", { name: "Przerwij" }).click();
  await expect(question).toBeHidden();
  await expect(dialog).toBeHidden();
  expect(await asksBeforeUnload(page)).toBe(false);
  await openCheckout(page);
  await expect(phone).toHaveValue("600 700 800");

  await finishOrder(page);
  expect(await asksBeforeUnload(page)).toBe(false);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(question).toBeHidden();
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
