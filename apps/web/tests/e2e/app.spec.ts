import { expect, expectFitsWindow, expectNoOverflow, isPhone, test } from "./fixtures";

const clip = (page: import("@playwright/test").Page) => page.evaluate(() => navigator.clipboard.readText());

test.describe("app: start screen", () => {
  test("open button is disabled until something is typed, then opens the repository", async ({ page }) => {
    await page.goto("/app");
    const open = page.getByRole("button", { name: "Open", exact: true });
    await expect(open).toBeDisabled();
    await page.getByLabel("GitHub repository").fill("jshttp/vary");
    await expect(open).toBeEnabled();
    await open.click();
    // Readable address: slashes stay slashes, no %2F.
    await expect(page).toHaveURL(/\/app\?repo=jshttp\/vary/, { timeout: 120_000 });
    await expect(page.locator(".repo-pill")).toContainText("jshttp/vary");
  });

  test("example buttons open their target; a pull request link opens Before you merge", async ({ page }) => {
    await page.goto("/app");
    await page.locator(".start-examples button", { hasText: "expressjs/cors#35" }).click();
    await expect(page).toHaveURL(/view=change/);
    await expect(page.getByRole("heading", { name: /touches .* written on purpose/ })).toBeVisible({ timeout: 90_000 });
  });

  test("history: a visited repository is remembered, can be removed and cleared", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors");
    await expect(page.locator(".views")).toBeVisible({ timeout: 60_000 }); // the visit is saved once the repository is ready
    await page.goto("/app");
    const remove = page.getByRole("button", { name: "Remove expressjs/cors from history" });
    await expect(remove).toBeVisible();
    await remove.click();
    await expect(remove).toHaveCount(0);
  });

  test("a repository that does not exist shows a helpful error and a way out", async ({ page }) => {
    page.removeAllListeners("console"); // the failed request is expected here
    await page.goto("/app?repo=this-owner-does-not-exist-zz/nope-zz");
    await expect(page.locator(".opening-error")).toContainText(/exists and is public/, { timeout: 60_000 });
    await page.getByRole("button", { name: /Open expressjs\/cors instead/ }).click();
    await expect(page.locator(".ln.is-active")).toContainText("optionsSuccessStatus", { timeout: 60_000 });
  });
});

test.describe("app: explain a line", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&file=lib/index.js");
    await expect(page.locator(".ln").first()).toBeVisible({ timeout: 60_000 });
  });

  test("clicking a line asks why and shows a cited answer with sources", async ({ page }) => {
    if (isPhone(page)) await page.getByRole("button", { name: "Code", exact: true }).click();
    await page.locator(".ln[data-line='12']").click();
    await expect(page).toHaveURL(/line=12/);
    const cites = page.locator(".sentences .cite");
    await expect(cites.first()).toBeVisible({ timeout: 90_000 });
    await expect(page.getByRole("button", { name: /Copy as Markdown/ })).toBeVisible();
  });

  test("keyboard: arrow keys move the selection and Enter asks", async ({ page }) => {
    test.skip(isPhone(page), "keyboard navigation is a desktop interaction");
    await page.locator(".ln[data-line='10']").click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/line=12/, { timeout: 30_000 });
  });

  test("copy as Markdown and copy link put the answer and the URL on the clipboard", async ({ page }) => {
    if (isPhone(page)) await page.getByRole("button", { name: "Code", exact: true }).click();
    await page.locator(".ln[data-line='12']").click();
    await page.getByRole("button", { name: /Copy as Markdown/ }).click({ timeout: 90_000 });
    await expect.poll(() => clip(page)).toContain("lib/index.js");
    await page.getByRole("button", { name: /Copy link to line/ }).click();
    await expect.poll(() => clip(page)).toContain("line=12");
  });

  test("file tree: filter with '/', open another file", async ({ page }) => {
    if (isPhone(page)) {
      await page.getByRole("button", { name: "Files" }).click();
    } else {
      await page.keyboard.press("/");
    }
    const filter = page.locator("#file-filter");
    if (!isPhone(page)) await expect(filter).toBeFocused();
    await filter.fill("package");
    await page.locator(".tree-row", { hasText: "package.json" }).first().click();
    await expect(page).toHaveURL(/file=package.json/);
  });

  test("copy link in the top bar copies the current address", async ({ page }) => {
    await page.getByRole("button", { name: "Copy link", exact: true }).click();
    await expect.poll(() => clip(page)).toContain("repo=expressjs");
  });

  test("repository switcher: opens, takes a new repository, and goes back to the start", async ({ page }) => {
    await page.locator(".repo-pill").click();
    const dialog = page.getByRole("dialog", { name: "Open another repository" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await page.locator(".repo-pill").click();
    await dialog.getByRole("button", { name: "Back to the start screen" }).click();
    await expect(page).toHaveURL(/\/app$/);
  });

  test("address and tab title are readable and follow the selected line", async ({ page }) => {
    if (isPhone(page)) await page.getByRole("button", { name: "Code", exact: true }).click();
    await page.locator(".ln[data-line='12']").click();
    await expect(page).toHaveURL(/\/app\?repo=expressjs\/cors&file=lib\/index\.js&line=12$/);
    await expect(page).toHaveTitle("index.js, line 12 · expressjs/cors · Exit Interview");
    await page.locator(".views button", { hasText: /Before you merge|Merge check/ }).click();
    await expect(page).toHaveTitle(/^Before you merge · expressjs\/cors/);
  });

  test("the mode chip says how answers are written (model-answers spec, Req 2)", async ({ page }) => {
    const chip = page.locator(".mode-chip");
    if (isPhone(page)) {
      await expect(chip).toBeHidden();
      return;
    }
    await expect(chip).toHaveText(/^(Model answers · .+|Quote-only answers)$/, { timeout: 15_000 });
    await expect(chip).toHaveAttribute("title", /language model/);
  });

  test("no sideways scroll in the workspace", async ({ page }) => {
    await expectNoOverflow(page);
  });

  test("the workspace never scrolls as a page, at any window height", async ({ page }) => {
    test.skip(isPhone(page), "phones show one panel at a time and scroll normally");
    // A file deep in the tree, with at-risk marks below the fold, is what used to stretch the page.
    await page.goto("/app?repo=expressjs/cors&file=.github/workflows/scorecard.yml&line=16");
    await expect(page.locator(".ln.is-active")).toBeVisible({ timeout: 60_000 });
    for (const [w, h] of [[1440, 900], [1600, 750], [1366, 640], [1280, 600], [1920, 1000]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await expectFitsWindow(page);
    }
  });
});

test.describe("app: reports", () => {
  test("knowledge at risk: filter, then a row opens the file", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=risk");
    const rows = page.locator(".risk-row");
    await expect(rows.first()).toBeVisible({ timeout: 90_000 });
    const all = await rows.count();
    await page.getByLabel("Only files one person holds").check();
    expect(await rows.count()).toBeLessThanOrEqual(all);
    await page.getByLabel("Only files one person holds").uncheck();
    const file = (await rows.first().locator(".risk-file").innerText()).trim();
    await rows.first().click();
    await expect(page).toHaveURL(new RegExp(`file=${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(&|$)`));
    await expectNoOverflow(page);
  });

  test("people: both sort buttons reorder the list", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=people");
    const group = page.getByRole("group", { name: "Sort people" });
    const byRecent = group.getByRole("button", { name: "Most recently active" });
    const byLines = group.getByRole("button", { name: "Most code written" });
    await expect(byRecent).toBeVisible({ timeout: 90_000 });
    const order = () => page.locator(".report").locator("li").allInnerTexts();
    const before = await order();
    await byRecent.click();
    await expect(byRecent).toHaveAttribute("aria-pressed", "true");
    await expect.poll(order).not.toEqual(before);
    await byLines.click();
    await expect(byLines).toHaveAttribute("aria-pressed", "true");
    await expect.poll(order).toEqual(before);
    await expectNoOverflow(page);
  });
});

test.describe("app: before you merge", () => {
  test("suggested pull request: stages, warnings, full story, copy actions", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=change");
    await page.locator(".pr-list button", { hasText: "#35" }).first().click();
    await expect(page.getByRole("heading", { name: /touches .* written on purpose/ })).toBeVisible({ timeout: 90_000 });
    const card = page.locator(".finding").first();
    await expect(card.locator(".chip.ref-issue, .chip.ref-pull-request").first()).toHaveAttribute("href", /^https:\/\/github\.com\//);
    await card.getByRole("button", { name: /Why was line/ }).click();
    await expect(card.locator(".why-sentences li").first()).toBeVisible({ timeout: 90_000 });
    await card.getByRole("button", { name: "Copy as review comment" }).click();
    await expect.poll(() => clip(page)).toContain("github.com/expressjs/cors");
    await page.getByRole("button", { name: "Copy all as a PR comment" }).click();
    await expect.poll(() => clip(page)).toContain("Before you merge #35");
    await expectNoOverflow(page);
  });

  test("form: bad input is explained, a pull request URL works", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=change");
    const input = page.getByLabel("Pull request or comparison", { exact: true });
    await input.fill("not a number");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.locator(".change-error")).toContainText(/pull request number/);
    await input.fill("https://github.com/expressjs/cors/pull/39");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.locator(".change-summary h2")).toBeVisible({ timeout: 90_000 });
  });

  test("recent pull requests are listed and clickable", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&view=change");
    const recent = page.locator("section[aria-labelledby='recent-h'] .pr-list button");
    await expect(recent.first()).toBeVisible({ timeout: 30_000 });
    await recent.first().click();
    await expect(page).toHaveURL(/pr=\d+/);
    await expect(page.locator(".change-summary h2, .change-error")).toBeVisible({ timeout: 120_000 });
  });

  test("tabs switch between all four views and keep the URL in step", async ({ page }) => {
    await page.goto("/app?repo=expressjs/cors&file=lib/index.js");
    await expect(page.locator(".ln").first()).toBeVisible({ timeout: 60_000 });
    for (const [name, view] of [
      [/Before you merge|Merge check/, "change"],
      [/Knowledge at risk|At risk/, "risk"],
      [/People/, "people"],
    ] as const) {
      await page.locator(".views button", { hasText: name }).click();
      await expect(page).toHaveURL(new RegExp(`view=${view}`));
    }
    await page.locator(".views button", { hasText: /Explain/ }).click();
    await expect(page).not.toHaveURL(/view=/);
  });
});
