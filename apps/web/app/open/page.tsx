import type { Metadata } from "next";
import { Suspense } from "react";
import LegalPage from "@/components/legal/LegalPage";
import Bookmarklet from "@/components/open/Bookmarklet";
import OpenRedirect from "@/components/open/OpenRedirect";

export const metadata: Metadata = {
  title: "Open from GitHub",
  description: "Open any GitHub file, line, pull request or comparison in Exit Interview straight from github.com.",
};

export default function OpenPage() {
  return (
    <>
      <Suspense>
        <OpenRedirect />
      </Suspense>
      <LegalPage
        path="/open"
        title="Open from GitHub"
        intro={
          <p>
            You don&apos;t need to copy anything into the app. Any public github.com link to a repository, a file, a line or range of lines, a pull
            request or a comparison opens in the right place.
          </p>
        }
        sections={[
          {
            id: "prefix",
            title: "Put our address in front",
            body: (
              <>
                <p>Take a GitHub address and put this site&apos;s address in front of it:</p>
                <p>
                  <code>github.com/expressjs/cors/blob/master/lib/index.js#L12</code>
                  <br />
                  becomes <code>exit-interview…/github.com/expressjs/cors/blob/master/lib/index.js#L12</code>
                </p>
                <p>A file link with <code>#L12-L20</code> opens those lines as one question.</p>
              </>
            ),
          },
          {
            id: "bookmarklet",
            title: "Use the bookmarklet",
            body: (
              <>
                <p>Drag this to your bookmarks bar, then click it on any GitHub page:</p>
                <p>
                  <Bookmarklet />
                </p>
                <p>It only sends the address of the page you are on. It reads nothing else from GitHub and needs no permission.</p>
              </>
            ),
          },
          {
            id: "paste",
            title: "Paste the link",
            body: (
              <p>
                Paste any GitHub link into the box on the app&apos;s start screen or into &ldquo;Open another repository&rdquo;. Pull request and compare links
                open in Before you merge.
              </p>
            ),
          },
          {
            id: "limits",
            title: "What doesn't work yet",
            body: (
              <ul>
                <li>Private repositories, GitLab and other hosts.</li>
                <li>Comparisons between forks (<code>owner:branch</code>).</li>
                <li>
                  Files on other branches open as they are on the default branch. The app tells you when line numbers might differ.
                </li>
              </ul>
            ),
          },
        ]}
      />
    </>
  );
}
