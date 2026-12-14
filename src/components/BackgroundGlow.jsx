import { useEffect, useRef } from "react";

export default function BackgroundGlow() {
  const glowRef = useRef(null);

  useEffect(() => {
    const el = glowRef.current;
    if (!el || typeof window === "undefined") return undefined;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches;
    if (reducedMotion || coarsePointer) return undefined;

    let targetX = window.innerWidth * 0.65;
    let targetY = window.innerHeight * 0.3;
    let curX = targetX;
    let curY = targetY;
    let rafId = 0;

    const tick = () => {
      curX += (targetX - curX) * 0.085;
      curY += (targetY - curY) * 0.085;

      el.style.setProperty("--gx", `${curX.toFixed(1)}px`);
      el.style.setProperty("--gy", `${curY.toFixed(1)}px`);

      if (Math.abs(targetX - curX) > 0.3 || Math.abs(targetY - curY) > 0.3) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const handlePointerMove = (e) => {
      if (e.pointerType === "touch") return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <div ref={glowRef} className="bg-glow" aria-hidden="true" />;
}
