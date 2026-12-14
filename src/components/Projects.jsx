import { useEffect, useState } from "react";
import { projects } from "../data/portfolio";
import Section from "./Section";
import ProjectRow from "./analysis/ProjectRow";

export default function Projects() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Preload 3D runtime & first model during browser idle time after page text is shown
  useEffect(() => {
    const preload = () => {
      import("./analysis/StageCanvas3D");
      import("./analysis/models/VisionInspectionModel");
    };

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(preload, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }

    const timer = window.setTimeout(preload, 400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Section id="projects" title="Projects">
      <div className="projects-stack">
        {projects.map((project, index) => (
          <ProjectRow
            key={project.id}
            project={project}
            index={index}
            isMobile={isMobile}
          />
        ))}
      </div>
    </Section>
  );
}
