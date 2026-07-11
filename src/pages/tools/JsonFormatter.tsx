import { useState } from "react";
import { Braces } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, TextArea, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";

export function JsonFormatter() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const err = useToastErr();
  return (
    <ToolPage title="JSON-Formatter" subtitle="JSON validieren & schön formatieren.">
      <TextArea rows={8} placeholder='{"key":"value"}' value={input} onChange={(e) => setInput(e.target.value)} />
      <Button onClick={() => api.formatJson(input).then(setOutput).catch(err)}>
        <Braces size={14} /> Formatieren
      </Button>
      {output && (
        <OutputCard>
          <pre className="selectable max-h-[55vh] overflow-auto whitespace-pre-wrap font-mono text-xs text-[var(--text-secondary)]">
            {output}
          </pre>
        </OutputCard>
      )}
    </ToolPage>
  );
}
