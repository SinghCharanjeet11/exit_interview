"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Mark } from "@/components/site/Hero";

const LINKS = [
  { id: "top", label: "Home" },
  { id: "demo", label: "Demo" },
  { id: "how", label: "How it works" },
  { id: "risk", label: "Knowledge at risk" },
  { id: "kiro", label: "Kiro" },
] as const;
type Id = (typeof LINKS)[number]["id"];

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The site navigation: fixed while you scroll, solid once you leave the top, with a pill that
 * slides to the section you are in. Below 1100px the links move into a menu.
 */
export default function SiteNav() {
  const [active, setActive] = useState<Id>("top");
  const [scrolled, setScrolled] = useState(false);
  const pill = useRef<HTMLSpanElement>(null);
  const links = useRef(new Map<Id, HTMLAnchorElement>());
  const progress = useRef<HTMLSpanElement>(null);
  const navigating = useRef<Id | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // The menu closes on Escape, and when the window grows back to the desktop layout.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    const wide = window.matchMedia("(min-width: 1101px)");
    const onWide = () => wide.matches && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [menuOpen]);

  // Glass after the top, and the green progress line under the bar.
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The active link is the last section whose top has passed the middle of the screen, so
  // sections without a link of their own keep the one above them lit, and jumps stay correct.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (navigating.current) return;
      const mid = window.innerHeight / 2;
      let current: Id = "top";
      for (const l of LINKS) {
        if (l.id === "top") continue;
        const el = document.getElementById(l.id);
        if (el && el.getBoundingClientRect().top <= mid) current = l.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Slide the pill under the active link.
  const placePill = useCallback(() => {
    const a = links.current.get(active);
    const p = pill.current;
    if (!a || !p) return;
    p.style.width = `${a.offsetWidth}px`;
    p.style.transform = `translateX(${a.offsetLeft}px)`;
  }, [active]);
  useLayoutEffect(placePill, [placePill]);
  useEffect(() => {
    window.addEventListener("resize", placePill);
    document.fonts?.ready.then(placePill).catch(() => undefined);
    return () => window.removeEventListener("resize", placePill);
  }, [placePill]);

  /** Glide to a section. Works for any in-page link. */
  const navigateTo = useCallback((id: string) => {
    const target = id === "top" ? document.querySelector<HTMLElement>(".hero") : document.getElementById(id);
    if (!target) return false;
    if (LINKS.some((l) => l.id === id)) setActive(id as Id);
    navigating.current = id as Id;
    const top = id === "top" ? 0 : target.getBoundingClientRect().top + window.scrollY - 72;
    const reduced = still();
    const distance = Math.abs(top - window.scrollY);
    // Pinned sections change height while the page glides past them, so the target can move.
    // When the scroll has really ended, settle exactly under the bar.
    if (id !== "top") {
      const settle = () => {
        const off = target.getBoundingClientRect().top - 72;
        if (Math.abs(off) > 8) window.scrollBy({ top: off, behavior: "auto" });
      };
      window.addEventListener("scrollend", settle, { once: true });
    }
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);

    const arrive = () => {
      navigating.current = null;
    };
    if (reduced) {
      arrive();
      return true;
    }
    // Arrive when the glide ends; fall back to a timer where scrollend is not supported.
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.removeEventListener("scrollend", finish);
      arrive();
    };
    window.addEventListener("scrollend", finish, { once: true });
    setTimeout(finish, Math.min(1400, 300 + distance / 6));
    return true;
  }, []);

  // Every in-page link on the page (nav, footer, buttons) gets the same glide and arrival.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href")!.slice(1) || "top";
      setMenuOpen(false);
      if (navigateTo(id)) e.preventDefault();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigateTo]);

  return (
    <header className={`nav${scrolled ? " is-scrolled" : ""}`}>
      <a href="#top" className="wordmark" aria-label="Exit Interview, back to top">
        <Mark size={30} />
        Exit Interview
      </a>
      <nav className="pill-nav glass" aria-label="Main">
        <span className="pill-nav-pill" ref={pill} aria-hidden />
        {LINKS.map((l) => (
          <a
            key={l.id}
            href={l.id === "top" ? "#top" : `#${l.id}`}
            ref={(el) => {
              if (el) links.current.set(l.id, el);
              else links.current.delete(l.id);
            }}
            className={active === l.id ? "is-on" : undefined}
            aria-current={active === l.id ? "true" : undefined}
          >
            {l.label}
          </a>
        ))}
      </nav>
      <div className="nav-end">
        <Link href="/app" className="nav-cta">
          Open the app
        </Link>
        <button
          ref={menuButton}
          type="button"
          className="menu-btn"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span aria-hidden className={`menu-icon${menuOpen ? " is-open" : ""}`}>
            <i />
            <i />
          </span>
        </button>
      </div>
      <nav id="mobile-menu" className={`mobile-menu${menuOpen ? " is-open" : ""}`} aria-label="Main" hidden={!menuOpen}>
        {LINKS.map((l) => (
          <a key={l.id} href={l.id === "top" ? "#top" : `#${l.id}`} aria-current={active === l.id ? "true" : undefined}>
            {l.label}
          </a>
        ))}
        <a href="#faq">Questions</a>
        <Link href="/app" className="btn mobile-menu-cta" onClick={() => setMenuOpen(false)}>
          Open the app
        </Link>
      </nav>
      <span className="nav-progress" ref={progress} aria-hidden />
    </header>
  );
}
