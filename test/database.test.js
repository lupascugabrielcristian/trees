import test from 'node:test';
import assert from 'node:assert/strict';
import { importGrove } from '../src/database.js';

test('backup import validates before atomically replacing tasks and region', async () => {
  const writes = [];
  let transactions = 0;
  const db = {
    objectStoreNames: { contains: () => true },
    transaction() {
      transactions++;
      const tx = {
        objectStore: () => ({ put: value => writes.push(value) }),
      };
      queueMicrotask(() => tx.oncomplete());
      return tx;
    },
  };
  globalThis.indexedDB = {
    open() {
      const request = { result: db };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  };
  try {
    await assert.rejects(importGrove(new Blob(['{"tasks":"invalid"}'])));
    assert.equal(transactions, 0);
    const restored = await importGrove(new Blob(['{"tasks":[],"region":"temperate-europe"}']));
    assert.deepEqual(restored.tasks, []);
    assert.equal(transactions, 1);
    assert.deepEqual(writes.map(item => item.key), ['tasks', 'region']);
  } finally {
    delete globalThis.indexedDB;
  }
});
