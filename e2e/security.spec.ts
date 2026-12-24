import { expect, type APIRequestContext } from "@playwright/test";
import { baseURL, signIn, test } from "./helpers.ts";

const panel = ["/panel", "/panel/zamowienia", "/panel/oferta", "/panel/wiadomosci"];
/** Treść strony i dane, które Next pobiera przy przechodzeniu między stronami. */
const everything = async (request: APIRequestContext, path: string) => {
  const [html, data] = await Promise.all([request.get(path), request.get(path, { headers: { RSC: "1" } })]);
  return [await html.text(), await data.text()];
};

test("gość i klient nie dostają danych panelu ani w stronie, ani w danych nawigacji", async ({ page, browser }) => {
  await signIn(page, "customer");
  const admin = await browser.newPage({ baseURL: baseURL() });
  await signIn(admin, "admin");
  const guest = await browser.newPage({ baseURL: baseURL() });
  // SC-1000 nie należy do klienta pokazowego.
  for (const text of await everything(admin.request, "/panel/zamowienia")) expect(text).toContain("SC-1000");
  for (const path of panel)
    for (const { request } of [guest, page])
      for (const text of await everything(request, path)) expect(text).not.toMatch(/SC-1000|Edytuj|Do uzupełnienia|są ukryte/);
});

test("z Better Auth widać tylko logowanie, wylogowanie i własną sesję", async ({ page }) => {
  await signIn(page, "admin");
  for (const path of ["sign-up/email", "change-password", "change-email", "update-user", "delete-user", "list-sessions", "revoke-sessions", "reset-password"])
    for (const method of ["GET", "POST"]) {
      const response = await page.request.fetch(`/api/auth/${path}`, { method, headers: { origin: baseURL() } });
      expect(response.status(), `${method} ${path}`).toBe(404);
    }
});

test("logowanie z obcej strony jest odrzucane, a ciasteczka sesji nie widać w JavaScripcie", async ({ page, context }) => {
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: { email: "admin@scalak.example", password: "zle" },
    headers: { origin: "https://obca-strona.example", cookie: "a=b" },
  });
  expect(response.status()).toBe(403);
  await signIn(page, "customer");
  const session = (await context.cookies()).find((cookie) => cookie.name.includes("session_token"));
  expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax" });
});

test("nagłówki ochronne są na każdej stronie", async ({ request }) => {
  for (const path of ["/", "/akcesoria", "/logowanie", "/api/auth/get-session"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-powered-by"]).toBeUndefined();
  }
});

test("dziwne adresy i podrobione ciasteczka nie psują stron", async ({ page, context }) => {
  await signIn(page, "admin");
  const forged = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const order = [1001, "x", 1, "<img src=x onerror=alert(1)>", "kurier", "blik", "nowe", [["ladowarka-20w", 1, 99]]];
  await context.addCookies([
    { name: "zmiany-zamowien", value: forged([[order, [1, 2], null, [-5, "x"]], { __proto__: "nowe", "1; drop table orders": "nowe", "1000": "zle" }]), url: baseURL() },
    { name: "zmiany-oferty", value: forged({ "ladowarka-20w": [-5, 0, 1], "kabel-usbc-1m": "x", constructor: [1] }), url: baseURL() },
    { name: "wiadomosci", value: forged([[1, "<img src=x onerror=alert(1)>", "<script>alert(1)</script>"], [1, "a", 5], "x", null]), url: baseURL() },
  ]);
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.message());
    return dialog.dismiss();
  });
  for (const path of [
    "/panel?dni=-1", "/panel?dni=7&dni=30", "/panel/zamowienia?strona=-1", "/panel/zamowienia?strona=99999999999999999999",
    "/panel/zamowienia?status=__proto__", "/panel/zamowienia?szukaj=%00", "/panel/zamowienia?szukaj=%25%27%3B--%5C", "/profil?strona=1e99", "/panel/wiadomosci", "/panel/oferta",
  ]) {
    const errors: string[] = [];
    const listen = (error: Error) => errors.push(error.message);
    page.on("pageerror", listen);
    expect((await page.goto(path))?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
    await expect(page.locator("[data-slot=skeleton]"), path).toHaveCount(0);
    expect(errors, path).toEqual([]);
    page.off("pageerror", listen);
  }
  await expect(page.getByRole("row").filter({ hasText: "Ładowarka 20 W" })).toContainText("99 zł");
  await page.goto("/panel/zamowienia");
  await expect(page.getByRole("row").filter({ hasText: "SC-1001" })).toBeVisible();
  expect(dialogs).toEqual([]);
});
