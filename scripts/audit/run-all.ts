// Run the whole audit: build, start a production server, run every suite, collect the results.
// Usage (from the repository root): npx tsx scripts/audit/run-all.ts
// Optional: GITHUB_TOKEN raises GitHub's API limit; PORT (default 3125).
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const web = path.join(root, "apps/web");
const port = process.env.PORT ?? "3125";
const base = `http://localhost:${port}`;
const rawDir = path.join(root, "docs/audit/raw");
mkdirSync(rawDir, { recursive: true });

const run = (cmd: string, args: string[], cwd: string, env: Record<string, string> = {}) => {
  console.log(`\n$ ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: true, env: { ...process.env, ...env } });
  return r.status ?? 1;
};

const codes: Record<string, number> = {};
codes.coreUnit = run("npx", ["vitest", "run", "--reporter=default", "--reporter=json", `--outputFile.json=${path.join(rawDir, "core-unit.json")}`], path.join(root, "packages/core"));
codes.webUnit = run("npx", ["vitest", "run", "tests/unit", "--reporter=default", "--reporter=json", `--outputFile.json=${path.join(rawDir, "web-unit.json")}`], web);
codes.build = run("npm", ["run", "build"], web);
if (codes.build !== 0) throw new Error("The production build failed; nothing else can be tested.");

const server = spawn("npx", ["next", "start", "-p", port], { cwd: web, shell: true, stdio: "ignore", env: process.env });
try {
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {
      /* not up yet */
    }
    if (i > 60) throw new Error("The server did not start.");
    await new Promise((r) => setTimeout(r, 1000));
  }
  codes.api = run("npx", ["vitest", "run", "tests/api", "--reporter=default", "--reporter=json", `--outputFile.json=${path.join(rawDir, "api.json")}`], web, { TEST_BASE_URL: base });
  codes.e2e = run("npx", ["playwright", "test"], web, { TEST_BASE_URL: base });
} finally {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
  else server.kill("SIGTERM");
}
run("npx", ["tsx", "scripts/audit/collect.ts"], root);
console.log("\nExit codes:", codes);
process.exitCode = Object.values(codes).some((c) => c !== 0) ? 1 : 0;
