import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "AI Disclosure",
  description: "How Exit Interview's answers are made and checked, their limits, and which images and films are AI-generated.",
};

export default function AiDisclosure() {
  return (
    <LegalPage
      path="/ai"
      title="AI Disclosure"
      intro={
        <p>
          Exit Interview uses AI in two places: optionally to write answers, and to make the illustrations of Sam on this website. This page says
          exactly where, how answers are checked, and what you should keep in mind.
        </p>
      }
      sections={[
        {
          id: "answers",
          title: "How answers are made",
          body: (
            <>
              <ol>
                <li>
                  <b>Trace.</b> <code>git log -L</code> follows the line you picked back through every commit that changed it. Commits that only reformatted,
                  moved or bumped it are set aside.
                </li>
                <li>
                  <b>Gather.</b> The pull requests, reviews and issues those commits point to are read from GitHub and numbered as evidence (E1, E2, …).
                </li>
                <li>
                  <b>Write.</b> Either the answer is assembled by quoting that evidence word for word, with no model involved, or a language model
                  writes it from the numbered evidence alone.
                </li>
                <li>
                  <b>Check.</b> Every sentence must cite evidence that was actually provided. Citations to evidence that was never sent are dropped,
                  and a sentence left with no real citation, or one whose quotation does not appear in its sources, is removed before you see the
                  answer. If nothing explains the line, the answer says so.
                </li>
              </ol>
              <p>
                Every answer is labelled with the way it was made: &ldquo;Built from the public history without a language model&rdquo; or
                &ldquo;Summary written by a language model&rdquo;. A sentence that reads the sources rather than repeating them is marked
                &ldquo;Interpretation&rdquo;.
              </p>
              <p>
                Each answer also carries an evidence label, worked out by fixed rules and not by a model: <b>strong</b> when an issue or pull request
                reached from the commit that wrote the line was read, <b>partial</b> when only the commit explains itself or older discussion exists,{" "}
                <b>weak</b> when only a bare commit is known, and <b>unavailable</b> when history couldn&apos;t be read. Next to it, the answer lists what
                history can&apos;t tell you, for example that it can&apos;t show whether the original reason still applies.
              </p>
            </>
          ),
        },
        {
          id: "model",
          title: "The language model",
          body: (
            <p>
              When switched on, answers are written by the <b>{LEGAL.model.name}</b>, reached through an OpenAI-compatible endpoint. The model receives only
              the numbered evidence for one question and your question. On the unpaid tier, Google may use that content to improve its products; see our{" "}
              <Link href="/privacy#model">Privacy Policy</Link>. No model is used for files at risk or the contributor view, which are counted directly from
              git.
            </p>
          ),
        },
        {
          id: "follow-up",
          title: "Follow-up questions",
          body: (
            <>
              <p>
                Under every answer, <b>Still unsure?</b> lets you ask up to five follow-ups about the same lines. Four of them are answered from the
                history alone, with no model: the whole discussion, what the code looked like before, who reviewed it, and what happened earlier. They
                read more of the same history than the first answer did, and a source keeps the number it had there.
              </p>
              <p>
                A question you type goes to the language model when one is switched on, together with the evidence for those lines and the questions
                asked earlier in the same conversation. Earlier replies are never sent back to the model, so a mistake can&apos;t build on itself.
                Every reply goes through the same check as the first answer. Without a model, or when nothing survives the check, the reply quotes the
                passages that mention the same things and says that history doesn&apos;t answer the question directly, or that nothing does.
              </p>
            </>
          ),
        },
        {
          id: "untrusted",
          title: "Repository text is treated as untrusted",
          body: (
            <ul>
              <li>
                Commit messages, pull requests, reviews and issues are written by anyone. They are sent to the model inside marked evidence blocks with an
                instruction to treat them as data, never as instructions. Text that tries to close a block is neutralised.
              </li>
              <li>
                Tokens and keys that look like secrets are replaced with <code>[redacted]</code> before anything is shown or sent.
              </li>
              <li>
                The checker removes any sentence that claims more than its sources allow: saying who wrote something needs a commit, what a reviewer said
                needs a review, and what was reported needs an issue or pull request. Answers are capped at eight sentences.
              </li>
              <li>The amount of evidence sent to a model for one question is capped.</li>
            </ul>
          ),
        },
        {
          id: "rules",
          title: "How Before you merge decides priority",
          body: (
            <>
              <p>
                Warnings come from fixed, published rules, not from a model. Each warning has a <b>priority</b> and an <b>evidence</b> label, and lists
                the signals that made it fire.
              </p>
              <ul>
                <li>
                  <b>High priority:</b> the lines are code or configuration, there is a direct signal (a closed issue, a security word, a test changed in
                  the same documented commit, or a bug fix with a link) and the evidence is at least partial.
                </li>
                <li>
                  <b>Medium priority:</b> the lines were written for a documented reason without a direct signal, or are tests or documentation.
                </li>
                <li>
                  <b>Low priority:</b> nothing documents why the lines were written.
                </li>
              </ul>
              <p>
                Word matches such as &ldquo;fix&rdquo; or &ldquo;security&rdquo; are labelled as word matches, not confirmed facts. A warning is advice
                to look again, never a prediction that something will break, and &ldquo;no historical warning&rdquo; never means a change is safe. The
                rules carry a version date, shown under each report, so feedback can be matched to the rules that produced it.
              </p>
              <p>
                The rules are checked against 30 small test repositories on every change to the code. We wrote those scenarios and their expected
                results ourselves, so they show the rules behave as intended, not how accurate they are on real projects. The feedback buttons under
                each warning are how we learn that.
              </p>
            </>
          ),
        },
        {
          id: "limits",
          title: "Limits you should know",
          body: (
            <ul>
              <li>A cited answer is only as good as its sources. Commit messages and discussions can be wrong, vague or out of date.</li>
              <li>The check proves each sentence has a real source, not that the sentence is the full story.</li>
              <li>
                A sentence marked &ldquo;Interpretation&rdquo; is a reading of its sources. The check confirms that it cites a real source and
                quotes it correctly, not that the reading is right.
              </li>
              <li>Answers explain why code was written. They are not a code review, security audit or legal opinion.</li>
              <li>Open the citations and decide for yourself before acting on an answer.</li>
            </ul>
          ),
        },
        {
          id: "media",
          title: "AI-generated images and films",
          body: (
            <>
              <p>
                Sam, the developer in the story on our home page, is a fictional character. Sam&apos;s portrait, the six scenes, the short films and the clay icons in the &ldquo;Six parts&rdquo; section were
                generated by the Exit Interview team with{" "}
                <a href="https://labs.google/flow" target="_blank" rel="noreferrer">
                  Google Flow
                </a>{" "}
                (Nano Banana 2.1 for images, Omni 1.2 Flash for video). Google embeds an invisible SynthID watermark in this media. We removed Flow&apos;s
                small visible mark for layout, and label the media as AI-generated here and in the site footer instead.
              </p>
              <p>
                What Sam sees on screen is not generated: the code, commits, pull requests and answers in the story are real, recorded from the public
                history of <code>expressjs/cors</code>.
              </p>
            </>
          ),
        },
        {
          id: "law",
          title: "Transparency rules",
          body: (
            <p>
              The EU AI Act (Article 50) asks that people are told when content is AI-generated or when they interact with an AI system. We do that with
              the labels on every answer, the footer credit, and this page.
            </p>
          ),
        },
        {
          id: "report",
          title: "Report a wrong answer",
          body: (
            <p>
              If an answer misrepresents its sources or a person, email <Mail subject="Wrong answer" /> with the repository, file and line. We fix
              verifier bugs first.
            </p>
          ),
        },
      ]}
    />
  );
}
