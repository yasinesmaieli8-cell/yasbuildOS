(() => {
  'use strict';

  const contacts = Object.freeze({ telegram: '', bale: '', email: '', instagram: '' });
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = 'main-footer.css?v=0.14.70';
  document.head.appendChild(stylesheet);

  const footer = document.createElement('footer');
  footer.className = 'main-footer';
  footer.setAttribute('aria-label', 'اطلاعات و پیوندهای سایت');
  footer.innerHTML = `
    <div class="main-footer-body"><div class="main-footer-grid">
      <section class="main-footer-about"><div class="main-footer-brand"><img src="icons/yasbuild-logo.jpg" alt="لوگوی YAS BUILD"><strong dir="ltr">YAS BUILD OS</strong></div><p>YAS BUILD فضایی برای پیگیری پروژه‌های ساختمانی، ابزارهای مهندسی و یادگیری است.</p><a class="main-footer-more" href="about.html">بیشتر بخوانید <span aria-hidden="true">←</span></a></section>
      <nav class="main-footer-services" aria-label="خدمات ما"><h2>خدمات ما</h2><a href="app.html?section=tools">کتابخانه ابزارها <span aria-hidden="true">‹</span></a><a href="app.html?section=projects">مدیریت پروژه‌ها <span aria-hidden="true">‹</span></a><a href="app.html?section=checklist">چک‌لیست و بودجه <span aria-hidden="true">‹</span></a><a href="app.html?section=course">دوره‌های آموزشی <span aria-hidden="true">‹</span></a><a href="privacy.html">حریم خصوصی <span aria-hidden="true">‹</span></a><a href="app.html?view=login">ورود به حساب <span aria-hidden="true">‹</span></a></nav>
      <section class="main-footer-contact"><h2>ارتباط با ما</h2><div class="main-footer-contact-list"></div></section>
    </div></div>
    <div class="main-footer-bottom"><span class="main-footer-motto"><b aria-hidden="true">╱╱</b> ساختن، یادگیری، پیشرفت</span><span class="main-footer-copyright">© <span class="main-footer-year"></span> <span dir="ltr">YAS BUILD OS.</span> تمامی حقوق محفوظ است.</span><span class="main-footer-instagram"></span></div>`;
  footer.querySelector('.main-footer-year').textContent = new Date().getFullYear();

  const icons = {
    telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.4 3.4 18 20c-.25 1.18-.9 1.47-1.83.91l-4.85-3.58-2.34 2.25c-.26.26-.47.47-.97.47l.35-4.94L17.35 7c.39-.35-.08-.54-.6-.19L5.55 13.87l-4.82-1.5c-1.05-.33-1.07-1.05.22-1.55L19.8 3.55c.88-.32 1.84.2 1.6-.15Z"/></svg>',
    bale: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 5h4l3.4 7.1L15 5h5l-6.3 12.2c-1.2 2.3-2.3 3.2-5 3.2H7v-3.6h1c.9 0 1.5-.3 1.8-1L4 5Z"/></svg>',
    email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>'
  };
  const validContact = (key, value) => key === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : /^https:\/\//i.test(value);
  function contact(key, label) {
    const value = contacts[key];
    const configured = validContact(key, value);
    const element = document.createElement(configured ? 'a' : 'span');
    element.className = 'main-footer-contact-item' + (configured ? '' : ' is-unavailable');
    element.innerHTML = icons[key] + '<span>' + label + '</span>' + (configured ? '' : '<small>به‌زودی</small>');
    if (configured) {
      element.href = key === 'email' ? 'mailto:' + value : value;
      if (key !== 'email') { element.target = '_blank'; element.rel = 'noopener noreferrer'; }
    }
    return element;
  }
  const list = footer.querySelector('.main-footer-contact-list');
  for (const [key, label] of [['telegram', 'تلگرام'], ['bale', 'بله'], ['email', 'ایمیل']]) list.appendChild(contact(key, label));
  footer.querySelector('.main-footer-instagram').appendChild(contact('instagram', 'اینستاگرام'));
  const existing = document.querySelector('[data-main-footer]');
  if (existing) existing.replaceWith(footer);
  else document.querySelector('.workspace-ui .main')?.appendChild(footer);

  if (document.body.classList.contains('workspace-ui')) {
    const section = new URLSearchParams(location.search).get('section');
    if (['tools', 'projects', 'checklist', 'course'].includes(section)) document.querySelector('[data-tab="' + section + '"]')?.click();
  }
})();
