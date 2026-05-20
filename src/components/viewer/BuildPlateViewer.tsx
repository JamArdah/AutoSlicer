import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

type ViewerTheme = "dark" | "light";

const plateWidth = 7.2;
const plateDepth = 6.2;

const palettes = {
  dark: {
    background: "#363c42",
    fog: "#363c42",
    plate: "#4a5157",
    plateTop: "#555d64",
    plateBorder: "#7b8992",
    gridMinor: "#7c8991",
    gridMajor: "#a4b2bc",
    model: "#15d4ca",
    modelEdge: "#a2fff9",
    shadow: "#10161a"
  },
  light: {
    background: "#d8e0e4",
    fog: "#d8e0e4",
    plate: "#d0d8dc",
    plateTop: "#e1e8eb",
    plateBorder: "#6d818c",
    gridMinor: "#8ea0aa",
    gridMajor: "#5f727d",
    model: "#078f8b",
    modelEdge: "#053f3e",
    shadow: "#7b8992"
  }
} as const;

export function BuildPlateViewer() {
  const theme = useViewerTheme();

  return (
    <section className="build-plate-viewer" data-viewer-theme={theme} aria-label="Interactive 3D build plate viewer">
      <Canvas
        className="build-plate-viewer__canvas"
        camera={{ position: [6.6, 5.1, 7.1], fov: 45, near: 0.1, far: 70 }}
        dpr={1}
        flat
        frameloop="demand"
        gl={{ alpha: false, antialias: false, powerPreference: "high-performance", stencil: false }}
        performance={{ min: 0.5, debounce: 200 }}
      >
        <SlicerScene theme={theme} />
      </Canvas>
      <div className="build-plate-viewer__label">
        <strong>AutoSlicer Plate 01</strong>
        <span>Mock model / no file loaded</span>
      </div>
      <div className="build-plate-viewer__axis" aria-hidden="true">
        <span className="is-x">X</span>
        <span className="is-y">Y</span>
        <span className="is-z">Z</span>
      </div>
      <div className="build-plate-viewer__hint">Drag to orbit / wheel to zoom / right-drag to pan</div>
    </section>
  );
}

function SlicerScene({ theme }: { theme: ViewerTheme }) {
  const palette = palettes[theme];

  return (
    <>
      <color attach="background" args={[palette.background]} />
      <fog attach="fog" args={[palette.fog, 11, 22]} />
      <ambientLight intensity={theme === "dark" ? 0.55 : 0.72} />
      <hemisphereLight args={[theme === "dark" ? "#d9f7ff" : "#ffffff", "#1b2329", theme === "dark" ? 1.1 : 0.8]} />
      <directionalLight
        position={[4.8, 8.5, 4.2]}
        intensity={theme === "dark" ? 2.3 : 1.75}
      />
      <group rotation={[0, -0.16, 0]}>
        <BuildPlate palette={palette} />
        <StaticModelShadow palette={palette} />
        <MockBracketModel palette={palette} />
      </group>
      <OrbitControls
        makeDefault
        enableDamping={false}
        enablePan
        enableZoom
        enableRotate
        maxDistance={13}
        minDistance={3.8}
        maxPolarAngle={Infinity}
        minPolarAngle={0}
        panSpeed={0.72}
        rotateSpeed={0.82}
        target={[0, 0.12, 0]}
        zoomSpeed={0.9}
      />
    </>
  );
}

function BuildPlate({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  return (
    <group>
      <mesh position={[0, -0.035, 0]}>
        <boxGeometry args={[plateWidth, 0.07, plateDepth]} />
        <meshLambertMaterial color={palette.plate} />
      </mesh>
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[plateWidth - 0.18, 0.012, plateDepth - 0.18]} />
        <meshLambertMaterial color={palette.plateTop} />
      </mesh>
      <PlateGrid palette={palette} />
      <PlateBorder palette={palette} />
    </group>
  );
}

function PlateGrid({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const { majorPositions, minorPositions } = useMemo(() => {
    const major: number[] = [];
    const minor: number[] = [];
    const step = 0.48;

    for (let x = -plateWidth / 2; x <= plateWidth / 2 + 0.001; x += step) {
      const rounded = Number(x.toFixed(2));
      const target = Math.abs(Math.round(rounded / 1.44) * 1.44 - rounded) < 0.01 ? major : minor;
      target.push(rounded, 0.018, -plateDepth / 2, rounded, 0.018, plateDepth / 2);
    }

    for (let z = -plateDepth / 2; z <= plateDepth / 2 + 0.001; z += step) {
      const rounded = Number(z.toFixed(2));
      const target = Math.abs(Math.round(rounded / 1.44) * 1.44 - rounded) < 0.01 ? major : minor;
      target.push(-plateWidth / 2, 0.019, rounded, plateWidth / 2, 0.019, rounded);
    }

    return {
      majorPositions: new Float32Array(major),
      minorPositions: new Float32Array(minor)
    };
  }, []);

  return (
    <group>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[minorPositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={palette.gridMinor} opacity={0.22} transparent />
      </lineSegments>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[majorPositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={palette.gridMajor} opacity={0.36} transparent />
      </lineSegments>
    </group>
  );
}

function PlateBorder({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  return (
    <group position={[0, 0.055, 0]}>
      <mesh position={[0, 0, -plateDepth / 2]}>
        <boxGeometry args={[plateWidth, 0.035, 0.035]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={0.5} />
      </mesh>
      <mesh position={[0, 0, plateDepth / 2]}>
        <boxGeometry args={[plateWidth, 0.035, 0.035]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={0.5} />
      </mesh>
      <mesh position={[-plateWidth / 2, 0, 0]}>
        <boxGeometry args={[0.035, 0.035, plateDepth]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={0.5} />
      </mesh>
      <mesh position={[plateWidth / 2, 0, 0]}>
        <boxGeometry args={[0.035, 0.035, plateDepth]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

function MockBracketModel({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const modelMaterial = (
    <meshLambertMaterial
      color={palette.model}
      emissive={palette.model}
      emissiveIntensity={0.04}
    />
  );
  const darkCutout = <meshBasicMaterial color={palette.shadow} />;

  return (
    <group position={[0, 0.19, 0]} rotation={[0, -0.2, 0.02]}>
      <mesh>
        <boxGeometry args={[2.15, 0.34, 1.18]} />
        {modelMaterial}
      </mesh>
      <mesh position={[-0.86, 0.32, 0]}>
        <boxGeometry args={[0.35, 0.58, 1.04]} />
        {modelMaterial}
      </mesh>
      <mesh position={[0.86, 0.32, 0]}>
        <boxGeometry args={[0.35, 0.58, 1.04]} />
        {modelMaterial}
      </mesh>
      <mesh position={[0, 0.23, -0.46]}>
        <boxGeometry args={[0.92, 0.42, 0.28]} />
        {modelMaterial}
      </mesh>
      <mesh position={[-0.5, 0.375, 0.28]}>
        <cylinderGeometry args={[0.17, 0.17, 0.018, 16]} />
        {darkCutout}
      </mesh>
      <mesh position={[0.5, 0.375, 0.28]}>
        <cylinderGeometry args={[0.17, 0.17, 0.018, 16]} />
        {darkCutout}
      </mesh>
    </group>
  );
}

function StaticModelShadow({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  return (
    <mesh position={[0, 0.028, 0.08]} rotation={[-Math.PI / 2, 0, -0.2]} scale={[1.65, 0.54, 1]}>
      <circleGeometry args={[1, 24]} />
      <meshBasicMaterial color={palette.shadow} opacity={0.2} transparent depthWrite={false} />
    </mesh>
  );
}

function useViewerTheme(): ViewerTheme {
  const readTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  const [theme, setTheme] = useState<ViewerTheme>(readTheme);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  return theme;
}
