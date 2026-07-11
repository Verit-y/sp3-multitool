import { create } from "zustand";
import { onSystemStats, type SystemStats } from "../lib/tauri";

interface StatsState {
  stats: SystemStats | null;
  _init: boolean;
  start: () => void;
}

export const useSystemStats = create<StatsState>((set, get) => ({
  stats: null,
  _init: false,
  start: () => {
    if (get()._init) return;
    set({ _init: true });
    // One subscription for the whole app; backend pushes every 2s.
    onSystemStats((s) => set({ stats: s }));
  },
}));
