import { useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeft, Search } from "lucide-react";
import { clsx } from "../../lib/utils";
import { useAppStore } from "../../stores/useAppStore";
import { tabs, groupOrder } from "../../lib/tabs";

export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggle = useAppStore((s) => s.toggleSidebar);
  const [filter, setFilter] = useState("");

  const grouped = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const visible = q ? tabs.filter((t) => t.label.toLowerCase().includes(q)) : tabs;
    return groupOrder
      .map((g) => ({ group: g, items: visible.filter((t) => t.group === g) }))
      .filter((g) => g.items.length > 0);
  }, [filter]);

  return (
    <aside
      className={clsx(
        "gradient-sidebar flex flex-col border-r border-[var(--border-glass)] transition-all duration-200",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {!collapsed && (
        <div className="p-2">
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-2 py-1.5">
            <Search size={14} className="text-[var(--text-tertiary)]" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Tabs filtern…"
              className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none"
            />
          </div>
        </div>
      )}

      <nav className="flex flex-1 flex-col gap-3 overflow-y-auto p-2">
        {grouped.map(({ group, items }) => (
          <div key={group}>
            {!collapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                {group}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {items.map(({ id, path, label, icon: Icon }) => (
                <NavLink
                  key={id}
                  to={path}
                  end={path === "/"}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    clsx(
                      "relative flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-[var(--accent-subtle)] text-accent-light"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-glass)] hover:text-[var(--text-primary)]"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-accent" />
                      )}
                      <Icon size={17} />
                      {!collapsed && <span className="truncate">{label}</span>}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-glass)] p-2">
        <button
          onClick={toggle}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-glass)] hover:text-[var(--text-primary)]"
        >
          {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
          {!collapsed && <span>Einklappen</span>}
        </button>
      </div>
    </aside>
  );
}
