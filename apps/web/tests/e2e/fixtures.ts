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

/** The app is a fixed-height workspace: the page itself must never scroll, at any window height. */
export async function expectFitsWindow(page: Page) {
  const { doc, height } = await page.evaluate(() => ({ doc: document.documentElement.scrollHeight, height: document.documentElement.clientHeight }));
  expect(doc, "the page scrolls vertically").toBeLessThanOrEqual(height + 1);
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

/**
 * Replace the browser's speech engine with a predictable one: each utterance "speaks" for
 * 1.5 s, firing onstart and onend like the real thing. Spoken text is recorded on
 * window.__spoken so tests can check what was read aloud.
 */
export async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __spoken: string[] };
    w.__spoken = [];
    let queue: SpeechSynthesisUtterance[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;
    const next = () => {
      const u = queue.shift();
      if (!u) {
        timer = null;
        return;
      }
      w.__spoken.push(u.text);
      u.onstart?.(new Event("start") as SpeechSynthesisEvent);
      timer = setTimeout(() => {
        u.onend?.(new Event("end") as SpeechSynthesisEvent);
        next();
      }, 1500);
    };
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speak(u: SpeechSynthesisUtterance) {
          queue.push(u);
          if (!timer) next();
        },
        cancel() {
          queue = [];
          if (timer) clearTimeout(timer);
          timer = null;
        },
        getVoices: () => [],
        speaking: false,
        pending: false,
        paused: false,
      },
    });
  });
}
