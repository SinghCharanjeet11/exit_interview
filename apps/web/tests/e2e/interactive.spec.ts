import { expect, fakeSpeech, test } from "./fixtures";

const spoken = (page: import("@playwright/test").Page) => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);

test.describe("try to delete it (landing)", () => {
  test.beforeEach(async ({ page }) => {
    await fakeSpeech(page);
    await page.goto("/#guard");
  });

  test("a line written on purpose warns, names its issue, and can be kept", async ({ page }) => {
    await page.getByRole("button", { name: /^Delete line 12:/ }).click();
    const panel = page.locator(".dg-panel");
    await expect(panel).toContainText("Wait. This line was written on purpose.");
    await expect(panel).toContainText("issue #73");
    await expect(panel.locator("a.dg-chip.is-ref")).toHaveAttribute("href", /github\.com\/expressjs\/cors\/issues\/73/);
    // While a warning is open, the other bins wait.
    await expect(page.getByRole("button", { name: /^Delete line 29:/ })).toBeDisabled();
    await panel.getByRole("button", { name: "Keep the line" }).click();
    await expect(page.locator(".dg-row.is-gone")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Delete line 29:/ })).toBeEnabled();
  });

  test("delete anyway strikes the line, counts the ignored warning, and undo restores it", async ({ page }) => {
    await page.getByRole("button", { name: /^Delete line 29:/ }).click();
    await page.getByRole("button", { name: "Delete anyway" }).click();
    await expect(page.locator(".dg-row.is-gone")).toHaveCount(1);
    await expect(page.locator(".dg .ui-head")).toContainText("1 deleted · 1 warning ignored");
    await expect(page.locator(".dg-panel")).toContainText("Deleted anyway.");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.locator(".dg-row.is-gone")).toHaveCount(0);
  });

  test("a line with no reason on record is deleted at once and says who wrote it", async ({ page }) => {
    await page.getByRole("button", { name: /^Delete line 1:/ }).click();
    await expect(page.locator(".dg-panel")).toContainText("No reason on record");
    await expect(page.locator(".dg-row.is-gone")).toHaveCount(1);
  });

  test("blank lines are deleted without a check; put every line back resets", async ({ page }) => {
    await page.getByRole("button", { name: "Delete line 2 (blank)" }).click();
    await expect(page.locator(".dg-panel")).toContainText("Nothing to check");
    await page.getByRole("button", { name: "Delete line 4 (blank)" }).click();
    await page.getByRole("button", { name: "Put every line back" }).click();
    await expect(page.locator(".dg-row.is-gone")).toHaveCount(0);
  });

  test("the warning can be read aloud and stopped", async ({ page }) => {
    await page.getByRole("button", { name: /^Delete line 12:/ }).click();
    const listen = page.locator(".dg-panel").getByRole("button", { name: "Listen" });
    await listen.click();
    await expect(page.locator(".dg-panel").getByRole("button", { name: "Stop" })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => spoken(page)).toContainEqual(expect.stringContaining("issue number 73"));
    await page.locator(".dg-panel").getByRole("button", { name: "Stop" }).click();
    await expect(listen).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("listen to answers", () => {
  test.beforeEach(async ({ page }) => fakeSpeech(page));

  test("landing try-it: each sentence lights up while it is read", async ({ page }) => {
    await page.goto("/#try");
    const section = page.locator("#try");
    await section.getByRole("button", { name: "Listen" }).click();
    await expect(section.locator(".answer-lines li.is-speaking")).toHaveCount(1);
    await expect(section.locator(".answer-lines li").first()).toHaveClass(/is-speaking/);
    await expect(section.locator(".answer-lines li").nth(1)).toHaveClass(/is-speaking/, { timeout: 3_000 });
    await expect(section.getByRole("button", { name: "Listen" })).toBeVisible({ timeout: 20_000 }); // finishes by itself
    expect((await spoken(page)).join(" ")).not.toMatch(/\bE\d+\b|`/); // no citation ids or backticks read out
  });

  test("app: the answer is read with its writer first, and a new line stops it", async ({ page, isMobile }) => {
    await page.goto("/app?repo=expressjs/cors&file=lib/index.js&line=12");
    const listen = page.getByRole("button", { name: "Listen to the answer" });
    if (isMobile) await page.getByRole("button", { name: /Line 12/ }).click();
    await listen.click({ timeout: 90_000 });
    await expect.poll(() => spoken(page)).toContainEqual(expect.stringMatching(/^Line 12\. Written by /));
    await expect(page.locator(".sentences li.is-speaking")).toHaveCount(1, { timeout: 5_000 });
    if (isMobile) await page.getByRole("button", { name: "Code", exact: true }).click();
    await page.locator(".ln[data-line='30']").click();
    await expect(page.locator(".sentences li.is-speaking")).toHaveCount(0);
  });

  test("before you merge: a warning and its full story can both be read", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=change&pr=35");
    const card = page.locator(".finding").first();
    await card.getByRole("button", { name: "Listen" }).click({ timeout: 90_000 });
    await expect.poll(() => spoken(page)).toContainEqual(expect.stringMatching(/^(High|Medium|Low) priority\./));
    await card.getByRole("button", { name: /Why was line/ }).click();
    await card.getByRole("button", { name: "Listen to the story" }).click({ timeout: 90_000 });
    await expect(card.locator(".why-sentences li.is-speaking")).toHaveCount(1);
  });
});
