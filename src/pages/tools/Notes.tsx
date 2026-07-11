import { useEffect, useRef, useState } from "react";
import { api } from "../../lib/tauri";
import { ToolPage, TextArea } from "../../components/ui/ToolPage";
import { useAppStore } from "../../stores/useAppStore";

export function Notes() {
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState(true);
  const timer = useRef<number>();
  const pushToast = useAppStore((s) => s.pushToast);

  useEffect(() => {
    api.loadNote().then(setContent).catch(() => {});
  }, []);

  const onChange = (v: string) => {
    setContent(v);
    setSaved(false);
    window.clearTimeout(timer.current);
    // Debounced autosave.
    timer.current = window.setTimeout(() => {
      api
        .saveNote(v)
        .then(() => setSaved(true))
        .catch((e) => pushToast(String(e), "error"));
    }, 600);
  };

  return (
    <ToolPage title="Notizen" subtitle={saved ? "Automatisch gespeichert." : "Speichere…"}>
      <TextArea rows={20} value={content} onChange={(e) => onChange(e.target.value)} placeholder="Notizen…" />
    </ToolPage>
  );
}
