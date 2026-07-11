import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { api, type SslInfo } from "../../lib/tauri";
import { ToolPage, OutputCard, TextInput, CopyRow, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";

export function Ssl() {
  const [host, setHost] = useState("");
  const [info, setInfo] = useState<SslInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const err = useToastErr();
  const run = async () => {
    setLoading(true);
    try {
      setInfo(await api.sslCertCheck(host));
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  return (
    <ToolPage title="SSL/TLS-Zertifikat-Check" subtitle="Zertifikatsdetails eines Hosts.">
      <div className="flex gap-2">
        <TextInput placeholder="example.com" value={host} onChange={(e) => setHost(e.target.value)} />
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />} Prüfen
        </Button>
      </div>
      {info && (
        <OutputCard>
          <CopyRow label="Subject" value={info.subject} />
          <CopyRow label="Issuer" value={info.issuer} />
          <CopyRow label="Gültig ab" value={info.notBefore} />
          <CopyRow label="Gültig bis" value={info.notAfter} />
        </OutputCard>
      )}
    </ToolPage>
  );
}
