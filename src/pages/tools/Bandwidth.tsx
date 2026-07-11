import { useEffect, useRef, useState } from "react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ToolPage, OutputCard } from "../../components/ui/ToolPage";
import { useSystemStats } from "../../stores/useSystemStats";
import { formatBytes } from "../../lib/utils";

interface Point {
  t: number;
  down: number;
  up: number;
}

export function Bandwidth() {
  const stats = useSystemStats((s) => s.stats);
  const [data, setData] = useState<Point[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    if (!stats) return;
    setData((d) => {
      const next = [...d, { t: counter.current++, down: stats.netDown, up: stats.netUp }];
      return next.slice(-40);
    });
  }, [stats]);

  return (
    <ToolPage title="Bandbreiten-Monitor" subtitle="Live Upload / Download (alle Interfaces).">
      <div className="grid grid-cols-2 gap-4">
        <OutputCard>
          <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <ArrowDown size={16} className="text-success" /> Download
          </div>
          <div className="mt-1 font-mono text-lg text-[var(--text-primary)]">
            {formatBytes(stats?.netDown ?? 0)}/s
          </div>
        </OutputCard>
        <OutputCard>
          <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <ArrowUp size={16} className="text-info" /> Upload
          </div>
          <div className="mt-1 font-mono text-lg text-[var(--text-primary)]">
            {formatBytes(stats?.netUp ?? 0)}/s
          </div>
        </OutputCard>
      </div>
      <OutputCard>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <XAxis dataKey="t" hide />
              <YAxis tickFormatter={(v) => formatBytes(v)} width={70} tick={{ fontSize: 10, fill: "#4a5a7a" }} />
              <Tooltip
                formatter={(v: number) => `${formatBytes(v)}/s`}
                contentStyle={{ background: "#0c1220", border: "1px solid rgba(80,140,255,0.22)", borderRadius: 8 }}
              />
              <Line type="monotone" dataKey="down" stroke="#22c55e" dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="up" stroke="#60a5fa" dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </OutputCard>
    </ToolPage>
  );
}
