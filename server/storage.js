import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_REGION, isRegion } from '../src/regions.js';

const defaultFile = fileURLToPath(new URL('../grove.db', import.meta.url));
const applicationId = 0x47524f56;
const limit = 12 * 1024 * 1024;
const date = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const spot = value => value == null || Number.isInteger(value) && value >= 0 && value < 12;

function validate(tasks) {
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

function open(file) {
  let db;
  try {
    mkdirSync(dirname(file), { recursive: true });
    db = new DatabaseSync(file);
    db.exec(`
      BEGIN;
      CREATE TABLE IF NOT EXISTS grove_meta (id INTEGER PRIMARY KEY CHECK (id = 1));
      CREATE TABLE IF NOT EXISTS grove_settings (id INTEGER PRIMARY KEY CHECK (id = 1), region TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS tasks (
        position INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
        type TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT, target_days INTEGER,
        marks TEXT NOT NULL, spot INTEGER, spots TEXT, example INTEGER NOT NULL
      );
    `);
    if (db.prepare('PRAGMA application_id').get().application_id !== applicationId) db.exec(`PRAGMA application_id = ${applicationId}`);
    if (db.prepare('PRAGMA user_version').get().user_version !== 2) db.exec('PRAGMA user_version = 2');
    db.exec('COMMIT');
    return db;
  } catch (error) {
    db?.close();
    // SQLite's primary result codes for SQLITE_CORRUPT and SQLITE_NOTADB.
    if (error.code === 'ERR_SQLITE_ERROR' && [11, 26].includes(error.errcode & 0xff)) {
      throw new Error(`The Grove database at "${file}" is damaged or is not a SQLite database. Back up this file before replacing it with a known-good Grove backup.`, { cause: error });
    }
    throw error;
  }
}

function read(db) {
  if (!db.prepare('SELECT id FROM grove_meta WHERE id = 1').get()) return null;
  return db.prepare('SELECT id, name, type, start_date, end_date, target_days, marks, spot, spots, example FROM tasks ORDER BY position').all().map(row => ({
    id: row.id, name: row.name, type: row.type, start: row.start_date, end: row.end_date ?? undefined, target: row.target_days ?? undefined,
    marks: JSON.parse(row.marks), spot: row.spot ?? undefined, spots: row.spots == null ? undefined : JSON.parse(row.spots), example: row.example === 1,
  }));
}

function readRegion(db) {
  const region = db.prepare('SELECT region FROM grove_settings WHERE id = 1').get()?.region ?? DEFAULT_REGION;
  if (!isRegion(region)) throw new Error('The grove has an unsupported geographic area.');
  return region;
}

function storeRegion(db, region) {
  db.prepare('INSERT INTO grove_settings (id, region) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET region = excluded.region').run(region);
}

function store(db, tasks, region) {
  const insert = db.prepare('INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM tasks; INSERT OR IGNORE INTO grove_meta (id) VALUES (1);');
    tasks.forEach((task, i) => insert.run(i, task.id, task.name, task.type, task.start, task.end ?? null, task.target ?? null, JSON.stringify(task.marks), task.spot ?? null, task.spots == null ? null : JSON.stringify(task.spots), Number(task.example)));
    if (region !== undefined) storeRegion(db, region);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function readImport(bytes) {
  if (bytes.subarray(0, 16).toString() !== 'SQLite format 3\0') throw new Error('Choose a Grove SQLite database (.db, .sqlite or .sqlite3).');
  const folder = mkdtempSync(join(tmpdir(), 'grove-'));
  let imported;
  try {
    const candidate = join(folder, 'import.db');
    writeFileSync(candidate, bytes);
    imported = new DatabaseSync(candidate, { readOnly: true });
    imported.exec('PRAGMA trusted_schema = OFF');
    const version = imported.prepare('PRAGMA user_version').get().user_version;
    if (imported.prepare('PRAGMA application_id').get().application_id !== applicationId || ![1, 2].includes(version)) throw new Error('This is not a supported Grove database.');
    return { tasks: validate(read(imported) ?? []), region: version === 1 ? DEFAULT_REGION : readRegion(imported) };
  } finally {
    imported?.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

async function body(req) {
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > limit) { req.resume(); return null; }
    parts.push(part);
  }
  return Buffer.concat(parts);
}

function createMiddleware(db, file) {
  return async (req, res, next) => {
    const url = req.url?.split('?')[0];
    if (!['/api/grove', '/api/grove/export', '/api/grove/import', '/api/grove/settings'].includes(url)) return next();
    const send = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    try {
      if (req.method === 'GET' && url === '/api/grove') return send(200, { tasks: read(db), region: readRegion(db) });
      if (req.method === 'GET' && url === '/api/grove/export') {
        res.writeHead(200, { 'Content-Type': 'application/vnd.sqlite3', 'Content-Disposition': 'attachment; filename="grove.db"', 'Cache-Control': 'no-store' });
        return res.end(readFileSync(file));
      }
      const isSave = req.method === 'PUT' && url === '/api/grove' && req.headers['content-type'] === 'application/json';
      const isImport = req.method === 'POST' && url === '/api/grove/import' && req.headers['content-type'] === 'application/octet-stream';
      const isSettings = req.method === 'PUT' && url === '/api/grove/settings' && req.headers['content-type'] === 'application/json';
      if (!isSave && !isImport && !isSettings) return send(405, { error: 'Unsupported request.' });
      const bytes = await body(req);
      if (!bytes) return send(413, { error: 'The database exceeds the 12 MB limit.' });
      let data;
      try {
        if (isImport) data = readImport(bytes);
        else {
          const payload = JSON.parse(bytes.toString());
          if (isSettings) {
            if (!isRegion(payload?.region)) throw new Error('Choose a supported geographic area.');
            data = { region: payload.region };
          } else data = { tasks: validate(payload?.tasks) };
        }
      } catch (error) { return send(400, { error: error.code || error instanceof SyntaxError ? 'The grove data could not be read.' : error.message }); }
      if (isSettings) storeRegion(db, data.region);
      else store(db, data.tasks, data.region);
      return send(200, isSave ? { saved: true } : data);
    } catch (error) {
      console.error(error);
      if (!res.headersSent) send(500, { error: 'The grove database could not be accessed.' });
      else res.end();
    }
  };
}

export function groveStorage(file = defaultFile) {
  const attach = server => {
    const db = open(file);
    server.middlewares.use(createMiddleware(db, file));
    server.httpServer?.once('close', () => db.close());
  };
  return { name: 'grove-storage', configureServer: attach, configurePreviewServer: attach };
}
