import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Edges, Line } from "@react-three/drei";
import {
  BURST_TOTAL,
  T_ASSEMBLED_END,
  T_ASSEMBLE_END,
  T_BURST_END,
  T_CHARGE_END,
  clamp01,
  smooth01,
} from "../../../hooks/useBurstSequence";

export const METAL_DARK = "#171a22";
export const METAL_MID = "#202530";
export const METAL_DEEP = "#101218";
export const PCB_DARK = "#11161f";
export const ACCENT = "#e8650a";
export const ACCENT_BRIGHT = "#ff8c2b";

// Shared reusable geometries (never recreated per render/frame)
export const GEO_UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
export const GEO_LED = new THREE.CylinderGeometry(0.034, 0.034, 0.036, 6);
export const GEO_PIN = new THREE.BoxGeometry(0.028, 0.028, 0.065);
export const GEO_SCREW_CAP = new THREE.CylinderGeometry(0.055, 0.055, 0.055, 8);
export const GEO_SCREW_RING = new THREE.TorusGeometry(0.052, 0.01, 5, 10);
export const GEO_HOLE_RING = new THREE.TorusGeometry(0.044, 0.008, 5, 10);
export const GEO_SCREW_SHAFT = new THREE.CylinderGeometry(0.026, 0.024, 0.14, 6);
export const GEO_DOT = new THREE.SphereGeometry(0.03, 6, 6);
export const GEO_SHOCKWAVE = new THREE.TorusGeometry(1, 0.028, 6, 24);
export const GEO_SWEEP = new THREE.TorusGeometry(1.45, 0.02, 6, 24);
export const GEO_SPARK = new THREE.TorusGeometry(0.16, 0.018, 5, 12);
export const GEO_TRAIL = new THREE.CylinderGeometry(0.014, 0.004, 0.42, 5);

// Shared reusable materials for FX & accents
export const MAT_ACCENT_SOLID = new THREE.MeshStandardMaterial({
  color: ACCENT_BRIGHT,
  emissive: ACCENT_BRIGHT,
  emissiveIntensity: 1.5,
  roughness: 0.3,
});

export const MAT_PIN = new THREE.MeshBasicMaterial({ color: ACCENT });
export const MAT_DOT = new THREE.MeshBasicMaterial({ color: ACCENT_BRIGHT });

let _shadowTex = null;
export function getSoftShadowTexture() {
  if (_shadowTex || typeof document === "undefined") return _shadowTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
    grad.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  _shadowTex = new THREE.CanvasTexture(canvas);
  return _shadowTex;
}

// Pre-allocated scratch objects for zero-allocation useFrame math
const _obj = new THREE.Object3D();
const _proj = new THREE.Vector3();

/**
 * Reusable material hook per part group so hover/dim/charge glow updates
 * without allocating materials inside useFrame.
 */
export function usePartMaterial(baseColor = METAL_DARK, roughness = 0.34, metalness = 0.78) {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: baseColor,
        metalness,
        roughness,
        emissive: new THREE.Color(ACCENT),
        emissiveIntensity: 0,
        transparent: false,
        opacity: 1,
      }),
    [baseColor, roughness, metalness]
  );

  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

/**
 * Updates shared part materials for hover, dimming, and charge glow.
 */
export function applyPartState(mat, isActive, isDimmed, chargeGlow = 0) {
  if (!mat) return;
  mat.emissiveIntensity = isActive ? 0.32 : chargeGlow * 0.28;
  mat.transparent = isDimmed;
  mat.opacity = isDimmed ? 0.35 : 1;
}

/**
 * Instanced pins/LEDs/small boxes positioned statically relative to their parent group.
 */
export function InstancedBlocks({ geometry, material, transforms }) {
  const ref = useRef();

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < transforms.length; i++) {
      const t = transforms[i];
      _obj.position.set(t[0], t[1], t[2]);
      _obj.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0);
      _obj.scale.set(t[6] || 1, t[7] || 1, t[8] || 1);
      _obj.updateMatrix();
      mesh.setMatrixAt(i, _obj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [transforms]);

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, transforms.length]}
      frustumCulled={false}
    />
  );
}

/**
 * Instanced screw-hole collars placed on a cover surface at the exact same coords as the screws.
 */
export function ScrewHoleCollars({ coords, rotation = [Math.PI / 2, 0, 0] }) {
  const transforms = useMemo(
    () => coords.map(([x, y, z]) => [x, y, z, rotation[0], rotation[1], rotation[2], 1, 1, 1]),
    [coords, rotation]
  );
  return <InstancedBlocks geometry={GEO_HOLE_RING} material={MAT_PIN} transforms={transforms} />;
}

/**
 * Instanced screws (cap + shaft) that spin in place along their local Y axis.
 * Cap bottom sits flush at y = hy; shaft extends downward into the hole.
 */
export function InstancedScrews({ coords, spinRef, material }) {
  const capRef = useRef();
  const ringRef = useRef();
  const shaftRef = useRef();

  useFrame(() => {
    const spin = spinRef.current || 0;
    const caps = capRef.current;
    const rings = ringRef.current;
    const shafts = shaftRef.current;
    if (!caps || !rings || !shafts) return;

    for (let i = 0; i < coords.length; i++) {
      const [x, y, z] = coords[i];
      _obj.rotation.set(0, spin, 0);
      _obj.scale.set(1, 1, 1);

      _obj.position.set(x, y + 0.0275, z);
      _obj.updateMatrix();
      caps.setMatrixAt(i, _obj.matrix);

      _obj.position.set(x, y - 0.07, z);
      _obj.updateMatrix();
      shafts.setMatrixAt(i, _obj.matrix);

      _obj.rotation.set(Math.PI / 2, 0, spin);
      _obj.position.set(x, y + 0.055, z);
      _obj.updateMatrix();
      rings.setMatrixAt(i, _obj.matrix);
    }
    caps.instanceMatrix.needsUpdate = true;
    rings.instanceMatrix.needsUpdate = true;
    shafts.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh
        ref={capRef}
        args={[GEO_SCREW_CAP, material, coords.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={ringRef}
        args={[GEO_SCREW_RING, MAT_PIN, coords.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={shaftRef}
        args={[GEO_SCREW_SHAFT, material, coords.length]}
        frustumCulled={false}
      />
    </group>
  );
}

/**
 * Projects a 3D elbow anchor into the parent DOM label element inside .stage3d-frame
 * and renders the 3D pointer line + dot inside the WebGL View.
 */
export function PartLabel3D({
  partId,
  anchor,
  elbow,
  text,
  visible,
  active,
  labelMapRef,
  viewSizeRef,
}) {
  const groupRef = useRef();
  const { camera } = useThree();

  useFrame(() => {
    const el = labelMapRef?.current?.[partId];
    if (!el) return;
    if (!visible || !groupRef.current) {
      el.style.opacity = "0";
      return;
    }

    _proj.set(elbow[0], elbow[1], elbow[2]);
    groupRef.current.localToWorld(_proj);
    _proj.project(camera);

    const w = viewSizeRef?.current?.width || 600;
    const h = viewSizeRef?.current?.height || 440;
    const x = (_proj.x * 0.5 + 0.5) * w;
    const y = (-_proj.y * 0.5 + 0.5) * h;

    el.style.opacity = "1";
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    el.dataset.active = active ? "1" : "0";
    el.textContent = text;
  });

  if (!visible) return null;

  return (
    <group ref={groupRef}>
      <Line
        points={[anchor, elbow]}
        color={active ? ACCENT_BRIGHT : ACCENT}
        lineWidth={1.25}
        transparent
        opacity={active ? 1 : 0.85}
      />
      <mesh position={anchor} geometry={GEO_DOT} material={MAT_DOT} />
    </group>
  );
}

/**
 * Shared Magnetic Burst FX:
 * - Expanding orange shockwave ring during Burst (1.8..2.4s)
 * - Short light trails during Burst (1.8..2.35s)
 * - Power-on orange sweep across the model during Finish (6.3..6.8s)
 */
export function BurstFX({ timeRef, trailPositions }) {
  const shockRef = useRef();
  const shockMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: ACCENT_BRIGHT,
        transparent: true,
        opacity: 0,
      }),
    []
  );

  const sweepRef = useRef();
  const sweepMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: ACCENT_BRIGHT,
        transparent: true,
        opacity: 0,
      }),
    []
  );

  const trailRef = useRef();
  const trailMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: ACCENT_BRIGHT,
        transparent: true,
        opacity: 0,
      }),
    []
  );

  useFrame(() => {
    const t = timeRef.current;

    // 1. Shockwave ring during Burst (1.8 .. 2.4s)
    if (shockRef.current) {
      if (t >= T_CHARGE_END && t <= T_BURST_END) {
        const u = clamp01((t - T_CHARGE_END) / 0.55);
        const s = 0.25 + smooth01(u) * 2.55;
        shockRef.current.visible = true;
        shockRef.current.scale.set(s, s, 1);
        shockMat.opacity = (1 - u) * 0.85;
      } else {
        shockRef.current.visible = false;
      }
    }

    // 2. Short orange light trails during Burst (1.8 .. 2.35s)
    if (trailRef.current && trailPositions?.length) {
      if (t >= T_CHARGE_END && t <= T_BURST_END) {
        const u = clamp01((t - T_CHARGE_END) / 0.52);
        trailRef.current.visible = true;
        trailMat.opacity = Math.sin(u * Math.PI) * 0.72;
        for (let i = 0; i < trailPositions.length; i++) {
          const [tx, ty, tz] = trailPositions[i];
          _obj.position.set(tx, ty, tz);
          _obj.rotation.set(0, 0, 0);
          _obj.scale.set(1, 0.5 + u * 1.1, 1);
          _obj.updateMatrix();
          trailRef.current.setMatrixAt(i, _obj.matrix);
        }
        trailRef.current.instanceMatrix.needsUpdate = true;
      } else {
        trailRef.current.visible = false;
      }
    }

    // 3. Power-on sweep across the model during Finish (6.3 .. 6.8s)
    if (sweepRef.current) {
      if (t >= T_ASSEMBLE_END && t <= BURST_TOTAL) {
        const u = clamp01((t - T_ASSEMBLE_END) / (BURST_TOTAL - T_ASSEMBLE_END));
        sweepRef.current.visible = true;
        sweepRef.current.position.y = -1.35 + smooth01(u) * 2.95;
        sweepMat.opacity = Math.sin(u * Math.PI) * 0.9;
      } else {
        sweepRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      <mesh
        ref={shockRef}
        geometry={GEO_SHOCKWAVE}
        material={shockMat}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
      />
      {trailPositions?.length > 0 && (
        <instancedMesh
          ref={trailRef}
          args={[GEO_TRAIL, trailMat, trailPositions.length]}
          frustumCulled={false}
          visible={false}
        />
      )}
      <mesh
        ref={sweepRef}
        geometry={GEO_SWEEP}
        material={sweepMat}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
      />
    </group>
  );
}

/**
 * Tiny snap spark ring placed inside a snapping part group.
 */
export function SnapSpark({ sparkRef }) {
  const meshRef = useRef();
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: ACCENT_BRIGHT,
        transparent: true,
        opacity: 0,
      }),
    []
  );

  useFrame(() => {
    const s = sparkRef.current || 0;
    if (!meshRef.current) return;
    if (s > 0.02) {
      meshRef.current.visible = true;
      const scale = 0.6 + s * 1.8;
      meshRef.current.scale.set(scale, scale, 1);
      mat.opacity = s * 0.95;
    } else {
      meshRef.current.visible = false;
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={GEO_SPARK}
      material={mat}
      rotation={[Math.PI / 2, 0, 0]}
      visible={false}
    />
  );
}
