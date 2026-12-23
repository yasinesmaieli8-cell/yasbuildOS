import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const token = process.env.TELEGRAM_BOT_TOKEN;
const admin = Number(process.env.TELEGRAM_ADMIN_ID);
if (!token || !Number.isSafeInteger(admin) || admin <= 0) throw Error('Set TELEGRAM_BOT_TOKEN and numeric TELEGRAM_ADMIN_ID');
const dbPath = resolve(process.env.SUPPORT_DB_PATH || 'support-bot/data/support.sqlite');
mkdirSync(dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS state (user_id INTEGER PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS faq (id INTEGER PRIMARY KEY, category TEXT NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL, keywords TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS tickets (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL, username TEXT NOT NULL, category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, ticket_id INTEGER NOT NULL REFERENCES tickets(id), sender TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', file_type TEXT, file_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER NOT NULL, method TEXT NOT NULL, payload TEXT NOT NULL, sent INTEGER NOT NULL DEFAULT 0, retry_at TEXT);
CREATE TABLE IF NOT EXISTS updates (id INTEGER PRIMARY KEY);`);
const query = (sql, ...args) => db.prepare(sql).all(...args);
const one = (sql, ...args) => db.prepare(sql).get(...args);
const run = (sql, ...args) => db.prepare(sql).run(...args);
const states = { new:'جدید', waiting:'در انتظار پاسخ مدیر', reviewing:'در حال بررسی', answered:'پاسخ داده شده', closed:'بسته شده' };
const categories = { site:'پشتیبانی سایت YAS BUILD', tools:'پشتیبانی ابزارهای محاسباتی', course:'پشتیبانی دوره‌های آموزشی', account:'مشکلات حساب کاربری و ورود', payment:'پرداخت و اشتراک', other:'سایر موارد' };
const button = (text, data) => ({ text, callback_data:data });
const keyboard = rows => ({ inline_keyboard:rows });
const back = [button('بازگشت به منوی اصلی','home')];
const normalize = text => text.normalize('NFKC').toLocaleLowerCase('fa').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ').trim();
function queue(chat, text, rows = []) {
  run('INSERT INTO outbox(chat_id,method,payload) VALUES(?,?,?)', chat, 'sendMessage', JSON.stringify({ text, ...(rows.length ? {reply_markup:keyboard(rows)} : {}) }));
}
function queueFile(chat, file) {
  if (!file?.file_id) return;
  const method = file.file_type === 'photo' ? 'sendPhoto' : 'sendDocument';
  queue(chat, 'فایل پیوست:');
  run('INSERT INTO outbox(chat_id,method,payload) VALUES(?,?,?)', chat, method, JSON.stringify({ [file.file_type === 'photo' ? 'photo' : 'document']:file.file_id }));
}
function setState(id, value) { run('INSERT INTO state(user_id,value) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET value=excluded.value', id, JSON.stringify(value)); }
function getState(id) { try { return JSON.parse(one('SELECT value FROM state WHERE user_id=?', id)?.value || '{}'); } catch { return {}; } }
function home(id) {
  setState(id, {});
  queue(id, 'مرکز پشتیبانی YAS BUILD\n\nبرای مشاهده راهنما، موضوع خود را انتخاب کنید؛ یا درخواست جدید ثبت و وضعیت آن را پیگیری کنید.', [
    ...Object.entries(categories).filter(([key]) => key !== 'other').map(([key,label]) => [button(label,'faqcat:'+key)]),
    [button('سؤالات متداول','faq')], [button('ثبت درخواست جدید','new')], [button('ارتباط با پشتیبانی انسانی','new')], [button('پیگیری درخواست','tickets')]
  ]);
}
function faqs(id, category) {
  const rows = category ? query('SELECT * FROM faq WHERE active=1 AND category=? ORDER BY id LIMIT 50',category) : query('SELECT * FROM faq WHERE active=1 ORDER BY id LIMIT 50');
  queue(id, rows.length ? 'سؤال خود را انتخاب کنید:' : 'هنوز پاسخ تأییدشده‌ای در این بخش ثبت نشده است. می‌توانید درخواست خود را ثبت کنید.', [...rows.map(item => [button(item.question,'answer:'+item.id)]), [button('ثبت درخواست','new')], back]);
}
function ticketList(id, isAdmin = false, status = '', page = 0) {
  page = Number.isSafeInteger(page) && page >= 0 ? Math.min(page, 100000) : 0;
  const where = isAdmin ? (status ? 'WHERE status=?' : '') : 'WHERE user_id=?';
  const args = isAdmin ? (status ? [status] : []) : [id];
  const rows = query(`SELECT * FROM tickets ${where} ORDER BY id DESC LIMIT 11 OFFSET ?`, ...args, page * 10);
  const navigation = [];
  const prefix = isAdmin ? 'list:'+(status || 'all')+':' : 'tickets:';
  if (page > 0) navigation.push(button('صفحه قبل',prefix+(page-1)));
  if (rows.length > 10) navigation.push(button('صفحه بعد',prefix+(page+1)));
  queue(id, (rows.length ? 'درخواست موردنظر را انتخاب کنید:' : 'درخواستی در این بخش وجود ندارد.')+'\nصفحه '+(page+1), [...rows.slice(0,10).map(t => [button('#'+t.id+' · '+(states[t.status] || t.status), 'ticket:'+t.id)]), ...(navigation.length ? [navigation] : []), isAdmin ? [button('بازگشت به مدیریت','admin')] : back]);
}
function showTicket(id, ticketId) {
  const ticket = one('SELECT * FROM tickets WHERE id=?',ticketId);
  if (!ticket || (id !== admin && ticket.user_id !== id)) return queue(id,'دسترسی به این درخواست امکان‌پذیر نیست.',[back]);
  const messages = query('SELECT * FROM messages WHERE ticket_id=? ORDER BY id DESC LIMIT 15',ticket.id).reverse();
  const history = messages.map(m => (m.sender === 'admin' ? 'پشتیبانی' : 'کاربر')+': '+(m.body || 'فایل پیوست')).join('\n\n').slice(-3000);
  const identity = id === admin ? `\nکاربر: ${ticket.name}\nشناسه: ${ticket.user_id}\nنام کاربری: ${ticket.username || 'ثبت نشده'}` : '';
  const rows = [[button('ارسال پیام','reply:'+ticket.id)]];
  if (id === admin) rows.push(...Object.entries(states).map(([key,label]) => [button(label,'status:'+ticket.id+':'+key)]));
  rows.push(id === admin ? [button('بازگشت به مدیریت','admin')] : [button('درخواست‌های من','tickets')], back);
  queue(id, `درخواست #${ticket.id}\nموضوع: ${categories[ticket.category] || ticket.category}\nوضعیت: ${states[ticket.status]}\nتاریخ UTC: ${ticket.created_at}${identity}\n\n${history}`,rows);
  for (const message of messages) if (message.file_id) queueFile(id,message);
}
function adminMenu(id) {
  if (id !== admin) return queue(id,'دسترسی مجاز نیست.');
  const rows = Object.entries(states).map(([key,label]) => [button(label,'list:'+key)]);
  rows.push([button('همه درخواست‌ها','list:all')],[button('جست‌وجو با شماره','search')],[button('آمار درخواست‌ها','stats')],[button('مدیریت سؤالات متداول','managefaq')],back);
  queue(id,'پنل مدیریت پشتیبانی:',rows);
}
function notify(ticket, text) { queue(admin, `🔔 درخواست #${ticket.id}\nموضوع: ${categories[ticket.category] || ticket.category}\nکاربر: ${ticket.name}\nپیام: ${text.slice(0,900) || 'فایل پیوست'}\nوضعیت: ${states[ticket.status]}`,[[button('مشاهده درخواست','ticket:'+ticket.id)]]); }
function fileFrom(message) {
  if (message.document) {
    if ((message.document.file_size || 0) > 20*1024*1024) return {error:true};
    return {file_type:'document',file_id:message.document.file_id};
  }
  if (message.photo?.length) {
    const photo = message.photo.at(-1);
    if ((photo.file_size || 0) > 20*1024*1024) return {error:true};
    return {file_type:'photo',file_id:photo.file_id};
  }
  return null;
}
function processCallback(id, data) {
  const [action, arg, extra] = data.split(':');
  const numericActions = ['answer','ticket','reply','status','faqitem','faqtoggle','faqedit','faqdeleteconfirm','faqdelete'];
  if (numericActions.includes(action) && (!/^\d+$/.test(arg || '') || !Number.isSafeInteger(Number(arg)) || Number(arg) <= 0)) return queue(id,'درخواست نامعتبر است.',[back]);
  if (action === 'home') return home(id);
  if (action === 'faq') return faqs(id);
  if (action === 'faqcat' && categories[arg]) return faqs(id,arg);
  if (action === 'answer') { const item = one('SELECT * FROM faq WHERE id=? AND active=1',Number(arg)); return item ? queue(id,item.question+'\n\n'+item.answer,[[button('سؤالات متداول','faq')],[button('ثبت درخواست','new')],back]) : queue(id,'این پاسخ در دسترس نیست.',[back]); }
  if (action === 'new') { setState(id,{mode:'category'}); return queue(id,'موضوع درخواست را انتخاب کنید:',[...Object.entries(categories).map(([key,label]) => [button(label,'category:'+key)]),back]); }
  if (action === 'category' && categories[arg] && getState(id).mode === 'category') { setState(id,{mode:'draft',category:arg,body:'',files:[]}); return queue(id,'مشکل خود را بنویسید. سپس در صورت نیاز فایل بفرستید و «ثبت درخواست» را بزنید.',[[button('ثبت درخواست','submit')],back]); }
  if (action === 'submit') {
    const state = getState(id);
    if (state.mode !== 'draft' || !state.body?.trim()) return queue(id,'ابتدا توضیح مشکل را به صورت متنی بنویسید.');
    if (one("SELECT id FROM tickets WHERE user_id=? AND created_at > datetime('now','-1 minute')",id)) return queue(id,'لطفاً برای ثبت درخواست بعدی یک دقیقه صبر کنید.');
    const profile = state.profile || {};
    const result = run('INSERT INTO tickets(user_id,name,username,category) VALUES(?,?,?,?)',id,profile.name || 'کاربر',profile.username || '',state.category);
    const ticketId = Number(result.lastInsertRowid);
    run('INSERT INTO messages(ticket_id,sender,body) VALUES(?,?,?)',ticketId,'user',state.body);
    for (const file of state.files) run('INSERT INTO messages(ticket_id,sender,body,file_type,file_id) VALUES(?,?,?,?,?)',ticketId,'user','',file.file_type,file.file_id);
    setState(id,{});
    queue(id,`درخواست شما با موفقیت ثبت شد.\n\nشماره پیگیری: #${ticketId}\n\nپس از بررسی، پاسخ از طریق همین ربات برای شما ارسال خواهد شد.`,[[button('پیگیری درخواست','ticket:'+ticketId)],back]);
    notify(one('SELECT * FROM tickets WHERE id=?',ticketId),state.body);
    return;
  }
  if (action === 'tickets') { setState(id,{}); return ticketList(id,false,'',Number(arg || 0)); }
  if (action === 'ticket') return showTicket(id,Number(arg));
  if (action === 'reply') { const ticket=one('SELECT * FROM tickets WHERE id=?',Number(arg)); if (!ticket || (id !== admin && ticket.user_id !== id) || (id !== admin && ticket.status === 'closed')) return queue(id,'ارسال پیام برای این درخواست امکان‌پذیر نیست.'); setState(id,{mode:'reply',ticket:ticket.id}); return queue(id,'پیام یا فایل خود را بفرستید.',[back]); }
  if (action === 'admin') { if (id === admin) setState(id,{}); return adminMenu(id); }
  if (id !== admin) return queue(id,'دسترسی مجاز نیست.');
  if (action === 'list' && (arg === 'all' || states[arg])) { setState(id,{}); return ticketList(id,true,arg === 'all' ? '' : arg,Number(extra || 0)); }
  if (action === 'status' && states[extra]) { const ticket=one('SELECT * FROM tickets WHERE id=?',Number(arg)); if (!ticket) return queue(id,'درخواست پیدا نشد.'); if (ticket.status !== extra) { run('UPDATE tickets SET status=? WHERE id=?',extra,ticket.id); queue(ticket.user_id,`وضعیت درخواست #${ticket.id} به «${states[extra]}» تغییر کرد.`,[[button('مشاهده درخواست','ticket:'+ticket.id)]]); } return showTicket(id,ticket.id); }
  if (action === 'search') { setState(id,{mode:'search'}); return queue(id,'شماره درخواست را وارد کنید.',[back]); }
  if (action === 'stats') { const counts=query('SELECT status,COUNT(*) AS count FROM tickets GROUP BY status'); return queue(id,'آمار درخواست‌ها:\n'+Object.entries(states).map(([key,label])=>label+': '+(counts.find(c=>c.status===key)?.count || 0)).join('\n'),[[button('بازگشت به مدیریت','admin')]]); }
  if (action === 'managefaq') { setState(id,{}); const items=query('SELECT * FROM faq ORDER BY id DESC LIMIT 40'); return queue(id,'مدیریت سؤالات متداول:',[[button('افزودن سؤال','faqadd')],...items.map(f=>[button((f.active?'فعال: ':'غیرفعال: ')+f.question,'faqitem:'+f.id)]),[button('بازگشت به مدیریت','admin')]]); }
  if (action === 'faqitem') { const item=one('SELECT * FROM faq WHERE id=?',Number(arg)); if (!item) return queue(id,'سؤال پیدا نشد.'); return queue(id,item.question+'\n\n'+item.answer+'\n\nعبارت‌های مشابه: '+(item.keywords || 'ثبت نشده'),[[button(item.active?'غیرفعال کردن':'فعال کردن','faqtoggle:'+item.id)],[button('ویرایش سؤال و پاسخ','faqedit:'+item.id)],[button('ویرایش عبارت‌های مشابه','faqaliases:'+item.id)],[button('حذف سؤال','faqdeleteconfirm:'+item.id)],[button('بازگشت','managefaq')]]); }
  if (action === 'faqaliases') { if (!/^\d+$/.test(arg || '') || !one('SELECT id FROM faq WHERE id=?',Number(arg))) return queue(id,'سؤال پیدا نشد.'); setState(id,{mode:'faqaliases',faq:Number(arg)}); return queue(id,'عبارت‌های مشابه را هر کدام در یک خط بنویسید. برای پاک کردن همه، فقط خط تیره (-) بفرستید.',[[button('انصراف','managefaq')]]); }
  if (action === 'faqtoggle') { run('UPDATE faq SET active=1-active WHERE id=?',Number(arg)); return processCallback(id,'managefaq'); }
  if (action === 'faqedit') { if (!one('SELECT id FROM faq WHERE id=?',Number(arg))) return queue(id,'سؤال پیدا نشد.'); setState(id,{mode:'faqeditquestion',faq:Number(arg)}); return queue(id,'متن جدید سؤال را بفرستید.',[[button('انصراف','managefaq')]]); }
  if (action === 'faqdeleteconfirm') return queue(id,'این سؤال حذف شود؟',[[button('بله، حذف شود','faqdelete:'+Number(arg))],[button('انصراف','managefaq')]]);
  if (action === 'faqdelete') { run('DELETE FROM faq WHERE id=?',Number(arg)); queue(id,'سؤال حذف شد.'); return processCallback(id,'managefaq'); }
  if (action === 'faqadd') { setState(id,{mode:'faqcategory'}); return queue(id,'دسته را انتخاب کنید:',[...Object.entries(categories).map(([key,label])=>[button(label,'faqnewcat:'+key)]),[button('انصراف','admin')]]); }
  if (action === 'faqnewcat' && categories[arg] && getState(id).mode === 'faqcategory') { setState(id,{mode:'faqquestion',category:arg}); return queue(id,'متن سؤال را بفرستید.'); }
}
function processMessage(id, message) {
  const text=(message.text || message.caption || '').trim();
  if (text === '/myid') return queue(id,'شناسه عددی شما: '+id);
  if (text === '/start') return home(id);
  if (text === '/ticket') return ticketList(id);
  if (text === '/admin') { if (id === admin) setState(id,{}); return adminMenu(id); }
  const state=getState(id);
  if (state.mode === 'search' && id === admin) { const digits=text.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/^#/, ''); if (!/^\d+$/.test(digits) || !Number.isSafeInteger(Number(digits)) || Number(digits) <= 0) return queue(id,'شماره درخواست را به صورت عدد وارد کنید.',[[button('انصراف','admin')]]); setState(id,{}); return showTicket(id,Number(digits)); }
  if (state.mode === 'faqquestion' && id === admin && text) { setState(id,{...state,mode:'faqanswer',question:text.slice(0,200)}); return queue(id,'پاسخ تأییدشده را بفرستید.'); }
  if (state.mode === 'faqanswer' && id === admin && text) { run('INSERT INTO faq(category,question,answer) VALUES(?,?,?)',state.category,state.question,text.slice(0,3000)); setState(id,{}); queue(id,'سؤال ثبت شد.'); return processCallback(id,'managefaq'); }
  if (state.mode === 'faqeditquestion' && id === admin && text) { setState(id,{...state,mode:'faqeditanswer',question:text.slice(0,200)}); return queue(id,'متن جدید پاسخ را بفرستید.'); }
  if (state.mode === 'faqeditanswer' && id === admin && text) { run('UPDATE faq SET question=?,answer=? WHERE id=?',state.question,text.slice(0,3000),state.faq); setState(id,{}); queue(id,'سؤال و پاسخ ویرایش شد.'); return processCallback(id,'managefaq'); }
  if (state.mode === 'faqaliases' && id === admin && text) { const aliases=text === '-' ? [] : [...new Set(text.split('\n').map(normalize).filter(Boolean))]; if (aliases.length > 20 || aliases.some(alias=>alias.length > 100 || alias.includes('|'))) return queue(id,'حداکثر ۲۰ عبارت، هر کدام حداکثر ۱۰۰ نویسه و بدون علامت | وارد کنید.'); run('UPDATE faq SET keywords=? WHERE id=?',aliases.join('|'),state.faq); setState(id,{}); queue(id,'عبارت‌های مشابه ذخیره شدند.'); return processCallback(id,'faqitem:'+state.faq); }
  const file=fileFrom(message);
  if (file?.error) return queue(id,'حجم فایل باید حداکثر ۲۰ مگابایت باشد.');
  if ((message.document || message.photo) && !file?.file_id) return queue(id,'فایل قابل دریافت نیست. دوباره تلاش کنید.');
  if (state.mode === 'draft') {
    if (!text && !file) return queue(id,'لطفاً متن، تصویر یا فایل بفرستید.');
    state.profile={name:[message.from.first_name,message.from.last_name].filter(Boolean).join(' ').slice(0,150),username:(message.from.username || '').slice(0,64)};
    if (text) state.body = (state.body ? state.body+'\n' : '')+text;
    if (state.body.length > 3500) { state.body=state.body.slice(0,3500); queue(id,'متن تا ۳۵۰۰ نویسه ذخیره شد.'); }
    if (file) { if (state.files.length >= 5) return queue(id,'حداکثر ۵ فایل برای هر درخواست مجاز است.'); state.files.push(file); }
    setState(id,state); return queue(id,'اطلاعات دریافت شد؛ برای تکمیل، ثبت درخواست را بزنید.',[[button('ثبت درخواست','submit')],back]);
  }
  if (state.mode === 'reply') {
    const ticket=one('SELECT * FROM tickets WHERE id=?',state.ticket);
    if (!ticket || (id !== admin && (ticket.user_id !== id || ticket.status === 'closed'))) { setState(id,{}); return queue(id,'ارسال پیام امکان‌پذیر نیست.'); }
    if (!text && !file) return queue(id,'متن یا فایل بفرستید.');
    run('INSERT INTO messages(ticket_id,sender,body,file_type,file_id) VALUES(?,?,?,?,?)',ticket.id,id === admin?'admin':'user',text.slice(0,3500),file?.file_type || null,file?.file_id || null);
    const status=id === admin?'answered':'waiting'; run('UPDATE tickets SET status=? WHERE id=?',status,ticket.id); setState(id,{});
    queue(id,'پیام شما ثبت شد.',[[button('مشاهده درخواست','ticket:'+ticket.id)],back]);
    const recipient=id === admin ? ticket.user_id : admin;
    queue(recipient,`پیام جدید در درخواست #${ticket.id}:\n${text.slice(0,3000) || 'فایل پیوست'}`,[[button('مشاهده درخواست','ticket:'+ticket.id)]]);
    if (file) queueFile(recipient,file);
    return;
  }
  if (text) {
    const normalized=normalize(text);
    const matches=query('SELECT * FROM faq WHERE active=1').filter(f=>normalize(f.question)===normalized || f.keywords.split('|').some(k=>k.trim() && normalize(k)===normalized));
    if (matches.length === 1) return queue(id,matches[0].answer,[[button('سؤالات متداول','faq')],[button('ثبت درخواست','new')],back]);
  }
  queue(id,'برای این سؤال پاسخ تأییدشده‌ای پیدا نشد. می‌توانید درخواست ثبت کنید.',[[button('ثبت درخواست','new')],[button('سؤالات متداول','faq')],back]);
}
function handle(update) {
  const message=update.message || update.callback_query?.message;
  const from=update.message?.from || update.callback_query?.from;
  if (!message || message.chat?.type !== 'private' || !from || from.id !== message.chat.id) return;
  const id=from.id;
  if (update.callback_query) processCallback(id,update.callback_query.data || ''); else processMessage(id,update.message);
}
async function api(method,payload) {
  const response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(method==='getUpdates'?40000:15000)});
  const data=await response.json();
  if (!response.ok || !data.ok) throw Error(`Telegram ${method}: HTTP ${response.status} ${String(data.description || '').slice(0,160)}`);
  return data.result;
}
async function drain() {
  for (const item of query("SELECT * FROM outbox WHERE sent=0 AND (retry_at IS NULL OR retry_at<=datetime('now')) ORDER BY id LIMIT 50")) {
    try { await api(item.method,{chat_id:item.chat_id,...JSON.parse(item.payload)}); run('UPDATE outbox SET sent=1 WHERE id=?',item.id); }
    catch (error) { console.error('Delivery failed:',error.message); run("UPDATE outbox SET retry_at=datetime('now','+5 minutes') WHERE id=?",item.id); }
  }
}
async function main() {
  console.log('YAS BUILD support bot started');
  for (;;) {
    try {
      await drain();
      const offset=Number(one("SELECT value FROM meta WHERE key='offset'")?.value || 0);
      const updates=await api('getUpdates',{offset,timeout:20,allowed_updates:['message','callback_query']});
      for (const update of updates) {
        processUpdate(update);
        if (update.callback_query?.id) api('answerCallbackQuery',{callback_query_id:update.callback_query.id}).catch(()=>{});
      }
    } catch (error) { console.error('Polling error:',error.message); await new Promise(resolve=>setTimeout(resolve,5000)); }
  }
}
function processUpdate(update) {
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!one('SELECT id FROM updates WHERE id=?',update.update_id)) { handle(update); run('INSERT INTO updates(id) VALUES(?)',update.update_id); }
    run("INSERT INTO meta(key,value) VALUES('offset',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",String(update.update_id+1));
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}
if (process.env.SUPPORT_BOT_TEST !== '1') main();
export { db, handle, one, query, processUpdate };
