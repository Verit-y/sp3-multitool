import { useState } from "react";
import { Loader2, ScrollText } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, TextInput, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";

export function Logs() {
  const [unit, setUnit] = useState("");
  const [out, setOut] = useState("");
  const [loading, setLoading] = useState(false);
  const err = useToastErr();
  const run = async () => {
    setLoading(true);
    try {
      setOut(await api.readLog(unit, 300));
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  return (
    <ToolPage title="Log-Viewer" subtitle="journalctl (optional nach Unit gefiltert).">
      <div className="flex gap-2">
        <TextInput value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit (leer = alles), z.B. NetworkManager" />
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <ScrollText size={14} />} Laden
        </Button>
      </div>
      {out && (
        <OutputCard>
          <pre className="selectable max-h-[65vh] overflow-auto whitespace-pre-wrap break-all font-mono text-xs text-[var(--text-secondary)]">
            {out}
          </pre>
        </OutputCard>
      )}
    </ToolPage>
  );
}
