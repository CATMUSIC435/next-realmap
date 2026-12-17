import { create } from "zustand";
import type { Coords, ProjectListItem } from "@dxmd/shared/types/project";

const FAVORITES_STORAGE_KEY = "dxmd_realmap_favorites_v1";

interface MapStore {
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  selectedRegion: string;
  setSelectedRegion: (region: string) => void;

  only360: boolean;
  setOnly360: (value: boolean) => void;

  onlyFavorites: boolean;
  setOnlyFavorites: (value: boolean) => void;

  sortByDistance: boolean;
  setSortByDistance: (value: boolean) => void;

  userCoords: Coords | null;
  setUserCoords: (coords: Coords | null) => void;

  favoriteIds: number[];
  hydrateFavorites: () => void;
  toggleFavorite: (id: number) => void;

  compareIds: number[];
  toggleCompare: (id: number) => void;
  clearCompare: () => void;

  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;

  isSheetOpen: boolean;
  setIsSheetOpen: (isOpen: boolean) => void;

  selectedProject: ProjectListItem | null;
  setSelectedProject: (project: ProjectListItem | null) => void;

  highlightedId: number | string | null;
  setHighlightedId: (id: number | string | null) => void;
}

export const useMapStore = create<MapStore>((set, get) => ({
  searchQuery: "",
  setSearchQuery: (query) => set({ searchQuery: query }),

  selectedRegion: "Tất cả",
  setSelectedRegion: (region) => set({ selectedRegion: region }),

  only360: false,
  setOnly360: (only360) => set({ only360 }),

  onlyFavorites: false,
  setOnlyFavorites: (onlyFavorites) => set({ onlyFavorites }),

  sortByDistance: false,
  setSortByDistance: (sortByDistance) => set({ sortByDistance }),

  userCoords: null,
  setUserCoords: (userCoords) => set({ userCoords }),

  favoriteIds: [],
  hydrateFavorites: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          set({ favoriteIds: parsed.filter((n) => typeof n === "number") });
        }
      }
    } catch {
      // ignore storage errors
    }
  },
  toggleFavorite: (id) => {
    const current = get().favoriteIds;
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    set({ favoriteIds: next });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
  },

  compareIds: [],
  toggleCompare: (id) => {
    const current = get().compareIds;
    if (current.includes(id)) {
      set({ compareIds: current.filter((x) => x !== id) });
    } else if (current.length < 3) {
      set({ compareIds: [...current, id] });
    }
  },
  clearCompare: () => set({ compareIds: [] }),

  isSidebarOpen: true,
  setIsSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),

  isSheetOpen: false,
  setIsSheetOpen: (isOpen) => set({ isSheetOpen: isOpen }),

  selectedProject: null,
  setSelectedProject: (project) => set({ selectedProject: project }),

  highlightedId: null,
  setHighlightedId: (id) => set({ highlightedId: id }),
}));
