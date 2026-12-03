import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';

for (const search of ['?view=signup', '']) {
  const document = {body: {dataset: {}}};
  const window = {};
  vm.runInNewContext(await readFile('signup-gate.js', 'utf8'), {document, window, location: {search}, URLSearchParams});
  assert.equal(window.yasSignupGate.isActive(), search !== '');
  for (const stage of ['account', 'plan', 'open']) {
    window.yasSignupGate.setStage(stage);
    assert.equal(document.body.dataset.signupStage, stage);
    assert.equal(window.yasSignupGate.isActive(), stage !== 'open');
  }
}
console.log('PASS onboarding stages do not restrict guest navigation');
