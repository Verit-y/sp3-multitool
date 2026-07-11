import { clsx } from "../../lib/utils";
import { pct } from "../../lib/utils";

interface Props {
  value: number; // 0-100
  className?: string;
  tone?: "accent" | "warning" | "danger";
}

export function ProgressBar({ value, className, tone = "accent" }: Props) {
  const v = pct(value);
  const color =
    tone === "danger"
      ? "var(--danger)"
      : tone === "warning"
        ? "var(--warning)"
        : "var(--accent)";
  return (
    <div className={clsx("h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]", className)}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${v}%`, background: color }}
      />
    </div>
  );
}
