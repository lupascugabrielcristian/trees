import assert from 'node:assert/strict';
import test from 'node:test';
import { validateTasks } from '../src/validate.js';

const daily = { id: 'read', name: 'Read 10 pages', type: 'daily', start: '2026-12-01', marks: [] };
const goal = { id: 'learn', name: 'Learn to cook', type: 'goal', start: '2026-12-01', target: 7, marks: ['2026-12-01', '2026-12-02'] };
const repeat = { id: 'stretch', name: 'Morning stretch', type: 'repeat', start: '2026-12-01', end: '2026-12-07', marks: [] };

test('accepts a valid task list and normalizes optional fields', () => {
  const tasks = validateTasks([daily, goal, { ...repeat, spot: 3, spots: [1, 2], example: true }]);
  assert.equal(tasks.length, 3);
  assert.equal(tasks[0].example, false);
  assert.equal(tasks[2].spot, 3);
  assert.deepEqual(tasks[2].spots, [1, 2]);
});

test('rejects a non-array payload', () => {
  assert.throws(() => validateTasks(null), /not contain a valid Grove task list/);
  assert.throws(() => validateTasks({}), /not contain a valid Grove task list/);
});

test('rejects duplicate or malformed task ids', () => {
  assert.throws(() => validateTasks([daily, { ...daily }]), /invalid/);
  assert.throws(() => validateTasks([{ ...daily, id: 'Bad ID!' }]), /invalid/);
});

test('rejects invalid schedules', () => {
  assert.throws(() => validateTasks([{ ...goal, target: 1 }]), /invalid/);
  assert.throws(() => validateTasks([{ ...repeat, end: '2026-11-30' }]), /invalid/);
  assert.throws(() => validateTasks([{ ...daily, marks: ['2026-12-02'] }]), /invalid/);
  assert.throws(() => validateTasks([{ ...goal, marks: ['2026-11-30'] }]), /invalid/);
});

test('rejects marks that are out of bounds or duplicated', () => {
  assert.throws(() => validateTasks([{ ...goal, marks: ['2026-12-01', '2026-12-01'] }]), /invalid/);
  assert.throws(() => validateTasks([{ ...repeat, marks: ['2026-12-09'] }]), /invalid/);
});
