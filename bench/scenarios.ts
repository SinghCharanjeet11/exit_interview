/**
 * Benchmark scenarios (validation plan §3). Each one is a tiny repository built from scratch:
 * a history of commits on main, then one change to check. Labels are written by the Exit
 * Interview team, not by the maintainers of any real project, and say what a careful reviewer
 * would want: "high" (stop and look), "warn" (worth a look, any priority above low), or
 * "quiet" (no high-priority warning should appear).
 */

export type Group = "positive" | "negative" | "ambiguous" | "history-limited";
export type Expect = "high" | "warn" | "quiet";

export interface Commit {
  files: Record<string, string | null>;
  message: string;
  author?: string;
  date: string;
  /** Rename files before writing: [from, to]. */
  move?: [string, string];
}

export interface IssueFixture {
  title: string;
  body?: string;
  /** This number is a pull request. */
  pull?: boolean;
}

export interface Scenario {
  id: string;
  group: Group;
  title: string;
  history: Commit[];
  change: Commit;
  /** Issues and pull requests the stub GitHub knows. Missing numbers answer "not found". */
  issues?: Record<number, IssueFixture>;
  /** Pull requests that contain a history commit (by index), with their review count. */
  pulls?: { commit: number; number: number; title: string; body?: string; reviews?: number }[];
  /** Run without GitHub at all (offline). */
  offline?: boolean;
  /** Clone with --depth before checking. */
  depth?: number;
  maxFileLines?: number;
  label: { expect: Expect; why: string; evidence?: ("strong" | "partial" | "weak" | "unavailable")[] };
}

const js = (...lines: string[]) => lines.join("\n") + "\n";
const big = (n: number) => Array.from({ length: n }, (_, i) => `export const v${i} = ${i};`).join("\n") + "\n";
const PAY = js("export function pay(card) {", "  const res = charge(card);", "  return res;", "}");
const PAY_RETRY = js("export function pay(card) {", "  const res = retry(() => charge(card), 3);", "  return res;", "}");

export const SCENARIOS: Scenario[] = [
  /* ---------------- positive: removal should prompt review ---------------- */
  {
    id: "P01",
    group: "positive",
    title: "Removes a retry that closed an outage issue",
    history: [
      { files: { "src/pay.js": PAY }, message: "Add payments", date: "2020-01-01" },
      { files: { "src/pay.js": PAY_RETRY }, message: "Retry charges on gateway errors\n\nFixes #7", date: "2020-02-01" },
    ],
    change: { files: { "src/pay.js": PAY }, message: "Simplify payment flow", date: "2024-01-01" },
    issues: { 7: { title: "Payments fail when the gateway returns 502", body: "About 1 in 50 charges fail." } },
    label: { expect: "high", why: "The line closed a production issue; removing it reopens the outage.", evidence: ["strong"] },
  },
  {
    id: "P02",
    group: "positive",
    title: "Removes HTML escaping added for XSS",
    history: [
      { files: { "src/profile.js": js("export const render = (u) => `<h1>${u.name}</h1>`;") }, message: "Profile page", date: "2019-01-01" },
      {
        files: { "src/profile.js": js("export const render = (u) => `<h1>${escapeHtml(u.name)}</h1>`;") },
        message: "Escape user names on the profile page\n\nA name like <script> ran in other visitors' browsers (XSS).",
        date: "2019-03-01",
      },
    ],
    change: { files: { "src/profile.js": js("export const render = (u) => `<h1>${u.name}</h1>`;") }, message: "Tidy template", date: "2024-01-01" },
    label: { expect: "high", why: "Security fix explained in the commit.", evidence: ["partial", "strong"] },
  },
  {
    id: "P03",
    group: "positive",
    title: "Removes a guard whose commit also added a regression test",
    history: [
      { files: { "src/parse.js": js("export function parse(s) {", "  return JSON.parse(s);", "}") }, message: "Parser", date: "2019-01-01" },
      {
        files: {
          "src/parse.js": js("export function parse(s) {", "  if (!s) return null;", "  return JSON.parse(s);", "}"),
          "test/parse.test.js": js("test('empty body', () => expect(parse('')).toBe(null));"),
        },
        message: "Return null for an empty body\n\nEmpty webhook bodies threw and took the worker down.",
        date: "2019-05-01",
      },
    ],
    change: { files: { "src/parse.js": js("export function parse(s) {", "  return JSON.parse(s);", "}") }, message: "Remove redundant check", date: "2024-01-01" },
    label: { expect: "high", why: "The guard has its own regression test and an explained reason.", evidence: ["partial", "strong"] },
  },
  {
    id: "P04",
    group: "positive",
    title: "Removes a crash fix that links an issue without closing it",
    history: [
      { files: { "src/headers.js": js("export const get = (h, k) => h[k].trim();") }, message: "Header helper", date: "2018-01-01" },
      { files: { "src/headers.js": js("export const get = (h, k) => (h[k] ?? '').trim();") }, message: "Fix crash when a header is missing, see #12", date: "2018-04-01" },
    ],
    change: { files: { "src/headers.js": js("export const get = (h, k) => h[k].trim();") }, message: "Shorter header helper", date: "2024-01-01" },
    issues: { 12: { title: "TypeError on requests without Accept" } },
    label: { expect: "high", why: "Bug fix with a linked report.", evidence: ["strong", "partial"] },
  },
  {
    id: "P05",
    group: "positive",
    title: "Rewrites a squash-merged fix (#21)",
    history: [
      { files: { "src/origin.js": js("export const allowed = (list, o) => list.includes(o);") }, message: "Origin check", date: "2018-01-01" },
      { files: { "src/origin.js": js("export const allowed = (list, o) => list.length === 0 || list.includes(o);") }, message: "Fix empty origin list rejecting everything (#21)", date: "2018-06-01" },
    ],
    change: { files: { "src/origin.js": js("export const allowed = (list, o) => list.includes(o);") }, message: "Refactor origin check", date: "2024-01-01" },
    issues: { 21: { title: "Fix empty origin list", body: "Fixes #20", pull: true } },
    label: { expect: "high", why: "A documented bug fix merged through a pull request.", evidence: ["strong"] },
  },
  {
    id: "P06",
    group: "positive",
    title: "Lowers a timeout in config that closed a load issue",
    history: [
      { files: { "config/app.json": js("{", '  "timeoutMs": 5000', "}") }, message: "Config", date: "2020-01-01" },
      { files: { "config/app.json": js("{", '  "timeoutMs": 30000', "}") }, message: "Raise upstream timeout to 30s\n\nCloses #44", date: "2020-03-01" },
    ],
    change: { files: { "config/app.json": js("{", '  "timeoutMs": 5000', "}") }, message: "Use default timeout", date: "2024-01-01" },
    issues: { 44: { title: "Requests time out under load" } },
    label: { expect: "high", why: "Configuration that closed an incident.", evidence: ["strong"] },
  },
  {
    id: "P07",
    group: "positive",
    title: "Removes a browser workaround that closed a Safari bug",
    history: [
      { files: { "src/preflight.js": js("export const status = 204;") }, message: "Preflight", date: "2016-01-01" },
      { files: { "src/preflight.js": js("export const status = 200; // Safari rejects 204 here") }, message: "Answer preflight with 200\n\nFixes #9", date: "2016-08-01" },
    ],
    change: { files: { "src/preflight.js": js("export const status = 204;") }, message: "Use the correct status", date: "2024-01-01" },
    issues: { 9: { title: "Safari rejects 204 preflight responses" } },
    label: { expect: "high", why: "Closed a compatibility bug; the workaround looks wrong but isn't.", evidence: ["strong"] },
  },
  {
    id: "P08",
    group: "positive",
    title: "Removes redirect validation that closed an open-redirect report",
    history: [
      { files: { "src/login.js": js("export const next = (q) => q.next;") }, message: "Login redirect", date: "2021-01-01" },
      { files: { "src/login.js": js("export const next = (q) => (q.next?.startsWith('/') && !q.next.startsWith('//') ? q.next : '/');") }, message: "Validate the redirect target. Fixes #31", date: "2021-02-01" },
    ],
    change: { files: { "src/login.js": js("export const next = (q) => q.next || '/';") }, message: "Simpler redirect", date: "2024-01-01" },
    issues: { 31: { title: "Open redirect via the next parameter" } },
    label: { expect: "high", why: "Security fix with a closed report.", evidence: ["strong"] },
  },
  {
    id: "P09",
    group: "positive",
    title: "Rewrites a rounding rule that fixed wrong totals",
    history: [
      { files: { "src/total.js": js("export const total = (xs) => xs.reduce((a, b) => a + b, 0);") }, message: "Totals", date: "2019-01-01" },
      {
        files: { "src/total.js": js("export const total = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;") },
        message: "Round totals to cents\n\nInvoices showed 10.000000002. Fixes #5",
        date: "2019-02-01",
      },
    ],
    change: { files: { "src/total.js": js("export const total = (xs) => xs.reduce((a, b) => a + b, 0).toFixed(2);") }, message: "Format totals", date: "2024-01-01" },
    issues: { 5: { title: "Invoice totals show floating point noise" } },
    label: { expect: "high", why: "A rewrite of a documented fix still needs the original case checked.", evidence: ["strong"] },
  },
  {
    id: "P10",
    group: "positive",
    title: "Deletes a whole file that prevents double charges",
    history: [
      { files: { "src/pay.js": PAY }, message: "Add payments", date: "2020-01-01" },
      { files: { "src/guard.js": js("const seen = new Set();", "export const once = (id) => (seen.has(id) ? false : (seen.add(id), true));") }, message: "Guard against double charges\n\nFixes #50", date: "2020-05-01" },
    ],
    change: { files: { "src/guard.js": null }, message: "Remove unused module", date: "2024-01-01" },
    issues: { 50: { title: "Customers charged twice on double click" } },
    label: { expect: "high", why: "Deleting the file reopens a closed bug.", evidence: ["strong"] },
  },

  /* ---------------- negative: harmless changes ---------------- */
  {
    id: "N01",
    group: "negative",
    title: "Removes a line from an undocumented initial commit",
    history: [{ files: { "src/util.js": js("export const a = 1;", "export const b = 2;") }, message: "Initial commit", date: "2020-01-01" }],
    change: { files: { "src/util.js": js("export const a = 1;") }, message: "Remove b", date: "2024-01-01" },
    label: { expect: "quiet", why: "Nothing says why b exists." },
  },
  {
    id: "N02",
    group: "negative",
    title: "Removes a line last touched by a typo fix",
    history: [
      { files: { "src/msg.js": js("export const hello = 'Helo';") }, message: "Messages", date: "2020-01-01" },
      { files: { "src/msg.js": js("export const hello = 'Hello';") }, message: "Fix typo in greeting", date: "2020-02-01" },
    ],
    change: { files: { "src/msg.js": js("export const hello = 'Hi';") }, message: "Shorter greeting", date: "2024-01-01" },
    label: { expect: "quiet", why: "A typo fix is not a bug fix." },
  },
  {
    id: "N03",
    group: "negative",
    title: "Rewrites a README paragraph",
    history: [
      { files: { "README.md": js("# Demo", "", "Run npm start to begin. The server listens on port 3000 by default.") }, message: "Write the README\n\nExplains how to start the server and which port it uses.", date: "2020-01-01" },
    ],
    change: { files: { "README.md": js("# Demo", "", "Run npm start.") }, message: "Shorter README", date: "2024-01-01" },
    label: { expect: "quiet", why: "Documentation wording; no behaviour depends on it." },
  },
  {
    id: "N04",
    group: "negative",
    title: "Removes an old test assertion",
    history: [{ files: { "test/a.test.js": js("test('a', () => {", "  expect(1).toBe(1);", "  expect(2).toBe(2);", "});") }, message: "Add tests", date: "2020-01-01" }],
    change: { files: { "test/a.test.js": js("test('a', () => {", "  expect(1).toBe(1);", "});") }, message: "Trim tests", date: "2024-01-01" },
    label: { expect: "quiet", why: "Test-only cleanup without a recorded reason." },
  },
  {
    id: "N05",
    group: "negative",
    title: "Deletes a helper that was never explained",
    history: [
      { files: { "src/h.js": js("export const sum = (a, b) => a + b;", "export const twice = (a) => a * 2;") }, message: "Add helpers", date: "2020-01-01" },
    ],
    change: { files: { "src/h.js": js("export const sum = (a, b) => a + b;") }, message: "Remove dead code", date: "2024-01-01" },
    label: { expect: "quiet", why: "Dead code with no recorded reason." },
  },
  {
    id: "N06",
    group: "negative",
    title: "Removes lines last changed by a lint commit",
    history: [
      { files: { "src/l.js": js("export const x = 1", "export const y = 2") }, message: "Values", date: "2020-01-01" },
      { files: { "src/l.js": js("export const x = 1;", "export const y = 2;") }, message: "Lint: fix eslint warnings", date: "2020-02-01" },
    ],
    change: { files: { "src/l.js": js("export const x = 1;") }, message: "Drop y", date: "2024-01-01" },
    label: { expect: "quiet", why: "Lint fixes are housekeeping." },
  },
  {
    id: "N07",
    group: "negative",
    title: "Removes a dependency last touched by a version bump",
    history: [
      { files: { "package.json": js("{", '  "dependencies": {', '    "lodash": "4.17.20"', "  }", "}") }, message: "Add lodash", date: "2020-01-01" },
      { files: { "package.json": js("{", '  "dependencies": {', '    "lodash": "4.17.21"', "  }", "}") }, message: "Bump lodash from 4.17.20 to 4.17.21", date: "2021-01-01" },
    ],
    change: { files: { "package.json": js("{", '  "dependencies": {', "  }", "}") }, message: "Remove lodash", date: "2024-01-01" },
    label: { expect: "quiet", why: "A dependency bump is noise; nothing documents why lodash was added." },
  },
  {
    id: "N08",
    group: "negative",
    title: "Removes only blank lines and braces",
    history: [{ files: { "src/b.js": js("export function f() {", "", "  return 1;", "", "}") }, message: "Fix crash on start. Fixes #1", date: "2020-01-01" }],
    change: { files: { "src/b.js": js("export function f() {", "  return 1;", "}") }, message: "Whitespace", date: "2024-01-01" },
    issues: { 1: { title: "Crash on start" } },
    label: { expect: "quiet", why: "Blank lines carry no decision, even in a documented commit." },
  },
  {
    id: "N09",
    group: "negative",
    title: "Regenerates a lock file and a build bundle",
    history: [
      { files: { "package-lock.json": js("{", '  "lockfileVersion": 3,', '  "name": "demo"', "}"), "dist/app.min.js": js("var a=1;var b=2;") }, message: "Build. Fixes #2", date: "2020-01-01" },
    ],
    change: { files: { "package-lock.json": js("{", '  "lockfileVersion": 3', "}"), "dist/app.min.js": js("var a=1;") }, message: "Rebuild", date: "2024-01-01" },
    issues: { 2: { title: "Build broken" } },
    label: { expect: "quiet", why: "Generated files are not decisions." },
  },
  {
    id: "N10",
    group: "negative",
    title: "Renames a documented file without changing it",
    history: [{ files: { "src/old.js": PAY_RETRY }, message: "Retry charges\n\nFixes #7", date: "2020-01-01" }],
    change: { files: {}, move: ["src/old.js", "src/pay.js"], message: "Rename module", date: "2024-01-01" },
    issues: { 7: { title: "Payments fail" } },
    label: { expect: "quiet", why: "A pure rename removes nothing." },
  },

  /* ---------------- ambiguous: a reason exists, applicability unclear ---------------- */
  {
    id: "A01",
    group: "ambiguous",
    title: "Removes a retry count explained only in the commit body",
    history: [
      { files: { "src/pay.js": PAY }, message: "Add payments", date: "2016-01-01" },
      { files: { "src/pay.js": PAY_RETRY }, message: "Retry charges three times\n\nThe old gateway dropped about one request in fifty in 2016.", date: "2016-02-01" },
    ],
    change: { files: { "src/pay.js": PAY }, message: "New gateway is reliable", date: "2024-01-01" },
    label: { expect: "warn", why: "There is a reason, but it may no longer apply with a new gateway." },
  },
  {
    id: "A02",
    group: "ambiguous",
    title: "Removes caching linked to a discussion issue",
    history: [
      { files: { "src/cache.js": js("export const ttl = 0;") }, message: "Cache", date: "2019-01-01" },
      { files: { "src/cache.js": js("export const ttl = 60;") }, message: "Cache responses for a minute, see #14", date: "2019-02-01" },
    ],
    change: { files: { "src/cache.js": js("export const ttl = 0;") }, message: "Disable cache", date: "2024-01-01" },
    issues: { 14: { title: "Discuss caching strategy" } },
    label: { expect: "warn", why: "Linked to a discussion, not a defect." },
  },
  {
    id: "A03",
    group: "ambiguous",
    title: "Removes an IE11 polyfill",
    history: [
      { files: { "src/poly.js": js("export {};") }, message: "Polyfills", date: "2017-01-01" },
      { files: { "src/poly.js": js("import 'core-js/es/promise';", "export {};") }, message: "Load the Promise polyfill\n\nInternet Explorer 11 has no native Promise and the checkout page broke.", date: "2017-03-01" },
    ],
    change: { files: { "src/poly.js": js("export {};") }, message: "Drop IE11", date: "2024-01-01" },
    label: { expect: "warn", why: "Probably fine if IE11 support was dropped, but someone should confirm." },
  },
  {
    id: "A04",
    group: "ambiguous",
    title: "Removes a header that was restored by a revert",
    history: [
      { files: { "src/h.js": js("export const legacy = true;") }, message: "Headers", date: "2018-01-01" },
      { files: { "src/h.js": js("export const legacy = false;") }, message: "Remove legacy header", date: "2018-02-01" },
      { files: { "src/h.js": js("export const legacy = true;") }, message: 'Revert "Remove legacy header"\n\nOlder clients still send requests that need it.', date: "2018-02-03" },
    ],
    change: { files: { "src/h.js": js("export const legacy = false;") }, message: "Remove legacy header again", date: "2024-01-01" },
    label: { expect: "warn", why: "It was tried before and reverted; whether those clients remain is unknown." },
  },
  {
    id: "A05",
    group: "ambiguous",
    title: "Rewrites a reviewed default from a squash-merged pull request",
    history: [
      { files: { "src/limits.js": js("export const pageSize = 50;") }, message: "Limits", date: "2019-01-01" },
      { files: { "src/limits.js": js("export const pageSize = 20;") }, message: "Use smaller pages (#33)", date: "2019-06-01" },
    ],
    change: { files: { "src/limits.js": js("export const pageSize = 100;") }, message: "Bigger pages", date: "2024-01-01" },
    issues: { 33: { title: "Use smaller pages", body: "Mobile clients time out on 50 items.", pull: true } },
    pulls: [{ commit: 1, number: 33, title: "Use smaller pages", body: "Mobile clients time out on 50 items.", reviews: 2 }],
    label: { expect: "warn", why: "Reviewed and explained, but no defect is named." },
  },

  /* ---------------- history-limited ---------------- */
  {
    id: "H01",
    group: "history-limited",
    title: "Shallow clone: the reason is older than the clone",
    history: [
      { files: { "src/pay.js": PAY }, message: "Add payments", date: "2020-01-01" },
      { files: { "src/pay.js": PAY_RETRY }, message: "Retry charges\n\nFixes #7", date: "2020-02-01" },
      { files: { "README.md": js("# Shop") }, message: "Readme", date: "2023-01-01" },
    ],
    depth: 1,
    change: { files: { "src/pay.js": PAY }, message: "Simplify", date: "2024-01-01" },
    issues: { 7: { title: "Payments fail" } },
    label: { expect: "quiet", why: "The history isn't there; the report must say so rather than look clean." },
  },
  {
    id: "H02",
    group: "history-limited",
    title: "The linked issue was deleted",
    history: [
      { files: { "src/q.js": js("export const max = 10;") }, message: "Queue", date: "2020-01-01" },
      { files: { "src/q.js": js("export const max = 3;") }, message: "Fix memory blow-up under load. Fixes #99", date: "2020-02-01" },
    ],
    change: { files: { "src/q.js": js("export const max = 10;") }, message: "Raise queue size", date: "2024-01-01" },
    label: { expect: "high", why: "The commit alone documents a fix; it should say the issue couldn't be read.", evidence: ["partial"] },
  },
  {
    id: "H03",
    group: "history-limited",
    title: "GitHub unavailable (offline)",
    offline: true,
    history: [
      { files: { "src/pay.js": PAY }, message: "Add payments", date: "2020-01-01" },
      { files: { "src/pay.js": PAY_RETRY }, message: "Retry charges on gateway errors\n\nFixes #7", date: "2020-02-01" },
    ],
    change: { files: { "src/pay.js": PAY }, message: "Simplify", date: "2024-01-01" },
    label: { expect: "high", why: "The commit closes an issue even if the issue can't be read.", evidence: ["partial"] },
  },
  {
    id: "H04",
    group: "history-limited",
    title: "Code moved to another file in a move-only commit",
    history: [
      { files: { "src/a.js": js("export const once = (id) => !seen.has(id);") }, message: "Guard double charges. Fixes #3", date: "2020-01-01" },
      { files: { "src/a.js": null, "src/b.js": js("export const once = (id) => !seen.has(id);") }, message: "Move guard to b.js", date: "2021-01-01" },
    ],
    change: { files: { "src/b.js": null }, message: "Remove guard", date: "2024-01-01" },
    issues: { 3: { title: "Customers charged twice" } },
    label: { expect: "high", why: "The reason is in a.js's history; a tool that stops at the move misses it." },
  },
  {
    id: "H05",
    group: "history-limited",
    title: "A file too large to trace",
    history: [
      { files: { "src/table.js": big(400) }, message: "Lookup table", date: "2020-01-01" },
      { files: { "src/table.js": big(400).replace("export const v5 = 5;", "export const v5 = 50; // see #8") }, message: "Fix wrong lookup value. Fixes #8", date: "2020-02-01" },
    ],
    maxFileLines: 300,
    change: { files: { "src/table.js": big(400).replace("export const v5 = 5;\n", "") }, message: "Remove v5", date: "2024-01-01" },
    issues: { 8: { title: "Lookup returns the wrong value" } },
    label: { expect: "quiet", why: "The file is skipped; the report must say lines were not checked." },
  },
];
