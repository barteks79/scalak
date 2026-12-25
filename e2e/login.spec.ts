import { expect } from "@playwright/test";
import { ready, signIn, test } from "./helpers.ts";

test("klient loguje się jednym kliknięciem i nie wejdzie do panelu", async ({ page }) => {
  await page.goto("/logowanie");
  await ready(page.getByLabel("Hasło"));
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page).toHaveURL("/profil");
  await expect(page.getByRole("heading", { name: "Jan Kowalski" })).toBeVisible();
  // Przykładowe zamówienia tego konta.
  await expect(page.getByRole("row").filter({ hasText: "SC-" })).toHaveCount(5);
  await page.goto("/panel");
  await expect(page).toHaveURL("/profil");
});

test("administrator trafia do panelu, a po wylogowaniu nie ma już dostępu", async ({ page }) => {
  await page.goto("/logowanie");
  await ready(page.getByLabel("Hasło"));
  await page.getByRole("radio", { name: /Administrator/ }).check();
  await expect(page.getByLabel("E-mail")).toHaveValue("admin@scalak.example");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page).toHaveURL("/panel");
  await expect(page.getByRole("heading", { name: "Wyniki" })).toBeVisible();
  await page.goto("/profil");
  await page.getByRole("button", { name: "Wyloguj się" }).click();
  await expect(page).toHaveURL("/logowanie");
  await page.goto("/panel");
  await expect(page).toHaveURL("/logowanie");
});

test("odesłany z panelu do logowania administrator wraca po zalogowaniu do panelu", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("contentinfo").getByRole("link", { name: "Panel admina" });
  await ready(link);
  await link.click();
  await expect(page).toHaveURL("/logowanie");
  await page.getByRole("radio", { name: /Administrator/ }).check();
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("heading", { name: "Wyniki" })).toBeVisible();
  await expect(page).toHaveURL("/panel");
});

test("złe hasło daje komunikat, a zbyt wiele prób blokadę", async ({ page }) => {
  await page.goto("/logowanie");
  await ready(page.getByLabel("Hasło"));
  await page.getByLabel("Hasło").fill("nie-to-haslo");
  const submit = page.getByRole("button", { name: "Zaloguj się" });
  await submit.click();
  await expect(page.getByText("Nieprawidłowy e-mail lub hasło.")).toBeVisible();
  await expect(async () => {
    await submit.click();
    await expect(page.getByText("Za dużo prób.")).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
});

test("nawigacja pokazuje logowanie albo profil", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Zaloguj się" })).toBeVisible();
  await signIn(page, "customer");
  await page.reload();
  await expect(header.getByRole("link", { name: "Profil" })).toBeVisible();
});

test("każde konto ma swój stały wzór kwadratów, który nie wchodzi pod formularz", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/logowanie");
  await ready(page.getByLabel("Hasło"));
  const canvas = page.locator("canvas");
  /** Skrót rysunku i to, czy coś jest narysowane na lewo od końca formularza. */
  const look = () =>
    canvas.evaluate((dots: HTMLCanvasElement) => {
      const scale = dots.width / dots.clientWidth;
      const end = document.querySelector("form")!.getBoundingClientRect().right - dots.getBoundingClientRect().left;
      const pixels = (width: number) => dots.getContext("2d")!.getImageData(0, 0, Math.max(1, Math.floor(width)), dots.height).data;
      return {
        hash: pixels(dots.width).reduce((sum, v) => (sum * 31 + v) % 1_000_000_007, 7),
        underForm: pixels((end - 6) * scale).some(Boolean),
      };
    });
  await expect.poll(async () => (await look()).hash).not.toBe((await page.evaluate(() => 7)));
  const customer = await look();
  await page.getByRole("radio", { name: /Administrator/ }).check();
  await expect.poll(async () => (await look()).hash).not.toBe(customer.hash);
  const admin = await look();
  await page.getByRole("radio", { name: /Klient/ }).check();
  await expect.poll(look).toEqual(customer);
  await page.getByRole("radio", { name: /Administrator/ }).check();
  await expect.poll(look).toEqual(admin);
  expect([customer.underForm, admin.underForm]).toEqual([false, false]);
});
