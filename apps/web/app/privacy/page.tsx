import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Exit Interview processes, why, for how long, who receives it, and your rights.",
};

export default function Privacy() {
  return (
    <LegalPage
      path="/privacy"
      title="Privacy Policy"
      intro={
        <>
          <p>
            Exit Interview explains why lines of code exist, using the public history of GitHub repositories. You don&apos;t need an account, we set no
            cookies and we run no analytics. This policy explains the little we do process, including information about the people whose public
            commits, reviews and issues appear in answers.
          </p>
          <p className="legal-tldr">
            <b>In short:</b> we process the repository names you type and the public history of those repositories, to answer your question. We keep a
            temporary cache on the server, your history stays in your browser, and we never sell anything.
          </p>
        </>
      }
      sections={[
        {
          id: "who",
          title: "Who we are",
          body: (
            <>
              <p>
                {LEGAL.product} is run by {LEGAL.operator} (&ldquo;we&rdquo;, &ldquo;us&rdquo;). We decide why and how the data described here is
                processed, so we are its controller (in Indian law, its data fiduciary). Contact us at <Mail subject="Privacy" />.
              </p>
              <p>
                This policy covers this website and the web app at <code>/app</code>. If you run Exit Interview yourself, for example as an MCP server inside
                Kiro or from the source code, it runs on your own machine and sends us nothing.
              </p>
            </>
          ),
        },
        {
          id: "use",
          title: "What we process when you use the site",
          body: (
            <>
              <ul>
                <li>
                  <b>Repository names and line numbers you ask about.</b> Our server uses them to download the repository&apos;s public history from GitHub
                  and to answer the question.
                </li>
                <li>
                  <b>Questions you type</b> in the follow-up box, when that box is available. They are used for that one answer.
                </li>
                <li>
                  <b>Technical request data.</b> Like any website, our host receives your IP address, browser user agent and the time of each request in
                  order to deliver the page. Our own code does not store these. It logs only unexpected errors, which may include the repository name
                  involved.
                </li>
              </ul>
              <p>
                We don&apos;t ask for your name or email, there are no accounts, and we use no cookies, advertising, analytics or tracking pixels.
              </p>
            </>
          ),
        },
        {
          id: "contributors",
          title: "People who appear in answers",
          body: (
            <>
              <p>
                Answers are built from public GitHub history, so they can include information about the people who wrote the code. If you contributed to a
                public repository, this section is for you.
              </p>
              <ul>
                <li>
                  <b>What:</b> your name as recorded in git commits, your GitHub username, the dates, titles and text of your public commits, pull
                  requests, reviews and issues, and simple counts derived from them (such as how many lines you added and when you last committed).
                </li>
                <li>
                  <b>Email addresses</b> recorded in git commits are read on our server so that contributions can be grouped by person. They are never sent
                  to your browser or anyone else&apos;s, and never shown.
                </li>
                <li>
                  <b>&ldquo;Inactive&rdquo; and &ldquo;knowledge at risk&rdquo;</b> are calculated only from commit dates: someone counts as inactive when
                  their last commit is more than 180 days older than the repository&apos;s newest commit. They say nothing about employment, performance or
                  anything outside the repository.
                </li>
                <li>
                  <b>Source:</b> the public repository and GitHub&apos;s public API. We don&apos;t combine it with any other source.
                </li>
                <li>
                  <b>Why:</b> to explain why a piece of public code exists and who can be asked about it. Showing the author of a line, quoted in context
                  and linked to the original, is how the explanation can be checked.
                </li>
                <li>
                  <b>Legal basis:</b> for people protected by the EU or UK GDPR, our legitimate interest in explaining public source code (Article 6(1)(f)).
                  We think this interest is not overridden by yours because we only use information you published on a public platform for
                  collaboration, we show it in the same context, we don&apos;t build profiles beyond one repository, we keep it only in a temporary cache,
                  and you can opt out. Under India&apos;s Digital Personal Data Protection Act, personal data that a person has made publicly available
                  themselves is largely outside the Act, but we offer the same rights anyway.
                </li>
              </ul>
              <h3>How to opt out</h3>
              <ul>
                <li>
                  <b>For a whole repository you maintain:</b> add a <code>.exitinterview-ignore</code> file to its root with one name, email address or
                  GitHub username per line. Those people are left out of evidence and answers.
                </li>
                <li>
                  <b>For yourself:</b> email <Mail subject="Opt-out request" /> with your GitHub username and the repositories concerned. We will add you to
                  our own exclusion list and clear any cached copy, usually within 30 days.
                </li>
              </ul>
              <p>
                Your contributions remain public on GitHub whatever we do. To change or remove them there, use GitHub&apos;s own tools or contact the
                repository&apos;s maintainers.
              </p>
            </>
          ),
        },
        {
          id: "model",
          title: "When a language model writes the answer",
          body: (
            <>
              <p>
                Answers can be built in two ways. Without a language model, they quote the history word for word. When a language model is switched on, the
                numbered evidence for one question (public commit messages, pull requests, reviews, issues and the usernames attached to them) plus your
                question is sent to the model provider, and its reply is checked sentence by sentence before you see it. Each answer says which way it was
                made.
              </p>
              <p>
                The same applies to follow-up questions under an answer. When a model is switched on, a question you type is sent with the evidence
                for those lines and the questions asked earlier in the same conversation, at most five in all. The four suggested follow-ups never use
                a model. We don&apos;t store follow-up questions or replies; they disappear when you pick another line or close the page.
              </p>
              <p>
                Our model provider is the <b>{LEGAL.model.name}</b>. On this tier, Google may use the content it receives to improve its products, and
                human reviewers may read it after it has been disconnected from our account. Because of this, please don&apos;t type personal or
                confidential information into the question box. See{" "}
                <a href={LEGAL.model.terms} target="_blank" rel="noreferrer">
                  Google&apos;s Gemini API terms
                </a>{" "}
                and{" "}
                <a href={LEGAL.model.privacy} target="_blank" rel="noreferrer">
                  privacy policy
                </a>
                . We will update this section if we move to a paid tier, where Google doesn&apos;t use the content to improve its products.
              </p>
            </>
          ),
        },
        {
          id: "browser",
          title: "What stays in your browser",
          body: (
            <p>
              The app remembers which repositories you opened, so you can return to them. The list (the repository name and when you opened it, up to 100
              entries) is kept in your browser&apos;s local storage under <code>{LEGAL.historyKey}</code>. It never leaves your device and we can&apos;t see
              it. Remove entries with × or clear the list with <b>Clear</b> in the app, or clear this site&apos;s data in your browser. See{" "}
              <Link href="/cookies">Cookies and Storage</Link>.
            </p>
          ),
        },
        {
          id: "feedback",
          title: "Feedback on warnings",
          body: (
            <>
              <p>
                Under each Before you merge warning you can mark it useful, noisy, incorrect or missing context. When you click, we store exactly one line
                with: the time, the repository name, the pull request number or comparison, the commit the warning is about, the version of the rules,
                and your choice. Nothing else: not your address, not your browser, not any code, not who you are.
              </p>
              <p>
                We use it only to measure whether the rules warn about the right things. The file is capped in size; when it is full, new feedback is
                refused rather than older feedback being overwritten. It is kept with the server cache and wiped when the service restarts or is
                redeployed. Feedback is optional and never needed to use the app.
              </p>
            </>
          ),
        },
        {
          id: "purposes",
          title: "Purposes and legal bases",
          body: (
            <div className="legal-table" role="region" tabIndex={0} data-scroll-region aria-label="Data table">
              <table>
                <thead>
                  <tr>
                    <th>Purpose</th>
                    <th>Data</th>
                    <th>Legal basis (GDPR)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Answer your question</td>
                    <td>Repository, file and line you choose; your typed question; public repository history</td>
                    <td>Legitimate interest in providing the service you asked for (6(1)(f))</td>
                  </tr>
                  <tr>
                    <td>Explain code using its authors&apos; public contributions</td>
                    <td>Contributor names, usernames, public text and dates</td>
                    <td>Legitimate interest (6(1)(f)), with opt-out</td>
                  </tr>
                  <tr>
                    <td>Deliver and protect the website</td>
                    <td>IP address, user agent, request time, error logs</td>
                    <td>Legitimate interest in running a secure service (6(1)(f))</td>
                  </tr>
                  <tr>
                    <td>Answer emails and requests</td>
                    <td>Your email address and what you write</td>
                    <td>Legitimate interest; legal obligation where a request concerns your rights (6(1)(c))</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ),
        },
        {
          id: "retention",
          title: "How long we keep it",
          body: (
            <ul>
              <li>
                <b>Server cache</b> (downloaded repositories and GitHub API responses): kept on our host&apos;s temporary disk, which is wiped whenever the
                service restarts, is redeployed, or shuts down after 15 minutes without visitors. In practice this is hours, not months.
              </li>
              <li>
                <b>Request logs</b> kept by our host: under the host&apos;s own policy (see <Link href="/subprocessors">Service Providers</Link>).
              </li>
              <li>
                <b>Error logs</b> from our code: as long as the host keeps the service&apos;s logs.
              </li>
              <li>
                <b>Emails to us:</b> as long as needed to handle your request, and no longer than 12 months after it is closed, unless we must keep them
                longer by law.
              </li>
              <li>
                <b>Feedback on warnings:</b> with the server cache, so until the service restarts or is redeployed.
              </li>
              <li>
                <b>Your history in the browser:</b> until you clear it.
              </li>
            </ul>
          ),
        },
        {
          id: "sharing",
          title: "Who receives it",
          body: (
            <>
              <p>
                We share data only with the providers that run the service: our host, GitHub (which receives our server&apos;s requests for public data)
                and, when a model is switched on, Google. They are listed with what each receives on <Link href="/subprocessors">Service Providers</Link>.
              </p>
              <p>
                We don&apos;t sell personal information, share it for advertising, or give it to recruiters, data brokers or anyone else. We would disclose
                data only if the law required it, and we would tell the people concerned unless the law forbade it.
              </p>
            </>
          ),
        },
        {
          id: "transfers",
          title: "International transfers",
          body: (
            <p>
              We are based in {LEGAL.country}, and our providers are based in the United States and may process data in other countries. Where data about
              people in the EU or UK is transferred, we rely on our providers&apos; own transfer safeguards, such as the EU Standard Contractual Clauses in
              their terms.
            </p>
          ),
        },
        {
          id: "rights",
          title: "Your rights",
          body: (
            <>
              <p>Depending on where you live, you can ask us to:</p>
              <ul>
                <li>tell you what data we hold about you and give you a copy (access and portability);</li>
                <li>correct it (rectification);</li>
                <li>delete it, or stop using it (erasure, restriction and objection, including the opt-out above);</li>
                <li>in India, nominate someone to exercise these rights for you, and have your grievance addressed.</li>
              </ul>
              <p>
                Email <Mail subject="Privacy rights request" />. We will reply within 30 days. We may ask for something that shows the request is really
                yours, such as a comment from your GitHub account. If you are in the EU or UK, you can also complain to your local data protection
                authority. In India, if we haven&apos;t resolved your grievance, you can approach the Data Protection Board of India.
              </p>
              <p>
                <b>California and other US states:</b> we don&apos;t sell or share personal information for cross-context advertising, and we don&apos;t
                use sensitive personal information.
              </p>
            </>
          ),
        },
        {
          id: "children",
          title: "Children",
          body: (
            <p>
              Exit Interview is a tool for software developers and is not directed at anyone under 18. Our model provider&apos;s terms also require users
              to be 18 or older. We don&apos;t knowingly process children&apos;s data. If you think a child has sent us information, email us and we will
              delete it.
            </p>
          ),
        },
        {
          id: "security",
          title: "Security",
          body: (
            <p>
              Traffic is encrypted with HTTPS. The server validates every repository name and file path before passing it to git, contributor email
              addresses never reach the browser, and we keep data only as long as described above. No system is perfectly secure; if you find a weakness,
              please follow our <Link href="/security">security policy</Link>.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes to this policy",
          body: (
            <p>
              If we change how data is processed, we will update this page and its effective date before the change applies, and describe significant
              changes at the top of the page.
            </p>
          ),
        },
        {
          id: "contact",
          title: "Contact and grievances",
          body: (
            <p>
              For any privacy question, request or complaint, email <Mail subject="Privacy" />. The team member who handles privacy requests reads this
              inbox and acts as our contact for grievances under Indian law.
            </p>
          ),
        },
      ]}
    />
  );
}
