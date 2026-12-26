// Pure rules: dates, recurrence, natural-language quick add, XP. No DOM in here.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return key(d); };
const today = () => key(new Date());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const RANKS = [['Wanderer', 1], ['Lamplighter', 3], ['Pathfinder', 6], ['Owlkeeper', 10], ['Moonguard', 15], ['Antlered', 22], ['Duskwarden', 30]];
const xpAt = level => 50 * level * (level - 1);
const levelOf = xp => Math.floor((1 + Math.sqrt(1 + 4 * Math.max(0, xp) / 50)) / 2);
const rankOf = level => RANKS.reduce((r, x, i) => level >= x[1] ? i : r, 0);
const TASK_XP = { 1: 10, 2: 20, 3: 35 };

const recurs = t => t.monthly || t.repeat.length > 0;
// Monthly tasks keep their day number; the 31st falls on the last day of shorter months.
const sameMonthDay = (start, k) => { const d = fromKey(k); return d.getDate() === Math.min(fromKey(start).getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()); };
const occurs = (t, k) => !(t.skip || []).includes(k) &&
  (t.monthly ? k >= t.date && sameMonthDay(t.date, k) : t.repeat.length ? k >= t.date && t.repeat.includes(fromKey(k).getDay()) : t.date === k);
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const isDone = (t, k) => !!t.done[k];
const isLate = (t, now) => !recurs(t) && t.date < now && !isDone(t, t.date);
function tasksOn(tasks, k) {
  return tasks.filter(t => occurs(t, k)).sort((a, b) =>
    isDone(a, k) - isDone(b, k) || (a.time || '99').localeCompare(b.time || '99') || b.pri - a.pri);
}
function streakOf(log, now) {
  let k = log[now] ? now : shift(now, -1), n = 0;
  while (log[k]) { n++; k = shift(k, -1); }
  return n;
}
function repeatText(r) {
  if (!r.length) return '';
  if (r.length === 7) return 'Every day';
  const s = [...r].sort().join('');
  return s === '12345' ? 'Weekdays' : s === '06' ? 'Weekends' : [1, 2, 3, 4, 5, 6, 0].filter(d => r.includes(d)).map(d => DAYS[d]).join(', ');
}
// "gym 6pm tomorrow !!" -> title, date, time, priority, repeat
function parseQuick(text, base) {
  const now = today();
  let s = ` ${text} `, date = base, time = '', pri = 1, repeat = [], monthly = false;
  const take = (re, fn) => { const m = s.match(re); if (m && fn(m) !== false) s = s.replace(m[0], ' '); };
  take(/\s(!{1,2})(?=\s)/, m => { pri = m[1].length + 1; });
  take(/\s(?:every ?day|daily)(?=\s)/i, () => { repeat = [0, 1, 2, 3, 4, 5, 6]; });
  take(/\s(?:every weekday|weekdays)(?=\s)/i, () => { repeat = [1, 2, 3, 4, 5]; });
  take(/\s(?:every month|monthly)(?=\s)/i, () => { monthly = true; });
  const names = '(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?)';
  const idx = w => DAYS.findIndex(d => d.toLowerCase() === w.slice(0, 3).toLowerCase());
  take(new RegExp(`\\severy ${names}(?=\\s)`, 'i'), m => { repeat = [idx(m[1])]; });
  take(/\s(?:at )?(\d{1,2})(?::(\d{2}))? ?(am|pm)(?=\s)/i, m => {
    let h = +m[1]; const min = +(m[2] || 0);
    if (h < 1 || h > 12 || min > 59) return false;
    h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0); time = `${pad(h)}:${pad(min)}`;
  });
  if (!time) take(/\s(?:at )?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/, m => { time = `${pad(m[1])}:${m[2]}`; });
  take(/\s(today|tonight|tomorrow|tmrw)(?=\s)/i, m => { date = /^tom|tmrw/i.test(m[1]) ? shift(now, 1) : now; });
  take(new RegExp(`\\s(?:on|next) ${names}(?=\\s)`, 'i'), m => {
    date = shift(now, (idx(m[1]) - fromKey(now).getDay() + 7) % 7 || 7);
  });
  return { title: s.replace(/\s+/g, ' ').trim(), date, time, pri, repeat, monthly };
}
const clock = t => { const [h, m] = t.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
const remindAt = (t, k) => { const d = fromKey(k), [h, m] = t.time.split(':').map(Number); d.setHours(h, m - (t.lead || 0)); return d.getTime(); };
if (typeof module !== 'undefined') module.exports = { recurs, newer, parseQuick, tasksOn, occurs, isLate, streakOf, levelOf, xpAt, rankOf, today, shift, key, fromKey, repeatText, remindAt };
