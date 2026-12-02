import { expect, PAGES, test } from "./fixtures";

/**
 * Measured in the browser on the production build: Largest Contentful Paint, Cumulative Layout
 * Shift, bytes transferred and JavaScript bytes, after load plus a short settle. Local network,
 * so LCP is a lower bound for real visitors; CLS and bytes are not affected by the network.
 */
for (const path of PAGES) {
  test(`perf ${path}`, async ({ page }, info) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __lcp: number; __cls: number };
      w.__lcp = 0;
      w.__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__lcp = e.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(path, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const w = window as unknown as { __lcp: number; __cls: number };
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const bytes = (nav?.transferSize ?? 0) + res.reduce((n, r) => n + (r.transferSize || 0), 0);
      const js = res.filter((r) => r.name.endsWith(".js") || r.initiatorType === "script").reduce((n, r) => n + (r.transferSize || 0), 0);
      return {
        lcpMs: Math.round(w.__lcp),
        cls: Number(w.__cls.toFixed(4)),
        kbTransferred: Math.round(bytes / 1024),
        jsKb: Math.round(js / 1024),
        requests: res.length + 1,
        domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd ?? 0),
      };
    });
    await info.attach("metrics", { body: JSON.stringify({ path, ...m }), contentType: "application/json" });
    expect(m.cls, "layout shift").toBeLessThan(0.1);
    expect(m.lcpMs, "largest contentful paint on a local server").toBeLessThan(2500);
  });
}
