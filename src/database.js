import { DEFAULT_REGION, isRegion } from './regions.js';
import { validateTasks } from './validate.js';

const DB_NAME = 'grove';
const DB_VERSION = 1;
const STORE = 'state';

let dbPromise;
function openDB() {
  return dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { dbPromise = undefined; reject(request.error); };
    request.onblocked = () => { dbPromise = undefined; reject(new Error('The Grove database is blocked by another tab.')); };
  });
}

function requestDone(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('The Grove database could not be updated.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('The Grove database could not be updated.'));
  });
}

async function get(key) {
  const db = await openDB();
  const result = await requestDone(db.transaction(STORE, 'readonly').objectStore(STORE).get(key));
  return result?.value;
}

async function set(key, value) {
  const db = await openDB();
  const transaction = db.transaction(STORE, 'readwrite');
  transaction.objectStore(STORE).put({ key, value });
  await transactionDone(transaction);
}

function validateRegion(region) {
  if (region === undefined) return DEFAULT_REGION;
  if (!isRegion(region)) throw new Error('The grove has an unsupported geographic area.');
  return region;
}

export async function readGrove() {
  const [tasks, region] = await Promise.all([get('tasks'), get('region')]);
  return { tasks: tasks ?? null, region: region ?? DEFAULT_REGION };
}

export async function writeGrove(tasks) {
  await set('tasks', tasks);
}

export async function writeRegion(region) {
  await set('region', region);
}

export async function importGrove(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('Choose a Grove backup file (.json).');
  }
  const tasks = validateTasks(data?.tasks);
  const region = validateRegion(data?.region);
  const db = await openDB();
  const transaction = db.transaction(STORE, 'readwrite');
  const store = transaction.objectStore(STORE);
  store.put({ key: 'tasks', value: tasks });
  store.put({ key: 'region', value: region });
  await transactionDone(transaction);
  return { tasks, region };
}

export async function exportGrove() {
  const { tasks, region } = await readGrove();
  const payload = JSON.stringify({ version: 1, tasks: tasks ?? [], region }, null, 2);
  return new Blob([payload], { type: 'application/json' });
}

export async function downloadGrove() {
  const blob = await exportGrove();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'grove.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
