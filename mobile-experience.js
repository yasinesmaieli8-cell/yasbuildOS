(() => {
  'use strict';

  const sidebar = document.querySelector('.side');
  const navigation = sidebar?.querySelector('.nav');
  const header = document.querySelector('.top');
  if (!sidebar || !navigation || !header) return;

  const viewport = document.querySelector('meta[name="viewport"]');
  if (viewport && !viewport.content.includes('viewport-fit')) viewport.content += ',viewport-fit=cover';

  const menuButton = document.createElement('button');
  menuButton.type = 'button';
  menuButton.className = 'mobile-menu-button';
  menuButton.setAttribute('aria-label', 'باز کردن منوی بخش‌ها');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-controls', 'mobile-sidebar');
  menuButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
  sidebar.id = 'mobile-sidebar';
  header.prepend(menuButton);

  const backdrop = document.createElement('div');
  backdrop.className = 'mobile-menu-backdrop';
  backdrop.hidden = true;
  document.body.append(backdrop);

  function setMenu(open, restoreFocus = false) {
    document.body.classList.toggle('mobile-menu-open', open);
    backdrop.hidden = !open;
    sidebar.setAttribute('aria-hidden', String(!open && window.matchMedia('(max-width: 720px)').matches));
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'بستن منوی بخش‌ها' : 'باز کردن منوی بخش‌ها');
    if (open) (navigation.querySelector('button.active') || navigation.querySelector('button'))?.focus();
    else if (restoreFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  backdrop.addEventListener('click', () => setMenu(false, true));
  navigation.addEventListener('click', event => {
    if (event.target.closest('button')) setMenu(false, document.body.classList.contains('mobile-menu-open'));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('mobile-menu-open')) setMenu(false, true);
    if (event.key !== 'Tab' || !document.body.classList.contains('mobile-menu-open')) return;
    const controls = [...sidebar.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
      .filter(control => control.getClientRects().length && !control.closest('[hidden]'));
    if (!controls.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || !sidebar.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !sidebar.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  });
  const desktopViewport = window.matchMedia('(min-width: 721px)');
  desktopViewport.addEventListener('change', () => setMenu(false));
  setMenu(false);

  const items = [
    ['dashboard', 'خانه', '<path d="M3 11 12 4l9 7M5 10v10h14V10M9 20v-6h6v6"/>'],
    ['projects', 'پروژه‌ها', '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
    ['tools', 'شمارش', '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h1m3 0h1m3 0h1M8 15h1m3 0h1m3 0h1"/>'],
    ['course', 'آموزش', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 8 6 4-6 4z"/>'],
    ['auth', 'حساب', '<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>']
  ];
  const bar = document.createElement('nav');
  bar.className = 'mobile-bottom-nav';
  bar.setAttribute('aria-label', 'ناوبری اصلی موبایل');
  for (const [id, label, icon] of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.mobileTab = id;
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${label}</span>`;
    button.addEventListener('click', () => {
      const target = navigation.querySelector(`[data-tab="${id}"]`);
      if (target) { target.click(); setMenu(false); window.scrollTo({top: 0, behavior: 'auto'}); }
    });
    bar.append(button);
  }
  document.body.append(bar);

  function syncNavigation() {
    const active = navigation.querySelector('button.active')?.dataset.tab;
    const visible = document.querySelector('.tabpage.show')?.id;
    for (const button of bar.children) {
      const selected = button.dataset.mobileTab === (visible === 'cad' ? 'tools' : active);
      button.classList.toggle('active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    const inMoreMenu = Boolean(active && !items.some(([id]) => id === active));
    menuButton.classList.toggle('has-active-section', inMoreMenu);
  }
  new MutationObserver(syncNavigation).observe(navigation, {subtree: true, childList: true, attributes: true, attributeFilter: ['class']});
  new MutationObserver(syncNavigation).observe(document.querySelector('.content'), {subtree: true, attributes: true, attributeFilter: ['class']});
  syncNavigation();

  const checklistForm = document.getElementById('checkForm');
  const checklistActions = checklistForm?.querySelector('.project-actions');
  const optionalFields = ['checkCustomStage', 'checkPurchased', 'checkExtra', 'checkPriority', 'checkAssignee', 'checkDepends', 'checkDue', 'checkNotes', 'checkSource', 'checkDate']
    .map(id => document.getElementById(id)?.closest('.field')).filter(Boolean);
  if (checklistActions && optionalFields.length) {
    const positions = optionalFields.map(field => {
      const marker = document.createComment('mobile field position');
      field.before(marker);
      return [marker, field];
    });
    const details = document.createElement('details');
    details.className = 'mobile-checklist-details';
    const summary = document.createElement('summary');
    summary.textContent = 'جزئیات بیشتر فعالیت';
    details.append(summary);
    checklistActions.before(details);
    function updateDetails() {
      details.hidden = desktopViewport.matches;
      if (desktopViewport.matches) {
        positions.forEach(([marker, field]) => marker.after(field));
      } else {
        positions.forEach(([, field]) => details.append(field));
        details.open = false;
      }
    }
    desktopViewport.addEventListener('change', updateDetails);
    checklistForm.addEventListener('invalid', event => {
      if (details.contains(event.target)) details.open = true;
    }, true);
    const cancel = document.getElementById('checkCancel');
    if (cancel) new MutationObserver(() => { if (!cancel.hidden) details.open = true; }).observe(cancel, {attributes: true, attributeFilter: ['hidden']});
    updateDetails();
  }

  const connection = document.createElement('div');
  connection.className = 'connection-notice';
  connection.setAttribute('role', 'status');
  connection.textContent = 'اتصال اینترنت قطع است؛ قابلیت‌های آنلاین در دسترس نیستند.';
  function updateConnection() { connection.hidden = navigator.onLine; }
  header.after(connection);
  window.addEventListener('online', updateConnection);
  window.addEventListener('offline', updateConnection);
  updateConnection();

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('mobile-worker.js').catch(() => {});
    });
  }
})();
