export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function calcTotals(entries) {
  return entries.reduce(
    (acc, e) => {
      const s = Number(e.servings) || 0;
      acc.calories += (Number(e.calories) || 0) * s;
      acc.protein += (Number(e.protein) || 0) * s;
      acc.carbs += (Number(e.carbs) || 0) * s;
      acc.fiber += (Number(e.fiber) || 0) * s;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fiber: 0 }
  );
}

export function percent(value, goal) {
  if (!goal || goal <= 0) return 0;
  return Math.round((value / goal) * 100);
}

export function clampPct(p) {
  if (!Number.isFinite(p)) return 0;
  return Math.max(0, Math.min(100, p));
}

export function macroCalories(protein, carbs, fiber) {
  // Approximate: protein 4 kcal/g, carbs 4 kcal/g, fiber counted as 2 kcal/g (net-ish display helper)
  return protein * 4 + carbs * 4 + fiber * 2;
}

export function formatNum(n) {
  if (!Number.isFinite(n)) return "0";
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function calcBmi(weightKg, heightCm) {
  const weight = Number(weightKg);
  const height = Number(heightCm);
  if (!Number.isFinite(weight) || !Number.isFinite(height) || weight <= 0 || height <= 0) {
    return null;
  }
  const metres = height / 100;
  return Math.round((weight / (metres * metres)) * 10) / 10;
}

export function bmiCategory(bmi) {
  if (!Number.isFinite(bmi) || bmi <= 0) return { label: "—", key: "unknown" };
  if (bmi < 18.5) return { label: "Underweight", key: "under" };
  if (bmi < 25) return { label: "Healthy", key: "healthy" };
  if (bmi < 30) return { label: "Overweight", key: "over" };
  return { label: "Obesity", key: "obese" };
}

export function healthyWeightRange(heightCm) {
  const height = Number(heightCm);
  if (!Number.isFinite(height) || height <= 0) return null;
  const metres = height / 100;
  return {
    min: round1(18.5 * metres * metres),
    max: round1(24.9 * metres * metres),
  };
}

export function suggestedTargetWeight(weightKg, heightCm) {
  const weight = Number(weightKg);
  const range = healthyWeightRange(heightCm);
  if (!Number.isFinite(weight) || weight <= 0 || !range) return 0;
  if (weight < range.min) return range.min;
  if (weight > range.max) return range.max;
  return round1(weight);
}

export function weekDates(anchorDateStr) {
  // Returns 7 dates ending with anchorDateStr (oldest -> newest)
  const [y, m, d] = anchorDateStr.split("-").map(Number);
  const anchor = new Date(y, m - 1, d);
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(anchor);
    dt.setDate(anchor.getDate() - i);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    out.push(`${yy}-${mm}-${dd}`);
  }
  return out;
}

export function dayLabel(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);
}
