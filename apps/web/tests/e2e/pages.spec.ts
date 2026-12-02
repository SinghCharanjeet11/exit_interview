import { expect, expectNoOverflow, PAGES, test } from "./fixtures";

/**
 * Every page: it loads, has one h1 and a title, doesn't scroll sideways, every control has
 * an accessible name, and every internal link resolves. The controls found are attached to
 * the test result as an inventory, so the report lists what exists, not what was assumed.
 */
for (const path of PAGES) {
  test(`page ${path}: loads, names its controls, internal links resolve`, async ({ page, request }, info) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    expect(await page.locator("h1").count()).toBe(1);
    expect(await page.title()).not.toBe("");
    await expectNoOverflow(page);

    const controls = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [role=button], [role=option]")]
        .filter((el) => el.offsetParent !== null || el.tagName === "SUMMARY")
        .map((el) => ({
          tag: el.tagName.toLowerCase(),
          name: (el.getAttribute("aria-label") || el.innerText || (el as HTMLInputElement).placeholder || el.getAttribute("title") || "").trim().replace(/\s+/g, " ").slice(0, 80),
          href: el.getAttribute("href"),
        })),
    );
    await info.attach("controls", { body: JSON.stringify(controls, null, 1), contentType: "application/json" });
    const nameless = controls.filter((c) => !c.name);
    expect(nameless, "controls without an accessible name").toEqual([]);

    const internal = [...new Set(controls.map((c) => c.href).filter((h): h is string => !!h && h.startsWith("/") && !h.startsWith("//")))];
    for (const href of internal) {
      const r = await request.get(href.split("#")[0]!, { maxRedirects: 0 });
      expect(r.status(), `link ${href}`).toBeLessThan(400);
    }
    const anchors = [...new Set(controls.map((c) => c.href).filter((h): h is string => !!h && h.startsWith("#") && h.length > 1))];
    for (const a of anchors) expect(await page.locator(a).count(), `anchor ${a} exists`).toBe(1);

    for (const c of controls.filter((x) => x.href?.startsWith("http"))) expect(c.href).toMatch(/^https:\/\//);
  });
}

test("unknown page: custom 404 with a way back", async ({ page }) => {
  // The 404 itself is logged by the browser as a failed resource; that is the expected outcome here.
  page.removeAllListeners("console");
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toBeVisible();
  await page.locator("a[href='/']").first().click();
  await expect(page).toHaveURL(/\/$/);
});
