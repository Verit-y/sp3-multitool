import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, Skull, X } from "lucide-react";
import { confirm } from "@tauri-apps/plugin-dialog";
import { api, type ProcessInfo, type EnvVar } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { SearchInput } from "../components/ui/SearchInput";
import { Tabs } from "../components/ui/Tabs";
import { formatBytes } from "../lib/utils";
import { useAppStore } from "../stores/useAppStore";

type Tool = "processes" | "env";

export function Tools() {
  const [tool, setTool] = useState<Tool>("processes");
  return (
    <div className="flex h-full flex-col p-6">
      <div className="mb-4">
        <h1 className="text-xl font-semibold">System-Tools</h1>
        <p className="text-sm text-[var(--text-secondary)]">Prozesse & Umgebung.</p>
      </div>
      <Tabs
        tabs={[
          { id: "processes", label: "Prozesse" },
          { id: "env", label: "Umgebungsvariablen" },
        ]}
        active={tool}
        onChange={setTool}
      />
      <div className="mt-4 min-h-0 flex-1">{tool === "processes" ? <Processes /> : <EnvVars />}</div>
    </div>
  );
}

function Processes() {
  const [procs, setProcs] = useState<ProcessInfo[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const { pushToast } = useAppStore();

  const load = () => {
    setLoading(true);
    api
      .listProcesses()
      .then(setProcs)
      .catch((e) => pushToast(String(e), "error"))
      .finally(() => setLoading(false));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(
    () => procs.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase())),
    [procs, query]
  );

  const kill = async (p: ProcessInfo, force: boolean) => {
    const ok = await confirm(`${force ? "Force Kill" : "Kill"} ${p.name} (PID ${p.pid})?`, {
      title: "Prozess beenden",
      kind: "warning",
    });
    if (!ok) return;
    try {
      await api.killProcess(p.pid, force);
      pushToast(`${p.name} beendet`, "success");
      setProcs((ps) => ps.filter((x) => x.pid !== p.pid));
    } catch (e) {
      pushToast(String(e), "error");
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center gap-3">
        <SearchInput placeholder="Prozess filtern…" value={query} onChange={(e) => setQuery(e.target.value)} wrapperClassName="flex-1" />
        <Button variant="ghost" onClick={load}>
          <RefreshCw size={14} /> Aktualisieren
        </Button>
      </div>
      {loading ? (
        <div className="flex items-center gap-2 p-4 text-sm text-[var(--text-secondary)]">
          <Loader2 size={16} className="animate-spin" /> Lade Prozesse…
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-[var(--bg-primary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="py-2">PID</th>
                <th className="py-2">Name</th>
                <th className="py-2 text-right">CPU%</th>
                <th className="py-2 text-right">RAM</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 300).map((p) => (
                <tr key={p.pid} className="border-b border-[var(--border-glass)] hover:bg-[var(--bg-glass)]">
                  <td className="py-1.5 font-mono text-xs text-[var(--text-tertiary)]">{p.pid}</td>
                  <td className="py-1.5 text-[var(--text-primary)]">{p.name}</td>
                  <td className="py-1.5 text-right font-mono text-xs">{p.cpu.toFixed(1)}</td>
                  <td className="py-1.5 text-right font-mono text-xs text-[var(--text-secondary)]">{formatBytes(p.memoryBytes)}</td>
                  <td className="py-1.5">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => kill(p, false)} title="Kill (SIGTERM)" className="text-[var(--text-tertiary)] hover:text-warning">
                        <X size={14} />
                      </button>
                      <button onClick={() => kill(p, true)} title="Force Kill (SIGKILL)" className="text-[var(--text-tertiary)] hover:text-danger">
                        <Skull size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EnvVars() {
  const [vars, setVars] = useState<EnvVar[]>([]);
  const [query, setQuery] = useState("");
  useEffect(() => {
    api.listEnvVars().then(setVars).catch(() => {});
  }, []);
  const filtered = vars.filter(
    (v) => v.key.toLowerCase().includes(query.trim().toLowerCase()) || v.value.toLowerCase().includes(query.trim().toLowerCase())
  );
  return (
    <div className="flex h-full flex-col">
      <SearchInput placeholder="Variablen suchen…" value={query} onChange={(e) => setQuery(e.target.value)} wrapperClassName="mb-3" />
      <GlassCard className="min-h-0 flex-1 overflow-auto p-0">
        {filtered.map((v) => (
          <div key={v.key} className="border-b border-[var(--border-glass)] px-4 py-2 last:border-0">
            <div className="font-mono text-xs text-accent-light">{v.key}</div>
            <div className="selectable break-all font-mono text-xs text-[var(--text-secondary)]">{v.value}</div>
          </div>
        ))}
      </GlassCard>
    </div>
  );
}
