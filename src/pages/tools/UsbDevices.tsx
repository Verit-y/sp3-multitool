import { useEffect, useState } from "react";
import { api, type UsbDevice } from "../../lib/tauri";
import { ToolPage, OutputCard, useToastErr } from "../../components/ui/ToolPage";
import { Badge } from "../../components/ui/Badge";

export function UsbDevices() {
  const [devs, setDevs] = useState<UsbDevice[]>([]);
  const err = useToastErr();
  useEffect(() => {
    api.listUsbDevices().then(setDevs).catch(err);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ToolPage title="USB-Geräte" subtitle="Angeschlossene USB-Geräte (lsusb).">
      <OutputCard>
        {devs.map((d, i) => (
          <div key={i} className="flex items-center justify-between border-b border-[var(--border-glass)] py-2 text-sm last:border-0">
            <span className="min-w-0 truncate text-[var(--text-primary)]">{d.name}</span>
            <span className="flex shrink-0 items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Badge tone="accent">{d.id}</Badge>
              Bus {d.bus} · Dev {d.device}
            </span>
          </div>
        ))}
      </OutputCard>
    </ToolPage>
  );
}
