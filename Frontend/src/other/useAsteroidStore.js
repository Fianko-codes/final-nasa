// src/other/useAsteroidStore.js
import { create } from 'zustand';
import { fetchNeoBrowsePage, mapNeoItemToAsteroid } from './nasaClient';

const CACHE_KEY = 'neo_asteroids_cache_v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const PAGE_SIZE = 20;
const MAX_PAGES = 3; // adjust if you want more data

function loadFromCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.timestamp || !Array.isArray(parsed.data)) return null;
    const isFresh = Date.now() - parsed.timestamp < CACHE_TTL_MS;
    if (!isFresh) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function saveToCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }));
  } catch {}
}

const useAsteroidStore = create((set, get) => ({
  // --- state ---
  type: 'C',
  speed: 0,
  distance: 0,
  size: 1,
  damage: 0,
  launched: false,
  xdistance: 100,
  ydistance: 50,
  zdistance: 0,
  launched2: true,
  clicked: true,
  crashed: false,

  // fetched data
  asteroids: [],
  selectedAsteroid: null,
  loadingAsteroids: false,
  loadError: null,

  // --- setters ---
  setType: (type) => set({ type }),
  setSpeed: (speed) => set({ speed }),
  setDistance: (distance) => set({ distance }),
  setSize: (size) => set({ size }),
  setDamage: (damage) => set({ damage }),
  setLaunched: (launched) => set({ launched }),
  setX: (xdistance) => set({ xdistance }),
  setY: (ydistance) => set({ ydistance }),
  setZ: (zdistance) => set({ zdistance }),
  setLaunched2: (launched2) => set({ launched2 }),
  setClicked: (clicked) => set({ clicked }),
  setCrashed: (crashed) => set({ crashed }),

  // --- run simulation ---
  runSimulation: () => {
    const s = get();
    const speed = Number(s.speed) || 0;
    const size = Number(s.size) || 0;
    const computedDistance =
      Number(s.distance) ||
      Math.sqrt((Number(s.xdistance) || 0) ** 2 + (Number(s.ydistance) || 0) ** 2 + (Number(s.zdistance) || 0) ** 2) ||
      1;

    const typeMultiplier = s.type === 'A' ? 1.2 : s.type === 'B' ? 1.5 : 1;
    const damage = ((speed * size) / Math.max(computedDistance, 1)) * typeMultiplier;

    set({
      damage,
      launched: true,
      launched2: !s.launched2,
    });

    console.log('runSimulation →', { speed, size, computedDistance, damage });
    return damage;
  },

  fetchAsteroids: async () => {
    set({ loadingAsteroids: true, loadError: null });
    try {
      const cached = loadFromCache();
      if (cached && cached.length) {
        set({ asteroids: cached, loadingAsteroids: false });
        return;
      }

      let page = 0;
      let totalPages = 1;
      const collected = [];

      while (page < totalPages && page < MAX_PAGES) {
        const json = await fetchNeoBrowsePage(page, PAGE_SIZE);
        totalPages = json?.page?.total_pages ?? totalPages;
        const mapped = (json?.near_earth_objects || []).map(mapNeoItemToAsteroid);
        collected.push(...mapped);
        page++;
      }

      saveToCache(collected);
      set({ asteroids: collected, loadingAsteroids: false });
    } catch (err) {
      console.error('fetchAsteroids error', err);
      const fallback = loadFromCache();
      if (fallback) {
        set({ asteroids: fallback, loadingAsteroids: false, loadError: null });
      } else {
        set({ loadingAsteroids: false, loadError: (err && err.message) || 'Failed to load asteroids' });
      }
    }
  },

  // --- fetch details for a selected asteroid ---
  fetchAsteroidDetails: async (name) => {
    if (!name) return;
    const s = get();
    const list = s.asteroids || [];
    const found = list.find(a => a.name === name);
    if (!found) {
      console.warn('Asteroid not found in current list:', name);
      return;
    }

    const size = Number(found.diameter) / 2 || 1; // km radius

    set({
      selectedAsteroid: {
        name: found.name,
        speed: found.relativeVelocity,
        size,
        orbitBody: found.orbitBody,
        closeApproachDate: found.closeApproachDate,
        missDistance: found.missDistance,
      },
      speed: Number(found.relativeVelocity) || 0,
      size,
      xdistance: 100,
      ydistance: 50,
      zdistance: 0,
      distance: Number(found.missDistance) || 0,
    });

    console.log('fetchAsteroidDetails -> set state for', name, { speed: found.relativeVelocity, size });
  },
}));

export default useAsteroidStore;
