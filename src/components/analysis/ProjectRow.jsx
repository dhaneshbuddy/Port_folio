import { useEffect, useRef, useState } from "react";
import Stage3D from "./Stage3D";
import ProjectDetails from "./ProjectDetails";

export default function ProjectRow({ project, index, isMobile }) {
  const rowRef = useRef(null);
  const [nearScreen, setNearScreen] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return undefined;

    let mountTimer = 0;

    // Mount Canvas only when near screen (max 2 active) and debounce rapid swipe-pasts
    const nearIo = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(mountTimer);
        if (entry.isIntersecting) {
          mountTimer = window.setTimeout(() => setNearScreen(true), 100);
        } else {
          setNearScreen(false);
        }
      },
      { rootMargin: isMobile ? "-60px 0px" : "60px 0px" }
    );

    const viewIo = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );

    nearIo.observe(el);
    viewIo.observe(el);
    return () => {
      window.clearTimeout(mountTimer);
      nearIo.disconnect();
      viewIo.disconnect();
    };
  }, [isMobile]);

  const isReversed = index % 2 === 1;

  return (
    <article
      ref={rowRef}
      className={`project-row${isReversed ? " is-reversed" : ""}`}
    >
      <Stage3D
        project={project}
        nearScreen={nearScreen}
        active={inView}
        isMobile={isMobile}
      />
      <ProjectDetails project={project} />
    </article>
  );
}
