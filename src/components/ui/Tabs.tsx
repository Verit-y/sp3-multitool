import { clsx } from "../../lib/utils";

interface Props<T extends string> {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}

export function Tabs<T extends string>({ tabs, active, onChange }: Props<T>) {
  return (
    <div className="flex gap-1 rounded-lg bg-[var(--bg-secondary)] p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={clsx(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-all duration-200",
            active === t.id
              ? "bg-[var(--accent-subtle)] text-accent-light"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
