import assert from 'node:assert/strict';
import test from 'node:test';
import { dayGap, inDay, isComplete, shiftDay, streakFor, tasksForDay, toggleMark, treesFor } from '../src/tasks.js';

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

test('unfinished daily tasks from earlier days appear as dry trees', () => {
  const task = { id: 'study', type: 'daily', start: first, marks: [], spots: [4] };
  assert.deepEqual(treesFor([task], first), []);
  assert.deepEqual(treesFor([task], second), [{ key: 'study:2026-12-01', type: 'daily', progress: 1, dry: true, spot: 4 }]);
  task.marks.push(first);
  assert.deepEqual(treesFor([task], second), [{ key: 'study:2026-12-01', type: 'daily', progress: 1, spot: 4 }]);
});

test('dry trees only apply to overdue daily tasks', () => {
  const future = { id: 'future', type: 'daily', start: third, marks: [] };
  const repeat = { id: 'repeat', type: 'repeat', start: first, end: third, marks: [] };
  const goal = { id: 'goal', type: 'goal', start: first, target: 2, marks: [] };
  assert.deepEqual(treesFor([future, repeat, goal], second), []);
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

test('today’s open tasks put goals first, then repeats, then daily tasks', () => {
  const daily = { id: 'daily', type: 'daily', start: second, marks: [] };
  const repeat = { id: 'repeat', type: 'repeat', start: first, end: third, marks: [first] };
  const goal = { id: 'goal', type: 'goal', start: first, target: 3, marks: [first] };
  const nextDaily = { ...daily, id: 'next-daily' };
  const doneDaily = { ...daily, id: 'done-daily', marks: [second] };
  const doneGoal = { ...goal, id: 'done-goal', marks: [second] };
  const offDay = { ...daily, id: 'off-day', start: third };
  const tasks = [daily, doneDaily, repeat, nextDaily, goal, doneGoal, offDay];

  assert.deepEqual(tasksForDay(tasks, second, second), {
    open: [goal, repeat, daily, nextDaily],
    complete: [doneDaily, doneGoal],
  });
  assert.deepEqual(tasksForDay(tasks, second, third), {
    open: [daily, repeat, nextDaily, goal],
    complete: [doneDaily, doneGoal],
  });
});
