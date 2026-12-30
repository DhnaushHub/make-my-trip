import { create } from 'zustand';
import { ThreeSceneMode } from '../types/travel';

interface ThreeState {
  sceneMode: ThreeSceneMode;
  routeOverride: ThreeSceneMode | null;
  focusedCoordinates: [number, number] | null;
  focusedPlaceName: string;
  intensity: number;
  setSceneMode: (mode: ThreeSceneMode) => void;
  setRouteOverride: (mode: ThreeSceneMode | null) => void;
  focusGlobeLocation: (coords: [number, number] | null, placeName?: string) => void;
  setIntensity: (intensity: number) => void;
}

export const useThreeStore = create<ThreeState>((set) => ({
  sceneMode: 'hero',
  routeOverride: null,
  focusedCoordinates: [38.7223, -9.1393], // Lisbon default
  focusedPlaceName: 'Lisbon, Portugal',
  intensity: 1,
  setSceneMode: (sceneMode) => set({ sceneMode }),
  setRouteOverride: (routeOverride) => set({ routeOverride }),
  focusGlobeLocation: (focusedCoordinates, focusedPlaceName = '') =>
    set({ focusedCoordinates, focusedPlaceName }),
  setIntensity: (intensity) => set({ intensity }),
}));
