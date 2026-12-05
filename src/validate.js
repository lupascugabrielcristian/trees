const date = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const spot = value => value == null || Number.isInteger(value) && value >= 0 && value < 12;

export function validateTasks(tasks) {
  if (!Array.isArray(tasks)) throw new Error('This file does not contain a valid Grove task list.');
  const ids = new Set();
  return tasks.map(task => {
    if (!task || typeof task.id !== 'string' || !/^[a-z0-9-]{1,90}$/i.test(task.id) || ids.has(task.id) || typeof task.name !== 'string' || !task.name.trim() || task.name.length > 85 || !['daily', 'goal', 'repeat'].includes(task.type) || !date(task.start) || !Array.isArray(task.marks) || new Set(task.marks).size !== task.marks.length || !spot(task.spot) || (task.spots != null && (!Array.isArray(task.spots) || !task.spots.every(spot)))) throw new Error('A task in this grove is invalid.');
    const { id, name, type, start, end, target, marks } = task;
    if (type === 'goal' && (!Number.isInteger(target) || target < 2 || target > 365 || marks.length > target) || type === 'repeat' && (!date(end) || end < start) || marks.some(day => !date(day) || day < start || type === 'daily' && day !== start || type === 'repeat' && day > end)) throw new Error('A task schedule in this grove is invalid.');
    ids.add(id);
    return { id, name, type, start, end: type === 'repeat' ? end : undefined, target: type === 'goal' ? target : undefined, marks, spot: task.spot ?? undefined, spots: task.spots ?? undefined, example: Boolean(task.example) };
  });
}
