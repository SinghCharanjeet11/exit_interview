import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, PAGES, test } from "./fixtures";

/**
 * axe-core (WCAG 2.0/2.1 A and AA rules) on every page and on each app view once its data has
 * loaded. Serious and critical violations fail; all violations are attached to the result.
 */
async function scan(page: Page, info: import("@playwright/test").TestInfo) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const summary = result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.length,
    targets: v.nodes.slice(0, 12).map((n) => ({ target: n.target.join(" "), why: (n.any[0]?.message ?? n.failureSummary ?? "").slice(0, 160) })),
  }));
  await info.attach("axe", { body: JSON.stringify(summary, null, 1), contentType: "application/json" });
  const blocking = summary.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(blocking, "serious or critical accessibility violations").toEqual([]);
}

for (const path of PAGES) {
  test(`a11y ${path}`, async ({ page }, info) => {
    await page.goto(path);
    await scan(page, info);
  });
}

const APP_STATES: [string, string, string][] = [
  ["workspace with an answer", "/app?repo=expressjs/cors&file=lib/index.js&line=12", ".sentences .cite"],
  ["knowledge at risk", "/app?repo=expressjs/cors&view=risk", ".risk-row"],
  ["people", "/app?repo=expressjs/cors&view=people", "[aria-label='Sort people']"],
  ["before you merge result", "/app?repo=expressjs/cors&view=change&pr=35", ".finding"],
];
for (const [name, url, ready] of APP_STATES) {
  test(`a11y app: ${name}`, async ({ page }, info) => {
    await page.goto(url);
    await expect(page.locator(ready).first()).toBeAttached({ timeout: 90_000 });
    await scan(page, info);
  });
}

test("a11y app: a follow-up conversation", async ({ page }, info) => {
  await page.goto("/app?repo=expressjs/cors&file=lib/index.js&line=12");
  await page.getByRole("button", { name: /What did the code look like before/ }).click({ timeout: 90_000 });
  await expect(page.locator(".fu-reply .cite").first()).toBeAttached({ timeout: 90_000 });
  await scan(page, info);
});
