import { useEffect, useRef, useState } from "react";
import { profile } from "../data/portfolio";

export default function Contact() {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [pressedKey, setPressedKey] = useState(null);
  const copyTimerRef = useRef(0);
  const pressTimerRef = useRef(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(copyTimerRef.current);
      window.clearTimeout(pressTimerRef.current);
    };
  }, []);

  const triggerPress = (key) => {
    window.clearTimeout(pressTimerRef.current);
    setPressedKey(key);
    pressTimerRef.current = window.setTimeout(() => setPressedKey(null), 260);
  };

  const handleCopy = async (key, value) => {
    triggerPress(key);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "");
        ta.style.position = "absolute";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      window.clearTimeout(copyTimerRef.current);
      setCopiedKey(key);
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore if clipboard permission denied
    }
  };

  const phoneHref = `tel:${profile.phone.replace(/\s/g, "")}`;

  return (
    <section
      id="contact"
      ref={sectionRef}
      className={`section cp-section in${inView ? " is-wired" : ""}`}
    >
      <div className="cp-layout">
        <div className="cp-head-col">
          <h2>Let’s work together</h2>
        </div>

        {/* Thin orange cable bridging headline to control panel input port */}
        <svg
          className="cp-cable-desktop"
          viewBox="0 0 200 64"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <path
            className="cp-cable-path"
            d="M 4 22 H 84 L 114 32 H 198"
            pathLength="100"
            vectorEffect="non-scaling-stroke"
          />
          <circle className="cp-cable-plug" cx="4" cy="22" r="3.2" />
          <circle className="cp-cable-plug" cx="198" cy="32" r="3.5" />
        </svg>

        {/* Mobile vertical cable */}
        <svg
          className="cp-cable-mobile"
          viewBox="0 0 24 44"
          fill="none"
          aria-hidden="true"
        >
          <path className="cp-cable-path" d="M 12 2 V 42" pathLength="100" />
          <circle className="cp-cable-plug" cx="12" cy="42" r="3" />
        </svg>

        {/* Industrial Control Panel */}
        <div className="cp-panel">
          <span className="cp-bolt cp-bolt-tl" aria-hidden="true" />
          <span className="cp-bolt cp-bolt-tr" aria-hidden="true" />
          <span className="cp-bolt cp-bolt-bl" aria-hidden="true" />
          <span className="cp-bolt cp-bolt-br" aria-hidden="true" />
          <span className="cp-input-port" aria-hidden="true" />

          <div className="cp-switches">
            {/* Email Switch + Copy */}
            <div className="cp-row">
              <a
                className={`cp-switch${pressedKey === "email" ? " is-pressed" : ""}`}
                href={`mailto:${profile.email}`}
                onClick={() => triggerPress("email")}
              >
                <span className="cp-led" aria-hidden="true" />
                <span className="cp-switch-meta">
                  <span className="cp-switch-label">Email</span>
                  <span className="cp-switch-val">{profile.email}</span>
                </span>
              </a>
              <button
                type="button"
                className={`cp-copy${copiedKey === "email" ? " is-copied" : ""}`}
                aria-label={`Copy email ${profile.email}`}
                onClick={() => handleCopy("email", profile.email)}
              >
                {copiedKey === "email" ? "Copied" : "Copy"}
              </button>
            </div>

            {/* Phone Switch + Copy */}
            <div className="cp-row">
              <a
                className={`cp-switch${pressedKey === "phone" ? " is-pressed" : ""}`}
                href={phoneHref}
                onClick={() => triggerPress("phone")}
              >
                <span className="cp-led" aria-hidden="true" />
                <span className="cp-switch-meta">
                  <span className="cp-switch-label">Phone</span>
                  <span className="cp-switch-val">{profile.phone}</span>
                </span>
              </a>
              <button
                type="button"
                className={`cp-copy${copiedKey === "phone" ? " is-copied" : ""}`}
                aria-label={`Copy phone ${profile.phone}`}
                onClick={() => handleCopy("phone", profile.phone)}
              >
                {copiedKey === "phone" ? "Copied" : "Copy"}
              </button>
            </div>

            {/* LinkedIn Switch */}
            <div className="cp-row cp-row-single">
              <a
                className={`cp-switch${pressedKey === "linkedin" ? " is-pressed" : ""}`}
                href={profile.linkedin}
                target="_blank"
                rel="noreferrer"
                onClick={() => triggerPress("linkedin")}
              >
                <span className="cp-led" aria-hidden="true" />
                <span className="cp-switch-meta">
                  <span className="cp-switch-label">LinkedIn</span>
                  <span className="cp-switch-val">in/dhaneshmurali2048</span>
                </span>
              </a>
            </div>

            {/* Resume Switch (View + Download) */}
            <div className="cp-row">
              <a
                className={`cp-switch${pressedKey === "resume-view" ? " is-pressed" : ""}`}
                href="/resume.pdf"
                target="_blank"
                rel="noreferrer"
                onClick={() => triggerPress("resume-view")}
              >
                <span className="cp-led" aria-hidden="true" />
                <span className="cp-switch-meta">
                  <span className="cp-switch-label">Resume</span>
                  <span className="cp-switch-val">View PDF</span>
                </span>
              </a>
              <a
                className={`cp-copy${pressedKey === "resume-dl" ? " is-pressed" : ""}`}
                href="/resume.pdf"
                download="Dhanesh_M_Resume.pdf"
                aria-label="Download resume PDF"
                onClick={() => triggerPress("resume-dl")}
              >
                Download
              </a>
            </div>
          </div>

          <span className="sr-only" aria-live="polite">
            {copiedKey === "email"
              ? "Email copied to clipboard"
              : copiedKey === "phone"
                ? "Phone number copied to clipboard"
                : ""}
          </span>
        </div>
      </div>
    </section>
  );
}
