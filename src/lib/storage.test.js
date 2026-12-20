import { describe, it, expect } from 'vitest';
import { sanitizeState, todayKey, formatDisplayDate } from './storage.js';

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
});
