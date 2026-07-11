import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, useToastErr } from "../../components/ui/ToolPage";

export function Firewall() {
  const [out, setOut] = useState("");
  const err = useToastErr();
  useEffect(() => {
    api.firewallStatus().then(setOut).catch(err);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ToolPage title="Firewall-Status" subtitle="ufw / firewalld.">
      <OutputCard>
        {out ? (
          <pre className="selectable whitespace-pre-wrap font-mono text-xs text-[var(--text-secondary)]">{out}</pre>
        ) : (
          <div className="flex items-center gap-2 text-sm text-[var(--text-tertiary)]">
            <Flame size={16} /> Lade Status…
          </div>
        )}
      </OutputCard>
    </ToolPage>
  );
}
