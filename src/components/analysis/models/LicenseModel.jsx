import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Edges, Line } from "@react-three/drei";
import {
  T_ASSEMBLED_END,
  T_CHARGE_END,
  clamp01,
  evalLayerBurst,
  smooth01,
} from "../../../hooks/useBurstSequence";
import {
  ACCENT,
  ACCENT_BRIGHT,
  GEO_LED,
  GEO_PIN,
  GEO_UNIT_BOX,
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

const SERVER_HOLES = [
  [-0.55, 0.27, -0.45],
  [0.55, 0.27, -0.45],
  [-0.55, 0.27, 0.45],
  [0.55, 0.27, 0.45],
];

const TRAILS = [
  [-0.95, 0.75, 0],
  [-0.95, 0.0, 0],
  [1.05, 0.6, 0],
  [1.05, -0.45, 0],
];

export default function LicenseModel({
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
  const caseRef = useRef();
  const driveRef = useRef();
  const chipRef = useRef();
  const pcbRef = useRef();
  const padlockRef = useRef();
  const shackleRef = useRef();
  const keyRef = useRef();
  const calRef = useRef();

  const screwSpinRef = useRef(0);
  const sparkCase = useRef(0);
  const sparkDrive = useRef(0);
  const sparkChip = useRef(0);
  const sparkPcb = useRef(0);
  const sparkPadlock = useRef(0);
  const sparkKey = useRef(0);
  const sparkCal = useRef(0);

  const matScrews = usePartMaterial(METAL_MID);
  const matCase = usePartMaterial(METAL_DARK);
  const matMid = usePartMaterial(METAL_MID);
  const matDeep = usePartMaterial(METAL_DEEP);
  const matPcb = usePartMaterial(PCB_DARK, 0.45, 0.55);
  const matPadlock = usePartMaterial(METAL_DARK);
  const matKey = usePartMaterial("#2b303c", 0.28, 0.88);
  const matCal = usePartMaterial(METAL_DARK);

  const chipPinTransforms = useMemo(() => {
    const arr = [];
    for (const d of [-0.12, 0, 0.12]) {
      arr.push([d, 0, 0.22], [d, 0, -0.22], [0.22, 0, d], [-0.22, 0, d]);
    }
    return arr;
  }, []);

  // Instanced inner tumbler pins inside the cutaway padlock
  const tumblerTransforms = useMemo(
    () => [
      [-0.18, 0.08, 0.06, 0, 0, 0, 1.4, 4.2, 1.0],
      [-0.06, 0.12, 0.06, 0, 0, 0, 1.4, 3.2, 1.0],
      [0.06, 0.06, 0.06, 0, 0, 0, 1.4, 4.6, 1.0],
      [0.18, 0.1, 0.06, 0, 0, 0, 1.4, 3.6, 1.0],
    ],
    []
  );

  // Instanced 12-month tiles (4x3 grid) on calendar plate
  const monthTransforms = useMemo(() => {
    const arr = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        arr.push([
          -0.36 + c * 0.24,
          0.22 - r * 0.22,
          0.04,
          0,
          0,
          0,
          0.17,
          0.15,
          0.025,
        ]);
      }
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
    applyPartState(matCase, activePart === "serverCase", isDimmed("serverCase"), chargeGlow);
    applyPartState(matMid, activePart === "drive" || activePart === "securityChip", isDimmed("drive") && isDimmed("securityChip"), chargeGlow);
    applyPartState(matDeep, activePart === "padlock", isDimmed("padlock"), chargeGlow);
    applyPartState(matPcb, activePart === "circuitBoard", isDimmed("circuitBoard"), chargeGlow);
    applyPartState(matPadlock, activePart === "padlock", isDimmed("padlock"), chargeGlow);
    applyPartState(matKey, activePart === "key", isDimmed("key"), chargeGlow);
    applyPartState(matCal, activePart === "calendarPlate", isDimmed("calendarPlate"), chargeGlow);

    const N = 8;

    evalLayerBurst(t, 7, N, _layer, true);
    screwSpinRef.current = _layer.screwSpin;
    if (screwsRef.current) {
      screwsRef.current.position.set(_layer.spiral * 0.2, _layer.sep * 1.28 + _layer.floatY, 0);
    }

    evalLayerBurst(t, 6, N, _layer);
    sparkCase.current = _layer.spark;
    if (caseRef.current) {
      caseRef.current.position.set(_layer.spiral * 0.3, _layer.sep * 0.72 + _layer.floatY, 0);
      caseRef.current.rotation.y = _layer.spiral * 0.3;
    }

    evalLayerBurst(t, 5, N, _layer);
    sparkDrive.current = _layer.spark;
    if (driveRef.current) {
      driveRef.current.position.set(-0.95 + _layer.spiral * 0.28, 0.18 + _layer.sep * 0.22 + _layer.floatY, _layer.sep * 0.75);
    }

    evalLayerBurst(t, 4, N, _layer);
    sparkChip.current = _layer.spark;
    if (chipRef.current) {
      chipRef.current.position.set(-0.95 + _layer.spiral * 0.28, 0.02 + _layer.sep * 0.2 + _layer.floatY, 0);
    }

    evalLayerBurst(t, 3, N, _layer);
    sparkPcb.current = _layer.spark;
    if (pcbRef.current) {
      pcbRef.current.position.set(-0.95 + _layer.spiral * 0.25, -0.22 - _layer.sep * 0.45 + _layer.floatY, 0);
    }

    evalLayerBurst(t, 2, N, _layer);
    sparkPadlock.current = _layer.spark;
    if (padlockRef.current) {
      padlockRef.current.position.set(0.86 + _layer.spiral * 0.25, 0.34 + _layer.sep * 0.48 + _layer.floatY, 0);
      if (shackleRef.current) {
        shackleRef.current.position.y = 0.34 + _layer.sep * 0.26;
      }
    }

    evalLayerBurst(t, 1, N, _layer);
    sparkKey.current = _layer.spark;
    if (keyRef.current) {
      keyRef.current.position.set(0.86 - _layer.sep * 0.28 + _layer.spiral * 0.2, 0.28 + _layer.floatY, 0.42 + _layer.sep * 0.85);
    }

    evalLayerBurst(t, 0, N, _layer);
    sparkCal.current = _layer.spark;
    if (calRef.current) {
      calRef.current.position.set(0.92 + _layer.sep * 0.35 + _layer.spiral * 0.2, -0.78 - _layer.sep * 0.46 + _layer.floatY, 0);
      calRef.current.rotation.x = -0.25;
    }
  });

  return (
    <group ref={rootRef}>
      <BurstFX timeRef={sequence.timeRef} trailPositions={TRAILS} />

      {/* 1 & 2. Screws & Server Case in the same parent coordinate system */}
      <group position={[-0.95, 0.56, 0]}>
        <group ref={screwsRef} {...bindHover("screws", "Case Screws")}>
          <InstancedScrews coords={SERVER_HOLES} spinRef={screwSpinRef} material={matScrews} />
          <PartLabel3D
            partId="screws"
            anchor={[0.55, 0.31, 0.45]}
            elbow={[0.85, 0.72, 0.45]}
            text="Screws"
            visible={sequence.showLabels}
            active={activePart === "screws"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>

        <group ref={caseRef} {...bindHover("serverCase", "Server Case")}>
          <SnapSpark sparkRef={sparkCase} />
          <mesh position={[0, 0.22, 0]} material={matCase}>
            <boxGeometry args={[1.44, 0.1, 1.12]} />
            <Edges threshold={15} color={edgeColor("serverCase")} />
          </mesh>
          <ScrewHoleCollars coords={SERVER_HOLES} />
          <mesh position={[-0.68, -0.18, 0]} material={matCase}>
            <boxGeometry args={[0.08, 0.72, 1.12]} />
            <Edges threshold={15} color={edgeColor("serverCase")} />
          </mesh>
          <mesh position={[0.68, -0.18, 0]} material={matCase}>
            <boxGeometry args={[0.08, 0.72, 1.12]} />
            <Edges threshold={15} color={edgeColor("serverCase")} />
          </mesh>
          <mesh position={[0, -0.18, -0.52]} material={matCase}>
            <boxGeometry args={[1.32, 0.72, 0.08]} />
            <Edges threshold={15} color={edgeColor("serverCase")} />
          </mesh>
          <PartLabel3D
            partId="serverCase"
            anchor={[-0.72, 0.22, 0]}
            elbow={[-1.12, 0.46, 0]}
            text="Server Case"
            visible={sequence.showLabels}
            active={activePart === "serverCase"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>
      </group>

      {/* 3. Storage Drive */}
      <group ref={driveRef} position={[-0.95, 0.18, 0]} {...bindHover("drive", "License Drive")}>
        <SnapSpark sparkRef={sparkDrive} />
        <mesh material={matMid}>
          <boxGeometry args={[0.96, 0.16, 0.86]} />
          <Edges threshold={15} color={edgeColor("drive")} />
        </mesh>
        <mesh position={[0.32, 0, 0.45]} material={MAT_ACCENT_SOLID}>
          <boxGeometry args={[0.14, 0.04, 0.03]} />
        </mesh>
        <PartLabel3D
          partId="drive"
          anchor={[-0.48, 0, 0.3]}
          elbow={[-1.24, 0.34, 0.3]}
          text="Drive"
          visible={sequence.showLabels}
          active={activePart === "drive"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 4. Security Chip */}
      <group ref={chipRef} position={[-0.95, 0.02, 0]} {...bindHover("securityChip", "Security Chip")}>
        <SnapSpark sparkRef={sparkChip} />
        <mesh material={matMid}>
          <boxGeometry args={[0.38, 0.08, 0.38]} />
          <Edges threshold={15} color={edgeColor("securityChip")} />
        </mesh>
        <InstancedBlocks geometry={GEO_PIN} material={MAT_PIN} transforms={chipPinTransforms} />
        <PartLabel3D
          partId="securityChip"
          anchor={[-0.2, 0, 0]}
          elbow={[-1.45, -0.22, 0]}
          text="Security Chip"
          visible={sequence.showLabels}
          active={activePart === "securityChip"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 5. Server Circuit Board */}
      <group ref={pcbRef} position={[-0.95, -0.22, 0]} {...bindHover("circuitBoard", "Circuit Board")}>
        <SnapSpark sparkRef={sparkPcb} />
        <mesh material={matPcb}>
          <boxGeometry args={[1.24, 0.06, 0.96]} />
          <Edges threshold={15} color={edgeColor("circuitBoard")} />
        </mesh>
        <Line points={[[-0.48, 0.036, -0.28], [0.48, 0.036, -0.28]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <Line points={[[-0.48, 0.036, 0.24], [0.15, 0.036, 0.24], [0.32, 0.036, 0.05]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <PartLabel3D
          partId="circuitBoard"
          anchor={[-0.62, 0, 0]}
          elbow={[-1.12, -0.28, 0]}
          text="Circuit Board"
          visible={sequence.showLabels}
          active={activePart === "circuitBoard"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 6. Padlock with Cutaway Inner Tumbler Pins */}
      <group ref={padlockRef} position={[0.86, 0.34, 0]} {...bindHover("padlock", "Padlock & Inner Pins")}>
        <SnapSpark sparkRef={sparkPadlock} />
        {/* Cutaway padlock back & frame */}
        <mesh position={[0, 0, -0.08]} material={matPadlock}>
          <boxGeometry args={[0.72, 0.68, 0.14]} />
          <Edges threshold={15} color={edgeColor("padlock")} />
        </mesh>
        <mesh position={[-0.31, 0, 0.06]} material={matDeep}>
          <boxGeometry args={[0.1, 0.68, 0.14]} />
          <Edges threshold={15} color={edgeColor("padlock")} />
        </mesh>
        <mesh position={[0.31, 0, 0.06]} material={matDeep}>
          <boxGeometry args={[0.1, 0.68, 0.14]} />
          <Edges threshold={15} color={edgeColor("padlock")} />
        </mesh>
        {/* Instanced inner tumbler pins */}
        <InstancedBlocks geometry={GEO_PIN} material={MAT_PIN} transforms={tumblerTransforms} />
        {/* Lifting U-Shackle */}
        <group ref={shackleRef} position={[0, 0.34, 0]}>
          <mesh material={matMid}>
            <torusGeometry args={[0.21, 0.048, lowDetail ? 8 : 12, lowDetail ? 14 : 24, Math.PI]} />
            <Edges threshold={20} color={edgeColor("padlock")} />
          </mesh>
        </group>
        <PartLabel3D
          partId="padlock"
          anchor={[0.36, 0.2, 0]}
          elbow={[1.05, 0.45, 0]}
          text="Padlock & Inner Pins"
          visible={sequence.showLabels}
          active={activePart === "padlock"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 7. License Key */}
      <group ref={keyRef} position={[0.86, 0.28, 0.42]} {...bindHover("key", "License Key")}>
        <SnapSpark sparkRef={sparkKey} />
        <mesh position={[0, 0, 0.18]} material={matKey}>
          <cylinderGeometry args={[0.14, 0.14, 0.05, lowDetail ? 8 : 14]} />
          <Edges threshold={18} color={edgeColor("key")} />
        </mesh>
        <mesh position={[0, 0, -0.06]} material={matKey}>
          <boxGeometry args={[0.07, 0.045, 0.38]} />
          <Edges threshold={15} color={edgeColor("key")} />
        </mesh>
        <mesh position={[0.04, 0, -0.18]} material={MAT_PIN}>
          <boxGeometry args={[0.05, 0.045, 0.12]} />
        </mesh>
        <PartLabel3D
          partId="key"
          anchor={[0.14, 0, 0.18]}
          elbow={[0.98, -0.04, 0.35]}
          text="License Key"
          visible={sequence.showLabels}
          active={activePart === "key"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 8. Yearly Calendar Plate */}
      <group ref={calRef} position={[0.92, -0.78, 0]} rotation={[-0.25, 0, 0]} {...bindHover("calendarPlate", "Calendar Plate")}>
        <SnapSpark sparkRef={sparkCal} />
        <mesh material={matCal}>
          <boxGeometry args={[1.16, 0.92, 0.06]} />
          <Edges threshold={15} color={edgeColor("calendarPlate")} />
        </mesh>
        {/* Instanced 12-month tiles */}
        <InstancedBlocks geometry={GEO_UNIT_BOX} material={MAT_PIN} transforms={monthTransforms} />
        {/* Renewal orbit ring */}
        <mesh position={[0, 0, 0.04]} material={MAT_ACCENT_SOLID}>
          <torusGeometry args={[0.58, 0.015, 5, lowDetail ? 14 : 22]} />
        </mesh>
        <PartLabel3D
          partId="calendarPlate"
          anchor={[0.58, -0.1, 0]}
          elbow={[1.18, -0.18, 0]}
          text="Calendar Plate"
          visible={sequence.showLabels}
          active={activePart === "calendarPlate"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>
    </group>
  );
}
