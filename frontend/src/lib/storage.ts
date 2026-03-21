import {
  APP_STATE_SCHEMA_VERSION,
  APP_STATE_STORAGE_KEY,
  DEFAULT_APP_STATE,
} from '@/data/mockAppState';
import type {AppState} from '@/types/app';

export function loadAppState(): AppState {
  const raw = localStorage.getItem(APP_STATE_STORAGE_KEY);

  if (!raw) {
    return DEFAULT_APP_STATE;
  }

  try {
    const parsed = JSON.parse(raw) as AppState;

    if (parsed.schemaVersion !== APP_STATE_SCHEMA_VERSION) {
      return DEFAULT_APP_STATE;
    }

    return parsed;
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function saveAppState(state: AppState) {
  localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(state));
}

export function resetAppState() {
  localStorage.removeItem(APP_STATE_STORAGE_KEY);
}