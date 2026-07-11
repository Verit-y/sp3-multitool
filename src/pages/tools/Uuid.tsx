import { useState } from "react";
import { Fingerprint } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, CopyRow, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";
import { Slider } from "../../components/ui/Slider";

export function Uuid() {
  const [count, setCount] = useState(5);
  const [ids, setIds] = useState<string[]>([]);
  const err = useToastErr();
  return (
    <ToolPage title="UUID-Generator" subtitle="Zufällige UUID v4.">
      <OutputCard>
        <div className="mb-3 flex items-center justify-between text-sm">
          <span>Anzahl</span>
          <span className="font-mono text-accent-light">{count}</span>
        </div>
        <Slider value={count} min={1} max={50} onChange={setCount} />
        <div className="mt-4">
          <Button onClick={() => api.generateUuid(count).then(setIds).catch(err)}>
            <Fingerprint size={14} /> Generieren
          </Button>
        </div>
      </OutputCard>
      {ids.length > 0 && (
        <OutputCard>
          {ids.map((id) => (
            <CopyRow key={id} label="" value={id} />
          ))}
        </OutputCard>
      )}
    </ToolPage>
  );
}
