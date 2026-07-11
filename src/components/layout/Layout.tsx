import { useEffect, type ReactNode } from "react";
import { Titlebar } from "./Titlebar";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { LogPanel } from "./LogPanel";
import { DropOverlay } from "./DropOverlay";
import { ToastHost } from "../ui/ToastHost";
import { CommandPalette } from "../ui/CommandPalette";
import { useSystemStats } from "../../stores/useSystemStats";

export function Layout({ children }: { children: ReactNode }) {
  const start = useSystemStats((s) => s.start);
  // Subscribe once to the backend's pushed system-stats stream.
  useEffect(() => start(), [start]);

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Titlebar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-auto">{children}</main>
      </div>
      <StatusBar />
      <LogPanel />
      <ToastHost />
      <CommandPalette />
      <DropOverlay />
    </div>
  );
}
