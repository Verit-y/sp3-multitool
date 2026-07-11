import { useEffect, useState } from "react";
import { Save, RefreshCw } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, TextArea, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";
import { useAppStore } from "../../stores/useAppStore";

export function Hosts() {
  const [content, setContent] = useState("");
  const err = useToastErr();
  const { pushToast, setLogOpen } = useAppStore();

  const load = () => {
    api.readHosts().then(setContent).catch(err);
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setLogOpen(true);
    try {
      const code = await api.writeHosts(content);
      pushToast(code === 0 ? "/etc/hosts gespeichert" : `Fehler (${code})`, code === 0 ? "success" : "error");
    } catch (e) {
      err(e);
    }
  };

  return (
    <ToolPage title="Hosts-Datei Editor" subtitle="/etc/hosts bearbeiten (pkexec zum Speichern).">
      <div className="flex gap-2">
        <Button onClick={save}>
          <Save size={14} /> Speichern
        </Button>
        <Button variant="ghost" onClick={load}>
          <RefreshCw size={14} /> Neu laden
        </Button>
      </div>
      <TextArea rows={18} value={content} onChange={(e) => setContent(e.target.value)} />
    </ToolPage>
  );
}
