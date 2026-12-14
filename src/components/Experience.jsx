import { useEffect, useRef, useState } from "react";
import { experience } from "../data/portfolio";

// Order: Junior Software Engineer (1st) -> Freelance (2nd) -> B.Tech Education (3rd)
const STATIONS = [
  { ...experience[0], kind: "current" },
  { ...experience[1], kind: "freelance" },
  { ...experience[2], kind: "education" },
];

const STATION_THRESHOLDS = [0.15, 0.5, 0.85];

function StationIcon({ kind }) {
  if (kind === "education") {
    return (
      <svg className="prod-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M 2 9.5 L 12 4.5 L 22 9.5 L 12 14.5 Z" />
        <path d="M 6.5 11.8 V 16.5 C 6.5 18.2 9 19.5 12 19.5 C 15 19.5 17.5 18.2 17.5 16.5 V 11.8" />
        <path d="M 20 10.5 V 16" />
        <circle cx="20" cy="17.2" r="1.1" />
      </svg>
    );
  }

  if (kind === "freelance") {
    return (
      <svg className="prod-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2.5" y="4" width="19" height="16" rx="2.5" />
        <line x1="2.5" y1="8.5" x2="21.5" y2="8.5" />
        <circle cx="5.5" cy="6.25" r="0.8" />
        <circle cx="8" cy="6.25" r="0.8" />
        <path d="M 9 12 L 6.5 14.5 L 9 17" />
        <path d="M 15 12 L 17.5 14.5 L 15 17" />
        <line x1="12.8" y1="11.5" x2="11.2" y2="17.5" />
      </svg>
    );
  }

  // Camera with gear (Micro Innovation)
  return (
    <svg className="prod-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="6.5" width="13" height="10.5" rx="2" />
      <path d="M 5.5 6.5 L 6.8 4.2 H 10.2 L 11.5 6.5" />
      <circle cx="8.5" cy="11.8" r="2.8" />
      <circle cx="18.2" cy="15.2" r="2.2" />
      <path d="M 18.2 11.4 V 12.6 M 18.2 17.8 V 19 M 14.4 15.2 H 15.6 M 20.8 15.2 H 22 M 15.5 12.5 L 16.4 13.4 M 20 17 L 20.9 17.9 M 20.9 12.5 L 20 13.4 M 16.4 17 L 15.5 17.9" />
    </svg>
  );
}

export default function Experience() {
  const sectionRef = useRef(null);
  const lineRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setProgress(1);
      lineRef.current?.style.setProperty("--track-progress", "1");
      return undefined;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vpH = window.innerHeight || 800;

      // Maps section scroll from entering lower viewport -> seated near top
      const startY = vpH * 0.85;
      const endY = vpH * 0.16;
      const raw = (startY - rect.top) / Math.max(1, startY - endY);
      const clamped = Math.max(0, Math.min(1, raw));

      lineRef.current?.style.setProperty("--track-progress", clamped.toFixed(4));
      setProgress((prev) => (Math.abs(prev - clamped) > 0.015 ? clamped : prev));
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handleCardMove = (e) => {
    if (reducedMotion || window.matchMedia?.("(pointer: coarse)").matches) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty("--cx", `${(-ny * 5).toFixed(2)}deg`);
    card.style.setProperty("--cy", `${(nx * 5).toFixed(2)}deg`);
  };

  const handleCardLeave = (e) => {
    e.currentTarget.style.setProperty("--cx", "0deg");
    e.currentTarget.style.setProperty("--cy", "0deg");
  };

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="section prod-section in"
    >
      <h2>Experience and education</h2>

      <div ref={lineRef} className="prod-line">
        {/* Conveyor Track */}
        <div className="prod-track" aria-hidden="true">
          <div className="prod-track-rail" />
          <div className="prod-track-fill" />
          <div className="prod-carrier">
            <span className="prod-carrier-core" />
          </div>
          {STATION_THRESHOLDS.map((stop, i) => (
            <span
              key={stop}
              className={`prod-node${progress >= stop ? " is-reached" : ""}`}
              style={{ "--stop": `${stop * 100}%` }}
              data-step={i + 1}
            />
          ))}
        </div>

        {/* 3 Production Stations */}
        <div className="prod-stations">
          {STATIONS.map((station, index) => {
            const reached = reducedMotion || progress >= STATION_THRESHOLDS[index];
            const isCurrent = station.time.toLowerCase().includes("present");

            return (
              <article
                key={station.role}
                tabIndex={0}
                className={`prod-card${reached ? " is-assembled" : ""}`}
                onPointerMove={handleCardMove}
                onPointerLeave={handleCardLeave}
              >
                {/* 4 separate line frame parts that assemble when carrier reaches station */}
                <span className="prod-frame-line prod-line-t" aria-hidden="true" />
                <span className="prod-frame-line prod-line-r" aria-hidden="true" />
                <span className="prod-frame-line prod-line-b" aria-hidden="true" />
                <span className="prod-frame-line prod-line-l" aria-hidden="true" />

                {/* Hover viewfinder corner brackets & scan line */}
                <span className="prod-vf prod-vf-tl" aria-hidden="true" />
                <span className="prod-vf prod-vf-tr" aria-hidden="true" />
                <span className="prod-vf prod-vf-bl" aria-hidden="true" />
                <span className="prod-vf prod-vf-br" aria-hidden="true" />
                <span className="prod-scan" aria-hidden="true" />

                <div className="prod-card-top">
                  <div className="prod-icon-wrap">
                    <StationIcon kind={station.kind} />
                  </div>
                  <p className="prod-time">
                    {isCurrent && (
                      <span
                        className="prod-present-led"
                        aria-label="Current role"
                      />
                    )}
                    <span>{station.time}</span>
                  </p>
                </div>

                <div className="prod-card-body">
                  <h3>{station.role}</h3>
                  <p className="accent">{station.org}</p>
                  <ul>
                    {station.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
