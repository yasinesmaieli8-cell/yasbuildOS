import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const source = readFileSync(new URL('../tool-icons.js', import.meta.url), 'utf8');
const context = {};
runInNewContext(source, context);
const icons = context.YasToolIcons;
const categories = runInNewContext(html.match(/const cats=(\[[^\n]+\]);/)[1]);
const tools = runInNewContext(html.match(/const items=(\[[^\n]+\]);/)[1]);

for (const category of categories) {
  assert.ok(icons.hasCategory(category), `Missing category icon: ${category}`);
  assert.match(icons.category(category), /<svg .*aria-hidden="true"/);
}
for (const [name, category] of tools) {
  assert.ok(icons.hasTool(name), `Missing tool icon: ${name}`);
  assert.match(icons.tool(name, category), /<svg .*aria-hidden="true"/);
}
assert.equal(new Set(categories.map(category => icons.category(category))).size, categories.length);
assert.match(html, /tool-icons\.js\?v=0\.14\.37/);
assert.match(html, /YasToolIcons\.tool\(n,c\)/);
console.log(`Icons verified: ${tools.length} tools and ${categories.length} categories`);
