// node training/test_model.js
const assert = require('assert'), model = require('../assets/model.js'), tests = require('../assets/model-tests.json');
const { predict, parse, schedule } = require('../planner.js');
for (const t of tests) assert(Math.abs(predict(model, t.input) - t.expected) < 1e-10);

// فهمیدن جمله
const P = (t, e) => assert.deepStrictEqual(parse(t)?.map(d => [d.day, d.start, d.minutes]) ?? null, e, t + ' => ' + JSON.stringify(parse(t)));
const u = undefined;
P('در هفته تو روز های یکشنبه و سه شنبه من درس میخونم', [[1, u, u], [3, u, u]]);
P('یک‌شنبه و سه‌شنبه ساعت ۵ دو ساعت درس می‌خونم', [[1, 1020, 120], [3, 1020, 120]]);
P('شنبه، دوشنبه و چهارشنبه از ۴ تا ۶ و نیم', [[0, 960, 150], [2, 960, 150], [4, 960, 150]]);
P('یکشنبه ساعت ۵ یک ساعت و نیم، پنجشنبه ساعت ۱۰ صبح سه ساعت', [[1, 1020, 90], [5, 600, 180]]);
P('هر روز به جز جمعه و پنج شنبه ۹۰ دقیقه', [0, 1, 2, 3, 4].map(d => [d, u, 90]));
P('روزهای زوج ساعت ۱۸:۳۰ یک ساعت', [0, 2, 4].map(d => [d, 1110, 60]));
P('روزای فرد عصر ۲ ساعت', [1, 3, 5].map(d => [d, u, 120]));
P('دو ساعت در روزهای یکشنبه و سه‌شنبه', [[1, u, 120], [3, u, 120]]);
P('جمعه‌ها از ساعت 9 صبح تا 12', [[6, 540, 180]]);
P('سلام', null);

// برنامه: هزار حالت تصادفی
let seed = 7; const R = n => (seed = seed * 16807 % 2147483647) % n;
for (let c = 0; c < 3000; c++) {
  const subjects = Array.from({ length: 1 + R(8) }, (_, i) => ({ id: 's' + i, name: 'x', score: R(21), level: R(3), exam: R(3) ? null : R(7) }));
  const days = [0, 1, 2, 3, 4, 5, 6].filter(() => R(2)).map(day => ({ day, start: 360 + R(34) * 30, minutes: 15 + R(20) * 15 })), session = [25, 45, 60][R(3)], rest = [5, 10, 15][R(3)];
  const r = schedule(subjects, days, { goal: 17, session, rest });
  for (const d of days) { const x = r.sessions.filter(s => s.day === d.day); assert(x.length > 0); x.forEach((s, i) => { assert(s.minutes >= 15); assert(s.start >= d.start && s.start + s.minutes <= Math.min(1440, d.start + d.minutes), JSON.stringify([d, s])); if (i) assert(s.start === x[i - 1].start + x[i - 1].minutes + rest); }); }
  assert(r.sessions.every(s => days.some(d => d.day === s.day))); assert(new Set(r.sessions.map(s => s.key)).size === r.sessions.length);
  if (r.sessions.length >= subjects.length) assert(subjects.every(s => r.sessions.some(x => x.subject === s.id)));
}
const r = schedule([{ id: 'm', score: 11, level: 2, exam: null }, { id: 'o', score: 15, level: 1, exam: 3 }, { id: 'f', score: 18, level: 0, exam: null }], [{ day: 1, start: 1020, minutes: 120 }, { day: 3, start: 1020, minutes: 120 }]);
assert(r.sessions.find(s => s.subject === 'o').day === 1); assert(r.sessions[0].subject !== r.sessions[1].subject);
// یک روز کامل نباید به یک درس برسد
const q = schedule([{ id: 'a', score: 5, level: 2, exam: 3 }, { id: 'b', score: 14, level: 1, exam: null }, { id: 'c', score: 16, level: 1, exam: null }], [{ day: 1, start: 1080, minutes: 210 }, { day: 3, start: 1080, minutes: 210 }]);
assert(q.sessions.filter(s => s.day === 1 && s.subject === 'a').length === 2); assert(q.sessions.every(s => s.subject !== 'a' || s.day === 1));
console.log('OK: model parity, sentence parsing and scheduling'); console.log(r.sessions.map(s => [s.day, s.start / 60, s.minutes, s.subject, s.task].join(' ')).join('\n'));
