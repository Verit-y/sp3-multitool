import type { ReactNode } from "react";
import { Copy } from "lucide-react";
import { GlassCard } from "./GlassCard";
import { useAppStore } from "../../stores/useAppStore";

/** Standard page header used across all tool tabs. */
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h1 className="text-xl font-semibold">{title}</h1>
      {subtitle && <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>}
    </div>
  );
}

export function ToolPage({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="space-y-4 p-6">
      <PageHeader title={title} subtitle={subtitle} />
      {children}
    </div>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={
        "w-full rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none focus:border-[var(--border-glass-hover)] " +
        (props.className ?? "")
      }
    />
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={
        "selectable w-full rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] p-3 font-mono text-sm outline-none focus:border-[var(--border-glass-hover)] " +
        (props.className ?? "")
      }
    />
  );
}

export function CopyRow({ label, value }: { label: string; value: string }) {
  const pushToast = useAppStore((s) => s.pushToast);
  return (
    <div className="flex items-center gap-2 border-b border-[var(--border-glass)] py-1.5 last:border-0">
      {label && <span className="w-24 shrink-0 text-xs text-[var(--text-tertiary)]">{label}</span>}
      <span className="selectable min-w-0 flex-1 break-all font-mono text-xs text-[var(--text-secondary)]">{value}</span>
      <button
        onClick={() => {
          navigator.clipboard.writeText(value);
          pushToast("Kopiert", "success");
        }}
        className="shrink-0 text-[var(--text-tertiary)] hover:text-accent-light"
      >
        <Copy size={13} />
      </button>
    </div>
  );
}

export function OutputCard({ children }: { children: ReactNode }) {
  return <GlassCard>{children}</GlassCard>;
}

/** Shared error helper hook. */
export function useToastErr() {
  const pushToast = useAppStore((s) => s.pushToast);
  return (e: unknown) => pushToast(String(e), "error");
}
