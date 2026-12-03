import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../landing.html', import.meta.url), 'utf8');
const sections = ['intro', 'features', 'devices', 'how', 'plans', 'ready'];
const positions = sections.map(id => html.indexOf('id="' + id + '"'));
assert.ok(positions.every(position => position >= 0), 'All landing sections are present');
assert.deepEqual(positions, [...positions].sort((left, right) => left - right), 'Sections follow the reading order');
assert.doesNotMatch(html, /<script[^>]+landing-steps\.js/);
assert.doesNotMatch(html, /id="landingSteps"/);
assert.match(html, /class="landing-guided landing-scroll"/);
assert.match(html, /href="app\.html\?view=signup"/);
assert.match(html, /href="#plans"/);
console.log('PASS scrollable landing sections and navigation links');
