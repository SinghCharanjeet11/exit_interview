import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Acceptable Use Policy",
  description: "What you may and may not use Exit Interview for.",
};

export default function AcceptableUse() {
  return (
    <LegalPage
      path="/acceptable-use"
      title="Acceptable Use Policy"
      intro={
        <p>
          Exit Interview is for understanding code. This policy is part of our <Link href="/terms">Terms of Service</Link>. It also reflects{" "}
          <a href="https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies" target="_blank" rel="noreferrer">
            GitHub&apos;s Acceptable Use Policies
          </a>
          , which apply to the information we read from GitHub.
        </p>
      }
      sections={[
        {
          id: "ok",
          title: "Good uses",
          body: (
            <ul>
              <li>Understanding why code you work with, maintain or depend on is written the way it is.</li>
              <li>Onboarding onto a codebase, reviewing a change, or writing a handover note.</li>
              <li>Finding files whose knowledge sits with one person, so a team can share it before it is lost.</li>
              <li>Teaching, research and writing about software, with credit to the original authors.</li>
            </ul>
          ),
        },
        {
          id: "people",
          title: "Respect the people in the history",
          body: (
            <>
              <p>Don&apos;t use Exit Interview, or what it shows, to:</p>
              <ul>
                <li>harass, shame, threaten or stalk anyone, or reveal personal details about them;</li>
                <li>build lists or profiles of contributors for recruiting, marketing, sales or spam, or sell or hand over their personal information;</li>
                <li>make or support decisions about a person&apos;s employment, pay, performance or reputation;</li>
                <li>contact people who have asked not to be contacted.</li>
              </ul>
              <p>
                &ldquo;Inactive&rdquo; only means a person has not committed to that repository recently. It is not evidence of anything else.
              </p>
            </>
          ),
        },
        {
          id: "service",
          title: "Respect the service and GitHub",
          body: (
            <ul>
              <li>Use it for public repositories only. Don&apos;t submit credentials, tokens or private links.</li>
              <li>
                Don&apos;t send automated or bulk requests, scrape the app or its API, or use it to download GitHub data in bulk. It runs on a free plan and
                shares GitHub&apos;s rate limits.
              </li>
              <li>Don&apos;t try to get around limits, blocks or the citation checks.</li>
              <li>
                Don&apos;t probe, scan or attack the service, except as our <Link href="/security">security policy</Link> allows.
              </li>
              <li>Don&apos;t use the service to break the law or anyone&apos;s rights, including software licences.</li>
            </ul>
          ),
        },
        {
          id: "honest",
          title: "Be honest about answers",
          body: (
            <p>
              When you share an answer, keep its citations and don&apos;t present it as something a person said or wrote if it wasn&apos;t. Answers may be
              written by a language model; say so where it matters.
            </p>
          ),
        },
        {
          id: "enforce",
          title: "Reporting and enforcement",
          body: (
            <p>
              Report misuse to <Mail subject="Misuse report" />. We may limit, block or remove access that breaks this policy, and we may report unlawful
              activity to the authorities.
            </p>
          ),
        },
      ]}
    />
  );
}
