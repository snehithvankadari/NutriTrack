import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { FOOD_DB } from "./data/foods.js";
import {
  loadState,
  saveState,
  todayKey,
  formatDisplayDate,
  shortDate,
  uid,
  createProfileState,
} from "./lib/storage.js";
import {
  calcTotals,
  percent,
  clampPct,
  formatNum,
  round1,
  weekDates,
  dayLabel,
  calcBmi,
  bmiCategory,
  healthyWeightRange,
  suggestedTargetWeight,
} from "./lib/nutrition.js";

function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function formatWeightInput(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? String(round1(n)) : "";
}

function validateProfileBasics({ name, age, heightCm }) {
  const trimmedName = String(name ?? "").trim();
  const ageNum = Number(age);
  const heightNum = Number(heightCm);

  if (!trimmedName) return { error: "Enter your name." };
  if (!Number.isFinite(ageNum) || ageNum < 2 || ageNum > 120) {
    return { error: "Enter an age between 2 and 120 years." };
  }
  if (!Number.isFinite(heightNum) || heightNum < 50 || heightNum > 250) {
    return { error: "Enter a height between 50 and 250 cm." };
  }

  return {
    data: {
      name: trimmedName.slice(0, 50),
      age: round1(ageNum),
      heightCm: round1(heightNum),
    },
  };
}

function ProfileFields({ values, onChange, idPrefix, autoFocusName = false }) {
  const update = (key) => (e) => onChange({ ...values, [key]: e.target.value });

  return (
    <div className="profile-fields">
      <label className="field" htmlFor={`${idPrefix}-name`}>
        <span className="field-label">Your name</span>
        <input
          id={`${idPrefix}-name`}
          className="input"
          type="text"
          value={values.name}
          onChange={update("name")}
          placeholder="e.g. Asha"
          autoComplete="name"
          maxLength={50}
          autoFocus={autoFocusName}
        />
      </label>
      <div className="profile-fields-row">
        <label className="field" htmlFor={`${idPrefix}-age`}>
          <span className="field-label">Age (years)</span>
          <input
            id={`${idPrefix}-age`}
            className="input"
            type="number"
            inputMode="numeric"
            min="2"
            max="120"
            step="1"
            value={values.age}
            onChange={update("age")}
            placeholder="e.g. 27"
          />
        </label>
        <label className="field" htmlFor={`${idPrefix}-height`}>
          <span className="field-label">Height (cm)</span>
          <input
            id={`${idPrefix}-height`}
            className="input"
            type="number"
            inputMode="decimal"
            min="50"
            max="250"
            step="0.1"
            value={values.heightCm}
            onChange={update("heightCm")}
            placeholder="e.g. 170"
          />
        </label>
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange, ...inputProps }) {
  // Allow an empty value while editing; normalize to 0 on blur.
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <input
        {...inputProps}
        className="input"
        type="number"
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === "" ? "" : Number(raw));
        }}
        onBlur={(e) => {
          const raw = e.target.value;
          if (raw === "") {
            onChange(0);
            return;
          }
          const parsed = Number(raw);
          if (!Number.isFinite(parsed)) {
            onChange(0);
            return;
          }
          let next = parsed;
          if (inputProps.min !== undefined) {
            const min = Number(inputProps.min);
            if (Number.isFinite(min) && next < min) next = min;
          }
          if (inputProps.max !== undefined) {
            const max = Number(inputProps.max);
            if (Number.isFinite(max) && next > max) next = max;
          }
          if (next !== parsed) onChange(next);
        }}
      />
    </label>
  );
}

function ProgressBar({ value, goal, colorClass, label }) {
  const pct = percent(value, goal);
  const width = clampPct(pct);
  return (
    <div className="progress-block">
      <div className="progress-head">
        <span className="progress-label">{label}</span>
        <span className="progress-pct" style={{ color: pct >= 100 ? "var(--accent)" : "var(--text-muted)" }}>
          {pct}%
        </span>
      </div>
      <div className={`progress-track ${colorClass || ""}`} aria-hidden="true">
        <div className="progress-fill" style={{ width: `${width}%` }} />
      </div>
      <div className="progress-meta">
        <span className="progress-value">
          {formatNum(value)} <span className="progress-unit">/ {formatNum(goal)}</span>
        </span>
      </div>
    </div>
  );
}

function StatCard({ title, value, goal, unit, colorClass, icon }) {
  const pct = percent(value, goal);
  const safePct = clampPct(pct);
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (safePct / 100) * circ;
  return (
    <div className={`stat-card ${colorClass}`}>
      <div className="stat-card-top">
        <div className="stat-icon" aria-hidden="true">{icon}</div>
        <span className="stat-badge">{pct}%</span>
      </div>
      <div className="stat-card-body">
        <div className="stat-ring" aria-hidden="true">
          <svg viewBox="0 0 72 72" width="72" height="72">
            <circle className="ring-bg" cx="36" cy="36" r={radius} />
            <circle
              className="ring-fg"
              cx="36"
              cy="36"
              r={radius}
              strokeDasharray={circ}
              strokeDashoffset={offset}
              transform="rotate(-90 36 36)"
            />
          </svg>
          <div className="ring-center">
            <span className="ring-value">{formatNum(value)}</span>
          </div>
        </div>
        <div className="stat-info">
          <p className="stat-title">{title}</p>
          <p className="stat-sub">
            of {formatNum(goal)} {unit}
          </p>
        </div>
      </div>
    </div>
  );
}

function MealRow({ entry, onDelete }) {
  return (
    <li className="meal-row">
      <div className="meal-main">
        <div className="meal-name-line">
          <span className="meal-name">{entry.name}</span>
          {entry.grams > 0 ? (
            <span className="meal-servings">{formatNum(entry.grams)} g</span>
          ) : entry.servings !== 1 ? (
            <span className="meal-servings">× {formatNum(entry.servings)}</span>
          ) : null}
        </div>
        <p className="meal-meta">
          {entry.serving}
          {entry.time ? <span className="meal-time"> · {entry.time}</span> : null}
        </p>
      </div>
      <div className="meal-macros">
        <span className="macro-pill cal">{formatNum(entry.calories * entry.servings)} kcal</span>
        <span className="macro-pill protein">P {formatNum(entry.protein * entry.servings)}g</span>
        <span className="macro-pill carbs">C {formatNum(entry.carbs * entry.servings)}g</span>
        <span className="macro-pill fiber">F {formatNum(entry.fiber * entry.servings)}g</span>
      </div>
      <button
        type="button"
        className="icon-btn danger"
        aria-label={`Remove ${entry.name}`}
        onClick={() => onDelete(entry.id)}
        title="Remove"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
        </svg>
      </button>
    </li>
  );
}

const BrandMark = () => (
  <div className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M12 3c-4.5 0-8 3.2-8 7.5 0 2.7 1.4 4.8 3.5 6.1V20c0 .6.4 1 1 1h7c.6 0 1-.4 1-1v-3.4c2.1-1.3 3.5-3.4 3.5-6.1C20 6.2 16.5 3 12 3Z" fill="currentColor" fillOpacity=".18" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M9 10.5c.8-1.2 1.8-1.8 3-1.8s2.2.6 3 1.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
      <path d="M9 20v-2h6v2" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  </div>
);

function OnboardingScreen({ onComplete, onCancel, cancelName }) {
  const [fields, setFields] = useState({ name: "", age: "", heightCm: "" });
  const [weight, setWeight] = useState("");
  const [error, setError] = useState("");

  const ageNum = Number(fields.age);
  const heightNum = Number(fields.heightCm);
  const weightNum = Number(weight);
  const validHeight = Number.isFinite(heightNum) && heightNum >= 50 && heightNum <= 250;
  const validWeight = Number.isFinite(weightNum) && weightNum > 0 && weightNum <= 500;
  const bmi = validHeight && validWeight ? calcBmi(weightNum, heightNum) : null;
  const category = bmiCategory(bmi);
  const range = validHeight ? healthyWeightRange(heightNum) : null;
  const hasPreview = bmi !== null && range !== null;
  const isMinor = Number.isFinite(ageNum) && ageNum >= 2 && ageNum < 18;

  function handleFieldsChange(next) {
    setFields(next);
    if (error) setError("");
  }

  function handleWeightChange(e) {
    setWeight(e.target.value);
    if (error) setError("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    const basics = validateProfileBasics(fields);
    if (basics.error) {
      setError(basics.error);
      return;
    }
    const weightNum = Number(weight);
    if (!Number.isFinite(weightNum) || weightNum <= 0 || weightNum > 500) {
      setError("Enter your weight in kg (more than 0 and up to 500).");
      return;
    }
    onComplete({ ...basics.data, weight: round1(weightNum) });
  }

  return (
    <div className="app onboarding">
      <header className="onboarding-top">
        <div className="brand">
          <BrandMark />
          <div className="brand-name-wrap">
            <span className="brand-name">NutriTrack</span>
            <span className="brand-tag">daily nutrition</span>
          </div>
        </div>
        <span className="onboarding-step">{onCancel ? "New profile" : "First-time setup"}</span>
      </header>

      <main className="onboarding-main">
        <section className="onboarding-copy">
          <span className="onboarding-eyebrow">Welcome to NutriTrack</span>
          <h1 className="onboarding-title">A healthier day starts with knowing your numbers.</h1>
          <p className="onboarding-sub">
            Set up your profile once. NutriTrack uses your age, height, and weight to show your BMI,
            healthy weight range, and progress as you log food and workouts.
          </p>
          <ul className="onboarding-feature-list">
            <li>
              <span className="onboarding-feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M4 13h4l2-6 4 11 2-5h4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <strong>Your health snapshot</strong>
                <span>See BMI, category, and the healthy weight range for your height.</span>
              </div>
            </li>
            <li>
              <span className="onboarding-feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M7 4v7a5 5 0 0 0 10 0V4M12 16v4M8 20h8" strokeLinecap="round" />
                </svg>
              </span>
              <div>
                <strong>Food &amp; macro tracking</strong>
                <span>Log meals, protein, carbs, fiber, and calories against daily goals.</span>
              </div>
            </li>
            <li>
              <span className="onboarding-feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M5 20V10m7 10V4m7 16v-7" strokeLinecap="round" />
                </svg>
              </span>
              <div>
                <strong>Weight &amp; workout progress</strong>
                <span>Save daily weights and keep your gym sessions on track.</span>
              </div>
            </li>
          </ul>
        </section>

        <form className="onboarding-card" onSubmit={handleSubmit} noValidate aria-label="Set up your profile">
          <div className="onboarding-card-head">
            <p className="panel-kicker">Your profile</p>
            <h2 className="onboarding-card-title">Tell us about you</h2>
            <p className="onboarding-card-sub">Takes about 20 seconds. You can edit it later from your dashboard.</p>
          </div>

          <ProfileFields values={fields} onChange={handleFieldsChange} idPrefix="onboarding" autoFocusName />

          <label className="field" htmlFor="onboarding-weight">
            <span className="field-label">Current weight (kg)</span>
            <div className="weight-input-shell onboarding-weight-input">
              <input
                id="onboarding-weight"
                className="input"
                type="number"
                inputMode="decimal"
                min="0"
                max="500"
                step="0.1"
                value={weight}
                onChange={handleWeightChange}
                placeholder="e.g. 72.5"
              />
              <span className="weight-unit" aria-hidden="true">kg</span>
            </div>
          </label>

          <div className={`onboarding-preview ${hasPreview ? "" : "empty"}`} aria-live="polite">
            {hasPreview ? (
              <>
                <div className="onboarding-preview-item">
                  <span>Your BMI</span>
                  <strong>{bmi.toFixed(1)}</strong>
                </div>
                <div className="onboarding-preview-item">
                  <span>Category</span>
                  <strong className={`bmi-text ${category.key}`}>{category.label}</strong>
                </div>
                <div className="onboarding-preview-item">
                  <span>Healthy weight</span>
                  <strong>{formatNum(range.min)}–{formatNum(range.max)} kg</strong>
                </div>
              </>
            ) : (
              <p>Enter your height and weight to preview your BMI and healthy weight range.</p>
            )}
          </div>
          {isMinor && hasPreview && (
            <p className="onboarding-note">BMI categories here use adult guidelines.</p>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn-primary onboarding-submit">
            Start tracking
          </button>
          {onCancel && (
            <button type="button" className="btn-secondary onboarding-cancel" onClick={onCancel}>
              Back to {cancelName}
            </button>
          )}
          <p className="onboarding-privacy">
            Your profile and logs are saved automatically in this browser on this device.
          </p>
        </form>
      </main>
    </div>
  );
}

function HealthSnapshot({ profile, goals, onSaveProfile }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    name: profile.name,
    age: String(profile.age),
    heightCm: String(profile.heightCm),
  });
  const [error, setError] = useState("");

  const bmi = calcBmi(goals.currentWeight, profile.heightCm);
  const category = bmiCategory(bmi);
  const range = healthyWeightRange(profile.heightCm);
  const markerPct = bmi === null ? 0 : clampPct(((bmi - 15) / 20) * 100);

  function startEditing() {
    setDraft({
      name: profile.name,
      age: String(profile.age),
      heightCm: String(profile.heightCm),
    });
    setError("");
    setEditing(true);
  }

  function handleDraftChange(next) {
    setDraft(next);
    if (error) setError("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    const parsed = validateProfileBasics(draft);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    onSaveProfile(parsed.data);
    setEditing(false);
  }

  return (
    <div className="panel health-panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Health snapshot</p>
          <h2 className="panel-title">Hi, {profile.name}</h2>
        </div>
        {!editing && (
          <button type="button" className="btn-ghost" onClick={startEditing}>
            Edit profile
          </button>
        )}
      </div>

      {editing ? (
        <form className="profile-edit-form" onSubmit={handleSubmit} noValidate aria-label="Edit profile">
          <ProfileFields values={draft} onChange={handleDraftChange} idPrefix="edit-profile" autoFocusName />
          <p className="profile-edit-note">
            To change your current weight, save a new entry in Weight progress.
          </p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="profile-edit-actions">
            <button type="submit" className="btn-primary">Save profile</button>
            <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : bmi !== null && range ? (
        <>
          <div className="health-grid">
            <div className="health-stat">
              <span className="health-stat-label">BMI</span>
              <div className="health-bmi-row">
                <strong className="health-bmi-value">{bmi.toFixed(1)}</strong>
                <span className={`bmi-badge ${category.key}`}>{category.label}</span>
              </div>
              <span className="health-stat-note">Body mass index</span>
            </div>
            <div className="health-stat">
              <span className="health-stat-label">Healthy weight</span>
              <strong className="health-range-value">
                {formatNum(range.min)}–{formatNum(range.max)} kg
              </strong>
              <span className="health-stat-note">For your height</span>
            </div>
          </div>

          <div className="bmi-scale" role="img" aria-label={`BMI ${bmi.toFixed(1)}, ${category.label}`}>
            <div className="bmi-scale-zones" aria-hidden="true">
              <span className="zone under"></span>
              <span className="zone healthy"></span>
              <span className="zone over"></span>
              <span className="zone obese"></span>
            </div>
            <span className="bmi-marker" style={{ left: `${markerPct}%` }} aria-hidden="true"></span>
          </div>

          <div className="health-meta">
            <span className="health-meta-item">Age <strong>{formatNum(profile.age)}</strong></span>
            <span className="health-meta-item">Height <strong>{formatNum(profile.heightCm)} cm</strong></span>
            <span className="health-meta-item">Current <strong>{formatNum(goals.currentWeight)} kg</strong></span>
          </div>

          {profile.age < 18 && (
            <p className="health-note">
              BMI categories use adult guidelines. For under-18 health tracking, check with a clinician.
            </p>
          )}
        </>
      ) : (
        <p className="empty-inline">Add your height to see your BMI and healthy weight range.</p>
      )}
    </div>
  );
}

function CustomFoodForm({ onSave, onCancel }) {
  const [name, setName] = useState("");
  const [serving, setServing] = useState("1 serving");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fiber, setFiber] = useState("");
  const [servingGrams, setServingGrams] = useState("");
  const [error, setError] = useState("");

  function clearError() {
    if (error) setError("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give your food a name.");
      return;
    }
    const nums = {
      calories: calories === "" ? 0 : Number(calories),
      protein: protein === "" ? 0 : Number(protein),
      carbs: carbs === "" ? 0 : Number(carbs),
      fiber: fiber === "" ? 0 : Number(fiber),
    };
    if (Object.values(nums).some((n) => !Number.isFinite(n) || n < 0)) {
      setError("Calories and macros must be 0 or more.");
      return;
    }
    if (nums.calories === 0 && nums.protein === 0 && nums.carbs === 0 && nums.fiber === 0) {
      setError("Enter at least one calorie or macro value.");
      return;
    }
    let grams = 0;
    if (servingGrams.trim() !== "") {
      const g = Number(servingGrams);
      if (!Number.isFinite(g) || g < 0.1 || g > 5000) {
        setError("Enter a serving weight between 0.1 and 5000 g, or leave it blank.");
        return;
      }
      grams = round1(g);
    }
    onSave({
      name: trimmed.slice(0, 80),
      serving: serving.trim().slice(0, 60) || "1 serving",
      grams,
      ...nums,
    });
  }

  return (
    <form className="custom-food-form" onSubmit={handleSubmit} noValidate aria-label="Create custom food">
      <div className="custom-food-head">
        <p className="panel-kicker">Your own food</p>
        <h3 className="custom-food-title">Create a custom food</h3>
        <p className="custom-food-sub">Values are per serving. It will be saved to your food list for next time.</p>
      </div>

      <label className="field">
        <span className="field-label">Food name</span>
        <input
          type="text"
          className="input"
          placeholder="e.g. Mom's veg curry"
          value={name}
          maxLength={80}
          onChange={(e) => { setName(e.target.value); clearError(); }}
          autoComplete="off"
          autoFocus
        />
      </label>

      <label className="field">
        <span className="field-label">Serving <span className="field-hint">(optional)</span></span>
        <input
          type="text"
          className="input"
          placeholder="e.g. 1 bowl (200 g)"
          value={serving}
          maxLength={60}
          onChange={(e) => setServing(e.target.value)}
          autoComplete="off"
        />
      </label>

      <label className="field">
        <span className="field-label">
          Serving weight (g) <span className="field-hint">(optional — lets you log it by grams)</span>
        </span>
        <input
          type="number"
          className="input"
          min="0.1"
          max="5000"
          step="1"
          inputMode="decimal"
          placeholder="e.g. 100"
          value={servingGrams}
          onChange={(e) => { setServingGrams(e.target.value); clearError(); }}
          autoComplete="off"
        />
      </label>

      <div className="custom-macros-grid">
        <label className="field">
          <span className="field-label">Calories (kcal)</span>
          <input
            type="number"
            className="input"
            min="0"
            step="1"
            inputMode="decimal"
            placeholder="0"
            value={calories}
            onChange={(e) => { setCalories(e.target.value); clearError(); }}
          />
        </label>
        <label className="field">
          <span className="field-label">Protein (g)</span>
          <input
            type="number"
            className="input"
            min="0"
            step="0.1"
            inputMode="decimal"
            placeholder="0"
            value={protein}
            onChange={(e) => { setProtein(e.target.value); clearError(); }}
          />
        </label>
        <label className="field">
          <span className="field-label">Carbs (g)</span>
          <input
            type="number"
            className="input"
            min="0"
            step="0.1"
            inputMode="decimal"
            placeholder="0"
            value={carbs}
            onChange={(e) => { setCarbs(e.target.value); clearError(); }}
          />
        </label>
        <label className="field">
          <span className="field-label">Fiber (g)</span>
          <input
            type="number"
            className="input"
            min="0"
            step="0.1"
            inputMode="decimal"
            placeholder="0"
            value={fiber}
            onChange={(e) => { setFiber(e.target.value); clearError(); }}
          />
        </label>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="custom-form-actions">
        <button type="submit" className="btn-primary">Save food</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// Token-based food search with ranking so the closest match is selected first.
// Matches the food name, category, and optional keywords/aliases (e.g. "dahi" for curd).
function foodSearchScore(food, tokens) {
  const name = food.name.toLowerCase();
  const category = food.category.toLowerCase();
  const keywords = Array.isArray(food.keywords) ? food.keywords : [];
  let score = 0;
  for (const token of tokens) {
    if (name === token) score += 100;
    else if (name.startsWith(token)) score += 60;
    else if (name.includes(` ${token}`) || name.includes(`(${token}`)) score += 45;
    else if (name.includes(token)) score += 30;
    else if (keywords.some((k) => k === token)) score += 24;
    else if (keywords.some((k) => k.startsWith(token))) score += 20;
    else if (keywords.some((k) => k.includes(token))) score += 12;
    else if (category.includes(token)) score += 6;
    else return -1;
  }
  if (food.custom) score += 4;
  return score;
}

function FoodPicker({ onAdd, customFoods, onCreateCustomFood, onDeleteCustomFood }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedId, setSelectedId] = useState(FOOD_DB[0].id);
  const [logMode, setLogMode] = useState("servings");
  const [servings, setServings] = useState("1");
  const [grams, setGrams] = useState("");
  const [gramsTouched, setGramsTouched] = useState(false);
  const [quantityError, setQuantityError] = useState("");
  const [showCustomForm, setShowCustomForm] = useState(false);

  const allFoods = useMemo(() => [...customFoods, ...FOOD_DB], [customFoods]);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(allFoods.map((f) => f.category)))],
    [allFoods]
  );

  const filtered = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const inCategory = allFoods.filter((f) => category === "All" || f.category === category);
    if (tokens.length === 0) return inCategory;
    return inCategory
      .map((food, index) => ({ food, index, score: foodSearchScore(food, tokens) }))
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map((item) => item.food);
  }, [allFoods, query, category]);

  const effectiveSelectedId = useMemo(() => {
    if (filtered.length === 0) return "";
    if (filtered.some((f) => f.id === selectedId)) return selectedId;
    return filtered[0].id;
  }, [filtered, selectedId]);

  const selectedFood = allFoods.find((f) => f.id === effectiveSelectedId) || null;
  const servingGrams = selectedFood && Number(selectedFood.grams) > 0 ? Number(selectedFood.grams) : 0;
  const canUseGrams = servingGrams > 0;
  const isGrams = logMode === "grams" && canUseGrams;
  const gramsValue = gramsTouched ? grams : canUseGrams ? formatNum(servingGrams) : "";

  const rawServings = Number(servings);
  const servingsNum =
    String(servings).trim() === "" || !Number.isFinite(rawServings)
      ? 1
      : Math.min(100, Math.max(0.1, rawServings));
  const rawGrams = Number(gramsValue);
  const gramsNum =
    isGrams && Number.isFinite(rawGrams) && rawGrams > 0 && rawGrams <= 5000
      ? rawGrams
      : 0;
  const previewMultiplier = isGrams
    ? servingGrams > 0 && gramsNum > 0
      ? gramsNum / servingGrams
      : 0
    : servingsNum;
  const previewAmountText = isGrams
    ? gramsNum > 0
      ? `for ${formatNum(gramsNum)} g`
      : "enter grams"
    : `for ${formatNum(servingsNum)} serving${servingsNum === 1 ? "" : "s"}`;

  function clearQuantityError() {
    if (quantityError) setQuantityError("");
  }

  function handleServingsBlur() {
    const raw = String(servings).trim();
    const n = Number(raw);
    const safe = raw === "" || !Number.isFinite(n) ? 1 : Math.min(100, Math.max(0.1, n));
    setServings(String(round1(safe)));
  }

  function handleGramsBlur() {
    const raw = String(gramsValue).trim();
    if (raw === "") return;
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      setGrams("");
      setGramsTouched(true);
      return;
    }
    const safe = Math.max(0.1, round1(n));
    setGrams(String(safe));
    setGramsTouched(true);
  }

  function handleModeChange(e) {
    const next = e.target.value === "grams" && canUseGrams ? "grams" : "servings";
    setLogMode(next);
    setGramsTouched(false);
    clearQuantityError();
  }

  function handleAdd(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if (!selectedFood) return;
    if (isGrams) {
      const raw = String(gramsValue).trim();
      const g = Number(raw);
      if (raw === "" || !Number.isFinite(g) || g <= 0) {
        setQuantityError("Enter grams first.");
        return;
      }
      if (g > 5000) {
        setQuantityError("Enter 5000 g or less.");
        return;
      }
      const loggedGrams = round1(g);
      const multiplier = Math.round((loggedGrams / servingGrams) * 10000) / 10000;
      onAdd(selectedFood, multiplier, loggedGrams);
      setGramsTouched(false);
      setQuantityError("");
      return;
    }
    onAdd(selectedFood, servingsNum);
    setServings("1");
    clearQuantityError();
    // Keep the search/category/food selection so repeated logging is quick.
  }

  function handleSaveCustomFood(draft) {
    const food = {
      id: `custom-${uid()}`,
      ...draft,
      category: "Custom",
      custom: true,
    };
    onCreateCustomFood(food);
    setQuery("");
    setCategory("All");
    setSelectedId(food.id);
    setLogMode("servings");
    setGramsTouched(false);
    setQuantityError("");
    setShowCustomForm(false);
  }

  function handleDeleteCustomFood() {
    if (!selectedFood || !selectedFood.custom) return;
    if (category === "Custom" && customFoods.filter((f) => f.id !== selectedFood.id).length === 0) {
      setCategory("All");
    }
    setLogMode("servings");
    setGramsTouched(false);
    setQuantityError("");
    onDeleteCustomFood(selectedFood.id);
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Food log</p>
          <h2 className="panel-title">Add food</h2>
        </div>
        <button
          type="button"
          className="btn-ghost custom-toggle"
          aria-expanded={showCustomForm}
          onClick={() => setShowCustomForm((v) => !v)}
        >
          {showCustomForm ? "Close" : "+ Create custom food"}
        </button>
      </div>

      {showCustomForm && (
        <CustomFoodForm
          onSave={handleSaveCustomFood}
          onCancel={() => setShowCustomForm(false)}
        />
      )}

      <form className="add-form" onSubmit={handleAdd}>
        <label className="field">
          <span className="field-label">Search foods</span>
          <input
            type="text"
            className="input"
            placeholder="Search e.g. chicken, oats, dal, dahi, kela, paneer..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLogMode("servings"); setGramsTouched(false); clearQuantityError(); }}
            autoComplete="off"
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">Category</span>
            <div className="select-wrap">
              <select
                className="input select"
                value={category}
                onChange={(e) => { setCategory(e.target.value); setLogMode("servings"); setGramsTouched(false); clearQuantityError(); }}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </label>
          <div className="field field-small quantity-field">
            <label className="field-label" htmlFor="food-quantity">Quantity</label>
            <div className="quantity-row">
              {isGrams ? (
                <input
                  id="food-quantity"
                  className="input"
                  type="number"
                  min="0.1"
                  max="5000"
                  step="1"
                  inputMode="decimal"
                  aria-label="Grams (g)"
                  placeholder="e.g. 150"
                  value={gramsValue}
                  onChange={(e) => { setGrams(e.target.value); setGramsTouched(true); clearQuantityError(); }}
                  onBlur={handleGramsBlur}
                />
              ) : (
                <input
                  id="food-quantity"
                  className="input"
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.5"
                  inputMode="decimal"
                  aria-label="Servings"
                  value={servings}
                  onChange={(e) => { setServings(e.target.value); clearQuantityError(); }}
                  onBlur={handleServingsBlur}
                />
              )}
              <div className="select-wrap unit-wrap">
                <select
                  className="input select unit-select"
                  aria-label="Amount unit"
                  value={isGrams ? "grams" : "servings"}
                  onChange={handleModeChange}
                >
                  <option value="servings">servings</option>
                  <option value="grams" disabled={!canUseGrams}>grams</option>
                </select>
              </div>
            </div>
            {canUseGrams && (
              <span className="quantity-hint">1 serving = {formatNum(servingGrams)} g</span>
            )}
          </div>
        </div>

        <label className="field">
          <span className="field-label">
            Food <span className="field-hint">({filtered.length} matches)</span>
          </span>
          <div className="select-wrap">
            <select
              className="input select"
              value={effectiveSelectedId}
              onChange={(e) => {
                const nextId = e.target.value;
                const nextFood = allFoods.find((f) => f.id === nextId);
                setSelectedId(nextId);
                if (!(Number(nextFood?.grams) > 0)) setLogMode("servings");
                setGramsTouched(false);
                clearQuantityError();
              }}
              disabled={filtered.length === 0}
            >
              {filtered.length === 0 ? (
                <option value="">No foods match your search</option>
              ) : (
                filtered.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.serving}){f.custom ? " · Custom" : ""}
                  </option>
                ))
              )}
            </select>
          </div>
        </label>

        {selectedFood && (
          <div className="food-preview" aria-live="polite">
            <div className="food-preview-top">
              <span className="food-preview-name">
                {selectedFood.name}
                {selectedFood.custom && <span className="custom-badge">Custom</span>}
              </span>
              <span className="food-preview-serving">
                per {selectedFood.serving}
                {selectedFood.custom && servingGrams > 0 ? ` (${formatNum(servingGrams)} g)` : ""} · {previewAmountText}
              </span>
            </div>
            <div className="food-preview-macros">
              <span className="preview-macro cal"><strong>{formatNum(selectedFood.calories * previewMultiplier)}</strong> kcal</span>
              <span className="preview-macro protein"><strong>{formatNum(selectedFood.protein * previewMultiplier)}</strong> g protein</span>
              <span className="preview-macro carbs"><strong>{formatNum(selectedFood.carbs * previewMultiplier)}</strong> g carbs</span>
              <span className="preview-macro fiber"><strong>{formatNum(selectedFood.fiber * previewMultiplier)}</strong> g fiber</span>
            </div>
            {selectedFood.custom && (
              <div className="food-preview-actions">
                <button type="button" className="btn-ghost danger-link" onClick={handleDeleteCustomFood}>
                  Delete custom food
                </button>
              </div>
            )}
          </div>
        )}

        {quantityError && <p className="form-error" role="alert">{quantityError}</p>}

        <button type="button" className="btn-primary" disabled={!selectedFood} onClick={handleAdd}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          Add to day
        </button>
      </form>
    </div>
  );
}

function GoalsPanel({ goals, onChange, workoutDone, onToggleWorkout, workoutNote, onNoteChange }) {
  function handleGoal(key, value) {
    onChange({ ...goals, [key]: value });
  }

  const weightHint =
    goals.currentWeight > 0 && goals.targetWeight > 0
      ? goals.currentWeight === goals.targetWeight
        ? "You're at your target weight."
        : `${formatNum(Math.abs(goals.currentWeight - goals.targetWeight))} kg ${goals.currentWeight > goals.targetWeight ? "to lose" : "to gain"} to your target.`
      : "Set a target weight to track progress.";

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Daily targets &amp; activity</p>
          <h2 className="panel-title">Edit goals</h2>
        </div>
      </div>

      <p className="goals-section-label">Daily nutrition targets</p>
      <div className="goals-grid">
        <NumberField label="Calories (kcal)" value={goals.calories} min="0" max="20000" onChange={(v) => handleGoal("calories", v)} />
        <NumberField label="Protein (g)" value={goals.protein} min="0" max="1000" onChange={(v) => handleGoal("protein", v)} />
        <NumberField label="Carbs (g)" value={goals.carbs} min="0" max="2000" onChange={(v) => handleGoal("carbs", v)} />
        <NumberField label="Fiber (g)" value={goals.fiber} min="0" max="300" onChange={(v) => handleGoal("fiber", v)} />
      </div>

      <div className="divider"></div>

      <p className="goals-section-label">Weight goal</p>
      <div className="goals-grid">
        <div className="field">
          <span className="field-label">Current weight</span>
          <div className="goal-readout">
            {goals.currentWeight > 0 ? `${formatNum(goals.currentWeight)} kg` : "Not logged"}
          </div>
        </div>
        <NumberField label="Target weight (kg)" value={goals.targetWeight} min="0" max="500" step="0.1" onChange={(v) => handleGoal("targetWeight", v)} />
      </div>
      <div className="goal-actions">
        <span className="goal-hint">
          {weightHint} Save a new weight in the <strong>Weight progress</strong> panel.
        </span>
      </div>

      <div className="divider"></div>

      <p className="goals-section-label">Activity</p>

      <div className="workout-block">
        <div className="workout-top">
          <div>
            <p className="field-label">Workout (today)</p>
            <p className="workout-sub">Mark your gym/training session as done.</p>
          </div>
          <button
            type="button"
            className={`toggle ${workoutDone ? "on" : ""}`}
            role="switch"
            aria-checked={workoutDone}
            onClick={onToggleWorkout}
          >
            <span className="toggle-knob" />
          </button>
        </div>
        <label className="field">
          <span className="field-label">Workout note (optional)</span>
          <input
            className="input"
            type="text"
            placeholder="e.g. Push day, 45 min walk..."
            value={workoutNote}
            onChange={(e) => onNoteChange(e.target.value)}
            maxLength={120}
          />
        </label>
        <div style={{ marginTop: "10px" }}>
          <NumberField label="Weekly workout goal (sessions)" value={goals.weeklyWorkouts} min="0" max="14" onChange={(v) => handleGoal("weeklyWorkouts", v)} />
        </div>
      </div>
    </div>
  );
}

function WeeklyChart({ logsByDate, selectedDate, goals }) {
  const days = weekDates(selectedDate);
  const data = days.map((d) => {
    const totals = calcTotals(logsByDate[d] || []);
    return { date: d, ...totals };
  });
  const maxCal = Math.max(goals.calories || 0, ...data.map((d) => d.calories), 1);

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Last 7 days</p>
          <h2 className="panel-title">Weekly calories</h2>
        </div>
        <div className="chart-legend">
          <span className="legend-dot"></span>
          <span className="legend-text">Goal {formatNum(goals.calories)} kcal</span>
        </div>
      </div>
      <div className="chart" role="img" aria-label="Bar chart of calories for the last 7 days">
        {data.map((d) => {
          const h = Math.round((d.calories / maxCal) * 100);
          const goalLine = clampPct((goals.calories / maxCal) * 100);
          const isSelected = d.date === selectedDate;
          const isToday = d.date === todayKey();
          return (
            <div className={`chart-col ${isSelected ? "selected" : ""}`} key={d.date}>
              <div className="chart-bar-wrap">
                <div className="chart-goal-line" style={{ bottom: `${goalLine}%` }} aria-hidden="true"></div>
                <div
                  className={`chart-bar ${d.calories > goals.calories && goals.calories > 0 ? "over" : ""}`}
                  style={{ height: `${Math.max(h, d.calories > 0 ? 3 : 0)}%` }}
                  title={`${shortDate(d.date)}: ${formatNum(d.calories)} kcal`}
                >
                  {d.calories > 0 && <span className="chart-bar-val">{Math.round(d.calories)}</span>}
                </div>
              </div>
              <span className={`chart-label ${isToday ? "today" : ""}`}>{dayLabel(d.date)}</span>
            </div>
          );
        })}
      </div>
      <div className="chart-foot">
        <span className="chart-foot-note">Bars show daily calories. The line marks your calorie goal.</span>
      </div>
    </div>
  );
}

function WeightCard({ selectedDate, goals, weightHistory, onSaveWeight }) {
  const savedEntry = weightHistory.find((w) => w.date === selectedDate) || null;
  const savedWeight = savedEntry ? savedEntry.weight : null;
  const isToday = selectedDate === todayKey();
  const latest = weightHistory.length > 0 ? weightHistory[weightHistory.length - 1] : null;
  const start = weightHistory.length > 0 ? weightHistory[0] : null;
  const diff = latest && start ? latest.weight - start.weight : 0;
  const toTarget = goals.currentWeight && goals.targetWeight ? goals.currentWeight - goals.targetWeight : null;

  const [draft, setDraft] = useState(() => formatWeightInput(savedWeight ?? goals.currentWeight));
  const [error, setError] = useState("");

  function handleDraftChange(e) {
    // Accept a comma as a decimal separator too (common on phone keyboards).
    const raw = e.target.value.replace(",", ".");
    if (raw === "" || /^\d{0,3}(\.\d?)?$/.test(raw)) {
      setDraft(raw);
      if (error) setError("");
    }
  }

  function stepWeight(delta) {
    const parsed = Number(draft);
    const base =
      draft.trim() !== "" && Number.isFinite(parsed) && parsed >= 0
        ? parsed
        : Number(goals.currentWeight) || 0;
    const next = Math.min(500, Math.max(0, round1(base + delta)));
    setDraft(next > 0 ? formatWeightInput(next) : "");
    if (error) setError("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (draft.trim() === "") {
      setError("Enter your weight first.");
      return;
    }
    const weight = Number(draft);
    if (!Number.isFinite(weight) || weight <= 0) {
      setError("Enter a valid weight above 0 kg.");
      return;
    }
    if (weight > 500) {
      setError("Weight must be 500 kg or less.");
      return;
    }
    onSaveWeight(round1(weight));
    setError("");
  }

  const logLabel = isToday ? "Today's weight" : `Weight for ${shortDate(selectedDate)}`;

  return (
    <div className="panel weight-panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Body</p>
          <h2 className="panel-title">Weight progress</h2>
        </div>
        {savedWeight !== null ? (
          <span className="status-pill done">Saved</span>
        ) : (
          <span className="status-pill">No entry</span>
        )}
      </div>

      <div className="weight-stats">
        <div className="weight-stat">
          <span className="weight-stat-label">Current</span>
          <span className="weight-stat-value">{goals.currentWeight ? `${formatNum(goals.currentWeight)} kg` : "—"}</span>
        </div>
        <div className="weight-stat">
          <span className="weight-stat-label">Target</span>
          <span className="weight-stat-value accent">{goals.targetWeight ? `${formatNum(goals.targetWeight)} kg` : "—"}</span>
        </div>
        <div className="weight-stat">
          <span className="weight-stat-label">To target</span>
          <span className={`weight-stat-value ${toTarget !== null && toTarget <= 0 ? "accent" : ""}`}>
            {toTarget === null ? "—" : toTarget === 0 ? "Reached" : `${formatNum(Math.abs(toTarget))} kg`}
          </span>
        </div>
        <div className="weight-stat">
          <span className="weight-stat-label">Logged change</span>
          <span className={`weight-stat-value ${diff < 0 ? "accent" : diff > 0 ? "warn" : ""}`}>
            {weightHistory.length < 2 ? "—" : `${diff > 0 ? "+" : ""}${formatNum(diff)} kg`}
          </span>
        </div>
      </div>

      <form className="weight-log-form" onSubmit={handleSubmit} aria-label="Save weight">
        <div className="weight-log-head">
          <div>
            <label className="weight-log-label" htmlFor="weight-entry">{logLabel} (kg)</label>
            <p className="weight-log-sub">Type a weight or use − / + in 0.1 steps.</p>
          </div>
          {savedWeight !== null && (
            <span className="weight-saved-tag">✓ {formatNum(savedWeight)} kg saved</span>
          )}
        </div>
        <div className="weight-entry-row">
          <button
            type="button"
            className="weight-step-btn"
            onClick={() => stepWeight(-0.1)}
            aria-label="Decrease weight by 0.1 kg"
          >
            −
          </button>
          <div className="weight-input-shell">
            <input
              id="weight-entry"
              className="input"
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              autoComplete="off"
              placeholder="0.0"
              value={draft}
              onChange={handleDraftChange}
            />
            <span className="weight-unit" aria-hidden="true">kg</span>
          </div>
          <button
            type="button"
            className="weight-step-btn"
            onClick={() => stepWeight(0.1)}
            aria-label="Increase weight by 0.1 kg"
          >
            +
          </button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn-primary weight-save-btn">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M5 12.5l4.2 4.2L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Save weight
        </button>
      </form>

      {weightHistory.length > 0 ? (
        <div className="weight-history">
          <p className="weight-history-label">Recent entries</p>
          <ul className="weight-history-list">
            {weightHistory.slice(-5).reverse().map((w) => (
              <li key={w.date} className="weight-history-item">
                <span className="weight-history-date">{shortDate(w.date)}</span>
                <span className="weight-history-val">{formatNum(w.weight)} kg</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="empty-inline">No weight entries yet. Save your weight to track progress over time.</p>
      )}
    </div>
  );
}

function ProfileSwitcher({ profiles, activeId, onSwitch, onAdd }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handlePointer(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function handleKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const active = profiles.find((p) => p.id === activeId) || profiles[0];
  if (!active) return null;
  const activeInitial = (active.profile?.name || "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="profile-switcher" ref={rootRef}>
      <button
        type="button"
        className="profile-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Current profile: ${active.profile?.name || "Profile"}. Switch or add profile`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="profile-avatar" aria-hidden="true">{activeInitial}</span>
        <span className="profile-btn-name">{active.profile?.name || "Profile"}</span>
        <svg className={`profile-chevron ${open ? "open" : ""}`} viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="profile-menu" role="menu" aria-label="Profiles">
          <p className="profile-menu-title" role="presentation">Profiles</p>
          {profiles.map((p) => {
            const isActive = p.id === activeId;
            const initial = (p.profile?.name || "?").trim().charAt(0).toUpperCase() || "?";
            return (
              <button
                key={p.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                className={`profile-menu-item ${isActive ? "active" : ""}`}
                onClick={() => {
                  setOpen(false);
                  if (!isActive) onSwitch(p.id);
                }}
              >
                <span className="profile-avatar small" aria-hidden="true">{initial}</span>
                <span className="profile-menu-info">
                  <span className="profile-menu-name">{p.profile?.name || "Unfinished profile"}</span>
                  <span className="profile-menu-meta">
                    {p.profile?.setupComplete
                      ? `${formatNum(p.profile.age)} yrs · ${formatNum(p.profile.heightCm)} cm`
                      : "Setup incomplete"}
                  </span>
                </span>
                {isActive && (
                  <svg className="profile-check" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <path d="M5 12.5l4.2 4.2L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
          <div className="profile-menu-divider" role="presentation" />
          <button
            type="button"
            role="menuitem"
            className="profile-menu-add"
            onClick={() => {
              setOpen(false);
              onAdd();
            }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
            Add profile
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [appState, setAppState] = useState(() => loadState());
  const [selectedDate, setSelectedDate] = useState(() => todayKey());
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard | goals
  const [notice, setNotice] = useState(null);

  const activeProfile = appState.profiles.find((p) => p.id === appState.activeProfileId) || appState.profiles[0];
  const state = activeProfile;

  function setState(updater) {
    setAppState((prev) => {
      const idx = prev.profiles.findIndex((p) => p.id === prev.activeProfileId);
      if (idx < 0) return prev;
      const current = prev.profiles[idx];
      const next = typeof updater === "function" ? updater(current) : updater;
      if (!next || next === current) return prev;
      const profiles = prev.profiles.slice();
      profiles[idx] = { ...next, id: current.id };
      return { ...prev, profiles };
    });
  }

  useEffect(() => {
    saveState(appState);
  }, [appState]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  const entries = useMemo(() => state.logsByDate[selectedDate] || [], [state.logsByDate, selectedDate]);
  const totals = useMemo(() => calcTotals(entries), [entries]);
  const goals = state.goals;
  const profileComplete = Boolean(state.profile?.setupComplete);
  const workout = state.workoutLog[selectedDate] || { done: false, note: "" };

  // After finishing setup on a phone, show the dashboard from the top.
  useEffect(() => {
    if (profileComplete && document.scrollingElement) {
      document.scrollingElement.scrollTop = 0;
    }
  }, [profileComplete]);

  // weekly workout count (Mon-Sun window ending selectedDate's week not necessary; use last 7 days)
  const weeklyWorkoutCount = useMemo(() => {
    return weekDates(selectedDate).filter((d) => state.workoutLog[d]?.done).length;
  }, [state.workoutLog, selectedDate]);

  function showNotice(msg, tone = "success") {
    setNotice({ msg, tone, id: Date.now() });
  }

  function openGoalsEditor() {
    // Goals & body is an editing view for today's plan, not a historical log view.
    setSelectedDate(todayKey());
    setActiveTab("goals");
  }

  function handleAddFood(food, servings, grams = 0) {
    const entry = {
      id: uid(),
      foodId: food.id,
      name: food.name,
      serving: food.serving,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fiber: food.fiber,
      servings,
      grams: grams > 0 ? grams : 0,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setState((prev) => {
      const day = prev.logsByDate[selectedDate] || [];
      return {
        ...prev,
        logsByDate: { ...prev.logsByDate, [selectedDate]: [...day, entry] },
      };
    });
    showNotice(`Added ${food.name}`);
  }

  function handleCreateCustomFood(food) {
    setState((prev) => ({
      ...prev,
      customFoods: [food, ...(prev.customFoods || [])],
    }));
    showNotice(`Saved ${food.name} to your foods.`);
  }

  function handleDeleteCustomFood(id) {
    setState((prev) => ({
      ...prev,
      customFoods: (prev.customFoods || []).filter((f) => f.id !== id),
    }));
    showNotice("Custom food deleted.");
  }

  function handleDeleteEntry(id) {
    setState((prev) => {
      const day = prev.logsByDate[selectedDate] || [];
      return {
        ...prev,
        logsByDate: { ...prev.logsByDate, [selectedDate]: day.filter((e) => e.id !== id) },
      };
    });
  }

  function handleGoalsChange(nextGoals) {
    setState((prev) => ({ ...prev, goals: nextGoals }));
  }

  function handleCompleteOnboarding({ name, age, heightCm, weight }) {
    const today = todayKey();
    setState((prev) => {
      const isFresh =
        (prev.weightHistory?.length ?? 0) === 0 &&
        Object.keys(prev.logsByDate || {}).length === 0 &&
        (prev.customFoods?.length ?? 0) === 0;

      const filtered = (prev.weightHistory || []).filter((x) => x.date !== today);
      const nextHistory = [...filtered, { date: today, weight }]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-365);

      return {
        ...prev,
        profile: { name, age, heightCm, setupComplete: true },
        goals: {
          ...prev.goals,
          currentWeight: weight,
          targetWeight: isFresh ? suggestedTargetWeight(weight, heightCm) : prev.goals.targetWeight,
        },
        weightHistory: nextHistory,
      };
    });
    showNotice(`Welcome, ${name}! Your health profile is ready.`);
  }

  function handleUpdateProfile(nextProfile) {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...nextProfile, setupComplete: true },
    }));
    showNotice("Profile updated.");
  }

  function handleSaveWeight(weight) {
    const w = round1(Number(weight));
    if (!Number.isFinite(w) || w <= 0 || w > 500) return;
    setState((prev) => {
      const filtered = prev.weightHistory.filter((x) => x.date !== selectedDate);
      const next = [...filtered, { date: selectedDate, weight: w }]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-365);
      const latest = next[next.length - 1];
      return {
        ...prev,
        goals: { ...prev.goals, currentWeight: latest ? latest.weight : w },
        weightHistory: next,
      };
    });
    showNotice(selectedDate === todayKey() ? "Weight saved for today." : `Weight saved for ${shortDate(selectedDate)}.`);
  }

  function handleToggleWorkout() {
    setState((prev) => {
      const cur = prev.workoutLog[selectedDate] || { done: false, note: "" };
      return {
        ...prev,
        workoutLog: { ...prev.workoutLog, [selectedDate]: { ...cur, done: !cur.done } },
      };
    });
  }

  function handleWorkoutNote(note) {
    setState((prev) => {
      const cur = prev.workoutLog[selectedDate] || { done: false, note: "" };
      return {
        ...prev,
        workoutLog: { ...prev.workoutLog, [selectedDate]: { ...cur, note } },
      };
    });
  }

  function handleSwitchProfile(id) {
    setAppState((prev) =>
      prev.profiles.some((p) => p.id === id) ? { ...prev, activeProfileId: id } : prev
    );
    setSelectedDate(todayKey());
    setActiveTab("dashboard");
    setNotice(null);
  }

  function handleAddProfile() {
    if (appState.profiles.length >= 20) {
      showNotice("You can keep up to 20 profiles on this device.", "error");
      return;
    }
    const fresh = createProfileState();
    setAppState((prev) => {
      if (prev.profiles.length >= 20) return prev;
      return { ...prev, profiles: [...prev.profiles, fresh], activeProfileId: fresh.id };
    });
    setSelectedDate(todayKey());
    setActiveTab("dashboard");
    setNotice(null);
  }

  function handleCancelOnboarding(fallbackId) {
    setAppState((prev) => {
      const fallback = prev.profiles.find((p) => p.id === fallbackId && p.profile?.setupComplete);
      if (!fallback) return prev;
      return {
        ...prev,
        activeProfileId: fallback.id,
        profiles: prev.profiles.filter(
          (p) => p.id !== prev.activeProfileId || p.profile?.setupComplete
        ),
      };
    });
    setSelectedDate(todayKey());
    setActiveTab("dashboard");
    setNotice(null);
  }

  if (!profileComplete) {
    const fallback = appState.profiles.find(
      (p) => p.id !== state.id && p.profile?.setupComplete
    );
    return (
      <OnboardingScreen
        key={state.id}
        onComplete={handleCompleteOnboarding}
        onCancel={fallback ? () => handleCancelOnboarding(fallback.id) : undefined}
        cancelName={fallback?.profile?.name}
      />
    );
  }

  const isToday = selectedDate === todayKey();
  const calorieBalance = goals.calories - totals.calories;

  return (
    <div className="app" key={state.id}>
      <header className="topbar">
        <div className="brand">
          <BrandMark />
          <div className="brand-name-wrap">
            <span className="brand-name">NutriTrack</span>
            <span className="brand-tag">daily nutrition</span>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Main">
          <button
            type="button"
            className={`nav-tab ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === "goals" ? "active" : ""}`}
            onClick={openGoalsEditor}
          >
            Edit goals
          </button>
        </nav>

        <div className="topbar-right">
          <ProfileSwitcher
            profiles={appState.profiles}
            activeId={state.id}
            onSwitch={handleSwitchProfile}
            onAdd={handleAddProfile}
          />
          <div className="streak-pill" title="Workouts in the last 7 days">
            <span className="streak-dot" aria-hidden="true"></span>
            <span className="streak-text">{weeklyWorkoutCount}/{goals.weeklyWorkouts || 0} workouts</span>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="page-head">
          <div>
            {activeTab === "goals" ? (
              <>
                <p className="page-kicker">Goals &amp; body</p>
                <h1 className="page-title">Goals &amp; body editor</h1>
                <p className="page-date">
                  Update your daily nutrition targets, workout plan, weight, and health profile.
                </p>
              </>
            ) : (
              <>
                <p className="page-kicker">{isToday ? "Today" : "Viewing"}</p>
                <h1 className="page-title">{isToday ? "Your daily dashboard" : "Daily log"}</h1>
                <p className="page-date">{formatDisplayDate(selectedDate)}</p>
              </>
            )}
          </div>
          {activeTab === "dashboard" && (
            <div className="date-nav">
              <button type="button" className="icon-btn" aria-label="Previous day" onClick={() => setSelectedDate((d) => addDays(d, -1))}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              <button type="button" className="date-today-btn" onClick={() => setSelectedDate(todayKey())} disabled={isToday}>
                Today
              </button>
              <button type="button" className="icon-btn" aria-label="Next day" onClick={() => setSelectedDate((d) => addDays(d, 1))}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          )}
        </div>

        {notice && (
          <div className={`notice ${notice.tone}`} role="status" aria-live="polite">
            {notice.msg}
          </div>
        )}

        {activeTab === "dashboard" && (
          <>
        <section className="stats-grid" aria-label="Daily macro summary">
          <StatCard title="Calories" value={totals.calories} goal={goals.calories} unit="kcal" colorClass="cal" icon={
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 4c-2 2-5 5.5-5 9a5 5 0 0 0 10 0c0-3.5-3-7-5-9Z"/><path d="M12 18a2 2 0 0 0 2-2c0-1.5-1.2-3-2-4-.8 1-2 2.5-2 4a2 2 0 0 0 2 2Z"/></svg>
          } />
          <StatCard title="Protein" value={totals.protein} goal={goals.protein} unit="g" colorClass="protein" icon={
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M7 7c2-2 8-2 10 0s2 8 0 10-8 2-10 0-2-8 0-10Z"/><path d="M9 9c1.5-1 4.5-1 6 0"/></svg>
          } />
          <StatCard title="Carbs" value={totals.carbs} goal={goals.carbs} unit="g" colorClass="carbs" icon={
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 14c0-4 3-8 8-9 5 1 8 5 8 9 0 3-2 5-5 5H9c-3 0-5-2-5-5Z"/><path d="M8 13h2m2 0h2m2 0h.01"/></svg>
          } />
          <StatCard title="Fiber" value={totals.fiber} goal={goals.fiber} unit="g" colorClass="fiber" icon={
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 20V9m0 0c-2-1-4-4-4-6 2 0 4 1 4 3 0-2 2-3 4-3 0 2-2 5-4 6Z"/><path d="M7 20h10"/></svg>
          } />
        </section>

        <div className="balance-banner">
          <div className="balance-left">
            <span className="balance-label">Calorie balance</span>
            <span className="balance-sub">
              {calorieBalance >= 0
                ? `${formatNum(calorieBalance)} kcal remaining`
                : `${formatNum(Math.abs(calorieBalance))} kcal over goal`}
            </span>
          </div>
          <div className="balance-bar-wrap">
            <div className="balance-track">
              <div
                className={`balance-fill ${calorieBalance < 0 ? "over" : ""}`}
                style={{ width: `${clampPct(percent(totals.calories, goals.calories))}%` }}
              ></div>
            </div>
          </div>
          <div className="balance-right">
            <span className="balance-num">{formatNum(totals.calories)}</span>
            <span className="balance-goal">/ {formatNum(goals.calories)} kcal</span>
          </div>
        </div>
          </>
        )}

        {activeTab === "dashboard" ? (
          <div className="content-grid">
            <div className="content-main">
              <FoodPicker
                onAdd={handleAddFood}
                customFoods={state.customFoods || []}
                onCreateCustomFood={handleCreateCustomFood}
                onDeleteCustomFood={handleDeleteCustomFood}
              />

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Today's log</p>
                    <h2 className="panel-title">Meals &amp; foods</h2>
                  </div>
                  <span className="panel-count">{entries.length} {entries.length === 1 ? "item" : "items"}</span>
                </div>
                {entries.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M7 7h10v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7Z"/><path d="M9 7V5a3 3 0 1 1 6 0v2" strokeLinecap="round"/></svg>
                    </div>
                    <p className="empty-title">No foods logged yet</p>
                    <p className="empty-text">Add what you ate using the form above. Your macros will update instantly.</p>
                  </div>
                ) : (
                  <ul className="meal-list">
                    {entries.map((entry) => (
                      <MealRow key={entry.id} entry={entry} onDelete={handleDeleteEntry} />
                    ))}
                  </ul>
                )}
                {entries.length > 0 && (
                  <div className="log-totals">
                    <span className="log-totals-label">Day total</span>
                    <div className="log-totals-values">
                      <span className="macro-pill cal">{formatNum(totals.calories)} kcal</span>
                      <span className="macro-pill protein">P {formatNum(totals.protein)}g</span>
                      <span className="macro-pill carbs">C {formatNum(totals.carbs)}g</span>
                      <span className="macro-pill fiber">F {formatNum(totals.fiber)}g</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="content-side">
              <HealthSnapshot profile={state.profile} goals={goals} onSaveProfile={handleUpdateProfile} />

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Overview</p>
                    <h2 className="panel-title">Macro breakdown</h2>
                  </div>
                </div>
                <div className="macro-bars">
                  <ProgressBar label="Protein" value={totals.protein} goal={goals.protein} colorClass="protein" />
                  <ProgressBar label="Carbohydrates" value={totals.carbs} goal={goals.carbs} colorClass="carbs" />
                  <ProgressBar label="Fiber" value={totals.fiber} goal={goals.fiber} colorClass="fiber" />
                  <ProgressBar label="Calories" value={totals.calories} goal={goals.calories} colorClass="cal" />
                </div>
                <p className="macro-note">Targets are based on your goals. Adjust them in the <button type="button" className="inline-link" onClick={openGoalsEditor}>Goals &amp; body</button> tab.</p>
              </div>

              <WeeklyChart logsByDate={state.logsByDate} selectedDate={selectedDate} goals={goals} />

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">Activity</p>
                    <h2 className="panel-title">Gym / workout</h2>
                  </div>
                  <span className={`status-pill ${workout.done ? "done" : ""}`}>{workout.done ? "Done" : "Not yet"}</span>
                </div>
                <div className="workout-summary">
                  <div className="workout-summary-row">
                    <span className="workout-summary-label">Today</span>
                    <button
                      type="button"
                      className={`toggle ${workout.done ? "on" : ""}`}
                      role="switch"
                      aria-checked={workout.done}
                      onClick={handleToggleWorkout}
                      aria-label="Mark today's workout as done"
                    >
                      <span className="toggle-knob" />
                    </button>
                  </div>
                  <div className="workout-summary-row">
                    <span className="workout-summary-label">This week</span>
                    <span className="workout-summary-value">{weeklyWorkoutCount} / {goals.weeklyWorkouts || 0} sessions</span>
                  </div>
                  <div className="workout-progress-track" aria-hidden="true">
                    <div className="workout-progress-fill" style={{ width: `${clampPct(percent(weeklyWorkoutCount, goals.weeklyWorkouts || 1))}%` }}></div>
                  </div>
                  {workout.note && <p className="workout-note-display"><span className="workout-note-label">Note:</span> {workout.note}</p>}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="content-grid goals-layout">
            <div className="content-main">
              <GoalsPanel
                goals={goals}
                onChange={handleGoalsChange}
                workoutDone={workout.done}
                onToggleWorkout={handleToggleWorkout}
                workoutNote={workout.note}
                onNoteChange={handleWorkoutNote}
              />
              <WeightCard
                key={`${selectedDate}-${state.weightHistory.find((w) => w.date === selectedDate)?.weight ?? goals.currentWeight}`}
                selectedDate={selectedDate}
                goals={goals}
                weightHistory={state.weightHistory}
                onSaveWeight={handleSaveWeight}
              />
            </div>
            <div className="content-side">
              <HealthSnapshot profile={state.profile} goals={goals} onSaveProfile={handleUpdateProfile} />
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <span>NutriTrack</span>
        <span className="footer-sep" aria-hidden="true">·</span>
        <span className="footer-muted">Auto-saved in this browser on this device</span>
      </footer>
    </div>
  );
}
