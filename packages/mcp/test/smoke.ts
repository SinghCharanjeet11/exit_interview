/**
 * MCP smoke test: start the server over stdio, list its tools and call each one against a
 * repository. Usage: npm run smoke -w packages/mcp [-- owner/repo]
 * Uses EXIT_INTERVIEW_CACHE_DIR when set, so an existing clone is reused.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";

const repo = process.argv[2] ?? "expressjs/cors";
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["--import", "tsx", path.join(import.meta.dirname, "..", "src", "server.ts")],
  env: { ...process.env } as Record<string, string>,
  stderr: "inherit",
});
const client = new Client({ name: "smoke", version: "0" });
await client.connect(transport);

const tools = (await client.listTools()).tools.map((t) => t.name).sort();
const want = ["check_change", "explain_line", "files_at_risk", "follow_up", "handover_note", "list_contributors", "trace_line"];
if (JSON.stringify(tools) !== JSON.stringify(want)) throw new Error(`tools: ${tools.join(", ")}`);

const checks: [string, Record<string, unknown>, RegExp[]][] = [
  ["explain_line", { repo, file: "lib/index.js", line: 20, endLine: 24 }, [/Why `lib\/index\.js:20-24`/, /evidence\.\*\*/, /What history can't tell/]],
  ["follow_up", { repo, file: "lib/index.js", line: 12, intent: "before" }, [/### What did the code look like before\?/, /Before commit [0-9a-f]{7}/, /\*\*Sources:\*\*/]],
  ["follow_up", { repo, file: "lib/index.js", line: 12, intent: "question", question: "Why 204 and not 200?" }, [/### Why 204 and not 200\?/, /History doesn't answer this directly|Nothing in the history/]],
  ["follow_up", { repo, file: "lib/index.js", line: 12, intent: "before", earlier: ["a", "b", "c", "d", "e"] }, [/Error: |Input validation error|too_big/i]],
  ["trace_line", { repo, file: "lib/index.js", line: 12 }, [/History of `lib\/index\.js:12`/]],
  ["files_at_risk", { repo, limit: 3 }, [/Candidate reviewer/, /Inactive means/]],
  ["list_contributors", { repo }, [/\(inactive\)/]],
  ["handover_note", { repo, person: "Troy Goode" }, [/# Handover note: Troy Goode/, /Who could take it over/]],
  ["check_change", { repo, pr: 35 }, [/High priority · Strong evidence/, /policy \d{4}-\d{2}-\d{2}/]],
  ["check_change", { repo, compare: "master...someone:x" }, [/Error: /]],
];
let failed = 0;
for (const [name, args, expected] of checks) {
  const res = (await client.callTool({ name, arguments: args })) as { content: { text: string }[] };
  const out = res.content.map((c) => c.text).join("\n");
  const missing = expected.filter((re) => !re.test(out));
  console.log(`${missing.length ? "FAIL" : "ok  "} ${name} ${JSON.stringify(args)}`);
  if (missing.length) {
    failed++;
    console.log(`  missing ${missing.join(", ")}\n${out.slice(0, 600)}`);
  }
}
await client.close();
process.exit(failed ? 1 : 0);
