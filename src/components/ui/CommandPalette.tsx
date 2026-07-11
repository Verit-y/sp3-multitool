import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Fuse from "fuse.js";
import { Search } from "lucide-react";
import { tabs } from "../../lib/tabs";
import { clsx } from "../../lib/utils";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const fuse = useMemo(() => new Fuse(tabs, { keys: ["label", "group"], threshold: 0.4 }), []);
  const results = query.trim() ? fuse.search(query).map((r) => r.item) : tabs;

  // Global Ctrl+K / Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const go = (i: number) => {
    const t = results[i];
    if (!t) return;
    navigate(t.path);
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/50 pt-[15vh]"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-card w-[560px] max-w-[90vw] overflow-hidden p-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-glass)] px-4 py-3">
          <Search size={16} className="text-[var(--text-tertiary)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, results.length - 1));
              else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
              else if (e.key === "Enter") go(active);
            }}
            placeholder="Zu Tab springen…"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none"
          />
          <kbd className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-tertiary)]">Esc</kbd>
        </div>
        <div className="max-h-[50vh] overflow-auto p-2">
          {results.map((t, i) => (
            <button
              key={t.id}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(i)}
              className={clsx(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm",
                i === active ? "bg-[var(--accent-subtle)] text-accent-light" : "text-[var(--text-secondary)]"
              )}
            >
              <t.icon size={16} />
              <span className="flex-1">{t.label}</span>
              <span className="text-xs text-[var(--text-tertiary)]">{t.group}</span>
            </button>
          ))}
          {results.length === 0 && (
            <div className="px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">Nichts gefunden.</div>
          )}
        </div>
      </div>
    </div>
  );
}
