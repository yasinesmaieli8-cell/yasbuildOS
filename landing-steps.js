(() => {
  'use strict';
  const steps = ['intro', 'features', 'how', 'plans'];
  const labels = ['معرفی', 'امکانات', 'نحوه استفاده', 'اشتراک‌ها'];
  const panels = steps.map(id => document.getElementById(id));
  const navigation = document.getElementById('landingSteps');
  const previous = document.getElementById('landingPrevious');
  const next = document.getElementById('landingNext');
  const progress = document.getElementById('landingProgress');
  const ending = document.getElementById('landingEnding');
  if (panels.some(panel => !panel) || !navigation || !previous || !next || !progress || !ending) return;

  let current = 0;
  function show(index, updateHistory = false) {
    current = Math.max(0, Math.min(index, panels.length - 1));
    panels.forEach((panel, position) => { panel.hidden = position !== current; });
    previous.hidden = current === 0;
    next.hidden = current === panels.length - 1;
    progress.textContent = 'مرحله ' + (current + 1).toLocaleString('fa-IR') + ' از ' + panels.length.toLocaleString('fa-IR') + ' · ' + labels[current];
    if (updateHistory) {
      history.pushState(null, '', location.pathname + location.search + '#' + steps[current]);
      window.scrollTo(0, 0);
      const heading = panels[current].querySelector('h1, h2');
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({preventScroll:true}); }
    }
  }
  function showHash() {
    const index = steps.indexOf(location.hash.slice(1));
    show(index < 0 ? 0 : index);
  }
  previous.addEventListener('click', () => show(current - 1, true));
  next.addEventListener('click', () => show(current + 1, true));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const index = steps.indexOf(link.getAttribute('href').slice(1));
    if (index < 0) return;
    event.preventDefault();
    show(index, true);
  });
  window.addEventListener('popstate', showHash);
  window.addEventListener('hashchange', showHash);
  ending.hidden = true;
  navigation.hidden = false;
  document.body.classList.add('landing-guided');
  showHash();
})();
