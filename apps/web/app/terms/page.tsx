import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms for using Exit Interview: eligibility, acceptable use, AI-assisted answers, liability and governing law.",
};

export default function Terms() {
  return (
    <LegalPage
      path="/terms"
      title="Terms of Service"
      intro={
        <p>
          These terms are an agreement between you and {LEGAL.operator}. By using this website or the app at <code>/app</code>, you agree to them. If
          you don&apos;t agree, please don&apos;t use the service.
        </p>
      }
      sections={[
        {
          id: "service",
          title: "The service",
          body: (
            <>
              <p>
                Exit Interview lets you open a public GitHub repository, pick a line of code, and read why it exists, built from the repository&apos;s
                public history with a source for every sentence. It also shows which files were mostly written by people who no longer contribute.
              </p>
              <p>
                It is a free project, built by students for the Kiroween 2026 hackathon. It runs on a free hosting plan, so it may be slow to wake up, have
                limits on how much it can do, change, or stop. We don&apos;t promise any particular availability.
              </p>
            </>
          ),
        },
        {
          id: "eligibility",
          title: "Who can use it",
          body: (
            <p>
              You must be at least 18 years old. If you use Exit Interview for an organisation, you confirm you are allowed to accept these terms for it.
            </p>
          ),
        },
        {
          id: "use",
          title: "How you may use it",
          body: (
            <p>
              Use the service lawfully and in line with our <Link href="/acceptable-use">Acceptable Use Policy</Link>, which is part of these terms. In
              short: public repositories only, no abuse of the service or of GitHub, and no using what it shows to harass, profile or make decisions about
              people.
            </p>
          ),
        },
        {
          id: "content",
          title: "Code and history belong to their owners",
          body: (
            <>
              <p>
                The code, commits, pull requests, reviews and issues that Exit Interview shows belong to their authors and are available under the
                licences and terms their owners chose. We don&apos;t claim any rights in them. When you reuse what you see, follow the repository&apos;s
                licence and{" "}
                <a href="https://docs.github.com/en/site-policy/github-terms/github-terms-of-service" target="_blank" rel="noreferrer">
                  GitHub&apos;s terms
                </a>
                .
              </p>
              <p>
                If you believe something shown here infringes your rights, email <Mail subject="Content complaint" /> with the page, the content and why,
                and we will look at it promptly.
              </p>
            </>
          ),
        },
        {
          id: "answers",
          title: "Answers can be wrong",
          body: (
            <>
              <p>
                Answers are generated automatically from public history, sometimes with a language model. Each sentence must cite a source and unsupported
                sentences are removed, but answers can still be incomplete, out of date, or quote a source that was itself wrong. Check the linked sources
                before you rely on an answer, especially for security, safety, legal or business decisions.
              </p>
              <p>
                Labels such as &ldquo;inactive&rdquo;, &ldquo;one person&rdquo;, &ldquo;candidate reviewer&rdquo;, &ldquo;high priority&rdquo; and &ldquo;knowledge at risk&rdquo; describe commit activity in one
                repository and nothing else. They are not statements about anyone&apos;s employment, performance or conduct. See the{" "}
                <Link href="/ai">AI Disclosure</Link>.
              </p>
            </>
          ),
        },
        {
          id: "ours",
          title: "Our work and its licence",
          body: (
            <>
              <p>
                The Exit Interview source code is released under the{" "}
                <a href="https://opensource.org/license/mit" target="_blank" rel="noreferrer">
                  MIT licence
                </a>
                . The name, logo, the character Sam and the films and images on this site are ours. You may share screenshots of the site and the app,
                for example in articles, posts or talks.
              </p>
              <p>If you send us feedback or ideas, we may use them without owing you anything, and you keep any rights you had in them.</p>
            </>
          ),
        },
        {
          id: "third",
          title: "Other services",
          body: (
            <p>
              Exit Interview depends on GitHub, our host and, when switched on, a language-model provider. Their own terms apply to them, and we are not
              responsible for their availability or behaviour. Links to other websites are for convenience; we don&apos;t control those sites. See{" "}
              <Link href="/subprocessors">Service Providers</Link>.
            </p>
          ),
        },
        {
          id: "privacy",
          title: "Privacy",
          body: (
            <p>
              Our <Link href="/privacy">Privacy Policy</Link> explains what we process and your rights, including the rights of people whose public
              contributions appear in answers.
            </p>
          ),
        },
        {
          id: "disclaimer",
          title: "No warranty",
          body: (
            <p>
              The service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we make no promises about it,
              including that it is accurate, complete, uninterrupted, secure or fit for a particular purpose.
            </p>
          ),
        },
        {
          id: "liability",
          title: "Limitation of liability",
          body: (
            <>
              <p>
                To the extent the law allows, we are not liable for indirect or consequential loss, or for loss of profits, data, revenue or goodwill,
                arising from your use of the service. Our total liability for any claim relating to the service is limited to the greater of the amount you
                paid us for it in the 12 months before the claim (the service is free, so this is normally nothing) and ₹1,000.
              </p>
              <p>
                Nothing in these terms limits liability that cannot be limited by law, such as for fraud, or your rights as a consumer under the
                mandatory law of the country you live in.
              </p>
            </>
          ),
        },
        {
          id: "suspension",
          title: "Suspension and ending",
          body: (
            <p>
              We may limit or block access, for example if requests look automated or abusive, or if you break these terms. You can stop using the service
              at any time. Sections on ownership, warranty, liability and governing law continue to apply after you stop.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes",
          body: (
            <p>
              We may update these terms. We will change the effective date at the top of this page, and significant changes will apply only after they are
              published here. If you keep using the service after that, the new terms apply.
            </p>
          ),
        },
        {
          id: "law",
          title: "Governing law and disputes",
          body: (
            <p>
              These terms are governed by the laws of {LEGAL.country}, and the courts of {LEGAL.country} have jurisdiction, without affecting any
              mandatory consumer protection you have where you live. Before going to court, please email us. Most problems can be solved quickly.
            </p>
          ),
        },
        {
          id: "general",
          title: "General",
          body: (
            <p>
              If any part of these terms is found unenforceable, the rest still applies. If we don&apos;t enforce a right straight away, we haven&apos;t
              given it up. These terms, together with the policies they link to, are the whole agreement between you and us about the service.
            </p>
          ),
        },
        {
          id: "contact",
          title: "Contact",
          body: (
            <p>
              Email <Mail subject="Terms" />.
            </p>
          ),
        },
      ]}
    />
  );
}
