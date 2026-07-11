import { useState } from "react";
import { Loader2, ListTree } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, TextInput, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";

export function Whois() {
  const [target, setTarget] = useState("");
  const [out, setOut] = useState("");
  const [loading, setLoading] = useState(false);
  const err = useToastErr();
  const run = async () => {
    setLoading(true);
    try {
      setOut(await api.whoisLookup(target));
    } catch (e) {
      err(e);
      setOut("");
    } finally {
      setLoading(false);
    }
  };
  return (
    <ToolPage title="Whois" subtitle="Domain- und IP-Registrierungsdaten.">
      <div className="flex gap-2">
        <TextInput placeholder="domain.com oder IP" value={target} onChange={(e) => setTarget(e.target.value)} />
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <ListTree size={14} />} Abfragen
        </Button>
      </div>
      {out && (
        <OutputCard>
          <pre className="selectable max-h-[60vh] overflow-auto whitespace-pre-wrap break-all font-mono text-xs text-[var(--text-secondary)]">
            {out}
          </pre>
        </OutputCard>
      )}
    </ToolPage>
  );
}
