import { expect } from "@playwright/test";
import { asksBeforeUnload, baseURL, ready, signIn, test } from "./helpers.ts";

const text = "Zalałem MacBooka herbatą.\n<b>Nie włącza się</b> od wczoraj.";

test("wiadomość z formularza widać w panelu, ale tylko u osoby, która ją wysłała", async ({ page, browser }) => {
  await page.goto("/akcesoria");
  await page.getByRole("banner").getByRole("link", { name: "Kontakt" }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/#kontakt");
  const form = page.locator("#kontakt");
  const send = form.getByRole("button", { name: "Wyślij wiadomość" });
  await ready(send);

  await send.click();
  await expect(form.getByText("Wpisz imię.")).toBeVisible();
  await expect(form.getByText("Napisz, w czym możemy pomóc.")).toBeVisible();

  await form.getByLabel("Imię").fill("Anna");
  await form.getByLabel("Nazwisko").fill("Nowak");
  await form.getByLabel("E-mail").fill("anna@poczta");
  await form.getByLabel("Wiadomość").fill(text);
  await send.click();
  await expect(form.getByText("Wpisz pełny adres")).toBeVisible();
  await form.getByLabel("E-mail").fill("anna@poczta.example");
  await send.click();
  await expect(form.getByRole("heading", { name: "Dziękujemy za wiadomość" })).toBeFocused();

  await signIn(page, "admin");
  await form.getByRole("link", { name: "Zobacz w panelu" }).click();
  await expect(page).toHaveURL("/panel/wiadomosci");
  // Płynne przewijanie potrafiło zatrzymać nową stronę w połowie.
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  const messages = page.getByRole("list", { name: "Lista wiadomości" }).getByRole("listitem");
  await expect(messages).toHaveCount(1);
  await expect(messages).toContainText("Anna N.");
  await expect(messages).toContainText("<b>Nie włącza się</b> od wczoraj.");
  await expect(page.getByText("anna@poczta.example")).toHaveCount(0);

  const other = await browser.newPage({ baseURL: baseURL() });
  await signIn(other, "admin");
  await other.goto("/panel/wiadomosci");
  await expect(other.getByText("Nie ma jeszcze żadnych wiadomości.")).toBeVisible();
  await other.close();

  await page.getByRole("button", { name: "Przywróć dane początkowe" }).click();
  await expect(page.getByText("Nie ma jeszcze żadnych wiadomości.")).toBeVisible();
});

test("gdy wysyłanie się nie uda, tekst zostaje w formularzu", async ({ page }) => {
  await page.goto("/#kontakt");
  const form = page.locator("#kontakt");
  const send = form.getByRole("button", { name: "Wyślij wiadomość" });
  await ready(send);
  await form.getByLabel("Imię").fill("Anna");
  await form.getByLabel("Nazwisko").fill("Nowak");
  await form.getByLabel("E-mail").fill("anna@poczta.example");
  await form.getByLabel("Wiadomość").fill(text);
  await page.route("/", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await send.click();
  await expect(form.getByRole("alert")).toContainText("Nie udało się wysłać wiadomości.");
  await expect(form.getByLabel("Wiadomość")).toHaveValue(text);
});

test("niewysłana wiadomość przetrwa przejście na inną stronę, a przed odświeżeniem przeglądarka pyta", async ({ page }) => {
  await page.goto("/#kontakt");
  const form = page.locator("#kontakt");
  const send = form.getByRole("button", { name: "Wyślij wiadomość" });
  await ready(send);
  expect(await asksBeforeUnload(page)).toBe(false);
  await form.getByLabel("Wiadomość").fill(text);
  expect(await asksBeforeUnload(page)).toBe(true);
  // Klik w telefon nie opuszcza strony, więc nie ma o co pytać.
  const asked = page.waitForEvent("dialog", { timeout: 1000 }).then(() => true, () => false);
  await page.getByRole("banner").locator('a[href^="tel:"]').click();
  expect(await asked).toBe(false);

  await page.getByRole("contentinfo").getByRole("link", { name: "Promocje" }).click();
  await expect(page).toHaveURL(/\/akcesoria/);
  expect(await asksBeforeUnload(page)).toBe(false);
  await page.getByRole("banner").getByRole("link", { name: "Scalak, strona główna" }).click();
  await expect(page).toHaveURL("/");
  await expect(form.getByLabel("Wiadomość")).toHaveValue(text);
  expect(await asksBeforeUnload(page)).toBe(true);
});

for (const reducedMotion of ["no-preference", "reduce"] as const)
  test(`podziękowanie zastępuje całą lewą stronę i da się napisać kolejną wiadomość (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 320, height: 600 });
    await page.goto("/#kontakt");
    const form = page.locator("#kontakt");
    const send = form.getByRole("button", { name: "Wyślij wiadomość" });
    await ready(send);
    await form.getByLabel("Imię").fill("Anna");
    await form.getByLabel("Nazwisko").fill("Nowak");
    await form.getByLabel("E-mail").fill("anna@poczta.example");
    await form.getByLabel("Wiadomość").fill(text);
    await send.click();

    const thanks = form.getByRole("heading", { name: "Dziękujemy za wiadomość" });
    await expect(thanks).toBeInViewport({ ratio: 1 });
    expect(await asksBeforeUnload(page)).toBe(false);
    // Tytuł ma stać pod przyklejonym nagłówkiem strony, a nie za nim.
    const header = await page.getByRole("banner").boundingBox();
    await expect.poll(async () => (await thanks.boundingBox())!.y).toBeGreaterThanOrEqual(header!.height);
    await expect(form.getByRole("heading", { name: "Napisz do nas" })).toHaveCount(0);
    // Maska, która wymazuje formularz, nie może przejść na podziękowanie.
    expect(await thanks.evaluate((title) => getComputedStyle(title.parentElement!).maskImage)).toBe("none");
    // Po fali nie zostaje żaden kwadrat.
    const left = await form.locator("canvas").evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value > 0),
    );
    expect(left).toBe(false);

    await form.getByRole("button", { name: "Napisz kolejną" }).click();
    await expect(form.getByRole("heading", { name: "Napisz do nas" })).toBeVisible();
    await expect(form.getByLabel("Wiadomość")).toHaveValue("");
  });
