import { create } from "zustand";

export interface Toast {
  id: number;
  message: string;
  kind: "success" | "error" | "info";
}

interface AppState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  logOpen: boolean;
  toggleLog: () => void;
  setLogOpen: (open: boolean) => void;

  logLines: string[];
  appendLog: (line: string) => void;
  clearLog: () => void;

  toasts: Toast[];
  pushToast: (message: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: number) => void;
}

let toastId = 0;
const MAX_LOG_LINES = 2000;

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  logOpen: false,
  toggleLog: () => set((s) => ({ logOpen: !s.logOpen })),
  setLogOpen: (open) => set({ logOpen: open }),

  logLines: [],
  appendLog: (line) =>
    set((s) => {
      const next = [...s.logLines, line];
      if (next.length > MAX_LOG_LINES) next.splice(0, next.length - MAX_LOG_LINES);
      return { logLines: next };
    }),
  clearLog: () => set({ logLines: [] }),

  toasts: [],
  pushToast: (message, kind = "info") =>
    set((s) => ({ toasts: [...s.toasts, { id: ++toastId, message, kind }] })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
