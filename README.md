# NutriTrack

This is a Food and Gym tracker which allows to track the food you eat daily along with protein, fiber, carbo intake and allows to check if daily intake is met or not. It also allows us to track the weight and weight goal is met. It allows us to track the gym workouts done per week.

A dark, sleek daily nutrition tracker for logging food, hitting macros, and staying on top of gym and weight-loss goals.

**Live app:** https://snehithvankadari.github.io/NutriTrack/

## Features

- **First-run health profile** - enter your name, age, height, and current weight once to personalise your dashboard, with a live BMI and healthy-weight-range preview that only appears for valid measurements.
- **Multiple profiles** - open the profile menu in the header to add or switch profiles. Each profile keeps its own health details, goals, food logs, custom foods, weight history, and workout log; cancelling a new profile setup returns to your previous profile.
- **Health snapshot** - see your BMI, category, healthy weight range, age, height, and current weight; edit your profile anytime from the dashboard or the goals editor.
- **Daily food log** - add, remove, and review everything you ate for any day with the date navigator.
- **Macro tracking** - calories, protein, carbs, and fiber totals with progress rings, bars, and a calorie-balance banner.
- **Built-in food database** - 460 common foods across proteins, grains, fruit, vegetables, dairy, fats, legumes, snacks, beverages, and meals (including Indian staples like dal, roti, idli, dosa, paneer, curd, biryani, chaat, and sweets), each with per-serving macros. Search by name, category, or common alternate names (for example `dahi`, `kela`, `chawal`, `paneer`, `south indian`); results are ranked so the closest match is selected first, and can be filtered by category. Log any food by **servings or grams** — entering grams scales calories, protein, carbs, and fiber to the exact weight.
- **Custom foods** - create your own foods with calories, protein, carbs, and fiber, plus an optional serving weight in grams so you can log them by grams too; they are saved and appear in the picker, search, and a **Custom** category. Custom foods can be deleted without affecting meals you already logged.
- **Goals & body editor** - a dedicated editing view (separate from the dashboard summaries) to update calorie, protein, carb, fiber, weight, and weekly workout targets, log today's weight, mark today's workout, and edit your health profile.
- **Gym / workout tracking** - mark each day's workout done, add a workout note, and track sessions completed this week.
- **Weight progress** - a dedicated weight logger with decimal input, -/+ 0.1 kg buttons, clear validation, a prominent **Save weight** button, saved status, daily history, change since first entry, and distance to target.
- **Weekly calories chart** - 7-day calorie chart with your goal line.
- **Local-first auto-save** - profiles, logs, custom foods, goals, workouts, and weights are saved automatically in your browser's `localStorage` (key `nutritrack_v1`) on every change; no account or backend required. Single-profile data from earlier versions is migrated automatically.

## Tech stack

- [React](https://react.dev/) + [Vite](https://vite.dev/)
- Plain CSS (custom dark theme, responsive layout)
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) for tests
- [Oxlint](https://oxc.rs/) for linting

## Install it as an app

NutriTrack is a PWA — install it from the live site and it opens like a normal app with its own icon:

- **Android / Chrome:** open the site, then use the browser menu → **Install app** (or **Add to Home screen**).
- **iPhone / Safari:** open the site, tap the **Share** button → **Add to Home Screen**.
- **Desktop / Chrome or Edge:** click the **install** icon in the address bar.

Once installed, the app shell is cached and can open even without a connection. Data still lives in that device's browser storage (accounts/cloud sync are not included yet).

## How your data is saved

- Every change (profiles, food log, custom foods, goals, weight entries, workouts) is auto-saved to `localStorage` in the browser you are using.
- Reloading the page or reopening the installed app keeps your profiles and data on that device/browser.
- Data is private to that browser profile. It is not sent to a server and does not automatically appear on another device; clearing browser/site data removes it.

## Getting started

```bash
npm install
npm run dev       # start dev server at http://localhost:5173
```

Other scripts:

```bash
npm run build     # production build to dist/
npm run preview   # preview the production build
npm run lint      # run oxlint
npx vitest run    # run tests
```

## Project structure

```
src/
  App.jsx             Main UI and state (dashboard, goals editor, food picker, custom foods, profiles, workouts, weight)
  App.css             Component styles
  index.css           Theme tokens and base styles
  data/foods.js       Built-in food database (merges core + extended lists)
  data/extraFoods.js  Extended food list with search keywords/aliases
  data/foods.test.js  Food database data-integrity tests
  lib/nutrition.js    Macro totals, percentages, formatting, week helpers
  lib/storage.js      localStorage load/save, sanitization, date helpers
  App.test.jsx        Component/UI tests
  lib/*.test.js       Unit tests
```
