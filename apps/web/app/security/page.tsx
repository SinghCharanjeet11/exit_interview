import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Security",
  description: "How to report a security vulnerability in Exit Interview, and how we respond.",
};

export default function Security() {
  return (
    <LegalPage
      path="/security"
      title="Security"
      intro={
        <p>
          If you think you&apos;ve found a security problem in Exit Interview, please tell us privately first. We are a small student team and will do
          our best to respond quickly and fairly.
        </p>
      }
      sections={[
        {
          id: "report",
          title: "How to report",
          body: (
            <>
              <p>
                Email <Mail subject="Security report" /> with what you found, the steps to reproduce it, and the impact you expect. Please don&apos;t open a
                public issue for a vulnerability.
              </p>
              <p>
                Our contact details are also published in machine-readable form at{" "}
                <a href="/.well-known/security.txt">/.well-known/security.txt</a>.
              </p>
            </>
          ),
        },
        {
          id: "rules",
          title: "Please",
          body: (
            <ul>
              <li>Test only against your own requests, and don&apos;t access, change or delete data that isn&apos;t yours.</li>
              <li>Don&apos;t run denial-of-service tests, high-volume scans or social-engineering attempts.</li>
              <li>Give us a reasonable time to fix the issue (we aim for 90 days) before telling anyone else.</li>
            </ul>
          ),
        },
        {
          id: "scope",
          title: "In and out of scope",
          body: (
            <>
              <p>
                <b>In scope:</b> this website, the app at <code>/app</code> and its API routes, and the Exit Interview source code, including the MCP
                server. Of particular interest: path traversal or command injection through repository names or file paths, exposure of contributor email
                addresses, and ways to make an answer cite sources it did not use.
              </p>
              <p>
                <b>Out of scope:</b> the rate limits and cold starts of our free hosting plan, findings that need a compromised device, and issues in
                GitHub, Google or our host, which you should report to them.
              </p>
            </>
          ),
        },
        {
          id: "promise",
          title: "Our promise",
          body: (
            <p>
              We will acknowledge your report within 7 days, keep you updated, and credit you once it is fixed if you want us to. We won&apos;t take legal
              action against research done in good faith under this policy and our <Link href="/acceptable-use">Acceptable Use Policy</Link>. We
              can&apos;t offer paid bounties.
            </p>
          ),
        },
      ]}
    />
  );
}
