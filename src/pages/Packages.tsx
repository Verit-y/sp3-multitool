import { useEffect, useMemo, useState } from "react";
import { Loader2, Trash2, FilePlus2, RefreshCw } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { confirm } from "@tauri-apps/plugin-dialog";
import { api, type InstalledPackage, type InstallerInfo } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { SearchInput } from "../components/ui/SearchInput";
import { Tabs } from "../components/ui/Tabs";
import { useAppStore } from "../stores/useAppStore";

type Filter = "all" | "pacman" | "aur";

export function Packages() {
  const [pkgs, setPkgs] = useState<InstalledPackage[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const { pushToast, setLogOpen } = useAppStore();

  const load = () => {
    setLoading(true);
    api
      .listInstalledPackages()
      .then(setPkgs)
      .catch((e) => pushToast(String(e), "error"))
      .finally(() => setLoading(false));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    return pkgs
      .filter((p) => (filter === "all" ? true : p.source === filter))
      .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
  }, [pkgs, filter, query]);

  const remove = async (p: InstalledPackage) => {
    const ok = await confirm(`"${p.name}" entfernen?`, { title: "Entfernen", kind: "warning" });
    if (!ok) return;
    setBusy(p.name);
    setLogOpen(true);
    try {
      const code = await api.removePackage(p.name, p.source);
      pushToast(code === 0 ? `${p.name} entfernt` : `Fehler (${code})`, code === 0 ? "success" : "error");
      if (code === 0) setPkgs((ps) => ps.filter((x) => x.name !== p.name));
    } catch (e) {
      pushToast(String(e), "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex h-full flex-col p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Paketmanager</h1>
          <p className="text-sm text-[var(--text-secondary)]">{pkgs.length} installierte Pakete.</p>
        </div>
        <Button variant="ghost" onClick={load}>
          <RefreshCw size={14} /> Aktualisieren
        </Button>
      </div>

      <FileInstaller />

      <div className="mb-3 mt-4 flex flex-wrap items-center gap-3">
        <SearchInput
          placeholder="Pakete filtern…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          wrapperClassName="min-w-[220px] flex-1"
        />
        <Tabs
          tabs={[
            { id: "all", label: "Alle" },
            { id: "pacman", label: "Repo" },
            { id: "aur", label: "AUR/Fremd" },
          ]}
          active={filter}
          onChange={setFilter}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-sm text-[var(--text-secondary)]">
            <Loader2 size={16} className="animate-spin" /> Lade Pakete…
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-[var(--bg-primary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">Version</th>
                <th className="py-2">Quelle</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 500).map((p) => (
                <tr key={p.name} className="border-b border-[var(--border-glass)] hover:bg-[var(--bg-glass)]">
                  <td className="py-1.5 font-medium text-[var(--text-primary)]">{p.name}</td>
                  <td className="py-1.5 font-mono text-xs text-[var(--text-secondary)]">{p.version}</td>
                  <td className="py-1.5">
                    <Badge tone={p.source === "aur" ? "warning" : "accent"}>{p.source}</Badge>
                  </td>
                  <td className="py-1.5 text-right">
                    <button
                      onClick={() => remove(p)}
                      disabled={busy === p.name}
                      className="text-[var(--text-tertiary)] hover:text-danger disabled:opacity-50"
                    >
                      {busy === p.name ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && filtered.length > 500 && (
          <p className="p-3 text-center text-xs text-[var(--text-tertiary)]">
            Zeige 500 von {filtered.length} — verfeinere den Filter.
          </p>
        )}
      </div>
    </div>
  );
}

function FileInstaller() {
  const [info, setInfo] = useState<InstallerInfo | null>(null);
  const [path, setPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { pushToast, setLogOpen } = useAppStore();

  const pick = async () => {
    const selected = await open({
      multiple: false,
      filters: [
        { name: "Installierbare Dateien", extensions: ["zst", "xz", "flatpakref", "AppImage", "deb", "rpm", "sh", "run"] },
      ],
    });
    if (typeof selected !== "string") return;
    setPath(selected);
    try {
      setInfo(await api.detectInstaller(selected));
    } catch (e) {
      pushToast(String(e), "error");
    }
  };

  const install = async () => {
    if (!path) return;
    setBusy(true);
    setLogOpen(true);
    try {
      const code = await api.installFile(path);
      pushToast(code === 0 ? "Installation abgeschlossen" : `Fehler (${code})`, code === 0 ? "success" : "error");
    } catch (e) {
      pushToast(String(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--accent-subtle)] text-accent-light">
            <FilePlus2 size={18} />
          </div>
          <div>
            <div className="text-sm font-medium">Datei-Installer</div>
            <div className="text-xs text-[var(--text-secondary)]">
              {info ? `${info.filename} — ${info.description}` : ".pkg.tar.zst · .flatpakref · .AppImage · .sh"}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={pick}>
            Datei wählen
          </Button>
          {info?.installable && (
            <Button onClick={install} disabled={busy}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : null} Installieren
            </Button>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
