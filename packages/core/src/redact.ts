/**
 * Evidence trust spec, Req 4.3: secrets never reach a model, a pull request comment or the screen.
 * Pure and idempotent; property-tested in redact.prop.test.ts.
 */
export const REDACTED = "[redacted]";

/** Patterns for credentials that turn up in commit messages, issues and code. */
export const SECRET_PATTERNS: RegExp[] = [
  // PEM private keys, whole block.
  /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z]+ )*PRIVATE KEY-----|$)/g,
  // GitHub tokens.
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/g,
  // AWS access key ids.
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  // OpenAI-style and other "sk-" keys. Keys may end in "-" or "_", so no trailing \b.
  /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}/g,
  // Slack tokens.
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,
  // Google API keys.
  /\bAIza[0-9A-Za-z_-]{35}/g,
  // JSON Web Tokens.
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
  // Credentials inside URLs: scheme://user:password@host
  /(?<=[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:)[^\s@/]{3,}(?=@)/gi,
];

/** `password = "…"`, `api_key: '…'`, `TOKEN=…`: keep the name, hide the value. */
const ASSIGNMENT =
  /((?:pass(?:word|wd)?|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|client[_-]?secret|auth[_-]?token)["']?\s*[:=]\s*)(["']?)([^\s"'`,;]{6,})\2/gi;

export function redactSecrets(text: string): string {
  if (!text) return text;
  let out = text;
  for (const re of SECRET_PATTERNS) out = out.replace(re, REDACTED);
  out = out.replace(ASSIGNMENT, (_m, name: string, q: string, value: string) => (value === REDACTED ? _m : `${name}${q}${REDACTED}${q}`));
  return out;
}

/** True when the text still contains something that looks like a secret. */
export function hasSecret(text: string): boolean {
  return SECRET_PATTERNS.some((re) => {
    re.lastIndex = 0;
    const hit = re.test(text);
    re.lastIndex = 0;
    return hit;
  });
}
