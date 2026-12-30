import { create } from 'zustand';

interface ScrollState {
  scrollY: number;
  progress: number; // 0 to 1
  direction: 'up' | 'down';
  activeSection: string;
  setScroll: (scrollY: number, progress: number, direction: 'up' | 'down') => void;
  setActiveSection: (section: string) => void;
}

export const useScrollStore = create<ScrollState>((set) => ({
  scrollY: 0,
  progress: 0,
  direction: 'down',
  activeSection: 'home',
  setScroll: (scrollY, progress, direction) => set({ scrollY, progress, direction }),
  setActiveSection: (activeSection) => set({ activeSection }),
}));
