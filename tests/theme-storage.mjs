import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = await readFile('app.html', 'utf8');
const start = html.indexOf('function applyTheme(dark)');
const end = html.indexOf('</script>', start);
assert.ok(start >= 0 && end > start);
for (const blocked of [false, true]) {
  const elements = {theme: {setAttribute() {}}};
  const document = {
    body: {dataset: {}},
    documentElement: {style: {setProperty() {}}},
    querySelector: () => ({style: {}})
  };
  const localStorage = {
    getItem() { if (blocked) throw new Error('storage denied'); return 'dark'; },
    setItem() { if (blocked) throw new Error('storage denied'); }
  };
  vm.runInNewContext(html.slice(start, end), {document, localStorage, $: id => elements[id], toast() {}});
  assert.equal(document.body.dataset.dark, blocked ? '0' : '1');
  elements.theme.onclick();
  assert.equal(document.body.dataset.dark, blocked ? '1' : '0');
}
console.log('PASS theme remains usable when browser storage is unavailable');
