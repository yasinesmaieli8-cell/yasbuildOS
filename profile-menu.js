(() => {
  'use strict';

  const top = document.querySelector('.top');
  const actions = document.querySelector('.topright');
  const chip = document.querySelector('.userchip');
  const sidebar = document.querySelector('.side');
  const nav = document.querySelector('.nav');
  const accountTab = nav.querySelector('[data-tab="auth"]');
  if (!top || !actions || !chip || !sidebar || !accountTab) return;

  accountTab.hidden = true;
  const sidebarToggle = document.createElement('button');
  sidebarToggle.type = 'button';
  sidebarToggle.className = 'shell-toggle';
  sidebarToggle.setAttribute('aria-label', 'باز و بسته کردن منو');
  sidebarToggle.setAttribute('aria-expanded', 'true');
  sidebarToggle.textContent = '☰';
  top.prepend(sidebarToggle);

  const brand = document.createElement('a');
  brand.className = 'header-brand';
  brand.href = 'landing.html';
  brand.innerHTML = '<img src="icons/yasbuild-logo.jpg" alt=""><span dir="ltr">YasBuildOS</span>';
  top.insertBefore(brand, top.querySelector('.crumb'));

  const search = document.createElement('form');
  search.className = 'header-search';
  search.setAttribute('role', 'search');
  search.innerHTML = '<label class="sr-only" for="globalToolSearch">جست‌وجوی ابزارهای مهندسی</label><input id="globalToolSearch" type="search" placeholder="جست‌وجوی ابزارها" autocomplete="off"><button type="submit" aria-label="جست‌وجوی ابزارها">⌕</button>';
  top.insertBefore(search, actions);
  search.addEventListener('submit', event => {
    event.preventDefault();
    const input = document.getElementById('toolSearch');
    nav.querySelector('[data-tab="tools"]').click();
    if (!document.getElementById('tools').classList.contains('show')) return;
    input.value = search.elements.globalToolSearch.value;
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.focus();
  });

  const wrapper = document.createElement('div');
  wrapper.className = 'profile-control';
  chip.before(wrapper);
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'profile-trigger';
  trigger.setAttribute('aria-haspopup', 'true');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'profileMenu');
  wrapper.append(trigger);
  trigger.append(chip);
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '⌄';
  trigger.append(arrow);

  const menu = document.createElement('div');
  menu.id = 'profileMenu';
  menu.className = 'profile-menu';
  menu.hidden = true;
  menu.innerHTML = '<button type="button" data-profile-action="view">◉ <span>مشاهده پروفایل</span></button><button type="button" data-profile-action="edit">✎ <span>ویرایش پروفایل</span></button><button type="button" data-profile-action="settings">⚙ <span>تنظیمات حساب</span></button><button type="button" data-profile-action="plans">◇ <span>اشتراک و صورتحساب</span></button><button type="button" data-profile-action="help">? <span>راهنما</span></button><button type="button" data-profile-action="logout">↪ <span>خروج از حساب</span></button><button type="button" data-profile-action="login">↪ <span>ورود / ثبت‌نام</span></button>';
  wrapper.append(menu);

  const summary = document.createElement('section');
  summary.className = 'project-item profile-summary';
  summary.innerHTML = '<h3>پروفایل من</h3><p><strong data-profile-name></strong></p><p data-profile-role></p><p data-profile-email dir="auto"></p>';
  document.getElementById('cloudSignedIn').prepend(summary);

  function updateProfile() {
    const profile = window.yasCloud?.profile?.();
    for (const item of menu.querySelectorAll('[data-profile-action]')) {
      const action = item.dataset.profileAction;
      item.hidden = profile ? action === 'login' : ['view', 'edit', 'settings', 'logout'].includes(action);
    }
    summary.querySelector('[data-profile-name]').textContent = profile?.name || '';
    summary.querySelector('[data-profile-role]').textContent = profile?.role || '';
    summary.querySelector('[data-profile-email]').textContent = profile?.email || '';
    const avatar = chip.querySelector('.avatar');
    avatar.textContent = profile?.name?.trim().charAt(0) || 'م';
  }
  function closeMenu() {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  function closeSidebar() {
    if (window.matchMedia('(max-width: 720px)').matches) {
      document.body.classList.remove('sidebar-open');
      sidebarToggle.setAttribute('aria-expanded', 'false');
    }
  }
  trigger.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    trigger.setAttribute('aria-expanded', String(!menu.hidden));
  });
  document.addEventListener('click', event => {
    if (!wrapper.contains(event.target)) closeMenu();
    if (!sidebar.contains(event.target) && !sidebarToggle.contains(event.target)) closeSidebar();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const wasOpen = !menu.hidden;
      closeMenu(); closeSidebar();
      if (wasOpen) trigger.focus();
    }
  });
  menu.addEventListener('click', event => {
    const item = event.target.closest('[data-profile-action]');
    if (!item) return;
    closeMenu();
    const action = item.dataset.profileAction;
    if (action === 'logout') { document.getElementById('cloudLogout').click(); return; }
    if (action === 'plans') { nav.querySelector('[data-tab="plans"]').click(); return; }
    if (action === 'help') {
      nav.querySelector('[data-tab="dashboard"]').click();
      const help = document.querySelector('.mobile-help');
      if (help && document.getElementById('dashboard').classList.contains('show')) { help.open = true; help.scrollIntoView({block: 'start'}); }
      return;
    }
    accountTab.click();
    if (!document.getElementById('auth').classList.contains('show')) return;
    if (action === 'edit') document.getElementById('profileEdit')?.click();
    if (action === 'settings') document.getElementById('phoneSetPassword')?.scrollIntoView({block: 'start'});
    if (action === 'view') summary.scrollIntoView({block: 'start'});
  });
  sidebarToggle.addEventListener('click', () => {
    const mobile = window.matchMedia('(max-width: 720px)').matches;
    const className = mobile ? 'sidebar-open' : 'sidebar-collapsed';
    document.body.classList.toggle(className);
    sidebarToggle.setAttribute('aria-expanded', String(mobile ? document.body.classList.contains(className) : !document.body.classList.contains(className)));
  });
  nav.addEventListener('click', closeSidebar);
  window.addEventListener('yasbuildos-auth-changed', updateProfile);
  if (window.matchMedia('(max-width: 720px)').matches) sidebarToggle.setAttribute('aria-expanded', 'false');
  updateProfile();
  if (document.head) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = 'workspace-layout.css?v=0.14.69';
    document.head.appendChild(stylesheet);
    const enhancement = document.createElement('script');
    enhancement.src = 'workspace-layout.js?v=0.14.71';
    document.body.appendChild(enhancement);
    const footer = document.createElement('script');
    footer.src = 'main-footer.js?v=0.14.70';
    document.body.appendChild(footer);
  }
})();
