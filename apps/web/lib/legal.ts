/**
 * Facts the legal pages depend on. Change them here, and every page follows.
 * Before deploying: replace `email` with the team's real inbox. The `.example` domain is
 * reserved and never delivers, so a forgotten placeholder can't send mail to a stranger.
 */
export const LEGAL = {
  product: "Exit Interview",
  operator: "the Exit Interview team, a group of students based in India",
  operatorShort: "the Exit Interview team",
  email: "team@exit-interview.example",
  country: "India",
  effective: "13 November 2026",
  host: { name: "Render Services, Inc.", url: "https://render.com/privacy" },
  model: {
    name: "Google Gemini API (unpaid tier)",
    terms: "https://ai.google.dev/gemini-api/terms",
    privacy: "https://policies.google.com/privacy",
  },
  historyKey: "exit-interview:history",
} as const;

export const LEGAL_PAGES = [
  { href: "/privacy", title: "Privacy Policy", blurb: "What we process, why, for how long, and your rights." },
  { href: "/terms", title: "Terms of Service", blurb: "The rules for using Exit Interview." },
  { href: "/acceptable-use", title: "Acceptable Use Policy", blurb: "What you may and may not use it for." },
  { href: "/cookies", title: "Cookies and Storage", blurb: "No cookies. One item in your browser, and how to clear it." },
  { href: "/ai", title: "AI Disclosure", blurb: "How answers are made and checked, and what is AI-generated." },
  { href: "/subprocessors", title: "Service Providers", blurb: "Who helps run the service and what they receive." },
  { href: "/security", title: "Security", blurb: "How to report a vulnerability." },
  { href: "/accessibility", title: "Accessibility", blurb: "Our target, known gaps, and how to tell us." },
  { href: "/licenses", title: "Licences and Credits", blurb: "Open-source software and media we use." },
] as const;
