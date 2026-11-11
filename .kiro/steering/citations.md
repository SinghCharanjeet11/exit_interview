---
inclusion: fileMatch
fileMatchPattern: "packages/core/src/{prompt,verify,seance,evidence}.ts"
---

# Citation rules (the ghost cannot lie)

These rules are the heart of the product. Apply them to any code that builds prompts,
parses model output, or shows answers.

1. The model answers as JSON: `{ "sentences": [{ "text": string, "cites": string[] }] }`.
2. A sentence is **supported** only if it cites at least one evidence id that exists in
   the bundle sent with the prompt.
3. Unsupported sentences are removed, never shown with a warning.
4. Citation ids that do not exist in the bundle are stripped.
5. If no supported sentence remains, the answer is the silent answer:
   `"The spirits are silent. No commit, review or issue explains this line."`
6. The model may speak in the first person as "the commit history of <author>", but
   the UI must label the answer as an AI summary of public history.
7. Never put text in a sentence that the model invented as a quote. Quotes must be
   substrings of an evidence item's text.
8. Verification must be idempotent: verifying an already verified answer changes nothing.

When you change `verify.ts`, keep the property-based tests in
`packages/core/test/verify.prop.test.ts` passing and add a property for any new rule.
