export const TYPES = {
  daily: { label: 'Daily task' },
  goal: { label: 'Goal' },
  repeat: { label: 'Repeat' },
};

export function dateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function dateOf(key) {
  return new Date(`${key}T12:00:00`);
}

export function shiftDay(key, amount) {
  const date = dateOf(key);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}

export function dayGap(first, last) {
  return Math.round((Date.parse(last) - Date.parse(first)) / 86400000);
}

export function isComplete(task, day) {
  return task.marks.includes(day) || (task.type === 'goal' && task.marks.filter(mark => mark <= day).length >= task.target);
}

export function inDay(task, day) {
  if (task.type === 'daily') return task.start === day;
  if (task.type === 'repeat') return task.start <= day && day <= task.end;
  return task.start <= day && (task.marks.includes(day) || task.marks.filter(mark => mark < day).length < task.target);
}

const taskPriority = { goal: 0, repeat: 1, daily: 2 };

export function tasksForDay(tasks, day, today) {
  const open = [];
  const complete = [];
  for (const task of tasks) {
    if (!inDay(task, day)) continue;
    (isComplete(task, day) ? complete : open).push(task);
  }
  if (day === today) open.sort((a, b) => taskPriority[a.type] - taskPriority[b.type]);
  return { open, complete };
}

export function treesFor(tasks, today) {
  return tasks.flatMap(task => {
    if (task.type === 'daily' && task.start < today && !task.marks.includes(task.start)) {
      return [{ key: `${task.id}:${task.start}`, type: task.type, progress: 1, dry: true, spot: task.spots?.[0] }];
    }
    if (!task.marks.length) return [];
    if (task.type === 'goal') return [{ key: task.id, type: task.type, progress: Math.min(1, task.marks.length / task.target), spot: task.spot }];
    return task.marks.map((day, index) => ({ key: `${task.id}:${day}`, type: task.type, progress: 1, spot: task.spots?.[index] }));
  });
}

export function streakFor(tasks, today) {
  const marks = new Set(tasks.flatMap(task => task.marks));
  let day = marks.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (marks.has(day)) {
    streak++;
    day = shiftDay(day, -1);
  }
  return streak;
}

function starterTasks(today) {
  const day = offset => shiftDay(today, offset);
  return [
    { id: 'read', name: 'Read 10 pages', type: 'daily', start: today, marks: [] },
    { id: 'portfolio', name: 'Build my portfolio', type: 'goal', start: day(-6), target: 7, marks: [-3, -2, -1].map(day), spot: 0 },
    { id: 'plants', name: 'Water the plants', type: 'repeat', start: day(-3), end: day(10), marks: [-3, -1].map(day), spots: [1, 2] },
    { id: 'walk', name: 'Take a 20-minute walk', type: 'daily', start: today, marks: [today], spots: [3] },
    { id: 'stretch', name: 'Morning stretch', type: 'repeat', start: day(-2), end: day(4), marks: [-2, -1, 0].map(day), spots: [4, 5, 6] },
    { id: 'desk', name: 'Tidy up my desk', type: 'daily', start: day(-1), marks: [day(-1)], spots: [7] },
    { id: 'walk-old', name: 'Take a walk', type: 'daily', start: day(-2), marks: [day(-2)], spots: [8] },
    { id: 'mail', name: 'Clear my inbox', type: 'daily', start: day(-3), marks: [day(-3)], spots: [9] },
    { id: 'library', name: 'Return library books', type: 'daily', start: day(-4), marks: [day(-4)], spots: [10] },
    { id: 'sketch', name: 'A week of sketching', type: 'goal', start: day(-11), target: 5, marks: [-11, -10, -9, -8, -7].map(day), spot: 11 },
  ];
}

const STORAGE_KEY = 'grove-tasks-v1';
export function loadTasks(today) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch { /* Storage can be unavailable in private contexts. */ }
  const initial = starterTasks(today).map(task => ({ ...task, example: true }));
  saveTasks(initial);
  return initial;
}

export function saveTasks(tasks) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
  catch { /* Keep the in-memory garden usable without storage. */ }
}

export function toggleMark(task, day) {
  if (task.marks.includes(day)) {
    const index = task.marks.indexOf(day);
    task.marks.splice(index, 1);
    task.spots?.splice(index, 1);
  } else if (inDay(task, day) && (task.type !== 'goal' || task.marks.length < task.target)) {
    task.marks.push(day);
    task.spots?.push(null);
  }
}
