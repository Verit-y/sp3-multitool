import { useEffect, useState } from "react";
import {
  RefreshCw,
  Trash2,
  Boxes,
  FileX,
  ScrollText,
  Package as PackageIcon,
  Cpu,
  MemoryStick,
  HardDrive,
  Monitor,
  type LucideIcon,
} from "lucide-react";
import { confirm } from "@tauri-apps/plugin-dialog";
import { api, type SystemInfo, type HardwareInfo } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { ProgressBar } from "../components/ui/ProgressBar";
import { formatBytes, formatUptime, pct } from "../lib/utils";
import { useAppStore } from "../stores/useAppStore";
import type { ReactNode } from "react";

interface QuickAction {
  id: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  destructive: boolean;
}

const quickActions: QuickAction[] = [
  { id: "system_update", label: "System Update", desc: "paru -Syu", icon: RefreshCw, destructive: true },
  { id: "clear_cache", label: "Cache leeren", desc: "paccache -r", icon: Trash2, destructive: true },
  { id: "remove_orphans", label: "Orphans entfernen", desc: "pacman -Rns", icon: Boxes, destructive: true },
  { id: "clean_temp", label: "Temp-Dateien", desc: "~/.cache leeren", icon: FileX, destructive: true },
  { id: "vacuum_journal", label: "Journal kürzen", desc: "vacuum 100M", icon: ScrollText, destructive: true },
  { id: "flatpak_update", label: "Flatpak Update", desc: "flatpak update", icon: PackageIcon, destructive: false },
];

export function Home() {
  const [info, setInfo] = useState<SystemInfo | null>(null);
  const [hw, setHw] = useState<HardwareInfo | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const { setLogOpen, pushToast } = useAppStore();

  useEffect(() => {
    api.getSystemInfo().then(setInfo).catch(() => {});
    api.getHardwareInfo().then(setHw).catch(() => {});
  }, []);

  const runAction = async (a: QuickAction) => {
    if (a.destructive) {
      const ok = await confirm(`"${a.label}" jetzt ausführen?\n\nBefehl: ${a.desc}`, {
        title: "Aktion bestätigen",
        kind: "warning",
      });
      if (!ok) return;
    }
    setRunning(a.id);
    setLogOpen(true);
    try {
      const code = await api.runQuickAction(a.id);
      pushToast(
        code === 0 ? `${a.label} abgeschlossen` : `${a.label} endete mit Code ${code}`,
        code === 0 ? "success" : "error"
      );
    } catch (e) {
      pushToast(`${a.label} fehlgeschlagen: ${e}`, "error");
    } finally {
      setRunning(null);
    }
  };

  const ramPercent = hw ? pct((hw.ram.usedBytes / hw.ram.totalBytes) * 100) : 0;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {info ? `${info.username}@${info.hostname}` : "Lade System…"}
        </p>
      </div>

      {/* System overview */}
      <GlassCard>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Monitor size={16} className="text-accent-light" /> System-Übersicht
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm md:grid-cols-3">
          <Info label="OS" value={info?.osName} />
          <Info label="Kernel" value={info?.kernel} />
          <Info label="Desktop" value={info?.desktopEnv} />
          <Info label="Shell" value={info?.shell} />
          <Info label="Hostname" value={info?.hostname} />
          <Info label="Uptime" value={info ? formatUptime(info.uptimeSecs) : undefined} />
        </div>
      </GlassCard>

      {/* Hardware cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <HwCard icon={Cpu} title="CPU">
          <div className="text-sm text-[var(--text-primary)]">{hw?.cpu.brand || "—"}</div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            {hw ? `${hw.cpu.cores} Kerne · ${(hw.cpu.frequencyMhz / 1000).toFixed(2)} GHz` : "—"}
          </div>
        </HwCard>

        <HwCard icon={MemoryStick} title="RAM">
          <div className="text-sm text-[var(--text-primary)]">
            {hw ? `${formatBytes(hw.ram.usedBytes)} / ${formatBytes(hw.ram.totalBytes)}` : "—"}
          </div>
          <ProgressBar className="mt-2" value={ramPercent} tone={ramPercent > 85 ? "danger" : "accent"} />
        </HwCard>

        <HwCard icon={Monitor} title="GPU">
          {hw?.gpus.length ? (
            hw.gpus.map((g, i) => (
              <div key={i} className="truncate text-sm text-[var(--text-primary)]" title={g.name}>
                {g.name}
              </div>
            ))
          ) : (
            <div className="text-sm text-[var(--text-secondary)]">—</div>
          )}
        </HwCard>

        <HwCard icon={HardDrive} title="Speicher">
          <div className="text-sm text-[var(--text-primary)]">
            {hw ? `${hw.disks.length} Partition(en)` : "—"}
          </div>
        </HwCard>
      </div>

      {/* Disks */}
      {hw && hw.disks.length > 0 && (
        <GlassCard>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <HardDrive size={16} className="text-accent-light" /> Festplatten
          </div>
          <div className="space-y-3">
            {hw.disks.map((d) => {
              const p = pct((d.usedBytes / d.totalBytes) * 100);
              return (
                <div key={d.mountPoint}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-primary)]">{d.mountPoint}</span>
                    <span className="text-[var(--text-secondary)]">
                      {formatBytes(d.usedBytes)} / {formatBytes(d.totalBytes)} · {d.fileSystem}
                    </span>
                  </div>
                  <ProgressBar className="mt-1" value={p} tone={p > 90 ? "danger" : p > 75 ? "warning" : "accent"} />
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Quick actions */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">Schnellaktionen</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quickActions.map((a) => (
            <GlassCard
              key={a.id}
              interactive
              onClick={() => running === null && runAction(a)}
              className={running === a.id ? "opacity-60" : ""}
            >
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--accent-subtle)] text-accent-light">
                  <a.icon size={18} />
                </div>
                <div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">{a.label}</div>
                  <div className="font-mono text-xs text-[var(--text-tertiary)]">{a.desc}</div>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <span className="text-[var(--text-tertiary)]">{label}: </span>
      <span className="text-[var(--text-primary)]">{value ?? "—"}</span>
    </div>
  );
}

function HwCard({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <GlassCard>
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-tertiary)]">
        <Icon size={14} className="text-accent-light" /> {title}
      </div>
      {children}
    </GlassCard>
  );
}
