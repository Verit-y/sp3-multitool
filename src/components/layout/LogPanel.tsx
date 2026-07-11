import { useEffect, useRef, useState } from "react";
import { ChevronDown, Trash2, Lock, Unlock } from "lucide-react";
import { useAppStore } from "../../stores/useAppStore";
import { onCommandOutput } from "../../lib/tauri";

export function LogPanel() {
  const open = useAppStore((s) => s.logOpen);
  const setOpen = useAppStore((s) => s.setLogOpen);
  const lines = useAppStore((s) => s.logLines);
  const appendLog = useAppStore((s) => s.appendLog);
  const clearLog = useAppStore((s) => s.clearLog);

  const [scrollLock, setScrollLock] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  // Subscribe once to streamed command output.
  useEffect(() => {
    const unlisten = onCommandOutput((line) => appendLog(line));
    return () => {
      unlisten.then((fn) => fn());
    };
  }, [appendLog]);

  useEffect(() => {
    if (open && scrollLock) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines, open, scrollLock]);

  if (!open) return null;

  return (
    <div className="flex h-[200px] flex-col border-t border-[var(--border-glass)] bg-[var(--bg-primary)]">
      <div className="flex items-center justify-between border-b border-[var(--border-glass)] px-3 py-1.5">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">Terminal-Output</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setScrollLock((v) => !v)}
            className="grid h-6 w-6 place-items-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            title={scrollLock ? "Auto-Scroll an" : "Auto-Scroll aus"}
          >
            {scrollLock ? <Lock size={13} /> : <Unlock size={13} />}
          </button>
          <button
            onClick={clearLog}
            className="grid h-6 w-6 place-items-center rounded text-[var(--text-tertiary)] hover:text-danger"
            title="Leeren"
          >
            <Trash2 size={13} />
          </button>
          <button
            onClick={() => setOpen(false)}
            className="grid h-6 w-6 place-items-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            title="Schließen"
          >
            <ChevronDown size={15} />
          </button>
        </div>
      </div>
      <div className="selectable flex-1 overflow-auto px-3 py-2 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
        {lines.length === 0 ? (
          <span className="text-[var(--text-tertiary)]">Keine Ausgabe. Aktionen erscheinen hier.</span>
        ) : (
          lines.map((l, i) => (
            <div key={i} className="whitespace-pre-wrap break-all">
              {l}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
