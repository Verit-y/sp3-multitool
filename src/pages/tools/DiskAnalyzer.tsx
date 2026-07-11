import { useState } from "react";
import { Loader2, HardDrive } from "lucide-react";
import { api, type DiskEntry } from "../../lib/tauri";
import { ToolPage, OutputCard, TextInput, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { formatBytes } from "../../lib/utils";

export function DiskAnalyzer() {
  const [path, setPath] = useState("/home");
  const [entries, setEntries] = useState<DiskEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const err = useToastErr();
  const run = async () => {
    setLoading(true);
    try {
      setEntries(await api.diskUsage(path));
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  const max = entries.reduce((m, e) => Math.max(m, e.sizeBytes), 1);
  return (
    <ToolPage title="Disk-Analyzer" subtitle="Belegung pro Unterverzeichnis.">
      <div className="flex gap-2">
        <TextInput value={path} onChange={(e) => setPath(e.target.value)} placeholder="/pfad" />
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <HardDrive size={14} />} Analysieren
        </Button>
      </div>
      {entries.length > 0 && (
        <OutputCard>
          {entries.map((e) => (
            <div key={e.path} className="py-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="min-w-0 truncate font-mono text-[var(--text-primary)]">{e.path}</span>
                <span className="shrink-0 text-[var(--text-secondary)]">{formatBytes(e.sizeBytes)}</span>
              </div>
              <ProgressBar className="mt-1" value={(e.sizeBytes / max) * 100} />
            </div>
          ))}
        </OutputCard>
      )}
    </ToolPage>
  );
}
