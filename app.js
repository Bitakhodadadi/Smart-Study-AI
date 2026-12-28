'use strict';
/* رابط کاربری Smart Study AI */
(function () {
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, { DAYS, predict, parse, schedule } = Planner;
const fa = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d }), pad = n => fa(n).padStart(2, '۰'), hm = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
const btn = (s, label, fn, c) => { const b = el('button', c, s); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), span = m => { const h = Math.floor(m / 60), r = m % 60; return [h && fa(h) + ' ساعت', r && fa(r) + ' دقیقه'].filter(Boolean).join(' و ') || '۰ دقیقه'; };
const COLORS = ['#ff5a1f', '#2f6bff', '#12954a', '#e0a100', '#8a4df0', '#0a9dbf', '#e23d86', '#5a6788', '#a0522d', '#5b8c00'], COMMON = ['ریاضی', 'علوم', 'فیزیک', 'شیمی', 'زیست', 'زبان انگلیسی', 'عربی', 'فارسی', 'دینی', 'مطالعات'];
const LEVEL = ['آسان', 'متوسط', 'سخت'];

/* ---------- ذخیره در مرورگر ---------- */
const KEY = 'smart-study-v5'; let uid = 1;
const fresh = () => ({ days: [{ day: 1, start: 1020, minutes: 120 }, { day: 3, start: 1020, minutes: 120 }], subjects: [{ id: 's1', name: 'ریاضی', score: 12, level: 2, exam: null, c: 0 }, { id: 's2', name: 'علوم', score: 15, level: 1, exam: null, c: 1 }, { id: 's3', name: 'زبان انگلیسی', score: 16.5, level: 1, exam: null, c: 2 }], goal: 17, session: 45, rest: 10, done: [], sample: true });
let S = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY)); const n = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  if (o && Array.isArray(o.days) && Array.isArray(o.subjects) && o.days.every(d => n(d.day, 0, 6) && n(d.start, 0, 1425) && n(d.minutes, 15, 480)) && o.subjects.every(s => typeof s.id === 'string' && typeof s.name === 'string' && n(s.score, 0, 20) && [0, 1, 2].includes(s.level) && (s.exam === null || n(s.exam, 0, 6)) && n(s.c, 0, 9)) && n(o.goal, 1, 20) && [25, 45, 60].includes(o.session) && [5, 10, 15].includes(o.rest) && Array.isArray(o.done)) S = o; } catch (e) { /* حافظه در دسترس نیست */ }
uid = 1 + Math.max(0, ...S.subjects.map(s => +s.id.slice(1) || 0));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* بدون ذخیره ادامه می‌دهیم */ } };
let toastT; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); };

/* ---------- روزها ---------- */
let track = null;
function toggle(day) { const i = S.days.findIndex(d => d.day === day); if (i > -1) S.days.splice(i, 1); else { const l = S.days[0]; S.days.push({ day, start: l ? l.start : 1020, minutes: l ? l.minutes : 120 }); S.days.sort((a, b) => a.day - b.day); } $('heard').textContent = ''; update(); }
for (const id of ['hero-days', 'days']) DAYS.forEach((n, i) => $(id).append(btn(n, '', () => toggle(i))));
$('say').onsubmit = e => {
  e.preventDefault(); const text = $('say-text').value.trim() || $('say-text').placeholder, r = parse(text);
  if (!r || !r.length) { $('heard').textContent = 'اسم روز را پیدا نکردم. مثلاً بنویس: یکشنبه و سه‌شنبه ساعت ۵ دو ساعت'; return; }
  $('say-text').value = text; const old = new Map(S.days.map(d => [d.day, d])), any = S.days[0] || { start: 1020, minutes: 120 };
  S.days = r.map(d => { const start = d.start ?? (old.get(d.day) || any).start; return { day: d.day, start: Math.min(1425, start), minutes: Math.min(d.minutes ?? (old.get(d.day) || any).minutes, 480) }; });
  update(); const f = S.days[0], same = S.days.every(d => d.start === f.start && d.minutes === f.minutes);
  $('heard').textContent = 'فهمیدم: ' + (same ? S.days.map(d => DAYS[d.day]).join('، ') + '، از ' + hm(f.start) + '، ' + span(f.minutes) : S.days.map(d => DAYS[d.day] + ' ' + hm(d.start) + '، ' + span(d.minutes)).join(' | ')); $('say-text').blur();
  setTimeout(() => $('board').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }), calm ? 0 : 1500);
};
function stepper(get, set, lo, hi, step, show, name) { const n = el('span', 'num'), o = el('output'), up = btn('+', name + ' بیشتر', () => go(1)), dn = btn('−', name + ' کمتر', () => go(-1)); const paint = () => { o.textContent = show(get()); up.disabled = get() >= hi; dn.disabled = get() <= lo; }, go = k => { set(clamp(get() + k * step, lo, hi)); paint(); }; n.append(up, o, dn); paint(); return n; }
function dayRows() {
  const root = $('dayrows'); root.replaceChildren(); $('same').hidden = S.days.length < 2;
  if (!S.days.length) root.append(el('p', 'none', 'هنوز روزی انتخاب نکرده‌ای. حداقل یک روز را روشن کن.'));
  for (const d of S.days) {
    const row = el('div', 'dayrow'), l = el('label', '', 'از'), sel = el('select'); sel.setAttribute('aria-label', 'ساعت شروع ' + DAYS[d.day]); const opts = new Set([d.start]); for (let m = 300; m <= 1410; m += 30) opts.add(m);
    [...opts].sort((a, b) => a - b).forEach(m => { const o = el('option', '', hm(m)); o.value = m; sel.append(o); }); sel.value = d.start; sel.onchange = () => { d.start = +sel.value; plan(); }; l.append(sel);
    row.append(el('b', '', DAYS[d.day]), l, stepper(() => d.minutes, v => { d.minutes = v; plan(); }, 15, 480, 15, m => m < 60 ? fa(m) + ' دقیقه' : m % 60 ? fa(Math.floor(m / 60)) + ':' + pad(m % 60) + ' ساعت' : fa(m / 60) + ' ساعت', 'زمان ' + DAYS[d.day])); root.append(row);
  }
}
$('same').onclick = () => { const f = S.days[0]; S.days.forEach(d => { d.start = f.start; d.minutes = f.minutes; }); update(); toast('همه روزها مثل ' + DAYS[f.day] + ' شد'); };
function seg(root, name, list, get, set) { root.replaceChildren(...list.map(([v, t]) => { const l = el('label'), i = el('input'); i.type = 'radio'; i.name = name; i.value = v; i.checked = get() === v; i.onchange = () => { set(v); plan(); }; l.append(i, el('span', '', t)); return l; })); }

/* ---------- درس‌ها ---------- */
function mine() { S.sample = false; $('sample').hidden = true; }
function subjects() {
  $('sample').hidden = !S.sample; const root = $('subjects'); root.replaceChildren();
  if (!S.subjects.length) root.append(el('p', 'none', 'یک درس اضافه کن تا برنامه ساخته شود.'));
  for (const s of S.subjects) {
    const row = el('div', 'subject'); row.style.setProperty('--c', COLORS[s.c]);
    const n = el('label', 's-name', 'درس'), i = el('input', 'field'); i.value = s.name; i.maxLength = 30; i.placeholder = 'نام درس'; i.dataset.id = s.id; i.oninput = () => { s.name = i.value; mine(); chips(); plan(); }; n.append(i);
    const g = el('div', '', 'آخرین نمره از ۲۰'); g.append(stepper(() => s.score, v => { s.score = v; mine(); plan(); }, 0, 20, .5, v => fa(v, 1), 'نمره ' + s.name));
    const v = el('div', 's-level', 'برایت چطور است؟'), sg = el('div', 'seg'); sg.setAttribute('role', 'radiogroup'); sg.setAttribute('aria-label', 'سختی ' + s.name); seg(sg, 'lv-' + s.id, LEVEL.map((t, k) => [k, t]), () => s.level, k => { s.level = k; mine(); }); v.append(sg);
    const x = el('label', '', 'امتحان این هفته'), sel = el('select'); [['', 'ندارد'], ...DAYS.map((d, k) => [k, d])].forEach(([a, b]) => { const o = el('option', '', b); o.value = a; sel.append(o); }); sel.value = s.exam ?? ''; sel.onchange = () => { s.exam = sel.value === '' ? null : +sel.value; mine(); plan(); }; x.append(sel);
    row.append(n, g, v, x, btn('×', 'حذف ' + (s.name || 'درس'), () => { S.subjects = S.subjects.filter(o => o !== s); mine(); subjects(); plan(); }, 'x')); root.append(row);
  }
  chips();
}
function addSubject(name) { if (S.subjects.length >= 10) return toast('حداکثر ۱۰ درس'); const used = S.subjects.map(s => s.c), s = { id: 's' + uid++, name, score: 14, level: 1, exam: null, c: COLORS.findIndex((_, i) => !used.includes(i)) }; S.subjects.push(s); mine(); subjects(); plan(); if (!name) document.querySelector(`[data-id="${s.id}"]`).focus(); }
function chips() { const have = S.subjects.map(s => s.name.trim()); $('chips').replaceChildren(...COMMON.filter(n => !have.includes(n)).map(n => btn('+ ' + n, '', () => addSubject(n))), btn('+ درس دیگر', '', () => addSubject(''))); }
$('clear').onclick = () => { S.subjects = []; mine(); subjects(); plan(); };
function goal() { $('goal').textContent = fa(S.goal, 1); $('goal-up').disabled = S.goal >= 20; $('goal-down').disabled = S.goal <= 10; }
$('goal-up').onclick = () => { S.goal = Math.min(20, S.goal + .5); goal(); plan(); }; $('goal-down').onclick = () => { S.goal = Math.max(10, S.goal - .5); goal(); plan(); };

/* ---------- تابلوی هفته ---------- */
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7Z" fill="currentColor"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>';
let R = null; const today = () => (new Date().getDay() + 1) % 7, sub = id => S.subjects.find(s => s.id === id), nameOf = id => sub(id).name.trim() || 'درس بی‌نام';
function plan() {
  const before = new Map([...document.querySelectorAll('.ses')].map(e => [e.dataset.key, e.getBoundingClientRect()]));
  R = schedule(S.subjects, S.days, S); S.done = S.done.filter(k => R.sessions.some(x => x.key === k)); save();
  $('notes').replaceChildren(...R.notes.map(n => el('p', '', { late: `${DAYS[n.day]} به نیمه‌شب می‌خورد؛ برنامه را تا ۲۴:۰۰ چیدم.`, sleep: `${DAYS[n.day]} بعد از ساعت ۲۳ تمام می‌شود. اگر می‌توانی زودتر شروع کن تا خوابت کم نشود.`, skipped: `برای ${n.id ? nameOf(n.id) : ''} جا نشد. زمان را بیشتر یا جلسه‌ها را کوتاه‌تر کن.`, exam: `قبل از امتحان ${n.id ? nameOf(n.id) : ''} در ${DAYS[n.day]} هیچ روز مطالعه‌ای نداری. یک روز قبل از آن اضافه کن.` }[n.type])));
  const cols = $('cols'); cols.style.setProperty('--n', Math.min(4, Math.max(1, S.days.length))); cols.replaceChildren(); const ok = R.sessions.length > 0;
  $('board-title').textContent = ok ? `${fa(R.sessions.length)} جلسه در ${fa(S.days.length)} روز` : 'برنامه هنوز خالی است'; $('board').querySelector('.actions').hidden = $('lap').hidden = !ok;
  if (!ok) { cols.style.setProperty('--n', 1); cols.append(el('p', 'blank', S.days.length ? 'حداقل یک درس اضافه کن.' : 'حداقل یک روز مطالعه انتخاب کن.')); }
  else for (const d of S.days) {
    const list = R.sessions.filter(x => x.day === d.day), col = el('div', 'col' + (d.day === today() ? ' today' : '')), h = el('h4', '', DAYS[d.day]); h.append(el('small', '', d.day === today() ? 'امروز' : span(list.reduce((a, x) => a + x.minutes, 0)))); col.append(h);
    list.forEach((x, i) => {
      if (i) col.append(el('p', 'brk', fa(S.rest) + ' دقیقه استراحت')); const s = sub(x.subject), c = el('article', 'ses' + (S.done.includes(x.key) ? ' done' : '')); c.dataset.key = x.key; c.style.setProperty('--c', COLORS[s.c]); c.style.setProperty('--m', x.minutes);
      const b = el('div', 'btns'), p = btn('', 'شروع تایمر ' + nameOf(x.subject), () => openTimer(x)), t = btn('', 'انجام شد: ' + nameOf(x.subject), () => mark(x.key), 'tick'); p.innerHTML = PLAY; t.innerHTML = TICK; t.setAttribute('aria-pressed', S.done.includes(x.key)); b.append(p, t);
      c.append(el('b', '', nameOf(x.subject)), el('span', 'when', hm(x.start) + ' تا ' + hm(x.start + x.minutes)), b, el('span', 'task', x.task)); col.append(c);
    }); cols.append(col);
  }
  if (!calm) document.querySelectorAll('.ses').forEach((e, i) => { const a = before.get(e.dataset.key), b = e.getBoundingClientRect(); if (a) { const dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) > 3) e.animate([{ transform: `translate(${dx}px,${dy}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }], { duration: 480, easing: 'cubic-bezier(.2,.9,.2,1)' }); } else e.animate([{ transform: 'translateX(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: Math.min(i, 8) * 40, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' }); });
  lap(); linkRow();
}
function mark(key, on) {
  const i = S.done.indexOf(key), add = on ?? i < 0; if (add === i > -1) return; if (add) S.done.push(key); else S.done.splice(i, 1); save();
  const c = document.querySelector(`[data-key="${key}"]`); c.classList.toggle('done', add); c.querySelector('.tick').setAttribute('aria-pressed', add); lap();
  if (S.done.length === R.sessions.length) { $('board').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); setTimeout(party, 700); toast('خط پایان! همه جلسه‌های این هفته تمام شد.'); }
}

/* پیست پیشرفت */
let carAt = null, lapRaf = 0;
function lap() {
  const box = $('lap'); if (!R || !R.sessions.length) return; const W = box.clientWidth || 800, H = W < 600 ? 104 : 118, n = R.sessions.length, a = W < 600 ? 20 : 26, x0 = W - 36, x1 = 40;
  let d = `M${x0} ${H / 2}`; const turns = W < 600 ? 2 : 4, seg = (x0 - x1) / turns; for (let i = 0; i < turns; i++) { const x = x0 - i * seg, s = i % 2 ? 1 : -1; d += `C${x - seg * .3} ${H / 2 + s * a * 1.3},${x - seg * .7} ${H / 2 + s * a * 1.3},${x - seg} ${H / 2}`; }
  let flag = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) flag += `<rect x="${x1 - 14 + c * 7}" y="${H / 2 - 21 + r * 7}" width="7" height="7" fill="${(r + c) % 2 ? '#fff' : '#0d1440'}"/>`;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}"><path d="${d}" fill="none" stroke="#fff" stroke-width="42"/><path d="${d}" fill="none" stroke="#e8332a" stroke-width="42" stroke-dasharray="16 16"/><path d="${d}" fill="none" stroke="#353d63" stroke-width="34"/><path id="lp" d="${d}" fill="none" stroke="#7f8bc0" stroke-width="2" stroke-dasharray="12 12"/><path id="ld" d="${d}" fill="none" stroke="#ffc91f" stroke-width="5" pathLength="100" stroke-dasharray="0 100"/>${flag}<g id="lm"></g><g id="lc"><rect x="-19" y="-7" width="36" height="14" rx="6" fill="#ff5a1f"/><rect x="-19" y="-2" width="36" height="4" fill="#fff"/><rect x="-22" y="-12" width="7" height="24" rx="2" fill="#fff"/><rect x="13" y="-12" width="6" height="24" rx="2" fill="#fff"/><g fill="#0d1440"><rect x="-13" y="-14" width="11" height="6" rx="2"/><rect x="-13" y="8" width="11" height="6" rx="2"/><rect x="5" y="-14" width="9" height="6" rx="2"/><rect x="5" y="8" width="9" height="6" rx="2"/></g><circle r="4.500" cx="-2" fill="#ffc91f" stroke="#0d1440" stroke-width="2"/></g></svg>`;
  const p = box.querySelector('#lp'), L = p.getTotalLength(), end = L * .985, to = S.done.length / n; $('board-sub').textContent = S.done.length ? `${fa(S.done.length)} از ${fa(n)} جلسه تمام شده` : 'هر جلسه‌ای را که تمام کردی تیک بزن تا ماشینت جلو برود.';
  box.querySelector('#lm').innerHTML = R.sessions.map((_, i) => { const q = p.getPointAtLength(end * (i + 1) / n); return i < n - 1 ? `<circle cx="${q.x}" cy="${q.y}" r="4" fill="#fff"/>` : ''; }).join('');
  const put = v => { const l = end * v, q = p.getPointAtLength(l), z = p.getPointAtLength(Math.min(L, l + 2)), y = p.getPointAtLength(Math.max(0, l - 2)); box.querySelector('#lc').setAttribute('transform', `translate(${q.x} ${q.y}) rotate(${Math.atan2(z.y - y.y, z.x - y.x) * 57.3})`); box.querySelector('#ld').setAttribute('stroke-dasharray', `${l / L * 100} 100`); };
  cancelAnimationFrame(lapRaf); const from = carAt ?? to; if (calm || from === to) { carAt = to; return put(to); } const t0 = performance.now(); (function f(t) { const k = clamp((t - t0) / 1100, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; carAt = from + (to - from) * e; put(carAt); if (k < 1) lapRaf = requestAnimationFrame(f); else carAt = to; })(t0);
}
let lapW = 0; new ResizeObserver(e => { const w = e[0].contentRect.width; if (w && Math.abs(w - lapW) > 2) { lapW = w; lap(); } }).observe($('lap'));
function party() { if (calm) return; const r = $('lap').getBoundingClientRect(); for (let i = 0; i < 46; i++) { const b = el('i', 'bit'); b.style.cssText = `left:${r.left + 40}px;top:${r.top + 50}px;background:${['#fff', '#0d1440', '#ffc91f', '#ff5a1f'][i % 4]}`; document.body.append(b); const x = 60 + Math.random() * Math.min(520, innerWidth * .7), y = -120 - Math.random() * 240; b.animate([{ transform: 'none' }, { transform: `translate(${x * .7}px,${y}px) rotate(${x}deg)`, offset: .4, easing: 'ease-in' }, { transform: `translate(${x}px,${360}px) rotate(${x * 4}deg)`, opacity: 0 }], { duration: 1700 + Math.random() * 900, easing: 'cubic-bezier(.1,.7,.4,1)' }).finished.then(() => b.remove(), () => b.remove()); } }

/* ---------- خروجی‌ها ---------- */
$('copy').onclick = async () => { const t = S.days.map(d => DAYS[d.day] + '\n' + R.sessions.filter(x => x.day === d.day).map(x => `${hm(x.start)} تا ${hm(x.start + x.minutes)}  ${nameOf(x.subject)} (${x.task})`).join('\n')).join('\n\n'); let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { const a = el('textarea'); a.value = t; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); } toast(ok ? 'متن برنامه کپی شد' : 'مرورگر اجازه کپی نداد'); };
$('ics').onclick = () => {
  const p = n => String(n).padStart(2, '0'), f = (d, m) => { const q = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m); return `${q.getFullYear()}${p(q.getMonth() + 1)}${p(q.getDate())}T${p(q.getHours())}${p(q.getMinutes())}00`; }, esc = s => s.replace(/[\\;,]/g, '\\$&'), now = new Date(), stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = R.sessions.map((x, i) => { const d = new Date(now); d.setDate(d.getDate() + (x.day - today() + 7) % 7); return ['BEGIN:VEVENT', `UID:${stamp}-${i}@smart-study`, 'DTSTAMP:' + stamp, 'DTSTART:' + f(d, x.start), 'DTEND:' + f(d, x.start + x.minutes), 'SUMMARY:' + esc(nameOf(x.subject)), 'DESCRIPTION:' + esc(x.task), 'RRULE:FREQ=WEEKLY;COUNT=4', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(nameOf(x.subject)), 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
  const u = URL.createObjectURL(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Smart Study AI//FA\r\n' + ev.join('\r\n') + '\r\nEND:VCALENDAR\r\n'], { type: 'text/calendar' })), a = el('a'); a.href = u; a.download = 'smart-study.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('فایل تقویم دانلود شد؛ بازش کن تا ۴ هفته اضافه شود');
};
$('again').onclick = () => { S.done = []; save(); plan(); toast('هفته تازه شروع شد'); };

/* ---------- تایمر جلسه ---------- */
let T = null, tick = 0; const dlg = $('timer'), lights = [...$('lights').children];
function openTimer(x) { T = { x, total: x.minutes * 60, left: x.minutes * 60, end: 0, run: false }; $('t-name').textContent = nameOf(x.subject); $('t-task').textContent = x.task; $('t-go').textContent = 'شروع'; $('t-go').disabled = false; lights.forEach(l => l.className = ''); paintT(); dlg.showModal(); }
function paintT() { const s = Math.max(0, Math.ceil(T.left)); $('t-time').textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); $('t-ring').style.strokeDashoffset = 100 - T.left / T.total * 100; }
$('t-go').onclick = async () => {
  const me = T; if (me.run) { me.run = false; clearInterval(tick); $('t-go').textContent = 'ادامه'; return; }
  if (!me.end && !calm) { $('t-go').disabled = true; for (const l of lights) { l.className = 'r'; await new Promise(r => setTimeout(r, 480)); if (T !== me || !dlg.open) return; } $('t-go').disabled = false; } lights.forEach(l => l.className = 'g');
  me.run = true; me.end = Date.now() + me.left * 1000; $('t-go').textContent = 'توقف'; clearInterval(tick); tick = setInterval(() => { me.left = (me.end - Date.now()) / 1000; if (me.left <= 0) { me.left = 0; finish(); toast('وقت این جلسه تمام شد. آفرین!'); } else paintT(); }, 250);
};
function finish() { const k = T.x.key; dlg.close(); if (R.sessions.some(x => x.key === k)) mark(k, true); }
$('t-done').onclick = finish; $('t-close').onclick = () => dlg.close(); dlg.onclose = () => { clearInterval(tick); if (T) T.run = false; };

/* ---------- پیش‌بینی نمره ---------- */
const METRICS = [['Hours_Studied', 'ساعت مطالعه در هفته', 1, 44, 20, ' ساعت'], ['Attendance', 'حضور در کلاس', 60, 100, 80, '٪'], ['Previous_Scores', 'نمره‌های قبلی از ۱۰۰', 50, 100, 75, ''], ['Tutoring_Sessions', 'کلاس کمکی در ماه', 0, 8, 1, ' جلسه'], ['Sleep_Hours', 'خواب شبانه', 4, 10, 7, ' ساعت'], ['Physical_Activity', 'ورزش در هفته', 0, 6, 3, ' ساعت']];
const LMH = [['Low', 'کم'], ['Medium', 'متوسط'], ['High', 'زیاد']], YN = [['No', 'خیر'], ['Yes', 'بله']], SELECTS = [['Motivation_Level', 'انگیزه', LMH, 'Medium'], ['Access_to_Resources', 'دسترسی به کتاب و منابع', LMH, 'Medium'], ['Internet_Access', 'اینترنت', YN, 'Yes'], ['Extracurricular_Activities', 'فعالیت فوق‌برنامه', YN, 'Yes']];
for (const [id, name, min, max, def, unit] of METRICS) { const b = el('div', 'range'), h = el('div'), l = el('label', '', name), o = el('output'), i = el('input'); l.htmlFor = o.htmlFor = id; Object.assign(i, { type: 'range', id, min, max, step: 1, value: def }); i.oninput = score; o.id = id + '-o'; o.dataset.unit = unit; h.append(l, o); b.append(h, i); $('ranges').append(b); }
for (const [id, name, opts, def] of SELECTS) { const l = el('label', '', name), s = el('select'); s.id = id; opts.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; s.append(o); }); s.value = def; s.onchange = score; l.append(s); $('selects').append(l); }
const inputs = () => { const x = {}; METRICS.forEach(([id]) => x[id] = +$(id).value); SELECTS.forEach(([id]) => x[id] = $(id).value); return x; };
const G0 = 55, G1 = 85, ang = v => (-120 + (clamp(v, G0, G1) - G0) / (G1 - G0) * 240) * Math.PI / 180, pt = (a, r) => [200 + Math.sin(a) * r, 178 - Math.cos(a) * r], arc = (a, b, r) => { const p = pt(ang(a), r), q = pt(ang(b), r); return `M${p}A${r} ${r} 0 ${ang(b) - ang(a) > Math.PI ? 1 : 0} 1 ${q}`; };
{ let s = `<path d="${arc(G0, G1, 152)}" stroke="#2b356f" stroke-width="22" fill="none"/><path d="${arc(75, G1, 152)}" stroke="#ff5a1f" stroke-width="22" fill="none"/>`; for (let v = G0; v <= G1; v++) { const big = v % 5 === 0, p = pt(ang(v), 138), q = pt(ang(v), big ? 118 : 128); s += `<path d="M${p}L${q}" stroke="${big ? '#fff' : '#7f8bc0'}" stroke-width="${big ? 4 : 2}"/>`; if (big) { const t = pt(ang(v), 97); s += `<text x="${t[0]}" y="${t[1] + 8}" fill="#fff" font-size="23" font-family="Lalezar,Vazirmatn" text-anchor="middle">${fa(v)}</text>`; } } $('gauge').innerHTML = s + '<g id="needle"><path d="M194 190L198.500 52h3L206 190Z" fill="#ffc91f"/></g><circle cx="200" cy="178" r="17" fill="#fff"/><circle cx="200" cy="178" r="7" fill="#0d1440"/>'; }
let nv = G0, nd = 0, nto = G0, nraf = 0, nl = 0;
function needle(t) { const dt = Math.min(.03, (t - nl) / 1000 || .016); nl = t; nd += ((nto - nv) * 90 - nd * 9) * dt; nv += nd * dt; if (calm) { nv = nto; nd = 0; } $('needle').setAttribute('transform', `rotate(${ang(nv) * 180 / Math.PI + (calm ? 0 : Math.sin(t / 45) * .35)} 200 178)`); $('score').textContent = Math.abs(nto - nv) + Math.abs(nd) > .02 ? fa(nv, 1) : fa(nto, 1); nraf = gSeen && (!calm && true) ? requestAnimationFrame(needle) : 0; }
let gSeen = false; new IntersectionObserver(e => { gSeen = e[0].isIntersecting; if (gSeen && !nraf) { nl = performance.now(); nraf = requestAnimationFrame(needle); } }).observe($('gauge'));
function score() {
  const x = inputs(), y = predict(SMART_MODEL, x); METRICS.forEach(([id, , min, max]) => { const i = $(id), t = fa(i.value) + $(id + '-o').dataset.unit; $(id + '-o').textContent = t; i.setAttribute('aria-valuetext', t); i.style.setProperty('--p', (i.value - min) / (max - min) * 100 + '%'); });
  nto = y; if (!nraf) $('score').textContent = fa(y, 1); if (calm) requestAnimationFrame(needle); $('score-sub').textContent = 'از ۱۰۰، با خطای معمول ۰٫۴۵ نمره روی داده آزمون';
  const list = [['Hours_Studied', 5, '۵ ساعت مطالعه بیشتر در هفته'], ['Attendance', 10, '۱۰٪ حضور بیشتر در کلاس'], ['Tutoring_Sessions', 1, 'یک کلاس کمکی بیشتر در ماه']].filter(([k, d]) => x[k] + d <= METRICS.find(m => m[0] === k)[3]).map(([k, d, t]) => [k, d, t, predict(SMART_MODEL, { ...x, [k]: x[k] + d }) - y]).sort((a, b) => b[3] - a[3]);
  $('scenarios').replaceChildren(...list.map(([k, d, t, g]) => { const b = btn('', '', () => { $(k).value = x[k] + d; score(); }); b.append(el('span', '', t), el('b', '', '+' + fa(g, 1) + ' نمره')); return b; })); if (!list.length) $('scenarios').append(el('p', '', 'همه اهرم‌ها نزدیک بیشترین مقدارند.')); linkRow();
}
$('reset').onclick = () => { METRICS.forEach(m => $(m[0]).value = m[4]); SELECTS.forEach(m => $(m[0]).value = m[3]); score(); }; $('predict-form').onsubmit = e => e.preventDefault();
function linkRow() { const root = $('link'); if (!R || !R.minutes) return root.replaceChildren(); root.replaceChildren(el('span', '', `مطالعه‌ی خالص این برنامه ${span(R.minutes)} در هفته است.`), btn('با این ساعت‌ها نمره‌ام چند می‌شود؟', '', () => { $('Hours_Studied').value = clamp(Math.round(R.minutes / 60), 1, 44); score(); $('predict').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); })); }

/* ---------- شروع ---------- */
function update() { for (const id of ['hero-days', 'days']) [...$(id).children].forEach((b, i) => b.setAttribute('aria-pressed', S.days.some(d => d.day === i))); dayRows(); plan(); track?.days(S.days.map(d => d.day)); }
seg($('session'), 'session', [[25, '۲۵ دقیقه'], [45, '۴۵'], [60, '۶۰']], () => S.session, v => S.session = v); seg($('rest'), 'rest', [[5, '۵ دقیقه'], [10, '۱۰'], [15, '۱۵']], () => S.rest, v => S.rest = v);
goal(); subjects(); update(); score();
if (!calm) { $('race').classList.add('wait'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { $('race').classList.remove('wait'); o.disconnect(); } }, { threshold: .6 }).observe($('race')); }
const start3d = async () => { try { await document.fonts.load('80px Lalezar', 'شنبه'); } catch (e) { /* فونت پیش‌فرض */ } const s = el('script'); s.src = 'lib/track.js'; s.onload = () => { try { track = createTrack($('track'), $('track'), DAYS, toggle); track.days(S.days.map(d => d.day)); } catch (e) { console.warn('نمای سه‌بعدی اجرا نشد', e); document.body.classList.add('nogl'); } }; document.body.append(s); };
if (document.readyState === 'complete') start3d(); else addEventListener('load', start3d);
})();
