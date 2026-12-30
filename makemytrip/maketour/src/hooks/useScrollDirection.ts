import { useScrollStore } from '../store/useScrollStore';

export function useScrollDirection() {
  return useScrollStore((s) => s.direction);
}
