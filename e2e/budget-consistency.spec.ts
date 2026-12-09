import { test, expect } from '@playwright/test';
import { totalPlannedExpenses, plannedLeftover } from '../src/lib/budgetMath';
import { calculatePayoffPlan, compareStrategies } from '../src/lib/debtCalculations';

test('planned expenses count only expense lines, not income lines', () => {
  const lines = [
    { amount: 5000, is_income: true },
    { amount: 4000, is_income: false },
    { amount: 594, is_income: false },
  ];
  expect(totalPlannedExpenses(lines)).toBe(4594);
  expect(plannedLeftover(5000, lines)).toBe(406);
});

test('tied strategies get the tie coach message, not an optimal-path claim', () => {
  const debts = [{ id: 'a', name: 'A', balance: 1000, apr: 10, min: 100, type: 'card' }];
  const result = compareStrategies(debts, 0, 'Snowball');
  expect(result.monthsSaved).toBe(0);
  expect(result.coachMessage).toContain('finish at the same time');
  expect(result.coachMessage).not.toContain('stick to');
});

test('Snowball coach explains interest savings without claiming an earlier finish on tied months', () => {
  const debts = [
    { id: 'a', name: 'A', balance: 300, apr: 5, min: 25, type: 'card' },
    { id: 'b', name: 'B', balance: 500, apr: 10, min: 50, type: 'card' },
  ];
  const result = compareStrategies(debts, 100, 'Snowball');
  expect(result.interestSaved).toBeGreaterThanOrEqual(1);
  expect(result.monthsSaved).toBe(0);
  expect(result.coachMessage).toBe("You're on Snowball. Switching to Avalanche would save about $3 in interest. Snowball's quick wins are a good reason to stay if they keep you going.");
  expect(result.coachMessage).not.toContain('stick to');
});

test('Snowball coach includes earlier payoff when Avalanche also saves months', () => {
  const debts = [
    { id: 'a', name: 'A', balance: 300, apr: 5, min: 25, type: 'card' },
    { id: 'b', name: 'B', balance: 2000, apr: 30, min: 50, type: 'card' },
  ];
  const result = compareStrategies(debts, 100, 'Snowball');
  expect(result.interestSaved).toBeGreaterThanOrEqual(1);
  expect(result.monthsSaved).toBe(1);
  expect(result.coachMessage).toBe("You're on Snowball. Switching to Avalanche would save about $40 in interest and finish 1 month sooner. Snowball's quick wins are a good reason to stay if they keep you going.");
  expect(result.coachMessage).not.toContain('stick to');
});

test('Snowball coach mentions only the earlier finish when interest savings are below $1', () => {
  const debts = [
    { id: 'a', name: 'A', balance: 3, apr: 5, min: 0.25, type: 'card' },
    { id: 'b', name: 'B', balance: 20, apr: 30, min: 0.5, type: 'card' },
  ];
  const result = compareStrategies(debts, 1, 'Snowball');
  expect(result.interestSaved).toBeLessThan(1);
  expect(result.monthsSaved).toBe(1);
  expect(result.coachMessage).toBe("You're on Snowball. Switching to Avalanche would finish 1 month sooner. Snowball's quick wins are a good reason to stay if they keep you going.");
  expect(result.coachMessage).not.toContain('stick to');
});

test('Avalanche coach names the selected plan rather than suggesting a switch', () => {
  const debts = [{ id: 'a', name: 'A', balance: 1000, apr: 10, min: 100, type: 'card' }];
  const result = compareStrategies(debts, 0, 'Avalanche');
  expect(result.coachMessage).toBe("You're on Avalanche, the order that pays the least interest. Keep going, you've got this!");
  expect(result.coachMessage).not.toContain('stick to');
});

test('a $0 debt does not change the month count of the payoff plan', () => {
  const debts = [
    { id: 'a', name: 'A', balance: 3000, apr: 18, min: 90, type: 'card' },
    { id: 'z', name: 'New Credit Card', balance: 0, apr: 0, min: 50, type: 'card' },
  ];
  const withBlank = calculatePayoffPlan(debts, 0, 'Snowball').months;
  const withoutBlank = calculatePayoffPlan([debts[0]], 0, 'Snowball').months;
  expect(withBlank).toBe(withoutBlank);
});
