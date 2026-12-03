import { expect, expectNoOverflow, test } from "./fixtures";

/** Follow-up spec: "Still unsure?" under an answer, on desktop and phone. */
test.describe("still unsure? follow-ups", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&file=lib/index.js&line=12");
    await expect(page.getByRole("heading", { name: "Still unsure?" })).toBeVisible({ timeout: 120_000 });
  });

  test("a suggested follow-up answers with cited sentences, then disappears from the list", async ({ page }) => {
    const before = page.getByRole("button", { name: /What did the code look like before/ });
    await before.click();
    const reply = page.locator(".fu-turn").first();
    await expect(reply.locator(".fu-q")).toHaveText("What did the code look like before?");
    await expect(reply.locator(".sentences li").first()).toContainText("Before commit", { timeout: 90_000 });
    await expect(reply.locator(".cite").first()).toHaveAttribute("href", /github\.com\/expressjs\/cors\/commit\//);
    await expect(before).toHaveCount(0);
    await expect(page.locator(".fu-small")).toContainText("4 of 5 follow-ups left");
    await expectNoOverflow(page);
  });

  test("a free question without a model is answered from related passages or plainly not answered", async ({ page }) => {
    await page.getByLabel("Or ask your own question").fill("Why 204 and not 200?");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    const reply = page.locator(".fu-reply").first();
    await expect(reply).toBeVisible({ timeout: 90_000 });
    await expect(reply.locator(".fu-related, .ans-silent").first()).toBeVisible();
    await expect(page.getByLabel("Or ask your own question")).toHaveValue("");
  });

  test("picking another line starts a new conversation", async ({ page }) => {
    await page.getByRole("button", { name: /Who reviewed it/ }).click();
    await expect(page.locator(".fu-turn")).toHaveCount(1);
    await page.goto("/app?repo=expressjs/cors&file=lib/index.js&line=30");
    await expect(page.getByRole("heading", { name: "Still unsure?" })).toBeVisible({ timeout: 120_000 });
    await expect(page.locator(".fu-turn")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Who reviewed it/ })).toBeVisible();
  });
});
