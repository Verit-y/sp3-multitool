import { useState } from "react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, TextArea, CopyRow, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";

const OPS: { id: string; label: string }[] = [
  { id: "hex_encode", label: "Hex →" },
  { id: "hex_decode", label: "Hex ←" },
  { id: "binary_encode", label: "Binär →" },
  { id: "binary_decode", label: "Binär ←" },
  { id: "rot13", label: "ROT13" },
  { id: "reverse", label: "Umkehren" },
  { id: "morse_encode", label: "Morse →" },
];

export function Encoder() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const err = useToastErr();
  const run = (op: string) => api.encoderTransform(input, op).then(setOutput).catch(err);
  return (
    <ToolPage title="Encoder-Multitool" subtitle="Hex · Binär · ROT13 · Morse · Umkehren.">
      <TextArea rows={3} placeholder="Eingabe…" value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        {OPS.map((o) => (
          <Button key={o.id} variant="ghost" onClick={() => run(o.id)}>
            {o.label}
          </Button>
        ))}
      </div>
      {output && (
        <OutputCard>
          <CopyRow label="" value={output} />
        </OutputCard>
      )}
    </ToolPage>
  );
}
