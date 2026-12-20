import { describe, expect, it } from 'vitest';
import { FOOD_DB, CATEGORIES } from './foods.js';
import { EXTRA_FOODS } from './extraFoods.js';

describe('food database', () => {
  it('includes a large extended food list', () => {
    expect(EXTRA_FOODS.length).toBeGreaterThanOrEqual(350);
    expect(FOOD_DB.length).toBeGreaterThanOrEqual(420);
    expect(FOOD_DB.length).toBe(68 + EXTRA_FOODS.length);
  });

  it('keeps ids and names unique', () => {
    const ids = FOOD_DB.map((f) => f.id);
    const names = FOOD_DB.map((f) => f.name.toLowerCase());
    expect(new Set(ids).size).toBe(FOOD_DB.length);
    expect(new Set(names).size).toBe(FOOD_DB.length);
  });

  it('has valid nutrition values and serving weights for every food', () => {
    for (const food of FOOD_DB) {
      expect(food.id).toBeTruthy();
      expect(food.name).toBeTruthy();
      expect(food.category).toBeTruthy();
      expect(food.serving).toBeTruthy();
      expect(food.grams).toBeGreaterThan(0);
      expect(food.calories).toBeGreaterThanOrEqual(0);
      expect(food.protein).toBeGreaterThanOrEqual(0);
      expect(food.carbs).toBeGreaterThanOrEqual(0);
      expect(food.fiber).toBeGreaterThanOrEqual(0);
      expect(food.fiber).toBeLessThanOrEqual(30);
      expect(Number.isFinite(food.calories + food.protein + food.carbs + food.fiber)).toBe(true);
    }
  });

  it('covers the expected categories and common staples', () => {
    for (const category of ['Protein', 'Grains', 'Fruit', 'Vegetable', 'Dairy', 'Fats', 'Legumes', 'Snacks', 'Beverages', 'Meals']) {
      expect(CATEGORIES).toContain(category);
      expect(FOOD_DB.some((f) => f.category === category)).toBe(true);
    }
    const names = FOOD_DB.map((f) => f.name);
    expect(names).toEqual(expect.arrayContaining([
      'Banana',
      'Chicken Breast (cooked)',
      'Masala Dosa',
      'Butter Chicken',
      'Paneer Butter Masala',
      'Masala Chai',
      'Rajma Chawal',
      'Dark Chocolate (70%)',
    ]));
  });

  it('gives extended foods search keywords as arrays', () => {
    for (const food of EXTRA_FOODS) {
      expect(Array.isArray(food.keywords)).toBe(true);
      expect(food.keywords.every((k) => typeof k === 'string' && k.length > 0)).toBe(true);
    }
  });
});
