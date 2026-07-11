import { Cpu, MemoryStick, ArrowUp, ArrowDown, Clock, Terminal } from "lucide-react";
import { useSystemStats } from "../../stores/useSystemStats";
import { formatBytes, formatUptime } from "../../lib/utils";
import { useAppStore } from "../../stores/useAppStore";

export function StatusBar() {
  const stats = useSystemStats((s) => s.stats);
  const toggleLog = useAppStore((s) => s.toggleLog);
  const logOpen = useAppStore((s) => s.logOpen);

  const cell = "flex items-center gap-1.5 text-[var(--text-secondary)]";

  return (
    <div className="flex h-7 items-center justify-between border-t border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 font-mono text-xs">
      <div className="flex items-center gap-4">
        <span className={cell}>
          <Cpu size={12} className="text-accent-light" />
          {stats ? `${stats.cpuPercent.toFixed(0)}%` : "--"}
        </span>
        <span className={cell}>
          <MemoryStick size={12} className="text-accent-light" />
          {stats ? `${stats.ramPercent.toFixed(0)}%` : "--"}
        </span>
        <span className={cell}>
          <ArrowDown size={12} className="text-success" />
          {formatBytes(stats?.netDown ?? 0)}/s
        </span>
        <span className={cell}>
          <ArrowUp size={12} className="text-info" />
          {formatBytes(stats?.netUp ?? 0)}/s
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span className={cell}>
          <Clock size={12} />
          {stats ? formatUptime(stats.uptimeSecs) : "--"}
        </span>
        <button
          onClick={toggleLog}
          className={`flex items-center gap-1.5 ${logOpen ? "text-accent-light" : "text-[var(--text-secondary)]"} hover:text-[var(--text-primary)]`}
        >
          <Terminal size={12} />
          Log
        </button>
      </div>
    </div>
  );
}
