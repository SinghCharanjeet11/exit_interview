import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Licences and Credits",
  description: "Open-source software, fonts, data and media used by Exit Interview, and their licences.",
};

const SOFTWARE = [
  ["Next.js", "MIT", "https://github.com/vercel/next.js"],
  ["React and React DOM", "MIT", "https://github.com/facebook/react"],
  ["Motion", "MIT", "https://github.com/motiondivision/motion"],
  ["sugar-high (syntax colouring)", "MIT", "https://github.com/huozhi/sugar-high"],
  ["Model Context Protocol SDK", "MIT", "https://github.com/modelcontextprotocol/typescript-sdk"],
  ["Zod", "MIT", "https://github.com/colinhacks/zod"],
  ["Tailwind CSS", "MIT", "https://github.com/tailwindlabs/tailwindcss"],
  ["sharp (image processing)", "Apache-2.0", "https://github.com/lovell/sharp"],
  ["Geist and Geist Mono typefaces", "SIL Open Font License 1.1", "https://github.com/vercel/geist-font"],
  ["git", "GPL-2.0, run as a separate program", "https://git-scm.com/"],
] as const;

export default function Licenses() {
  return (
    <LegalPage
      path="/licenses"
      title="Licences and Credits"
      intro={<p>Exit Interview is built on open-source work by many people. Thank you to all of them.</p>}
      sections={[
        {
          id: "ours",
          title: "Our code",
          body: (
            <p>
              The Exit Interview source code is released under the{" "}
              <a href="https://opensource.org/license/mit" target="_blank" rel="noreferrer">
                MIT licence
              </a>
              , copyright 2026 the Exit Interview team.
            </p>
          ),
        },
        {
          id: "software",
          title: "Software and fonts",
          body: (
            <div className="legal-table" role="region" tabIndex={0} data-scroll-region aria-label="Licences table">
              <table>
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Licence</th>
                  </tr>
                </thead>
                <tbody>
                  {SOFTWARE.map(([name, lic, url]) => (
                    <tr key={name}>
                      <td>
                        <a href={url} target="_blank" rel="noreferrer">
                          {name}
                        </a>
                      </td>
                      <td>{lic}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        {
          id: "data",
          title: "Demo data",
          body: (
            <p>
              The examples on the home page were recorded from the public history of{" "}
              <a href="https://github.com/expressjs/cors" target="_blank" rel="noreferrer">
                expressjs/cors
              </a>{" "}
              (MIT licence) on 12 November 2026. Quotes from its commits, pull requests, reviews and issues belong to their authors and link back to the
              original.
            </p>
          ),
        },
        {
          id: "media",
          title: "Images and films",
          body: (
            <p>
              Sam, the story scenes, the films and the clay icons were made by the Exit Interview team with Google Flow. They are AI-generated; see the{" "}
              <a href="/ai">AI Disclosure</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
