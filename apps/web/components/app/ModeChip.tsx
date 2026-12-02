"use client";

import { useEffect, useState } from "react";

interface StatusResponse {
  model: { configured: boolean; name: string | null };
  github: { token: boolean };
}

/**
 * A small, quiet indicator of the answer mode shown in the app top bar.
 * Requirements 2.1–2.4:
 *   - Shows "Model answers · <model name>" or "Quote-only answers".
 *   - Has a tooltip and an accessible name.
 *   - Hides silently if the status request fails.
 *   - Follows the graphite/amber design tokens.
 */
export default function ModeChip() {
  const [status, setStatus] = useState<StatusResponse | null>(null);

  useEffect(() => {
    // Req 2.3: hide on error — never show an error state.
    fetch("/api/status")
      .then((res) => (res.ok ? (res.json() as Promise<StatusResponse>) : Promise.reject()))
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  // Req 2.3: hide if the request failed or is still pending.
  if (!status) return null;

  const label = status.model.configured
    ? `Model answers · ${status.model.name}`
    : "Quote-only answers";

  const tooltip = status.model.configured
    ? `Answers are written by the language model ${status.model.name} and verified against the evidence.`
    : "Answers are built directly from verbatim quotes in the commit, pull-request, and issue history — no language model is involved.";

  return (
    <span
      className="mode-chip"
      title={tooltip}
      aria-label={tooltip}
      role="status"
    >
      {status.model.configured && (
        // Amber dot for model mode — amber always means "this answer, understood".
        <span className="mode-chip-dot" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}
