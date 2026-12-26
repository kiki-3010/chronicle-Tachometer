import { DEFAULT_SETTINGS } from "./config.js";

const STORAGE_KEY = "chronicle_tachometer_save_v1";

export function loadSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        unlockedLevel: 1,
        completedLevels: [],
        settings: { ...DEFAULT_SETTINGS },
      };
    }
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch {
    return {
      unlockedLevel: 1,
      completedLevels: [],
      settings: { ...DEFAULT_SETTINGS },
    };
  }
}

export function saveGameData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export function resetSaveData() {
  const fresh = {
    unlockedLevel: 1,
    completedLevels: [],
    settings: { ...DEFAULT_SETTINGS },
  };
  saveGameData(fresh);
  return fresh;
}
