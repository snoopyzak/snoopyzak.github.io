const $ = s => document.querySelector(s);
const N = window.Native;                       // Android bridge; undefined in a browser
const framed = !N && window.parent !== window; // running inside the simulator page
const tell = (type, data) => framed && window.parent.postMessage({ dusk: type, ...data }, '*');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const P = {
  home: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 15l2.5 2.5L16 13', list: 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  note: 'M5 3h10l4 4v14H5zM9 11h6M9 15h6', focus: 'M12 7v6l4 2M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18', me: 'M12 3c-5 0-6 5-6 9l-2 9h16l-2-9c0-4-1-9-6-9zM9 11h1M14 11h1',
  x: 'M6 6l12 12M18 6L6 18', send: 'M5 12h14M13 6l6 6-6 6', plus: 'M12 5v14M5 12h14', pin: 'M9 3h6l-1 7 4 4H6l4-4zM12 14v7', bell: 'M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4', back: 'M15 5l-7 7 7 7',
  gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0a3 3 0 0 0-6 0M5 17a3 3 0 1 0 6 0a3 3 0 0 0-6 0'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

const fresh = () => ({ v: 1, name: '', xp: 0, tasks: [], lists: [], notes: [], log: {}, focusMin: 0, focusPri: 2, image: '', opt: { buzz: true, remind: true, late: true, update: true, morning: false }, morningAt: '08:00', ver: '', upAt: 0, upV: '', focus: null, back: '', look: cleanLook() });
const clean = o => {                            // accept only well-formed data (old saves, imported backups)
  const f = fresh(), arr = x => Array.isArray(x) ? x.filter(i => i && typeof i === 'object') : [];
  const str = x => typeof x === 'string' ? x : '', num = x => Number.isFinite(x) ? x : 0;
  const isKey = x => /^\d{4}-\d\d-\d\d$/.test(x), id = x => /^[\w-]{1,40}$/.test(x) ? x : uid(), pic = x => /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x) ? x : '';
  if (!o || typeof o !== 'object') return f;
  return { ...f, name: str(o.name), xp: Math.max(0, num(o.xp)), focusMin: num(o.focusMin), focusPri: [1, 2, 3].includes(o.focusPri) ? o.focusPri : 2, opt: { ...f.opt, ...o.opt },
    log: Object.fromEntries(Object.entries(o.log || {}).filter(([k, v]) => isKey(k) && v > 0)),
    image: pic(o.image),
    back: pic(o.back), look: cleanLook(o.look || (pic(o.image) ? { hero: 'image' } : {})),
    focus: o.focus && num(o.focus.end) ? { end: num(o.focus.end), min: num(o.focus.min), left: num(o.focus.left) } : null,
    morningAt: /^\d\d:\d\d$/.test(o.morningAt) ? o.morningAt : '08:00', ver: str(o.ver), upAt: num(o.upAt), upV: /^[\d.]+$/.test(o.upV) ? o.upV : '',
    tasks: arr(o.tasks).filter(t => isKey(t.date)).map(t => ({ id: id(t.id), title: str(t.title), notes: str(t.notes), date: t.date,
      time: /^\d\d:\d\d$/.test(t.time) ? t.time : '', pri: [1, 2, 3].includes(t.pri) ? t.pri : 1, lead: num(t.lead), remind: t.remind !== false, monthly: t.monthly === true,
      repeat: (Array.isArray(t.repeat) ? t.repeat : []).filter(d => d >= 0 && d < 7), done: { ...t.done }, skip: (Array.isArray(t.skip) ? t.skip : []).filter(isKey) })),
    lists: arr(o.lists).map(l => ({ id: id(l.id), title: str(l.title), items: arr(l.items).map(i => ({ id: id(i.id), t: str(i.t), d: !!i.d })) })),
    notes: arr(o.notes).map(n => ({ id: id(n.id), title: str(n.title), text: str(n.text), pin: !!n.pin, at: num(n.at) })) };
};
let S = fresh();
try { S = clean(JSON.parse((N ? N.load() : localStorage.getItem('duskwarden')) || 'null')); } catch { /* start fresh */ }
let tab = S.look.start, day = today(), seen = today(), openList = null, query = '', sheet = null, undo = null, focusLen = 30, page = null, taskQuery = '';
const VERSION = N ? N.version() : '1.5.4';
const repeats = t => t.monthly ? `Monthly, day ${fromKey(t.date).getDate()}` : repeatText(t.repeat);
const nice = (k, o = { weekday: 'short', day: 'numeric', month: 'short' }) => k === today() ? 'Today' : k === shift(today(), 1) ? 'Tomorrow' : fromKey(k).toLocaleDateString([], o);

function demo() {
  const n = today(), t = (title, time, pri, repeat = [], date = n, done = {}) => ({ id: uid(), title, notes: '', date, time, pri, repeat, lead: 0, remind: true, done, skip: [] });
  const all = [0, 1, 2, 3, 4, 5, 6], it = (t, d) => ({ id: uid(), t, d });
  S.name = 'Vesper'; S.xp = 2310; S.focusMin = 340;
  S.tasks = [t('Morning workout', '07:30', 2, all, shift(n, -6), { [n]: true }), t('Finish project report', '16:00', 3), t('Read 20 pages', '21:30', 1, all, shift(n, -6)), t('Buy groceries', '', 1), t('Call the dentist', '10:00', 2, [], shift(n, -1)), t('Football with friends', '18:00', 1, [], shift(n, 1))];
  S.lists = [{ id: uid(), title: 'Weekend trip', items: [it('Passport', true), it('Charger', true), it('Rain jacket', false), it('Book the bus', false)] }, { id: uid(), title: 'Groceries', items: [it('Eggs', false), it('Coffee', true), it('Tomatoes', false)] }];
  S.notes = [{ id: uid(), title: 'Gift ideas', text: 'Headphones for Sam\nA plant for the kitchen', pin: true, at: Date.now() }, { id: uid(), title: '', text: 'The spare key is with the neighbour on the second floor.', pin: false, at: Date.now() - 9e6 }];
  [1, 4, 3, 5, 2, 4].forEach((c, i) => { S.log[shift(n, -i)] = c; });
}

function schedule() {                           // what the native side needs to ring without the app open
  const old = shift(today(), -1), out = S.opt.morning ? [{ id: 'morning', title: 'Plan your day', body: 'Open Duskwarden to see what today holds.', plain: true, date: old, time: S.morningAt, lead: 0, days: [0, 1, 2, 3, 4, 5, 6], off: [] }] : [];
  if (!S.opt.remind) return out;
  return out.concat(S.tasks.filter(t => t.time && t.remind && (recurs(t) || (t.date >= old && !isDone(t, t.date))))
    .map(t => ({ id: t.id, pri: t.pri, title: t.title, date: t.date, time: t.time, body: `${t.lead ? 'Coming up at' : 'Due at'} ${clock(t.time)}${t.notes ? '. ' + t.notes.split('\n')[0] : ''}`, lead: t.lead, days: t.repeat, monthly: t.monthly, off: [...Object.keys(t.done).filter(k => k >= old), ...t.skip.filter(k => k >= old)] })));
}
function save() {
  const s = JSON.stringify(S);
  try { N ? (N.save(s), N.sync(JSON.stringify(schedule()))) : localStorage.setItem('duskwarden', s); }
  catch { toast('Could not save. Storage may be full.'); }
}
const buzz = ms => { if (S.opt.buzz) N ? N.vibrate(ms) : navigator.vibrate?.(ms); };
let toastTimer;
function toast(msg, undoFn) {
  undo = undoFn; clearTimeout(toastTimer);
  $('#toast').innerHTML = `<span>${esc(msg)}</span>${undoFn ? '<button data-act="undo">Undo</button>' : ''}`;
  $('#toast').hidden = false; toastTimer = setTimeout(() => { $('#toast').hidden = true; undo = null; }, undoFn ? 5000 : 2600);
}
function commit(msg) {                          // save + redraw; with a message, offers undo of the whole step
  const before = commit.last; commit.last = JSON.stringify(S); save(); draw();
  if (msg) toast(msg, () => { S = clean(JSON.parse(before)); commit(); });
}
commit.last = JSON.stringify(S);
function gain(xp, count) {
  const a = levelOf(S.xp); S.xp = Math.max(0, S.xp + xp);
  const k = today(); S.log[k] = Math.max(0, (S.log[k] || 0) + count); if (!S.log[k]) delete S.log[k];
  const b = levelOf(S.xp); if (b > a) levelUp(b, rankOf(b) > rankOf(a));
}
function levelUp(l, ranked) {
  buzz(200);
  if (!ranked) return setTimeout(() => toast(`Level ${l} reached`), 50);
  const r = rankOf(l);
  $('#rankup').innerHTML = `<div class="pic">${heroArt(r, S.look.scene, S.look.hero === 'hood' ? 'hood' : 'vesper')}</div><div class="in"><h1>${RANKS[r][0]}</h1><p>You reached level ${l} and a new rank. Vesper’s lantern burns brighter.</p><button class="btn go" data-act="rankok">Continue</button></div>`;
  $('#rankup').hidden = false;
}
function toggle(t, k) {
  if (isDone(t, k)) { delete t.done[k]; gain(-TASK_XP[t.pri], -1); return false; }
  if (isLate(t, today())) k = t.date = today(); // a late task counts on the day it is finished
  t.done[k] = true; gain(TASK_XP[t.pri], 1); buzz(30); return true;
}

// ---------- look ----------
let looked = '';
function applyLook() {
  const l = S.look, now = JSON.stringify(l) + S.back.length + S.back.slice(-40); if (now === looked) return; looked = now;
  const root = document.documentElement, col = colors(l), t = THEMES[l.theme], set = (k, v) => root.style.setProperty('--' + k, v);
  for (const k in col) set(k, col[k]);
  root.style.colorScheme = t.light ? 'light' : 'dark';
  const [r, rl] = { round: [14, 18], soft: [8, 10], sharp: [2, 3] }[l.corner]; set('r', r + 'px'); set('rl', rl + 'px');
  set('hf', { sharp: 'Chakra,Barlow,sans-serif', clean: 'Barlow,sans-serif', story: 'Georgia,"Noto Serif",serif' }[l.font]);
  set('ck', l.check === 'diamond' ? 'rotate(45deg) scale(.82)' : 'none'); set('cr', { diamond: '6px', circle: '50%', square: Math.min(r, 7) + 'px' }[l.check]);
  set('tick', 'rotate(45deg)'); set('row', l.gap === 'compact' ? '50px' : '62px');
  for (const k of ['rows', 'gap', 'size', 'back', 'check']) document.body.dataset[k] = l[k];
  document.body.classList.toggle('still', l.move === 'off');
  const bg = $('#bg'), pic = l.back === 'image' && S.back; bg.className = l.back === 'image' && !pic ? 'plain' : l.back;
  bg.innerHTML = pic ? `<img src="${S.back}" class="${l.soft === 'yes' ? 'soft' : ''}" alt=""><b style="opacity:${l.dim / 100}"></b>` : t.light && l.back === 'dusk' ? '' : backArt(l.back);
  N?.paint(col.bg, !!t.light); tell('look', { bg: col.bg, nav: col.nav, ink: col.ink });
}
// ---------- views ----------
const heroPic = () => S.look.hero === 'image' && S.image ? `<img src="${S.image}" alt="Your picture">` : heroArt(rankOf(levelOf(S.xp)), S.look.scene, S.look.hero, S.look.hero !== 'none' && (S.look.head === 'short' || page === 'look'));
const hero = cap => `<div id="hero" class="${S.look.head}">${S.look.head === 'off' ? '' : heroPic()}<div class="cap">${cap}</div></div>`;
function levelBar() {
  const l = levelOf(S.xp), a = xpAt(l), b = xpAt(l + 1);
  return `<div class="lvl"><b>Level ${l}</b><div class="bar"><i style="width:${(S.xp - a) / (b - a) * 100}%"></i></div><span class="dim">${S.xp - a} / ${b - a} XP</span></div>`;
}
function taskRow(t, k, late) {
  const d = isDone(t, k), sub = [late && 'From ' + nice(t.date), repeats(t), t.notes.split('\n')[0]].filter(Boolean).join(' · ');
  return `<div class="task p${t.pri} ${d ? 'done' : ''} ${late || (!d && t.time && k === today() && t.time < pad(new Date().getHours()) + ':' + pad(new Date().getMinutes())) ? 'late' : ''}"><button class="chk" data-act="toggle" data-id="${t.id}" data-k="${k}" role="checkbox" aria-checked="${d}" aria-label="${esc(t.title)}"><i></i></button>
  <button class="body" data-act="edit" data-id="${t.id}"><span dir="auto">${esc(t.title)}</span>${t.pri > 1 && !d ? `<small class="tag">${t.pri === 3 ? 'Urgent' : 'Important'}</small>` : ''}${sub ? `<small dir="auto">${esc(sub)}</small>` : ''}</button>${t.time ? `<span class="when">${clock(t.time)}</span>` : ''}</div>`;
}
const V = {
  home() {
    const now = today(), list = tasksOn(S.tasks, day), late = day === now && S.opt.late ? S.tasks.filter(t => isLate(t, now)) : [];
    const left = list.filter(t => !isDone(t, day)).length, h = new Date().getHours(), l = rankOf(levelOf(S.xp));
    const hm = pad(h) + ':' + pad(new Date().getMinutes()), next = day === now && list.find(t => t.time >= hm && t.time && !isDone(t, now));
    const days = Array.from({ length: 23 }, (_, i) => shift(now, i - 2));
    if (!days.includes(day)) day < days[0] ? days.unshift(day) : days.push(day);
    const head = day === now ? (list.length ? (left ? `${left} to go` : 'Day cleared') : 'A clear night') : fromKey(day).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
    const hi = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    return `${hero(`<div><p>${hi}${S.name ? ', ' + esc(S.name) : ''}</p><h1>${head}</h1></div><b style="color:var(--moon)">${RANKS[l][0]}</b>`)}
    <div class="upd">${updateCard()}</div>${next ? `<button class="next p${next.pri}" data-act="edit" data-id="${next.id}"><span>Next up</span><b dir="auto">${esc(next.title)}</b><span class="when">${clock(next.time)}</span></button>` : ''}${levelBar()}<div class="row" id="days">${days.map(k => `<button class="day ${S.tasks.some(t => occurs(t, k) && !isDone(t, k)) ? 'has' : ''}" data-act="day" data-k="${k}" aria-pressed="${k === day}">${k === now ? 'Today' : DAYS[fromKey(k).getDay()]}<b>${fromKey(k).getDate()}</b></button>`).join('')}
    <label class="day" style="position:relative">Pick<b>${'…'}</b><input type="date" id="jump" aria-label="Go to a date" style="position:absolute;inset:0;opacity:0;width:100%"></label></div>
    <form class="quick" id="quick"><input id="q" autocomplete="off" enterkeyhint="done" placeholder="Try “gym 6pm tomorrow”" aria-label="Quick add a task"><button aria-label="Add task, or open the full form">${ic('plus')}</button></form><div id="hint"></div>
    ${late.length ? `<div class="sec"><h2 style="color:var(--hott)">Carried over</h2><button data-act="movelate">Move to today</button></div>${late.map(t => taskRow(t, t.date, true)).join('')}` : ''}
    ${S.tasks.length ? `<div class="sec"><h2>${list.length ? nice(day, { weekday: 'long' }) : ''}</h2><button data-act="page" data-p="all">All tasks</button></div>` : ''}${list.map(t => taskRow(t, day)).join('')}
    ${!list.length && !late.length ? `<div class="empty"><h2>Nothing planned</h2><p>Type above, or start a daily habit:</p><div class="chips">${['Drink water 9:00', 'Workout 18:00', 'Study 20:00', 'Read 21:30'].map(x => `<button class="chip" data-act="habit" data-t="${x}">${x.replace(/ [\d:]+$/, '')}</button>`).join('')}</div></div>` : ''}`;
  },
  list() {
    const l = S.lists.find(x => x.id === openList);
    if (l) {
      const d = l.items.filter(i => i.d).length;
      return `<header class="top"><h1 dir="auto">${esc(l.title)}</h1><button class="iconb" data-act="back" aria-label="Back to all lists">${ic('x')}</button></header>
      <div class="bar"><i style="width:${l.items.length ? d / l.items.length * 100 : 0}%"></i></div>
      <form class="quick" id="additem"><input id="item" autocomplete="off" enterkeyhint="done" placeholder="Add an item" aria-label="Add an item"><button aria-label="Add item">${ic('send')}</button></form>
      ${[...l.items].sort((a, b) => a.d - b.d).map(i => `<div class="task ${i.d ? 'done' : ''}"><button class="chk" data-act="item" data-id="${i.id}" role="checkbox" aria-checked="${i.d}" aria-label="${esc(i.t)}"><i></i></button><button class="body" data-act="edititem" data-id="${i.id}"><span dir="auto">${esc(i.t)}</span></button><button class="iconb" data-act="delitem" data-id="${i.id}" aria-label="Remove ${esc(i.t)}">${ic('x')}</button></div>`).join('') || '<div class="empty"><h2>Empty list</h2><p>Add your first item above. Paste several lines to add them all.</p></div>'}
      <div class="chips"><button class="chip" data-act="reset">Uncheck all</button><button class="chip" data-act="cleardone">Remove checked</button><button class="chip" data-act="listedit" data-id="${l.id}">Rename</button><button class="chip" data-act="copylist">Duplicate</button><button class="chip" data-act="dellist">Delete</button></div>`;
    }
    return `<header class="top"><h1>Checklists</h1></header>${S.lists.map(l => { const d = l.items.filter(i => i.d).length; return `<button class="card" data-act="openlist" data-id="${l.id}"><div class="hd"><h2 dir="auto">${esc(l.title)}</h2><span class="num" style="color:var(--moon)">${d}/${l.items.length}</span></div><div class="bar"><i style="width:${l.items.length ? d / l.items.length * 100 : 0}%"></i></div></button>`; }).join('')
      || '<div class="empty"><h2>No checklists yet</h2><p>Packing, groceries, a morning routine. Tap + to make one.</p></div>'}`;
  },
  note() {
    return `<header class="top"><h1>Notes</h1></header>${S.notes.length ? `<input class="search" id="search" type="search" placeholder="Search notes" aria-label="Search notes" value="${esc(query)}">` : ''}<div id="notes">${noteCards()}</div>`;
  },
  focus() {
    const f = S.focus;
    return `<header class="top"><h1>Focus</h1><button class="iconb bell b${S.focusPri}" data-act="alertmenu" aria-haspopup="true" aria-expanded="${menu}" aria-label="Alert when the timer ends: ${FOCUS_ALERTS[S.focusPri][0]}">${ic('bell')}</button>${menu ? `<div class="menu" role="group" aria-label="Alert when the timer ends">${[1, 2, 3].map(p => `<button data-act="focuspri" data-p="${p}" aria-pressed="${p === S.focusPri}"><b>${FOCUS_ALERTS[p][0]}</b><small>${FOCUS_ALERTS[p][1]}</small></button>`).join('')}</div>` : ''}</header><p class="dim">One task, one lantern. You earn 1 XP for every minute you finish.</p>
    <div class="dial"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" fill="none" style="stroke:var(--up2)" stroke-width="10"/><circle id="arc" cx="100" cy="100" r="90" fill="none" style="stroke:var(--acc)" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100"/></svg><div class="num"><span id="left">${focusLen}:00</span><small>${f ? (f.left ? 'Paused' : 'Keep going') : 'Ready'}</small></div></div>
    ${f ? `<div class="acts"><button class="btn bad" data-act="stopfocus">Stop</button><button class="btn go" data-act="pausefocus">${f.left ? 'Resume' : 'Pause'}</button></div>` : `<div class="lens">${[5, 15, 30, 45, 60].map(m => `<button class="chip" data-act="len" data-m="${m}" aria-pressed="${m === focusLen}">${m} min</button>`).join('')}<button class="chip" data-act="customlen" aria-pressed="${![5, 15, 30, 45, 60].includes(focusLen)}">${[5, 15, 30, 45, 60].includes(focusLen) ? 'Other' : focusLen + ' min'}</button></div><button class="btn go full" data-act="startfocus">Start focus</button>`}
    ${focusReady()}
    <p class="dim" style="text-align:center;margin-top:18px">${S.focusMin} minutes focused so far</p>`;
  },
  me() {
    const l = levelOf(S.xp), r = rankOf(l), now = today(), wk = Array.from({ length: 7 }, (_, i) => shift(now, i - 6)), max = Math.max(1, ...wk.map(k => S.log[k] || 0));
    const total = Object.values(S.log).reduce((a, b) => a + b, 0), next = RANKS[r + 1];
    return `${hero(`<div><p>${esc(S.name || 'Warden')}</p><h1>${RANKS[r][0]}</h1></div>`)}${levelBar()}
    <p class="dim">${next ? `Next rank: ${next[0]} at level ${next[1]}` : 'You hold the highest rank.'}</p>
    <div class="stats" style="margin-top:18px"><div><div class="num">${streakOf(S.log, now)}</div><span>day streak</span></div><div><div class="num">${total}</div><span>things done</span></div><div><div class="num">${S.focusMin}</div><span>focus minutes</span></div></div>
    <h2>Last 7 days</h2><div class="week">${wk.map(k => `<div>${S.log[k] || 0}<i style="height:${(S.log[k] || 0) / max * 80}px"></i>${DAYS[fromKey(k).getDay()]}</div>`).join('')}</div>
    <div class="sec"><h2>Ranks</h2></div>${RANKS.map(([n, at], i) => `<div class="rank ${i <= r ? 'got' : ''}"><i></i><span>${n}</span><small>${i === r ? 'You are here' : 'Level ' + at}</small></div>`).join('')}
    <p class="dim" style="margin-top:16px">How you earn XP: a normal task gives 10, important 20, urgent 35. A checklist item gives 3, and each focus minute gives 1.</p>
    <button class="btn go full" data-act="page" data-p="look">Change how it looks</button><button class="btn full" data-act="page" data-p="settings">Open settings</button>`;
  },
  settings() {
    const sw = (k, a, b) => `<button class="set" role="switch" aria-checked="${!!S.opt[k]}" data-act="opt" data-k="${k}"><span>${a}<small>${b}</small></span><i class="sw"></i></button>`;
    const go = (act, a, b) => `<button class="set" data-act="${act}"><span>${a}<small>${b}</small></span>${ic('send')}</button>`;
    return `<header class="top"><h1>Settings</h1><button class="iconb" data-act="back" aria-label="Back">${ic('x')}</button></header>
    <h2>App updates</h2><div class="upd" data-full>${updateCard(true)}</div>${sw('update', 'Look for updates', 'Checks GitHub when you open the app')}
    <div class="sec"><h2>Reminders</h2></div>
    ${sw('remind', 'Task reminders', 'Notify me when a timed task is due')}${sw('morning', 'Morning reminder', S.opt.morning ? `Every day at ${clock(S.morningAt)}` : 'One nudge a day to look at your tasks')}
    ${S.opt.morning ? go('morningat', 'Morning time', clock(S.morningAt)) : ''}<div class="lab" style="margin-top:14px">Try each alert</div><div class="seg">${[[1, 'Normal'], [2, 'Important'], [3, 'Urgent'], [4, 'Focus']].map(([p, l]) => `<button class="chip" data-act="test" data-p="${p}">${l}</button>`).join('')}</div>
    <p class="dim" style="margin:8px 0">Rings in 5 seconds. Lock your phone to see it as you would in real life.</p>${alertWarnings()}${N ? go('notifyset', 'Alert sounds', 'Change the sound for normal and important tasks') : ''}${N ? go('autostart', 'Alarms arriving late?', 'Open the setting that keeps Duskwarden running') : ''}
    <div class="sec"><h2>Personal</h2></div>${go('name', 'Your name', esc(S.name || 'Not set'))}<button class="set" data-act="page" data-p="look"><span>Look<small>Theme, colours, background, pictures and layout</small></span>${ic('send')}</button>
    ${sw('late', 'Carry over', 'Show unfinished tasks from past days')}${sw('buzz', 'Vibration', 'A short buzz when you finish something')}
    <div class="sec"><h2>Your data</h2></div>${go('export', 'Back up', N ? 'Save everything to a file' : 'Copy everything as text')}${go('import', 'Restore a backup', 'Replaces what is in the app now')}
    <p class="dim" style="margin-top:18px">Duskwarden ${VERSION}. Everything you write stays on this phone. The app goes online only to look for updates.</p>`;
  },
  look() {
    const l = S.look, now = today(), box = (k, opts, cls = '') => `<div class="seg ${cls}">${opts.map(([v, n]) => `<button class="chip" data-act="look" data-k="${k}" data-v="${v}" aria-pressed="${l[k] === v}">${n}</button>`).join('')}</div>`;
    const lab = t => `<div class="lab">${t}</div>`, sec = t => `<div class="sec"><h2>${t}</h2></div>`, acc = THEMES[l.theme].acc;
    const sample = (title, pri, time, done) => taskRow({ ...newTask({ title, pri, time, date: now, repeat: [] }), id: 'sample', done: done ? { [now]: true } : {} }, now).replace(/data-act="\w+"/g, 'tabindex="-1"');
    return `<div class="pv" aria-hidden="true">${hero(`<h1>Your look</h1>`)}${sample('Light the lanterns', 3, '23:59')}</div>
    <div class="acts" style="margin-top:14px"><button class="btn" data-act="luck">Shuffle</button><button class="btn" data-act="lookreset">Reset</button><button class="btn go" data-act="back">Done</button></div>
    ${sec('Theme')}<div class="themes">${Object.entries(THEMES).map(([k, t]) => `<button data-act="look" data-k="theme" data-v="${k}" aria-pressed="${l.theme === k}"><i style="background:linear-gradient(${t.sky[0]},${t.sky[1]} 60%,${t.bg} 60%);--o:${t.orb[0]};--a:${t.acc};--h:${t.hot}"></i>${t.name}</button>`).join('')}</div>
    ${lab('Accent colour')}<div class="dots"><button data-act="accent" data-v="" aria-pressed="${!l.acc}" style="background:${acc};color:${onTop(acc)}">Auto</button>${ACCENTS.map((a, i) => `<button data-act="accent" data-v="${a}" aria-pressed="${l.acc === a}" aria-label="Accent ${i + 1}" style="background:${a}"></button>`).join('')}<label aria-pressed="${!!l.acc && !ACCENTS.includes(l.acc)}"><input type="color" id="acc" aria-label="Pick any accent colour" value="${l.acc || acc}"></label></div>
    ${sec('Top of the screen')}${lab('Size')}${box('head', [['tall', 'Tall'], ['short', 'Short'], ['off', 'Text only']])}
    ${l.head === 'off' ? '' : `${lab('Who is there')}${box('hero', [['vesper', 'Vesper'], ['hood', 'Pointed hood'], ['none', 'Just the sky'], ['image', 'My picture']], 'two2')}${l.hero === 'image' && S.image ? '<button class="btn full" data-act="image">Choose another picture</button>' : ''}
    ${l.hero === 'image' ? '' : `${lab('Sky')}<div class="scenes">${[['moon', 'Full moon'], ['eclipse', 'Eclipse'], ['crescent', 'Crescent'], ['aurora', 'Aurora']].map(([v, n]) => `<button data-act="look" data-k="scene" data-v="${v}" aria-pressed="${l.scene === v}">${heroArt(0, v, 'none')}${n}</button>`).join('')}</div>`}`}
    ${sec('Background')}${box('back', [['plain', 'Plain'], ['dusk', 'Dusk'], ['stars', 'Stars'], ['embers', 'Embers'], ['image', 'My picture']], 'wrap')}
    ${l.back === 'image' && S.back ? `${lab('Darken the picture')}<input type="range" id="dim" min="20" max="90" step="5" value="${l.dim}" aria-label="Darken the picture">${box('soft', [['no', 'Sharp'], ['yes', 'Blurred']])}<button class="btn full" data-act="backpic">Choose another picture</button>` : ''}
    ${sec('Text')}${lab('Headings')}${box('font', [['sharp', 'Sharp'], ['clean', 'Clean'], ['story', 'Storybook']])}${lab('Text size')}${box('size', [['s', 'Small'], ['m', 'Normal'], ['l', 'Large']])}
    ${sec('Tasks')}${lab('Style')}${box('rows', [['lines', 'Lines'], ['cards', 'Cards']])}${lab('Spacing')}${box('gap', [['cozy', 'Roomy'], ['compact', 'Compact']])}${lab('Checkbox')}${box('check', [['diamond', 'Diamond'], ['circle', 'Circle'], ['square', 'Square']])}${lab('Corners')}${box('corner', [['round', 'Round'], ['soft', 'Soft'], ['sharp', 'Sharp']])}
    ${sec('App')}${lab('Open on')}${box('start', [['home', 'Tasks'], ['list', 'Lists'], ['note', 'Notes'], ['focus', 'Focus']])}${lab('Movement')}${box('move', [['on', 'On'], ['off', 'Off, saves battery']])}`;
  },
  all() { return `<header class="top"><h1>All tasks</h1><button class="iconb" data-act="back" aria-label="Back to the day">${ic('x')}</button></header><input class="search" id="tsearch" type="search" placeholder="Search tasks" aria-label="Search tasks" value="${esc(taskQuery)}"><div id="alltasks">${allTasks()}</div>`;
  }
};
// Everything on this phone that could keep an alarm from ringing, worst first.
const AUTOSTART = { xiaomi: 1, redmi: 1, poco: 1, huawei: 1, honor: 1, oppo: 1, realme: 1, oneplus: 1, vivo: 1, iqoo: 1, tecno: 1, infinix: 1, itel: 1, samsung: 1 };
function alarmProblems() {
  if (!N) return [];
  const p = N.alertProblems(), out = [], add = (on, h, t, act, b, x = '') => { if (on) out.push({ on, html: `<div class="card warn"><h2>${h}</h2><p>${t}</p><button class="btn go full" data-act="${act}">${b}</button>${x}</div>` }); };
  add(!N.canNotify(), 'Notifications are off', 'Your phone is blocking alerts from Duskwarden.', 'notifyset', 'Turn them on');
  add(p.includes('exact'), 'Exact alarms are off', 'Without them your phone may ring late.', 'exactset', 'Allow exact alarms');
  add(p.includes('battery'), 'Your phone may stop the timer', 'It is allowed to put Duskwarden to sleep to save battery. Let it run, so alarms ring on time with the screen off.', 'battery', 'Let it run');
  add(p.includes('dnd'), 'Total silence is on', 'Do Not Disturb is blocking every alarm. Allow alarms, or switch it off.', 'soundset', 'Open sound settings');
  add(p.includes('alarm'), 'Alarm volume is low', 'Important and urgent alerts use the alarm volume.', 'soundset', 'Open sound settings');
  add(p.includes('screen'), 'Full-screen alarms are off', 'Allow them so an alarm can wake your screen.', 'screenset', 'Allow');
  const m = N.maker();
  add(AUTOSTART[m] && !S.opt.auto, 'One last phone setting', m === 'samsung' ? 'Samsung phones can put apps to sleep. Open Battery on the next screen and choose Unrestricted.' : 'This phone closes apps in the background. Switch on Autostart for Duskwarden, or set its battery use to No restrictions.', 'autostart', 'Open the setting', '<button class="btn full" data-act="autodone">I have done this</button>');
  return out;
}
function alertWarnings() {
  if (!N) return '';
  const p = N.alertProblems();
  return (/silent|notify/.test(p) ? `<div class="card warn"><h2>Normal alerts are silent</h2><p>${p.includes('silent') ? 'Your phone is on silent or vibrate.' : 'Your notification volume is at zero.'} Important and urgent alerts still ring.</p><button class="btn full" data-act="soundset">Open sound settings</button></div>` : '')
    + alarmProblems().map(x => x.html).join('');
}
function focusReady() {
  if (!N) return ''; const p = alarmProblems();
  return p.length ? p[0].html : '<p class="dim" style="text-align:center;margin-top:14px">Ready to ring on time, even with the screen off or the app closed.</p>';
}
function allTasks() {
  const now = today(), q = taskQuery.toLowerCase(), m = S.tasks.filter(t => (t.title + ' ' + t.notes).toLowerCase().includes(q)), by = (a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99'));
  const one = m.filter(t => !recurs(t)).sort(by), late = one.filter(t => isLate(t, now)), next = one.filter(t => t.date >= now && !isDone(t, t.date)), done = one.filter(t => isDone(t, t.date)).reverse().slice(0, 40), rep = m.filter(recurs);
  const sec = (h, r) => r ? `<div class="sec"><h2>${h}</h2></div>${r}` : '';
  return sec('Carried over', late.map(t => taskRow(t, t.date, true)).join('')) + [...new Set(next.map(t => t.date))].map(k => sec(nice(k, { weekday: 'long', day: 'numeric', month: 'long' }), next.filter(t => t.date === k).map(t => taskRow(t, k)).join(''))).join('')
    + sec('Repeating', rep.map(t => `<div class="task p${t.pri}"><button class="body" data-act="edit" data-id="${t.id}"><span dir="auto">${esc(t.title)}</span><small>${repeats(t)}</small></button>${t.time ? `<span class="when">${clock(t.time)}</span>` : ''}</div>`).join('')) + sec('Finished', done.map(t => taskRow(t, t.date)).join(''))
    || `<div class="empty"><h2>${q ? 'No match' : 'No tasks yet'}</h2><p>${q ? 'Try another word.' : 'Go back and add your first one.'}</p></div>`;
}
// ---------- updates ----------
let U = { state: 'idle' };
function updateCard(full) {
  const u = U, box = (h, p, x = '') => `<div class="card up"><h2>${h}</h2><p>${p}</p>${x}</div>`, btn = (l, a = 'update') => `<button class="btn go full" data-act="${a}">${l}</button>`;
  if (u.state === 'ready') return box(`Version ${esc(u.v)} is ready`, esc(u.notes || 'Improvements and fixes.'), btn(`Update now${u.size ? ` (${Math.max(1, Math.round(u.size / 1024))} KB)` : ''}`));
  if (u.state === 'downloading') return box('Downloading the update', 'Your tasks stay as they are.', `<div class="bar"><i style="width:${u.pct || 0}%"></i></div>`);
  if (u.state === 'installing') return box('Confirm the update', 'Tap Update when Android asks. The app closes for a moment. Open it again from its icon or the notification.');
  if (u.state === 'permit') return box('One permission needed', 'Android needs your OK before Duskwarden can update itself. Switch on “Allow from this source”, then come back. You do this once.', btn('Open the setting'));
  if (u.state === 'error' && (full || u.asked)) return box('The update did not finish', esc(u.msg), btn('Try again', u.v ? 'update' : 'check'));
  if (!full) return '';
  return `<div class="card up"><h2>Version ${VERSION}</h2><p>${u.state === 'checking' ? 'Looking for a newer version…' : u.state === 'none' ? 'You have the latest version.' : 'Look for a newer version any time.'}</p><button class="btn full" data-act="check" ${u.state === 'checking' ? 'disabled' : ''}>Check for updates</button></div>`;
}
window.onUpdate = u => {
  U = { ...(u.state === 'ready' || u.state === 'none' ? {} : U), ...u };
  if (u.state === 'ready' || u.state === 'none') { S.upAt = Date.now(); S.upV = u.v || ''; commit.last = JSON.stringify(S); save(); }
  document.querySelectorAll('.upd').forEach(e => { e.innerHTML = updateCard('full' in e.dataset); });
};
const NEWS = ['Normal tasks have their soft chime back. After an earlier update, some phones played the important sound instead.', 'Important alerts always play in full now, for tasks and for the focus timer. Android could cut them short before.', 'Choose how the focus timer alerts you, with the bell on the Focus page. It starts on Important: one loud alert, even on silent. Pick Urgent for the full-screen alarm that keeps ringing.', 'The focus timer now keeps running until it rings. It stays awake with the screen off, with the app closed and while your phone saves battery.', 'The Focus page tells you if a phone setting could stop the alarm, and opens that setting for you.', 'If a timer ended while your phone was off, the app tells you when, instead of ringing late.', 'A new app icon: the watcher in the moonlight.', 'Make it yours: Profile, Change how it looks. Pick from 8 themes, any accent colour, skies, backgrounds, your own pictures, text size and more.', 'The focus timer now counts down in your notification panel and on the lock screen, even with the app closed.', 'When it ends, a louder full-screen alarm rings.', 'It rings again every 30 seconds until you press Dismiss, so you will not miss it.', 'Try it in Profile, Settings, Reminders.'];
const HABITS = [['Drink water', '09:00'], ['Workout', '18:00'], ['Study', '20:00'], ['Read', '21:30'], ['Sleep on time', '23:00']];
let picks = new Set();
function welcome() {
  picks = new Set();
  $('#rankup').innerHTML = `<div class="pic">${heroArt(1, S.look.scene)}</div><form class="in" id="fwelcome"><h1>Welcome</h1><p class="dim">Plan your day, tick things off, and rise from Wanderer to Duskwarden.</p>
  <label for="wname">What should Vesper call you?</label><input id="wname" class="search" autocomplete="off" dir="auto" placeholder="Your name (optional)">
  <div class="lab">Start with a daily habit?</div><div class="chips" style="margin:0">${HABITS.map(([t], i) => `<button type="button" class="chip" data-act="pick" data-i="${i}" aria-pressed="false">${t}</button>`).join('')}</div>
  <p class="dim">Android will ask to send notifications. Allow it so reminders can ring.</p><button class="btn go">Start</button></form>`;
  $('#rankup').dataset.keep = '1'; $('#rankup').hidden = false;
}
function noteCards() {
  const q = query.toLowerCase(), ns = S.notes.filter(n => (n.title + ' ' + n.text).toLowerCase().includes(q)).sort((a, b) => b.pin - a.pin || b.at - a.at);
  return ns.map(n => `<button class="card" data-act="note" data-id="${n.id}">${n.title || n.pin ? `<div class="hd"><h2 dir="auto">${esc(n.title)}</h2>${n.pin ? `<span style="color:var(--moon)">${ic('pin')}</span>` : ''}</div>` : ''}${n.text ? `<p dir="auto">${esc(n.text)}</p>` : ''}</button>`).join('')
    || `<div class="empty"><h2>${q ? 'No match' : 'Nothing to remember yet'}</h2><p>${q ? 'Try another word.' : 'Codes, ideas, things people told you. Tap + to write one.'}</p></div>`;
}
let drawn = '';
const FOCUS_ALERTS = { 1: ['Normal', 'Soft chime'], 2: ['Important', 'Loud, even on silent'], 3: ['Urgent', 'Rings until dismissed'] };
let menu = false;                               // the small alert menu on the Focus page
function closeMenu() { menu = false; $('.menu')?.remove(); $('.bell')?.setAttribute('aria-expanded', 'false'); }
function draw() {
  applyLook();
  const v = $('#view'), where = tab + openList + page, y = where === drawn ? v.scrollTop : 0, x = where === drawn ? $('#days')?.scrollLeft : 0;
  v.innerHTML = V[page || tab](); v.scrollTop = y; if ($('#days')) $('#days').scrollLeft = x || 0; drawn = where;
  $('#nav').innerHTML = [['home', 'Tasks'], ['list', 'Lists'], ['note', 'Notes'], ['focus', 'Focus'], ['me', 'Profile']].map(([k, n]) => `<button data-act="tab" data-t="${k}" ${k === tab ? 'aria-current="page"' : ''}>${ic(k)}${n}</button>`).join('');
  $('#fab').hidden = tab === 'home' || tab === 'focus' || tab === 'me' || !!page || (tab === 'list' && !!openList);
  tickFocus();
}

// ---------- sheets ----------
function show(html, state) { sheet = state || {}; $('#toast').hidden = true; $('#sheet').innerHTML = html; $('#sheet').hidden = $('#veil').hidden = false; $('#sheet').scrollTop = 0; sheet.was = formText(); }
// Closing a form that was changed keeps it for a few seconds, so a stray tap loses nothing.
const formText = () => $('#ftask,#fnote') ? JSON.stringify([...document.querySelectorAll('#sheet input,#sheet textarea,#sheet select')].map(e => e.value).concat(sheet.pri, String(sheet.repeat), !!sheet.monthly, !!sheet.pin)) : '';
function dismiss() {
  if (!sheet) return; const st = sheet, changed = formText() !== st.was, kept = document.createDocumentFragment();
  if (changed) kept.append(...$('#sheet').childNodes);
  hide(); if (changed) toast('Closed without saving', () => { sheet = st; $('#sheet').replaceChildren(kept); $('#sheet').hidden = $('#veil').hidden = false; });
}
function hide() { sheet = null; $('#sheet').hidden = $('#veil').hidden = true; document.activeElement?.blur(); }
const seg = (name, opts, val) => `<div class="seg">${opts.map(([v, l]) => `<button type="button" class="chip" data-act="seg" data-n="${name}" data-v="${v}" aria-pressed="${v === val}">${l}</button>`).join('')}</div>`;
const ALERTS = { 1: 'Reminder: a chime and a buzz.', 2: 'Reminder: a loud bell, even on silent.', 3: 'Reminder: a full-screen alarm that rings until you answer.' };
function taskSheet(t) {
  const e = t || { title: '', notes: '', date: day, time: '', pri: 1, repeat: [], lead: 0, remind: true };
  show(`<h2>${t ? 'Edit task' : 'New task'}</h2><form id="ftask"><label for="tt">What needs doing?</label><input id="tt" dir="auto" autocomplete="off" value="${esc(e.title)}">
  <div class="two"><div><label for="td">${recurs(e) ? 'Starts' : 'Date'}</label><input id="td" type="date" value="${e.date}"></div><div><label for="tm">Time (optional)</label><input id="tm" type="time" value="${e.time}"></div></div>
  <div class="lab">Priority</div>${seg('pri', [[1, 'Normal'], [2, 'Important'], [3, 'Urgent']], e.pri)}<p class="dim" id="prihint">${ALERTS[e.pri]}</p>
  <div class="lab">Repeat</div><div class="seg" style="margin-bottom:6px">${[['', 'Never'], ['0123456', 'Daily'], ['12345', 'Weekdays'], ['m', 'Monthly']].map(([v, l]) => `<button type="button" class="chip" data-act="preset" data-v="${v}" aria-pressed="${v === (e.monthly ? 'm' : [...e.repeat].sort().join(''))}">${l}</button>`).join('')}</div><div class="seg">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="chip" data-act="rep" data-d="${d}" aria-pressed="${e.repeat.includes(d)}">${DAYS[d]}</button>`).join('')}</div>
  <label for="tl">Reminder</label><select id="tl">${[[0, 'At the time'], [5, '5 minutes before'], [10, '10 minutes before'], [30, '30 minutes before'], [60, '1 hour before'], [-1, 'No reminder']].map(([v, l]) => `<option value="${v}" ${(e.remind ? e.lead : -1) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
  <label for="tn">Notes</label><textarea id="tn" dir="auto">${esc(e.notes)}</textarea>
  ${t && occurs(t, day) && recurs(t) && page !== 'all' ? `<button type="button" class="btn full" data-act="skip">Skip ${nice(day)} only</button>` : ''}<div class="acts stick">${t ? '<button type="button" class="btn bad" data-act="deltask">Delete</button>' : ''}<button class="btn go">Save</button></div></form>`, { id: t?.id, pri: e.pri, repeat: [...e.repeat], monthly: !!e.monthly });
  if (!t) $('#tt').focus();
}
function noteSheet(n) {
  show(`<h2>${n ? 'Edit note' : 'New note'}</h2><form id="fnote"><label for="nt">Title</label><input id="nt" dir="auto" autocomplete="off" value="${esc(n?.title)}"><label for="nx">Note</label><textarea id="nx" dir="auto" style="min-height:180px">${esc(n?.text)}</textarea>
  <div class="chips"><button type="button" class="chip" data-act="pin" aria-pressed="${!!n?.pin}">Pin to top</button>${n ? '<button type="button" class="chip" data-act="totask">Make it a task</button>' : ''}</div>
  <div class="acts">${n ? '<button type="button" class="btn bad" data-act="delnote">Delete</button>' : ''}<button class="btn go">Save</button></div></form>`, { id: n?.id, pin: !!n?.pin });
  if (!n) $('#nx').focus();
}
function askText(title, label, value, ok) {
  show(`<h2>${title}</h2><form id="fask"><label for="ask">${label}</label><input id="ask" dir="auto" autocomplete="off" value="${esc(value)}"><div class="acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn go">Save</button></div></form>`, { ok }); $('#ask').focus();
}
const newTask = o => ({ id: uid(), notes: '', lead: 0, remind: true, monthly: false, done: {}, skip: [], ...o });
function wantNotify(t) { if (t.time && t.remind) N?.askNotify(); }
let picking = 'image';
const byId = (a, id) => a.find(x => x.id === id);

const A = {
  tab(d) { if (tab === d.t) openList = null; tab = d.t; page = null; if (!undo) $('#toast').hidden = true; draw(); },
  page(d) { page = d.p; taskQuery = ''; if (!undo) $('#toast').hidden = true; draw(); },
  day(d) { day = d.k; draw(); },
  add() { tab === 'home' ? taskSheet() : tab === 'note' ? noteSheet() : A.listedit({}); },
  close: dismiss, undo() { const f = undo; $('#toast').hidden = true; undo = null; f?.(); }, rankok() { $('#rankup').hidden = true; },
  pick(d, el) { const i = +d.i; picks.delete(i) || picks.add(i); el.setAttribute('aria-pressed', picks.has(i)); },
  back() { if (page) page = null; else openList = null; draw(); },
  toggle(d, el) {
    const t = byId(S.tasks, d.id); if (!t) return;
    const on = toggle(t, d.k); el.parentNode.classList.toggle('done', on); if (on) el.classList.add('pop');
    commit.last = JSON.stringify(S); save(); setTimeout(draw, on ? 380 : 0);
    const list = tasksOn(S.tasks, today());
    if (on && $('#rankup').hidden) toast(list.length > 1 && list.every(x => isDone(x, today())) ? 'Day cleared. Rest well.' : `+${TASK_XP[t.pri]} XP`);
  },
  edit(d) { taskSheet(byId(S.tasks, d.id)); },
  movelate() { const n = today(); S.tasks.filter(t => isLate(t, n)).forEach(t => { t.date = n; }); commit('Moved to today'); },
  habit(d) { const p = parseQuick(d.t, today()), t = newTask({ ...p, repeat: [0, 1, 2, 3, 4, 5, 6] }); S.tasks.push(t); wantNotify(t); commit(`${t.title} added, every day at ${clock(t.time)}`); },
  seg(d, el) { sheet[d.n] = +d.v; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); if (d.n === 'pri') $('#prihint').textContent = ALERTS[d.v]; },
  rep(d, el) { const n = +d.d, i = sheet.repeat.indexOf(n); i < 0 ? sheet.repeat.push(n) : sheet.repeat.splice(i, 1); sheet.monthly = false; A.syncrep(); },
  preset(d) { sheet.monthly = d.v === 'm'; sheet.repeat = sheet.monthly ? [] : [...d.v].map(Number); A.syncrep(); },
  syncrep() {
    const cur = sheet.monthly ? 'm' : [...sheet.repeat].sort().join('');
    document.querySelectorAll('#sheet [data-act=preset]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === cur));
    document.querySelectorAll('#sheet [data-act=rep]').forEach(b => b.setAttribute('aria-pressed', sheet.repeat.includes(+b.dataset.d)));
    $('label[for=td]').textContent = cur ? 'Starts' : 'Date';
  },
  deltask() { S.tasks = S.tasks.filter(t => t.id !== sheet.id); hide(); commit('Task deleted'); },
  skip() { byId(S.tasks, sheet.id).skip.push(day); hide(); commit('Skipped for this day'); },
  openlist(d) { openList = d.id; draw(); },
  listedit(d) {
    const l = byId(S.lists, d.id);
    askText(l ? 'Rename list' : 'New checklist', 'Name', l?.title, v => { if (l) l.title = v; else { S.lists.unshift({ id: openList = uid(), title: v, items: [] }); } commit(); });
  },
  item(d) { const i = byId(byId(S.lists, openList).items, d.id); i.d = !i.d; gain(i.d ? 3 : -3, i.d ? 1 : -1); if (i.d) buzz(20); commit(); },
  edititem(d) { const i = byId(byId(S.lists, openList).items, d.id); askText('Edit item', 'Item', i.t, v => { i.t = v; commit(); }); sheet.item = i.id; $('#fask').insertAdjacentHTML('beforeend', '<button type="button" class="btn full" data-act="topitem">Move to top</button>'); },
  delitem(d) { const l = byId(S.lists, openList); l.items = l.items.filter(i => i.id !== d.id); commit('Item removed'); },
  reset() { byId(S.lists, openList).items.forEach(i => { i.d = false; }); commit('List reset'); },
  cleardone() { const l = byId(S.lists, openList); l.items = l.items.filter(i => !i.d); commit('Checked items removed'); },
  copylist() { const l = byId(S.lists, openList); S.lists.unshift({ id: openList = uid(), title: l.title + ' copy', items: l.items.map(i => ({ id: uid(), t: i.t, d: false })) }); commit('List duplicated'); },
  dellist() { S.lists = S.lists.filter(l => l.id !== openList); openList = null; commit('List deleted'); },
  note(d) { noteSheet(byId(S.notes, d.id)); },
  pin(d, el) { sheet.pin = !sheet.pin; el.setAttribute('aria-pressed', sheet.pin); },
  delnote() { S.notes = S.notes.filter(n => n.id !== sheet.id); hide(); commit('Note deleted'); },
  totask() { const title = $('#nt').value.trim() || $('#nx').value.trim().split('\n')[0], notes = $('#nx').value.trim(); hide(); day = today(); tab = 'home'; draw(); taskSheet(); $('#tt').value = title; $('#tn').value = notes === title ? '' : notes; },
  customlen() { askText('Focus length', 'Minutes, from 1 to 180', focusLen, v => { const m = Math.round(+v); if (m >= 1 && m <= 180) focusLen = m; else toast('Choose 1 to 180 minutes'); draw(); }); $('#ask').inputMode = 'numeric'; $('#ask').select(); },
  pausefocus() { const f = S.focus; if (f.left) { f.end = Date.now() + f.left; f.left = 0; } else f.left = Math.max(1, f.end - Date.now()); syncFocus(); commit(); },
  alertmenu() { menu = !menu; draw(); },
  focuspri(d) { S.focusPri = +d.p; menu = false; N?.focusAlert(S.focusPri); commit(); },
  len(d) { focusLen = +d.m; draw(); },
  startfocus() { S.focus = { end: Date.now() + focusLen * 6e4, min: focusLen }; N?.askNotify(); syncFocus();
    if (N?.canNotify() && !S.opt.asked && N.alertProblems().includes('battery')) { S.opt.asked = true; N.askBattery(); } // once, then the Focus page keeps offering it
    buzz(30); commit(); },
  timeok: timeDone, stopfocus() { S.focus = null; syncFocus(); commit(); toast('Focus stopped'); },
  opt(d) { S.opt[d.k] = !S.opt[d.k]; if ((d.k === 'remind' || d.k === 'morning') && S.opt[d.k]) N?.askNotify(); commit(); },
  morningat() { show(`<h2>Morning reminder</h2><form id="fmorning"><label for="mt">Time</label><input id="mt" type="time" required value="${S.morningAt}"><div class="acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn go">Save</button></div></form>`); },
  notifyset() { N.openNotifySettings(); }, battery() { N.askBattery(); }, exactset() { N.openExactSettings(); }, autostart() { N.openAutostart(); }, autodone() { S.opt.auto = true; commit(); },
  check() { if (N) { window.onUpdate({ state: 'checking' }); N.checkUpdate(); } else toast('Updates arrive in the Android app'); },
  update() {
    if (N) return U.state === 'permit' && !N.canInstall() ? N.openInstallSettings() : N.installUpdate();
    let p = 0; const go = setInterval(() => { p += 10; window.onUpdate({ state: 'downloading', pct: p }); if (p >= 100) { clearInterval(go); U = { state: 'idle' }; draw(); toast('On your phone, Android now asks you to confirm'); } }, 120);
  },
  topitem() { const l = byId(S.lists, openList), i = byId(l.items, sheet.item); l.items = [i, ...l.items.filter(x => x !== i)]; hide(); commit(); },
  name() { askText('Your name', 'What should Vesper call you?', S.name, v => { S.name = v; commit(); }); },
  look(d) {
    if (d.v === 'image' && !(d.k === 'back' ? S.back : S.image)) return A[d.k === 'back' ? 'backpic' : 'image'](); // switch once a picture is chosen
    S.look[d.k] = d.v; commit();
  },
  accent(d) { S.look.acc = d.v; commit(); },
  luck() { const any = a => a[Math.floor(Math.random() * a.length)]; for (const k of ['theme', 'scene', 'font', 'check', 'corner', 'rows']) S.look[k] = any(LOOK[k]); S.look.back = any(['dusk', 'stars', 'embers']); S.look.acc = Math.random() < .6 ? '' : any(ACCENTS); commit('How about this?'); },
  lookreset() { S.look = cleanLook(); commit('Back to the default look'); },
  image() { picking = 'image'; $('#pick-image').click(); }, backpic() { picking = 'back'; $('#pick-image').click(); },
  test(d) {
    const p = +d.p;
    if (p === 4) { if (S.focus) return toast('A focus timer is running'); if (!N) return timeUp(0); N.askNotify(); N.focusAlert(S.focusPri); N.testFocus(); return toast('Ringing in 5 seconds'); }
    if (N) { N.askNotify(); N.test(p); toast('Ringing in 5 seconds'); } else ring('test', today(), 'Test alert', p); },
  soundset() { N.openSoundSettings(); }, screenset() { N.openFullScreenSettings(); },
  export() {
    const s = JSON.stringify(S);
    if (N) return N.exportFile(`duskwarden-${today()}.json`, s);
    (navigator.clipboard?.writeText(s) || Promise.reject()).then(() => toast('Backup copied'), () => toast('Copying is blocked here'));
  },
  import() { $('#pick-backup').click(); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (menu && !e.target.closest('.menu,.bell')) closeMenu(); // a tap anywhere else closes it and still does its own job
  if (el) A[el.dataset.act]?.(el.dataset, el);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const id = e.target.id;
  if (id === 'quick') {
    const p = parseQuick($('#q').value, day); if (!p.title) return taskSheet();
    const t = newTask(p); S.tasks.push(t); wantNotify(t); commit(); $('#q').focus();
    toast(p.date === day ? 'Task added' : `Added for ${fromKey(p.date).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })}`);
  } else if (id === 'additem') {
    const v = $('#item').value.trim(); if (!v) return;
    byId(S.lists, openList).items.push({ id: uid(), t: v, d: false }); commit(); $('#item').focus();
  } else if (id === 'ftask') {
    const title = $('#tt').value.trim(); if (!title) return $('#tt').focus();
    const lead = +$('#tl').value, o = { monthly: sheet.monthly, title, notes: $('#tn').value.trim(), date: $('#td').value || day, time: $('#tm').value.slice(0, 5), pri: sheet.pri, repeat: sheet.repeat, remind: lead >= 0, lead: Math.max(0, lead) };
    let t = byId(S.tasks, sheet.id);
    if (t) { if (!recurs(t) && !recurs(o) && t.done[t.date]) t.done = { [o.date]: true }; Object.assign(t, o); } else S.tasks.push(t = newTask(o));
    if (!recurs(t)) { t.skip = []; day = t.date; }
    hide(); wantNotify(t); commit(); toast('Saved');
  } else if (id === 'fnote') {
    const o = { title: $('#nt').value.trim(), text: $('#nx').value.trim(), pin: sheet.pin, at: Date.now() }, n = byId(S.notes, sheet.id);
    if (o.title || o.text) { n ? Object.assign(n, o) : S.notes.push({ id: uid(), ...o }); commit(); } hide();
  } else if (id === 'fmorning') { S.morningAt = $('#mt').value.slice(0, 5) || '08:00'; hide(); commit(); toast('Saved');
  } else if (id === 'fwelcome') {
    S.name = $('#wname').value.trim(); picks.forEach(i => S.tasks.push(newTask({ title: HABITS[i][0], date: today(), time: HABITS[i][1], pri: 1, repeat: [0, 1, 2, 3, 4, 5, 6] })));
    delete $('#rankup').dataset.keep; $('#rankup').hidden = true; document.activeElement?.blur(); S.ver = VERSION; N?.askNotify(); commit();
  } else if (id === 'fask') { const v = $('#ask').value.trim(), ok = sheet.ok; if (!v) return; hide(); ok(v); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'dim' || e.target.id === 'acc') { S.look[e.target.id] = e.target.id === 'dim' ? +e.target.value : e.target.value; return applyLook(); }
  if (e.target.id === 'q') {
    const v = e.target.value, p = parseQuick(v, day);
    $('#hint').textContent = p.title && p.title !== v.trim() ? [fromKey(p.date).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }), p.time && clock(p.time), p.monthly ? 'Monthly' : repeatText(p.repeat), ['', '', 'Important', 'Urgent'][p.pri]].filter(Boolean).join(' · ') : '';
  } else if (e.target.id === 'search') { query = e.target.value; $('#notes').innerHTML = noteCards(); }
  else if (e.target.id === 'tsearch') { taskQuery = e.target.value; $('#alltasks').innerHTML = allTasks(); }
});
document.addEventListener('paste', e => {       // several pasted lines become several checklist items
  if (e.target.id !== 'item') return;
  const lines = e.clipboardData.getData('text').split('\n').map(x => x.replace(/^\s*(?:[-*•]|\[.?\])\s*/, '').trim()).filter(Boolean);
  if (lines.length > 1) { e.preventDefault(); byId(S.lists, openList).items.push(...lines.map(t => ({ id: uid(), t, d: false }))); commit(`${lines.length} items added`); }
});
document.addEventListener('change', async e => {
  const f = e.target.files?.[0];
  if (e.target.id === 'dim' || e.target.id === 'acc') commit();
  else if (e.target.id === 'jump' && e.target.value) { day = e.target.value; draw(); }
  else if (e.target.id === 'pick-image' && f) {
    const url = URL.createObjectURL(f), im = new Image(); im.src = url;
    try {
      await im.decode(); const k = Math.min(1, (picking === 'back' ? 1400 : 1000) / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      S[picking] = c.toDataURL('image/jpeg', .82); S.look[picking === 'back' ? 'back' : 'hero'] = 'image'; commit('Picture changed');
    } catch { toast('That picture could not be opened'); }
    URL.revokeObjectURL(url); e.target.value = '';
  } else if (e.target.id === 'pick-backup' && f) {
    try { const o = JSON.parse(await f.text()); if (!Array.isArray(o.tasks)) throw 0; S = clean(o); openList = null; commit('Backup restored'); } catch { toast('That file is not a Duskwarden backup'); }
    e.target.value = '';
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') window.goBack(); });

// ---------- time ----------
// Tells the phone (or the simulator) what to count down in the notification panel.
function syncFocus() {
  const f = S.focus;
  N?.focusAlert(S.focusPri);
  if (N) f?.left ? N.pauseFocus(f.left) : N.focus(f ? f.end : 0); else tell('focus', { end: f?.end || 0, left: f?.left || 0 });
}
// The finished timer stays on screen until it is dismissed here, on the alarm screen or in the notification.
let heard = false, hushed = 0;
function timeUp(min, late) {
  if (!$('#timeup').hidden) return;
  heard = false; if (!late) buzz(600); if (sheet) dismiss();
  $('#timeup').innerHTML = `<div class="orb">${ic('bell')}</div><h1>Time is up</h1><p>${min ? `You focused for ${min} minute${min === 1 ? '' : 's'}. +${min} XP` : 'Your focus timer has finished.'}</p><p class="dim">${late ? `It ended at ${late}.` : S.focusPri === 3 ? 'It rings again every 30 seconds until you dismiss it.' : ''}</p><button class="btn" data-act="timeok">Dismiss</button>`;
  $('#timeup').hidden = false; tell('notify', { id: 'focus', k: '', title: 'Focus complete', pri: S.focusPri });
}
function timeDone() { hushed = Date.now(); $('#timeup').hidden = true; if (N) N.dismissFocus(); else tell('hush', {}); }
function checkRinging() {                       // follows an alarm that was answered outside the page
  if (!N || Date.now() - hushed < 3000) return; const on = N.focusRinging();
  if (on) { if ($('#timeup').hidden) timeUp(0); heard = true; } else if (heard) { heard = false; $('#timeup').hidden = true; }
}
function followClock() { const f = S.focus, e = N?.focusEnd(); if (f && !f.left && e > 0) f.end = e; } // the phone's clock may have been changed
function tickFocus() {
  const f = S.focus; if (!f) return;
  const ms = f.left || f.end - Date.now();
  if (ms <= 0) {
    S.focus = null; S.focusMin += f.min; gain(f.min, 1); commit(); timeUp(f.min, ms < -6e4 && !N?.focusRinging() ? clock(new Date(f.end).toTimeString().slice(0, 5)) : ''); if (!N) syncFocus(); return;
  }
  if (tab !== 'focus' || !$('#left')) return;
  const s = Math.ceil(ms / 1000); $('#left').textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`;
  $('#arc').setAttribute('stroke-dasharray', `${ms / (f.min * 600)} 100`);
}
// In a browser there is no alarm service, so the page rings for itself while open.
const rung = new Set(), snoozed = []; let last = Date.now();
function ring(id, k, title, pri = byId(S.tasks, id)?.pri || 1) { framed ? tell('notify', { id, k, title, pri }) : toast(title); }
function tickReminders() {
  const now = Date.now(), n = today();
  if (S.opt.remind) for (const k of [n, shift(n, 1)]) for (const t of S.tasks) {
    if (!t.time || !t.remind || !occurs(t, k) || isDone(t, k)) continue;
    const at = remindAt(t, k); if (at > last && at <= now && !rung.has(t.id + k + at)) { rung.add(t.id + k + at); ring(t.id, k, t.title); }
  }
  for (const s of snoozed.splice(0)) s.at <= now ? ring(s.id, s.k, s.title) : snoozed.push(s);
  last = now;
}
setInterval(() => {
  tickFocus(); checkRinging(); if (!N) tickReminders();
  if (today() !== seen) { if (day === seen) day = today(); seen = today(); if (!sheet) draw(); }
}, 1000);

function finish(id, k) { const t = byId(S.tasks, id); if (t && !isDone(t, k) && occurs(t, k)) toggle(t, k); }
window.goBack = () => {                         // returns true when the app handled Back
  if (!$('#timeup').hidden) return timeDone(), true;
  if (menu) return closeMenu(), true;
  if (!$('#rankup').hidden) return $('#rankup').dataset.keep ? false : (A.rankok(), true);
  if (sheet) return dismiss(), true;
  if (page) return A.back(), true;
  if (openList && tab === 'list') return A.back(), true;
  if (tab !== 'home') return A.tab({ t: 'home' }), true;
  return false;
};
window.appResume = () => {                      // actions taken on notifications, and text shared from other apps
  if (!N) return;
  followClock(); tickFocus(); checkRinging();
  if (U.state === 'permit' && N.canInstall()) N.installUpdate();
  if ((page === 'settings' || (tab === 'focus' && !page)) && !sheet) draw();
  const go = N.takeShortcut(); if (go && !$('#rankup').dataset.keep) { hide(); page = null; tab = go === 'note' ? 'note' : 'home'; day = today(); draw(); go === 'note' ? noteSheet() : taskSheet(); }
  const did = JSON.parse(N.drain()); did.forEach(x => finish(x.id, x.date)); if (did.length) commit();
  const s = N.takeShare(); if (s) { S.notes.push({ id: uid(), title: '', text: s, pin: false, at: Date.now() }); tab = 'note'; page = null; commit(); toast('Saved to notes'); }
};
window.addEventListener('message', e => {
  if (!framed || e.source !== window.parent) return; const m = e.data || {};
  if (m.dusk === 'back' && !window.goBack()) tell('home', {});
  if (m.dusk === 'done') { finish(m.id, m.k); commit(); }
  if (m.dusk === 'dismissed') $('#timeup').hidden = true;
  if (m.dusk === 'quick') { S.focus = { end: Date.now() + 1e4, min: 1 }; tab = 'focus'; page = null; hide(); syncFocus(); commit(); }
  if (m.dusk === 'snooze') snoozed.push({ id: m.id, k: m.k, title: m.title, at: Date.now() + 6e5 });
  if (m.dusk === 'reset') { S = fresh(); if (m.sample) demo(); day = today(); tab = 'home'; page = openList = null; hide(); A.rankok(); $('#timeup').hidden = true; syncFocus(); delete $('#rankup').dataset.keep; commit(); if (!m.sample) welcome(); }
  if (m.dusk === 'update') { hide(); tab = 'home'; page = null; draw(); $('#view').scrollTop = 0; window.onUpdate({ state: 'ready', v: '1.5.4', notes: 'This is a preview of how an update will look.' }); }
});
if (framed && !S.tasks.length && !S.lists.length && !S.notes.length && !S.xp) demo();
// While the keyboard is open, the bottom bar would only take space from what is being typed.
let tall = 0, wide = 0;
addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; tall = 0; } tall = Math.max(tall, innerHeight); document.body.classList.toggle('kb', innerHeight < tall * .75); });
const isNew = !S.ver && !S.tasks.length && !S.lists.length && !S.notes.length && !S.xp, updated = !isNew && S.ver !== VERSION;
if (!isNew) S.ver = VERSION;
N?.focusAlert(S.focusPri);
followClock();
if (S.focus && (S.focus.left || S.focus.end > Date.now())) syncFocus(); // an update or a swipe may have removed the countdown
commit(); if (isNew) welcome(); window.appResume();
if (updated && !framed && !sheet) show(`<h2>What’s new in ${VERSION}</h2><ul class="news">${NEWS.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn go full" data-act="close">Got it</button>`);
if (N && S.opt.update && (Date.now() - S.upAt > 6 * 36e5 || (S.upV && newer(S.upV, VERSION)))) N.checkUpdate();
tell('ready', {});
