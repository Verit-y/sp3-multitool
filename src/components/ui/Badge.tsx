import { clsx } from "../../lib/utils";
import type { ReactNode } from "react";

type Tone = "accent" | "neutral" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  accent: "bg-[var(--accent-subtle)] text-accent-light",
  neutral: "bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger/15 text-danger",
};

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        tones[tone]
      )}
    >
      {children}
    </span>
  );
}
