import { createContext, useContext, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, Text, TransformControls } from "@react-three/drei";
import { AlertTriangle, Box as BoxIcon, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { Box3, Euler, Group, MOUSE, Shape, TOUCH, Vector3 } from "three";
import { transformFromHandle } from '../../lib/modelTransform';
import { useMockUI } from '../MockUI';
import { rotatePlateView } from "../../lib/viewerOrbit";
import { sceneUnitsPerMm, type ImportedModel } from "../../lib/modelImport";
import { useModelProject } from "../ModelProjectContext";
import { useProjectFile } from "../ProjectFileContext";
import { useOrca } from "../OrcaContext";
import { bedLabels, type BuildVolume } from "../../lib/orca";
import { ModelAnalysisPanel } from '../ModelAnalysisPanel';
import { platePolygons } from '../../lib/plateGeometry';

type ViewerTheme = "dark" | "light";

const p1sPlateSizeMm = 256;
const p1sPlateSize = 7.2;
const plateWidth = p1sPlateSize;
const plateDepth = p1sPlateSize;
const p1sGridMinorMm = 10;
const p1sGridMajorMm = 50;
const minZoomDistance = 1.2;
const maxZoomDistance = 300;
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
    background: "#343a40",
    plate: "#111315",
    plateTop: "#292a28",
    plateTexture: "#28524f",
    plateBorder: "#328a83",
    plateEdge: "#0d0f10",
    plateCorner: "#70e1d9",
    gridMinor: "#397a75",
    gridMajor: "#4bcfc5",
    centerMark: "#70ded6",
    silkscreen: "#7ce7df",
    silkscreenDim: "#4fa69f",
    warning: "#22cdbf",
    exclusion: "#c89536",
    exclusionBorder: "#f0c267",
    labelSurface: "#dad7d0",
    labelText: "#37383d",
    purgeTile: "#b9b4ab",
    purgeTileLine: "#4a4d55",
    guideBlue: "#3fcac0",
    model: "#15d4ca",
    modelEdge: "#a2fff9",
    shadow: "#10161a"
  },
  light: {
    background: "#d8e0e4",
    plate: "#12161a",
    plateTop: "#30312e",
    plateTexture: "#3b6864",
    plateBorder: "#3f918b",
    plateEdge: "#11151a",
    plateCorner: "#43c9c0",
    gridMinor: "#4a817d",
    gridMajor: "#2eaaa1",
    centerMark: "#35b8af",
    silkscreen: "#2eb7ad",
    silkscreenDim: "#4c8f89",
    warning: "#1eaa9f",
    exclusion: "#b87924",
    exclusionBorder: "#e0ad59",
    labelSurface: "#e4e0d8",
    labelText: "#37383d",
    purgeTile: "#c8c3ba",
    purgeTileLine: "#565a63",
    guideBlue: "#2bb5ab",
    model: "#078f8b",
    modelEdge: "#053f3e",
    shadow: "#161d21"
  }
} as const;

export function BuildPlateViewer() {
  const theme = useViewerTheme();
  const { importedModel, importStatus } = useModelProject();
  const { importModel: openModelPicker, newProject: clearImportedModel } = useProjectFile();
  const { buildVolume, selection, printer } = useOrca();
  const bedLabel = bedLabels[selection.bed] ?? "Select bed surface";

  return (
    <section className="build-plate-viewer" data-viewer-theme={theme} aria-label="Interactive 3D build plate viewer">
      <Canvas
        className="build-plate-viewer__canvas"
        camera={{ position: [0, 8.8, 8.15], fov: 36, near: 0.1, far: 600 }}
        dpr={1}
        flat
        frameloop="always"
        shadows
        gl={{ alpha: false, antialias: false, powerPreference: "high-performance", stencil: false }}
        performance={{ min: 0.5, debounce: 200 }}
      >
        <SlicerScene theme={theme} importedModel={importedModel} buildVolume={buildVolume} />
      </Canvas>
      {importStatus === "loading" ? (
        <div className="build-plate-viewer__loading" role="status">
          <Loader2 size={15} />
          Reading model locally
        </div>
      ) : null}
      {importedModel ? (
        <ModelInfoCard model={importedModel} buildVolume={buildVolume} onReplace={openModelPicker} onRemove={clearImportedModel} />
      ) : null}
      <div className="build-plate-viewer__hint">{buildVolume ? `${printer?.name} · ${buildVolume.width} × ${buildVolume.depth} × ${buildVolume.height} mm · ${bedLabel}` : "256 × 256 mm preview plate · Choose your printer in Orca setup"} / drag empty space to orbit / drag a tool handle to edit / wheel to zoom / right-drag to pan</div>
    </section>
  );
}

function SlicerScene({ theme, importedModel, buildVolume }: { theme: ViewerTheme; importedModel: ImportedModel | null; buildVolume: BuildVolume | null }) {
  const palette = palettes[theme];
  const controlsRef = useRef<any>(null);
  const transformRef = useRef<any>(null);
  const plateOpacity = usePlateOpacity();

  return (
    <>
      <color attach="background" args={[palette.background]} />
      <ambientLight intensity={theme === "dark" ? 0.55 : 0.72} />
      <hemisphereLight args={[theme === "dark" ? "#d9f7ff" : "#ffffff", "#1b2329", theme === "dark" ? 1.1 : 0.8]} />
      <directionalLight
        position={[0.2, 8.5, 4.8]}
        intensity={theme === "dark" ? 2.3 : 1.75}
        castShadow
      />
      <PlateOpacityContext.Provider value={plateOpacity}>
        <group>
          {buildVolume ? <ProfileBuildPlate palette={palette} volume={buildVolume} /> : <BuildPlate palette={palette} />}
        </group>
      </PlateOpacityContext.Provider>
      {importedModel ? (
        <>
          <primitive key={importedModel.id} object={importedModel.object} />
          <ContactShadows
            key={importedModel.revision}
            position={[0, plateSurfaceY + 0.006, 0]}
            opacity={0.34}
            scale={7}
            blur={2.4}
            far={7}
            resolution={512}
            frames={1}
            color="#071011"
          />
        </>
      ) : null}
      <ImportedModelCameraFramer importedModel={importedModel} buildVolume={buildVolume} controlsRef={controlsRef} />
      <WheelZoomBridge controlsRef={controlsRef} />
      <PlateCenteredRotateControls controlsRef={controlsRef} transformRef={transformRef} />
      {importedModel && <ModelHandles model={importedModel} transformRef={transformRef}/>}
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

function ModelHandles({ model, transformRef }: { model: ImportedModel; transformRef: RefObject<any> }) {
  const { activeTool, uniformScale, updateTransform, finishTransform, importStatus } = useModelProject();
  const { showToast } = useMockUI();
  const proxy = useMemo(() => new Group(), []);
  const mode = activeTool === 'Move' ? 'translate' : activeTool === 'Rotate' ? 'rotate' : 'scale';
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ transform: ImportedModel['transform']; position: Vector3 } | null>(null);
  useEffect(() => {
    if (dragging) return;
    const center = new Box3().setFromObject(model.object).getCenter(new Vector3());
    proxy.position.set(center.x, -center.z, center.y - 0.052);
    const angles = mode === 'translate' ? [0, 0, 0] : model.transform.rotation.map(v => v * Math.PI / 180);
    proxy.rotation.set(angles[0], angles[1], angles[2], 'XYZ');
    proxy.scale.set(...model.transform.scale.map(v => v / 100) as [number, number, number]);
    proxy.updateMatrixWorld(true);
  }, [model, proxy, mode, dragging]);
  if (!['Move', 'Rotate', 'Scale'].includes(activeTool ?? '') || importStatus !== 'ready') return null;
  return <>
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.052, 0]}><primitive object={proxy}/></group>
    <TransformControls ref={transformRef} object={proxy} mode={mode} space="local" size={0.8}
      onMouseDown={() => { start.current = { transform: model.transform, position: proxy.position.clone() }; setDragging(true); }}
      onMouseUp={() => { if (start.current) finishTransform(start.current.transform); start.current = null; setDragging(false); }}
      onObjectChange={() => {
        if (!start.current) return;
        try { updateTransform(transformFromHandle(start.current.transform, mode, start.current.position, proxy.position, proxy.quaternion, proxy.scale, uniformScale), false); }
        catch (e) { showToast(String(e), 'warn'); }
      }}/>
  </>;
}

function ImportedModelCameraFramer({
  importedModel,
  buildVolume,
  controlsRef
}: {
  importedModel: ImportedModel | null;
  buildVolume: BuildVolume | null;
  controlsRef: RefObject<any>;
}) {
  const { camera, invalidate } = useThree();

  useEffect(() => {
    importedModel?.object.updateMatrixWorld(true);
    const size = importedModel ? new Box3().setFromObject(importedModel.object).getSize(new Vector3()) : new Vector3();
    const target = new Vector3(0, Math.min(Math.max(size.y * 0.28, plateSurfaceY), 2.4), 0);
    const direction = new Vector3(0, 0.73, 0.68).normalize();
    const fov = "fov" in camera && typeof camera.fov === "number" ? camera.fov : 36;
    const plateSpan = buildVolume ? Math.max(buildVolume.width, buildVolume.depth) * sceneUnitsPerMm + 0.5 : 7.7;
    const widestSpan = Math.max(plateSpan, size.x, size.z, size.y * 1.35);
    const fittedDistance = (widestSpan / (2 * Math.tan((fov * Math.PI) / 360))) * 1.08;
    const distance = Math.max(12, Math.min(fittedDistance, maxZoomDistance - 1));

    camera.position.copy(target).add(direction.multiplyScalar(distance));
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
    camera.updateProjectionMatrix();

    const controls = controlsRef.current;
    if (controls) {
      controls.target.copy(target);
      controls.update();
    }

    invalidate();
  }, [camera, controlsRef, importedModel?.id, buildVolume, invalidate]);

  return null;
}

function ModelInfoCard({
  model,
  buildVolume,
  onReplace,
  onRemove
}: {
  model: ImportedModel;
  buildVolume: BuildVolume | null;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const dimensions = model.dimensionsMm.map((value) => formatDimension(value)).join(" x ");
  const { placementError } = useModelProject();
  const warnings = [...model.warnings];
  if (!buildVolume) warnings.push("Select an Orca printer to check model dimensions against its build volume.");
  else {
    if (placementError) warnings.push(placementError);
  }

  return (
    <article className="model-info-card" aria-label="Imported model information">
      <header>
        <span className="model-info-card__icon" aria-hidden="true">
          <BoxIcon size={16} />
        </span>
        <span>
          <strong title={model.fileName}>{model.fileName}</strong>
          <small>{model.format.toUpperCase()} · {formatFileSize(model.fileSizeBytes)}</small>
        </span>
      </header>
      <dl>
        <div>
          <dt>Size</dt>
          <dd>{dimensions} mm</dd>
        </div>
        <div>
          <dt>Geometry</dt>
          <dd>{model.triangleCount.toLocaleString()} triangles · {model.meshCount} {model.meshCount === 1 ? "mesh" : "meshes"}</dd>
        </div>
      </dl>
      <ModelAnalysisPanel />
      {warnings.map((warning) => (
        <p className="model-info-card__warning" key={warning}>
          <AlertTriangle size={13} />
          {warning}
        </p>
      ))}
      <footer>
        <button type="button" onClick={onReplace}>
          <RefreshCw size={13} />
          Replace
        </button>
        <button type="button" onClick={onRemove}>
          <Trash2 size={13} />
          Remove
        </button>
      </footer>
    </article>
  );
}

function formatDimension(value: number) {
  return value >= 100 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "");
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

function PlateCenteredRotateControls({ controlsRef, transformRef }: { controlsRef: RefObject<any>; transformRef: RefObject<any> }) {
  const { camera, gl, invalidate } = useThree();
  const dragRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    cameraOffset: Vector3;
    targetOffset: Vector3;
  } | null>(null);

  useEffect(() => {
    const element = gl.domElement;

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

      drag.pitch = rotatePlateView(camera, controls.target, buildPlateOrbitTargetVector, drag.cameraOffset, drag.targetOffset, drag.yaw, drag.pitch);
      invalidate();
    }

    function handlePointerDown(event: PointerEvent) {
      if (event.button !== 0 || transformRef.current?.axis || transformRef.current?.dragging) {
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
        targetOffset: controls.target.clone().sub(buildPlateOrbitTargetVector)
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
  }, [camera, controlsRef, transformRef, gl, invalidate]);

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

function ProfileBuildPlate({ palette, volume }: { palette: (typeof palettes)[ViewerTheme]; volume: BuildVolume }) {
  const opacity = useCurrentPlateOpacity();
  const { shape, lines, excludedShapes } = useMemo(() => {
    const centerX = volume.minX + volume.width / 2;
    const centerY = volume.minY + volume.depth / 2;
    let checked;
    try { checked = platePolygons(volume); } catch { return { shape: new Shape(), lines: new Float32Array(), excludedShapes: [] }; }
    const polygon = checked.polygon.map(([x, y]) => [(x - centerX) * sceneUnitsPerMm, (y - centerY) * sceneUnitsPerMm]);
    const excludedShapes = checked.exclusions.map(points => { const outline = new Shape(); points.forEach(([x,y],i) => i ? outline.lineTo((x-centerX)*sceneUnitsPerMm,(y-centerY)*sceneUnitsPerMm) : outline.moveTo((x-centerX)*sceneUnitsPerMm,(y-centerY)*sceneUnitsPerMm)); outline.closePath(); return outline; });
    const shape = new Shape();
    polygon.forEach(([x, y], index) => index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y));
    shape.closePath();
    const positions: number[] = [];
    // Clip 10 mm grid lines to the profile polygon, including circular/nonrectangular beds.
    for (const axis of [0, 1]) {
      const start = axis === 0 ? volume.minX : volume.minY;
      const span = axis === 0 ? volume.width : volume.depth;
      const center = axis === 0 ? centerX : centerY;
      for (let mm = Math.ceil(start / 10) * 10; mm < start + span; mm += 10) {
        const coordinate = (mm - center) * sceneUnitsPerMm;
        const crossings: number[] = [];
        polygon.forEach((a, index) => {
          const b = polygon[(index + 1) % polygon.length];
          if ((a[axis] <= coordinate && b[axis] > coordinate) || (b[axis] <= coordinate && a[axis] > coordinate)) {
            crossings.push(a[1 - axis] + (coordinate - a[axis]) * (b[1 - axis] - a[1 - axis]) / (b[axis] - a[axis]));
          }
        });
        crossings.sort((a, b) => a - b);
        for (let index = 0; index + 1 < crossings.length; index += 2) {
          if (axis === 0) positions.push(coordinate, plateSurfaceY + 0.02, -crossings[index], coordinate, plateSurfaceY + 0.02, -crossings[index + 1]);
          else positions.push(crossings[index], plateSurfaceY + 0.02, -coordinate, crossings[index + 1], plateSurfaceY + 0.02, -coordinate);
        }
      }
    }
    return { shape, lines: new Float32Array(positions), excludedShapes };
  }, [volume]);
  return <group>
    {excludedShapes.map((outline,i) => <mesh key={i} position={[0,plateSurfaceY+0.025,0]} rotation={[-Math.PI/2,0,0]}><shapeGeometry args={[outline]}/><meshBasicMaterial color="#e5a53d" side={2} transparent opacity={opacity*0.55} depthWrite={false}/></mesh>)}
    <mesh position={[0, plateSurfaceY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <shapeGeometry args={[shape]} />
      <meshStandardMaterial color={palette.plateTop} roughness={0.9} side={2} transparent opacity={opacity} depthWrite={opacity === 1} />
    </mesh>
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[lines, 3]} /></bufferGeometry>
      <lineBasicMaterial color={palette.gridMajor} transparent opacity={opacity * 0.3} depthWrite={false} />
    </lineSegments>
  </group>;
}

function BuildPlate({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const opaquePlate = isPlateOpaque(plateOpacity);
  const bodyShape = useMemo(() => createRoundedRectangleShape(plateWidth + 0.04, plateDepth + 0.04, 0.22), []);
  const surfaceShape = useMemo(() => createRoundedRectangleShape(plateWidth - 0.16, plateDepth - 0.2, 0.19), []);

  return (
    <group>
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <extrudeGeometry args={[bodyShape, { depth: 0.075, bevelEnabled: false, curveSegments: 6 }]} />
        <meshStandardMaterial
          color={palette.plate}
          roughness={0.48}
          metalness={0.58}
          opacity={plateOpacity}
          transparent={!opaquePlate}
          depthWrite={opaquePlate}
        />
      </mesh>
      <mesh position={[0, 0.038, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[surfaceShape, 6]} />
        <meshStandardMaterial
          color={palette.plateTop}
          roughness={0.96}
          metalness={0.05}
          opacity={plateOpacity}
          transparent={!opaquePlate}
          depthWrite={opaquePlate}
        />
      </mesh>
      <BambuStylePeiTexture palette={palette} />
      <BambuStyleMeasurementGrid palette={palette} />
      <BambuStyleRearDock palette={palette} />
      <BambuStyleFrontGrip palette={palette} />
    </group>
  );
}

function BambuStylePeiTexture({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const texturePositions = useMemo(() => {
    const positions: number[] = [];

    for (let x = -3.38; x <= 3.38; x += 0.24) {
      for (let z = -3.3; z <= 3.25; z += 0.24) {
        positions.push(x, plateSurfaceY + 0.004, z, x + 0.075, plateSurfaceY + 0.004, z + 0.075);
      }
    }

    return new Float32Array(positions);
  }, []);

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[texturePositions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        color={palette.plateTexture}
        opacity={adjustedPlateOpacity(0.05, plateOpacity)}
        transparent
        depthWrite={false}
      />
    </lineSegments>
  );
}

function BambuStyleMeasurementGrid({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const { majorPositions, minorPositions } = useMemo(() => {
    const major: number[] = [];
    const minor: number[] = [];
    const edge = 3.36;

    for (let mm = 0; mm <= 250; mm += p1sGridMinorMm) {
      const coord = mmToSceneCoordinate(mm);
      const target = mm % p1sGridMajorMm === 0 ? major : minor;
      target.push(coord, plateSurfaceY + 0.018, -edge, coord, plateSurfaceY + 0.018, edge);
      target.push(-edge, plateSurfaceY + 0.019, coord, edge, plateSurfaceY + 0.019, coord);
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
        <lineBasicMaterial color={palette.gridMinor} opacity={adjustedPlateOpacity(0.15, plateOpacity)} transparent depthWrite={false} />
      </lineSegments>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[majorPositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={palette.gridMajor} opacity={adjustedPlateOpacity(0.42, plateOpacity)} transparent depthWrite={false} />
      </lineSegments>
    </group>
  );
}

function BambuStyleCoordinateLabels({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const coordinates = [0, 50, 100, 150, 200, 250];

  return (
    <group>
      {coordinates.map((mm) => {
        const coord = mmToSceneCoordinate(mm);

        return (
          <group key={mm}>
            <Text
              position={[coord, plateSurfaceY + 0.045, -3.43]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.08}
              anchorX="center"
              anchorY="middle"
            >
              {mm}
              <meshBasicMaterial color={palette.silkscreenDim} opacity={adjustedPlateOpacity(0.62, plateOpacity)} transparent depthWrite={false} />
            </Text>
            <Text
              position={[-3.43, plateSurfaceY + 0.045, coord]}
              rotation={[-Math.PI / 2, 0, Math.PI / 2]}
              fontSize={0.08}
              anchorX="center"
              anchorY="middle"
            >
              {mm}
              <meshBasicMaterial color={palette.silkscreenDim} opacity={adjustedPlateOpacity(0.62, plateOpacity)} transparent depthWrite={false} />
            </Text>
          </group>
        );
      })}
    </group>
  );
}

function BambuStyleRegistrationMarks({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const corners = [
    [-3.28, -3.28, 1, 1],
    [3.28, -3.28, -1, 1],
    [-3.28, 3.28, 1, -1],
    [3.28, 3.28, -1, -1]
  ] as const;

  return (
    <group>
      {corners.map(([x, z, xDirection, zDirection]) => (
        <group key={`${x}-${z}`} position={[x, plateSurfaceY + 0.03, z]}>
          <mesh position={[xDirection * 0.13, 0, 0]}>
            <boxGeometry args={[0.28, 0.012, 0.025]} />
            <meshBasicMaterial color={palette.plateCorner} opacity={adjustedPlateOpacity(0.72, plateOpacity)} transparent depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, zDirection * 0.13]}>
            <boxGeometry args={[0.025, 0.012, 0.28]} />
            <meshBasicMaterial color={palette.plateCorner} opacity={adjustedPlateOpacity(0.72, plateOpacity)} transparent depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BambuStyleRearDock({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const opaquePlate = isPlateOpaque(plateOpacity);
  const tabShape = useMemo(() => createRoundedRectangleShape(0.8, 0.25, 0.1), []);

  return (
    <group>
      {[-2.55, 2.55].map((x) => (
        <group key={x} position={[x, -0.002, -3.7]}>
          <mesh position={[0, -0.033, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <extrudeGeometry args={[tabShape, { depth: 0.065, bevelEnabled: false, curveSegments: 5 }]} />
            <meshStandardMaterial color={palette.plate} roughness={0.46} metalness={0.62} opacity={plateOpacity} transparent={!opaquePlate} depthWrite={opaquePlate} />
          </mesh>
          <mesh position={[0, 0.041, -0.015]}>
            <boxGeometry args={[0.28, 0.012, 0.035]} />
            <meshBasicMaterial color={palette.plateBorder} opacity={adjustedPlateOpacity(0.38, plateOpacity)} transparent depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BambuStyleFrontGrip({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();
  const opaquePlate = isPlateOpaque(plateOpacity);
  const gripShape = useMemo(() => createRoundedRectangleShape(2.45, 0.28, 0.14), []);

  return (
    <group>
      <mesh position={[0, -0.035, 3.68]} rotation={[-Math.PI / 2, 0, 0]}>
        <extrudeGeometry args={[gripShape, { depth: 0.068, bevelEnabled: false, curveSegments: 6 }]} />
        <meshStandardMaterial color={palette.plate} roughness={0.5} metalness={0.62} opacity={plateOpacity} transparent={!opaquePlate} depthWrite={opaquePlate} />
      </mesh>
      <Text
        position={[0, plateSurfaceY + 0.034, 3.67]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.068}
        letterSpacing={0.13}
        anchorX="center"
        anchorY="middle"
      >
        TEXTURED PEI
        <meshBasicMaterial color={palette.silkscreenDim} opacity={adjustedPlateOpacity(0.62, plateOpacity)} transparent depthWrite={false} />
      </Text>
    </group>
  );
}

function BambuStyleSurfaceLabels({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();

  return (
    <group>
      <Text
        position={[-3.19, plateSurfaceY + 0.047, 0.35]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        fontSize={0.19}
        letterSpacing={0.08}
        anchorX="center"
        anchorY="middle"
      >
        TEXTURED PEI
        <meshBasicMaterial color={palette.silkscreen} opacity={adjustedPlateOpacity(0.64, plateOpacity)} transparent depthWrite={false} />
      </Text>
      <Text
        position={[-2.96, plateSurfaceY + 0.047, 0.35]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        fontSize={0.085}
        letterSpacing={0.08}
        anchorX="center"
        anchorY="middle"
      >
        256 x 256 mm
        <meshBasicMaterial color={palette.silkscreenDim} opacity={adjustedPlateOpacity(0.54, plateOpacity)} transparent depthWrite={false} />
      </Text>
      <Text
        position={[2.55, plateSurfaceY + 0.047, 3.17]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.075}
        letterSpacing={0.055}
        anchorX="center"
        anchorY="middle"
      >
        CLEAN SURFACE BEFORE PRINTING
        <meshBasicMaterial color={palette.silkscreenDim} opacity={adjustedPlateOpacity(0.5, plateOpacity)} transparent depthWrite={false} />
      </Text>
      <mesh position={[-3.47, plateSurfaceY + 0.034, 3.08]}>
        <boxGeometry args={[0.075, 0.014, 0.56]} />
        <meshBasicMaterial color={palette.warning} opacity={adjustedPlateOpacity(0.9, plateOpacity)} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function BambuStyleEdgeFinish({ palette }: { palette: (typeof palettes)[ViewerTheme] }) {
  const plateOpacity = useCurrentPlateOpacity();

  return (
    <group>
      {[
        [0, -3.48, 6.96, 0.028],
        [0, 3.42, 6.96, 0.028],
        [-3.48, -0.03, 0.028, 6.86],
        [3.48, -0.03, 0.028, 6.86]
      ].map(([x, z, width, depth], index) => (
        <mesh key={index} position={[x, plateSurfaceY + 0.028, z]}>
          <boxGeometry args={[width, 0.012, depth]} />
          <meshBasicMaterial color={palette.plateBorder} opacity={adjustedPlateOpacity(0.56, plateOpacity)} transparent depthWrite={false} />
        </mesh>
      ))}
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

function createRoundedRectangleShape(width: number, depth: number, radius: number) {
  const shape = new Shape();
  const left = -width / 2;
  const right = width / 2;
  const back = -depth / 2;
  const front = depth / 2;

  shape.moveTo(left + radius, back);
  shape.lineTo(right - radius, back);
  shape.quadraticCurveTo(right, back, right, back + radius);
  shape.lineTo(right, front - radius);
  shape.quadraticCurveTo(right, front, right - radius, front);
  shape.lineTo(left + radius, front);
  shape.quadraticCurveTo(left, front, left, front - radius);
  shape.lineTo(left, back + radius);
  shape.quadraticCurveTo(left, back, left + radius, back);
  shape.closePath();

  return shape;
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
