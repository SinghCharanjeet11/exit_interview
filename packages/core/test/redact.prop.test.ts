import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { hasSecret, REDACTED, redactSecrets } from "../src/redact";

const alnum = (min: number, max = min) => fc.stringMatching(new RegExp(`^[A-Za-z0-9]{${min},${max}}$`));
const upper = (n: number) => fc.stringMatching(new RegExp(`^[A-Z0-9]{${n}}$`));

const secret = fc.oneof(
  alnum(36).map((s) => `ghp_${s}`),
  alnum(40, 60).map((s) => `github_pat_${s}`),
  upper(16).map((s) => `AKIA${s}`),
  alnum(32, 48).map((s) => `sk-${s}`),
  alnum(20, 30).map((s) => `xoxb-${s}`),
  fc.stringMatching(/^[0-9A-Za-z_-]{35}$/).map((s) => `AIza${s}`),
  fc.tuple(alnum(12), alnum(20), alnum(20)).map(([a, b, c]) => `eyJ${a}.${b}.${c}`),
  alnum(40, 80).map((s) => `-----BEGIN RSA PRIVATE KEY-----\n${s}\n-----END RSA PRIVATE KEY-----`),
);
const filler = fc.string({ maxLength: 40 }).map((s) => s.replace(/[A-Za-z0-9_-]/g, " "));

describe("redactSecrets (evidence trust Req 4.3)", () => {
  it("removes every generated secret, wherever it sits in the text", () => {
    fc.assert(
      fc.property(filler, secret, filler, (a, s, b) => {
        const out = redactSecrets(`${a} ${s} ${b}`);
        expect(out).not.toContain(s);
        expect(out).toContain(REDACTED);
        expect(hasSecret(out)).toBe(false);
      }),
    );
  });

  it("is idempotent", () => {
    fc.assert(
      fc.property(filler, secret, (a, s) => {
        const once = redactSecrets(`${a}${s}`);
        expect(redactSecrets(once)).toBe(once);
      }),
    );
  });

  it("leaves ordinary text alone", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (t) => {
        if (hasSecret(t) || /pass|secret|token|key/i.test(t)) return;
        expect(redactSecrets(t)).toBe(t);
      }),
    );
  });

  it("keeps the name of an assignment and hides the value", () => {
    expect(redactSecrets('const password = "hunter2hunter2";')).toBe('const password = "[redacted]";');
    expect(redactSecrets("API_KEY=abcdef123456")).toBe("API_KEY=[redacted]");
    expect(redactSecrets("git clone https://bot:s3cretpass@github.com/acme/api")).toBe("git clone https://bot:[redacted]@github.com/acme/api");
  });

  it("does not touch commit-style prose", () => {
    const t = 'Retry upstream calls three times\n\nThe payments gateway drops 1 in 50 requests. Fixes #7. See "token bucket" notes.';
    expect(redactSecrets(t)).toBe(t);
  });
});
