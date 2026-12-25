// Publiczna strona trzyma zmiany gościa w ciasteczkach, a te mają limit. Tu zaczynamy od pełnych.
import { expect, type Page } from "@playwright/test";
import { catalogue, variantsOf } from "../src/lib/products.ts";
import { fitMessages, fitOrders, MESSAGES_COOKIE, ORDERS_COOKIE, packMessages, packOrders, type VisitorMessage, type VisitorOrder } from "../src/lib/visitor.ts";
import { addToCart, baseURL, openCheckout, orderRow, ready, signIn, test } from "./helpers.ts";

const [charger] = variantsOf(catalogue.find((p) => p.name === "Ładowarka 20 W")!);
const createdAt = Math.floor(Date.now() / 1000) - 3600;

/** Panel dzieli zamówienia na strony, więc szukamy po numerze. */
async function expectOrder(page: Page, id: number, exists: boolean) {
  await page.goto(`/panel/zamowienia?szukaj=SC-${id}`);
  if (exists) await expect(orderRow(page, `SC-${id}`)).toBeVisible();
  else await expect(page.locator("#tresc").getByText("Nic nie pasuje do tego wyszukiwania.")).toBeVisible();
}

/** Dodaje wpisy, aż kolejny taki sam się nie zmieści. */
function fill<T>(make: (i: number) => T, fits: (list: T[]) => boolean) {
  const list: T[] = [];
  while (fits([...list, make(list.length)])) list.push(make(list.length));
  return list;
}
const setCookie = (page: Page, name: string, value: string) => page.context().addCookies([{ name, value, url: baseURL() }]);

async function fillOrders(page: Page) {
  const orders = fill<VisitorOrder>(
    (i) => ({
      id: 1001 + i,
      userId: "gosc",
      createdAt: createdAt + i,
      name: "Jan K.",
      delivery: "odbior",
      payment: "pobranie",
      status: "nowe",
      items: [{ id: charger.id, name: charger.name, quantity: 1, price: 99 }],
    }),
    (list) => fitOrders({ orders: list, statuses: {} }, 0).removed === 0,
  );
  await setCookie(page, ORDERS_COOKIE, packOrders({ orders, statuses: {} }));
  return orders.length;
}

test("pełny limit: zamówienie czeka na zgodę na usunięcie 5 najstarszych zmian", async ({ page }) => {
  await signIn(page, "admin");
  const count = await fillOrders(page);
  await addToCart(page, "Ładowarka 20 W");
  const dialog = await openCheckout(page);
  await dialog.getByRole("button", { name: "Wstaw przykładowe" }).click();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByRole("radio", { name: /Odbiór w serwisie/ }).check();
  await dialog.getByRole("button", { name: "Dalej" }).click();
  await dialog.getByLabel("Kod BLIK").fill("123456");
  await dialog.getByRole("button", { name: /^Zamawiam i płacę/ }).click();

  const question = page.getByRole("alertdialog", { name: "Skończyło się miejsce na zmiany" });
  await expect(question).toContainText("5 najstarszych zmian", { timeout: 15_000 });
  await expect(question.getByRole("button", { name: "Zostaw" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(question).toBeHidden();
  await expect(dialog.getByRole("heading", { name: "Płatność" })).toBeFocused();
  // Bez zgody nic nie znika i nic się nie zapisuje, więc następna próba kończy się tym samym pytaniem.
  await dialog.getByRole("radio", { name: /Przy odbiorze/ }).check();
  await dialog.getByRole("button", { name: /^Zamawiam za/ }).click();
  await question.getByRole("button", { name: "Usuń i zamów" }).click();
  const number = dialog.getByText(/^SC-\d+$/);
  await expect(number).toHaveText(`SC-${1001 + count}`, { timeout: 15_000 });

  await expectOrder(page, 1001 + count, true);
  await expectOrder(page, 1006, true);
  await expectOrder(page, 1005, false);
  // Usunięte zamówienia oddały 5 sztuk, a nowe zabrało jedną.
  await page.goto("/panel/oferta");
  await page.getByRole("button", { name: /Edytuj ?: Ładowarka 20 W/ }).click();
  await expect(page.getByRole("dialog").getByLabel("Razem")).toHaveValue(String(charger.stock + 5 - 1));
});

test("pełny limit: zmiana statusu zostawia zamówienie, którego dotyczy", async ({ page }) => {
  await signIn(page, "admin");
  await fillOrders(page);
  await page.goto("/panel/zamowienia?szukaj=SC-1000");
  const status = page.getByRole("combobox", { name: "Status zamówienia SC-1000" });
  const question = page.getByRole("alertdialog", { name: "Skończyło się miejsce na zmiany" });
  const before = await status.innerText();
  await status.click();
  const option = page.getByRole("option").filter({ hasNotText: before }).filter({ hasNotText: "Anulowane" }).first();
  const wanted = await option.innerText();
  await option.click();
  await expect(question.getByRole("button", { name: "Zostaw" })).toBeFocused();
  await question.getByRole("button", { name: "Zostaw" }).click();
  await expect(status).toContainText(before);
  await expect(status).toBeEnabled();

  await status.click();
  await page.getByRole("option", { name: wanted }).click();
  await question.getByRole("button", { name: "Usuń i zapisz" }).click();
  // Nowy status widać od razu, a pole odblokowuje się dopiero po zapisie.
  await expect(status).toContainText(wanted);
  await expect(status).toBeEnabled();
  await expectOrder(page, 1001, false);
  await expectOrder(page, 1005, false);
  await expectOrder(page, 1006, true);
});

test("pełny limit: wiadomość czeka w formularzu na zgodę na usunięcie najstarszych", async ({ page }) => {
  const messages = fill<VisitorMessage>(
    (i) => ({ createdAt: createdAt + i, name: "Jan K.", body: `Wiadomość numer ${i + 1}.` }),
    (list) => fitMessages(list).removed === 0,
  );
  await setCookie(page, MESSAGES_COOKIE, packMessages(messages));
  await page.goto("/#kontakt");
  const form = page.locator("#kontakt");
  const send = form.getByRole("button", { name: "Wyślij wiadomość" });
  await ready(send);
  await form.getByLabel("Imię").fill("Anna");
  await form.getByLabel("Nazwisko").fill("Nowak");
  await form.getByLabel("E-mail").fill("anna@poczta.example");
  await form.getByLabel("Wiadomość").fill("Najnowsza wiadomość.");
  await send.click();
  const question = page.getByRole("alertdialog", { name: "Skończyło się miejsce na wiadomości" });
  await expect(question).toContainText("5 najstarszych wiadomości");
  await expect(question.getByRole("button", { name: "Zostaw" })).toBeFocused();
  await question.getByRole("button", { name: "Zostaw" }).click();
  await expect(form.getByLabel("Wiadomość")).toHaveValue("Najnowsza wiadomość.");
  await send.click();
  await question.getByRole("button", { name: "Usuń i wyślij" }).click();
  await expect(form.getByRole("heading", { name: "Dziękujemy za wiadomość" })).toBeVisible();

  await signIn(page, "admin");
  await page.goto("/panel/wiadomosci");
  const list = page.getByRole("list", { name: "Lista wiadomości" });
  await expect(list.getByText("Najnowsza wiadomość.")).toBeVisible();
  await expect(list.getByText("Wiadomość numer 6.", { exact: true })).toBeVisible();
  await expect(list.getByText("Wiadomość numer 5.", { exact: true })).toHaveCount(0);
});
