import { useEffect } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { useAppStore, type Toast } from "../../stores/useAppStore";

const icons = {
  success: <CheckCircle2 size={16} className="text-success" />,
  error: <XCircle size={16} className="text-danger" />,
  info: <Info size={16} className="text-info" />,
};

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useAppStore((s) => s.dismissToast);
  useEffect(() => {
    const t = setTimeout(() => dismiss(toast.id), 5000);
    return () => clearTimeout(t);
  }, [toast.id, dismiss]);

  return (
    <div className="glass-card flex items-center gap-3 px-3 py-2 shadow-lg">
      {icons[toast.kind]}
      <span className="text-sm text-[var(--text-primary)]">{toast.message}</span>
      <button
        onClick={() => dismiss(toast.id)}
        className="ml-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} />
        </div>
      ))}
    </div>
  );
}
