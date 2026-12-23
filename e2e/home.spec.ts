import { expect } from "@playwright/test";
import { test } from "./helpers.ts";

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

test("menu Akcesoria i linki prowadzą do sklepu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Akcesoria" }).click();
  await page.getByRole("link", { name: /Słuchawki/ }).first().click();
  await expect(page).toHaveURL(/\/akcesoria\?typ=sluchawki/);
  await expect(page.getByRole("heading", { name: "AirPods Max" })).toBeVisible();
});
