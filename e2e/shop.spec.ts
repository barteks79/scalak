import { expect } from "@playwright/test";
import { addToCart, ready, test } from "./helpers.ts";

test("filtry zapisują się w adresie i działają po odświeżeniu", async ({ page }) => {
  await page.goto("/akcesoria");
  await page.getByRole("tab", { name: "Słuchawki" }).click();
  await expect(page).toHaveURL(/typ=sluchawki/);
  await expect(page.getByRole("heading", { name: "AirPods Max" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ładowarka 20 W" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("tab", { name: "Słuchawki" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Ładowarka 20 W" })).toHaveCount(0);
});

test("zdjęcia wszystkich kolorów są wczytane przed wyborem koloru", async ({ page }) => {
  await page.goto("/akcesoria");
  const colors = page.getByRole("group", { name: "Kolor: Etui silikonowe" });
  const photos = page.getByRole("listitem").filter({ has: colors }).locator("img");
  await colors.scrollIntoViewIfNeeded();
  await ready(colors.getByRole("radio").first());
  await expect(photos).toHaveCount(await colors.getByRole("radio").count());
  await expect
    .poll(() => photos.evaluateAll((all) => all.every((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0)))
    .toBe(true);
  for (const [i, color] of (await colors.getByRole("radio").all()).entries()) {
    await color.check({ force: true });
    await expect(photos.filter({ visible: true })).toHaveCount(1);
    await expect(photos.nth(i)).toBeVisible();
  }
});

test("wyszukiwarka znajduje bez polskich znaków i mówi, gdy nic nie pasuje", async ({ page }) => {
  await page.goto("/akcesoria");
  const search = page.getByRole("searchbox", { name: "Szukaj akcesoriów" });
  await ready(search);
  await search.fill("ladowarka 20");
  await expect(page.getByRole("heading", { name: "Ładowarka 20 W" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "AirPods Max" })).toHaveCount(0);
  await search.fill("lodówka");
  await expect(page.getByText("Nic nie pasuje do tych filtrów.")).toBeVisible();
  await page.getByRole("button", { name: "Pokaż inne akcesoria" }).click();
  await expect(page.getByRole("heading", { name: "AirPods Max" })).toBeVisible();
});

test("koszyk liczy sumę, pamięta produkty i daje się opróżnić", async ({ page }) => {
  await addToCart(page, "Ładowarka 20 W");
  await page.getByRole("button", { name: /^Koszyk/ }).click();
  const cart = page.getByRole("dialog", { name: "Koszyk" });
  await cart.getByRole("button", { name: "Dodaj sztukę: Ładowarka 20 W" }).click();
  await expect(cart.getByText("198 zł").first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: /^Koszyk/ })).toContainText("2 produkty w koszyku");
  await page.getByRole("button", { name: /^Koszyk/ }).click();
  await cart.getByRole("button", { name: "Usuń sztukę: Ładowarka 20 W" }).click();
  await cart.getByRole("button", { name: "Usuń sztukę: Ładowarka 20 W" }).click();
  await expect(cart.getByText("Nic tu jeszcze nie ma.")).toBeVisible();
});

test("produktu bez sztuk w magazynie nie da się dodać", async ({ page }) => {
  await page.goto("/akcesoria");
  await expect(page.getByRole("heading", { name: "Ładowarka MagSafe" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Do koszyka: Ładowarka MagSafe" })).toHaveCount(0);
});

test("uszkodzony koszyk w pamięci przeglądarki nie psuje strony", async ({ page }) => {
  await addToCart(page, "Ładowarka 20 W");
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) localStorage.setItem(key, '{"ladowarka-20w":-5,"nieznany":3,"kabel-usbc-1m":"x"');
  });
  await page.reload();
  await expect(page.getByRole("button", { name: /^Koszyk/ })).toContainText("0 produktów w koszyku");
});

for (const path of ["/", "/akcesoria", "/logowanie"])
  test(`${path} mieści się na wąskim telefonie i nie zgłasza błędów`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(errors).toEqual([]);
  });
