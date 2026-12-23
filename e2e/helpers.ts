import { expect, test, type Page } from "@playwright/test";
import { demoAccounts, type Role } from "../src/lib/accounts.ts";

/** Better Auth liczy próby logowania według adresu IP, więc każde logowanie w testach ma inny. */
export const randomIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join(".")}`;

export const baseURL = () => test.info().project.use.baseURL!;

/** Loguje bez klikania. Sam formularz sprawdza login.spec.ts. */
export async function signIn(page: Page, role: Role) {
  const { email, password } = demoAccounts[role];
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: { email, password },
    headers: { origin: baseURL(), "x-forwarded-for": randomIp() },
  });
  expect(response.ok()).toBe(true);
}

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
