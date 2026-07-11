import { clsx } from "../../lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

interface Props extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  interactive?: boolean;
}

export function GlassCard({ children, interactive, className, ...rest }: Props) {
  return (
    <div
      className={clsx("glass-card p-4", interactive && "cursor-pointer", className)}
      {...rest}
    >
      {children}
    </div>
  );
}
