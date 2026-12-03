(() => {
  'use strict';
  let stage = new URLSearchParams(location.search).get('view') === 'signup' ? 'account' : 'open';
  function setStage(next) {
    stage = next;
    document.body.dataset.signupStage = next;
  }
  window.yasSignupGate = {setStage, isActive: () => stage !== 'open'};
  setStage(stage);
})();
