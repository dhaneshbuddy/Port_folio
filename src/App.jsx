import BackgroundGlow from "./components/BackgroundGlow";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import Experience from "./components/Experience";
import Contact from "./components/Contact";

export default function App() {
  return (
    <>
      <BackgroundGlow />
      <Navbar />
      <Hero />
      <main>
        <Projects />
        <Skills />
        <Experience />
        <Contact />
      </main>
    </>
  );
}
