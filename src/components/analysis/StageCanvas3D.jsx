import { Suspense, lazy, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import useBurstSequence from "../../hooks/useBurstSequence";
import { getSoftShadowTexture } from "./models/shared3d";

const MODEL_LOADERS = {
  vision: lazy(() => import("./models/VisionInspectionModel")),
  machine: lazy(() => import("./models/MachineManagerModel")),
  attendance: lazy(() => import("./models/AttendanceModel")),
  license: lazy(() => import("./models/LicenseModel")),
};

const DEFAULT_CAM = new THREE.Vector3(4.6, 2.25, 9.6);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.08, 0);

function ShaderWarmup({ onReady }) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    gl.compile(scene, camera);
    onReady?.();
  }, [gl, scene, camera, onReady]);

  return null;
}

function CameraRig({ controlsRef, resetRef, isDragging, reducedMotion, active }) {
  const { camera } = useThree();

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || !active) return;

    if (resetRef.current) {
      const alpha = Math.min(1, delta * 7);
      camera.position.lerp(DEFAULT_CAM, alpha);
      controls.target.lerp(DEFAULT_TARGET, alpha);
      controls.update();

      if (
        camera.position.distanceTo(DEFAULT_CAM) < 0.03 &&
        controls.target.distanceTo(DEFAULT_TARGET) < 0.02
      ) {
        camera.position.copy(DEFAULT_CAM);
        controls.target.copy(DEFAULT_TARGET);
        controls.update();
        resetRef.current = false;
      }
      return;
    }

    controls.autoRotate = !isDragging && !reducedMotion;
    controls.update();
  });

  return null;
}

export default function StageCanvas3D({
  projectId,
  active,
  isMobile,
  isDragging,
  resetSignal,
  onDragStart,
  onDragEnd,
  activePart,
  onPartHover,
  onPartLeave,
  labelMapRef,
  viewSizeRef,
  onModelReady,
}) {
  const controlsRef = useRef(null);
  const resetRef = useRef(false);
  const shadowTex = useMemo(() => getSoftShadowTexture(), []);

  const sequence = useBurstSequence(active, isDragging);
  const ModelComponent = MODEL_LOADERS[projectId];

  useEffect(() => {
    if (resetSignal > 0) {
      resetRef.current = true;
    }
  }, [resetSignal]);

  return (
    <Canvas
      dpr={isMobile ? 1 : [1, 1.5]}
      camera={{
        position: [DEFAULT_CAM.x, DEFAULT_CAM.y, DEFAULT_CAM.z],
        fov: isMobile ? 42 : 36,
        near: 0.1,
        far: 50,
      }}
      gl={{
        antialias: !isMobile,
        alpha: true,
        powerPreference: "high-performance",
      }}
    >
      <ambientLight intensity={0.48} color="#b8c0d0" />
      <directionalLight position={[5, 8, 6]} intensity={1.85} color="#f5efe8" />
      <spotLight
        position={[-6, 4.5, -5]}
        intensity={4.2}
        angle={0.65}
        penumbra={0.8}
        color="#e8650a"
      />
      <pointLight position={[4, -2, -4]} intensity={2.2} color="#ff8c2b" />

      <Suspense fallback={null}>
        {ModelComponent && (
          <>
            <ModelComponent
              sequence={sequence}
              activePart={activePart}
              onPartHover={onPartHover}
              onPartLeave={onPartLeave}
              lowDetail={isMobile}
              labelMapRef={labelMapRef}
              viewSizeRef={viewSizeRef}
            />
            <ShaderWarmup onReady={onModelReady} />
          </>
        )}
      </Suspense>

      {shadowTex && (
        <mesh position={[0, -2.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 4.2]} />
          <meshBasicMaterial
            map={shadowTex}
            transparent
            opacity={0.55}
            depthWrite={false}
          />
        </mesh>
      )}

      <OrbitControls
        ref={controlsRef}
        target={[DEFAULT_TARGET.x, DEFAULT_TARGET.y, DEFAULT_TARGET.z]}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        autoRotateSpeed={0.55}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.76}
        onStart={() => {
          resetRef.current = false;
          onDragStart();
        }}
        onEnd={onDragEnd}
      />

      <CameraRig
        controlsRef={controlsRef}
        resetRef={resetRef}
        isDragging={isDragging}
        reducedMotion={sequence.reducedMotion}
        active={active}
      />
    </Canvas>
  );
}
