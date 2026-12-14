import { useEffect, useRef, useState } from "react";

// Magnetic Burst Loop (6.8s total, driven by elapsed seconds):
// 0.00 .. 1.50s : Assembled (1.5s)
// 1.50 .. 1.80s : Charge (0.3s) — slight shrink & glowing orange seams
// 1.80 .. 2.40s : Burst (0.6s) — fast overshoot shoot apart + shockwave + trails
// 2.40 .. 4.90s : Hold (2.5s) — gentle float + labels appear
// 4.90 .. 6.30s : Assemble (1.4s) — spiral magnetic snap + sparks + screws last
// 6.30 .. 6.80s : Finish (0.5s) — orange power-on sweep, then repeat
export const BURST_TOTAL = 6.8;
export const T_ASSEMBLED_END = 1.5;
export const T_CHARGE_END = 1.8;
export const T_BURST_END = 2.4;
export const T_HOLD_END = 4.9;
export const T_ASSEMBLE_END = 6.3;

function getReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function smooth01(x) {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
}

// Fast burst overshoot curve: shoots past 1.0 (~1.08) and settles smoothly to 1.0
export function burstOvershoot(u) {
  const c = clamp01(u);
  const inv = 1 - c;
  return 1 - inv * inv * inv * (1 - 2.35 * c);
}

// Magnetic snap curve: accelerates sharply into 1.0
export function magneticSnap(u) {
  const c = clamp01(u);
  return c * c * (2.2 * c - 1.2 * c * c + 0.0); // smooth fast pull, clamped cleanly
}

/**
 * Computes layer separation (0 = assembled, 1 = exploded), spiral angle,
 * snap spark intensity, and screw spin using elapsed seconds.
 * Writes directly into `out` to avoid any per-frame allocations.
 */
export function evalLayerBurst(t, layerIdx, totalLayers, out, isScrew = false) {
  out.sep = 0;
  out.spiral = 0;
  out.spark = 0;
  out.screwSpin = 0;
  out.floatY = 0;

  if (t < T_CHARGE_END) {
    return;
  }

  // Burst phase (1.8 .. 2.4s)
  if (t < T_BURST_END) {
    const delay = isScrew ? 0 : (layerIdx / Math.max(1, totalLayers - 1)) * 0.14;
    const u = clamp01((t - T_CHARGE_END - delay) / 0.44);
    out.sep = burstOvershoot(u);
    if (isScrew) out.screwSpin = out.sep * Math.PI * 4;
    return;
  }

  // Hold phase (2.4 .. 4.9s)
  if (t < T_HOLD_END) {
    out.sep = 1;
    out.floatY = Math.sin((t - T_BURST_END) * 2.4 + layerIdx * 0.85) * 0.036;
    if (isScrew) out.screwSpin = Math.PI * 4;
    return;
  }

  // Assemble phase (4.9 .. 6.3s): reverse layer order, screws last
  if (t < T_ASSEMBLE_END) {
    const revIdx = totalLayers - 1 - layerIdx;
    const start = isScrew
      ? 5.88
      : T_HOLD_END + (revIdx / Math.max(1, totalLayers - 1)) * 0.68;
    const dur = isScrew ? 0.42 : 0.56;
    const u = clamp01((t - start) / dur);

    if (u >= 1) {
      out.sep = 0;
      out.spiral = 0;
      out.spark = 0;
      out.screwSpin = 0;
      return;
    }

    // Accelerate like a magnet pulling inward
    const pulled = u * u * u;
    out.sep = 1 - pulled;
    out.spiral = Math.sin(u * Math.PI) * (1 - u) * (layerIdx % 2 === 0 ? 1 : -1);

    // Tiny spark flash right as it snaps into place
    if (u > 0.86) {
      out.spark = Math.sin(((u - 0.86) / 0.14) * Math.PI);
    }

    if (isScrew) {
      out.screwSpin = (1 - pulled) * Math.PI * 4;
    }
    return;
  }
}

export default function useBurstSequence(active = false, paused = false) {
  const [reducedMotion, setReducedMotion] = useState(getReducedMotion);
  const [showLabels, setShowLabels] = useState(false);
  const timeRef = useRef(0);
  const showLabelsRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      timeRef.current = 0;
      if (showLabelsRef.current) {
        showLabelsRef.current = false;
        setShowLabels(false);
      }
    }
  }, [reducedMotion]);

  const step = (delta) => {
    if (reducedMotion || !active || paused) return timeRef.current;

    timeRef.current = (timeRef.current + Math.min(delta, 0.05)) % BURST_TOTAL;
    const shouldShow =
      timeRef.current >= T_BURST_END + 0.08 &&
      timeRef.current <= T_HOLD_END - 0.08;

    if (shouldShow !== showLabelsRef.current) {
      showLabelsRef.current = shouldShow;
      setShowLabels(shouldShow);
    }

    return timeRef.current;
  };

  return {
    timeRef,
    step,
    showLabels: reducedMotion ? false : showLabels,
    reducedMotion,
  };
}
