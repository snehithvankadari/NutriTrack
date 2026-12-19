import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { FOOD_DB } from "./data/foods.js";
import {
  loadState,
  saveState,
  todayKey,
  formatDisplayDate,
  shortDate,
  uid,
} from "./lib/storage.js";
import {
  calcTotals,
  percent,
  clampPct,
  formatNum,
  weekDates,
  dayLabel,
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
          if (e.target.value === "") onChange(0);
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
          {entry.servings !== 1 && (
            <span className="meal-servings">× {formatNum(entry.servings)}</span>
          )}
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

function CustomFoodForm({ onSave, onCancel }) {
  const [name, setName] = useState("");
  const [serving, setServing] = useState("1 serving");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fiber, setFiber] = useState("");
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
    onSave({
      name: trimmed.slice(0, 80),
      serving: serving.trim().slice(0, 60) || "1 serving",
      ...nums,
    });
  }

  return (
    <form className="custom-food-form" onSubmit={handleSubmit} aria-label="Create custom food">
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

function FoodPicker({ onAdd, customFoods, onCreateCustomFood, onDeleteCustomFood }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedId, setSelectedId] = useState(FOOD_DB[0].id);
  const [servings, setServings] = useState("1");
  const [showCustomForm, setShowCustomForm] = useState(false);

  const allFoods = useMemo(() => [...customFoods, ...FOOD_DB], [customFoods]);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(allFoods.map((f) => f.category)))],
    [allFoods]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allFoods.filter((f) => {
      const matchCat = category === "All" || f.category === category;
      const matchQ = !q || f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [allFoods, query, category]);

  const effectiveSelectedId = useMemo(() => {
    if (filtered.length === 0) return "";
    if (filtered.some((f) => f.id === selectedId)) return selectedId;
    return filtered[0].id;
  }, [filtered, selectedId]);

  const selectedFood = allFoods.find((f) => f.id === effectiveSelectedId) || null;
  const servingsNum = Math.max(0.1, Math.min(100, Number(servings) || 1));

  function handleAdd(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if (!selectedFood) return;
    onAdd(selectedFood, servingsNum);
    setServings("1");
    // Keep the search/category/food selection so repeated logging of the same food is quick.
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
    setShowCustomForm(false);
  }

  function handleDeleteCustomFood() {
    if (!selectedFood || !selectedFood.custom) return;
    if (category === "Custom" && customFoods.filter((f) => f.id !== selectedFood.id).length === 0) {
      setCategory("All");
    }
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
            placeholder="Search e.g. chicken, oats, dal..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">Category</span>
            <div className="select-wrap">
              <select className="input select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </label>
          <label className="field field-small">
            <span className="field-label">Servings</span>
            <input
              type="number"
              className="input"
              min="0.1"
              max="100"
              step="0.5"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              inputMode="decimal"
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">
            Food <span className="field-hint">({filtered.length} matches)</span>
          </span>
          <div className="select-wrap">
            <select
              className="input select"
              value={effectiveSelectedId}
              onChange={(e) => setSelectedId(e.target.value)}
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
              <span className="food-preview-serving">per {selectedFood.serving}</span>
            </div>
            <div className="food-preview-macros">
              <span className="preview-macro cal"><strong>{formatNum(selectedFood.calories * servingsNum)}</strong> kcal</span>
              <span className="preview-macro protein"><strong>{formatNum(selectedFood.protein * servingsNum)}</strong> g protein</span>
              <span className="preview-macro carbs"><strong>{formatNum(selectedFood.carbs * servingsNum)}</strong> g carbs</span>
              <span className="preview-macro fiber"><strong>{formatNum(selectedFood.fiber * servingsNum)}</strong> g fiber</span>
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

function GoalsPanel({ goals, onChange, onLogWeight, workoutDone, onToggleWorkout, workoutNote, onNoteChange }) {
  function handleGoal(key, value) {
    onChange({ ...goals, [key]: value });
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Targets</p>
          <h2 className="panel-title">Goals</h2>
        </div>
      </div>

      <div className="goals-grid">
        <NumberField label="Calories (kcal)" value={goals.calories} min="0" onChange={(v) => handleGoal("calories", v)} />
        <NumberField label="Protein (g)" value={goals.protein} min="0" onChange={(v) => handleGoal("protein", v)} />
        <NumberField label="Carbs (g)" value={goals.carbs} min="0" onChange={(v) => handleGoal("carbs", v)} />
        <NumberField label="Fiber (g)" value={goals.fiber} min="0" onChange={(v) => handleGoal("fiber", v)} />
      </div>

      <div className="divider"></div>

      <div className="goals-grid">
        <NumberField label="Current weight (kg)" value={goals.currentWeight} min="0" step="0.1" onChange={(v) => handleGoal("currentWeight", v)} />
        <NumberField label="Target weight (kg)" value={goals.targetWeight} min="0" step="0.1" onChange={(v) => handleGoal("targetWeight", v)} />
      </div>
      <div className="goal-actions">
        <button type="button" className="btn-secondary" onClick={onLogWeight}>
          Log today's weight
        </button>
        <span className="goal-hint">
          {goals.currentWeight > 0 && goals.targetWeight > 0
            ? goals.currentWeight === goals.targetWeight
              ? "You're at your target weight."
              : `${formatNum(Math.abs(goals.currentWeight - goals.targetWeight))} kg ${goals.currentWeight > goals.targetWeight ? "to lose" : "to gain"}`
            : "Set your weights to track progress."}
        </span>
      </div>

      <div className="divider"></div>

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

function WeightCard({ goals, weightHistory, onLogWeight }) {
  const latest = weightHistory.length > 0 ? weightHistory[weightHistory.length - 1] : null;
  const start = weightHistory.length > 0 ? weightHistory[0] : null;
  const diff = latest && start ? latest.weight - start.weight : 0;
  const toTarget = goals.currentWeight && goals.targetWeight ? goals.currentWeight - goals.targetWeight : null;

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Body</p>
          <h2 className="panel-title">Weight progress</h2>
        </div>
        <button type="button" className="btn-ghost" onClick={onLogWeight}>+ Log weight</button>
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
        <p className="empty-inline">No weight entries yet. Log your weight to track progress over time.</p>
      )}
    </div>
  );
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [selectedDate, setSelectedDate] = useState(() => todayKey());
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard | goals
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  const entries = useMemo(() => state.logsByDate[selectedDate] || [], [state.logsByDate, selectedDate]);
  const totals = useMemo(() => calcTotals(entries), [entries]);
  const goals = state.goals;
  const workout = state.workoutLog[selectedDate] || { done: false, note: "" };

  // weekly workout count (Mon-Sun window ending selectedDate's week not necessary; use last 7 days)
  const weeklyWorkoutCount = useMemo(() => {
    return weekDates(selectedDate).filter((d) => state.workoutLog[d]?.done).length;
  }, [state.workoutLog, selectedDate]);

  function showNotice(msg, tone = "success") {
    setNotice({ msg, tone, id: Date.now() });
  }

  function handleAddFood(food, servings) {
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

  function handleLogWeight() {
    const w = Number(goals.currentWeight);
    if (!Number.isFinite(w) || w <= 0) {
      showNotice("Enter a valid current weight first.", "error");
      return;
    }
    setState((prev) => {
      const filtered = prev.weightHistory.filter((x) => x.date !== selectedDate);
      const next = [...filtered, { date: selectedDate, weight: w }].sort((a, b) => a.date.localeCompare(b.date));
      return { ...prev, weightHistory: next };
    });
    showNotice("Weight logged for this day.");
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

  const isToday = selectedDate === todayKey();
  const calorieBalance = goals.calories - totals.calories;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
              <path d="M12 3c-4.5 0-8 3.2-8 7.5 0 2.7 1.4 4.8 3.5 6.1V20c0 .6.4 1 1 1h7c.6 0 1-.4 1-1v-3.4c2.1-1.3 3.5-3.4 3.5-6.1C20 6.2 16.5 3 12 3Z" fill="currentColor" fillOpacity=".18" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M9 10.5c.8-1.2 1.8-1.8 3-1.8s2.2.6 3 1.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <path d="M9 20v-2h6v2" stroke="currentColor" strokeWidth="1.4"/>
            </svg>
          </div>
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
            onClick={() => setActiveTab("goals")}
          >
            Goals &amp; body
          </button>
        </nav>

        <div className="topbar-right">
          <div className="streak-pill" title="Workouts in the last 7 days">
            <span className="streak-dot" aria-hidden="true"></span>
            <span className="streak-text">{weeklyWorkoutCount}/{goals.weeklyWorkouts || 0} workouts</span>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="page-head">
          <div>
            <p className="page-kicker">{isToday ? "Today" : "Viewing"}</p>
            <h1 className="page-title">{isToday ? "Your daily dashboard" : "Daily log"}</h1>
            <p className="page-date">{formatDisplayDate(selectedDate)}</p>
          </div>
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
        </div>

        {notice && (
          <div className={`notice ${notice.tone}`} role="status" aria-live="polite">
            {notice.msg}
          </div>
        )}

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
                <p className="macro-note">Targets are based on your goals. Adjust them in the <button type="button" className="inline-link" onClick={() => setActiveTab("goals")}>Goals &amp; body</button> tab.</p>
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
                onLogWeight={handleLogWeight}
                workoutDone={workout.done}
                onToggleWorkout={handleToggleWorkout}
                workoutNote={workout.note}
                onNoteChange={handleWorkoutNote}
              />
            </div>
            <div className="content-side">
              <WeightCard goals={goals} weightHistory={state.weightHistory} onLogWeight={handleLogWeight} />
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <p className="panel-kicker">About this tracker</p>
                    <h2 className="panel-title">How it works</h2>
                  </div>
                </div>
                <ul className="info-list">
                  <li className="info-item">
                    <span className="info-bullet" aria-hidden="true"></span>
                    <span><strong>Food database:</strong> Pick from common foods with pre-filled protein, carbs, fiber, and calories. Adjust servings as needed.</span>
                  </li>
                  <li className="info-item">
                    <span className="info-bullet" aria-hidden="true"></span>
                    <span><strong>Daily log:</strong> Entries are saved per day. Use the date arrows to review or edit past days.</span>
                  </li>
                  <li className="info-item">
                    <span className="info-bullet" aria-hidden="true"></span>
                    <span><strong>Goals:</strong> Set your macro and weight targets. Progress rings and bars update in real time.</span>
                  </li>
                  <li className="info-item">
                    <span className="info-bullet" aria-hidden="true"></span>
                    <span><strong>Private:</strong> Your data is stored locally in this browser (no account, no server).</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <span>NutriTrack</span>
        <span className="footer-sep" aria-hidden="true">·</span>
        <span className="footer-muted">Your data stays in this browser</span>
      </footer>
    </div>
  );
}
