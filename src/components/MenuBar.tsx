import { ChevronLeft, ChevronRight, File, RotateCcw, Save, Settings2 } from "lucide-react";
import { IconButton } from "./controls";

export function MenuBar() {
  return (
    <header className="menu-bar">
      <div className="menu-bar__left">
        <span className="menu-bar__menu">File</span>
        <span className="menu-bar__menu">Edit</span>
        <span className="menu-bar__menu">View</span>
        <span className="menu-bar__divider" />
        <IconButton icon={File} label="New project" />
        <IconButton icon={Save} label="Save disabled in mock mode" disabled />
        <IconButton icon={ChevronLeft} label="Back" disabled />
        <IconButton icon={ChevronRight} label="Forward" disabled />
        <IconButton icon={RotateCcw} label="Reset" disabled />
      </div>
      <div className="menu-bar__title">Untitled - AutoSlicer</div>
      <div className="menu-bar__right">
        <span>Mock session</span>
        <IconButton icon={Settings2} label="Preferences" />
      </div>
    </header>
  );
}
