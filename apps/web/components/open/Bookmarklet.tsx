"use client";

import { useEffect, useRef } from "react";

/** A link to drag to the bookmarks bar. React refuses javascript: hrefs, so it is set after mounting. */
export default function Bookmarklet() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const origin = window.location.origin;
    ref.current?.setAttribute("href", `javascript:void(location.href=${JSON.stringify(`${origin}/open?url=`)}+encodeURIComponent(location.href))`);
  }, []);
  return (
    <a ref={ref} className="bookmarklet" href="#bookmarklet" onClick={(e) => e.preventDefault()} draggable>
      Explain on Exit Interview
    </a>
  );
}
