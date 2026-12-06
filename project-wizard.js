(() => {
  'use strict';
  const form = document.getElementById('projectForm');
  const dashboard = document.getElementById('dashboard');
  const projects = document.getElementById('projects');
  if (!form || !dashboard || !projects) return;
  const card = form.closest('.card');
  const fields = [...form.querySelectorAll('.field')];
  if (fields.length !== 6) return;
  const groups = [fields.slice(0, 2), fields.slice(2, 4), fields.slice(4, 6)];
  const pages = groups.map(group => {
    const page = document.createElement('div');
    form.insertBefore(page, group[0]);
    group.forEach(field => page.appendChild(field));
    return page;
  });
  const review = document.createElement('div');
  const summary = document.createElement('div');
  review.appendChild(summary);
  form.insertBefore(review, form.querySelector('.project-actions'));
  pages.push(review);
  const progress = document.createElement('p');
  progress.className = 'project-message';
  progress.setAttribute('aria-live', 'polite');
  form.prepend(progress);
  const actions = document.createElement('div');
  actions.className = 'project-actions wizard-actions';
  const previous = document.createElement('button');
  previous.type = 'button'; previous.className = 'btn secondary'; previous.textContent = 'مرحله قبل';
  const next = document.createElement('button');
  next.type = 'button'; next.className = 'btn'; next.textContent = 'مرحله بعدی';
  actions.append(previous, next);
  form.insertBefore(actions, form.querySelector('.project-actions:not(.wizard-actions)'));
  const submit = document.getElementById('projectSubmit');
  let stage = 0;
  function show() {
    pages.forEach((page, index) => { page.hidden = index !== stage; });
    progress.textContent = 'مرحله ' + (stage + 1).toLocaleString('fa-IR') + ' از ۴';
    previous.hidden = stage === 0; next.hidden = stage === 3; submit.hidden = stage !== 3;
    if (stage === 3) {
      summary.replaceChildren();
      fields.forEach(field => {
        const label = field.querySelector('label');
        const input = field.querySelector('input, select');
        const row = document.createElement('p');
        row.textContent = label.textContent + ' ' + (input.value || 'ثبت نشده');
        summary.appendChild(row);
      });
    }
  }
  next.addEventListener('click', () => {
    const invalid = [...pages[stage].querySelectorAll('input, select')].find(input => !input.checkValidity() || (input.required && !input.value.trim()));
    if (invalid) {
      if (invalid.required && !invalid.value.trim()) invalid.setCustomValidity('نام پروژه را وارد کنید.');
      invalid.reportValidity();
      invalid.setCustomValidity('');
      return;
    }
    stage = Math.min(stage + 1, 3); show();
  });
  previous.addEventListener('click', () => { stage = Math.max(stage - 1, 0); show(); });
  form.addEventListener('submit', event => {
    if (stage !== 3) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  function open() {
    document.querySelector('[data-tab="projects"]').click();
    if (!projects.classList.contains('show')) return;
    const cancel = document.getElementById('projectCancel');
    if (!cancel.hidden) cancel.click();
    card.hidden = false; stage = 0; show();
    document.getElementById('projectName').focus();
  }
  const start = document.createElement('button');
  start.type = 'button'; start.className = 'btn'; start.textContent = 'شروع پروژه جدید';
  start.addEventListener('click', open);
  dashboard.prepend(start);
  const startProject = start.cloneNode(true);
  startProject.addEventListener('click', open);
  projects.insertBefore(startProject, projects.firstChild);
  projects.addEventListener('click', event => {
    if (event.target.matches('#projectList button') && event.target.textContent === 'ویرایش') {
      card.hidden = false; stage = 0; show(); document.getElementById('projectName').focus();
    }
  });
  form.addEventListener('reset', () => { stage = 0; show(); });
  card.hidden = true;
  show();
})();
