// SMS sign-in uses the verified Supabase hook; delivery may be delayed.
(() => {
  'use strict';
  function normalizePhone(input) {
    const digits = String(input).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/[\s()-]/g, '');
    const local = digits.replace(/^\+?98/, '0');
    return /^09\d{9}$/.test(local) ? '+98' + local.slice(1) : null;
  }
  function normalizeCode(input) {
    const digits = String(input).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).trim();
    return /^\d{6}$/.test(digits) ? digits : null;
  }
  function mount(client, host, enabled = false) {
    if (!enabled) return;
    const section = document.createElement('section');
    section.className = 'project-item';
    section.setAttribute('data-auth-sms', '');
    section.innerHTML = '<h3>ورود یا ثبت‌نام با شماره موبایل</h3><p class="notice">کد یک‌بارمصرف به شماره شما پیامک می‌شود. اگر حساب ندارید، پس از تأیید کد ساخته می‌شود.</p><p id="otpStep" class="project-message"></p><div class="field"><label for="otpPhone">شماره موبایل</label><input id="otpPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="۰۹۱۲۱۲۳۴۵۶۷"></div><button type="button" class="btn secondary" id="otpSend">دریافت کد تأیید</button><div id="otpCodeStep" hidden><div class="field"><label for="otpCode">کد شش‌رقمی پیامک‌شده</label><input id="otpCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="otpMessage"></div><button type="button" class="btn" id="otpVerify">تأیید شماره</button><button type="button" class="btn secondary" id="otpEditPhone">ویرایش شماره موبایل</button></div><p id="otpTimer" class="otp-timer" role="status"></p><p id="otpMessage" class="project-message" role="status" aria-live="polite"></p>';
    section.querySelector('h3').textContent = host.dataset.authMode === 'signup' ? 'ثبت‌نام با شماره موبایل' : 'ورود با کد پیامکی';
    section.querySelector('p').textContent = host.dataset.authMode === 'signup' ? 'کد یک‌بارمصرف برای ساخت حساب به شماره شما پیامک می‌شود.' : 'کد یک‌بارمصرف به شماره حساب شما پیامک می‌شود.';
    host.prepend(section);
    const phoneInput = section.querySelector('#otpPhone'), codeInput = section.querySelector('#otpCode');
    phoneInput.dir = 'ltr'; codeInput.dir = 'ltr';
    const send = section.querySelector('#otpSend'), verify = section.querySelector('#otpVerify'), message = section.querySelector('#otpMessage');
    let pending = false, sentPhone = null;
    const sentPhoneKey = 'yasbuildos.otp.sentPhone';
    try { sentPhone = normalizePhone(sessionStorage.getItem(sentPhoneKey)); if (sentPhone) phoneInput.value = sentPhone; } catch (_) {}
    function rememberPhone(phone) {
      sentPhone = phone;
      try { if (phone) sessionStorage.setItem(sentPhoneKey, phone); else sessionStorage.removeItem(sentPhoneKey); } catch (_) {}
      updateStep();
    }
    const codeStep=section.querySelector('#otpCodeStep'), stepLabel=section.querySelector('#otpStep'), editPhone=section.querySelector('#otpEditPhone');
    function updateStep() {
      codeStep.hidden=!sentPhone;
      stepLabel.textContent=sentPhone?'مرحله ۲ از ۲: کد تأیید را وارد کنید.':'مرحله ۱ از ۲: شماره موبایل را وارد کنید.';
      send.textContent=sentPhone?'ارسال دوباره کد':'دریافت کد تأیید';
    }
    updateStep();
    const timer = section.querySelector('#otpTimer');
    const timerKey = 'yasbuildos.otp.retryAfter';
    let retryAfter = 0;
    try { retryAfter = Number(localStorage.getItem(timerKey)) || 0; } catch (_) {}
    function updateTimer() {
      const seconds = Math.max(0, Math.ceil((retryAfter - Date.now()) / 1000));
      timer.textContent = seconds ? 'ارسال مجدد کد تا ' + Math.floor(seconds / 60).toLocaleString('fa-IR') + ':' + String(seconds % 60).padStart(2, '0').replace(/[0-9]/g, n => '۰۱۲۳۴۵۶۷۸۹'[Number(n)]) + ' دیگر امکان‌پذیر است.' : '';
      send.disabled = pending || seconds > 0;
    }
    updateTimer(); setInterval(updateTimer, 1000);
    phoneInput.addEventListener('input', () => { codeInput.value = ''; if (sentPhone && normalizePhone(phoneInput.value)!==sentPhone) rememberPhone(null); });
    editPhone.addEventListener('click', () => { rememberPhone(null); codeInput.value=''; message.textContent='شماره را ویرایش کنید و پس از پایان زمان، کد جدید بگیرید.'; phoneInput.focus(); });
    async function run(operation) {
      if (pending) return;
      pending = true; send.disabled = true; verify.disabled = true; phoneInput.disabled=true; codeInput.disabled=true; editPhone.disabled=true;
      try { await operation(); } catch { message.textContent = 'ارتباط برقرار نشد؛ دوباره تلاش کنید.'; }
      finally { pending = false; verify.disabled = false; phoneInput.disabled=false; codeInput.disabled=false; editPhone.disabled=false; updateTimer(); }
    }
    send.addEventListener('click', () => run(async () => {
      if (Date.now() < retryAfter) { updateTimer(); return; }
      const phone = normalizePhone(phoneInput.value);
      if (!phone) { message.textContent = 'شماره موبایل معتبر ایران وارد کنید.'; return; }
      rememberPhone(null);
      const {error} = await client.auth.signInWithOtp({phone, options:{shouldCreateUser:host.dataset.authMode !== 'login-sms'}});
      if (error) { if (normalizePhone(phoneInput.value) === phone) message.textContent = 'ارسال کد انجام نشد؛ شماره و وضعیت سرویس را بررسی کنید.'; return; }
      retryAfter = Date.now() + 120000; try { localStorage.setItem(timerKey, String(retryAfter)); } catch (_) {} updateTimer();
      rememberPhone(phone);
      if (normalizePhone(phoneInput.value) !== phone) { message.textContent = 'کد به شماره قبلی ارسال شد. برای شماره جدید پس از پایان زمان دوباره درخواست کنید.'; return; }
      message.textContent = 'درخواست ثبت شد؛ دریافت پیامک ممکن است کمی زمان ببرد. اگر کد نرسید دوباره تلاش کنید.';
    }));
    verify.addEventListener('click', () => run(async () => {
      const phone = normalizePhone(phoneInput.value), token = normalizeCode(codeInput.value);
      if (!sentPhone || phone !== sentPhone || !token) { message.textContent = 'ابتدا کد را درخواست کنید و کد شش‌رقمی را وارد کنید.'; return; }
      message.textContent = 'در حال بررسی کد و ورود به حساب…';
      const {error} = await client.auth.verifyOtp({phone, token, type:'sms'});
      codeInput.value = '';
      if (error) { message.textContent = 'کد نادرست یا منقضی است؛ دوباره تلاش کنید.'; return; }
      rememberPhone(null); message.textContent = 'ورود انجام شد.';
    }));
  }
  globalThis.YasPhoneAuth = {normalizePhone, normalizeCode, mount};
})();
