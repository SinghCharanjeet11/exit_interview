import type { Metadata } from "next";
import LegalPage, { Mail } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "Exit Interview's accessibility target, what we have done, known gaps and how to tell us about a problem.",
};

export default function Accessibility() {
  return (
    <LegalPage
      path="/accessibility"
      title="Accessibility"
      intro={<p>We want everyone who reads code to be able to use Exit Interview, including people who use a keyboard, a screen reader or zoom.</p>}
      sections={[
        {
          id: "target",
          title: "Our target",
          body: (
            <p>
              We aim to meet the{" "}
              <a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noreferrer">
                Web Content Accessibility Guidelines (WCAG) 2.2
              </a>{" "}
              at level AA. We have checked the site ourselves with a keyboard, browser zoom, a narrow phone layout and reduced-motion settings. It has not
              been audited by an independent expert.
            </p>
          ),
        },
        {
          id: "done",
          title: "What we have done",
          body: (
            <ul>
              <li>
                The app works from the keyboard: <kbd>/</kbd> jumps to file search, <kbd>↑</kbd> and <kbd>↓</kbd> move through lines of code, and{" "}
                <kbd>Enter</kbd> asks about a line.
              </li>
              <li>Every interactive element has a visible focus outline.</li>
              <li>With &ldquo;reduce motion&rdquo; turned on, films don&apos;t play and still images are shown instead.</li>
              <li>Text and controls are designed for strong contrast on a dark background, and pages reflow to a single column on phone-sized screens without sideways scrolling.</li>
              <li>Images and films have text descriptions. The films have no sound, so they need no captions.</li>
              <li>Progress and results are announced to screen readers as they change.</li>
            </ul>
          ),
        },
        {
          id: "gaps",
          title: "Known gaps",
          body: (
            <ul>
              <li>Very long source files can be slow to move through with a screen reader, because each line is a separate control.</li>
              <li>The animated commit deck in the &ldquo;Try it&rdquo; demo is decorative; the same information is in the text beside it.</li>
            </ul>
          ),
        },
        {
          id: "feedback",
          title: "Tell us about a problem",
          body: (
            <p>
              If something is hard to use, email <Mail subject="Accessibility" /> with the page and what happened. We will reply within 7 days and tell
              you how we will fix it.
            </p>
          ),
        },
      ]}
    />
  );
}
