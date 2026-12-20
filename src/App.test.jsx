import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { getDefaultState, todayKey } from './lib/storage.js';

beforeEach(() => {
  localStorage.clear();
});

function savedActiveProfile() {
  const data = savedApp();
  return data.profiles.find((p) => p.id === data.activeProfileId);
}

function savedApp() {
  return JSON.parse(localStorage.getItem('nutritrack_v1'));
}

function seedProfile() {
  const state = getDefaultState();
  state.profile = { name: 'Test User', age: 28, heightCm: 172, setupComplete: true };
  state.goals.currentWeight = 72.5;
  localStorage.setItem('nutritrack_v1', JSON.stringify(state));
}

function clickGoalsTab(user) {
  return user.click(screen.getByRole('button', { name: /^edit goals$/i }));
}

describe('NutriTrack App', () => {
  beforeEach(() => {
    seedProfile();
  });

  it('renders the dashboard with key sections', () => {
    render(<App />);
    expect(screen.getByText('daily nutrition')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /your daily dashboard/i })).toBeInTheDocument();
    expect(screen.getAllByText('Calories').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Protein').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Carbs').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Fiber').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /add food/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /meals & foods/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /hi, test user/i })).toBeInTheDocument();
    expect(screen.getByText(/BMI/i)).toBeInTheDocument();
    expect(screen.getByText(/healthy weight/i)).toBeInTheDocument();
  });

  it('adds a food entry and updates totals', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    const addBtn = screen.getByRole('button', { name: /add to day/i });
    await user.click(addBtn);

    expect(container.querySelector('.panel-count')?.textContent).toMatch(/1\s+item/i);
    const list = screen.getByRole('list');
    expect(within(list).getByText('Chicken Breast (cooked)')).toBeInTheDocument();
    expect(screen.getByText('Day total')).toBeInTheDocument();
    expect(screen.getAllByText(/165/).length).toBeGreaterThan(0);
    expect(screen.getByTitle(/165 kcal/)).toBeInTheDocument();
  });

  it('disables adding food when the search has no matches', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/search foods/i), 'zzzz-not-a-food');
    expect(screen.getByRole('button', { name: /add to day/i })).toBeDisabled();
    expect(screen.getByLabelText(/food \(/i)).toBeDisabled();
    expect(screen.getByText('No foods match your search')).toBeInTheDocument();
  });

  it('adds food with custom servings', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    const servingsInput = screen.getByLabelText(/servings/i);
    await user.clear(servingsInput);
    await user.type(servingsInput, '2');

    await user.click(screen.getByRole('button', { name: /add to day/i }));

    expect(screen.getAllByText(/330/).length).toBeGreaterThan(0);
    expect(container.querySelector('.meal-servings')?.textContent).toMatch(/×\s*2/);
  });

  it('removes a food entry', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(container.querySelector('.panel-count')?.textContent).toMatch(/1\s+item/i);

    const removeBtn = screen.getByRole('button', { name: /remove chicken breast/i });
    await user.click(removeBtn);

    expect(screen.getByText('No foods logged yet')).toBeInTheDocument();
  });

  it('filters foods by search query', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByLabelText(/search foods/i);
    await user.type(search, 'banana');

    const select = screen.getByLabelText(/food \(/i);
    const bananaOptions = within(select).getAllByRole('option', { name: /banana/i });
    expect(bananaOptions.length).toBeGreaterThan(0);
    expect(bananaOptions[0]).toHaveTextContent(/^Banana \(1 medium/i);
    expect(within(select).queryByRole('option', { name: /chicken breast/i })).not.toBeInTheDocument();
  });

  it('ranks the closest match first and supports multi-word and alias searches', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByLabelText(/search foods/i);
    const select = screen.getByLabelText(/food \(/i);

    await user.type(search, 'banana');
    expect(select).toHaveValue('banana');
    expect(within(select).getByRole('option', { name: /banana \(small\)/i })).toBeInTheDocument();
    expect(within(select).getByRole('option', { name: /banana chips/i })).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'chicken breast');
    expect(select).toHaveValue('chicken-breast');

    await user.clear(search);
    await user.type(search, 'dahi');
    expect(within(select).getByRole('option', { name: /curd \/ dahi/i })).toBeInTheDocument();
    expect(within(select).getAllByRole('option', { name: /yogurt/i }).length).toBeGreaterThan(0);

    await user.clear(search);
    await user.type(search, 'paneer');
    expect(within(select).getByRole('option', { name: /paneer butter masala/i })).toBeInTheDocument();
    expect(within(select).getByRole('option', { name: /palak paneer/i })).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'south indian');
    expect(select).toHaveValue('south-indian-thali');
  });

  it('filters the expanded database by category', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByLabelText(/category/i), 'Beverages');
    const select = screen.getByLabelText(/food \(/i);
    const options = within(select).getAllByRole('option');
    expect(options.length).toBeGreaterThan(20);
    expect(within(select).getByRole('option', { name: /masala chai/i })).toBeInTheDocument();
    expect(within(select).queryByRole('option', { name: /chicken breast/i })).not.toBeInTheDocument();
  });

  it('switches to the goals editor without dashboard summaries', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    expect(screen.getByRole('button', { name: /^edit goals$/i })).toBeInTheDocument();
    expect(container.querySelector('.stats-grid')).toBeInTheDocument();
    expect(container.querySelector('.balance-banner')).toBeInTheDocument();

    await clickGoalsTab(user);
    expect(screen.getByRole('heading', { name: /goals & body editor/i, level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^edit goals$/i, level: 2 })).toBeInTheDocument();
    expect(screen.getByText(/update your daily nutrition targets/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/calories \(kcal\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/protein \(g\)/i)).toBeInTheDocument();
    expect(screen.getByText('Current weight')).toBeInTheDocument();
    expect(screen.getByLabelText(/target weight/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/today's weight \(kg\)/i)).toHaveValue('72.5');
    expect(screen.getByRole('button', { name: /save weight/i })).toBeInTheDocument();
    expect(screen.getAllByText('72.5 kg').length).toBeGreaterThan(0);

    // Dashboard-only summaries and navigation are not shown in the editor.
    expect(container.querySelector('.stats-grid')).not.toBeInTheDocument();
    expect(container.querySelector('.balance-banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /previous day/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^today$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /how it works/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /hi, test user/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit profile/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^dashboard$/i }));
    expect(screen.getByRole('heading', { name: /your daily dashboard/i, level: 1 })).toBeInTheDocument();
    expect(container.querySelector('.stats-grid')).toBeInTheDocument();
    expect(container.querySelector('.balance-banner')).toBeInTheDocument();
  });

  it('opens the goals editor for today even after viewing a past day', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /previous day/i }));
    expect(screen.getByRole('button', { name: /^today$/i })).toBeEnabled();

    await clickGoalsTab(user);
    expect(screen.getByLabelText(/today's weight \(kg\)/i)).toHaveValue('72.5');
    expect(screen.queryByRole('button', { name: /^today$/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^dashboard$/i }));
    expect(screen.getByRole('heading', { name: /your daily dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^today$/i })).toBeDisabled();
  });

  it('updates a goal value', async () => {
    const user = userEvent.setup();
    render(<App />);

    await clickGoalsTab(user);
    const proteinInput = screen.getByLabelText(/protein \(g\)/i);
    await user.clear(proteinInput);
    await user.type(proteinInput, '160');

    expect(proteinInput).toHaveValue(160);
  });

  it('keeps a goal field editable when cleared and normalizes on blur', async () => {
    const user = userEvent.setup();
    render(<App />);

    await clickGoalsTab(user);
    const caloriesInput = screen.getByLabelText(/calories \(kcal\)/i);
    await user.clear(caloriesInput);
    expect(caloriesInput).toHaveValue(null); // not snapped back to 0 mid-edit
    await user.type(caloriesInput, '1800');
    expect(caloriesInput).toHaveValue(1800);

    await user.clear(caloriesInput);
    await user.tab();
    expect(caloriesInput).toHaveValue(0);
  });

  it('clamps out-of-range goal values on blur', async () => {
    const user = userEvent.setup();
    render(<App />);

    await clickGoalsTab(user);
    const caloriesInput = screen.getByLabelText(/calories \(kcal\)/i);
    await user.clear(caloriesInput);
    await user.type(caloriesInput, '-25');
    await user.tab();
    expect(caloriesInput).toHaveValue(0);

    const targetWeight = screen.getByLabelText(/target weight \(kg\)/i);
    await user.clear(targetWeight);
    await user.type(targetWeight, '999');
    await user.tab();
    expect(targetWeight).toHaveValue(500);

    const workouts = screen.getByLabelText(/weekly workout goal/i);
    await user.clear(workouts);
    await user.type(workouts, '99');
    await user.tab();
    expect(workouts).toHaveValue(14);

    await user.clear(caloriesInput);
    await user.type(caloriesInput, '99999');
    await user.tab();
    expect(caloriesInput).toHaveValue(20000);

    const proteinInput = screen.getByLabelText(/protein \(g\)/i);
    await user.clear(proteinInput);
    await user.type(proteinInput, '5000');
    await user.tab();
    expect(proteinInput).toHaveValue(1000);

    const carbsInput = screen.getByLabelText(/carbs \(g\)/i);
    await user.clear(carbsInput);
    await user.type(carbsInput, '5000');
    await user.tab();
    expect(carbsInput).toHaveValue(2000);

    const fiberInput = screen.getByLabelText(/fiber \(g\)/i);
    await user.clear(fiberInput);
    await user.type(fiberInput, '999');
    await user.tab();
    expect(fiberInput).toHaveValue(300);
  });

  it('normalizes servings on blur and logs the displayed amount', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    const servingsInput = screen.getByLabelText(/servings/i);
    await user.clear(servingsInput);
    await user.tab();
    expect(servingsInput).toHaveValue(1);

    await user.clear(servingsInput);
    await user.type(servingsInput, '0');
    await user.tab();
    expect(servingsInput).toHaveValue(0.1);

    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(container.querySelector('.meal-servings')?.textContent).toMatch(/×\s*0\.1/);
    expect(container.querySelector('.log-totals')?.textContent).toMatch(/16\.5\s*kcal/);

    await user.clear(servingsInput);
    await user.type(servingsInput, '250');
    await user.tab();
    expect(servingsInput).toHaveValue(100);
  });

  it('persists goal changes across reloads', async () => {
    const user = userEvent.setup();
    const first = render(<App />);

    await clickGoalsTab(user);
    const caloriesInput = screen.getByLabelText(/calories \(kcal\)/i);
    await user.clear(caloriesInput);
    await user.type(caloriesInput, '1850');
    await user.tab();
    const targetWeight = screen.getByLabelText(/target weight \(kg\)/i);
    await user.clear(targetWeight);
    await user.type(targetWeight, '68.5');
    await user.tab();
    first.unmount();

    render(<App />);
    await clickGoalsTab(user);
    expect(screen.getByLabelText(/calories \(kcal\)/i)).toHaveValue(1850);
    expect(screen.getByLabelText(/target weight \(kg\)/i)).toHaveValue(68.5);

    const saved = savedActiveProfile();
    expect(saved.goals.calories).toBe(1850);
    expect(saved.goals.targetWeight).toBe(68.5);
  });

  it('keeps the food selection after adding so repeat logging is quick', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/search foods/i), 'banana');
    await user.click(screen.getByRole('button', { name: /add to day/i }));

    expect(screen.getByLabelText(/search foods/i)).toHaveValue('banana');
    expect(screen.getByLabelText(/food \(/i)).toHaveValue(within(screen.getByLabelText(/food \(/i)).getAllByRole('option').find((o) => /banana/i.test(o.textContent))?.value);
  });

  it('saves weight from the weight logger and shows a history entry', async () => {
    const user = userEvent.setup();
    render(<App />);

    await clickGoalsTab(user);
    const input = screen.getByLabelText(/today's weight \(kg\)/i);
    await user.clear(input);
    await user.type(input, '71.4');
    await user.click(screen.getByRole('button', { name: /save weight/i }));

    expect(screen.getByText('Weight saved for today.')).toBeInTheDocument();
    expect(screen.getAllByText('71.4 kg').length).toBeGreaterThan(0);
    expect(screen.getByText('Recent entries')).toBeInTheDocument();

    const saved = savedActiveProfile();
    expect(saved.goals.currentWeight).toBe(71.4);
    expect(saved.weightHistory).toContainEqual({ date: todayKey(), weight: 71.4 });
  });

  it('steps weight by 0.1 kg and validates empty or too-high weights', async () => {
    const user = userEvent.setup();
    render(<App />);

    await clickGoalsTab(user);
    const input = screen.getByLabelText(/today's weight \(kg\)/i);
    expect(input).toHaveValue('72.5');

    await user.click(screen.getByRole('button', { name: /increase weight by 0\.1 kg/i }));
    expect(input).toHaveValue('72.6');
    await user.click(screen.getByRole('button', { name: /decrease weight by 0\.1 kg/i }));
    expect(input).toHaveValue('72.5');

    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /increase weight by 0\.1 kg/i }));
    expect(input).toHaveValue('0.1');

    await user.clear(input);
    await user.click(screen.getByRole('button', { name: /save weight/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter your weight first/i);

    await user.type(input, '600');
    await user.click(screen.getByRole('button', { name: /save weight/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/500 kg or less/i);
  });

  it('edits the profile and recalculates BMI', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /edit profile/i }));
    const name = screen.getByLabelText(/your name/i);
    await user.clear(name);
    await user.type(name, 'Asha');
    const age = screen.getByLabelText(/age \(years\)/i);
    await user.clear(age);
    await user.type(age, '27');
    const height = screen.getByLabelText(/height \(cm\)/i);
    await user.clear(height);
    await user.type(height, '165');
    await user.click(screen.getByRole('button', { name: /save profile/i }));

    expect(screen.getByRole('heading', { name: /hi, asha/i })).toBeInTheDocument();
    expect(screen.getAllByText('26.6').length).toBeGreaterThan(0);
    const saved = savedActiveProfile();
    expect(saved.profile).toEqual({
      name: 'Asha',
      age: 27,
      heightCm: 165,
      setupComplete: true,
    });
  });

  it('validates profile edits and lets you cancel', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /edit profile/i }));
    const name = screen.getByLabelText(/your name/i);
    await user.clear(name);
    await user.click(screen.getByRole('button', { name: /save profile/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter your name/i);
    expect(screen.getByRole('button', { name: /save profile/i })).toBeInTheDocument();

    await user.type(name, 'Asha');
    const height = screen.getByLabelText(/height \(cm\)/i);
    await user.clear(height);
    await user.type(height, '30');
    await user.click(screen.getByRole('button', { name: /save profile/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/height between 50 and 250 cm/i);

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('button', { name: /save profile/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /hi, test user/i })).toBeInTheDocument();
  });

  it('restores the saved weight and history after a reload', async () => {
    const user = userEvent.setup();
    const first = render(<App />);

    await clickGoalsTab(user);
    const input = screen.getByLabelText(/today's weight \(kg\)/i);
    await user.clear(input);
    await user.type(input, '69.8');
    await user.click(screen.getByRole('button', { name: /save weight/i }));
    first.unmount();

    render(<App />);
    await clickGoalsTab(user);
    expect(screen.getByLabelText(/today's weight \(kg\)/i)).toHaveValue('69.8');
    expect(screen.getByText('Recent entries')).toBeInTheDocument();
    expect(screen.getAllByText('69.8 kg').length).toBeGreaterThan(0);
  });

  it('creates a custom food, logs it, and keeps built-in foods available', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: /create custom food/i }));
    await user.type(screen.getByLabelText(/food name/i), "Mom's veg curry");
    await user.clear(screen.getByLabelText(/serving \(optional\)/i));
    await user.type(screen.getByLabelText(/serving \(optional\)/i), '1 bowl (200 g)');
    await user.type(screen.getByLabelText(/calories \(kcal\)/i), '320');
    await user.type(screen.getByLabelText(/protein \(g\)/i), '14');
    await user.type(screen.getByLabelText(/carbs \(g\)/i), '38');
    await user.type(screen.getByLabelText(/fiber \(g\)/i), '6');
    await user.click(screen.getByRole('button', { name: /save food/i }));

    // New food is auto-selected in the preview with its macros.
    expect(screen.getByText("Mom's veg curry")).toBeInTheDocument();
    expect(screen.getByText(/per 1 bowl \(200 g\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete custom food/i })).toBeInTheDocument();

    // It can be logged just like a built-in food.
    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(container.querySelector('.panel-count')?.textContent).toMatch(/1\s+item/i);
    const list = screen.getByRole('list');
    expect(within(list).getByText(/mom's veg curry/i)).toBeInTheDocument();
    expect(container.querySelector('.log-totals')?.textContent).toMatch(/320\s*kcal/);

    // Saved for next time, with the macros intact.
    const saved = savedActiveProfile();
    expect(saved.customFoods).toHaveLength(1);
    expect(saved.customFoods[0]).toMatchObject({
      name: "Mom's veg curry",
      serving: '1 bowl (200 g)',
      calories: 320,
      protein: 14,
      carbs: 38,
      fiber: 6,
    });

    // Built-in options are still there.
    expect(within(screen.getByLabelText(/food \(/i)).getByRole('option', { name: /chicken breast/i })).toBeInTheDocument();
  });

  it('validates the custom food form', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /create custom food/i }));
    await user.click(screen.getByRole('button', { name: /save food/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/give your food a name/i);

    await user.type(screen.getByLabelText(/food name/i), 'Mystery snack');
    await user.click(screen.getByRole('button', { name: /save food/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least one calorie or macro/i);
    expect(savedActiveProfile().customFoods).toEqual([]);
  });

  it('persists custom foods across reloads, filters by Custom, and deletes them', async () => {
    const user = userEvent.setup();
    const first = render(<App />);

    await user.click(screen.getByRole('button', { name: /create custom food/i }));
    await user.type(screen.getByLabelText(/food name/i), 'Homemade smoothie');
    await user.type(screen.getByLabelText(/protein \(g\)/i), '20');
    await user.type(screen.getByLabelText(/carbs \(g\)/i), '30');
    await user.click(screen.getByRole('button', { name: /save food/i }));
    first.unmount();

    render(<App />);
    expect(within(screen.getByLabelText(/food \(/i)).getByRole('option', { name: /homemade smoothie/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/category/i), 'Custom');
    expect(within(screen.getByLabelText(/food \(/i)).getAllByRole('option')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /delete custom food/i }));
    expect(within(screen.getByLabelText(/food \(/i)).queryByRole('option', { name: /homemade smoothie/i })).not.toBeInTheDocument();
    expect(savedActiveProfile().customFoods).toEqual([]);
  });

  it('navigates to previous day', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('button', { name: /^today$/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /previous day/i }));
    expect(screen.getByText('Viewing')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^today$/i })).toBeEnabled();
  });

  it('keeps food logs separate for each day', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(container.querySelector('.panel-count')?.textContent).toMatch(/1\s+item/i);

    await user.click(screen.getByRole('button', { name: /previous day/i }));
    expect(screen.getByText('No foods logged yet')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(container.querySelector('.panel-count')?.textContent).toMatch(/1\s+item/i);
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /^today$/i }));
    expect(container.querySelector('.panel-count')?.textContent).toMatch(/1\s+item/i);
    expect(screen.getAllByText('Chicken Breast (cooked)').length).toBeGreaterThan(0);

    const saved = savedActiveProfile();
    expect(Object.keys(saved.logsByDate)).toHaveLength(2);
  });

  it('tracks workouts and notes, updates the weekly count, and persists across reloads', async () => {
    const user = userEvent.setup();
    const first = render(<App />);

    expect(screen.getByText('0/4 workouts')).toBeInTheDocument();
    await clickGoalsTab(user);
    const toggle = screen.getByRole('switch');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');

    await user.type(screen.getByLabelText(/workout note/i), 'Push day');
    expect(screen.getByText('1/4 workouts')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^dashboard$/i }));
    expect(screen.getByText(/Push day/)).toBeInTheDocument();

    first.unmount();
    render(<App />);
    expect(screen.getByText('1/4 workouts')).toBeInTheDocument();
    expect(screen.getByText(/Push day/)).toBeInTheDocument();

    const saved = savedActiveProfile();
    expect(saved.workoutLog[todayKey()]).toEqual({ done: true, note: 'Push day' });
  });

  it('replaces the same-day weight entry without duplicating it', async () => {
    const user = userEvent.setup();
    render(<App />);

    await clickGoalsTab(user);
    let input = screen.getByLabelText(/today's weight \(kg\)/i);
    await user.clear(input);
    await user.type(input, '70.1');
    await user.click(screen.getByRole('button', { name: /save weight/i }));

    input = screen.getByLabelText(/today's weight \(kg\)/i);
    await user.clear(input);
    await user.type(input, '70.4');
    await user.click(screen.getByRole('button', { name: /save weight/i }));

    const saved = savedActiveProfile();
    expect(saved.weightHistory).toEqual([{ date: todayKey(), weight: 70.4 }]);
    expect(saved.goals.currentWeight).toBe(70.4);
    expect(screen.getByText('Recent entries')).toBeInTheDocument();
    expect(screen.getAllByText('70.4 kg').length).toBeGreaterThan(0);
  });

  it('keeps already-logged meals after deleting their custom food', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /create custom food/i }));
    await user.type(screen.getByLabelText(/food name/i), 'Protein bar');
    await user.type(screen.getByLabelText(/calories \(kcal\)/i), '200');
    await user.type(screen.getByLabelText(/protein \(g\)/i), '20');
    await user.click(screen.getByRole('button', { name: /save food/i }));

    await user.click(screen.getByRole('button', { name: /add to day/i }));
    await user.click(screen.getByRole('button', { name: /delete custom food/i }));

    expect(screen.queryByRole('button', { name: /delete custom food/i })).not.toBeInTheDocument();
    expect(within(screen.getByRole('list')).getByText('Protein bar')).toBeInTheDocument();
    expect(screen.getAllByText(/200\s*kcal/).length).toBeGreaterThan(0);

    const saved = savedActiveProfile();
    expect(saved.customFoods).toEqual([]);
    expect(saved.logsByDate[todayKey()][0].name).toBe('Protein bar');
  });

  it('logs food by grams and scales every macro to the entered weight', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.type(screen.getByLabelText(/search foods/i), 'banana');
    await user.selectOptions(screen.getByLabelText(/amount unit/i), 'grams');

    const gramsInput = screen.getByLabelText(/grams \(g\)/i);
    expect(gramsInput).toHaveValue(118);
    expect(screen.getByText(/1 serving = 118 g/i)).toBeInTheDocument();

    await user.clear(gramsInput);
    await user.type(gramsInput, '150');
    const preview = container.querySelector('.food-preview');
    expect(preview).toHaveTextContent(/per 1 medium \(118 g\) · for 150 g/i);
    expect(preview).toHaveTextContent(/133\.5\s*kcal/i);
    expect(preview).toHaveTextContent(/1\.7\s*g protein/i);
    expect(preview).toHaveTextContent(/34\.3\s*g carbs/i);
    expect(preview).toHaveTextContent(/3\.9\s*g fiber/i);

    await user.click(screen.getByRole('button', { name: /add to day/i }));

    expect(container.querySelector('.meal-servings')?.textContent).toMatch(/150\s*g/);
    expect(container.querySelector('.log-totals')?.textContent).toMatch(/133\.5\s*kcal/);
    const entry = savedActiveProfile().logsByDate[todayKey()][0];
    expect(entry).toMatchObject({
      name: 'Banana',
      grams: 150,
      servings: 1.2712,
    });

    // Stays in grams mode with the default serving weight ready for another entry.
    expect(screen.getByLabelText(/grams \(g\)/i)).toHaveValue(118);
  });

  it('validates grams and clamps tiny values on blur', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/search foods/i), 'banana');
    await user.selectOptions(screen.getByLabelText(/amount unit/i), 'grams');
    const gramsInput = screen.getByLabelText(/grams \(g\)/i);

    await user.clear(gramsInput);
    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter grams first/i);
    expect(savedActiveProfile().logsByDate[todayKey()]).toBeUndefined();

    await user.type(gramsInput, '5001');
    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/5000 g or less/i);

    await user.clear(gramsInput);
    await user.type(gramsInput, '0.01');
    await user.tab();
    expect(gramsInput).toHaveValue(0.1);
  });

  it('supports gram logging for custom foods with a serving weight', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: /create custom food/i }));
    await user.type(screen.getByLabelText(/food name/i), 'Chia pudding');
    await user.clear(screen.getByLabelText(/serving \(optional\)/i));
    await user.type(screen.getByLabelText(/serving \(optional\)/i), '1 bowl');
    await user.type(screen.getByLabelText(/serving weight \(g\)/i), '100');
    await user.type(screen.getByLabelText(/calories \(kcal\)/i), '180');
    await user.type(screen.getByLabelText(/protein \(g\)/i), '10');
    await user.type(screen.getByLabelText(/carbs \(g\)/i), '20');
    await user.type(screen.getByLabelText(/fiber \(g\)/i), '8');
    await user.click(screen.getByRole('button', { name: /save food/i }));

    expect(savedActiveProfile().customFoods[0].grams).toBe(100);

    await user.selectOptions(screen.getByLabelText(/amount unit/i), 'grams');
    const gramsInput = screen.getByLabelText(/grams \(g\)/i);
    expect(gramsInput).toHaveValue(100);
    await user.clear(gramsInput);
    await user.type(gramsInput, '250');

    const preview = container.querySelector('.food-preview');
    expect(preview).toHaveTextContent(/per 1 bowl \(100 g\) · for 250 g/i);
    expect(preview).toHaveTextContent(/450\s*kcal/i);
    expect(preview).toHaveTextContent(/25\s*g protein/i);

    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(container.querySelector('.log-totals')?.textContent).toMatch(/450\s*kcal/);
    expect(container.querySelector('.meal-servings')?.textContent).toMatch(/250\s*g/);

    const entry = savedActiveProfile().logsByDate[todayKey()][0];
    expect(entry).toMatchObject({
      name: 'Chia pudding',
      grams: 250,
      servings: 2.5,
      protein: 10,
      fiber: 8,
    });
  });

  it('validates custom food serving weight and disables grams when it is missing', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /create custom food/i }));
    await user.type(screen.getByLabelText(/food name/i), 'Mystery bites');
    await user.type(screen.getByLabelText(/serving weight \(g\)/i), '5001');
    await user.type(screen.getByLabelText(/calories \(kcal\)/i), '120');
    await user.click(screen.getByRole('button', { name: /save food/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/serving weight between 0\.1 and 5000 g/i);
    expect(savedActiveProfile().customFoods).toEqual([]);

    await user.clear(screen.getByLabelText(/serving weight \(g\)/i));
    await user.click(screen.getByRole('button', { name: /save food/i }));
    const unit = screen.getByLabelText(/amount unit/i);
    expect(unit).toHaveValue('servings');
    expect(within(unit).getByRole('option', { name: /grams/i })).toBeDisabled();
  });

  it('falls back to servings after selecting a food without a serving weight', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Create a custom food with no serving weight.
    await user.click(screen.getByRole('button', { name: /create custom food/i }));
    await user.type(screen.getByLabelText(/food name/i), 'Mystery bites');
    await user.type(screen.getByLabelText(/calories \(kcal\)/i), '120');
    await user.click(screen.getByRole('button', { name: /save food/i }));

    // Switch to another food that does support grams, then back to the custom food.
    await user.selectOptions(screen.getByLabelText(/category/i), 'Fruit');
    await user.selectOptions(screen.getByLabelText(/food \(/i), 'banana');
    await user.selectOptions(screen.getByLabelText(/amount unit/i), 'grams');
    expect(screen.getByLabelText(/grams \(g\)/i)).toHaveValue(118);

    await user.selectOptions(screen.getByLabelText(/category/i), 'Custom');
    expect(screen.getByLabelText(/amount unit/i)).toHaveValue('servings');
    expect(screen.getByLabelText(/servings/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/category/i), 'Fruit');
    await user.selectOptions(screen.getByLabelText(/food \(/i), 'banana');
    expect(screen.getByLabelText(/amount unit/i)).toHaveValue('servings');
    expect(screen.getByLabelText(/servings/i)).toBeInTheDocument();
  });
});

describe('first-run profile onboarding', () => {
  it('collects name, age, height, and weight, then shows a personalized health snapshot', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: /tell us about you/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /your daily dashboard/i })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/your name/i), 'Asha');
    await user.type(screen.getByLabelText(/age \(years\)/i), '27');
    await user.type(screen.getByLabelText(/height \(cm\)/i), '165');
    await user.type(screen.getByLabelText(/current weight \(kg\)/i), '62.5');

    expect(screen.getByText('23.0')).toBeInTheDocument();
    expect(screen.getByText('Healthy')).toBeInTheDocument();
    expect(screen.getByText('50.4–67.8 kg')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(screen.getByRole('heading', { name: /your daily dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /hi, asha/i })).toBeInTheDocument();
    expect(screen.getByText('Welcome, Asha! Your health profile is ready.')).toBeInTheDocument();
    expect(screen.getAllByText('23.0').length).toBeGreaterThan(0);
    expect(screen.getAllByText('50.4–67.8 kg').length).toBeGreaterThan(0);

    const saved = savedActiveProfile();
    expect(saved.profile).toEqual({
      name: 'Asha',
      age: 27,
      heightCm: 165,
      setupComplete: true,
    });
    expect(saved.goals.currentWeight).toBe(62.5);
    expect(saved.goals.targetWeight).toBe(62.5);
    expect(saved.weightHistory).toContainEqual({ date: todayKey(), weight: 62.5 });
  });

  it('validates the profile fields before starting', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /start tracking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter your name/i);

    await user.type(screen.getByLabelText(/your name/i), 'Asha');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/age between 2 and 120/i);

    await user.type(screen.getByLabelText(/age \(years\)/i), '27');
    await user.type(screen.getByLabelText(/height \(cm\)/i), '20');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/height between 50 and 250 cm/i);

    const height = screen.getByLabelText(/height \(cm\)/i);
    await user.clear(height);
    await user.type(height, '165');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/weight in kg/i);

    await user.type(screen.getByLabelText(/current weight \(kg\)/i), '600');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/weight in kg/i);

    const saved = savedActiveProfile();
    expect(saved.profile.setupComplete).toBe(false);
  });

  it('shows the adult-guidelines note for minors and persists onboarding across reloads', async () => {
    const user = userEvent.setup();
    const first = render(<App />);

    await user.type(screen.getByLabelText(/your name/i), 'Kabir');
    await user.type(screen.getByLabelText(/age \(years\)/i), '16');
    await user.type(screen.getByLabelText(/height \(cm\)/i), '165');
    await user.type(screen.getByLabelText(/current weight \(kg\)/i), '60');
    expect(screen.getByText(/BMI categories here use adult guidelines/i)).toBeInTheDocument();
    expect(screen.getByText('Healthy')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /start tracking/i }));
    expect(screen.getByRole('heading', { name: /hi, kabir/i })).toBeInTheDocument();
    first.unmount();

    render(<App />);
    expect(screen.getByRole('heading', { name: /your daily dashboard/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /tell us about you/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /hi, kabir/i })).toBeInTheDocument();
    expect(screen.getByText(/For under-18 health tracking, check with a clinician/i)).toBeInTheDocument();
  });

  it('keeps existing logs, custom foods, and targets when setting up an older profile', async () => {
    const user = userEvent.setup();
    const oldState = getDefaultState();
    oldState.goals.targetWeight = 64;
    oldState.customFoods = [
      { id: 'custom-1', name: 'Old smoothie', serving: '1 glass', calories: 180, protein: 12, carbs: 20, fiber: 2, category: 'Custom', custom: true },
    ];
    oldState.logsByDate['2025-01-01'] = [
      { id: 'entry-1', foodId: 'custom-1', name: 'Old smoothie', serving: '1 glass', calories: 180, protein: 12, carbs: 20, fiber: 2, servings: 1, time: '08:00' },
    ];
    oldState.weightHistory = [{ date: '2025-01-01', weight: 75 }];
    localStorage.setItem('nutritrack_v1', JSON.stringify(oldState));

    render(<App />);
    expect(screen.getByRole('heading', { name: /tell us about you/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/your name/i), 'Asha');
    await user.type(screen.getByLabelText(/age \(years\)/i), '27');
    await user.type(screen.getByLabelText(/height \(cm\)/i), '165');
    await user.type(screen.getByLabelText(/current weight \(kg\)/i), '62.5');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(screen.getByRole('heading', { name: /your daily dashboard/i })).toBeInTheDocument();
    const saved = savedActiveProfile();
    expect(saved.profile).toEqual({ name: 'Asha', age: 27, heightCm: 165, setupComplete: true });
    expect(saved.customFoods.map((f) => f.name)).toEqual(['Old smoothie']);
    expect(saved.logsByDate['2025-01-01']).toHaveLength(1);
    expect(saved.weightHistory).toEqual([
      { date: '2025-01-01', weight: 75 },
      { date: todayKey(), weight: 62.5 },
    ]);
    expect(saved.goals.currentWeight).toBe(62.5);
    expect(saved.goals.targetWeight).toBe(64);
  });

  it('does not show a BMI preview for out-of-range height or weight', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.type(screen.getByLabelText(/age \(years\)/i), '16');
    await user.type(screen.getByLabelText(/height \(cm\)/i), '300');
    await user.type(screen.getByLabelText(/current weight \(kg\)/i), '600');

    const preview = container.querySelector('.onboarding-preview');
    expect(preview).toHaveTextContent('Enter your height and weight to preview your BMI and healthy weight range.');
    expect(preview.querySelectorAll('.onboarding-preview-item')).toHaveLength(0);
    expect(screen.queryByText(/adult guidelines/i)).not.toBeInTheDocument();

    const height = screen.getByLabelText(/height \(cm\)/i);
    await user.clear(height);
    await user.type(height, '165');
    const weight = screen.getByLabelText(/current weight \(kg\)/i);
    await user.clear(weight);
    await user.type(weight, '60');

    expect(preview).toHaveTextContent(/your bmi/i);
    expect(preview).toHaveTextContent('22.0');
    expect(preview).toHaveTextContent('50.4–67.8 kg');
    expect(screen.getByText(/BMI categories here use adult guidelines/i)).toBeInTheDocument();
  });
});

describe('profile switching', () => {
  beforeEach(() => {
    seedProfile();
  });

  it('adds a profile, keeps data separate, and switches between profiles across reloads', async () => {
    const user = userEvent.setup();
    const first = render(<App />);

    // Give the seeded profile a meal.
    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(within(screen.getByRole('list')).getByText('Chicken Breast (cooked)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /current profile: test user/i }));
    expect(screen.getByRole('menuitemradio', { name: /test user/i })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('menuitem', { name: /add profile/i }));

    // New profile onboarding can be cancelled back to the existing profile.
    expect(screen.getByRole('heading', { name: /tell us about you/i })).toBeInTheDocument();
    expect(screen.getByText('New profile')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back to test user/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/your name/i), 'Asha');
    await user.type(screen.getByLabelText(/age \(years\)/i), '27');
    await user.type(screen.getByLabelText(/height \(cm\)/i), '165');
    await user.type(screen.getByLabelText(/current weight \(kg\)/i), '62.5');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(screen.getByRole('heading', { name: /hi, asha/i })).toBeInTheDocument();
    expect(screen.getByText('No foods logged yet')).toBeInTheDocument();
    expect(screen.getAllByText('62.5 kg').length).toBeGreaterThan(0);

    let app = savedApp();
    expect(app.profiles).toHaveLength(2);
    const asha = app.profiles.find((p) => p.profile.name === 'Asha');
    expect(app.activeProfileId).toBe(asha.id);
    expect(asha.logsByDate[todayKey()]).toBeUndefined();

    // Log a different food for Asha.
    await user.type(screen.getByLabelText(/search foods/i), 'banana');
    await user.click(screen.getByRole('button', { name: /add to day/i }));
    expect(within(screen.getByRole('list')).getByText('Banana')).toBeInTheDocument();

    // Switch back to the seeded profile; its own log is still there.
    await user.click(screen.getByRole('button', { name: /current profile: asha/i }));
    await user.click(screen.getByRole('menuitemradio', { name: /test user/i }));
    expect(screen.getByRole('heading', { name: /hi, test user/i })).toBeInTheDocument();
    expect(within(screen.getByRole('list')).getByText('Chicken Breast (cooked)')).toBeInTheDocument();
    expect(screen.queryByText('Banana')).not.toBeInTheDocument();
    expect(screen.getAllByText('72.5 kg').length).toBeGreaterThan(0);

    // And Asha's data survived the switch.
    await user.click(screen.getByRole('button', { name: /current profile: test user/i }));
    await user.click(screen.getByRole('menuitemradio', { name: /asha/i }));
    expect(screen.getByRole('heading', { name: /hi, asha/i })).toBeInTheDocument();
    expect(within(screen.getByRole('list')).getByText('Banana')).toBeInTheDocument();
    expect(within(screen.getByRole('list')).queryByText('Chicken Breast (cooked)')).not.toBeInTheDocument();

    first.unmount();
    render(<App />);
    expect(screen.getByRole('heading', { name: /hi, asha/i })).toBeInTheDocument();
    expect(within(screen.getByRole('list')).getByText('Banana')).toBeInTheDocument();

    app = savedApp();
    expect(app.profiles).toHaveLength(2);
    expect(app.profiles.map((p) => p.profile.name)).toEqual(['Test User', 'Asha']);
    expect(app.activeProfileId).toBe(asha.id);
  });

  it('cancels a new profile setup, removes the unfinished profile, and returns to the previous one', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /current profile: test user/i }));
    await user.click(screen.getByRole('menuitem', { name: /add profile/i }));
    expect(screen.getByRole('heading', { name: /tell us about you/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to test user/i }));

    expect(screen.getByRole('heading', { name: /hi, test user/i })).toBeInTheDocument();
    const app = savedApp();
    expect(app.profiles).toHaveLength(1);
    expect(app.profiles[0].profile.name).toBe('Test User');
    expect(app.activeProfileId).toBe(app.profiles[0].id);
  });

  it('keeps the new profile even if setup is left incomplete and reopened', async () => {
    const user = userEvent.setup();
    const first = render(<App />);

    await user.click(screen.getByRole('button', { name: /current profile: test user/i }));
    await user.click(screen.getByRole('menuitem', { name: /add profile/i }));
    await user.type(screen.getByLabelText(/your name/i), 'Kabir');
    first.unmount();

    // Reloading while the new profile is unfinished resumes its setup and offers a way back.
    render(<App />);
    expect(screen.getByRole('heading', { name: /tell us about you/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back to test user/i })).toBeInTheDocument();
    expect(savedApp().profiles).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /back to test user/i }));
    expect(screen.getByRole('heading', { name: /hi, test user/i })).toBeInTheDocument();
    expect(savedApp().profiles).toHaveLength(1);
  });
});
