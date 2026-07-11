import { create } from "zustand";
import type { Package, PackageSource } from "../lib/tauri";

interface PackageState {
  /** cache keyed by `${source}:${query}` */
  cache: Record<string, Package[]>;
  setResults: (source: PackageSource, query: string, results: Package[]) => void;
  getResults: (source: PackageSource, query: string) => Package[] | undefined;
}

const key = (source: PackageSource, query: string) => `${source}:${query.trim().toLowerCase()}`;

export const usePackageStore = create<PackageState>((set, get) => ({
  cache: {},
  setResults: (source, query, results) =>
    set((s) => ({ cache: { ...s.cache, [key(source, query)]: results } })),
  getResults: (source, query) => get().cache[key(source, query)],
}));
