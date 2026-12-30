import { create } from 'zustand';

interface LoadingState {
  activeTasks: Record<string, string>;
  activeCount: number;
  initialBootDone: boolean;
  lastError: string | null;
  startTask: (id: string, label?: string) => void;
  finishTask: (id: string) => void;
  markBootDone: () => void;
  setLastError: (message: string | null) => void;
  clearAll: () => void;
}

export const useLoadingStore = create<LoadingState>((set) => ({
  activeTasks: {},
  activeCount: 0,
  initialBootDone: false,
  lastError: null,
  startTask: (id, label = 'Loading...') =>
    set((state) => {
      const next = { ...state.activeTasks, [id]: label };
      return { activeTasks: next, activeCount: Object.keys(next).length };
    }),
  finishTask: (id) =>
    set((state) => {
      if (!(id in state.activeTasks)) return state;
      const next = { ...state.activeTasks };
      delete next[id];
      return { activeTasks: next, activeCount: Object.keys(next).length };
    }),
  markBootDone: () => set({ initialBootDone: true }),
  setLastError: (lastError) => set({ lastError }),
  clearAll: () => set({ activeTasks: {}, activeCount: 0, lastError: null }),
}));
