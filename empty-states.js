(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const projectsPage = byId('projects');
  const dashboard = byId('dashboard');
  const checkProject = byId('checkProject');
  const checkContent = byId('checkContent');
  const checkPage = byId('checklist');
  if (!projectsPage || !dashboard || !checkProject || !checkContent || !checkPage) return;

  const createProject = () => {
    const trigger = [...projectsPage.children].find(element => element.tagName === 'BUTTON' && element.textContent.trim() === 'شروع پروژه جدید');
    trigger?.click();
  };
  function emptyCard(title, description, label, action) {
    const card = document.createElement('div');
    card.className = 'card empty-workspace';
    const heading = document.createElement('h2'); heading.textContent = title;
    const text = document.createElement('p'); text.textContent = description;
    const button = document.createElement('button'); button.type = 'button'; button.className = 'btn'; button.textContent = label;
    button.addEventListener('click', action);
    card.append(heading, text, button);
    return card;
  }
  const dashboardEmpty = emptyCard('فضای کاری خود را شروع کنید', 'با ثبت اولین پروژه، فعالیت‌ها و وضعیت آن را در اینجا دنبال کنید.', 'ثبت اولین پروژه', createProject);
  dashboardEmpty.classList.add('dashboard-empty');
  dashboard.prepend(dashboardEmpty);
  const noProject = emptyCard('چک‌لیست پروژه خود را بسازید', 'ابتدا یک پروژه ثبت کنید و سپس فعالیت‌های آن را در چک‌لیست اضافه کنید.', 'ثبت پروژه جدید', createProject);
  noProject.classList.add('checklist-no-project');
  checkContent.before(noProject);
  let currentProject = '';
  let started = false;
  const noActivities = emptyCard('هنوز فعالیتی ثبت نشده است', 'اولین فعالیت پروژه را اضافه کنید یا یک الگوی قابل ویرایش انتخاب کنید.', 'افزودن فعالیت', () => {
    started = true;
    noActivities.hidden = true;
    checkContent.classList.remove('empty-onboarding');
    byId('checkName').focus();
    byId('checkForm').scrollIntoView({behavior: 'smooth', block: 'start'});
  });
  noActivities.classList.add('checklist-empty');
  checkContent.prepend(noActivities);

  function refresh() {
    try {
      const projects = JSON.parse(localStorage.getItem('yasbuildos.projects.v1') || '[]');
      const checklists = JSON.parse(localStorage.getItem('yasbuildos.checklist.v1') || '{}');
      if (!Array.isArray(projects) || !checklists || typeof checklists !== 'object' || Array.isArray(checklists)) throw new Error('invalid');
      const isEmpty = projects.length === 0;
      dashboardEmpty.hidden = !isEmpty;
      dashboard.classList.toggle('empty-onboarding', isEmpty);
      projectsPage.classList.toggle('empty-onboarding', isEmpty);
      noProject.hidden = !isEmpty;
      const selected = checkProject.value;
      if (selected !== currentProject) { currentProject = selected; started = false; }
      const data = checklists[selected];
      const hasSavedDetails = data && ((Array.isArray(data.items) && data.items.length > 0) || Number(data.reserve) > 0 || (Array.isArray(data.stageBudgets) && data.stageBudgets.length > 0) || (Array.isArray(data.calculations) && data.calculations.length > 0));
      const empty = Boolean(selected) && !hasSavedDetails && !started;
      checkContent.classList.toggle('empty-onboarding', empty);
      noActivities.hidden = !empty;
    } catch (_) {
      dashboardEmpty.hidden = true;
      dashboard.classList.remove('empty-onboarding');
      projectsPage.classList.remove('empty-onboarding');
      checkContent.classList.remove('empty-onboarding');
      noProject.hidden = true;
      noActivities.hidden = true;
    }
  }
  checkProject.addEventListener('change', refresh);
  document.querySelector('[data-tab="checklist"]').addEventListener('click', () => queueMicrotask(refresh));
  window.addEventListener('yasbuildos-projects-updated', refresh);
  window.addEventListener('storage', refresh);
  new MutationObserver(refresh).observe(byId('projectList'), {childList: true});
  new MutationObserver(refresh).observe(byId('checkItems'), {childList: true});
  refresh();
})();
