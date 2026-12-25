import { expect, type Page } from "@playwright/test";
import { ready, test } from "./helpers.ts";

test("przewijanie naprawia telefon i wczytuje wszystkie klatki", async ({ page }) => {
  const frames = new Set<string>();
  page.on("response", (response) => response.url().includes("/naprawa/") && response.ok() && frames.add(new URL(response.url()).pathname.split("/").pop()!));
  await page.goto("/");
  const phone = page.getByRole("img", { name: /iPhone z rozbitym ekranem/ });
  const picture = () => phone.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL().length);
  // Pierwsza klatka narysowana na płótnie, a nie tylko tło z CSS.
  await expect(phone).toHaveCSS("background-image", "none");
  const broken = await picture();
  await expect.poll(() => frames.size).toBe(84);
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 900);
  const progress = () => page.locator("section").first().evaluate((section) => section.style.getPropertyValue("--p"));
  await expect.poll(progress, { timeout: 10_000 }).toBe("1.0000");
  expect(await picture()).not.toBe(broken);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(progress, { timeout: 10_000 }).toBe("0.0000");
  expect(await picture()).toBe(broken);
});

const accessories = (page: Page) => {
  const header = page.getByRole("banner");
  return {
    link: header.getByRole("link", { name: "Akcesoria" }).filter({ visible: true }),
    arrow: header.getByRole("button", { name: "Kategorie akcesoriów" }),
    category: (name: RegExp) => page.locator("[data-slot=navigation-menu-content]").getByRole("link", { name }),
  };
};

test("menu Akcesoria rozwija się po najechaniu i prowadzi do kategorii", async ({ page }) => {
  await page.goto("/");
  const { link, arrow, category } = accessories(page);
  await ready(arrow);
  await link.hover();
  await expect(category(/Słuchawki/)).toBeVisible();
  // Droga myszy przez strzałkę i z powrotem nie może zamknąć menu ani zablokować linku.
  await arrow.hover();
  await link.hover();
  await page.waitForTimeout(400);
  await category(/Słuchawki/).click();
  await expect(page).toHaveURL(/\/akcesoria\?typ=sluchawki$/);
  await expect(page.getByRole("heading", { name: "AirPods Max" })).toBeVisible();
  await page.mouse.move(640, 700);
  await expect(category(/Słuchawki/)).toBeHidden();
});

test("klik w Akcesoria otwiera wszystkie produkty", async ({ page }) => {
  await page.goto("/");
  const { link, category } = accessories(page);
  await link.click();
  await expect(page).toHaveURL(/\/akcesoria$/);
  await expect(page.getByRole("tab", { name: "Wszystkie" })).toHaveAttribute("aria-selected", "true");
  await expect(category(/Słuchawki/)).toBeHidden();
});

test("menu Akcesoria działa z klawiatury", async ({ page }) => {
  await page.goto("/");
  const { arrow, category } = accessories(page);
  await ready(arrow);
  await arrow.focus();
  await page.keyboard.press("Enter");
  await expect(arrow).toHaveAttribute("aria-expanded", "true");
  await expect(category(/Promocje/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(category(/Promocje/)).toBeHidden();
  await expect(arrow).toBeFocused();
  await page.keyboard.press("Enter");
  await category(/Promocje/).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/typ=promocje$/);
});

test.describe("tablet dotykowy", () => {
  test.use({ hasTouch: true, viewport: { width: 768, height: 1024 } });
  test("strzałka otwiera menu, a napis prowadzi do sklepu", async ({ page }) => {
    await page.goto("/");
    const { link, arrow, category } = accessories(page);
    await ready(arrow);
    await arrow.tap();
    await expect(category(/Przewody/)).toBeInViewport({ ratio: 1 });
    await expect(category(/Słuchawki/)).toBeInViewport({ ratio: 1 });
    await arrow.tap();
    await expect(category(/Przewody/)).toBeHidden();
    await arrow.tap();
    await category(/Pokrowce/).tap();
    await expect(page).toHaveURL(/typ=pokrowce$/);
    await expect(category(/Pokrowce/)).toBeHidden();
    await link.tap();
    await expect(page).toHaveURL(/\/akcesoria$/);
  });
});
