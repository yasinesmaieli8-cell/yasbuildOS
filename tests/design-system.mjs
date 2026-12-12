import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const css = await readFile('design-system.css', 'utf8');
const app = await readFile('app.html', 'utf8');
const landing = await readFile('landing.html', 'utf8');
const privacy = await readFile('privacy.html', 'utf8');
const colors = {
  basalt: '#151D24',
  'deep-slate': '#263640',
  'steel-blue': '#526F7D',
  mist: '#A7B9BF',
  copper: '#C47C52',
  limestone: '#F1EEE7'
};
for (const [name, value] of Object.entries(colors)) {
  assert.ok(css.includes(`--${name}: ${value}`), `Official ${name} token is present`);
}
for (const page of [app, landing, privacy]) {
  assert.match(page, /design-system\.css\?v=0\.14\.63/);
}
assert.match(css, /\.workspace-ui\[data-dark="1"\]/);
assert.match(app, /document\.body\.dataset\.dark=dark\?'1':'0'/);
assert.doesNotMatch(app, /style\.setProperty\('--bg'/);

function luminance(hex) {
  const values = hex.replace('#', '').match(/.{2}/g).map(value => parseInt(value, 16) / 255);
  const linear = values.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
for (const [foreground, background] of [
  [colors.basalt, colors.copper],
  [colors.limestone, colors['steel-blue']],
  [colors.basalt, colors.limestone],
  [colors.limestone, colors['deep-slate']],
  [colors.mist, colors['deep-slate']]
]) {
  assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background} meets text contrast`);
}
console.log('PASS brand tokens, page coverage and key text contrasts');
