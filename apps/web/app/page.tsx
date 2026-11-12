import Hero from "@/components/site/Hero";
import SiteNav from "@/components/site/SiteNav";
import LineDemo from "@/components/site/LineDemo";
import { Bands, Faq, Footer, Kiro, Parts, Problem, StepCards, Trust } from "@/components/site/Sections";
import { Cta, Risk, Steps } from "@/components/site/Interactive";
import Motion from "@/components/site/Motion";

export default function Home() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <Bands />
        <LineDemo />
        <Problem />
        <Steps>
          <StepCards />
        </Steps>
        <Trust />
        <Risk />
        <Kiro />
        <Parts />
        <Cta />
        <Faq />
      </main>
      <Footer />
      <Motion />
    </>
  );
}
