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

const PLC_HOLES = [
  [-0.54, 0.185, -0.34],
  [0.54, 0.185, -0.34],
  [-0.54, 0.185, 0.34],
  [0.54, 0.185, 0.34],
];

const TRAILS = [
  [-1.1, 0.7, 0],
  [-1.1, 0.1, 0],
  [1.05, 0.65, 0],
  [0, -0.8, 0],
];

function GearAssembly({ teeth = 10, radius = 0.24, material, edge }) {
  const angles = useMemo(
    () => Array.from({ length: teeth }, (_, i) => (i / teeth) * Math.PI * 2),
    [teeth]
  );

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={material}>
        <cylinderGeometry args={[radius, radius, 0.09, teeth]} />
        <Edges threshold={15} color={edge} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={material}>
        <cylinderGeometry args={[radius * 0.35, radius * 0.35, 0.12, 10]} />
        <Edges threshold={15} color={ACCENT_BRIGHT} />
      </mesh>
      {angles.map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * (radius + 0.03), Math.sin(a) * (radius + 0.03), 0]}
          rotation={[0, 0, a]}
          material={material}
        >
          <boxGeometry args={[0.06, 0.045, 0.085]} />
        </mesh>
      ))}
    </group>
  );
}

export default function MachineManagerModel({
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
  const coverRef = useRef();
  const ledsRef = useRef();
  const ioRef = useRef();
  const pcbRef = useRef();
  const cpuRef = useRef();
  const monitorRef = useRef();
  const machineRef = useRef();
  const gearARef = useRef();
  const gearBRef = useRef();

  const screwSpinRef = useRef(0);
  const sparkCover = useRef(0);
  const sparkLeds = useRef(0);
  const sparkIo = useRef(0);
  const sparkPcb = useRef(0);
  const sparkCpu = useRef(0);
  const sparkMonitor = useRef(0);
  const sparkMachine = useRef(0);

  const matScrews = usePartMaterial(METAL_MID);
  const matCover = usePartMaterial(METAL_DARK);
  const matMid = usePartMaterial(METAL_MID);
  const matDeep = usePartMaterial(METAL_DEEP);
  const matPcb = usePartMaterial(PCB_DARK, 0.45, 0.55);
  const matMonitor = usePartMaterial(METAL_DARK);
  const matMachine = usePartMaterial(METAL_DARK);

  const ledTransforms = useMemo(
    () => Array.from({ length: 6 }, (_, i) => [-1.32 + i * 0.11, 0, 0]),
    []
  );

  const ioPinTransforms = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 6; i++) {
      const x = -0.35 + i * 0.14;
      arr.push([x, 0.24, 0], [x, -0.24, 0]);
    }
    return arr;
  }, []);

  const cpuPinTransforms = useMemo(() => {
    const arr = [];
    for (const d of [-0.14, -0.05, 0.05, 0.14]) {
      arr.push([d, 0, 0.22], [d, 0, -0.22], [0.22, 0, d], [-0.22, 0, d]);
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

    // Continuous slow mechanical gear spin
    if (gearARef.current) gearARef.current.rotation.z += delta * 0.9;
    if (gearBRef.current) gearBRef.current.rotation.z -= delta * 1.12;

    applyPartState(matScrews, activePart === "screws", isDimmed("screws"), chargeGlow);
    applyPartState(matCover, activePart === "plcCover", isDimmed("plcCover"), chargeGlow);
    applyPartState(matMid, activePart === "ioTerminals" || activePart === "processor", isDimmed("ioTerminals") && isDimmed("processor"), chargeGlow);
    applyPartState(matPcb, activePart === "circuitBoard", isDimmed("circuitBoard"), chargeGlow);
    applyPartState(matMonitor, activePart === "monitor", isDimmed("monitor"), chargeGlow);
    applyPartState(matMachine, activePart === "machineUnit", isDimmed("machineUnit"), chargeGlow);
    applyPartState(matDeep, activePart === "machineUnit" || activePart === "statusLeds", isDimmed("machineUnit") && isDimmed("statusLeds"), chargeGlow);

    const N = 8;

    evalLayerBurst(t, 7, N, _layer, true);
    screwSpinRef.current = _layer.screwSpin;
    if (screwsRef.current) {
      screwsRef.current.position.set(_layer.spiral * 0.2, _layer.sep * 1.38 + _layer.floatY, _layer.sep * 0.2);
    }

    evalLayerBurst(t, 6, N, _layer);
    sparkCover.current = _layer.spark;
    if (coverRef.current) {
      coverRef.current.position.set(_layer.spiral * 0.3, _layer.sep * 0.72 + _layer.floatY, _layer.sep * 0.2);
      coverRef.current.rotation.y = _layer.spiral * 0.3;
    }

    evalLayerBurst(t, 5, N, _layer);
    sparkLeds.current = _layer.spark;
    if (ledsRef.current) {
      ledsRef.current.position.set(0 + _layer.spiral * 0.25, 0.58 + _layer.sep * 0.45 + _layer.floatY, 0.44 + _layer.sep * 0.52);
    }

    evalLayerBurst(t, 4, N, _layer);
    sparkCpu.current = _layer.spark;
    if (cpuRef.current) {
      cpuRef.current.position.set(-1.05 + _layer.spiral * 0.3, 0.46 + _layer.sep * 0.22 + _layer.floatY, 0);
      cpuRef.current.rotation.y = _layer.spiral * 0.35;
    }

    evalLayerBurst(t, 3, N, _layer);
    sparkPcb.current = _layer.spark;
    if (pcbRef.current) {
      pcbRef.current.position.set(-1.05 + _layer.spiral * 0.3, 0.36 - _layer.sep * 0.18 + _layer.floatY, 0);
      pcbRef.current.rotation.y = _layer.spiral * 0.3;
    }

    evalLayerBurst(t, 2, N, _layer);
    sparkIo.current = _layer.spark;
    if (ioRef.current) {
      ioRef.current.position.set(-1.05 + _layer.spiral * 0.25, 0.24 - _layer.sep * 0.56 + _layer.floatY, 0);
    }

    evalLayerBurst(t, 1, N, _layer);
    sparkMonitor.current = _layer.spark;
    if (monitorRef.current) {
      monitorRef.current.position.set(1.08 + _layer.sep * 0.46 + _layer.spiral * 0.25, 0.56 + _layer.sep * 0.42 + _layer.floatY, 0);
      monitorRef.current.rotation.y = -0.18 + _layer.spiral * 0.25;
    }

    evalLayerBurst(t, 0, N, _layer);
    sparkMachine.current = _layer.spark;
    if (machineRef.current) {
      machineRef.current.position.set(0 + _layer.spiral * 0.2, -0.78 - _layer.sep * 0.52 + _layer.floatY, 0);
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.08, 0]}>
      <BurstFX timeRef={sequence.timeRef} trailPositions={TRAILS} />

      {/* 1 & 2. PLC Cover & Screws in the exact same parent coordinate system */}
      <group position={[-1.05, 0.56, 0]}>
        <group ref={screwsRef} {...bindHover("screws", "Mounting Screws")}>
          <InstancedScrews coords={PLC_HOLES} spinRef={screwSpinRef} material={matScrews} />
          <PartLabel3D
            partId="screws"
            anchor={[0.54, 0.22, 0.34]}
            elbow={[0.85, 0.62, 0.34]}
            text="Screws"
            visible={sequence.showLabels}
            active={activePart === "screws"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>

        <group ref={coverRef} {...bindHover("plcCover", "PLC Cover")}>
          <SnapSpark sparkRef={sparkCover} />
          <mesh position={[0, 0.14, 0]} material={matCover}>
            <boxGeometry args={[1.34, 0.09, 0.92]} />
            <Edges threshold={15} color={edgeColor("plcCover")} />
          </mesh>
          <ScrewHoleCollars coords={PLC_HOLES} />
          <mesh position={[0, -0.02, 0.42]} material={matCover}>
            <boxGeometry args={[1.34, 0.26, 0.08]} />
            <Edges threshold={15} color={edgeColor("plcCover")} />
          </mesh>
          <mesh position={[0, -0.02, -0.42]} material={matCover}>
            <boxGeometry args={[1.34, 0.26, 0.08]} />
            <Edges threshold={15} color={edgeColor("plcCover")} />
          </mesh>
          <PartLabel3D
            partId="plcCover"
            anchor={[-0.67, 0.14, 0]}
            elbow={[-1.08, 0.36, 0]}
            text="PLC Cover"
            visible={sequence.showLabels}
            active={activePart === "plcCover"}
            labelMapRef={labelMapRef}
            viewSizeRef={viewSizeRef}
          />
        </group>
      </group>

      {/* 3. Status LEDs */}
      <group ref={ledsRef} position={[0, 0.58, 0.44]} {...bindHover("statusLeds", "Status LEDs")}>
        <SnapSpark sparkRef={sparkLeds} />
        <mesh position={[-1.05, 0, 0]} material={matDeep}>
          <boxGeometry args={[0.78, 0.07, 0.08]} />
          <Edges threshold={15} color={edgeColor("statusLeds")} />
        </mesh>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <InstancedBlocks geometry={GEO_LED} material={MAT_ACCENT_SOLID} transforms={ledTransforms} />
        </group>
        <PartLabel3D
          partId="statusLeds"
          anchor={[-1.44, 0, 0]}
          elbow={[-1.92, 0.34, 0.18]}
          text="Status LEDs"
          visible={sequence.showLabels}
          active={activePart === "statusLeds"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 4. Processor Chip */}
      <group ref={cpuRef} position={[-1.05, 0.46, 0]} {...bindHover("processor", "Processor")}>
        <SnapSpark sparkRef={sparkCpu} />
        <mesh material={matMid}>
          <boxGeometry args={[0.38, 0.07, 0.38]} />
          <Edges threshold={15} color={edgeColor("processor")} />
        </mesh>
        <InstancedBlocks geometry={GEO_PIN} material={MAT_PIN} transforms={cpuPinTransforms} />
        <PartLabel3D
          partId="processor"
          anchor={[-0.22, 0, 0]}
          elbow={[-0.75, -0.06, 0]}
          text="Processor"
          visible={sequence.showLabels}
          active={activePart === "processor"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 5. PLC Circuit Board */}
      <group ref={pcbRef} position={[-1.05, 0.36, 0]} {...bindHover("circuitBoard", "Circuit Board")}>
        <SnapSpark sparkRef={sparkPcb} />
        <mesh material={matPcb}>
          <boxGeometry args={[1.16, 0.06, 0.74]} />
          <Edges threshold={15} color={edgeColor("circuitBoard")} />
        </mesh>
        <Line points={[[-0.45, 0.036, -0.2], [0.45, 0.036, -0.2]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <Line points={[[-0.45, 0.036, 0.2], [0.1, 0.036, 0.2], [0.25, 0.036, 0.05]]} color={ACCENT_BRIGHT} lineWidth={1.6} />
        <PartLabel3D
          partId="circuitBoard"
          anchor={[-0.58, 0, 0]}
          elbow={[-1.02, -0.05, 0]}
          text="Circuit Board"
          visible={sequence.showLabels}
          active={activePart === "circuitBoard"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 6. I/O Terminals */}
      <group ref={ioRef} position={[-1.05, 0.24, 0]} {...bindHover("ioTerminals", "I/O Terminals")}>
        <SnapSpark sparkRef={sparkIo} />
        <mesh position={[0, 0, 0.38]} material={matMid}>
          <boxGeometry args={[1.1, 0.1, 0.14]} />
          <Edges threshold={15} color={edgeColor("ioTerminals")} />
        </mesh>
        <mesh position={[0, 0, -0.38]} material={matMid}>
          <boxGeometry args={[1.1, 0.1, 0.14]} />
          <Edges threshold={15} color={edgeColor("ioTerminals")} />
        </mesh>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <InstancedBlocks geometry={GEO_PIN} material={MAT_PIN} transforms={ioPinTransforms} />
        </group>
        <PartLabel3D
          partId="ioTerminals"
          anchor={[-0.55, 0, 0.38]}
          elbow={[-1.02, -0.15, 0.38]}
          text="I/O Terminals"
          visible={sequence.showLabels}
          active={activePart === "ioTerminals"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 7. Monitor with AI Chat Analysis */}
      <group ref={monitorRef} position={[1.08, 0.56, 0]} rotation={[0, -0.18, 0]} {...bindHover("monitor", "Monitor (AI Chat Analysis)")}>
        <SnapSpark sparkRef={sparkMonitor} />
        {/* Bezel & screen */}
        <mesh position={[0, 0.26, 0]} material={matMonitor}>
          <boxGeometry args={[1.56, 0.96, 0.08]} />
          <Edges threshold={15} color={edgeColor("monitor")} />
        </mesh>
        {/* Stand neck & base */}
        <mesh position={[0, -0.32, -0.02]} material={matMid}>
          <boxGeometry args={[0.16, 0.28, 0.08]} />
          <Edges threshold={15} color={edgeColor("monitor")} />
        </mesh>
        <mesh position={[0, -0.48, 0.04]} material={matMid}>
          <boxGeometry args={[0.64, 0.05, 0.38]} />
          <Edges threshold={15} color={edgeColor("monitor")} />
        </mesh>
        {/* Captured machine image frame on left side of screen */}
        <mesh position={[-0.4, 0.28, 0.048]}>
          <boxGeometry args={[0.52, 0.58, 0.015]} />
          <meshBasicMaterial color="#12161f" />
          <Edges threshold={15} color={ACCENT_BRIGHT} />
        </mesh>
        {/* AI Chat analysis bubbles on right side of screen */}
        {[0.48, 0.28, 0.08].map((y, idx) => (
          <mesh key={idx} position={[0.28, y, 0.05]}>
            <boxGeometry args={[0.62 - idx * 0.08, 0.12, 0.015]} />
            <meshBasicMaterial color={idx === 0 ? ACCENT : "#2a303c"} />
            <Edges threshold={15} color={ACCENT_BRIGHT} />
          </mesh>
        ))}
        <PartLabel3D
          partId="monitor"
          anchor={[0.78, 0.42, 0]}
          elbow={[1.06, 0.65, 0]}
          text="AI Chat Monitor"
          visible={sequence.showLabels}
          active={activePart === "monitor"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>

      {/* 8. Machine Unit with Motor & Gears */}
      <group ref={machineRef} position={[0, -0.78, 0]} {...bindHover("machineUnit", "Machine Unit, Motor & Gears")}>
        <SnapSpark sparkRef={sparkMachine} />
        {/* Base frame */}
        <mesh position={[0, -0.18, 0]} material={matMachine}>
          <boxGeometry args={[2.8, 0.22, 1.2]} />
          <Edges threshold={15} color={edgeColor("machineUnit")} />
        </mesh>
        {/* Ribbed Motor housing on left */}
        <mesh position={[-0.78, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} material={matDeep}>
          <cylinderGeometry args={[0.28, 0.28, 0.78, lowDetail ? 10 : 16]} />
          <Edges threshold={18} color={edgeColor("machineUnit")} />
        </mesh>
        {/* Interlocking rotating gears */}
        <group ref={gearARef} position={[0.1, 0.16, 0.12]}>
          <GearAssembly teeth={lowDetail ? 8 : 12} radius={0.26} material={matMid} edge={edgeColor("machineUnit")} />
        </group>
        <group ref={gearBRef} position={[0.64, 0.16, 0.12]}>
          <GearAssembly teeth={lowDetail ? 6 : 10} radius={0.21} material={matMid} edge={edgeColor("machineUnit")} />
        </group>
        {/* Right gantry column */}
        <mesh position={[1.1, 0.16, 0]} material={matMachine}>
          <boxGeometry args={[0.34, 0.48, 0.86]} />
          <Edges threshold={15} color={edgeColor("machineUnit")} />
        </mesh>
        <PartLabel3D
          partId="machineUnit"
          anchor={[1.28, 0.16, 0]}
          elbow={[1.95, -0.12, 0]}
          text="Machine, Motor & Gears"
          visible={sequence.showLabels}
          active={activePart === "machineUnit"}
          labelMapRef={labelMapRef}
          viewSizeRef={viewSizeRef}
        />
      </group>
    </group>
  );
}
