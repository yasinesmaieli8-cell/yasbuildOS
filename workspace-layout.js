(() => {
  'use strict';

  const page = document.getElementById('projects');
  const list = document.getElementById('projectList');
  const form = document.getElementById('projectForm');
  const sidebar = document.querySelector('.side');
  const toggle = document.querySelector('.shell-toggle');
  if (!page || !list || !form || !sidebar || !toggle) return;

  const create = (tag, className, text) => {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  const hero = create('div', 'projects-hero');
  hero.innerHTML = '<div class="projects-hero-copy"><span class="projects-hero-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/></svg></span><div><h2>پروژه‌های من</h2><p>مدیریت و پیگیری پروژه‌های خود در یک نگاه</p></div></div><img src="icons/construction-hero.png" alt="" loading="lazy">';
  const stats = create('div', 'projects-overview');
  stats.setAttribute('aria-label', 'آمار پروژه‌های محلی');
  const statsItems = [
    ['همه پروژه‌ها', 'all'], ['پروژه‌های فعال', 'active'],
    ['پروژه‌های تکمیل‌شده', 'completed'], ['میانگین پیشرفت چک‌لیست', 'progress']
  ];
  for (const [label, key] of statsItems) {
    const card = create('div', 'projects-overview-card');
    const value = create('strong', 'projects-overview-value', '—');
    value.dataset.projectStat = key;
    card.append(create('span', 'projects-overview-label', label), value);
    stats.append(card);
  }
  const note = create('p', 'projects-overview-note', 'پیشرفت بر اساس فعالیت‌های چک‌لیست ثبت‌شده در همین مرورگر است.');
  const createButton = create('button', 'btn projects-create', 'ثبت پروژه جدید');
  createButton.type = 'button';
  createButton.addEventListener('click', () => {
    [...page.children].find(element => element.tagName === 'BUTTON' && element.textContent === 'شروع پروژه جدید')?.click();
    form.scrollIntoView({behavior: 'smooth', block: 'start'});
    document.getElementById('projectName').focus({preventScroll: true});
  });
  const layout = page.querySelector('.project-layout');
  const formCard = form.closest('.card');
  const listCard = list.closest('.card');
  const heading = listCard.querySelector('.sectionhead');
  formCard.classList.add('projects-form-card');
  listCard.classList.add('projects-list-card');
  layout.prepend(listCard);
  const typeField = create('div', 'field project-type-filter');
  const typeLabel = create('label', '', 'نوع پروژه');
  typeLabel.htmlFor = 'projectTypeFilter';
  const typeFilter = create('select', '');
  typeFilter.id = 'projectTypeFilter';
  for (const value of ['', 'مسکونی', 'ویلایی', 'تجاری', 'بازسازی', 'سایر']) {
    const option = create('option', '', value || 'همه انواع');
    option.value = value;
    typeFilter.append(option);
  }
  typeField.append(typeLabel, typeFilter);
  const toolbar = create('div', 'projects-toolbar');
  toolbar.append(createButton, document.getElementById('projectSearch').closest('.field'), document.getElementById('projectStatusFilter').closest('.field'), typeField, document.getElementById('projectClearFilters'));
  heading.after(toolbar);
  page.append(document.getElementById('projectBackupExport').closest('.card'));
  typeFilter.addEventListener('change', () => window.dispatchEvent(new Event('yasbuildos-project-filter-changed')));
  page.prepend(hero, stats, note);

  const formatter = new Intl.NumberFormat('fa-IR', {maximumFractionDigits: 0});
  function updateOverview() {
    try {
      const projects = JSON.parse(localStorage.getItem('yasbuildos.projects.v1') || '[]');
      const checklists = JSON.parse(localStorage.getItem('yasbuildos.checklist.v1') || '{}');
      if (!Array.isArray(projects) || !checklists || typeof checklists !== 'object' || Array.isArray(checklists)) throw new Error('invalid');
      const progress = projects.map(project => {
        const items = checklists[project.id]?.items;
        return Array.isArray(items) && items.length ? items.filter(item => item.done).length / items.length : null;
      }).filter(value => value !== null);
      const values = {
        all: formatter.format(projects.length),
        active: formatter.format(projects.filter(project => project.status === 'در حال اجرا').length),
        completed: formatter.format(projects.filter(project => project.status === 'پایان‌یافته').length),
        progress: progress.length ? formatter.format(100 * progress.reduce((sum, value) => sum + value, 0) / progress.length) + '٪' : '—'
      };
      for (const node of stats.querySelectorAll('[data-project-stat]')) node.textContent = values[node.dataset.projectStat];
    } catch (_) {
      for (const node of stats.querySelectorAll('[data-project-stat]')) node.textContent = '—';
    }
  }
  new MutationObserver(updateOverview).observe(list, {childList: true});
  window.addEventListener('storage', updateOverview);
  window.addEventListener('yasbuildos-projects-updated', updateOverview);
  document.querySelector('[data-tab="projects"]')?.addEventListener('click', updateOverview);
  updateOverview();

  const nav = sidebar.querySelector('.nav');
  for (const button of nav.querySelectorAll('button')) button.title = button.textContent.trim();
  try {
    if (localStorage.getItem('yasbuildos.sidebar.collapsed') === '1') document.body.classList.add('sidebar-collapsed');
  } catch (_) {}
  if (!window.matchMedia('(max-width: 720px)').matches) toggle.setAttribute('aria-expanded', String(!document.body.classList.contains('sidebar-collapsed')));
  toggle.addEventListener('click', () => {
    if (window.matchMedia('(max-width: 720px)').matches) return;
    try { localStorage.setItem('yasbuildos.sidebar.collapsed', document.body.classList.contains('sidebar-collapsed') ? '1' : '0'); } catch (_) {}
  });
  const footer = sidebar.querySelector('.sidefoot');
  if (footer) {
    const brand = create('div', 'sidebar-footer-brand');
    brand.innerHTML = '<strong dir="ltr">YAS BUILD OS</strong><span dir="ltr">WORKSPACE · v' + String(window.YASBUILD_VERSION || '').replace(/[^0-9.]/g, '') + '</span>';
    footer.append(brand);
  }

  const actions = document.querySelector('.topright');
  if (actions) {
    const plans = create('button', 'btn secondary shell-plans', 'طرح‌های اشتراک');
    plans.type = 'button';
    plans.addEventListener('click', () => nav.querySelector('[data-tab="plans"]').click());
    const help = create('button', 'btn secondary shell-help', 'راهنما');
    help.type = 'button';
    help.addEventListener('click', () => document.querySelector('[data-profile-action="help"]').click());
    const notifications = create('div', 'notification-control');
    const bell = create('button', 'iconbtn notification-trigger');
    bell.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';
    bell.type = 'button';
    bell.setAttribute('aria-label', 'اعلان‌ها');
    bell.setAttribute('aria-expanded', 'false');
    const panel = create('div', 'notification-panel', 'سامانه اعلان‌ها هنوز فعال نشده است.');
    panel.hidden = true;
    bell.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      bell.setAttribute('aria-expanded', String(!panel.hidden));
    });
    document.addEventListener('click', event => {
      if (!notifications.contains(event.target)) { panel.hidden = true; bell.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) { panel.hidden = true; bell.setAttribute('aria-expanded', 'false'); bell.focus(); }
    });
    notifications.append(bell, panel);
    actions.prepend(plans, help, notifications);
  }
})();
