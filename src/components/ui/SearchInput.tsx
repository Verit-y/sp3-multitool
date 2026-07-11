import { Search } from "lucide-react";
import { clsx } from "../../lib/utils";
import type { InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  wrapperClassName?: string;
}

export function SearchInput({ wrapperClassName, className, ...rest }: Props) {
  return (
    <div
      className={clsx(
        "flex items-center gap-2 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 focus-within:border-[var(--border-glass-hover)]",
        wrapperClassName
      )}
    >
      <Search size={16} className="text-[var(--text-tertiary)] shrink-0" />
      <input
        className={clsx(
          "w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none",
          className
        )}
        {...rest}
      />
    </div>
  );
}
