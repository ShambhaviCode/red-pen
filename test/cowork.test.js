import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('the instructions in the app and in the README are the same, and only name tools that exist', async () => {
  const [app, readme, mcp] = await Promise.all(['public/js/cowork.js', 'cowork/README.md', 'routes/mcp.js'].map((f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8')));
  const flat = (s) => s.replace(/^> ?/gm, '').replace(/`/g, '').replace(/\s+/g, ' '), recipe = flat(app.match(/RECIPE = `([\s\S]+?)`;/)[1]);
  assert.ok(flat(readme).includes(recipe.trim()));
  for (const tool of ['check_bill', 'find_repeat_charges']) assert.ok(recipe.includes(tool) && mcp.includes(`  ${tool}: {`));
});
