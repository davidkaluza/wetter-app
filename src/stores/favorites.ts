import { create } from 'zustand';
import type { GeoResult } from '../services/open-meteo';

export interface Location {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

const STORAGE_KEY = 'wx.favorites.v1';
const ACTIVE_KEY = 'wx.favorites.activeIndex.v1';

const DEFAULT_LOCATION: Location = {
  id: 'default-berlin',
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.41,
  country: 'Deutschland',
  admin1: 'Berlin',
};

function readFavorites(): Location[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Location[];
    return Array.isArray(parsed) ? parsed.filter(isLocation) : [];
  } catch {
    return [];
  }
}

function writeFavorites(list: Location[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Quota exceeded or localStorage disabled — ignore.
  }
}

function readActive(): number {
  try {
    const v = localStorage.getItem(ACTIVE_KEY);
    const n = v == null ? 0 : parseInt(v, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function writeActive(idx: number): void {
  try {
    localStorage.setItem(ACTIVE_KEY, String(idx));
  } catch {
    // ignore
  }
}

function isLocation(v: unknown): v is Location {
  if (!v || typeof v !== 'object') return false;
  const o = v as Partial<Location>;
  return (
    typeof o.id === 'string' &&
    typeof o.name === 'string' &&
    typeof o.latitude === 'number' &&
    typeof o.longitude === 'number'
  );
}

export interface FavoritesState {
  favorites: Location[];
  activeIndex: number;
  hydrated: boolean;
  hydrate: () => void;
  add: (geo: GeoResult) => Location;
  addRaw: (loc: Location) => void;
  remove: (id: string) => void;
  setActive: (idx: number) => void;
  setActiveById: (id: string) => void;
  move: (from: number, to: number) => void;
  getActive: () => Location | null;
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  favorites: [],
  activeIndex: 0,
  hydrated: false,

  hydrate() {
    if (get().hydrated) return;
    let favs = readFavorites();
    if (favs.length === 0) {
      favs = [DEFAULT_LOCATION];
      writeFavorites(favs);
    }
    const active = Math.min(readActive(), favs.length - 1);
    set({ favorites: favs, activeIndex: Math.max(0, active), hydrated: true });
  },

  add(geo) {
    const existing = get().favorites.find(
      (f) =>
        Math.abs(f.latitude - geo.latitude) < 0.001 &&
        Math.abs(f.longitude - geo.longitude) < 0.001,
    );
    if (existing) {
      const idx = get().favorites.indexOf(existing);
      set({ activeIndex: idx });
      writeActive(idx);
      return existing;
    }
    const loc: Location = {
      id: `${geo.id}-${geo.latitude.toFixed(3)}-${geo.longitude.toFixed(3)}`,
      name: geo.name,
      latitude: geo.latitude,
      longitude: geo.longitude,
      country: geo.country,
      admin1: geo.admin1,
    };
    const next = [...get().favorites, loc];
    set({ favorites: next, activeIndex: next.length - 1 });
    writeFavorites(next);
    writeActive(next.length - 1);
    return loc;
  },

  addRaw(loc) {
    const existing = get().favorites.find(
      (f) =>
        Math.abs(f.latitude - loc.latitude) < 0.001 &&
        Math.abs(f.longitude - loc.longitude) < 0.001,
    );
    if (existing) {
      const idx = get().favorites.indexOf(existing);
      set({ activeIndex: idx });
      writeActive(idx);
      return;
    }
    const next = [...get().favorites, loc];
    set({ favorites: next, activeIndex: next.length - 1 });
    writeFavorites(next);
    writeActive(next.length - 1);
  },

  remove(id) {
    const favs = get().favorites.filter((f) => f.id !== id);
    const active = Math.min(get().activeIndex, Math.max(0, favs.length - 1));
    set({ favorites: favs, activeIndex: active });
    writeFavorites(favs);
    writeActive(active);
  },

  setActive(idx) {
    const safe = Math.max(0, Math.min(idx, get().favorites.length - 1));
    set({ activeIndex: safe });
    writeActive(safe);
  },

  setActiveById(id) {
    const idx = get().favorites.findIndex((f) => f.id === id);
    if (idx >= 0) get().setActive(idx);
  },

  move(from, to) {
    const favs = [...get().favorites];
    if (from < 0 || from >= favs.length || to < 0 || to >= favs.length) return;
    const [item] = favs.splice(from, 1);
    if (!item) return;
    favs.splice(to, 0, item);
    const activeId = get().favorites[get().activeIndex]?.id;
    const nextActive = activeId ? favs.findIndex((f) => f.id === activeId) : 0;
    set({ favorites: favs, activeIndex: Math.max(0, nextActive) });
    writeFavorites(favs);
    writeActive(Math.max(0, nextActive));
  },

  getActive() {
    const { favorites, activeIndex } = get();
    return favorites[activeIndex] ?? null;
  },
}));
