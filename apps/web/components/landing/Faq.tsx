import Image from "next/image";

const QA = [
  {
    q: "Is this putting words in real people's mouths?",
    a: "No. The ghost only repeats or summarises what people already wrote in public commits, reviews and issues, and links every sentence to the original. Answers are labelled as summaries, voices are never cloned, and anyone can opt out.",
  },
  {
    q: "What if the history does not explain a line?",
    a: "Then the ghost says nothing: “The spirits are silent.” A missing answer is more useful than an invented one, and it tells you the reason was never written down.",
  },
  {
    q: "Which repositories does it work with?",
    a: "Any public GitHub repository, by name or URL, and any local git repository through the MCP server in Kiro. Commit history works offline; pull requests and issues come from the GitHub API.",
  },
  {
    q: "Does my code leave my machine?",
    a: "Repositories are cloned into a local cache. Only the evidence for one question is sent to the language model you configure, and with no model configured the ghost quotes the history directly.",
  },
  {
    q: "Which model does it use?",
    a: "Any endpoint that speaks the OpenAI-compatible chat API, set with three environment variables. The model only sees the numbered evidence, and its answer is checked before you see it.",
  },
  {
    q: "How does it decide someone has departed?",
    a: "A contributor counts as departed when their last commit is more than 180 days older than the repository's newest commit. You can change the threshold per request.",
  },
  {
    q: "What does the bus factor mean here?",
    a: "The fewest authors who together wrote more than half of a file's lines. A bus factor of one means a single person holds most of that file's history.",
  },
];

export default function Faq() {
  return (
    <section id="questions" className="faq section" aria-labelledby="faq-h">
      <div className="faq-side">
        <h2 id="faq-h" className="h-faq" data-split>
          Ask the medium
        </h2>
        <figure className="faq-figure reveal">
          <div className="faq-crop">
            <Image
              src="/archive/spirit-photographs-1890s.jpg"
              alt="A page from Paris-Photographie showing two nineteenth-century spirit photographs, a seated man with a pale figure behind him"
              width={1920}
              height={1282}
              sizes="(max-width: 800px) 90vw, 30vw"
            />
          </div>
          <figcaption>Spirit photographs by Mumler and Buguet, printed in Paris-Photographie, 1890s.</figcaption>
        </figure>
      </div>
      <div className="faq-list">
        {QA.map((item, i) => (
          <details key={item.q} name="faq" open={i === 0} className="tile">
            <summary>
              <span>{item.q}</span>
              <span className="plus" aria-hidden />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
