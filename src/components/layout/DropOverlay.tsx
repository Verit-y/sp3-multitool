import { useEffect, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { confirm } from "@tauri-apps/plugin-dialog";
import { PackagePlus } from "lucide-react";
import { api } from "../../lib/tauri";
import { useAppStore } from "../../stores/useAppStore";

/** Global drag-and-drop installer: drop a package file onto the window to install. */
export function DropOverlay() {
  const [hovering, setHovering] = useState(false);
  const { pushToast, setLogOpen } = useAppStore();

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    getCurrentWebview()
      .onDragDropEvent(async (event) => {
        if (event.payload.type === "over" || event.payload.type === "enter") {
          setHovering(true);
        } else if (event.payload.type === "leave") {
          setHovering(false);
        } else if (event.payload.type === "drop") {
          setHovering(false);
          const path = event.payload.paths?.[0];
          if (!path) return;
          try {
            const info = await api.detectInstaller(path);
            if (!info.installable) {
              pushToast(`${info.filename}: ${info.description}`, "error");
              return;
            }
            const ok = await confirm(`${info.filename}\n${info.description}\n\nInstallieren?`, {
              title: "Datei installieren",
              kind: "warning",
            });
            if (!ok) return;
            setLogOpen(true);
            const code = await api.installFile(path);
            pushToast(code === 0 ? "Installation abgeschlossen" : `Fehler (${code})`, code === 0 ? "success" : "error");
          } catch (e) {
            pushToast(String(e), "error");
          }
        }
      })
      .then((fn) => {
        unlisten = fn;
      });
    return () => unlisten?.();
  }, [pushToast, setLogOpen]);

  if (!hovering) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center bg-[var(--bg-primary)]/80 backdrop-blur-sm">
      <div className="glass-card flex flex-col items-center gap-3 border-2 border-dashed border-[var(--accent)] px-12 py-10">
        <PackagePlus size={40} className="text-accent-light" />
        <div className="text-lg font-semibold">Datei zum Installieren ablegen</div>
        <div className="text-sm text-[var(--text-secondary)]">.pkg.tar.zst · .AppImage · .flatpakref · .deb</div>
      </div>
    </div>
  );
}
