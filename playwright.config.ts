import { defineConfig, devices } from "@playwright/test";

/** Każdy tryb zapisu ma własny port, build i bazę tworzoną od nowa, więc testy nie dotykają prawdziwych danych. */
const server = (mode: "public" | "database", port: number) => {
  const url = `http://localhost:${port}`;
  return {
    url,
    command: `node e2e/prepare.ts && drizzle-kit migrate && node scripts/seed.ts && next build && next start -p ${port}`,
    timeout: 180_000,
    env: {
      DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:54322/scalak_e2e_${mode}`,
      BETTER_AUTH_URL: url,
      BETTER_AUTH_SECRET: "tylko-do-testow-na-lokalnej-bazie-scalak-e2e",
      DATABASE_WRITES: String(mode === "database"),
      DIST_DIR: `.next/e2e-${mode}`,
    },
  };
};
const publicSite = server("public", 3100);
const localSite = server("database", 3101);

export default defineConfig({
  testDir: "e2e",
  workers: 4,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: { locale: "pl-PL", timezoneId: "Europe/Warsaw", trace: "retain-on-failure" },
  projects: [
    // Publiczna strona: zmiany gościa w ciasteczkach. WebKit to silnik Safari.
    ...(["Desktop Chrome", "Desktop Safari"] as const).map((device) => ({
      name: device === "Desktop Chrome" ? "chromium" : "webkit",
      testIgnore: "database.spec.ts",
      fullyParallel: true,
      use: { ...devices[device], baseURL: publicSite.url },
    })),
    // Tryb lokalny: zapis do bazy. Testy zmieniają te same stany magazynu, więc idą po kolei.
    { name: "database", testMatch: "database.spec.ts", workers: 1, use: { ...devices["Desktop Chrome"], baseURL: localSite.url } },
  ],
  webServer: [publicSite, localSite],
});
