import { profile } from "../data/portfolio";

export default function Navbar() {
  return (
    <nav className="nav">
      <a href="#top" className="logo">
        <img
          src="/favicon.svg"
          alt=""
          width="28"
          height="28"
          className="logo-mark"
        />
        <span>{profile.name}</span>
      </a>
      <div>
        {["Projects", "Skills", "Experience", "Contact"].map((l) => (
          <a key={l} href={`#${l.toLowerCase()}`}>{l}</a>
        ))}
      </div>
    </nav>
  );
}
