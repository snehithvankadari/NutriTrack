import { describe, it, expect } from 'vitest';
import { calcTotals, percent, clampPct, formatNum, round1, weekDates, dayLabel } from './nutrition.js';

describe('calcTotals', () => {
  it('returns zeros for empty list', () => {
    expect(calcTotals([])).toEqual({ calories: 0, protein: 0, carbs: 0, fiber: 0 });
  });

  it('sums entries with serving multipliers', () => {
    const entries = [
      { calories: 100, protein: 10, carbs: 20, fiber: 5, servings: 1 },
      { calories: 50, protein: 5, carbs: 10, fiber: 2, servings: 2 },
    ];
    expect(calcTotals(entries)).toEqual({ calories: 200, protein: 20, carbs: 40, fiber: 9 });
  });

  it('handles missing/invalid numbers safely', () => {
    const entries = [{ calories: undefined, protein: 'x', carbs: null, fiber: 2, servings: 1 }];
    const t = calcTotals(entries);
    expect(t.calories).toBe(0);
    expect(t.protein).toBe(0);
    expect(t.carbs).toBe(0);
    expect(t.fiber).toBe(2);
  });
});

describe('percent', () => {
  it('calculates percentage', () => {
    expect(percent(50, 200)).toBe(25);
    expect(percent(200, 200)).toBe(100);
  });
  it('handles zero/invalid goal', () => {
    expect(percent(50, 0)).toBe(0);
    expect(percent(50, -10)).toBe(0);
  });
});

describe('clampPct', () => {
  it('clamps to 0-100', () => {
    expect(clampPct(-10)).toBe(0);
    expect(clampPct(50)).toBe(50);
    expect(clampPct(150)).toBe(100);
  });
});

describe('formatNum / round1', () => {
  it('formats integers without decimals', () => {
    expect(formatNum(10)).toBe('10');
    expect(formatNum(10.0)).toBe('10');
  });
  it('formats decimals with one place', () => {
    expect(formatNum(10.25)).toBe('10.3');
    expect(round1(10.25)).toBe(10.3);
  });
  it('handles non-finite', () => {
    expect(formatNum(NaN)).toBe('0');
    expect(formatNum(Infinity)).toBe('0');
  });
});

describe('weekDates / dayLabel', () => {
  it('returns 7 dates ending at anchor', () => {
    const days = weekDates('2026-05-10');
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2026-05-04');
    expect(days[6]).toBe('2026-05-10');
  });
  it('dayLabel returns a short weekday', () => {
    const label = dayLabel('2026-05-10'); // a Sunday
    expect(typeof label).toBe('string');
    expect(label.length).toBeGreaterThan(0);
  });
});
