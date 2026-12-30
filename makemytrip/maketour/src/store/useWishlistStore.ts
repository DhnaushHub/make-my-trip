import { create } from 'zustand';
import { ResolvedPlace } from '../types';

export interface WishlistEntry {
  id: string;
  name: string;
  region: string;
  imageUrl: string;
  price?: number;
  resolved?: ResolvedPlace;
}

interface WishlistState {
  items: WishlistEntry[];
  toggleItem: (item: WishlistEntry) => boolean;
  removeItem: (idOrName: string) => void;
  hasItem: (idOrName: string) => boolean;
}

const STORAGE_KEY = 'skyluxe_wishlist';

function readInitial(): WishlistEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  items: readInitial(),
  toggleItem: (entry) => {
    const exists = get().items.some(
      (i) => i.id === entry.id || i.name.toLowerCase() === entry.name.toLowerCase()
    );
    const next = exists
      ? get().items.filter(
          (i) => i.id !== entry.id && i.name.toLowerCase() !== entry.name.toLowerCase()
        )
      : [entry, ...get().items];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ items: next });
    return !exists;
  },
  removeItem: (idOrName) => {
    const next = get().items.filter(
      (i) => i.id !== idOrName && i.name.toLowerCase() !== idOrName.toLowerCase()
    );
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ items: next });
  },
  hasItem: (idOrName) =>
    get().items.some(
      (i) => i.id === idOrName || i.name.toLowerCase() === idOrName.toLowerCase()
    ),
}));
