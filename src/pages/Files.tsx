import { useState } from "react";
import { Loader2, FileText, Copy, ShieldHalf } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { api, type FileHashes } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Tabs } from "../components/ui/Tabs";
import { formatBytes } from "../lib/utils";
import { useAppStore } from "../stores/useAppStore";

type Tool = "hash" | "chmod";

export function Files() {
  const [tool, setTool] = useState<Tool>("hash");
  return (
    <div className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-semibold">Datei-Tools</h1>
        <p className="text-sm text-[var(--text-secondary)]">Hashing & Berechtigungen.</p>
      </div>
      <Tabs
        tabs={[
          { id: "hash", label: "Datei-Hasher" },
          { id: "chmod", label: "Rechte-Editor" },
        ]}
        active={tool}
        onChange={setTool}
      />
      {tool === "hash" ? <Hasher /> : <Chmod />}
    </div>
  );
}

function Hasher() {
  const [path, setPath] = useState<string | null>(null);
  const [res, setRes] = useState<FileHashes | null>(null);
  const [loading, setLoading] = useState(false);
  const { pushToast } = useAppStore();

  const pick = async () => {
    const sel = await open({ multiple: false });
    if (typeof sel !== "string") return;
    setPath(sel);
    setLoading(true);
    try {
      setRes(await api.hashFile(sel));
    } catch (e) {
      pushToast(String(e), "error");
    } finally {
      setLoading(false);
    }
  };
  const copy = (t: string) => {
    navigator.clipboard.writeText(t);
    pushToast("Kopiert", "success");
  };

  return (
    <div className="space-y-3">
      <Button onClick={pick}>
        {loading ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} Datei wählen
      </Button>
      {path && <div className="selectable break-all font-mono text-xs text-[var(--text-tertiary)]">{path}</div>}
      {res && (
        <GlassCard>
          <div className="mb-2 text-xs text-[var(--text-secondary)]">Größe: {formatBytes(res.sizeBytes)}</div>
          {(["md5", "sha1", "sha256", "blake3"] as const).map((k) => (
            <div key={k} className="flex items-center gap-2 border-b border-[var(--border-glass)] py-1.5 last:border-0">
              <span className="w-16 shrink-0 text-xs uppercase text-[var(--text-tertiary)]">{k}</span>
              <span className="selectable min-w-0 flex-1 truncate font-mono text-xs text-[var(--text-secondary)]" title={res[k]}>
                {res[k]}
              </span>
              <button onClick={() => copy(res[k])} className="text-[var(--text-tertiary)] hover:text-accent-light">
                <Copy size={13} />
              </button>
            </div>
          ))}
        </GlassCard>
      )}
    </div>
  );
}

const BITS = [
  { label: "Besitzer", base: 6 },
  { label: "Gruppe", base: 3 },
  { label: "Andere", base: 0 },
];
const PERMS = [
  { label: "r", val: 4 },
  { label: "w", val: 2 },
  { label: "x", val: 1 },
];

function Chmod() {
  const [path, setPath] = useState<string | null>(null);
  const [mode, setMode] = useState(0o644);
  const { pushToast } = useAppStore();

  const pick = async () => {
    const sel = await open({ multiple: false, directory: false });
    if (typeof sel !== "string") return;
    setPath(sel);
    try {
      setMode(await api.getPermissions(sel));
    } catch (e) {
      pushToast(String(e), "error");
    }
  };
  const toggle = (base: number, val: number) => {
    const shift = val << base;
    setMode((m) => m ^ shift);
  };
  const apply = async () => {
    if (!path) return;
    try {
      await api.setPermissions(path, mode);
      pushToast(`Rechte gesetzt: ${mode.toString(8).padStart(3, "0")}`, "success");
    } catch (e) {
      pushToast(String(e), "error");
    }
  };

  return (
    <div className="space-y-3">
      <Button onClick={pick}>
        <ShieldHalf size={14} /> Datei / Ordner wählen
      </Button>
      {path && (
        <>
          <div className="selectable break-all font-mono text-xs text-[var(--text-tertiary)]">{path}</div>
          <GlassCard>
            <div className="mb-3 text-center font-mono text-lg text-accent-light">
              {mode.toString(8).padStart(3, "0")}
            </div>
            <div className="grid grid-cols-3 gap-4">
              {BITS.map((b) => (
                <div key={b.label}>
                  <div className="mb-2 text-center text-xs text-[var(--text-secondary)]">{b.label}</div>
                  <div className="flex justify-center gap-2">
                    {PERMS.map((p) => {
                      const active = (mode & (p.val << b.base)) !== 0;
                      return (
                        <button
                          key={p.label}
                          onClick={() => toggle(b.base, p.val)}
                          className={`h-8 w-8 rounded-md font-mono text-sm transition-all ${
                            active ? "bg-accent text-white" : "bg-[var(--bg-elevated)] text-[var(--text-tertiary)]"
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-center">
              <Button onClick={apply}>Anwenden</Button>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
}
