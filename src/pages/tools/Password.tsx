import { useState } from "react";
import { KeyRound, RefreshCw } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, CopyRow, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";
import { Toggle } from "../../components/ui/Toggle";
import { Slider } from "../../components/ui/Slider";

export function Password() {
  const [len, setLen] = useState(20);
  const [symbols, setSymbols] = useState(true);
  const [digits, setDigits] = useState(true);
  const [pw, setPw] = useState("");
  const err = useToastErr();

  const gen = () => api.generatePassword(len, symbols, digits).then(setPw).catch(err);

  return (
    <ToolPage title="Passwort-Generator" subtitle="Sichere Zufallspasswörter.">
      <OutputCard>
        <div className="mb-3 flex items-center justify-between text-sm">
          <span>Länge</span>
          <span className="font-mono text-accent-light">{len}</span>
        </div>
        <Slider value={len} min={8} max={64} onChange={setLen} />
        <div className="mt-4 flex items-center gap-6 text-sm">
          <label className="flex items-center gap-2">
            <Toggle checked={symbols} onChange={setSymbols} /> Symbole
          </label>
          <label className="flex items-center gap-2">
            <Toggle checked={digits} onChange={setDigits} /> Zahlen
          </label>
        </div>
        <div className="mt-4">
          <Button onClick={gen}>
            <RefreshCw size={14} /> Generieren
          </Button>
        </div>
      </OutputCard>
      {pw && (
        <OutputCard>
          <div className="flex items-center gap-2">
            <KeyRound size={16} className="text-accent-light" />
            <CopyRow label="" value={pw} />
          </div>
        </OutputCard>
      )}
    </ToolPage>
  );
}
