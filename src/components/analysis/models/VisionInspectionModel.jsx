import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Edges, Line } from "@react-three/drei";
import {
  T_CHARGE_END,
  T_ASSEMBLED_END,
  clamp01,
  smooth01,
  evalLayerBurst,
} from "../../../hooks/useBurstSequence";
import {
  ACCENT,
  ACCENT_BRIGHT,
  GEO_LED,
  GEO_PIN,
  MAT_ACCENT_SOLID,
  MAT_PIN,
  METAL_DARK,
  METAL_DEEP,
  METAL_MID,
  PCB_DARK,
  BurstFX,
  InstancedBlocks,
  InstancedScrews,
  PartLabel3D,
  ScrewHoleCollars,
  SnapSpark,
  applyPartState,
  usePartMaterial,
} from "./shared3d";

const _layer = { sep: 0, spiral: 0, spark: 0, screwSpin: 0, floatY: 0 };

const SHELL_HOLES = [
  [-0.52, 0.24, -0.34],
  [0.52, 0.24, -0.34],
  [-0.52, 0.24, 0.34],
  [0.52, 0.24, 0.34],
];

const TRAILS = [
  [-0.5, 1.85, -0.34],
  [0.5, 1.85, 0.34],
  [0, 1.25, 0],
  [0, 0.2, 0],
  [0, -1.15, 0],
];

export default function VisionInspectionModel({
  sequence,
  activePart,
  onPartHover,
  onPartLeave,
  lowDetail = false,
  labelMapRef,
  viewSizeRef,
}) {
  const rootRef = useRef();
  const screwsRef = useRef();
  const shellRef = useRef();
  const pcbRef = useRef();
  const sensorRef = useRef();
  const lensRef = useRef();
  const glassTopRef = useRef();
  const glassBotRef = useRef();
  const ringRef = useRef();
  const labelRef = useRef();
  const conveyorRef = useRef();

  const screwSpinRef = useRef(0);
  const sparkShell = useRef(0);
  const sparkPcb = useRef(0);
  const sparkSensor = useRef(0);
  const sparkLens = useRef(0);
  const sparkRing = useRef(0);
  const sparkLabel = useRef(0);
  const sparkConveyor = useRef(0);

  const matScrews = usePartMaterial(METAL_MID);
  const matShell = usePartMaterial(METAL_DARK);
  const matShellRib = usePartMaterial(METAL_MID);
  const matPcb = usePartMaterial(PCB_DARK, 0.45, 0.55);
  const matSensor = usePartMaterial(METAL_MID);
  const matLens = usePartMaterial(METAL_DARK);
  const matRing = usePartMaterial(METAL_DARK);
  const matLabel = usePartMaterial("#1e222b", 0.5, 0.4);
  const matConveyor = usePartMaterial(METAL_DEEP);
  const matRail = usePartMaterial(METAL_MID);

  const seg = lowDetail ? 10 : 18;
  const ledCount = lowDetail ? 8 : 12;

  const ledTransforms = useMemo(
    () =>
      Array.from({ length: ledCount }, (_, i) => {
        const a = (i / ledCount) * Math.PI * 2;
        return [Math.cos(a) * 0.62, -0.09, Math.sin(a) * 0.62];
      }),
    [ledCount]
  );

  const sensorPinTransforms = useMemo(() => {
    const arr = [];
    for (const x of [-0.2, -0.1, 0, 0.1, 0.2]) {
      arr.push([x, 0, 0.28], [x, 0, -0.28]);
    }
    return arr;
  }, []);

  const edgeColor = (id) => (activePart === id ? ACCENT_BRIGHT : ACCENT);
  const isDimmed = (id) => Boolean(activePart && activePart !== id);

  const bindHover = (id, name) => ({
    onPointerOver: (e) => {
      e.stopPropagation();
      onPartHover(id, name);
    },
    onPointerOut: (e) => {
      e.stopPropagation();
      onPartLeave();
    },
  });

  useFrame((_, delta) => {
    const t = sequence.step(delta);

    let chargeGlow = 0;
    let rootScale = 1;
    if (t >= T_ASSEMBLED_END && t < T_CHARGE_END) {
      const u = smooth01((t - T_ASSEMBLED_END) / (T_CHARGE_END - T_ASSEMBLED_END));
      chargeGlow = u;
      rootScale = 1 - u * 0.08;
    } else if (t >= T_CHARGE_END && t < T_CHARGE_END + 0.16) {
      const u = clamp01((t - T_CHARGE_END) / 0.16);
      rootScale = 0.92 + u * 0.08;
      chargeGlow = 1 - u;
    }
    if (rootRef.current) rootRef.current.scale.setScalar(rootScale);

    applyPartState(matScrews, activePart === "screws", isDimmed("screws"), chargeGlow);
    applyPartState(matShell, activePart === "cameraShell", isDimmed("cameraShell"), chargeGlow);
    applyPartState(matShellRib, activePart === "cameraShell", isDimmed("cameraShell"), chargeGlow);
    applyPartState(matPcb, activePart === "circuitBoard", isDimmed("circuitBoard"), chargeGlow);
    applyPartState(matSensor, activePart === "sensorChip", isDimmed("sensorChip"), chargeGlow);
    applyPartState(matLens, activePart === "lens", isDimmed("lens"), chargeGlow);
    applyPartState(matRing, activePart === "ringLight", isDimmed("ringLight"), chargeGlow);
    applyPartState(matLabel, activePart === "printedLabel", isDimmed("printedLabel"), chargeGlow);
    applyPartState(matConveyor, activePart === "conveyor", isDimmed("conveyor"), chargeGlow);
    applyPartState(matRail, activePart === "conveyor", isDimmed("conveyor"), chargeGlow);

    const N = 8;

    evalLayerBurst(t, 7, N, _layer, true);
    screwSpinRef.current = _layer.screwSpin;
    if (screwsRef.current) {
      screwsRef.current.position.set(_layer.spiral * 0.25, _layer.sep * 1.24 + _layer.floatY, 0);
    }

    evalLayerBurst(t, 6, N, _layer);
    sparkShell.current = _layer.spark;
    if (shellRef.current) {
      shellRef.current.position.set(_layer.spiral * 0.35, _layer.sep * 0.72 + _layer.floatY, 0);
      shellRef.current.rotation.y = _layer.spiral * 0.3;
    }

    evalLayerBurst(t, 5, N, _layer);
    sparkPcb.current = _layer.spark;
    if (pcbRef.current) {
      pcbRef.current.position.set(_layer.spiral * 0.35, 1.06 + _layer.sep * 0.28 + _layer.floatY, 0);
      pcbRef.current.rotation.y = _layer.spiral * 0.35;
    }

    evalLayerBurst(t, 4, N, _layer);
    sparkSensor.current = _layer.spark;
    if (sensorRef.current) {
      sensorRef.current.position.set(_layer.spiral * 0.32, 0.94 - _layer.sep * 0.14 + _layer.floatY, 0);
      sensorRef.current.rotation.y = _layer.spiral * 0.35;
    }

    evalLayerBurst(t, 3, N, _layer);
    sparkLens.current = _layer.spark;
    if (lensRef.current) {
      lensRef.current.position.set(_layer.spiral * 0.3, 0.78 - _layer.sep * 0.54 + _layer.floatY, 0);
      lensRef.current.rotation.y = _layer.spiral * 0.3;
      if (glassTopRef.current) glassTopRef.current.position.y = 0.12 + _layer.sep * 0.14;
      if (glassBotRef.current) glassBotRef.current.position.y = -0.14 - _layer.sep * 0.14;
    }

    evalLayerBurst(t, 2, N, _layer);
    sparkRing.current = _layer.spark;
    if (ringRef.current) {
      ringRef.current.position.set(_layer.spiral * 0.28, 0.48 - _layer.sep * 0.84 + _layer.floatY, 0);
      ringRef.current.rotation.y = _layer.spiral * 0.25;
    }

    evalLayerBurst(t, 1, N, _layer);
    sparkLabel.current = _layer.spark;
    if (labelRef.current) {
      labelRef.current.position.set(_layer.spiral * 0.28, -0.89 - _layer.sep * 0.16 + _layer.floatY, 0);
      labelRef.current.rotation.y = 0.18 + _layer.spiral * 0.25;
    }

    evalLayerBurst(t, 0, N, _layer);
    sparkConveyor.current = _layer.spark;
    if (conveyorRef.current) {
      conveyorRef.current.position.set(_layer.spiral * 0.2, -1.0 - _layer.sep * 0.56 + _layer.floatY, 0);
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.18, 0]}>
      <BurstFX timeRef={sequence.timeRef} trailPositions={TRAILS} />

      {/* 1 & 2. Screws & Camera Outer Shell in the same parent coordinate system */}
      <group position={[0, 1.16, 0]}>
        <group ref={screwsRef} {...bindHover("screws", "Mounting Screws")}>
          <InstancedScrews coords={SHELL_HOLES} spinRef={screwSpinRef} material={matScrews} />
          <PartLabel3D
            partId="screws"
            anchor={[0.52, 0.28, 0.34]}
            elbow={[1.55, 0.52, 0.34]}
            text="Screws"
            visible={sequence.showLabels}
            active={activePart === "screws"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>

        <group ref={shellRef} {...bindHover("cameraShell", "Camera Outer Shell")}>
          <SnapSpark sparkRef={sparkShell} />
          <mesh position={[0, 0.18, 0]} material={matShell}>
            <boxGeometry args={[1.32, 0.12, 0.96]} />
            <Edges threshold={15} color={edgeColor("cameraShell")} />
          </mesh>
          <ScrewHoleCollars coords={SHELL_HOLES} />
          {[-0.36, -0.18, 0, 0.18, 0.36].map((x) => (
            <mesh key={x} position={[x, 0.26, 0]} material={matShellRib}>
              <boxGeometry args={[0.06, 0.05, 0.78]} />
              <Edges threshold={15} color={edgeColor("cameraShell")} />
            </mesh>
          ))}
          <mesh position={[0, -0.04, 0.44]} material={matShell}>
            <boxGeometry args={[1.32, 0.32, 0.08]} />
            <Edges threshold={15} color={edgeColor("cameraShell")} />
          </mesh>
          <mesh position={[0, -0.04, -0.44]} material={matShell}>
            <boxGeometry args={[1.32, 0.32, 0.08]} />
            <Edges threshold={15} color={edgeColor("cameraShell")} />
          </mesh>
          <mesh position={[-0.62, -0.04, 0]} material={matShell}>
            <boxGeometry args={[0.08, 0.32, 0.8]} />
            <Edges threshold={15} color={edgeColor("cameraShell")} />
          </mesh>
          <mesh position={[0.62, -0.04, 0]} material={matShell}>
            <boxGeometry args={[0.08, 0.32, 0.8]} />
            <Edges threshold={15} color={edgeColor("cameraShell")} />
          </mesh>
          <mesh position={[0.7, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={matShellRib}>
            <cylinderGeometry args={[0.09, 0.09, 0.14, 10]} />
            <Edges threshold={15} color={edgeColor("cameraShell")} />
          </mesh>
          <PartLabel3D
            partId="cameraShell"
            anchor={[-0.66, 0.18, 0]}
            elbow={[-1.75, 0.32, 0]}
            text="Camera Outer Shell"
            visible={sequence.showLabels}
            active={activePart === "cameraShell"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>
      </group>

      {/* 3. Circuit Board */}
      <group ref={pcbRef} position={[0, 1.06, 0]} {...bindHover("circuitBoard", "Circuit Board")}>
        <SnapSpark sparkRef={sparkPcb} />
        <mesh material={matPcb}>
          <boxGeometry args={[1.08, 0.06, 0.72]} />
          <Edges threshold={15} color={edgeColor("circuitBoard")} />
        </mesh>
        <mesh position={[-0.22, 0.055, 0.06]} material={matShellRib}>
          <boxGeometry args={[0.26, 0.05, 0.26]} />
          <Edges threshold={15} color={ACCENT_BRIGHT} />
        </mesh>
        <mesh position={[0.34, 0.06, -0.18]} material={matShellRib}>
          <boxGeometry args={[0.24, 0.06, 0.1]} />
          <Edges threshold={15} color={ACCENT} />
        </mesh>
        <Line points={[[-0.09, 0.036, 0.06], [0.22, 0.036, 0.06], [0.34, 0.036, -0.12]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <Line points={[[-0.22, 0.036, -0.07], [-0.22, 0.036, -0.24], [0.22, 0.036, -0.24]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <Line points={[[-0.35, 0.036, 0.06], [-0.46, 0.036, 0.06], [-0.46, 0.036, 0.24]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <PartLabel3D
          partId="circuitBoard"
          anchor={[0.54, 0, 0]}
          elbow={[1.82, 0.12, 0]}
          text="Circuit Board"
          visible={sequence.showLabels}
          active={activePart === "circuitBoard"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 4. CMOS Sensor Chip */}
      <group ref={sensorRef} position={[0, 0.94, 0]} {...bindHover("sensorChip", "Sensor Chip")}>
        <SnapSpark sparkRef={sparkSensor} />
        <mesh material={matSensor}>
          <boxGeometry args={[0.64, 0.07, 0.52]} />
          <Edges threshold={15} color={edgeColor("sensorChip")} />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <boxGeometry args={[0.38, 0.025, 0.3]} />
          <meshStandardMaterial color="#0b0e14" metalness={0.95} roughness={0.12} emissive={ACCENT} emissiveIntensity={0.35} />
          <Edges threshold={15} color={ACCENT_BRIGHT} />
        </mesh>
        <InstancedBlocks geometry={GEO_PIN} material={MAT_PIN} transforms={sensorPinTransforms} />
        <PartLabel3D
          partId="sensorChip"
          anchor={[-0.32, 0, 0]}
          elbow={[-1.8, 0.08, 0]}
          text="Sensor Chip"
          visible={sequence.showLabels}
          active={activePart === "sensorChip"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 5. Lens Glass Elements */}
      <group ref={lensRef} position={[0, 0.78, 0]} {...bindHover("lens", "Lens Glass Elements")}>
        <SnapSpark sparkRef={sparkLens} />
        <mesh position={[0, 0.16, 0]} material={matLens}>
          <cylinderGeometry args={[0.32, 0.32, 0.1, seg]} />
          <Edges threshold={15} color={edgeColor("lens")} />
        </mesh>
        <mesh position={[0, -0.02, 0]} material={matShellRib}>
          <cylinderGeometry args={[0.38, 0.36, 0.24, seg]} />
          <Edges threshold={15} color={edgeColor("lens")} />
        </mesh>
        <mesh ref={glassTopRef} position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.045, seg]} />
          <meshStandardMaterial color="#ffba85" transparent opacity={0.48} roughness={0.08} metalness={0.15} emissive={ACCENT} emissiveIntensity={0.22} />
          <Edges threshold={20} color={ACCENT_BRIGHT} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.27, 0.27, 0.05, seg]} />
          <meshStandardMaterial color="#ffd1ab" transparent opacity={0.42} roughness={0.06} metalness={0.15} emissive={ACCENT} emissiveIntensity={0.2} />
          <Edges threshold={20} color={ACCENT_BRIGHT} />
        </mesh>
        <mesh ref={glassBotRef} position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.29, 0.25, 0.055, seg]} />
          <meshStandardMaterial color="#ffe0c4" transparent opacity={0.5} roughness={0.05} metalness={0.15} emissive={ACCENT} emissiveIntensity={0.25} />
          <Edges threshold={20} color={ACCENT_BRIGHT} />
        </mesh>
        <PartLabel3D
          partId="lens"
          anchor={[0.38, 0, 0]}
          elbow={[1.82, 0, 0]}
          text="Lens Glass Elements"
          visible={sequence.showLabels}
          active={activePart === "lens"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 6. Ring Light with Instanced LEDs */}
      <group ref={ringRef} position={[0, 0.48, 0]} {...bindHover("ringLight", "Ring Light with LEDs")}>
        <SnapSpark sparkRef={sparkRing} />
        <mesh rotation={[Math.PI / 2, 0, 0]} material={matRing}>
          <torusGeometry args={[0.62, 0.11, lowDetail ? 8 : 14, seg]} />
          <Edges threshold={22} color={edgeColor("ringLight")} />
        </mesh>
        <InstancedBlocks geometry={GEO_LED} material={MAT_ACCENT_SOLID} transforms={ledTransforms} />
        <PartLabel3D
          partId="ringLight"
          anchor={[-0.72, 0, 0]}
          elbow={[-1.85, -0.08, 0]}
          text="Ring Light & LEDs"
          visible={sequence.showLabels}
          active={activePart === "ringLight"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 7. Printed Label */}
      <group ref={labelRef} position={[0, -0.89, 0]} rotation={[0, 0.18, 0]} {...bindHover("printedLabel", "Printed Label")}>
        <SnapSpark sparkRef={sparkLabel} />
        <mesh material={matLabel}>
          <boxGeometry args={[1.42, 0.05, 0.72]} />
          <Edges threshold={15} color={edgeColor("printedLabel")} />
        </mesh>
        {[-0.5, -0.42, -0.35, -0.26, -0.19, -0.12].map((x, idx) => (
          <mesh key={idx} position={[x, 0.032, 0]} material={MAT_PIN}>
            <boxGeometry args={[0.035, 0.015, 0.42]} />
          </mesh>
        ))}
        {[0.12, 0, -0.12].map((z, idx) => (
          <mesh key={idx} position={[0.28, 0.032, z]}>
            <boxGeometry args={[0.55 - idx * 0.1, 0.014, 0.04]} />
            <meshBasicMaterial color="#ece8e1" />
          </mesh>
        ))}
        <PartLabel3D
          partId="printedLabel"
          anchor={[0.74, 0, 0]}
          elbow={[1.82, 0.02, 0]}
          text="Printed Label"
          visible={sequence.showLabels}
          active={activePart === "printedLabel"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 8. Conveyor */}
      <group ref={conveyorRef} position={[0, -1.0, 0]} {...bindHover("conveyor", "Conveyor")}>
        <SnapSpark sparkRef={sparkConveyor} />
        <mesh material={matConveyor}>
          <boxGeometry args={[3.6, 0.16, 1.24]} />
          <Edges threshold={15} color={edgeColor("conveyor")} />
        </mesh>
        <mesh position={[0, 0.11, 0.65]} material={matRail}>
          <boxGeometry args={[3.66, 0.12, 0.07]} />
          <Edges threshold={15} color={edgeColor("conveyor")} />
        </mesh>
        <mesh position={[0, 0.11, -0.65]} material={matRail}>
          <boxGeometry args={[3.66, 0.12, 0.07]} />
          <Edges threshold={15} color={edgeColor("conveyor")} />
        </mesh>
        {[-1.8, 1.8].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={matRail}>
            <cylinderGeometry args={[0.12, 0.12, 1.26, seg]} />
            <Edges threshold={20} color={edgeColor("conveyor")} />
          </mesh>
        ))}
        {[[-1.35, -0.26, 0.5], [1.35, -0.26, 0.5], [-1.35, -0.26, -0.5], [1.35, -0.26, -0.5]].map((pos, idx) => (
          <mesh key={idx} position={pos} material={matLens}>
            <boxGeometry args={[0.12, 0.36, 0.12]} />
            <Edges threshold={15} color={edgeColor("conveyor")} />
          </mesh>
        ))}
        <PartLabel3D
          partId="conveyor"
          anchor={[-1.82, 0, 0]}
          elbow={[-2.15, -0.2, 0]}
          text="Conveyor"
          visible={sequence.showLabels}
          active={activePart === "conveyor"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>
    </group>
  );
}
