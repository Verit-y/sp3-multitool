import { useEffect, useState } from "react";
import { api, type ThemeInfo } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Tabs } from "../components/ui/Tabs";
import { useAppStore } from "../stores/useAppStore";

type Kind = "gtk" | "icons" | "cursors";

const schemaKey: Record<Kind, { schema: string; key: string }> = {
  gtk: { schema: "org.gnome.desktop.interface", key: "gtk-theme" },
  icons: { schema: "org.gnome.desktop.interface", key: "icon-theme" },
  cursors: { schema: "org.gnome.desktop.interface", key: "cursor-theme" },
};

export function Appearance() {
  const [kind, setKind] = useState<Kind>("gtk");
  return (
    <div className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-semibold">Themes & Darstellung</h1>
        <p className="text-sm text-[var(--text-secondary)]">Installierte Themes durchsuchen und anwenden.</p>
      </div>
      <Tabs
        tabs={[
          { id: "gtk", label: "GTK" },
          { id: "icons", label: "Icons" },
          { id: "cursors", label: "Cursor" },
        ]}
        active={kind}
        onChange={setKind}
      />
      <ThemeGrid kind={kind} />
    </div>
  );
}

function ThemeGrid({ kind }: { kind: Kind }) {
  const [themes, setThemes] = useState<ThemeInfo[]>([]);
  const [current, setCurrent] = useState("");
  const { pushToast } = useAppStore();
  const { schema, key } = schemaKey[kind];

  useEffect(() => {
    api.listThemes(kind).then(setThemes).catch(() => setThemes([]));
    api.getGsettings(schema, key).then(setCurrent).catch(() => setCurrent(""));
  }, [kind, schema, key]);

  const apply = async (name: string) => {
    try {
      await api.setGsettings(schema, key, name);
      setCurrent(name);
      pushToast(`${kind}-Theme: ${name}`, "success");
    } catch (e) {
      pushToast(String(e), "error");
    }
  };

  return (
    <GlassCard>
      <div className="mb-2 text-sm text-[var(--text-secondary)]">{themes.length} gefunden</div>
      <div className="grid max-h-[60vh] gap-2 overflow-auto sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {themes.map((t) => (
          <button
            key={t.name}
            onClick={() => apply(t.name)}
            className={`rounded-lg border px-3 py-2 text-left text-sm transition-all ${
              current === t.name
                ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-accent-light"
                : "border-[var(--border-glass)] text-[var(--text-secondary)] hover:border-[var(--border-glass-hover)]"
            }`}
          >
            <div className="truncate">{t.name}</div>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}
