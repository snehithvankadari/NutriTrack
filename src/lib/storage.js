const STORAGE_KEY = "nutritrack_v1";

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateStr) {
  // dateStr is YYYY-MM-DD
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function shortDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

const DEFAULT_STATE = {
  profile: {
    name: "",
    age: 0,
    heightCm: 0,
    setupComplete: false,
  },
  goals: {
    calories: 2000,
    protein: 140,
    carbs: 220,
    fiber: 30,
    water: 8, // glasses
    targetWeight: 70,
    currentWeight: 75,
    weeklyWorkouts: 4,
  },
  // customFoods: [ { id, name, serving, calories, protein, carbs, fiber, category: "Custom", custom: true } ]
  customFoods: [],
  // logsByDate: { "YYYY-MM-DD": [ { id, foodId, name, serving, calories, protein, carbs, fiber, servings, time } ] }
  logsByDate: {},
  // weightHistory: [ { date: "YYYY-MM-DD", weight: number } ]
  weightHistory: [],
  // workoutLog: { "YYYY-MM-DD": { done: boolean, note: string } }
  workoutLog: {},
};

function isObject(v) {
  return v && typeof v === "object" && !Array.isArray(v);
}

function sanitizeNumber(value, fallback, min = 0, max = Infinity) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeState(raw) {
  if (!isObject(raw)) return structuredClone(DEFAULT_STATE);
  const base = structuredClone(DEFAULT_STATE);

  const p = isObject(raw.profile) ? raw.profile : {};
  const profileName = typeof p.name === "string" ? p.name.trim().slice(0, 50) : "";
  const profileAge = sanitizeNumber(p.age, 0, 0, 120);
  const profileHeight = sanitizeNumber(p.heightCm, 0, 0, 250);
  base.profile = {
    name: profileName,
    age: profileAge,
    heightCm: profileHeight,
    setupComplete:
      Boolean(p.setupComplete) && profileName !== "" && profileAge > 0 && profileHeight > 0,
  };

  const g = isObject(raw.goals) ? raw.goals : {};
  base.goals.calories = sanitizeNumber(g.calories, base.goals.calories, 0, 20000);
  base.goals.protein = sanitizeNumber(g.protein, base.goals.protein, 0, 1000);
  base.goals.carbs = sanitizeNumber(g.carbs, base.goals.carbs, 0, 2000);
  base.goals.fiber = sanitizeNumber(g.fiber, base.goals.fiber, 0, 300);
  base.goals.water = sanitizeNumber(g.water, base.goals.water, 0, 50);
  base.goals.targetWeight = sanitizeNumber(g.targetWeight, base.goals.targetWeight, 0, 500);
  base.goals.currentWeight = sanitizeNumber(g.currentWeight, base.goals.currentWeight, 0, 500);
  base.goals.weeklyWorkouts = sanitizeNumber(g.weeklyWorkouts, base.goals.weeklyWorkouts, 0, 14);

  if (Array.isArray(raw.customFoods)) {
    const seen = new Set();
    base.customFoods = raw.customFoods
      .filter((f) => isObject(f) && typeof f.name === "string" && f.name.trim() !== "")
      .slice(0, 500)
      .map((f) => {
        let id = typeof f.id === "string" && f.id.trim() !== "" ? f.id.trim() : `custom-${uid()}`;
        if (seen.has(id)) id = `custom-${uid()}`;
        seen.add(id);
        return {
          id,
          name: String(f.name).trim().slice(0, 80),
          serving: typeof f.serving === "string" && f.serving.trim() !== "" ? f.serving.trim().slice(0, 60) : "1 serving",
          calories: sanitizeNumber(f.calories, 0, 0, 10000),
          protein: sanitizeNumber(f.protein, 0, 0, 1000),
          carbs: sanitizeNumber(f.carbs, 0, 0, 2000),
          fiber: sanitizeNumber(f.fiber, 0, 0, 500),
          category: "Custom",
          custom: true,
        };
      });
  }

  if (isObject(raw.logsByDate)) {
    for (const [date, entries] of Object.entries(raw.logsByDate)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(entries)) continue;
      base.logsByDate[date] = entries
        .filter((e) => isObject(e) && typeof e.name === "string")
        .map((e) => ({
          id: typeof e.id === "string" ? e.id : uid(),
          foodId: typeof e.foodId === "string" ? e.foodId : null,
          name: String(e.name).slice(0, 120),
          serving: typeof e.serving === "string" ? e.serving.slice(0, 60) : "1 serving",
          calories: sanitizeNumber(e.calories, 0, 0, 10000),
          protein: sanitizeNumber(e.protein, 0, 0, 1000),
          carbs: sanitizeNumber(e.carbs, 0, 0, 2000),
          fiber: sanitizeNumber(e.fiber, 0, 0, 500),
          servings: sanitizeNumber(e.servings, 1, 0.1, 100),
          time: typeof e.time === "string" ? e.time : "",
        }));
    }
  }

  if (Array.isArray(raw.weightHistory)) {
    base.weightHistory = raw.weightHistory
      .filter((w) => isObject(w) && /^\d{4}-\d{2}-\d{2}$/.test(w.date))
      .map((w) => ({
        date: w.date,
        weight: sanitizeNumber(w.weight, 0, 0, 500),
      }))
      .filter((w) => w.weight > 0)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-365);
  }

  if (isObject(raw.workoutLog)) {
    for (const [date, v] of Object.entries(raw.workoutLog)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isObject(v)) continue;
      base.workoutLog[date] = {
        done: Boolean(v.done),
        note: typeof v.note === "string" ? v.note.slice(0, 200) : "",
      };
    }
  }

  return base;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    return sanitizeState(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Private mode / full storage should not crash the app.
    return false;
  }
}

export function getDefaultState() {
  return structuredClone(DEFAULT_STATE);
}
