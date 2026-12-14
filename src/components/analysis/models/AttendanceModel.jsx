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
  GEO_PIN,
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

const BACK_HOLES = [
  [-0.46, 0.72, -0.05],
  [0.46, 0.72, -0.05],
  [-0.46, -0.72, -0.05],
  [0.46, -0.72, -0.05],
];

// Same hole coords transformed into the Rx(-90deg) screw group's local frame
const BACK_SCREW_COORDS = BACK_HOLES.map(([hx, hy, hz]) => [hx, -hz, hy]);

const TRAILS = [
  [0, 0.2, 1.3],
  [0, 0.2, 0.6],
  [0, 0.2, -0.6],
  [-0.95, 0, 0.9],
];

export default function AttendanceModel({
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
  const backRef = useRef();
  const batteryRef = useRef();
  const chipsRef = useRef();
  const pcbRef = useRef();
  const sensorRef = useRef();
  const screenRef = useRef();
  const coverRef = useRef();
  const cardRef = useRef();

  const screwSpinRef = useRef(0);
  const sparkBack = useRef(0);
  const sparkBat = useRef(0);
  const sparkChips = useRef(0);
  const sparkPcb = useRef(0);
  const sparkSensor = useRef(0);
  const sparkScreen = useRef(0);
  const sparkCover = useRef(0);
  const sparkCard = useRef(0);

  const matScrews = usePartMaterial(METAL_MID);
  const matCover = usePartMaterial(METAL_DARK);
  const matMid = usePartMaterial(METAL_MID);
  const matDeep = usePartMaterial(METAL_DEEP);
  const matPcb = usePartMaterial(PCB_DARK, 0.45, 0.55);
  const matBattery = usePartMaterial("#1c202a", 0.4, 0.6);
  const matCard = usePartMaterial("#1f2430", 0.35, 0.55);

  const chipPinTransforms = useMemo(() => {
    const arr = [];
    for (const d of [-0.1, 0, 0.1]) {
      arr.push([d, 0.18, 0], [d, -0.18, 0], [0.18, d, 0], [-0.18, d, 0]);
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
    applyPartState(matCover, activePart === "frontCover" || activePart === "backCover", isDimmed("frontCover") && isDimmed("backCover"), chargeGlow);
    applyPartState(matMid, activePart === "chips" || activePart === "fingerprintSensor", isDimmed("chips") && isDimmed("fingerprintSensor"), chargeGlow);
    applyPartState(matDeep, activePart === "screen", isDimmed("screen"), chargeGlow);
    applyPartState(matPcb, activePart === "circuitBoard", isDimmed("circuitBoard"), chargeGlow);
    applyPartState(matBattery, activePart === "battery", isDimmed("battery"), chargeGlow);
    applyPartState(matCard, activePart === "idCard", isDimmed("idCard"), chargeGlow);

    const N = 9;

    // Explode along Z axis (front-to-back phone teardown style)
    evalLayerBurst(t, 8, N, _layer, true);
    screwSpinRef.current = _layer.screwSpin;
    if (screwsRef.current) {
      screwsRef.current.position.set(_layer.spiral * 0.2, _layer.floatY, -_layer.sep * 1.48);
    }

    evalLayerBurst(t, 7, N, _layer);
    sparkBack.current = _layer.spark;
    if (backRef.current) {
      backRef.current.position.set(_layer.spiral * 0.25, _layer.floatY, -_layer.sep * 1.02);
    }

    evalLayerBurst(t, 6, N, _layer);
    sparkBat.current = _layer.spark;
    if (batteryRef.current) {
      batteryRef.current.position.set(_layer.spiral * 0.28, -0.22 + _layer.floatY, -0.1 - _layer.sep * 0.58);
    }

    evalLayerBurst(t, 5, N, _layer);
    sparkChips.current = _layer.spark;
    if (chipsRef.current) {
      chipsRef.current.position.set(_layer.spiral * 0.3, 0.28 + _layer.floatY, -0.02 - _layer.sep * 0.22);
    }

    evalLayerBurst(t, 4, N, _layer);
    sparkPcb.current = _layer.spark;
    if (pcbRef.current) {
      pcbRef.current.position.set(_layer.spiral * 0.3, _layer.floatY, 0.04 + _layer.sep * 0.18);
    }

    evalLayerBurst(t, 3, N, _layer);
    sparkSensor.current = _layer.spark;
    if (sensorRef.current) {
      sensorRef.current.position.set(_layer.spiral * 0.28, -0.38 + _layer.floatY, 0.16 + _layer.sep * 0.56);
    }

    evalLayerBurst(t, 2, N, _layer);
    sparkScreen.current = _layer.spark;
    if (screenRef.current) {
      screenRef.current.position.set(_layer.spiral * 0.28, 0.36 + _layer.floatY, 0.16 + _layer.sep * 0.62);
    }

    evalLayerBurst(t, 1, N, _layer);
    sparkCover.current = _layer.spark;
    if (coverRef.current) {
      coverRef.current.position.set(_layer.spiral * 0.28, _layer.floatY, 0.24 + _layer.sep * 1.02);
    }

    evalLayerBurst(t, 0, N, _layer);
    sparkCard.current = _layer.spark;
    if (cardRef.current) {
      cardRef.current.position.set(-1.12 - _layer.sep * 0.38 + _layer.spiral * 0.2, 0.08 + _layer.floatY, 0.42 + _layer.sep * 1.15);
      cardRef.current.rotation.set(0, 0.22 + _layer.spiral * 0.25, 0.12);
    }
  });

  return (
    <group ref={rootRef} rotation={[0, -0.22, 0]}>
      <BurstFX timeRef={sequence.timeRef} trailPositions={TRAILS} />

      {/* 1 & 2. Screws & Back Cover in the same parent coordinate system */}
      <group position={[0, 0, -0.22]}>
        <group ref={screwsRef} {...bindHover("screws", "Mounting Screws")}>
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <InstancedScrews coords={BACK_SCREW_COORDS} spinRef={screwSpinRef} material={matScrews} />
          </group>
          <PartLabel3D
            partId="screws"
            anchor={[0.46, 0.72, -0.05]}
            elbow={[1.55, 1.38, -0.05]}
            text="Screws"
            visible={sequence.showLabels}
            active={activePart === "screws"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>

        <group ref={backRef} {...bindHover("backCover", "Back Cover")}>
          <SnapSpark sparkRef={sparkBack} />
          <mesh material={matCover}>
            <boxGeometry args={[1.24, 1.82, 0.1]} />
            <Edges threshold={15} color={edgeColor("backCover")} />
          </mesh>
          <ScrewHoleCollars coords={BACK_HOLES} rotation={[0, 0, 0]} />
          <PartLabel3D
            partId="backCover"
            anchor={[-0.62, -0.65, 0]}
            elbow={[-1.45, -1.15, 0]}
            text="Back Cover"
            visible={sequence.showLabels}
            active={activePart === "backCover"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>
      </group>

      {/* 3. Backup Battery */}
      <group ref={batteryRef} position={[0, -0.22, -0.1]} {...bindHover("battery", "Backup Battery")}>
        <SnapSpark sparkRef={sparkBat} />
        <mesh material={matBattery}>
          <boxGeometry args={[0.84, 0.56, 0.09]} />
          <Edges threshold={15} color={edgeColor("battery")} />
        </mesh>
        <mesh position={[0.22, 0.3, 0]} material={MAT_PIN}>
          <boxGeometry args={[0.14, 0.05, 0.05]} />
        </mesh>
        <PartLabel3D
          partId="battery"
          anchor={[0.42, 0, 0]}
          elbow={[1.65, -1.35, 0]}
          text="Battery"
          visible={sequence.showLabels}
          active={activePart === "battery"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 4. Chips (MCU & RF) */}
      <group ref={chipsRef} position={[0, 0.28, -0.02]} {...bindHover("chips", "Controller & RF Chips")}>
        <SnapSpark sparkRef={sparkChips} />
        <mesh material={matMid}>
          <boxGeometry args={[0.34, 0.34, 0.06]} />
          <Edges threshold={15} color={edgeColor("chips")} />
        </mesh>
        <InstancedBlocks geometry={GEO_PIN} material={MAT_PIN} transforms={chipPinTransforms} />
        <PartLabel3D
          partId="chips"
          anchor={[0.18, 0.12, 0]}
          elbow={[1.58, 0.14, 0]}
          text="Chips"
          visible={sequence.showLabels}
          active={activePart === "chips"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 5. Circuit Board */}
      <group ref={pcbRef} position={[0, 0, 0.04]} {...bindHover("circuitBoard", "Circuit Board")}>
        <SnapSpark sparkRef={sparkPcb} />
        <mesh material={matPcb}>
          <boxGeometry args={[1.08, 1.62, 0.06]} />
          <Edges threshold={15} color={edgeColor("circuitBoard")} />
        </mesh>
        <Line points={[[-0.36, 0.56, 0.036], [0.36, 0.56, 0.036], [0.36, -0.4, 0.036]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <Line points={[[-0.36, 0.1, 0.036], [-0.36, -0.55, 0.036], [0.22, -0.55, 0.036]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <PartLabel3D
          partId="circuitBoard"
          anchor={[-0.54, 0.45, 0]}
          elbow={[-1.65, 0.42, 0]}
          text="Circuit Board"
          visible={sequence.showLabels}
          active={activePart === "circuitBoard"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 6. Fingerprint Sensor */}
      <group ref={sensorRef} position={[0, -0.38, 0.16]} {...bindHover("fingerprintSensor", "Fingerprint Sensor")}>
        <SnapSpark sparkRef={sparkSensor} />
        <mesh material={matMid}>
          <boxGeometry args={[0.56, 0.56, 0.06]} />
          <Edges threshold={15} color={edgeColor("fingerprintSensor")} />
        </mesh>
        {[0.18, 0.12, 0.06].map((r) => (
          <mesh key={r} position={[0, 0, 0.036]}>
            <torusGeometry args={[r, 0.012, 6, lowDetail ? 12 : 22]} />
            <meshBasicMaterial color={ACCENT_BRIGHT} />
          </mesh>
        ))}
        <PartLabel3D
          partId="fingerprintSensor"
          anchor={[0.28, -0.1, 0]}
          elbow={[1.65, -0.02, 0]}
          text="Fingerprint Sensor"
          visible={sequence.showLabels}
          active={activePart === "fingerprintSensor"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 7. OLED Screen with Verification Tick */}
      <group ref={screenRef} position={[0, 0.36, 0.16]} {...bindHover("screen", "OLED Screen")}>
        <SnapSpark sparkRef={sparkScreen} />
        <mesh material={matDeep}>
          <boxGeometry args={[0.88, 0.62, 0.05]} />
          <Edges threshold={15} color={edgeColor("screen")} />
        </mesh>
        <Line points={[[-0.16, 0, 0.034], [-0.04, -0.12, 0.034], [0.2, 0.14, 0.034]]} color={ACCENT_BRIGHT} lineWidth={2.5} />
        <PartLabel3D
          partId="screen"
          anchor={[0.44, 0.14, 0]}
          elbow={[1.58, 0.62, 0]}
          text="Screen"
          visible={sequence.showLabels}
          active={activePart === "screen"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 8. Punch Device Front Cover */}
      <group ref={coverRef} position={[0, 0, 0.24]} {...bindHover("frontCover", "Punch Device Cover")}>
        <SnapSpark sparkRef={sparkCover} />
        {/* Top bezel */}
        <mesh position={[0, 0.78, 0]} material={matCover}>
          <boxGeometry args={[1.24, 0.26, 0.08]} />
          <Edges threshold={15} color={edgeColor("frontCover")} />
        </mesh>
        {/* Middle bridge */}
        <mesh position={[0, -0.02, 0]} material={matCover}>
          <boxGeometry args={[1.24, 0.18, 0.08]} />
          <Edges threshold={15} color={edgeColor("frontCover")} />
        </mesh>
        {/* Bottom bezel */}
        <mesh position={[0, -0.78, 0]} material={matCover}>
          <boxGeometry args={[1.24, 0.26, 0.08]} />
          <Edges threshold={15} color={edgeColor("frontCover")} />
        </mesh>
        {/* Side rails */}
        <mesh position={[-0.53, 0, 0]} material={matCover}>
          <boxGeometry args={[0.18, 1.82, 0.08]} />
          <Edges threshold={15} color={edgeColor("frontCover")} />
        </mesh>
        <mesh position={[0.53, 0, 0]} material={matCover}>
          <boxGeometry args={[0.18, 1.82, 0.08]} />
          <Edges threshold={15} color={edgeColor("frontCover")} />
        </mesh>
        <PartLabel3D
          partId="frontCover"
          anchor={[-0.62, 0.78, 0]}
          elbow={[-1.65, 1.18, 0]}
          text="Punch Device Cover"
          visible={sequence.showLabels}
          active={activePart === "frontCover"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 9. Employee ID Card */}
      <group ref={cardRef} position={[-1.12, 0.08, 0.42]} rotation={[0, 0.22, 0.12]} {...bindHover("idCard", "Employee ID Card")}>
        <SnapSpark sparkRef={sparkCard} />
        <mesh material={matCard}>
          <boxGeometry args={[0.68, 1.02, 0.04]} />
          <Edges threshold={15} color={edgeColor("idCard")} />
        </mesh>
        {/* Portrait icon + ID bars */}
        <mesh position={[0, 0.16, 0.026]}>
          <torusGeometry args={[0.11, 0.015, 6, 16]} />
          <meshBasicMaterial color={ACCENT_BRIGHT} />
        </mesh>
        <mesh position={[0, -0.14, 0.026]} material={MAT_PIN}>
          <boxGeometry args={[0.42, 0.04, 0.01]} />
        </mesh>
        <mesh position={[-0.06, -0.26, 0.026]} material={MAT_PIN}>
          <boxGeometry args={[0.3, 0.04, 0.01]} />
        </mesh>
        <PartLabel3D
          partId="idCard"
          anchor={[-0.34, 0.12, 0]}
          elbow={[-1.15, -0.35, 0]}
          text="ID Card"
          visible={sequence.showLabels}
          active={activePart === "idCard"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>
    </group>
  );
}
