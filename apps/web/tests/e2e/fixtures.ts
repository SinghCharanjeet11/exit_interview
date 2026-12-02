import { test as base, expect, type Page } from "@playwright/test";

/**
 * Every browser test fails on a console error or an uncaught page error, so a page that
 * "renders fine" but throws is never counted as passing. Each test gets its own address so
 * the server's rate limits never mix tests together.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use, info) => {
      const errors: string[] = [];
      await page.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${(info.workerIndex * 50 + info.repeatEachIndex + Math.floor(Math.random() * 200)) % 250 + 1}` });
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(String(e)));
      await use(errors);
      expect(errors, "console errors").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** No sideways scrolling at the current viewport. */
export async function expectNoOverflow(page: Page) {
  const { scroll, width } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, width: document.documentElement.clientWidth }));
  expect(scroll, "page scrolls sideways").toBeLessThanOrEqual(width + 1);
}

export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 700;

export const PAGES = [
  "/",
  "/app",
  "/legal",
  "/privacy",
  "/terms",
  "/acceptable-use",
  "/cookies",
  "/ai",
  "/subprocessors",
  "/security",
  "/accessibility",
  "/licenses",
] as const;
