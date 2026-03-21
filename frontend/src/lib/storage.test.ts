import {beforeEach, describe, expect, it} from 'vitest';
import {
  APP_STATE_SCHEMA_VERSION,
  APP_STATE_STORAGE_KEY,
  DEFAULT_APP_STATE,
} from '@/data/mockAppState';
import {loadAppState, resetAppState, saveAppState} from '@/lib/storage';
import type {AppState} from '@/types/app';

describe('storage helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns the default state when storage is empty', () => {
    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);
  });

  it('drops stale schema versions', () => {
    localStorage.setItem(
      APP_STATE_STORAGE_KEY,
      JSON.stringify({schemaVersion: APP_STATE_SCHEMA_VERSION - 1, data: {broken: true}}),
    );

    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);
  });

  it('saves and resets app state', () => {
    const updated: AppState = {
      ...DEFAULT_APP_STATE,
      ui: {...DEFAULT_APP_STATE.ui, currentView: 'projects'},
    };

    saveAppState(updated);
    expect(loadAppState().ui.currentView).toBe('projects');

    resetAppState();
    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);
  });
});