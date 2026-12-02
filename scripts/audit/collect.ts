// Merge the raw reporter output in docs/audit/raw into docs/audit/website_test_results.json.
// Nothing here is hand-written: every result, status and measurement comes from a reporter file.
// Usage: npx tsx scripts/audit/collect.ts
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const raw = path.join(root, "docs/audit/raw");

type Status = "passed" | "failed" | "skipped" | "blocked";
interface Result {
  suite: string;
  file: string;
  name: string;
  project?: string;
  status: Status;
  durationMs: number;
  error?: string;
  data?: Record<string, unknown>;
}

const clean = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, "").split("\n").slice(0, 6).join("\n");

function fromVitest(file: string, suite: string): Result[] {
  const p = path.join(raw, file);
  if (!existsSync(p)) return [];
  const j = JSON.parse(readFileSync(p, "utf8")) as {
    testResults: { name: string; assertionResults: { fullName: string; status: string; duration?: number; failureMessages: string[] }[] }[];
  };
  return j.testResults.flatMap((f) =>
    f.assertionResults.map((t) => ({
      suite,
      file: path.relative(root, f.name).replace(/\\/g, "/"),
      name: t.fullName,
      status: (t.status === "passed" ? "passed" : t.status === "failed" ? "failed" : "skipped") as Status,
      durationMs: Math.round(t.duration ?? 0),
      ...(t.failureMessages.length ? { error: clean(t.failureMessages.join("\n")) } : {}),
    })),
  );
}

interface PwSuite {
  title: string;
  file?: string;
  specs: { title: string; file: string; tests: { projectName: string; status: string; results: { status: string; duration: number; errors: { message?: string }[]; attachments: { name: string; body?: string; contentType: string }[] }[] }[] }[];
  suites?: PwSuite[];
}

function fromPlaywright(file: string): Result[] {
  const p = path.join(raw, file);
  if (!existsSync(p)) return [];
  const j = JSON.parse(readFileSync(p, "utf8")) as { suites: PwSuite[] };
  const out: Result[] = [];
  const walk = (s: PwSuite, prefix: string[]) => {
    for (const spec of s.specs) {
      for (const t of spec.tests) {
        const last = t.results.at(-1);
        const f = spec.file.replace(/\\/g, "/");
        const suite = /a11y/.test(f) ? "accessibility" : /perf/.test(f) ? "performance" : "e2e";
        const data: Record<string, unknown> = {};
        for (const a of last?.attachments ?? []) {
          if (a.body && a.contentType === "application/json") data[a.name] = JSON.parse(Buffer.from(a.body, "base64").toString("utf8"));
        }
        const status: Status = !last ? "skipped" : last.status === "passed" ? "passed" : last.status === "skipped" ? "skipped" : "failed";
        out.push({
          suite,
          file: `apps/web/tests/e2e/${path.basename(f)}`,
          name: [...prefix, spec.title].filter(Boolean).join(" › "),
          project: t.projectName,
          status,
          durationMs: Math.round(last?.duration ?? 0),
          ...(last?.errors.length ? { error: clean(last.errors.map((e) => e.message ?? "").join("\n")) } : {}),
          ...(Object.keys(data).length ? { data } : {}),
        });
      }
    }
    for (const c of s.suites ?? []) walk(c, [...prefix, c.title]);
  };
  for (const s of j.suites) walk(s, []);
  return out;
}

const results = [
  ...fromVitest("core-unit.json", "unit:core"),
  ...fromVitest("web-unit.json", "unit:web"),
  ...fromVitest("api.json", "api"),
  ...fromPlaywright("e2e.json"),
];

const count = (rs: Result[]) => ({
  total: rs.length,
  passed: rs.filter((r) => r.status === "passed").length,
  failed: rs.filter((r) => r.status === "failed").length,
  skipped: rs.filter((r) => r.status === "skipped").length,
});
const suites = [...new Set(results.map((r) => r.suite))];

const git = (args: string[]) => {
  try {
    return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  } catch {
    return null;
  }
};

const out = {
  generatedAt: new Date().toISOString(),
  commit: git(["rev-parse", "HEAD"]),
  dirtyWorkingTree: Boolean(git(["status", "--porcelain"])),
  environment: {
    node: process.version,
    os: `${os.type()} ${os.release()}`,
    server: "next start (production build), local",
    browser: "Google Chrome (system install) driven by Playwright",
    viewports: { desktop: "1440x900", phone: "390x844 (Pixel 7 profile)" },
  },
  summary: { ...count(results), bySuite: Object.fromEntries(suites.map((s) => [s, count(results.filter((r) => r.suite === s))])) },
  failures: results.filter((r) => r.status === "failed").map(({ suite, name, project, error }) => ({ suite, name, project, error })),
  performance: results.filter((r) => r.suite === "performance" && r.data?.metrics).map((r) => ({ project: r.project, ...(r.data!.metrics as object) })),
  accessibility: results
    .filter((r) => r.suite === "accessibility")
    .map((r) => ({ page: r.name.replace(/^a11y /, ""), project: r.project, status: r.status, violations: r.data?.axe ?? [] })),
  results,
};

writeFileSync(path.join(root, "docs/audit/website_test_results.json"), JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out.summary, null, 2));
