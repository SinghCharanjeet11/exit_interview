import { expect, expectFitsWindow, expectNoOverflow, isPhone, test } from "./fixtures";

test.describe("open from GitHub", () => {
  test("a /github.com/… address opens the file at the linked range", async ({ page }) => {
    await page.goto("/github.com/expressjs/cors/blob/master/lib/index.js#L20-L26");
    await expect(page).toHaveURL(/\/app\?repo=expressjs\/cors&file=lib\/index\.js&line=20&end=26/, { timeout: 120_000 });
    await expect(page.getByRole("heading", { name: "Why lines 20–26 exist" })).toBeVisible({ timeout: 90_000 });
    await expect(page.locator(".assess .badge")).toBeVisible();
  });

  test("/open refuses links that aren't github.com", async ({ page }) => {
    await page.goto("/open?url=" + encodeURIComponent("https://gitlab.com/a/b"));
    await expect(page.locator(".open-bad")).toContainText("isn't a link to a public github.com");
    await expect(page).toHaveURL(/\/open\?/);
    await expectNoOverflow(page);
  });

  test("/open explains the bookmarklet", async ({ page }) => {
    await page.goto("/open");
    await expect(page.locator(".bookmarklet")).toHaveAttribute("href", /^javascript:void\(location\.href=.*\/open\?url=/);
  });
});

test.describe("explain a range", () => {
  test("Shift-click selects a range, asks once, and keeps it in the address", async ({ page }) => {
    test.skip(isPhone(page), "range selection uses a pointer and Shift");
    await page.goto("/app?repo=expressjs/cors&file=lib/index.js&line=20");
    await expect(page.locator(".ans-title")).toHaveText("Why line 20 exists", { timeout: 90_000 });
    await page.locator('.ln[data-line="24"]').click({ modifiers: ["Shift"] });
    await expect(page).toHaveURL(/line=20&end=24/);
    await expect(page.locator(".ln.is-active")).toHaveCount(5);
    await expect(page.locator(".ans-title")).toHaveText("Why lines 20–24 exist", { timeout: 90_000 });
    await expectFitsWindow(page);
  });
});

test.describe("before you merge: risk labels", () => {
  test("each warning shows priority, evidence, why it fired and takes feedback", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=change&pr=35");
    const card = page.locator(".finding").first();
    await expect(card.locator(".badge.p-high")).toHaveText("High priority", { timeout: 120_000 });
    await expect(card.locator(".finding-detail h3", { hasText: "Why it fired" })).toBeVisible();
    await expect(page.locator(".report-foot")).toContainText("policy 2026-12-03");
    await card.getByRole("button", { name: "Useful" }).click();
    await expect(card.locator(".feedback-done")).toContainText("without your address");
    await expectNoOverflow(page);
  });

  test("a comparison between forks is refused with a reason", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=change");
    await page.getByLabel("Pull request or comparison", { exact: true }).fill("master...someone:branch");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.locator(".change-error")).toContainText(/forks/, { timeout: 60_000 });
  });
});

test.describe("people: handover note", () => {
  test("opens a cited note that fits the window, and closes", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=people");
    await page.locator(".person-handover").first().click({ timeout: 90_000 });
    const dialog = page.getByRole("dialog", { name: /Handover note/ });
    await expect(dialog.getByRole("heading", { name: "Who could take it over" })).toBeVisible({ timeout: 90_000 });
    await expect(dialog.locator(".handover-changes a").first()).toHaveAttribute("href", /github\.com\/expressjs\/cors\/commit\//);
    const box = await dialog.boundingBox();
    const vp = page.viewportSize()!;
    expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height);
    expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expectNoOverflow(page);
  });

  test("the reports say inactive, not left, and state their data window", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=risk");
    await expect(page.locator(".report-window")).toContainText(/From [\d,]+ commits between/, { timeout: 90_000 });
    await expect(page.locator(".report")).not.toContainText(/\bhave left\b|\bhas left\b/);
  });
});
