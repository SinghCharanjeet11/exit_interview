import { readFileSync } from "node:fs";
import { expect, expectNoOverflow, isPhone, test } from "./fixtures";

type Demo = { answers: { line: number; history: { subject: string; noise: boolean }[] }[] };
const DEMO = JSON.parse(readFileSync(new URL("../../data/demo.json", import.meta.url), "utf8")) as Demo;

test.describe("landing page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("hero: primary button opens the app, secondary jumps to the story", async ({ page }) => {
    await page.locator(".hero").getByRole("link", { name: /See how it works/ }).click();
    await expect(page).toHaveURL(/#story$/);
    await expect(page.locator("#story")).toBeInViewport({ ratio: 0.1 });
    await page.goto("/");
    await page.locator(".hero").getByRole("link", { name: /Try a real repository/ }).click();
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByRole("heading", { name: /Which code are you trying to understand/ })).toBeVisible();
  });

  test("navigation: every section link scrolls to its section", async ({ page }) => {
    const links = ["#story", "#try", "#guard", "#trust", "#kiro", "#faq"];
    for (const href of links) {
      if (isPhone(page)) {
        await page.getByRole("button", { name: "Open menu" }).click();
        await page.locator(`#nav-sheet a[href='${href}']`).click();
        await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
      } else {
        await page.locator(`.nav-links a[href='${href}']`).click();
      }
      await expect(page.locator(href)).toBeInViewport({ ratio: 0.05 });
    }
  });

  test("phone menu opens and closes", async ({ page }) => {
    test.skip(!isPhone(page), "the menu button only exists on small screens");
    const btn = page.getByRole("button", { name: "Open menu" });
    await btn.click();
    await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(btn).toHaveAttribute("aria-expanded", "false");
  });

  test("try it: each line button shows a different cited answer", async ({ page }) => {
    const section = page.locator("#try");
    await section.scrollIntoViewIfNeeded();
    const buttons = section.getByRole("group", { name: "Pick a line" }).getByRole("button");
    const count = await buttons.count();
    expect(count).toBeGreaterThan(1);
    const seen = new Set<string>();
    for (let i = 0; i < count; i++) {
      await buttons.nth(i).click();
      await expect(buttons.nth(i)).toHaveAttribute("aria-pressed", "true");
      // The previous answer animates out before the new one mounts: wait for this line's own writer.
      const line = Number((await buttons.nth(i).locator(".no").innerText()).replace(/\D/g, ""));
      const expected = DEMO.answers.find((a) => a.line === line)!.history.find((h) => !h.noise)!.subject;
      await expect(section.locator(".demo-answer .commit")).toHaveText(expected);
      seen.add(expected);
      const cites = section.locator(".demo-answer a.cite");
      expect(await cites.count()).toBeGreaterThan(0);
      for (const href of await cites.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) expect(href).toMatch(/^https:\/\/github\.com\//);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  test("try it: replay restarts the rewind", async ({ page }) => {
    const replay = page.locator("#try .rewind-replay");
    await replay.scrollIntoViewIfNeeded();
    await replay.click();
    await expect(page.locator("#try .rewind-foot")).toBeVisible();
  });

  test("before you merge section links to a live check", async ({ page }) => {
    await page.locator("#guard").scrollIntoViewIfNeeded();
    await page.getByRole("link", { name: /Check expressjs\/cors#35 yourself/ }).click();
    await expect(page).toHaveURL(/view=change/);
    await expect(page.getByRole("heading", { name: /touches .* written on purpose/ })).toBeVisible({ timeout: 90_000 });
  });

  test("copy buttons put real text on the clipboard", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only in Playwright");
    const buttons = page.locator("main button", { hasText: /^Copy/ });
    const n = await buttons.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      await page.evaluate(() => navigator.clipboard.writeText(""));
      await buttons.nth(i).scrollIntoViewIfNeeded();
      await buttons.nth(i).click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).not.toBe("");
    }
  });

  test("questions open and close", async ({ page }) => {
    const items = page.locator("#faq details");
    const n = await items.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const d = items.nth(i);
      const isOpen = () => d.evaluate((el) => (el as HTMLDetailsElement).open);
      await d.locator("summary").scrollIntoViewIfNeeded();
      const before = await isOpen();
      await d.locator("summary").click();
      await expect.poll(isOpen).toBe(!before);
      await d.locator("summary").click();
      await expect.poll(isOpen).toBe(before);
    }
  });

  test("story calls to action open the app at the right place", async ({ page }) => {
    const deep = page.locator("#story a[href*='line=12']").first();
    await deep.scrollIntoViewIfNeeded();
    await deep.click();
    await expect(page).toHaveURL(/line=12/);
    await expect(page.locator(".ln.is-active")).toContainText("optionsSuccessStatus", { timeout: 60_000 });
  });

  test("whole page: no sideways scroll after everything has loaded", async ({ page }) => {
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 700) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 30));
      }
    });
    await expectNoOverflow(page);
  });
});
