import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Trash2, Loader2, PackageSearch } from "lucide-react";
import { confirm } from "@tauri-apps/plugin-dialog";
import { api, type Package, type PackageSource } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { SearchInput } from "../components/ui/SearchInput";
import { Tabs } from "../components/ui/Tabs";
import { usePackageStore } from "../stores/usePackageStore";
import { useAppStore } from "../stores/useAppStore";

const sourceLabels: Record<PackageSource, string> = {
  pacman: "Pacman",
  aur: "AUR",
  flatpak: "Flatpak",
};

const sourceTone: Record<PackageSource, "accent" | "warning" | "success"> = {
  pacman: "accent",
  aur: "warning",
  flatpak: "success",
};

export function Store() {
  const [sources, setSources] = useState<PackageSource[]>(["pacman"]);
  const [source, setSource] = useState<PackageSource>("pacman");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const { getResults, setResults: cacheResults } = usePackageStore();
  const { setLogOpen, pushToast } = useAppStore();
  const debounceRef = useRef<number>();

  useEffect(() => {
    api.availableSources().then((s) => {
      setSources(s);
      if (!s.includes(source)) setSource(s[0]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSearch = useMemo(
    () => (q: string, src: PackageSource) => {
      const trimmed = q.trim();
      if (!trimmed) {
        setResults([]);
        return;
      }
      const cached = getResults(src, trimmed);
      if (cached) {
        setResults(cached);
        return;
      }
      setLoading(true);
      api
        .searchPackages(trimmed, src)
        .then((r) => {
          cacheResults(src, trimmed, r);
          setResults(r);
        })
        .catch((e) => pushToast(`Suche fehlgeschlagen: ${e}`, "error"))
        .finally(() => setLoading(false));
    },
    [getResults, cacheResults, pushToast]
  );

  // Debounced search on query/source change.
  useEffect(() => {
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => runSearch(query, source), 300);
    return () => window.clearTimeout(debounceRef.current);
  }, [query, source, runSearch]);

  const install = async (p: Package) => {
    const target = p.source === "flatpak" ? p.appId ?? p.name : p.name;
    setBusy(p.name);
    setLogOpen(true);
    try {
      const code = await api.installPackage(target, p.source);
      pushToast(code === 0 ? `${p.name} installiert` : `Fehler (Code ${code})`, code === 0 ? "success" : "error");
      if (code === 0) setResults((rs) => rs.map((r) => (r.name === p.name ? { ...r, installed: true } : r)));
    } catch (e) {
      pushToast(`Installation fehlgeschlagen: ${e}`, "error");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (p: Package) => {
    const target = p.source === "flatpak" ? p.appId ?? p.name : p.name;
    const ok = await confirm(`"${p.name}" entfernen?`, { title: "Entfernen bestätigen", kind: "warning" });
    if (!ok) return;
    setBusy(p.name);
    setLogOpen(true);
    try {
      const code = await api.removePackage(target, p.source);
      pushToast(code === 0 ? `${p.name} entfernt` : `Fehler (Code ${code})`, code === 0 ? "success" : "error");
      if (code === 0) setResults((rs) => rs.map((r) => (r.name === p.name ? { ...r, installed: false } : r)));
    } catch (e) {
      pushToast(`Entfernen fehlgeschlagen: ${e}`, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex h-full flex-col p-6">
      <div className="mb-4">
        <h1 className="text-xl font-semibold">App Store</h1>
        <p className="text-sm text-[var(--text-secondary)]">Suche über Pacman, AUR und Flatpak.</p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput
          autoFocus
          placeholder="Pakete suchen…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          wrapperClassName="min-w-[280px] flex-1"
        />
        <Tabs
          tabs={sources.map((s) => ({ id: s, label: sourceLabels[s] }))}
          active={source}
          onChange={setSource}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-[var(--text-secondary)]">
            <Loader2 size={16} className="animate-spin" /> Suche läuft…
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-center text-[var(--text-secondary)]">
            <PackageSearch size={32} className="text-[var(--text-tertiary)]" />
            <p className="text-sm">{query.trim() ? "Keine Ergebnisse." : "Tippe, um zu suchen."}</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {results.map((p) => (
              <GlassCard key={`${p.source}:${p.name}`} className="flex flex-col">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--text-primary)]" title={p.name}>
                      {p.name}
                    </div>
                    <div className="font-mono text-xs text-[var(--text-tertiary)]">{p.version}</div>
                  </div>
                  <Badge tone={sourceTone[p.source]}>{sourceLabels[p.source]}</Badge>
                </div>
                <p className="mb-3 line-clamp-2 flex-1 text-xs text-[var(--text-secondary)]">
                  {p.description || "Keine Beschreibung."}
                </p>
                {p.installed ? (
                  <Button variant="danger" disabled={busy === p.name} onClick={() => remove(p)}>
                    {busy === p.name ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    Entfernen
                  </Button>
                ) : (
                  <Button disabled={busy === p.name} onClick={() => install(p)}>
                    {busy === p.name ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                    Installieren
                  </Button>
                )}
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
