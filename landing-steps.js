(() => {
  'use strict';
  const steps = ['intro', 'features', 'devices', 'how', 'plans', 'ready'];
  const labels = ['معرفی', 'امکانات', 'دستگاه‌ها', 'نحوه استفاده', 'اشتراک‌ها', 'شروع'];
  const panels = steps.map(id => document.getElementById(id));
  const containers = panels.map(panel => panel?.querySelector('.container'));
  const navigation = document.getElementById('landingSteps');
  const previous = document.getElementById('landingPrevious');
  const next = document.getElementById('landingNext');
  const progress = document.getElementById('landingProgress');
  const ending = document.getElementById('landingEnding');
  if (panels.some(panel => !panel) || containers.some(container => !container) || !navigation || !previous || !next || !progress || !ending) return;

  const contents = containers.map((container, index) => {
    const content = document.createElement('div');
    content.className = 'slide-content';
    content.setAttribute('tabindex', '0');
    content.setAttribute('role', 'region');
    content.setAttribute('aria-label', labels[index]);
    while (container.firstChild) content.appendChild(container.firstChild);
    container.appendChild(content);
    return content;
  });

  let current = 0;
  function show(index, updateHistory = false) {
    current = Math.max(0, Math.min(index, panels.length - 1));
    panels.forEach((panel, position) => { panel.hidden = position !== current; });
    containers[current].appendChild(navigation);
    contents[current].scrollTop = 0;
    previous.hidden = current === 0;
    next.hidden = current === panels.length - 1;
    progress.textContent = 'مرحله ' + (current + 1).toLocaleString('fa-IR') + ' از ' + panels.length.toLocaleString('fa-IR') + ' · ' + labels[current];
    if (updateHistory) {
      history.pushState(null, '', location.pathname + location.search + '#' + steps[current]);
      window.scrollTo({top:0, behavior:'instant'});
      const heading = panels[current].querySelector('h1, h2');
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({preventScroll:true}); }
    }
  }
  function showHash() {
    const index = steps.indexOf(location.hash.slice(1));
    show(index < 0 ? 0 : index);
  }
  function restoreHash() {
    showHash();
    window.scrollTo({top:0, behavior:'instant'});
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
  window.addEventListener('popstate', restoreHash);
  window.addEventListener('hashchange', restoreHash);
  ending.hidden = true;
  navigation.hidden = false;
  document.body.classList.add('landing-guided');
  showHash();
})();
