import { Minus, Square, X } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";

const win = getCurrentWindow();

export function Titlebar() {
  return (
    <div
      data-tauri-drag-region
      className="flex h-9 items-center justify-between border-b border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 select-none"
    >
      <div data-tauri-drag-region className="flex items-center gap-2">
        <img src="/sp3-logo.svg" alt="SP3" className="h-5 w-5 text-accent" style={{ color: "var(--accent)" }} />
        <span className="text-sm font-semibold tracking-tight">SP3 Multitool</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => win.minimize()}
          className="grid h-7 w-7 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          aria-label="Minimieren"
        >
          <Minus size={14} />
        </button>
        <button
          onClick={() => win.toggleMaximize()}
          className="grid h-7 w-7 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          aria-label="Maximieren"
        >
          <Square size={12} />
        </button>
        <button
          onClick={() => win.close()}
          className="grid h-7 w-7 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-danger hover:text-white"
          aria-label="Schließen"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
