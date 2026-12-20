import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { getDefaultState, todayKey } from './lib/storage.js';

beforeEach(() => {
  localStorage.clear();
});

function seedProfile() {
  const state = getDefaultState();
  state.profile = { name: 'Test User', age: 28, heightCm: 172, setupComplete: true };
  state.goals.currentWeight = 72.5;
  localStorage.setItem('nutritrack_v1', JSON.stringify(state));
}

function clickGoalsTab(user) {
  // There is a nav tab and also an inline link with the same name in the macro note.
  const matches = screen.getAllByRole('button', { name: /goals\s*&\s*body/i });
  return user.click(matches[0]);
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
    expect(within(select).getByRole('option', { name: /banana/i })).toBeInTheDocument();
    expect(within(select).queryByRole('option', { name: /chicken breast/i })).not.toBeInTheDocument();
  });

  it('switches to goals tab and shows goals controls', async () => {
    const user = userEvent.setup();
    render(<App />);

    await clickGoalsTab(user);
    expect(screen.getByRole('heading', { name: /^goals$/i, level: 2 })).toBeInTheDocument();
    expect(screen.getByLabelText(/calories \(kcal\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/protein \(g\)/i)).toBeInTheDocument();
    expect(screen.getByText('Current weight')).toBeInTheDocument();
    expect(screen.getByLabelText(/target weight/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/today's weight \(kg\)/i)).toHaveValue('72.5');
    expect(screen.getByRole('button', { name: /save weight/i })).toBeInTheDocument();
    expect(screen.getAllByText('72.5 kg').length).toBeGreaterThan(0);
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

    const saved = JSON.parse(localStorage.getItem('nutritrack_v1'));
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
    const saved = JSON.parse(localStorage.getItem('nutritrack_v1'));
    expect(saved.profile).toEqual({
      name: 'Asha',
      age: 27,
      heightCm: 165,
      setupComplete: true,
    });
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
    const saved = JSON.parse(localStorage.getItem('nutritrack_v1'));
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
    expect(JSON.parse(localStorage.getItem('nutritrack_v1')).customFoods).toEqual([]);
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
    expect(JSON.parse(localStorage.getItem('nutritrack_v1')).customFoods).toEqual([]);
  });

  it('navigates to previous day', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('button', { name: /^today$/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /previous day/i }));
    expect(screen.getByText('Viewing')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^today$/i })).toBeEnabled();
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

    const saved = JSON.parse(localStorage.getItem('nutritrack_v1'));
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
    await user.type(screen.getByLabelText(/height \(cm\)/i), '165');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/weight in kg/i);

    const saved = JSON.parse(localStorage.getItem('nutritrack_v1'));
    expect(saved.profile.setupComplete).toBe(false);
  });
});
