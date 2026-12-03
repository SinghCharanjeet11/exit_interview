"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { openHref, planOpen } from "@/lib/open-link";

/**
 * Github-deep-link spec, Req 2: /open?url=<GitHub link> and /github.com/<path>. The "#L12" part
 * of a link never reaches a server, so the address is read here, in the browser, and checked
 * with the same strict parser before the app opens it.
 */
export default function OpenRedirect({ fromPath = false }: { fromPath?: boolean }) {
  const router = useRouter();
  const [bad, setBad] = useState<string | null>(null);
  useEffect(() => {
    const loc = window.location;
    let target: string | null = null;
    if (fromPath) {
      target = `https://github.com${loc.pathname.replace(/^\/github\.com/i, "")}${loc.search}${loc.hash}`;
    } else {
      const url = new URLSearchParams(loc.search).get("url");
      // An unencoded link's "#L12" lands on this page's own hash.
      if (url) target = url.includes("#") ? url : `${url}${loc.hash}`;
    }
    if (!target) return;
    if (planOpen(target)) router.replace(openHref(target));
    else setBad(target);
  }, [fromPath, router]);
  if (!bad) return null;
  return (
    <p className="open-bad" role="alert">
      That isn&apos;t a link to a public github.com repository, file, pull request or comparison, so nothing was opened.
    </p>
  );
}
