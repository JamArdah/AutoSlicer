import type { ReactNode } from "react";
import { Box, Crosshair, Upload } from "lucide-react";

export function WorkspaceFrame({
  children,
  plateVariant = "loaded"
}: {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  plateVariant?: "loaded" | "empty" | "dimmed";
}) {
  return (
    <div className={`workspace-frame workspace-frame--${plateVariant}`}>
      <div className="plate-zone">
        <BuildPlateGraphic variant={plateVariant} />
        {children ? <div className="workspace-overlay">{children}</div> : null}
      </div>
    </div>
  );
}

export function BuildPlateGraphic({ variant = "loaded" }: { variant?: "loaded" | "empty" | "dimmed" }) {
  return (
    <div className={`build-plate-graphic build-plate-graphic--${variant}`}>
      <div className="plate-label">AutoSlicer Plate 01</div>
      <div className="plate-grid" />
      <div className="plate-border" />
      <div className="plate-model">
        {variant === "empty" ? (
          <div className="upload-target">
            <Upload size={28} />
            <strong>Drop STL / 3MF here</strong>
            <span>Mock upload target</span>
          </div>
        ) : (
          <>
            <div className="model-slab" />
            <div className="model-shadow" />
          </>
        )}
      </div>
      <div className="plate-axis">
        <span>X</span>
        <span>Y</span>
        <span>Z</span>
      </div>
      <div className="view-cube">
        <Box size={18} />
        <span>Top</span>
        <small>Front</small>
      </div>
      <div className="plate-footer">
        <Crosshair size={13} />
        bracket-arm-v04.stl / 142k triangles / mock transform saved
      </div>
    </div>
  );
}
