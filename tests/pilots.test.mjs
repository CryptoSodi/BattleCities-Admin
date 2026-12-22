import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

async function module(path) {
  const output = await build({ entryPoints: [path], bundle: true, format: 'esm', write: false });
  return import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
}
const { AdminClient } = await module('src/admin/AdminClient.ts');

test('pilot setting requires the admin session and a boolean', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    return Response.json({ enabled: true, items: [] });
  });
  const client = new AdminClient();
  await client.getPilots();
  await client.setPilotsEnabled(true);
  await client.setPilotsEnabled(false);
  for (const { url, init } of calls) {
    assert.match(url, /\/api\/admin\/compete\/pilots$/);
    assert.equal(init.credentials, 'include');
  }
  assert.equal(calls[1].init.method, 'PATCH');
  assert.deepEqual(JSON.parse(calls[1].init.body), { enabled: true });
  assert.deepEqual(JSON.parse(calls[2].init.body), { enabled: false });
  const html = await readFile('public/index.html', 'utf8');
  assert.match(html, /data-admin-tab="pilots"/);
  assert.match(html, /data-pilot-toggle[^>]+disabled/);
  assert.match(html, /data-pilot-rows/);
});
