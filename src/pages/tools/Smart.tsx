import { useState } from "react";
import { Loader2, Gauge } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, TextInput, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";

export function Smart() {
  const [device, setDevice] = useState("/dev/sda");
  const [out, setOut] = useState("");
  const [loading, setLoading] = useState(false);
  const err = useToastErr();
  const run = async () => {
    setLoading(true);
    try {
      setOut(await api.smartHealth(device));
    } catch (e) {
      err(e);
      setOut("");
    } finally {
      setLoading(false);
    }
  };
  return (
    <ToolPage title="SMART / Disk-Health" subtitle="S.M.A.R.T.-Status (smartctl).">
      <div className="flex gap-2">
        <TextInput value={device} onChange={(e) => setDevice(e.target.value)} placeholder="/dev/sda" />
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Gauge size={14} />} Prüfen
        </Button>
      </div>
      {out && (
        <OutputCard>
          <pre className="selectable max-h-[60vh] overflow-auto whitespace-pre-wrap font-mono text-xs text-[var(--text-secondary)]">
            {out}
          </pre>
        </OutputCard>
      )}
    </ToolPage>
  );
}
