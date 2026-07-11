import { useEffect, useState } from "react";
import { Save, RefreshCw, HelpCircle } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, TextArea, TextInput, OutputCard, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";
import { useAppStore } from "../../stores/useAppStore";

export function Crontab() {
  const [content, setContent] = useState("");
  const [expr, setExpr] = useState("*/5 * * * *");
  const [explain, setExplain] = useState("");
  const err = useToastErr();
  const pushToast = useAppStore((s) => s.pushToast);

  const load = () => {
    api.readCrontab().then(setContent).catch(err);
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ToolPage title="Crontab-Editor" subtitle="Cronjobs bearbeiten & erklären.">
      <OutputCard>
        <div className="flex gap-2">
          <TextInput placeholder="* * * * *" value={expr} onChange={(e) => setExpr(e.target.value)} />
          <Button variant="ghost" onClick={() => api.explainCron(expr).then(setExplain).catch(err)}>
            <HelpCircle size={14} /> Erklären
          </Button>
        </div>
        {explain && <p className="mt-2 text-sm text-accent-light">{explain}</p>}
      </OutputCard>

      <div className="flex gap-2">
        <Button
          onClick={() =>
            api
              .writeCrontab(content)
              .then(() => pushToast("Crontab gespeichert", "success"))
              .catch(err)
          }
        >
          <Save size={14} /> Speichern
        </Button>
        <Button variant="ghost" onClick={load}>
          <RefreshCw size={14} /> Neu laden
        </Button>
      </div>
      <TextArea rows={14} value={content} onChange={(e) => setContent(e.target.value)} />
    </ToolPage>
  );
}
