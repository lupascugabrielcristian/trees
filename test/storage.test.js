import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { groveStorage } from '../server/storage.js';

function testFile(t) {
  const dir = mkdtempSync(join(tmpdir(), 'grove-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'grove.db');
}

test('storage startup initializes a new Grove database only once', t => {
  const file = testFile(t);
  const httpServer = new EventEmitter();
  let middleware;
  groveStorage(file).configureServer({ httpServer, middlewares: { use: fn => { middleware = fn; } } });
  httpServer.emit('close');
  assert.equal(typeof middleware, 'function');
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    assert.equal(db.prepare('PRAGMA application_id').get().application_id, 0x47524f56);
    assert.equal(db.prepare('PRAGMA user_version').get().user_version, 2);
    const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name").all();
    assert.deepEqual(tables.map(row => row.name), ['grove_meta', 'grove_settings', 'tasks']);
  } finally {
    db.close();
  }
  const initialized = readFileSync(file);
  groveStorage(file).configureServer({ httpServer, middlewares: { use: () => {} } });
  httpServer.emit('close');
  assert.deepEqual(readFileSync(file), initialized);
});

test('storage startup reports a malformed schema without changing the database', t => {
  const file = testFile(t);
  const db = new DatabaseSync(file);
  db.exec('CREATE TABLE tasks (\n  name TEXT\n)');
  db.close();
  const original = readFileSync(file);
  const newline = original.indexOf('\n  name TEXT');
  assert.ok(newline > 100);
  const damaged = Buffer.concat([original.subarray(0, newline), Buffer.from('\r'), original.subarray(newline)]);
  writeFileSync(file, damaged);

  assert.throws(() => groveStorage(file).configureServer({
    middlewares: { use: () => assert.fail('Registered middleware for a damaged database') },
  }), error => error.message.includes(file) && error.message.includes('Back up this file') && (error.cause?.errcode & 0xff) === 11);
  assert.deepEqual(readFileSync(file), damaged);
});
