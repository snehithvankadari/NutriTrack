import { describe, it, expect } from 'vitest';
import {
  sanitizeState,
  sanitizeAppState,
  createProfileState,
  getDefaultAppState,
  todayKey,
  formatDisplayDate,
} from './storage.js';

describe('todayKey', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(todayKey(new Date(2026, 4, 9))).toBe('2026-05-09');
  });
});

describe('formatDisplayDate', () => {
  it('returns a readable date string', () => {
    const out = formatDisplayDate('2026-05-09');
    expect(out).toMatch(/2026/);
    expect(out.toLowerCase()).toMatch(/may/);
  });
});

describe('sanitizeState', () => {
  it('returns defaults for invalid input', () => {
    const s = sanitizeState(null);
    expect(s.goals.calories).toBe(2000);
    expect(s.logsByDate).toEqual({});
    expect(Array.isArray(s.weightHistory)).toBe(true);
  });

  it('keeps valid entries and drops invalid ones', () => {
    const s = sanitizeState({
      goals: { calories: 1800, protein: 150, carbs: 200, fiber: 30, currentWeight: 80, targetWeight: 75, weeklyWorkouts: 4 },
      logsByDate: {
        '2026-05-09': [
          { id: 'a', name: 'Egg', serving: '1', calories: 72, protein: 6, carbs: 0.4, fiber: 0, servings: 2, time: '08:00' },
          { bad: true },
        ],
        'bad-date': [{ name: 'x' }],
      },
      weightHistory: [{ date: '2026-05-09', weight: 80 }, { date: 'nope', weight: 70 }],
      workoutLog: { '2026-05-09': { done: true, note: 'Push day' } },
    });
    expect(s.goals.calories).toBe(1800);
    expect(s.logsByDate['2026-05-09']).toHaveLength(1);
    expect(s.logsByDate['2026-05-09'][0].name).toBe('Egg');
    expect(s.logsByDate['bad-date']).toBeUndefined();
    expect(s.weightHistory).toHaveLength(1);
    expect(s.workoutLog['2026-05-09'].done).toBe(true);
  });

  it('clamps out-of-range numbers', () => {
    const s = sanitizeState({ goals: { calories: -5, protein: 999999 } });
    expect(s.goals.calories).toBe(0);
    expect(s.goals.protein).toBe(1000);
  });

  it('sanitizes the health profile and only marks it complete when valid', () => {
    const valid = sanitizeState({
      profile: { name: '  Asha  ', age: 27, heightCm: 165.4, setupComplete: true },
    });
    expect(valid.profile).toEqual({
      name: 'Asha',
      age: 27,
      heightCm: 165.4,
      setupComplete: true,
    });

    expect(sanitizeState(null).profile).toEqual({
      name: '',
      age: 0,
      heightCm: 0,
      setupComplete: false,
    });
    expect(
      sanitizeState({ profile: { name: '', age: 27, heightCm: 165, setupComplete: true } }).profile.setupComplete,
    ).toBe(false);
    expect(
      sanitizeState({ profile: { name: 'Asha', age: 0, heightCm: 165, setupComplete: true } }).profile.setupComplete,
    ).toBe(false);
  });

  it('defaults customFoods to an empty array and sanitizes saved custom foods', () => {
    expect(sanitizeState(null).customFoods).toEqual([]);
    expect(sanitizeState({}).customFoods).toEqual([]);
    expect(sanitizeState({ customFoods: 'nope' }).customFoods).toEqual([]);

    const s = sanitizeState({
      customFoods: [
        { id: 'custom-1', name: '  Mom\'s curry ', serving: '1 bowl', calories: 320, protein: 14, carbs: 38, fiber: 6 },
        { id: 'custom-2', name: '   ' },
        { id: 'custom-3', name: '' },
        'bad',
        { id: 'custom-4', name: 'Protein shake', calories: -50, protein: 30 },
      ],
    });
    expect(s.customFoods).toHaveLength(2);
    expect(s.customFoods[0]).toMatchObject({
      id: 'custom-1',
      name: "Mom's curry",
      serving: '1 bowl',
      calories: 320,
      protein: 14,
      carbs: 38,
      fiber: 6,
      category: 'Custom',
      custom: true,
    });
    expect(s.customFoods[1]).toMatchObject({
      id: 'custom-4',
      name: 'Protein shake',
      serving: '1 serving',
      calories: 0,
      protein: 30,
      carbs: 0,
      fiber: 0,
      category: 'Custom',
      custom: true,
    });
  });

  it('gives duplicate custom food ids a fresh unique id', () => {
    const s = sanitizeState({
      customFoods: [
        { id: 'dup', name: 'A', calories: 100 },
        { id: 'dup', name: 'B', calories: 200 },
      ],
    });
    expect(s.customFoods).toHaveLength(2);
    expect(s.customFoods[0].id).toBe('dup');
    expect(s.customFoods[1].id).not.toBe('dup');
  });

  it('falls back to defaults for null or blank values instead of turning them into zero', () => {
    const s = sanitizeState({
      goals: { calories: null, protein: '', carbs: undefined, fiber: null },
      profile: { name: null, age: null, heightCm: '' },
    });
    expect(s.goals.calories).toBe(2000);
    expect(s.goals.protein).toBe(140);
    expect(s.goals.carbs).toBe(220);
    expect(s.goals.fiber).toBe(30);
    expect(s.profile).toEqual({ name: '', age: 0, heightCm: 0, setupComplete: false });
  });

  it('drops impossible calendar dates and deduplicates weight entries by date', () => {
    const s = sanitizeState({
      goals: { calories: 1800 },
      logsByDate: {
        '2026-02-31': [{ name: 'Ghost meal' }],
        '2026-05-09': [{ name: 'Egg' }],
      },
      weightHistory: [
        { date: '2026-05-09', weight: 80 },
        { date: '2026-05-09', weight: 78.5 },
        { date: '2026-13-01', weight: 70 },
        { date: '2026-05-08', weight: 81 },
        { date: '2026-05-07', weight: 0 },
      ],
      workoutLog: { '2026-02-30': { done: true, note: 'Oops' }, '2026-05-09': { done: true } },
    });
    expect(s.logsByDate['2026-02-31']).toBeUndefined();
    expect(s.logsByDate['2026-05-09']).toHaveLength(1);
    expect(s.weightHistory).toEqual([
      { date: '2026-05-08', weight: 81 },
      { date: '2026-05-09', weight: 78.5 },
    ]);
    expect(s.workoutLog['2026-02-30']).toBeUndefined();
    expect(s.workoutLog['2026-05-09'].done).toBe(true);
  });

  it('keeps serving grams for custom foods and gram-based log entries', () => {
    const s = sanitizeState({
      customFoods: [
        { id: 'custom-1', name: 'Granola', serving: '1 cup', calories: 200, protein: 8, carbs: 25, fiber: 2, grams: 50 },
        { id: 'custom-2', name: 'Mystery', calories: 100, grams: -10 },
        { id: 'custom-3', name: 'Huge', calories: 100, grams: 99999 },
      ],
      logsByDate: {
        '2026-05-09': [
          { name: 'Granola', calories: 200, protein: 8, carbs: 25, fiber: 2, servings: 0.5, grams: 25 },
          { name: 'Tiny', calories: 10, servings: 0.02 },
        ],
      },
    });
    expect(s.customFoods[0].grams).toBe(50);
    expect(s.customFoods[1].grams).toBe(0);
    expect(s.customFoods[2].grams).toBe(5000);
    expect(s.logsByDate['2026-05-09'][0]).toMatchObject({ servings: 0.5, grams: 25 });
    expect(s.logsByDate['2026-05-09'][1].servings).toBe(0.02);
    expect(s.logsByDate['2026-05-09'][1].grams).toBe(0);
  });
});

describe('multi-profile app state', () => {
  it('wraps legacy single-profile data into the first active profile', () => {
    const app = sanitizeAppState({
      profile: { name: 'Asha', age: 27, heightCm: 165, setupComplete: true },
      goals: { calories: 1800, currentWeight: 62.5 },
      logsByDate: { '2026-05-09': [{ id: 'e1', name: 'Egg', calories: 72, servings: 1 }] },
      customFoods: [{ id: 'c1', name: 'Smoothie', calories: 150, grams: 250 }],
      weightHistory: [{ date: '2026-05-09', weight: 62.5 }],
      workoutLog: { '2026-05-09': { done: true, note: 'Walk' } },
    });
    expect(app.profiles).toHaveLength(1);
    expect(app.activeProfileId).toBe(app.profiles[0].id);
    expect(app.profiles[0].profile.name).toBe('Asha');
    expect(app.profiles[0].goals.calories).toBe(1800);
    expect(app.profiles[0].logsByDate['2026-05-09']).toHaveLength(1);
    expect(app.profiles[0].customFoods[0].grams).toBe(250);
    expect(app.profiles[0].weightHistory).toEqual([{ date: '2026-05-09', weight: 62.5 }]);
    expect(app.profiles[0].workoutLog['2026-05-09'].done).toBe(true);
  });

  it('sanitizes multiple profiles, gives duplicate ids fresh ones, and repairs the active id', () => {
    const app = sanitizeAppState({
      activeProfileId: 'missing',
      profiles: [
        { id: 'same', profile: { name: 'Asha', age: 27, heightCm: 165, setupComplete: true } },
        { id: 'same', profile: { name: 'Kabir', age: 30, heightCm: 178, setupComplete: true } },
        { id: '', profile: { name: 'No id' } },
        'bad',
      ],
    });
    expect(app.profiles).toHaveLength(3);
    expect(app.profiles[0].id).toBe('same');
    expect(app.profiles[1].id).not.toBe('same');
    expect(app.profiles.every((p) => typeof p.id === 'string' && p.id.length > 0)).toBe(true);
    expect(app.activeProfileId).toBe('same');
    expect(app.profiles[1].profile.name).toBe('Kabir');
  });

  it('returns a default active profile for invalid or empty data', () => {
    const fallback = sanitizeAppState(null);
    expect(fallback.profiles).toHaveLength(1);
    expect(fallback.activeProfileId).toBe(fallback.profiles[0].id);
    expect(fallback.profiles[0].profile.setupComplete).toBe(false);

    const empty = sanitizeAppState({ profiles: [], activeProfileId: 'x' });
    expect(empty.profiles).toHaveLength(1);
    expect(empty.profiles[0].profile.setupComplete).toBe(false);

    expect(getDefaultAppState().profiles).toHaveLength(1);
    const fresh = createProfileState();
    expect(fresh.id).toMatch(/^profile-/);
    expect(fresh.profile.setupComplete).toBe(false);
    expect(fresh.logsByDate).toEqual({});
  });

  it('keeps the requested active profile when it exists', () => {
    const app = sanitizeAppState({
      activeProfileId: 'b',
      profiles: [
        { id: 'a', profile: { name: 'Asha', age: 27, heightCm: 165, setupComplete: true } },
        { id: 'b', profile: { name: 'Kabir', age: 30, heightCm: 178, setupComplete: true } },
      ],
    });
    expect(app.activeProfileId).toBe('b');
  });
});
