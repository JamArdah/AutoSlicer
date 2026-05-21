import { createContext, useContext, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import { MOUSE, Quaternion, TOUCH, Vector3 } from "three";

type ViewerTheme = "dark" | "light";

const p1sPlateSizeMm = 256;
const p1sPlateSize = 7.2;
const plateWidth = p1sPlateSize;
const plateDepth = p1sPlateSize;
const p1sGridMinorMm = 16;
const p1sGridMajorMm = 64;
const sceneUnitsPerMm = p1sPlateSize / p1sPlateSizeMm;
const minZoomDistance = 1.2;
const maxZoomDistance = 28;
const plateSurfaceY = 0.034;
const buildPlateOrbitTarget = [0, plateSurfaceY, 0] as const;
const buildPlateOrbitTargetVector = new Vector3(...buildPlateOrbitTarget);
const plateCenteredRotateSensitivity = 0.006;
const maxPointerDeltaPerFrame = 42;
const undersidePlateOpacity = 0.24;
const PlateOpacityContext = createContext(1);

const p1sBedExclusionAreas = [
  { name: "purge-corner", x: 0, z: 0, width: 28, depth: 28 },
  { name: "left-clearance", x: 0, z: 28, width: 8, depth: 228 }
] as const;

const palettes = {
  dark: {
    background: "#363c42",
    plate: "#111417",
    plateTop: "#2f3137",
    plateTexture: "#45484f",
    plateBorder: "#22252b",
    plateEdge: "#101216",
    plateCorner: "#a7abb2",
    gridMinor: "#7d8088",
    gridMajor: "#9da1aa",
    centerMark: "#6870ff",
    silkscreen: "#cfd2d8",
    silkscreenDim: "#9ea3ab",
    warning: "#ff7645",
    exclusion: "#c89536",
    exclusionBorder: "#f0c267",
    labelSurface: "#dad7d0",
    labelText: "#37383d",
    purgeTile: "#b9b4ab",
    purgeTileLine: "#4a4d55",
    guideBlue: "#5b64ff",
    model: "#15d4ca",
    modelEdge: "#a2fff9",
    shadow: "#10161a"
  },
  light: {
    background: "#d8e0e4",
    plate: "#12161a",
    plateTop: "#33363b",
    plateTexture: "#50545b",
    plateBorder: "#2a2d34",
    plateEdge: "#11151a",
    plateCorner: "#c9ccd1",
    gridMinor: "#848990",
    gridMajor: "#aeb3bb",
    centerMark: "#6068ff",
    silkscreen: "#e0e2e5",
    silkscreenDim: "#aab0b8",
    warning: "#e8643b",
    exclusion: "#b87924",
    exclusionBorder: "#e0ad59",
    labelSurface: "#e4e0d8",
    labelText: "#37383d",
    purgeTile: "#c8c3ba",
    purgeTileLine: "#565a63",
    guideBlue: "#5661ff",
    model: "#078f8b",
    modelEdge: "#053f3e",
    shadow: "#161d21"
  }
} as const;

export function BuildPlateViewer() {
  const theme = useViewerTheme();

  return (
    <section className="build-plate-viewer" data-viewer-theme={theme} aria-label="Interactive 3D build plate viewer">
      <Canvas
        className="build-plate-viewer__canvas"
        camera={{ position: [0, 7.9, 7.2], fov: 36, near: 0.1, far: 70 }}
        dpr={1}
        flat
        frameloop="always"
        gl={{ alpha: false, antialias: false, powerPreference: "high-performance", stencil: false }}
        performance={{ min: 0.5, debounce: 200 }}
      >
        <SlicerScene theme={theme} />
      </Canvas>
      <div className="build-plate-viewer__hint">P1S 256 x 256 plate / drag to orbit / wheel to zoom / right-drag to pan</div>
    </section>
  );
}

function SlicerScene({ theme }: { theme: ViewerTheme }) {
  const palette = palettes[theme];
  const controlsRef = useRef<any>(null);
  const plateOpacity = usePlateOpacity();

  return (
    <>
      <color attach="background" args={[palette.background]} />
      <ambientLight intensity={theme === "dark" ? 0.55 : 0.72} />
      <hemisphereLight args={[theme === "dark" ? "#d9f7ff" : "#ffffff", "#1b2329", theme === "dark" ? 1.1 : 0.8]} />
      <directionalLight
        position={[0.2, 8.5, 4.8]}
        intensity={theme === "dark" ? 2.3 : 1.75}
      />
      <PlateOpacityContext.Provider value={plateOpacity}>
        <group>
          <BuildPlate palette={palette} />
        </group>
      </PlateOpacityContext.Provider>
      <WheelZoomBridge controlsRef={controlsRef} />
      <PlateCenteredRotateControls controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping={false}
        enablePan
        enableZoom
        enableRotate={false}
        maxDistance={maxZoomDistance}
        minDistance={minZoomDistance}
        maxPolarAngle={Infinity}
        minPolarAngle={0}
        mouseButtons={{
          LEFT: MOUSE.ROTATE,
          MIDDLE: MOUSE.DOLLY,
          RIGHT: MOUSE.PAN
        }}
        panSpeed={0.9}
        target={buildPlateOrbitTarget}
        touches={{
          ONE: TOUCH.ROTATE,
          TWO: TOUCH.DOLLY_PAN
        }}
        zoomSpeed={0.9}
      />
    </>
  );
}

function usePlateOpacity() {
  const { camera } = useThree();
  const [isUndersideView, setIsUndersideView] = useState(false);
  const isUndersideViewRef = useRef(false);

  useFrame(() => {
    const nextIsUndersideView = camera.position.y < plateSurfaceY - 0.05;

    if (isUndersideViewRef.current !== nextIsUndersideView) {
      isUndersideViewRef.current = nextIsUndersideView;
      setIsUndersideView(nextIsUndersideView);
    }
  });

  return isUndersideView ? undersidePlateOpacity : 1;
}

function useCurrentPlateOpacity() {
  return useContext(PlateOpacityContext);
}

function isPlateOpaque(plateOpacity: number) {
  return plateOpacity > 0.95;
}

function adjustedPlateOpacity(baseOpacity: number, plateOpacity: number) {
  return baseOpacity * plateOpacity;
}

function PlateCenteredRotateControls({ controlsRef }: { controlsRef: RefObject<any> }) {
  const { camera, gl, invalidate } = useThree();
  const dragRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    cameraOffset: Vector3;
    targetOffset: Vector3;
    rightAxis: Vector3;
    upVector: Vector3;
  } | null>(null);

  useEffect(() => {
    const element = gl.domElement;
    const yawAxis = new Vector3(0, 1, 0);
    const yawQuaternion = new Quaternion();
    const pitchQuaternion = new Quaternion();

    function consumePointerEvent(event: PointerEvent) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }

    function renderPlateCenteredRotation() {
      const controls = controlsRef.current;
      const drag = dragRef.current;

      if (!controls || !drag) {
        return;
      }

      const rotatedCameraOffset = drag.cameraOffset.clone();
      const rotatedTargetOffset = drag.targetOffset.clone();
      const rotatedRightAxis = drag.rightAxis.clone();
      const rotatedUpVector = drag.upVector.clone();

      if (drag.yaw !== 0) {
        yawQuaternion.setFromAxisAngle(yawAxis, drag.yaw);
        rotatedCameraOffset.applyQuaternion(yawQuaternion);
        rotatedTargetOffset.applyQuaternion(yawQuaternion);
        rotatedRightAxis.applyQuaternion(yawQuaternion);
        rotatedUpVector.applyQuaternion(yawQuaternion);
      }

      if (drag.pitch !== 0) {
        pitchQuaternion.setFromAxisAngle(rotatedRightAxis.normalize(), drag.pitch);
        rotatedCameraOffset.applyQuaternion(pitchQuaternion);
        rotatedTargetOffset.applyQuaternion(pitchQuaternion);
        rotatedUpVector.applyQuaternion(pitchQuaternion);
      }

      camera.position.copy(buildPlateOrbitTargetVector).add(rotatedCameraOffset);
      controls.target.copy(buildPlateOrbitTargetVector).add(rotatedTargetOffset);
      camera.up.copy(rotatedUpVector.normalize());
      camera.lookAt(controls.target);
      camera.updateMatrixWorld();
      invalidate();
    }

    function handlePointerDown(event: PointerEvent) {
      if (event.button !== 0) {
        return;
      }

      consumePointerEvent(event);

      const controls = controlsRef.current;

      if (!controls) {
        return;
      }

      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        yaw: 0,
        pitch: 0,
        cameraOffset: camera.position.clone().sub(buildPlateOrbitTargetVector),
        targetOffset: controls.target.clone().sub(buildPlateOrbitTargetVector),
        rightAxis: new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).normalize(),
        upVector: camera.up.clone().normalize()
      };

      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture can fail if the browser has already released the pointer.
      }
    }

    function handlePointerMove(event: PointerEvent) {
      const drag = dragRef.current;

      if (!drag || drag.pointerId !== event.pointerId) {
        return;
      }

      consumePointerEvent(event);
      const deltaX = clampPointerDelta(event.clientX - drag.x);
      const deltaY = clampPointerDelta(event.clientY - drag.y);

      dragRef.current = {
        ...drag,
        x: event.clientX,
        y: event.clientY,
        yaw: drag.yaw - deltaX * plateCenteredRotateSensitivity,
        pitch: drag.pitch - deltaY * plateCenteredRotateSensitivity
      };
      renderPlateCenteredRotation();
    }

    function handlePointerUp(event: PointerEvent) {
      const drag = dragRef.current;

      if (!drag || drag.pointerId !== event.pointerId) {
        return;
      }

      dragRef.current = null;

      try {
        element.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release failures from already released pointers.
      }
    }

    element.addEventListener("pointerdown", handlePointerDown, { capture: true });
    element.addEventListener("pointermove", handlePointerMove, { capture: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      element.removeEventListener("pointerdown", handlePointerDown, { capture: true });
      element.removeEventListener("pointermove", handlePointerMove, { capture: true });
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [camera, controlsRef, gl, invalidate]);

  return null;
}

function clampPointerDelta(value: number) {
  return Math.max(-maxPointerDeltaPerFrame, Math.min(maxPointerDeltaPerFrame, value));
}

function WheelZoomBridge({ controlsRef }: { controlsRef: RefObject<any> }) {
  const { camera, gl, invalidate } = useThree();

  useEffect(() => {
    const element = gl.domElement;

    function handleWheel(event: WheelEvent) {
      const controls = controlsRef.current;

      if (!controls) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const target = controls.target;
      const offset = camera.position.clone().sub(target);
      const currentDistance = offset.length();
      const zoomFactor = Math.exp(event.deltaY * 0.001);
      const nextDistance = Math.min(maxZoomDistance, Math.max(minZoomDistance, currentDistance * zoomFactor));

      offset.setLength(nextDistance);
      camera.position.copy(target).add(offset);
      camera.updateProjectionMatrix();
      controls.update();
      invalidate();
    }

    element.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    return () => element.removeEventListener("wheel", handleWheel, { capture: true });
  }, [camera, controlsRef, gl, invalidate]);

  return null;
}

function BuildPlate({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const opaquePlate = isPlateOpaque(plateOpacity);

  return (
    <group>
      <mesh position={[0, -0.035, 0]}>
        <boxGeometry args={[plateWidth + 0.12, 0.08, plateDepth + 0.14]} />
        <meshStandardMaterial
          color={palette.plate}
          roughness={0.76}
          metalness={0.18}
          opacity={plateOpacity}
          transparent={!opaquePlate}
          depthWrite={opaquePlate}
        />
      </mesh>
      <mesh position={[0, 0.006, -0.08]}>
        <boxGeometry args={[plateWidth - 0.18, 0.012, plateDepth - 0.56]} />
        <meshStandardMaterial
          color={palette.plateTop}
          roughness={0.88}
          metalness={0.12}
          opacity={plateOpacity}
          transparent={!opaquePlate}
          depthWrite={opaquePlate}
        />
      </mesh>
      <TexturedPeiSurface palette={palette} />
      <PlateGrid palette={palette} />
      <PlateGuideLines palette={palette} />
      <PlateBackBand palette={palette} />
      <PlateSideLabel palette={palette} />
      <PlateCornerMarkers palette={palette} />
      <PlateCenterMark palette={palette} />
      <PlatePurgeTiles palette={palette} />
      <PlateGripDetails palette={palette} />
      <PlateBorder palette={palette} />
    </group>
  );
}

function PlateGrid({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const { majorPositions, minorPositions } = useMemo(() => {
    const major: number[] = [];
    const minor: number[] = [];
    const left = -plateWidth / 2 + 0.36;
    const right = plateWidth / 2 - 0.36;
    const back = -plateDepth / 2 + 0.42;
    const front = plateDepth / 2 - 0.56;

    for (let mm = 0; mm <= p1sPlateSizeMm; mm += p1sGridMinorMm) {
      const coord = mmToSceneCoordinate(mm);
      const target = mm % p1sGridMajorMm === 0 ? major : minor;
      if (coord >= left && coord <= right) {
        target.push(coord, plateSurfaceY + 0.014, back, coord, plateSurfaceY + 0.014, front);
      }
    }

    for (let mm = 0; mm <= p1sPlateSizeMm; mm += p1sGridMinorMm) {
      const coord = mmToSceneCoordinate(mm);
      const target = mm % p1sGridMajorMm === 0 ? major : minor;
      if (coord >= back && coord <= front) {
        target.push(left, plateSurfaceY + 0.015, coord, right, plateSurfaceY + 0.015, coord);
      }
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
        <lineBasicMaterial color={palette.gridMinor} opacity={adjustedPlateOpacity(0.3, plateOpacity)} transparent depthWrite={false} />
      </lineSegments>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[majorPositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={palette.gridMajor} opacity={adjustedPlateOpacity(0.44, plateOpacity)} transparent depthWrite={false} />
      </lineSegments>
    </group>
  );
}

function TexturedPeiSurface({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const texturePositions = useMemo(() => {
    const positions: number[] = [];
    const inset = 0.44;

    for (let index = -20; index <= 20; index += 1) {
      const x = index * 0.24;
      positions.push(x - 1.55, plateSurfaceY + 0.006, -plateDepth / 2 + inset, x + 1.55, plateSurfaceY + 0.006, plateDepth / 2 - 0.72);
    }

    return new Float32Array(positions);
  }, []);

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[texturePositions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={palette.plateTexture} opacity={adjustedPlateOpacity(0.1, plateOpacity)} transparent depthWrite={false} />
    </lineSegments>
  );
}

function PlateGuideLines({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const guidePositions = useMemo(() => {
    const left = -plateWidth / 2 + 0.35;
    const right = plateWidth / 2 - 0.35;
    const front = plateDepth / 2 - 0.56;
    const back = -plateDepth / 2 + 0.42;
    const upperGuide = -2.24;
    const lowerGuide = 1.86;

    return new Float32Array([
      left, plateSurfaceY + 0.039, back, right, plateSurfaceY + 0.039, back,
      right, plateSurfaceY + 0.039, back, right, plateSurfaceY + 0.039, front,
      right, plateSurfaceY + 0.039, front, left, plateSurfaceY + 0.039, front,
      left, plateSurfaceY + 0.039, front, left, plateSurfaceY + 0.039, back,
      left, plateSurfaceY + 0.04, upperGuide, right, plateSurfaceY + 0.04, upperGuide,
      left, plateSurfaceY + 0.04, lowerGuide, right, plateSurfaceY + 0.04, lowerGuide,
      left, plateSurfaceY + 0.041, lowerGuide + 1.05, right, plateSurfaceY + 0.041, lowerGuide + 1.05
    ]);
  }, []);

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[guidePositions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={palette.guideBlue} opacity={adjustedPlateOpacity(0.95, plateOpacity)} transparent depthWrite={false} />
    </lineSegments>
  );
}

function PlateBackBand({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();

  return (
    <group>
      <mesh position={[0, plateSurfaceY + 0.026, -plateDepth / 2 + 0.94]}>
        <boxGeometry args={[plateWidth - 0.7, 0.012, 0.08]} />
        <meshBasicMaterial color={palette.guideBlue} opacity={adjustedPlateOpacity(0.52, plateOpacity)} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, plateSurfaceY + 0.025, -plateDepth / 2 + 0.54]}>
        <boxGeometry args={[plateWidth - 0.72, 0.012, 0.018]} />
        <meshBasicMaterial color={palette.plateTexture} opacity={adjustedPlateOpacity(0.56, plateOpacity)} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function PlateSideLabel({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();

  return (
    <group>
      <Text
        position={[-plateWidth / 2 + 0.55, plateSurfaceY + 0.052, 0.02]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        fontSize={0.34}
        letterSpacing={0.006}
        anchorX="center"
        anchorY="middle"
      >
        Bambu Cool Plate
        <meshBasicMaterial color={palette.silkscreen} opacity={adjustedPlateOpacity(0.78, plateOpacity)} transparent depthWrite={false} />
      </Text>
      <Text
        position={[-plateWidth / 2 + 0.86, plateSurfaceY + 0.052, 0.02]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        fontSize={0.2}
        letterSpacing={0.025}
        anchorX="center"
        anchorY="middle"
      >
        SuperTack style
        <meshBasicMaterial color={palette.silkscreenDim} opacity={adjustedPlateOpacity(0.58, plateOpacity)} transparent depthWrite={false} />
      </Text>
    </group>
  );
}

function PlateCornerMarkers({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const markerOffset = plateDepth / 2 - 0.62;
  const markerX = plateWidth / 2 - 0.5;

  return (
    <group>
      {[
        [-markerX, -markerOffset],
        [markerX, -markerOffset],
        [-markerX, markerOffset],
        [markerX, markerOffset]
      ].map(([x, z]) => (
        <group key={`${x}-${z}`} position={[x, plateSurfaceY + 0.026, z]}>
          <mesh>
            <boxGeometry args={[0.42, 0.012, 0.026]} />
            <meshBasicMaterial color={palette.plateCorner} opacity={adjustedPlateOpacity(0.36, plateOpacity)} transparent depthWrite={false} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.026, 0.012, 0.42]} />
            <meshBasicMaterial color={palette.plateCorner} opacity={adjustedPlateOpacity(0.36, plateOpacity)} transparent depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function P1SExclusionZones({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  return (
    <group>
      {p1sBedExclusionAreas.map((area) => {
        const width = mmToSceneLength(area.width);
        const depth = mmToSceneLength(area.depth);
        const x = mmToSceneCoordinate(area.x + area.width / 2);
        const z = mmToSceneCoordinate(area.z + area.depth / 2);

        return (
          <group key={area.name} position={[x, plateSurfaceY + 0.018, z]}>
            <mesh>
              <boxGeometry args={[width, 0.01, depth]} />
              <meshBasicMaterial color={palette.exclusion} opacity={0.18} transparent depthWrite={false} />
            </mesh>
            <ExclusionZoneBorder width={width} depth={depth} palette={palette} />
          </group>
        );
      })}
    </group>
  );
}

function ExclusionZoneBorder({
  width,
  depth,
  palette
}: {
  width: number;
  depth: number;
  palette: (typeof palettes)[ViewerTheme];
}) {
  const thickness = 0.018;

  return (
    <group>
      <mesh position={[0, 0.008, -depth / 2]}>
        <boxGeometry args={[width, thickness, thickness]} />
        <meshBasicMaterial color={palette.exclusionBorder} opacity={0.32} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.008, depth / 2]}>
        <boxGeometry args={[width, thickness, thickness]} />
        <meshBasicMaterial color={palette.exclusionBorder} opacity={0.32} transparent depthWrite={false} />
      </mesh>
      <mesh position={[-width / 2, 0.008, 0]}>
        <boxGeometry args={[thickness, thickness, depth]} />
        <meshBasicMaterial color={palette.exclusionBorder} opacity={0.32} transparent depthWrite={false} />
      </mesh>
      <mesh position={[width / 2, 0.008, 0]}>
        <boxGeometry args={[thickness, thickness, depth]} />
        <meshBasicMaterial color={palette.exclusionBorder} opacity={0.32} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function PlateCenterMark({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const centerPositions = useMemo(
    () =>
      new Float32Array([
        -0.26,
        plateSurfaceY + 0.035,
        0,
        0.26,
        plateSurfaceY + 0.035,
        0,
        0,
        plateSurfaceY + 0.036,
        -0.26,
        0,
        plateSurfaceY + 0.036,
        0.26
      ]),
    []
  );

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[centerPositions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={palette.centerMark} opacity={adjustedPlateOpacity(0.18, plateOpacity)} transparent depthWrite={false} />
    </lineSegments>
  );
}

function PlatePurgeTiles({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const tileSize = 0.2;
  const startX = -plateWidth / 2 + 0.46;
  const startZ = plateDepth / 2 - 1.1;

  return (
    <group>
      {Array.from({ length: 9 }).map((_, index) => {
        const column = index % 3;
        const row = Math.floor(index / 3);

        return (
          <mesh key={index} position={[startX + column * tileSize, plateSurfaceY + 0.048, startZ + row * tileSize]}>
            <boxGeometry args={[tileSize - 0.01, 0.018, tileSize - 0.01]} />
            <meshBasicMaterial color={palette.purgeTile} opacity={adjustedPlateOpacity(0.84, plateOpacity)} transparent depthWrite={false} />
          </mesh>
        );
      })}
      <mesh position={[startX + tileSize * 1.5, plateSurfaceY + 0.061, startZ + tileSize * 1.5]}>
        <boxGeometry args={[tileSize * 3.06, 0.012, 0.018]} />
        <meshBasicMaterial color={palette.purgeTileLine} opacity={adjustedPlateOpacity(0.4, plateOpacity)} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function PlateGripDetails({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();

  return (
    <group>
      <mesh position={[0, plateSurfaceY + 0.018, plateDepth / 2 - 0.22]}>
        <boxGeometry args={[1.9, 0.018, 0.17]} />
        <meshBasicMaterial color={palette.plateEdge} opacity={adjustedPlateOpacity(0.94, plateOpacity)} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, plateSurfaceY + 0.031, plateDepth / 2 - 0.38]}>
        <boxGeometry args={[1.55, 0.014, 0.045]} />
        <meshBasicMaterial color={palette.plateTexture} opacity={adjustedPlateOpacity(0.62, plateOpacity)} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, plateSurfaceY + 0.044, plateDepth / 2 + 0.005]}>
        <boxGeometry args={[3.72, 0.024, 0.1]} />
        <meshBasicMaterial color={palette.labelSurface} opacity={adjustedPlateOpacity(0.95, plateOpacity)} transparent depthWrite={false} />
      </mesh>
      <Text
        position={[0.28, plateSurfaceY + 0.062, plateDepth / 2 + 0.018]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.073}
        letterSpacing={0.055}
        anchorX="center"
        anchorY="middle"
      >
        PLA / PETG        Bambu Cool Plate &lt;SuperTack&gt;
        <meshBasicMaterial color={palette.labelText} opacity={adjustedPlateOpacity(0.88, plateOpacity)} transparent depthWrite={false} />
      </Text>
      <mesh position={[-1.58, plateSurfaceY + 0.062, plateDepth / 2 + 0.018]}>
        <boxGeometry args={[0.11, 0.012, 0.045]} />
        <meshBasicMaterial color={palette.labelText} opacity={adjustedPlateOpacity(0.72, plateOpacity)} transparent depthWrite={false} />
      </mesh>
      <mesh position={[-1.42, plateSurfaceY + 0.062, plateDepth / 2 + 0.018]}>
        <boxGeometry args={[0.11, 0.012, 0.045]} />
        <meshBasicMaterial color={palette.labelText} opacity={adjustedPlateOpacity(0.72, plateOpacity)} transparent depthWrite={false} />
      </mesh>
      <Text
        position={[plateWidth / 2 + 0.22, plateSurfaceY + 0.07, plateDepth / 2 - 0.48]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.13}
        letterSpacing={0.06}
        anchorX="center"
        anchorY="middle"
      >
        01
        <meshBasicMaterial color={palette.warning} opacity={adjustedPlateOpacity(0.9, plateOpacity)} transparent depthWrite={false} />
      </Text>
      <mesh position={[plateWidth / 2 - 0.28, plateSurfaceY + 0.034, plateDepth / 2 - 0.08]} rotation={[0, -0.6, 0]}>
        <boxGeometry args={[0.4, 0.018, 0.08]} />
        <meshBasicMaterial color={palette.plateTexture} opacity={adjustedPlateOpacity(0.46, plateOpacity)} transparent depthWrite={false} />
      </mesh>
      <mesh position={[-plateWidth / 2 + 0.08, plateSurfaceY + 0.043, plateDepth / 2 - 0.16]}>
        <boxGeometry args={[0.08, 0.018, 0.52]} />
        <meshBasicMaterial color={palette.warning} opacity={adjustedPlateOpacity(0.92, plateOpacity)} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function PlateBorder({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const opaquePlate = isPlateOpaque(plateOpacity);

  return (
    <group position={[0, 0.055, 0]}>
      <mesh position={[0, 0, -plateDepth / 2]}>
        <boxGeometry args={[plateWidth + 0.1, 0.052, 0.052]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={adjustedPlateOpacity(0.62, plateOpacity)} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[0, 0, plateDepth / 2]}>
        <boxGeometry args={[plateWidth + 0.1, 0.052, 0.052]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={adjustedPlateOpacity(0.62, plateOpacity)} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[-plateWidth / 2, 0, 0]}>
        <boxGeometry args={[0.052, 0.052, plateDepth + 0.08]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={adjustedPlateOpacity(0.62, plateOpacity)} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[plateWidth / 2, 0, 0]}>
        <boxGeometry args={[0.052, 0.052, plateDepth + 0.08]} />
        <meshBasicMaterial color={palette.plateBorder} transparent opacity={adjustedPlateOpacity(0.62, plateOpacity)} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[0, -0.02, -plateDepth / 2 - 0.045]}>
        <boxGeometry args={[plateWidth + 0.1, 0.09, 0.055]} />
        <meshBasicMaterial color={palette.plateEdge} transparent={!opaquePlate} opacity={plateOpacity} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[0, -0.02, plateDepth / 2 + 0.045]}>
        <boxGeometry args={[plateWidth + 0.1, 0.09, 0.055]} />
        <meshBasicMaterial color={palette.plateEdge} transparent={!opaquePlate} opacity={plateOpacity} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[-plateWidth / 2 + 0.42, -0.012, plateDepth / 2 + 0.035]}>
        <boxGeometry args={[0.72, 0.08, 0.1]} />
        <meshBasicMaterial color={palette.plateEdge} transparent={!opaquePlate} opacity={plateOpacity} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[plateWidth / 2 - 0.42, -0.012, plateDepth / 2 + 0.035]}>
        <boxGeometry args={[0.72, 0.08, 0.1]} />
        <meshBasicMaterial color={palette.plateEdge} transparent={!opaquePlate} opacity={plateOpacity} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[-plateWidth / 2 - 0.045, -0.02, 0]}>
        <boxGeometry args={[0.055, 0.09, plateDepth + 0.1]} />
        <meshBasicMaterial color={palette.plateEdge} transparent={!opaquePlate} opacity={plateOpacity} depthWrite={opaquePlate} />
      </mesh>
      <mesh position={[plateWidth / 2 + 0.045, -0.02, 0]}>
        <boxGeometry args={[0.055, 0.09, plateDepth + 0.1]} />
        <meshBasicMaterial color={palette.plateEdge} transparent={!opaquePlate} opacity={plateOpacity} depthWrite={opaquePlate} />
      </mesh>
    </group>
  );
}

function mmToSceneCoordinate(mm: number) {
  return mm * sceneUnitsPerMm - p1sPlateSize / 2;
}

function mmToSceneLength(mm: number) {
  return mm * sceneUnitsPerMm;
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
