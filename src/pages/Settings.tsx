import { useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import { Loader2, Play, Square, RotateCw } from "lucide-react";
import { confirm } from "@tauri-apps/plugin-dialog";
import { api, type SystemdUnit, type ThemeInfo, type KernelInfo } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { SearchInput } from "../components/ui/SearchInput";
import { Slider } from "../components/ui/Slider";
import { Tabs } from "../components/ui/Tabs";
import { useAppStore } from "../stores/useAppStore";

type Section = "appearance" | "kernel" | "services";

const searchIndex: { section: Section; label: string; keywords: string }[] = [
  { section: "appearance", label: "GTK-Theme", keywords: "theme darstellung aussehen gtk dark" },
  { section: "appearance", label: "Farbschema hell/dunkel", keywords: "dark light farbschema prefer-dark" },
  { section: "kernel", label: "Swappiness", keywords: "swap vm swappiness speicher performance" },
  { section: "kernel", label: "CPU Governor", keywords: "cpu governor performance leistung kernel" },
  { section: "kernel", label: "Installierte Kernel", keywords: "kernel linux boot" },
  { section: "services", label: "Systemd-Dienste", keywords: "systemd service dienst daemon starten stoppen" },
];

export function Settings() {
  const [section, setSection] = useState<Section>("appearance");
  const [search, setSearch] = useState("");

  const fuse = useMemo(() => new Fuse(searchIndex, { keys: ["label", "keywords"], threshold: 0.4 }), []);
  const matches = search.trim() ? fuse.search(search).map((r) => r.item) : [];

  return (
    <div className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-semibold">System-Einstellungen</h1>
        <p className="text-sm text-[var(--text-secondary)]">Schneller finden als in GNOME Settings.</p>
      </div>

      <SearchInput
        placeholder="Einstellung suchen (z.B. dark, swap, governor)…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {matches.length > 0 && (
        <GlassCard>
          <div className="flex flex-wrap gap-2">
            {matches.map((m) => (
              <button
                key={m.label}
                onClick={() => {
                  setSection(m.section);
                  setSearch("");
                }}
              >
                <Badge tone="accent">{m.label}</Badge>
              </button>
            ))}
          </div>
        </GlassCard>
      )}

      <Tabs
        tabs={[
          { id: "appearance", label: "Darstellung" },
          { id: "kernel", label: "Kernel & Performance" },
          { id: "services", label: "Dienste" },
        ]}
        active={section}
        onChange={setSection}
      />

      {section === "appearance" && <Appearance />}
      {section === "kernel" && <Kernel />}
      {section === "services" && <Services />}
    </div>
  );
}

function Appearance() {
  const [themes, setThemes] = useState<ThemeInfo[]>([]);
  const [current, setCurrent] = useState("");
  const [colorScheme, setColorScheme] = useState("");
  const { pushToast } = useAppStore();

  useEffect(() => {
    api.listThemes("gtk").then(setThemes).catch(() => {});
    api.getGsettings("org.gnome.desktop.interface", "gtk-theme").then(setCurrent).catch(() => {});
    api.getGsettings("org.gnome.desktop.interface", "color-scheme").then(setColorScheme).catch(() => {});
  }, []);

  const applyTheme = async (name: string) => {
    try {
      await api.setGsettings("org.gnome.desktop.interface", "gtk-theme", name);
      setCurrent(name);
      pushToast(`Theme: ${name}`, "success");
    } catch (e) {
      pushToast(String(e), "error");
    }
  };
  const toggleDark = async () => {
    const next = colorScheme.includes("dark") ? "prefer-light" : "prefer-dark";
    try {
      await api.setGsettings("org.gnome.desktop.interface", "color-scheme", next);
      setColorScheme(next);
      pushToast(`Farbschema: ${next}`, "success");
    } catch (e) {
      pushToast(String(e), "error");
    }
  };

  return (
    <div className="space-y-4">
      <GlassCard>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Farbschema</div>
            <div className="text-xs text-[var(--text-secondary)]">Aktuell: {colorScheme || "unbekannt"}</div>
          </div>
          <Button variant="ghost" onClick={toggleDark}>
            Hell / Dunkel umschalten
          </Button>
        </div>
      </GlassCard>

      <GlassCard>
        <div className="mb-2 text-sm font-medium">GTK-Theme ({themes.length})</div>
        <div className="grid max-h-72 gap-2 overflow-auto sm:grid-cols-2 md:grid-cols-3">
          {themes.map((t) => (
            <button
              key={t.name}
              onClick={() => applyTheme(t.name)}
              className={`rounded-lg border px-3 py-2 text-left text-sm transition-all ${
                current === t.name
                  ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-accent-light"
                  : "border-[var(--border-glass)] text-[var(--text-secondary)] hover:border-[var(--border-glass-hover)]"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

function Kernel() {
  const [info, setInfo] = useState<KernelInfo | null>(null);
  const [swappiness, setSwappiness] = useState(60);
  const { pushToast, setLogOpen } = useAppStore();

  useEffect(() => {
    api.getKernelInfo().then(setInfo).catch(() => {});
    api.getSysctl("vm.swappiness").then((v) => setSwappiness(Number(v) || 60)).catch(() => {});
  }, []);

  const applySwappiness = async () => {
    setLogOpen(true);
    try {
      const code = await api.setSysctl("vm.swappiness", String(swappiness));
      pushToast(code === 0 ? `Swappiness = ${swappiness}` : `Fehler (${code})`, code === 0 ? "success" : "error");
    } catch (e) {
      pushToast(String(e), "error");
    }
  };

  return (
    <div className="space-y-4">
      <GlassCard>
        <div className="grid gap-2 text-sm md:grid-cols-2">
          <Row label="Aktueller Kernel" value={info?.current} />
          <Row label="CPU Governor" value={info?.governor} />
        </div>
        {info && info.installed.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {info.installed.map((k) => (
              <Badge key={k} tone="neutral">
                {k}
              </Badge>
            ))}
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium">vm.swappiness</span>
          <span className="font-mono text-accent-light">{swappiness}</span>
        </div>
        <Slider value={swappiness} min={0} max={100} onChange={setSwappiness} />
        <div className="mt-3">
          <Button onClick={applySwappiness}>Anwenden (pkexec)</Button>
        </div>
      </GlassCard>
    </div>
  );
}

function Services() {
  const [units, setUnits] = useState<SystemdUnit[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const { pushToast, setLogOpen } = useAppStore();

  const load = () => {
    setLoading(true);
    api
      .getSystemdUnits()
      .then(setUnits)
      .catch((e) => pushToast(String(e), "error"))
      .finally(() => setLoading(false));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = units.filter((u) => u.name.toLowerCase().includes(query.trim().toLowerCase()));

  const control = async (u: SystemdUnit, action: string) => {
    if (action === "stop" || action === "disable") {
      const ok = await confirm(`${u.name}: ${action}?`, { title: "Dienst-Aktion", kind: "warning" });
      if (!ok) return;
    }
    setBusy(u.name);
    setLogOpen(true);
    try {
      const code = await api.controlSystemd(u.name, action);
      pushToast(code === 0 ? `${u.name}: ${action} ok` : `Fehler (${code})`, code === 0 ? "success" : "error");
      if (code === 0) setTimeout(load, 500);
    } catch (e) {
      pushToast(String(e), "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3">
      <SearchInput placeholder="Dienste filtern…" value={query} onChange={(e) => setQuery(e.target.value)} />
      {loading ? (
        <div className="flex items-center gap-2 p-4 text-sm text-[var(--text-secondary)]">
          <Loader2 size={16} className="animate-spin" /> Lade Dienste…
        </div>
      ) : (
        <GlassCard className="max-h-[480px] overflow-auto p-0">
          {filtered.slice(0, 300).map((u) => (
            <div key={u.name} className="flex items-center justify-between gap-3 border-b border-[var(--border-glass)] px-4 py-2 last:border-0">
              <div className="min-w-0">
                <div className="truncate text-sm text-[var(--text-primary)]">{u.name}</div>
                <div className="truncate text-xs text-[var(--text-tertiary)]">{u.description}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge tone={u.active === "active" ? "success" : u.active === "failed" ? "danger" : "neutral"}>
                  {u.sub}
                </Badge>
                <IconBtn onClick={() => control(u, "start")} busy={busy === u.name} title="Start">
                  <Play size={13} />
                </IconBtn>
                <IconBtn onClick={() => control(u, "stop")} busy={busy === u.name} title="Stop">
                  <Square size={13} />
                </IconBtn>
                <IconBtn onClick={() => control(u, "restart")} busy={busy === u.name} title="Restart">
                  <RotateCw size={13} />
                </IconBtn>
              </div>
            </div>
          ))}
        </GlassCard>
      )}
    </div>
  );
}

function IconBtn({ children, onClick, busy, title }: { children: React.ReactNode; onClick: () => void; busy: boolean; title: string }) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      title={title}
      className="grid h-7 w-7 place-items-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-elevated)] hover:text-accent-light disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-[var(--text-tertiary)]">{label}</span>
      <span className="selectable font-mono text-xs text-[var(--text-primary)]">{value ?? "—"}</span>
    </div>
  );
}
