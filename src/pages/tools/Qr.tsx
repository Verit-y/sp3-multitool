import { useState } from "react";
import { QrCode } from "lucide-react";
import { api } from "../../lib/tauri";
import { ToolPage, OutputCard, TextInput, useToastErr } from "../../components/ui/ToolPage";
import { Button } from "../../components/ui/Button";

export function Qr() {
  const [text, setText] = useState("");
  const [svg, setSvg] = useState("");
  const err = useToastErr();
  return (
    <ToolPage title="QR-Code Generator" subtitle="Text/URL als QR-Code.">
      <div className="flex gap-2">
        <TextInput placeholder="Text oder URL…" value={text} onChange={(e) => setText(e.target.value)} />
        <Button onClick={() => api.generateQr(text).then(setSvg).catch(err)}>
          <QrCode size={14} /> Erzeugen
        </Button>
      </div>
      {svg && (
        <OutputCard>
          <div className="mx-auto w-[240px]" dangerouslySetInnerHTML={{ __html: svg }} />
        </OutputCard>
      )}
    </ToolPage>
  );
}
