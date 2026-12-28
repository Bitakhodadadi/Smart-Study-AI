'use strict';
/* منطق پروژه، بدون وابستگی به صفحه: پیش‌بینی نمره، فهمیدن جمله کاربر و چیدن برنامه هفتگی. */
const Planner = (function () {
  const DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

  /* ---------- مدل یادگیری ماشین (رگرسیون خطی) ---------- */
  function predict(model, input) {
    let y = model.intercept;
    for (const f of model.numeric) { const v = input[f.name] == null || Number.isNaN(Number(input[f.name])) ? f.default : Number(input[f.name]); y += (v - f.mean) / f.scale * f.weight; }
    for (const f of model.categorical) { const v = input[f.name] == null ? f.default : String(input[f.name]); if (Object.hasOwn(f.weights, v)) y += f.weights[v]; }
    return y;
  }

  /* ---------- «یکشنبه و سه‌شنبه ساعت ۵ دو ساعت درس می‌خونم» ---------- */
  const WORDS = { نیم: .5, یک: 1, یه: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, شیش: 6, هفت: 7, هشت: 8, نه: 9, ده: 10, یازده: 11, دوازده: 12 };
  function normalize(t) {
    return ' ' + String(t).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200f\u200e]/g, ' ').replace(/[،,.؛!؟?()]/g, ' ، ').replace(/(\d)([^\d:\s])/g, '$1 $2').replace(/([^\d:\s])(\d)/g, '$1 $2').replace(/\s+/g, ' ') + ' ';
  }
  function attributes(t) {
    const out = {}; let s = t.replace(/ (یک|یه|دو|سه|چهار|پنج|شش|شیش|هفت|هشت|نه|ده|یازده|دوازده)(?= )/g, (_, w) => ' ' + WORDS[w]);
    const am = / صبح /.test(s), pm = / (عصر|شب|بعد ?از ?ظهر|غروب|ظهر) /.test(s);
    const clock = (h, m, half) => { h = +h; m = half ? 30 : +(m || 0); if (h > 24 || m > 59) return null; if (h < 12 && !am && (pm || h <= 8)) h += 12; return h * 60 + m; };
    let r = s.match(/ از (?:ساعت )?(\d{1,2})(?::(\d\d))?( و نیم)?(?: صبح| عصر| شب| ظهر| بعد ?از ?ظهر)? تا (?:ساعت )?(\d{1,2})(?::(\d\d))?( و نیم)?(?= )/);
    if (r) { const a = clock(r[1], r[2], r[3]); let b = clock(r[4], r[5], r[6]); if (a != null && b != null) { if (b <= a) b += 720; if (b > a && b <= 1440) return { start: a, minutes: b - a }; } }
    r = s.match(/ ساعت (\d{1,2})(?::(\d\d))?( و نیم)?(?! ?(?:دقیقه|ساعت))(?= )/) || s.match(/ (\d{1,2}):(\d\d)()(?= )/) || s.match(/ از (\d{1,2})()( و نیم)?(?! ?(?:دقیقه|ساعت))(?= )/);
    if (r) { const c = clock(r[1], r[2], r[3]); if (c != null) { out.start = c; s = s.replace(r[0], ' '); } }
    r = s.match(/ (\d+(?:\.\d+)?) ساعت(?: و (نیم|\d+)(?: دقیقه)?)?(?= )/);
    if (r) out.minutes = r[1] * 60 + (r[2] === 'نیم' ? 30 : +(r[2] || 0));
    else if (/ نیم ساعت /.test(s)) out.minutes = 30;
    else if ((r = s.match(/ (\d+) دقیقه /))) out.minutes = +r[1];
    if (out.minutes) out.minutes = Math.max(15, Math.min(480, Math.round(out.minutes / 15) * 15));
    return out;
  }
  function parse(text) {
    const t = normalize(text), re = /(?<= )(?:(یک|دو|سه|چهار|پنج|1|2|3|4|5) ?)?شنبه(?= |ها)|(?<= )جمعه(?= |ها)|(?<= )(?:هر روز|همه ?ی? ?روز ?ها|کل هفته)(?= )|(?<= )(?:روز ?ها?ی? )?زوج(?= )|(?<= )(?:روز ?ها?ی? )?فرد(?= )|(?<= )آخر هفته(?= )/g;
    const at = { یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5 }, groups = []; let m, end = 0, lead = '', skip = new Set(), except = false;
    while ((m = re.exec(t))) {
      const w = m[0], between = t.slice(end, m.index); let days;
      if (/شنبه/.test(w)) days = [m[1] ? at[m[1]] || +m[1] : 0]; else if (w === 'جمعه') days = [6]; else if (/زوج/.test(w)) days = [0, 2, 4]; else if (/فرد/.test(w)) days = [1, 3, 5]; else if (w === 'آخر هفته') days = [5, 6]; else days = [0, 1, 2, 3, 4, 5, 6];
      if (/ (به ?جز|جز|غیر از|غیراز|منهای) /.test(' ' + between + ' ')) except = true; else if (!/^\s*(و|،|ها|روز|های|\s)*$/.test(between)) except = false;
      if (except) days.forEach(d => skip.add(d));
      else if (groups.length && /^(ها)?[\s،و]*(روز ?(ها ?ی?)?)?\s*$/.test(between)) groups[groups.length - 1].days.push(...days);
      else { if (groups.length) groups[groups.length - 1].text = between; else lead = between; groups.push({ days: [...days], text: '' }); }
      end = re.lastIndex;
    }
    if (!groups.length) return null;
    const last = groups[groups.length - 1]; last.text += ' ' + t.slice(end) + ' ';
    const base = attributes(' ' + lead + ' '), res = {};
    for (const g of groups) { const a = { ...base, ...attributes(' ' + g.text + ' ') }; for (const d of g.days) if (!skip.has(d)) res[d] = a; }
    return Object.keys(res).map(d => ({ day: +d, ...res[d] })).sort((a, b) => a.day - b.day);
  }

  /* ---------- چیدن هفته ----------
     subjects: [{id, name, score, level: 0|1|2, exam: null|0..6}]  نمره‌ها از ۲۰
     days: [{day, start, minutes}]  opts: {goal, session, rest} */
  function weight(s, goal) { return (1 + Math.max(0, goal - s.score)) * [.8, 1, 1.3][s.level] * (s.exam == null ? 1 : 1.5); }
  function schedule(subjects, days, { goal = 17, session = 45, rest = 10 } = {}) {
    days = [...days].sort((a, b) => a.day - b.day); const notes = [], slots = [];
    for (const d of days) {
      let left = Math.min(d.minutes, 1440 - d.start), at = d.start, n = 0;
      if (left < d.minutes) notes.push({ type: 'late', day: d.day });
      while (left >= 15) { let len = Math.min(session, left); const after = left - len - rest; if (after > 0 && after < 15) len = Math.min(len + after + rest, session + 15); slots.push({ day: d.day, start: at, minutes: len, n: n++ }); at += len + rest; left -= len + rest; }
    }
    if (!subjects.length || !slots.length) return { sessions: [], notes, minutes: 0, share: [] };
    /* سهم هر درس از جلسه‌ها: بزرگ‌ترین باقی‌مانده، و دست‌کم یک جلسه برای هر درس اگر جا باشد */
    const size = new Map(days.map(d => [d.day, slots.filter(s => s.day === d.day).length])), half = d => Math.ceil(size.get(d.day) / 2),
      /* هیچ درسی بیشتر از نصف یک روز را نمی‌گیرد؛ درس امتحان‌دار هم فقط قبل از امتحان جلسه می‌گیرد */
      cap = subjects.map(s => { const b = days.filter(d => s.exam != null && d.day < s.exam); return (b.length ? b : days).reduce((a, d) => a + half(d), 0); }), w = subjects.map(s => weight(s, goal)), N = slots.length, count = subjects.map(() => 0), rank = subjects.map((_, i) => i).sort((a, b) => w[b] - w[a]);
    if (N <= subjects.length) rank.slice(0, N).forEach(i => count[i] = 1);
    else { const sum = w.reduce((a, b) => a + b, 0); for (let k = 0; k < N; k++) { let best = -1, need = -1e9; const open = rank.filter(i => count[i] < cap[i]); (open.length ? open : rank).forEach(i => { const v = count[i] === 0 ? 1e6 + w[i] : w[i] / sum * N - count[i]; if (v > need) { need = v; best = i; } }); count[best]++; } }
    rank.filter(i => !count[i]).forEach(i => notes.push({ type: 'skipped', id: subjects[i].id }));
    /* جای هر جلسه: اول درس‌های امتحان‌دار، در روزهای قبل از امتحان؛ بعد پخش بقیه در روزهای مختلف */
    const free = new Map(days.map(d => [d.day, slots.filter(s => s.day === d.day).length])), bag = new Map(days.map(d => [d.day, []]));
    const order = [...rank].filter(i => count[i]).sort((a, b) => (subjects[a].exam ?? 9) - (subjects[b].exam ?? 9) || count[b] - count[a]);
    for (const i of order) {
      const s = subjects[i], before = days.filter(d => s.exam != null && d.day < s.exam);
      if (s.exam != null && !before.length) notes.push({ type: 'exam', id: s.id, day: s.exam });
      for (let k = 0; k < count[i]; k++) {
        const pick = list => list.filter(d => free.get(d.day) > 0).sort((a, b) => bag.get(a.day).filter(x => x === i).length - bag.get(b.day).filter(x => x === i).length || (s.exam != null ? b.day - a.day : free.get(b.day) - free.get(a.day)) || a.day - b.day)[0];
        const under = list => list.filter(d => bag.get(d.day).filter(x => x === i).length < half(d)), d = pick(under(before)) || pick(before) || pick(under(days)) || pick(days); bag.get(d.day).push(i); free.set(d.day, free.get(d.day) - 1);
      }
    }
    /* ترتیب داخل روز: درس سخت‌تر اول، و تا جای ممکن دو جلسه پشت سر هم یک درس نباشد */
    const sessions = [];
    for (const d of days) {
      const left = [...bag.get(d.day)]; let prev = -1;
      for (const slot of slots.filter(s => s.day === d.day)) {
        const n = i => left.filter(x => x === i).length, uniq = [...new Set(left)], must = uniq.find(i => i !== prev && n(i) > left.length - n(i));
        const c = must ?? uniq.filter(i => i !== prev).sort((a, b) => subjects[b].level - subjects[a].level || w[b] - w[a])[0] ?? uniq[0];
        left.splice(left.indexOf(c), 1); prev = c; sessions.push({ ...slot, subject: subjects[c].id });
      }
    }
    /* کار هر جلسه */
    for (const s of subjects) {
      const mine = sessions.filter(x => x.subject === s.id);
      const pre = mine.filter(x => s.exam != null && x.day < s.exam);
      mine.forEach((x, k) => { x.key = s.id + '-' + k; x.task = s.exam != null && x === pre[pre.length - 1] ? 'مرور قبل از امتحان' : s.score >= goal ? 'مرور و تثبیت' : mine.length > 2 && k === mine.length - 1 ? 'آزمون کوتاه از خودت' : k === 0 ? 'یادگیری بخش‌های سخت' : k % 2 ? 'حل تمرین' : 'رفع اشکال'; });
    }
    days.forEach(d => { const e = Math.min(1440, d.start + d.minutes); if (e > 1380) notes.push({ type: 'sleep', day: d.day }); });
    const minutes = sessions.reduce((a, x) => a + x.minutes, 0);
    return { sessions, notes, minutes, share: subjects.map(s => ({ id: s.id, minutes: sessions.filter(x => x.subject === s.id).reduce((a, x) => a + x.minutes, 0) })).sort((a, b) => b.minutes - a.minutes) };
  }
  return { DAYS, predict, parse, schedule };
})();
if (typeof module !== 'undefined') module.exports = Planner;
