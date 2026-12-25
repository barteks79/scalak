// Tryb z zapisem do bazy (DATABASE_WRITES=true), taki jak lokalnie.
import { expect, type Page, type Request } from "@playwright/test";
import postgres from "postgres";
import { addToCart, baseURL, finishOrder, openCheckout, orderRow, ready, signIn, test } from "./helpers.ts";

/** Pole ze stanem produktu bez kolorów, w otwartym oknie edycji. */
async function stockOf(page: Page, product: string) {
  await page.goto("/panel/oferta");
  await page.getByRole("button", { name: new RegExp(`Edytuj ?: ${product}$`) }).click();
  return page.getByRole("dialog").getByLabel("Razem");
}

test("zamówienie zdejmuje sztuki ze stanu, a anulowanie je oddaje", async ({ page, browser }) => {
  const admin = await browser.newPage({ baseURL: baseURL() });
  await signIn(admin, "admin");
  await expect(await stockOf(admin, "AirPods 5")).toHaveValue("9");

  await signIn(page, "customer");
  await addToCart(page, "AirPods 5");
  await openCheckout(page);
  const number = await finishOrder(page);
  await expect(await stockOf(admin, "AirPods 5")).toHaveValue("8");

  await admin.goto("/panel/zamowienia");
  await expect(admin.getByText("Wersja pokazowa.")).toHaveCount(0);
  await admin.getByRole("combobox", { name: `Status zamówienia ${number}` }).click();
  await admin.getByRole("option", { name: "Anulowane" }).click();
  await admin.getByRole("alertdialog").getByRole("button", { name: /^Anuluj/ }).click();
  await expect(orderRow(admin, number)).toContainText("Anulowane");
  await expect(await stockOf(admin, "AirPods 5")).toHaveValue("9");
  await page.goto("/profil");
  await expect(orderRow(page, number)).toContainText("Anulowane");
});

test("gdy cena zmieni się w trakcie, klient widzi nową kwotę i musi ją potwierdzić", async ({ page, browser }) => {
  await signIn(page, "customer");
  await addToCart(page, "Ładowarka 70 W");
  const dialog = await openCheckout(page);
  await dialog.getByRole("button", { name: "Wstaw przykładowe" }).click();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByRole("radio", { name: /Odbiór w serwisie/ }).check();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByRole("radio", { name: /Przy odbiorze/ }).check();

  const admin = await browser.newPage({ baseURL: baseURL() });
  await signIn(admin, "admin");
  await stockOf(admin, "Ładowarka 70 W");
  await admin.getByRole("dialog").getByLabel("Cena w złotych").fill("259");
  await admin.getByRole("dialog").getByRole("button", { name: "Zapisz" }).click();
  await expect(admin.getByRole("dialog")).toBeHidden();

  await dialog.getByRole("button", { name: "Zamawiam za 239 zł" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible({ timeout: 15_000 });
  await dialog.getByRole("button", { name: "Zamawiam za 259 zł" }).click();
  await expect(dialog.getByText(/^SC-\d+$/)).toBeVisible({ timeout: 15_000 });
});

test("ostatnią sztukę kupi tylko jedna z dwóch osób", async ({ browser }) => {
  const admin = await browser.newPage({ baseURL: baseURL() });
  await signIn(admin, "admin");
  await (await stockOf(admin, "Ładowarka 35 W")).fill("1");
  await admin.getByRole("dialog").getByRole("button", { name: "Zapisz" }).click();
  await expect(admin.getByRole("dialog")).toBeHidden();

  const buyers = await Promise.all([1, 2].map(() => browser.newPage({ baseURL: baseURL() })));
  const results = await Promise.all(
    buyers.map(async (page) => {
      await signIn(page, "customer");
      await addToCart(page, "Ładowarka 35 W");
      const dialog = await openCheckout(page);
      await dialog.getByRole("button", { name: "Wstaw przykładowe" }).click();
      await dialog.getByRole("button", { name: "Dalej" }).click();
      await dialog.getByRole("radio", { name: /Odbiór w serwisie/ }).check();
      await dialog.getByRole("button", { name: "Dalej" }).click();
      await dialog.getByRole("radio", { name: /Przy odbiorze/ }).check();
      return dialog;
    }),
  );
  await Promise.all(results.map((dialog) => dialog.getByRole("button", { name: /^Zamawiam za/ }).click()));
  await Promise.all(
    results.map((dialog) => expect(dialog.getByText(/^SC-\d+$/).or(dialog.getByRole("alert"))).toBeVisible({ timeout: 15_000 })),
  );
  const bought = await Promise.all(results.map((dialog) => dialog.getByText(/^SC-\d+$/).count()));
  expect(bought.sort()).toEqual([0, 1]);
  await expect(await stockOf(admin, "Ładowarka 35 W")).toHaveValue("0");
});

test("wiadomość z formularza trafia do bazy i widzi ją administrator w innej przeglądarce", async ({ page, browser }) => {
  await page.goto("/#kontakt");
  const form = page.locator("#kontakt");
  const send = form.getByRole("button", { name: "Wyślij wiadomość" });
  await ready(send);
  await form.getByLabel("Imię").fill("Anna");
  await form.getByLabel("Nazwisko").fill("Nowak");
  await form.getByLabel("E-mail").fill("anna@poczta.example");
  await form.getByLabel("Wiadomość").fill("Czy naprawiacie iPady?");
  await send.click();
  await expect(form.getByRole("heading", { name: "Dziękujemy za wiadomość" })).toBeVisible();

  const admin = await browser.newPage({ baseURL: baseURL() });
  await signIn(admin, "admin");
  await admin.goto("/panel/wiadomosci");
  await expect(admin.getByRole("listitem").filter({ hasText: "Czy naprawiacie iPady?" })).toContainText("Anna N.");
  await expect(admin.getByText("anna@poczta.example")).toHaveCount(0);
});

test("odwiedzone strony panelu po zmianie statusu i nowej wiadomości pokazują aktualne dane", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/panel/wiadomosci");
  const nav = page.getByRole("navigation", { name: "Panel" });
  await nav.getByRole("link", { name: "Przegląd" }).click();
  const waiting = page.getByRole("link", { name: /^\d+\s*now/ });
  const before = parseInt(await waiting.innerText());
  await nav.getByRole("link", { name: "Zamówienia" }).click();
  const status = page.getByRole("combobox", { name: /Status zamówienia/ }).filter({ hasText: "Nowe" }).first();
  const name = (await status.getAttribute("aria-label"))!;
  await status.click();
  await page.getByRole("option", { name: "W realizacji" }).click();
  await expect(page.getByRole("combobox", { name })).toBeEnabled();
  await expect(page.getByRole("combobox", { name })).toContainText("W realizacji");
  await nav.getByRole("link", { name: "Przegląd" }).click();
  await expect(waiting).toHaveText(new RegExp(`^${before - 1}\\D`));

  await nav.getByRole("link", { name: "Wiadomości" }).click();
  await expect(page.getByRole("heading", { name: "Panel admina" })).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Kontakt" }).click();
  const form = page.locator("#kontakt");
  const send = form.getByRole("button", { name: "Wyślij wiadomość" });
  await ready(send);
  await form.getByLabel("Imię").fill("Ewa");
  await form.getByLabel("Nazwisko").fill("Lis");
  await form.getByLabel("E-mail").fill("ewa@poczta.example");
  await form.getByLabel("Wiadomość").fill("Czy macie szybkę do iPhone'a 13?");
  await send.click();
  await form.getByRole("link", { name: /panel/i }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Czy macie szybkę" })).toBeVisible();
});

/** Zapytanie, którym strona wywołała akcję serwera. */
const nextAction = (page: Page) => page.waitForRequest((request) => !!request.headers()["next-action"]);
/** Wysyła to samo zapytanie jako ktoś inny albo ze zmienioną treścią. */
const replay = (page: Page, request: Request, { body = request.postData() ?? "", origin = baseURL() } = {}) =>
  page.request.post(request.url(), {
    data: body,
    headers: { "next-action": request.headers()["next-action"], "content-type": request.headers()["content-type"], accept: "text/x-component", origin },
    maxRedirects: 0,
  });

test("akcji panelu nie wykona gość, klient ani obca strona", async ({ page, browser }) => {
  const admin = await browser.newPage({ baseURL: baseURL() });
  await signIn(admin, "admin");
  await stockOf(admin, "Ładowarka 20 W");
  const price = admin.getByRole("dialog").getByLabel("Cena w złotych");
  await price.fill("88");
  const [save] = await Promise.all([nextAction(admin), admin.getByRole("dialog").getByRole("button", { name: "Zapisz" }).click()]);
  await expect(admin.getByRole("dialog")).toBeHidden();
  const cheap = save.postData()!.replace("88", "1");

  const guest = await browser.newPage({ baseURL: baseURL() });
  await signIn(page, "customer");
  await replay(guest, save, { body: cheap });
  await replay(page, save, { body: cheap });
  expect((await replay(admin, save, { body: cheap, origin: "https://obca-strona.example" })).ok()).toBe(false);
  await stockOf(admin, "Ładowarka 20 W");
  await expect(price).toHaveValue("88");

  // Zapytanie jest poprawne: administrator może je powtórzyć, a zła cena i tak nie przejdzie.
  await replay(admin, save, { body: save.postData()!.replace("88", "-1") });
  await stockOf(admin, "Ładowarka 20 W");
  await expect(price).toHaveValue("88");
  await replay(admin, save, { body: save.postData()!.replace("88", "99") });
  await stockOf(admin, "Ładowarka 20 W");
  await expect(price).toHaveValue("99");
});

test("serwer nie przyjmuje zamówienia ze zmienioną kwotą, ilością ani bez logowania", async ({ page, browser }) => {
  await signIn(page, "customer");
  await addToCart(page, "Przewód USB-C do Lightning");
  await openCheckout(page);
  const [[order]] = await Promise.all([Promise.all([nextAction(page)]), finishOrder(page)]);
  const body = order.postData()!;
  expect(body).toContain('"total":49');
  const admin = await browser.newPage({ baseURL: baseURL() });
  await signIn(admin, "admin");
  await expect(await stockOf(admin, "Przewód USB-C do Lightning")).toHaveValue("26");

  const guest = await browser.newPage({ baseURL: baseURL() });
  await replay(guest, order);
  await replay(page, order, { body: body.replace('"total":49', '"total":1') });
  await replay(page, order, { body: body.replace('"kabel-lightning":1', '"kabel-lightning":-1') });
  await replay(page, order, { body: body.replace('"kabel-lightning":1', '"kabel-lightning":0.5') });
  await expect(await stockOf(admin, "Przewód USB-C do Lightning")).toHaveValue("26");
  // Niezmienione zapytanie przechodzi, więc powyższe odmowy nie biorą się z błędu w teście.
  await replay(page, order);
  await expect(await stockOf(admin, "Przewód USB-C do Lightning")).toHaveValue("25");
});

test("logowaniem nie da się zapchać bazy: sesji jest najwyżej 10 000, bez adresu IP i nazwy przeglądarki", async ({ browser }) => {
  const sql = postgres("postgresql://postgres:postgres@127.0.0.1:54322/scalak_e2e_database", { max: 1 });
  const add = (prefix: string, count: number, expires: string) => sql`
    insert into session (id, token, user_id, created_at, updated_at, expires_at)
    select ${prefix} || n, ${prefix} || n, (select id from "user" limit 1), '2000-01-01', now(), now() + ${expires}::interval
    from generate_series(1, ${count}::int) as n`;
  await add("stara-", 10_000, "1 day");
  await add("wygasla-", 5, "-1 day");
  const page = await browser.newPage({ baseURL: baseURL(), userAgent: "x".repeat(12_000) });
  await signIn(page, "customer");
  const [{ all, expired, traces }] = await sql`
    select count(*)::int as all, (count(*) filter (where id like 'wygasla-%'))::int as expired,
           (count(*) filter (where ip_address <> '' or user_agent <> ''))::int as traces
    from session`;
  expect({ all, expired, traces }).toEqual({ all: 10_000, expired: 0, traces: 0 });
  await page.goto("/profil");
  await expect(page.getByRole("heading", { name: "Jan Kowalski" })).toBeVisible();
  await sql`delete from session where id like 'stara-%'`;
  await sql.end();
});
