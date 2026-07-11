import { useState } from "react";
import { Power } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, TextInput, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";
import { useAppStore } from "../../stores/useAppStore";

export function Wol() {
  const [mac, setMac] = useState("");
  const err = useToastErr();
  const pushToast = useAppStore((s) => s.pushToast);
  const send = () =>
    api
      .wakeOnLan(mac)
      .then(() => pushToast("Magic Packet gesendet", "success"))
      .catch(err);
  return (
    <ToolPage title="Wake-on-LAN" subtitle="Rechner per Magic Packet aufwecken.">
      <OutputCard>
        <div className="flex gap-2">
          <TextInput placeholder="AA:BB:CC:DD:EE:FF" value={mac} onChange={(e) => setMac(e.target.value)} />
          <Button onClick={send}>
            <Power size={14} /> Aufwecken
          </Button>
        </div>
      </OutputCard>
    </ToolPage>
  );
}
