import type { Metadata } from "next";
import LegalPage, { Mail } from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Service Providers",
  description: "The companies that help run Exit Interview, what each receives, and where.",
};

const ROWS = [
  {
    who: LEGAL.host.name,
    role: "Hosts the website and app",
    gets: "Every request to the site: IP address, user agent, the page or repository requested; our temporary cache and error logs",
    where: "United States company; servers in the region the service is deployed to",
    link: LEGAL.host.url,
  },
  {
    who: "GitHub, Inc.",
    role: "Source of the public repositories and their pull requests, reviews and issues",
    gets: "Our server's requests for public data: repository names, commit IDs and issue numbers. Not your IP address.",
    where: "United States",
    link: "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
  },
  {
    who: "Google LLC",
    role: `Language model for writing answers, only when switched on (${LEGAL.model.name})`,
    gets: "The numbered public evidence for one question, including contributor usernames, and your question",
    where: "United States; may be processed wherever Google has facilities",
    link: LEGAL.model.terms,
  },
];

export default function Subprocessors() {
  return (
    <LegalPage
      path="/subprocessors"
      title="Service Providers"
      intro={
        <p>
          These are the only companies that receive data when you use Exit Interview. We don&apos;t use analytics, advertising, error-tracking or
          email-marketing services.
        </p>
      }
      sections={[
        {
          id: "list",
          title: "Current providers",
          body: (
            <div className="legal-table" role="region" tabIndex={0} data-scroll-region aria-label="Service providers table">
              <table>
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>What they do for us</th>
                    <th>What they receive</th>
                    <th>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((r) => (
                    <tr key={r.who}>
                      <td>
                        <a href={r.link} target="_blank" rel="noreferrer">
                          {r.who}
                        </a>
                      </td>
                      <td>{r.role}</td>
                      <td>{r.gets}</td>
                      <td>{r.where}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        {
          id: "not",
          title: "Used to build the site, not to run it",
          body: (
            <p>
              Google Flow was used once, by the team, to create the images and films of Sam. It receives nothing from visitors. Fonts are self-hosted.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes",
          body: (
            <p>
              We will update this page before adding a provider that receives personal data. To be told about changes, or to object, email{" "}
              <Mail subject="Service providers" />.
            </p>
          ),
        },
      ]}
    />
  );
}
