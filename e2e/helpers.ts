import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { demoAccounts, type Role } from "../src/lib/accounts.ts";

const randomIp = () => ({ "x-forwarded-for": `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join(".")}` });

/** Better Auth ogranicza liczbę zapytań z jednego adresu IP, więc każdy test udaje inną osobę. */
export const test = base.extend({ extraHTTPHeaders: ({}, provide) => provide(randomIp()) });

export const baseURL = () => test.info().project.use.baseURL!;

/** Loguje bez klikania. Sam formularz sprawdza login.spec.ts. */
export async function signIn(page: Page, role: Role) {
  const { email, password } = demoAccounts[role];
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: { email, password },
    headers: { origin: baseURL(), ...randomIp() },
  });
  expect(response.ok()).toBe(true);
}

/** Czeka, aż React przejmie stronę. Tekst wpisany wcześniej przepada, a test bywa szybszy od człowieka. */
export const ready = (control: Locator) =>
  expect.poll(() => control.evaluate((element) => Object.keys(element).some((key) => key.startsWith("__react")))).toBe(true);

export async function addToCart(page: Page, product: string) {
  await page.goto("/akcesoria");
  await page.getByRole("button", { name: `Do koszyka: ${product}` }).click();
  await expect(page.getByRole("button", { name: /^Koszyk/ })).toContainText("1 produkt w koszyku");
}

export async function openCheckout(page: Page) {
  await page.getByRole("button", { name: /^Koszyk/ }).click();
  await page.getByRole("button", { name: "Zamawiam" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("list", { name: "Etapy zamówienia" })).toBeVisible();
  return dialog;
}

/** Od etapu danych do potwierdzenia, z odbiorem w serwisie i płatnością na miejscu. Zwraca numer zamówienia. */
export async function finishOrder(page: Page) {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Wstaw przykładowe" }).click();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByRole("radio", { name: /Odbiór w serwisie/ }).check();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByRole("radio", { name: /Przy odbiorze/ }).check();
  await dialog.getByRole("button", { name: /^Zamawiam za/ }).click();
  const number = dialog.getByText(/^SC-\d+$/);
  await expect(number).toBeVisible({ timeout: 15_000 });
  return number.innerText();
}

/** Wiersz tabeli zamówień z tym numerem. */
export const orderRow = (page: Page, number: string) => page.getByRole("row").filter({ hasText: number });

/** Czy przeglądarka zapytałaby teraz przed odświeżeniem albo zamknięciem karty. */
export const asksBeforeUnload = (page: Page) =>
  page.evaluate(() => !dispatchEvent(new Event("beforeunload", { cancelable: true })));

/** Wstrzymuje dane z serwera do wywołania zwróconej funkcji, jak przy bardzo wolnym łączu. */
export async function holdData(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*_rsc=*", async (route) => {
    await released;
    await route.continue();
  });
  return release;
}
