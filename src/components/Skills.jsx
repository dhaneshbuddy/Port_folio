import { useEffect, useRef, useState } from "react";
import { skills } from "../data/portfolio";

const TRACE_PATHS = [
  "M 564 0 V 36 L 540 60 H 224 L 200 84 V 120",
  "M 600 0 V 120",
  "M 636 0 V 36 L 660 60 H 976 L 1000 84 V 120",
];

function SkillIcon({ name }) {
  const n = name.toLowerCase();
  if (n.includes("vision") || n.includes("image")) {
    return (
      <svg className="terminal-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M 1.5 8 C 3.5 4.2 12.5 4.2 14.5 8 C 12.5 11.8 3.5 11.8 1.5 8 Z" />
        <circle cx="8" cy="8" r="2.2" />
      </svg>
    );
  }
  if (n.includes("sql") || n.includes("ado")) {
    return (
      <svg className="terminal-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <ellipse cx="8" cy="3.8" rx="5" ry="1.8" />
        <path d="M 3 3.8 V 12.2 A 5 1.8 0 0 0 13 12.2 V 3.8" />
        <path d="M 3 8 A 5 1.8 0 0 0 13 8" />
      </svg>
    );
  }
  if (n.includes("automation") || n.includes("monitoring")) {
    return (
      <svg className="terminal-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="3" />
        <path d="M 8 1.8 V 3.6 M 8 12.4 V 14.2 M 1.8 8 H 3.6 M 12.4 8 H 14.2 M 3.6 3.6 L 4.9 4.9 M 11.1 11.1 L 12.4 12.4 M 12.4 3.6 L 11.1 4.9 M 4.9 11.1 L 3.6 12.4" />
      </svg>
    );
  }
  if (n.includes("github")) {
    return (
      <svg className="terminal-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="4.5" cy="4" r="1.5" />
        <circle cx="4.5" cy="12" r="1.5" />
        <circle cx="11.5" cy="6" r="1.5" />
        <path d="M 4.5 5.5 V 10.5 M 11.5 7.5 C 11.5 10 4.5 9.5 4.5 10.5" />
      </svg>
    );
  }
  if (n.includes("excel")) {
    return (
      <svg className="terminal-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2.2" y="2.5" width="11.6" height="11" rx="1.5" />
        <path d="M 2.2 6.2 H 13.8 M 2.2 9.8 H 13.8 M 6.5 6.2 V 13.5" />
      </svg>
    );
  }
  if (n.includes("desktop") || n.includes("studio") || n.includes("vs code")) {
    return (
      <svg className="terminal-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2" y="2.5" width="12" height="9" rx="1.5" />
        <path d="M 5.5 13.5 H 10.5 M 8 11.5 V 13.5" />
      </svg>
    );
  }
  return (
    <svg className="terminal-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M 5.5 4.5 L 2 8 L 5.5 11.5 M 10.5 4.5 L 14 8 L 10.5 11.5 M 9 3.5 L 7 12.5" />
    </svg>
  );
}

export default function Skills() {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoveredSkill, setHoveredSkill] = useState(null);

  const groups = Object.entries(skills);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      setReducedMotion(mq.matches);
      const onChange = (e) => setReducedMotion(e.matches);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("in");
          setInView(true);
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleModuleMove = (e) => {
    if (reducedMotion || window.matchMedia?.("(pointer: coarse)").matches) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty("--mx", `${(-ny * 6).toFixed(2)}deg`);
    card.style.setProperty("--my", `${(nx * 6).toFixed(2)}deg`);
  };

  const handleModuleLeave = (e) => {
    e.currentTarget.style.setProperty("--mx", "0deg");
    e.currentTarget.style.setProperty("--my", "0deg");
  };

  const hasHoveredSkill = hoveredSkill !== null;

  return (
    <section id="skills" ref={sectionRef} className="section circuit-section">
      <h2>Skills</h2>

      <div className={`circuit-board${inView ? " is-active" : ""}`}>
        {/* Central DM PLC Processor Chip */}
        <div className={`circuit-chip${hasHoveredSkill ? " is-receiving" : ""}`}>
          <span className="chip-pins chip-pins-top" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </span>
          <span className="chip-label">DM</span>
          <span className="chip-pins chip-pins-bottom" aria-hidden="true">
            <i /><i /><i />
          </span>
        </div>

        {/* Desktop 3-branch PCB circuit traces */}
        <div className="circuit-traces-desktop" aria-hidden="true">
          <svg
            className="circuit-traces-svg"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            fill="none"
          >
            {TRACE_PATHS.map((d, idx) => {
              const isActive = hoveredSkill?.groupIndex === idx;
              const isDimmed = hasHoveredSkill && !isActive;
              return (
                <g
                  key={d}
                  className={`circuit-trace-group${isActive ? " is-active" : ""}${isDimmed ? " is-dimmed" : ""}`}
                >
                  <path
                    className="circuit-trace"
                    d={d}
                    pathLength="100"
                    vectorEffect="non-scaling-stroke"
                    style={{ "--ti": idx }}
                  />
                  {inView && !reducedMotion && (
                    <circle className="circuit-pulse" r="3.4">
                      <animateMotion
                        dur={`${2.2 + idx * 0.25}s`}
                        repeatCount="indefinite"
                        path={d}
                      />
                    </circle>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Mobile single vertical bus line */}
        <div className="circuit-mobile-bus" aria-hidden="true" />

        {/* 3 PLC Skill Modules */}
        <div className="circuit-modules">
          {groups.map(([group, items], groupIndex) => {
            const isModuleActive = hoveredSkill?.groupIndex === groupIndex;
            const isModuleDimmed = hasHoveredSkill && !isModuleActive;

            return (
              <div
                key={group}
                className={`circuit-module${isModuleActive ? " is-path-active" : ""}${isModuleDimmed ? " is-dimmed" : ""}`}
                onPointerMove={handleModuleMove}
                onPointerLeave={handleModuleLeave}
              >
                <span className="module-port" aria-hidden="true" />
                <div className="module-header">
                  <h3>{group}</h3>
                </div>

                <ul className="terminal-list">
                  {items.map((skill) => {
                    const isSkillActive =
                      isModuleActive && hoveredSkill?.skill === skill;
                    const isSkillDimmed = hasHoveredSkill && !isSkillActive;

                    return (
                      <li
                        key={skill}
                        tabIndex={0}
                        className={`terminal-block${isSkillActive ? " is-active" : ""}${isSkillDimmed ? " is-dimmed" : ""}`}
                        onMouseEnter={() =>
                          setHoveredSkill({ groupIndex, skill })
                        }
                        onMouseLeave={() => setHoveredSkill(null)}
                        onFocus={() => setHoveredSkill({ groupIndex, skill })}
                        onBlur={() => setHoveredSkill(null)}
                      >
                        <span className="terminal-stub" aria-hidden="true" />
                        <SkillIcon name={skill} />
                        <span className="terminal-name">{skill}</span>
                        <span className="terminal-led" aria-hidden="true" />
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
