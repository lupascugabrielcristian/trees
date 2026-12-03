import assert from 'node:assert/strict';
import test from 'node:test';
import { dayGap, inDay, isComplete, shiftDay, streakFor, toggleMark, treesFor } from '../src/tasks.js';

const first = '2026-12-01';
const second = shiftDay(first, 1);
const third = shiftDay(first, 2);

test('daily tasks plant one pine and undo removes it', () => {
  const task = { id: 'study', type: 'daily', start: first, marks: [] };
  toggleMark(task, second);
  assert.equal(treesFor([task]).length, 0);
  toggleMark(task, first);
  assert.equal(treesFor([task])[0].type, 'daily');
  toggleMark(task, first);
  assert.equal(treesFor([task]).length, 0);
});

test('goals grow the same tree and stop accepting new marks at the target', () => {
  const task = { id: 'learn', type: 'goal', start: first, target: 2, marks: [] };
  toggleMark(task, first);
  assert.equal(treesFor([task])[0].progress, 0.5);
  toggleMark(task, third);
  toggleMark(task, second);
  assert.deepEqual(treesFor([task]), [{ key: 'learn', type: 'goal', progress: 1, spot: undefined }]);
  assert.equal(isComplete(task, third), true);
  assert.equal(inDay(task, shiftDay(third, 1)), false);
  assert.deepEqual(task.marks, [first, third]);
});

test('repeat tasks plant distinct trees within the inclusive schedule', () => {
  const task = { id: 'stretch', type: 'repeat', start: first, end: third, marks: [] };
  for (const day of [first, second, third, shiftDay(third, 1)]) toggleMark(task, day);
  const keys = new Set(treesFor([task]).map(tree => tree.key));
  assert.equal(keys.size, 3);
  assert.equal(streakFor([task], third), 3);
  assert.equal(streakFor([task], shiftDay(third, 2)), 0);
  assert.equal(dayGap('2026-12-31', shiftDay('2026-12-31', 1)), 1);
});
