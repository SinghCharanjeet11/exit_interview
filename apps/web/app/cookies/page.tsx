import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Cookies and Storage",
  description: "Exit Interview sets no cookies. One item is kept in your browser, and here is how to clear it.",
};

export default function Cookies() {
  return (
    <LegalPage
      path="/cookies"
      title="Cookies and Storage"
      intro={
        <p>
          Exit Interview sets <b>no cookies</b> and uses no analytics, advertising or tracking. That is why there is no cookie banner. This page lists
          the one thing the site keeps in your browser.
        </p>
      }
      sections={[
        {
          id: "stored",
          title: "What is stored on your device",
          body: (
            <div className="legal-table" role="region" tabIndex={0} data-scroll-region aria-label="Cookies and storage table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>What it holds</th>
                    <th>Why</th>
                    <th>How long</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>{LEGAL.historyKey}</code>
                    </td>
                    <td>Local storage</td>
                    <td>Names of up to 100 repositories you opened, and when</td>
                    <td>Shows your history so you can reopen a repository in one click</td>
                    <td>Until you clear it</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ),
        },
        {
          id: "why",
          title: "Why there is no consent banner",
          body: (
            <p>
              The history is created only when you open a repository, is shown to you on the start screen and in the repository switcher, and is read only
              by your own browser. It is never sent to our server or anyone else. It exists to provide a feature you use directly, and you can remove it at
              any time.
            </p>
          ),
        },
        {
          id: "clear",
          title: "How to clear it",
          body: (
            <ul>
              <li>
                In the app, use <b>×</b> next to a repository to remove it, or <b>Clear</b> to remove your whole history.
              </li>
              <li>Or clear this site&apos;s data in your browser&apos;s settings. The app works the same without it.</li>
            </ul>
          ),
        },
        {
          id: "third",
          title: "Nothing from third parties",
          body: (
            <p>
              Fonts, images and films are served from our own site, so loading a page doesn&apos;t contact Google Fonts, video platforms or other third
              parties. Links to GitHub take you to GitHub, which has its own cookie policy.
            </p>
          ),
        },
        {
          id: "changes",
          title: "If this changes",
          body: (
            <p>If we ever add cookies or analytics, we will update this page first and ask for consent where the law requires it.</p>
          ),
        },
      ]}
    />
  );
}
