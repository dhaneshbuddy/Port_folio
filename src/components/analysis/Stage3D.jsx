import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

const StageCanvas3D = lazy(() => import("./StageCanvas3D"));

class CanvasBoundary extends Component {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

const LABEL_IDS = {
  vision: ["screws", "cameraShell", "circuitBoard", "sensorChip", "lens", "ringLight", "printedLabel", "conveyor"],
  machine: ["screws", "plcCover", "statusLeds", "processor", "circuitBoard", "ioTerminals", "monitor", "machineUnit"],
  attendance: ["screws", "backCover", "battery", "chips", "circuitBoard", "fingerprintSensor", "screen", "frontCover", "idCard"],
  license: ["screws", "serverCase", "drive", "securityChip", "circuitBoard", "padlock", "key", "calendarPlate"],
};

function StagePlaceholder({ title, faded }) {
  return (
    <div className={`stage3d-placeholder${faded ? " is-hidden" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 240 160" fill="none" className="stage3d-placeholder-svg">
        <rect x="44" y="26" width="152" height="108" rx="8" strokeDasharray="4 4" />
        <rect x="78" y="48" width="84" height="52" rx="4" />
        <line x1="60" y1="118" x2="180" y2="118" />
      </svg>
      <span>{title}</span>
    </div>
  );
}

export default function Stage3D({ project, nearScreen, active, isMobile }) {
  const [activePart, setActivePart] = useState(null);
  const [activePartName, setActivePartName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const frameRef = useRef(null);
  const labelMapRef = useRef({});
  const viewSizeRef = useRef({ width: 600, height: 440 });

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;
    const updateSize = () => {
      viewSizeRef.current = {
        width: el.clientWidth || 600,
        height: el.clientHeight || 440,
      };
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!nearScreen) {
      setModelReady(false);
      setIsDragging(false);
      setActivePart(null);
      setActivePartName("");
    }
  }, [nearScreen]);

  const handlePartHover = useCallback((id, name) => {
    setActivePart(id);
    setActivePartName(name);
  }, []);

  const handlePartLeave = useCallback(() => {
    setActivePart(null);
    setActivePartName("");
  }, []);

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
    setHasDragged(true);
  }, []);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDoubleClick = useCallback(() => {
    setResetSignal((n) => n + 1);
  }, []);

  const handleModelReady = useCallback(() => {
    setModelReady(true);
  }, []);

  const labelIds = LABEL_IDS[project.id] || [];

  return (
    <div className="bp-stage">
      <div className="bp-part-readout" aria-live="polite">
        {activePartName}
      </div>

      <div
        ref={frameRef}
        className={`bp-frame stage3d-frame${isDragging ? " is-dragging" : ""}`}
        onDoubleClick={handleDoubleClick}
      >
        <div className="bp-glow-backdrop" aria-hidden="true" />
        <span className="bp-corner bp-corner-tl" aria-hidden="true" />
        <span className="bp-corner bp-corner-tr" aria-hidden="true" />
        <span className="bp-corner bp-corner-bl" aria-hidden="true" />
        <span className="bp-corner bp-corner-br" aria-hidden="true" />

        <StagePlaceholder title={project.short} faded={nearScreen && modelReady} />

        {nearScreen && (
          <div className={`stage3d-canvas-wrap${modelReady ? " is-ready" : ""}`}>
            <CanvasBoundary key={project.id}>
              <Suspense fallback={null}>
                <StageCanvas3D
                  projectId={project.id}
                  active={active}
                  isMobile={isMobile}
                  isDragging={isDragging}
                  resetSignal={resetSignal}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  activePart={activePart}
                  onPartHover={handlePartHover}
                  onPartLeave={handlePartLeave}
                  labelMapRef={labelMapRef}
                  viewSizeRef={viewSizeRef}
                  onModelReady={handleModelReady}
                />
              </Suspense>
            </CanvasBoundary>
          </div>
        )}

        <div className="bp-3d-labels-overlay" aria-hidden="true">
          {labelIds.map((id) => (
            <div
              key={id}
              ref={(el) => {
                if (el) labelMapRef.current[id] = el;
              }}
              className="bp-3d-label"
              style={{ opacity: 0 }}
            />
          ))}
        </div>

        <div className={`bp-drag-hint${hasDragged ? " is-hidden" : ""}`} aria-hidden="true">
          Drag to rotate
        </div>
      </div>
    </div>
  );
}
