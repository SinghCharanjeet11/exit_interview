"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Mark";

const LINKS = [
  { href: "#story", label: "Sam's story" },
  { href: "#try", label: "Try it" },
  { href: "#guard", label: "Before you merge" },
  { href: "#trust", label: "Why trust it" },
  { href: "#kiro", label: "In Kiro" },
  { href: "#faq", label: "Questions" },
];

/** Fixed bar: transparent over the hero, solid once you scroll. Links fold into a menu on small screens. */
export default function Nav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`nav${solid || open ? " is-solid" : ""}`}>
      <div className="nav-inner">
        <a href="#top" className="brand" aria-label="Exit Interview, back to top">
          <Mark size={24} />
          <span>Exit Interview</span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav-end">
          <Link href="/app" className="btn btn-amber btn-sm">
            Open the app
          </Link>
          <button type="button" className="nav-menu" aria-expanded={open} aria-controls="nav-sheet" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            <span />
            <span />
          </button>
        </div>
      </div>
      {open && (
        <nav id="nav-sheet" className="nav-sheet" aria-label="Sections">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
