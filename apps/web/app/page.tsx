import Hero from "@/components/landing/Hero";
import Nav from "@/components/landing/Nav";
import Story from "@/components/landing/Story";
import TryIt from "@/components/landing/TryIt";
import { Cta, Faq, Footer, Guard, Kiro, Parts, Risk, Trust } from "@/components/landing/Sections";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Story />
        <TryIt />
        <Guard />
        <Trust />
        <Risk />
        <Kiro />
        <Parts />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
