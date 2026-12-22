import { calculatePayroll } from './workforce-payroll.mjs';

const storageKey = 'yasbuildos.workforce.v1';
const nav = document.querySelector('.nav');
const oldLibrary = nav.querySelector('[data-tab="tools"]');
oldLibrary.innerHTML = '<span class="ico" aria-hidden="true">▦</span>شمارش';
oldLibrary.title = 'شمارش';
const button = document.createElement('button');
button.type = 'button';
button.dataset.tab = 'workforce';
button.innerHTML = '<span class="ico" aria-hidden="true">▥</span>کارکرد';
oldLibrary.insertAdjacentElement('afterend', button);
button.title = 'کارکرد';

const countingTools = new Set(['محاسبه حجم و طرح اختلاط بتن', 'محاسبه وزن و تعداد میلگرد', 'محاسبه پی نواری و منفرد', 'برآورد دیوار آجری و بلوکی', 'محاسبه بتن و میلگرد دال', 'وزن مقاطع فولادی', 'حجم خاک‌برداری', 'متره آجرچینی', 'محاسبه گچ و خاک', 'مقدار کاشی و سرامیک', 'رنگ‌آمیزی سطوح']);
const grid = document.getElementById('toolgrid');
function filterCountingTools() {
  let count = 0;
  grid.querySelectorAll('.toolcard').forEach(card => {
    const visible = countingTools.has(card.querySelector('h3')?.textContent);
    card.hidden = !visible;
    card.style.display = visible ? '' : 'none';
    if (visible) count++;
  });
  document.getElementById('toolcount').textContent = count.toLocaleString('fa-IR') + ' ابزار';
}
new MutationObserver(filterCountingTools).observe(grid, {childList: true});
filterCountingTools();
document.querySelector('#tools h2').textContent = 'ابزارهای شمارش و برآورد';
oldLibrary.addEventListener('click', () => {
  document.getElementById('crumb').textContent = 'شمارش';
  document.getElementById('title').textContent = 'شمارش و برآورد';
  document.getElementById('subtitle').textContent = 'ابزارهای برآورد مقدار مصالح و حجم کار';
});

const section = document.createElement('section');
section.id = 'workforce';
section.className = 'tabpage';
section.innerHTML = `
  <div class="card workforce-card">
    <h2>کارکرد نیروها</h2>
    <p>ثبت نیرو، حضور روزانه و پرداخت‌ها برای هر پروژه</p>
    <p class="project-notice">اطلاعات فقط در مرورگر همین دستگاه ذخیره می‌شوند و به حساب ابری یا نسخه پشتیبان متصل نیستند. این بخش هنوز برای تسویه قطعی و استفاده مالی واقعی آماده نیست.</p>
    <div class="workforce-grid">
      <label>پروژه <select id="workProject"></select></label>
      <label>سال شمسی <input id="workYear" type="number" min="1" max="3000"></label>
      <label>ماه شمسی <select id="workMonth"></select></label>
    </div>
    <p id="workMessage" role="status" aria-live="polite"></p>
  </div>
  <div id="workEmpty" class="card empty-workspace" hidden><h2 id="workEmptyTitle"></h2><p id="workEmptyText"></p><button class="btn" id="workStart" type="button"></button></div>
  <div id="workForms" class="workforce-grid workforce-columns">
    <form class="card workforce-card" id="workWorkerForm">
      <h2>افزودن نیرو</h2>
      <label>نام و نام خانوادگی <input name="name" maxlength="100" required></label>
      <label>نوع نیرو <select name="role"><option>کارگر</option><option>استادکار</option><option>پیمانکار</option><option>سایر نیروها</option></select></label>
      <label>دستمزد روزانه (تومان) <input name="wage" inputmode="numeric" required placeholder="مثلاً ۱۰۰۰۰۰۰"></label>
      <button class="btn" type="submit">ثبت نیرو</button>
      <div id="workWorkers"></div>
    </form>
    <form class="card workforce-card" id="workAttendanceForm">
      <h2>ثبت حضور روزانه</h2>
      <label>نیرو <select name="worker" required></select></label>
      <label>تاریخ کار <input name="date" type="date" required></label>
      <label>وضعیت <select name="status"><option value="present">حاضر</option><option value="half">نیمه‌وقت</option><option value="absent">غایب</option><option value="leave">مرخصی</option></select></label>
      <label>شرح فعالیت <input name="activity" maxlength="300"></label>
      <button class="btn" type="submit">ثبت حضور</button>
      <div id="workAttendance"></div>
    </form>
    <form class="card workforce-card" id="workPaymentForm">
      <h2>ثبت پرداخت</h2>
      <label>نیرو <select name="worker" required></select></label>
      <label>نوع پرداخت <select name="type"><option value="advance">علی‌الحساب</option><option value="payment">پرداخت حقوق</option></select></label>
      <label>مبلغ پرداخت‌شده (تومان) <input name="amount" inputmode="numeric" required></label>
      <label>تاریخ پرداخت <input name="date" type="date" required></label>
      <label>شماره پیگیری یا توضیح <input name="note" maxlength="200"></label>
      <button class="btn" type="submit">ثبت پرداخت</button>
      <div id="workPayments"></div>
    </form>
  </div>
  <div id="workSummary" class="card workforce-card"><h2>خلاصه کارکرد و پرداخت ماه</h2><p>مبنای محاسبه: حضور کامل یک روز، نیمه‌وقت نیم روز و غیبت و مرخصی بدون دستمزد. پرداخت‌های ثبت‌شده فقط یک بار از دستمزد کسر می‌شوند.</p><div id="workPayroll"></div></div>`;
document.querySelector('.content').append(section);

const style = document.createElement('style');
style.textContent = '.workforce-card{margin-bottom:16px}.workforce-card label{display:grid;gap:6px;margin:12px 0}.workforce-card input,.workforce-card select{width:100%;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)}.workforce-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.workforce-card .project-item{margin-top:12px}.workforce-card p{line-height:1.9}@media(max-width:850px){.workforce-columns{grid-template-columns:1fr}}@media(max-width:550px){.workforce-grid{grid-template-columns:1fr}}';
document.head.append(style);

const element = id => document.getElementById(id);
const workerForm = element('workWorkerForm');
const attendanceForm = element('workAttendanceForm');
const paymentForm = element('workPaymentForm');
const projectSelect = element('workProject');
const yearInput = element('workYear');
const monthSelect = element('workMonth');
let addingWorker = false;
const message = text => { element('workMessage').textContent = text; };
const digits = value => value.trim().replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))).replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[,٬\s]/g, '');
const money = value => { const normalized = digits(value); if (!/^(0|[1-9]\d*)$/.test(normalized) || normalized.length > 15) throw new Error('مبلغ معتبر و غیرمنفی به تومان وارد کنید.'); return normalized; };
const id = () => crypto.randomUUID();
const initialPeriod = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {year:'numeric',month:'numeric'}).formatToParts(new Date());
yearInput.value = initialPeriod.find(part => part.type === 'year').value;
const months = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
months.forEach((name,index) => monthSelect.add(new Option(name, String(index + 1))));
monthSelect.value = initialPeriod.find(part => part.type === 'month').value;
const localToday = new Date();
localToday.setMinutes(localToday.getMinutes() - localToday.getTimezoneOffset());
attendanceForm.elements.date.value = paymentForm.elements.date.value = localToday.toISOString().slice(0,10);

let snapshot;
let state;
try {
  snapshot = localStorage.getItem(storageKey);
  state = snapshot ? JSON.parse(snapshot) : {workers:[], attendance:[], transactions:[]};
  if (!Array.isArray(state.workers) || !Array.isArray(state.attendance) || !Array.isArray(state.transactions)) throw new Error();
} catch (_) {
  state = null;
  message('اطلاعات کارکرد قابل خواندن نیست؛ برای جلوگیری از بازنویسی، ثبت اطلاعات غیرفعال است.');
}
function save() {
  if (!state) throw new Error('اطلاعات کارکرد قابل خواندن نیست.');
  if (localStorage.getItem(storageKey) !== snapshot) throw new Error('اطلاعات در زبانه دیگری تغییر کرده؛ صفحه را تازه کنید.');
  const next = JSON.stringify(state);
  localStorage.setItem(storageKey, next);
  snapshot = next;
}
function option(select, value, label) { select.add(new Option(label, value)); }
function projects() {
  const list = JSON.parse(localStorage.getItem('yasbuildos.projects.v1') || '[]');
  if (!Array.isArray(list)) throw new Error('فهرست پروژه‌ها قابل خواندن نیست.');
  return list;
}
function paragraph(container, text) { const item = document.createElement('p'); item.className = 'project-item'; item.textContent = text; container.append(item); }
function render() {
  if (!state) return;
  try {
    const previous = projectSelect.value;
    projectSelect.replaceChildren();
    option(projectSelect, '', 'پروژه محلی را انتخاب کنید');
    projects().forEach(project => option(projectSelect, project.id, project.name));
    projectSelect.value = previous;
    const projectId = projectSelect.value;
    const workers = state.workers.filter(worker => worker.projectId === projectId);
    const empty = !projectId || (!workers.length && !addingWorker);
    element('workEmpty').hidden = !empty;
    element('workForms').hidden = empty;
    element('workSummary').hidden = empty;
    element('workEmptyTitle').textContent = projectId ? 'اولین نیروی پروژه را ثبت کنید' : 'کارکرد پروژه را شروع کنید';
    element('workEmptyText').textContent = projectId ? 'پس از افزودن نیرو می‌توانید حضور و پرداخت‌های او را ثبت کنید.' : 'برای ثبت حضور نیروها ابتدا یک پروژه محلی بسازید یا از فهرست بالا انتخاب کنید.';
    element('workStart').textContent = projectId ? 'افزودن اولین نیرو' : 'ثبت پروژه جدید';
    [attendanceForm.elements.worker, paymentForm.elements.worker].forEach(select => {
      const previousWorker = select.value;
      select.replaceChildren(); option(select, '', 'انتخاب نیرو');
      workers.forEach(worker => option(select, worker.id, worker.name));
      select.value = workers.some(worker => worker.id === previousWorker) ? previousWorker : '';
    });
    const workersBox = element('workWorkers'); workersBox.replaceChildren();
    workers.forEach(worker => {
      const row = document.createElement('div'); row.className = 'project-item';
      const summary = document.createElement('p'); summary.textContent = `${worker.name} ـ ${worker.role} ـ ${BigInt(worker.wage).toLocaleString('fa-IR')} تومان در روز`;
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'btn secondary sm'; edit.textContent = 'تغییر دستمزد روزانه';
      edit.onclick = () => {
        const value = window.prompt('دستمزد روزانه جدید را به تومان وارد کنید. ثبت‌های قبلی تغییر نمی‌کنند.', worker.wage);
        if (value === null) return;
        submit(() => { worker.wage = money(value); });
      };
      row.append(summary, edit); workersBox.append(row);
    });
    const paymentsBox = element('workPayments'); paymentsBox.replaceChildren();
    state.transactions.filter(entry => entry.projectId === projectId).slice(-5).reverse().forEach(entry => {
      const worker = state.workers.find(item => item.id === entry.workerId);
      paragraph(paymentsBox, `${worker?.name || 'نیرو'} ـ ${entry.type === 'advance' ? 'علی‌الحساب' : 'پرداخت حقوق'} ـ ${BigInt(entry.amountTomans).toLocaleString('fa-IR')} تومان ـ ${entry.transactionDate}`);
    });
    const attendanceBox = element('workAttendance'); attendanceBox.replaceChildren();
    const labels = {present:'حاضر',half:'نیمه‌وقت',absent:'غایب',leave:'مرخصی'};
    state.attendance.filter(entry => entry.projectId === projectId).slice(-5).reverse().forEach(entry => {
      const worker = state.workers.find(item => item.id === entry.workerId);
      paragraph(attendanceBox, `${worker?.name || 'نیرو'} ـ ${entry.workDate} ـ ${labels[entry.status]}`);
    });
    const payrollBox = element('workPayroll'); payrollBox.replaceChildren();
    const period = {year:Number(yearInput.value), month:Number(monthSelect.value)};
    const formatter = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',timeZone:'UTC'});
    for (const worker of workers) {
      const attendance = state.attendance.filter(entry => {
        if (entry.projectId !== projectId || entry.workerId !== worker.id) return false;
        const parts = formatter.formatToParts(new Date(`${entry.workDate}T00:00:00Z`));
        return Number(parts.find(part => part.type === 'year').value) === period.year && Number(parts.find(part => part.type === 'month').value) === period.month;
      });
      const transactions = state.transactions.filter(entry => entry.projectId === projectId && entry.workerId === worker.id && entry.payrollPeriod.year === period.year && entry.payrollPeriod.month === period.month);
      const result = calculatePayroll({projectId,workerId:worker.id,period,attendance,transactions});
      paragraph(payrollBox, `${worker.name}: ${result.counts.present} روز کامل، ${result.counts.half} نیم‌روز؛ دستمزد ${BigInt(result.earnedTomans).toLocaleString('fa-IR')}، پرداخت ${ (BigInt(result.advanceTomans)+BigInt(result.paymentsTomans)).toLocaleString('fa-IR')}، مانده ${BigInt(result.balanceTomans).toLocaleString('fa-IR')} تومان`);
    }
    if (!workers.length) paragraph(payrollBox, projectId ? 'برای این پروژه هنوز نیرویی ثبت نشده است.' : 'ابتدا یک پروژه محلی انتخاب کنید.');
  } catch (_) { message('نمایش کارکرد ممکن نشد؛ داده‌های پروژه یا دوره انتخابی را بررسی کنید.'); }
}
function submit(action) {
  try { if (!projectSelect.value) throw new Error('ابتدا یک پروژه محلی انتخاب کنید.'); action(); save(); message('اطلاعات در همین مرورگر ثبت شد.'); render(); }
  catch (error) { message(error.message || 'ثبت اطلاعات انجام نشد.'); try { state = snapshot ? JSON.parse(snapshot) : {workers:[],attendance:[],transactions:[]}; } catch (_) { state = null; } }
}
workerForm.addEventListener('submit', event => { event.preventDefault(); submit(() => {
  const name = workerForm.elements.name.value.trim(); if (!name) throw new Error('نام نیرو را وارد کنید.');
  state.workers.push({id:id(),projectId:projectSelect.value,name,role:workerForm.elements.role.value,wage:money(workerForm.elements.wage.value)});
  workerForm.elements.name.value = ''; workerForm.elements.wage.value = '';
}); });
attendanceForm.addEventListener('submit', event => { event.preventDefault(); submit(() => {
  const worker = state.workers.find(item => item.id === attendanceForm.elements.worker.value && item.projectId === projectSelect.value);
  if (!worker) throw new Error('نیرو را انتخاب کنید.');
  const workDate = attendanceForm.elements.date.value;
  if (state.attendance.some(item => item.workerId === worker.id && item.projectId === projectSelect.value && item.workDate === workDate)) throw new Error('حضور این نیرو برای این تاریخ قبلاً ثبت شده است.');
  state.attendance.push({id:id(),workerId:worker.id,projectId:projectSelect.value,workDate,status:attendanceForm.elements.status.value,dailyWageTomans:worker.wage,activity:attendanceForm.elements.activity.value.trim()});
  attendanceForm.elements.activity.value = '';
}); });
paymentForm.addEventListener('submit', event => { event.preventDefault();
  if (!window.confirm('این پرداخت واقعاً انجام شده و برای ماه انتخاب‌شده ثبت شود؟')) return;
  submit(() => {
    const worker = state.workers.find(item => item.id === paymentForm.elements.worker.value && item.projectId === projectSelect.value);
    if (!worker) throw new Error('نیرو را انتخاب کنید.');
    const amount = money(paymentForm.elements.amount.value); if (amount === '0') throw new Error('مبلغ پرداخت باید بیشتر از صفر باشد.');
    state.transactions.push({id:id(),workerId:worker.id,projectId:projectSelect.value,payrollPeriod:{year:Number(yearInput.value),month:Number(monthSelect.value)},amountTomans:amount,type:paymentForm.elements.type.value,transactionDate:paymentForm.elements.date.value,note:paymentForm.elements.note.value.trim()});
    paymentForm.elements.amount.value = ''; paymentForm.elements.note.value = '';
  });
});
element('workStart').addEventListener('click', () => {
  if (!projectSelect.value) { document.querySelector('#projects > button.btn')?.click(); return; }
  addingWorker = true; render(); workerForm.elements.name.focus();
});
projectSelect.addEventListener('change', () => { addingWorker = false; render(); }); yearInput.addEventListener('change', render); monthSelect.addEventListener('change', render);
button.addEventListener('click', () => {
  document.querySelectorAll('.nav button').forEach(item => item.classList.remove('active'));
  document.querySelectorAll('.tabpage').forEach(item => item.classList.remove('show'));
  button.classList.add('active'); section.classList.add('show');
  element('crumb').textContent = 'کارکرد'; element('title').textContent = 'کارکرد نیروها';
  element('subtitle').textContent = 'ثبت حضور، دستمزد و پرداخت نیروهای پروژه'; render();
});
document.querySelectorAll('[data-dash-go="tools"]').forEach(item => { item.dataset.dashGo = 'workforce'; item.textContent = 'کارکرد نیروها'; });
if (document.getElementById('tools').classList.contains('show')) oldLibrary.click();
