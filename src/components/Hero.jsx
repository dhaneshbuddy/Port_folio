import { profile } from "../data/portfolio";

export default function Hero() {
  return (
    <header id="top" className="hero">
      <h1>{profile.name}</h1>
      <p className="role">{profile.role}</p>
      <p className="intro">{profile.intro}</p>
      <div className="actions">
        <a className="btn solid" href="#projects">View projects</a>
        <a className="btn" href="#contact">Contact me</a>
        <a className="btn" href="/resume.pdf" target="_blank" rel="noreferrer">View resume</a>
        <a className="btn" href="/resume.pdf" download="Dhanesh_M_Resume.pdf">Download resume</a>
      </div>
    </header>
  );
}
