import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../landing.html', import.meta.url), 'utf8');
const source = readFileSync(new URL('../landing-steps.js', import.meta.url), 'utf8');
const ids = ['intro', 'features', 'devices', 'how', 'plans', 'ready', 'landingEnding', 'landingSteps', 'landingPrevious', 'landingNext', 'landingProgress'];
const containers = {};
const elements = Object.fromEntries(ids.map(id => [id, {
  hidden: false,
  handlers: {},
  addEventListener(name, handler) { this.handlers[name] = handler; },
  querySelector(selector) {
    if (selector === '.container') return containers[id] ||= {firstChild: null, appendChild(child) { if (child.className === 'slide-content') this.content = child; else child.parentStep = id; }};
    return {setAttribute() {}, focus() {}};
  }
}]));
for (const id of ids) assert.match(html, new RegExp('id="' + id + '"'));
assert.match(html, /landing-steps\.js\?v=0\.14\.47" defer/);
const document = {getElementById: id => elements[id], createElement() {return {setAttribute() {}, appendChild() {}, scrollTop: 0};}, addEventListener(name, handler) {this[name] = handler;}, body:{classList:{add() {}}}};
const location = {pathname:'/landing.html', search:'', hash:''};
const history = {pushState(_state, _title, url) {location.hash = url.slice(url.indexOf('#'));}};
const window = {handlers:{}, addEventListener(name, handler) {this.handlers[name] = handler;}, scrollTo() {}};
vm.runInNewContext(source, {document, location, history, window});
assert.equal(elements.intro.hidden, false);
assert.equal(elements.landingSteps.parentStep, 'intro');
assert.equal(elements.plans.hidden, true);
assert.equal(elements.landingPrevious.hidden, true);
assert.equal(elements.landingEnding.hidden, true);
elements.landingNext.handlers.click();
assert.equal(elements.features.hidden, false);
assert.equal(elements.landingSteps.parentStep, 'features');
assert.equal(elements.intro.hidden, true);
elements.landingNext.handlers.click();
assert.equal(elements.devices.hidden, false);
elements.landingNext.handlers.click();
assert.equal(elements.how.hidden, false);
containers.how.content.scrollTop = 140;
elements.landingNext.handlers.click();
assert.equal(elements.plans.hidden, false);
assert.equal(elements.landingSteps.parentStep, 'plans');
elements.landingNext.handlers.click();
assert.equal(elements.ready.hidden, false);
assert.equal(elements.landingNext.hidden, true);
elements.landingPrevious.handlers.click();
assert.equal(elements.plans.hidden, false);
elements.landingPrevious.handlers.click();
assert.equal(elements.how.hidden, false);
assert.equal(containers.how.content.scrollTop, 0);
location.hash = '#plans';
window.handlers.popstate();
assert.equal(elements.plans.hidden, false);
assert.match(elements.landingProgress.textContent, /اشتراک‌ها/);
console.log('PASS landing stages, navigation and direct plan link');
