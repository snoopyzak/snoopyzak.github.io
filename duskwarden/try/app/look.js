// How the app looks: themes, the options people can change, and the colours worked out from them.
// sky: top, bottom. orb: core, halo. cloak: light side, dark side. Everything else is an interface colour.
const THEMES = {
  moonlit: { name: 'Moonlit', bg: '#0b1319', up: '#13212a', up2: '#1c303b', ink: '#eaf4f1', dim: '#93aaaf', acc: '#6cf2cb', hot: '#ff8259', moon: '#f2d9a8', sky: ['#0c1b26', '#1d4350'], orb: ['#f2f7ec', '#9cc9c4'], hill: '#17353f', tree: '#10262f', cloak: ['#1b2c38', '#0a141b'], rim: '#4f8d92', glow: '#8dffd9' },
  eclipse: { name: 'Eclipse', bg: '#110c13', up: '#1d1520', up2: '#30232f', ink: '#f8efe9', dim: '#b3a1a9', acc: '#ffb35c', hot: '#ff6f5e', moon: '#ecd8ba', sky: ['#120b17', '#5b2430'], orb: ['#fff1d2', '#ff9446'], hill: '#331622', tree: '#200e19', cloak: ['#33232f', '#0f0a11'], rim: '#d8743f', glow: '#ffc873' },
  blood: { name: 'Bloodmoon', bg: '#12090b', up: '#201114', up2: '#361c21', ink: '#f9ecea', dim: '#ba9d9e', acc: '#ff6470', hot: '#ffa24a', moon: '#f0cdb4', sky: ['#16070b', '#6b1a25'], orb: ['#ffd0bd', '#e23b3f'], hill: '#3a0f17', tree: '#230910', cloak: ['#35161d', '#10070a'], rim: '#c2414a', glow: '#ff9a8a' },
  frost: { name: 'Frost', bg: '#0a1119', up: '#131e2b', up2: '#203145', ink: '#edf5fc', dim: '#9aaec4', acc: '#8fcbff', hot: '#ff8080', moon: '#e6dfc4', sky: ['#0b1626', '#34597f'], orb: ['#ffffff', '#a9d3f5'], hill: '#24425f', tree: '#152a40', cloak: ['#253a52', '#0b1420'], rim: '#7fb0d8', glow: '#c4e8ff' },
  moss: { name: 'Mosswood', bg: '#0c120d', up: '#162019', up2: '#253428', ink: '#eff5ea', dim: '#9fb19f', acc: '#b6de6e', hot: '#ff8d5f', moon: '#ecd79c', sky: ['#0b160f', '#35543a'], orb: ['#fbf6d3', '#c9d98a'], hill: '#1e3a26', tree: '#122417', cloak: ['#233629', '#0b130d'], rim: '#7da35c', glow: '#e2ff9c' },
  shade: { name: 'Nightshade', bg: '#0f0d18', up: '#1b1828', up2: '#2d2842', ink: '#f1eefb', dim: '#a9a3c0', acc: '#bda6ff', hot: '#ff7d9d', moon: '#f0d6a6', sky: ['#110d20', '#47336f'], orb: ['#f6ecff', '#b18df0'], hill: '#2b2149', tree: '#1a142f', cloak: ['#2c2547', '#0e0b18'], rim: '#8a6fd0', glow: '#dcc8ff' },
  void: { name: 'Black', bg: '#000000', up: '#131313', up2: '#262626', ink: '#f4f4f4', dim: '#a3a3a3', acc: '#e8e8e8', hot: '#ff6d58', moon: '#d9c9a3', sky: ['#000000', '#2a2a2a'], orb: ['#ffffff', '#8c8c8c'], hill: '#1a1a1a', tree: '#0d0d0d', cloak: ['#262626', '#070707'], rim: '#8a8a8a', glow: '#ffffff' },
  dawn: { name: 'Dawn', light: true, bg: '#f7efe6', up: '#ffffff', up2: '#ecdfd2', ink: '#2b1f26', dim: '#6d5c62', acc: '#a8431c', hot: '#b8293f', moon: '#80540f', sky: ['#f2a27c', '#fbe3c4'], orb: ['#fffbe9', '#ffd08a'], hill: '#dcae93', tree: '#b98776', cloak: ['#5d4350', '#33222c'], rim: '#f0b184', glow: '#fff0b8' }
};
const ACCENTS = ['#ffb35c', '#ff7a6b', '#ff8fc0', '#bda6ff', '#8fcbff', '#6cf2cb', '#b6de6e', '#f2d9a8'];
// Every choice and its allowed values. The first value is the default.
const LOOK = {
  theme: Object.keys(THEMES),
  scene: ['moon', 'eclipse', 'crescent', 'aurora'],
  hero: ['vesper', 'hood', 'image', 'none'],
  head: ['tall', 'short', 'off'],
  back: ['plain', 'dusk', 'stars', 'embers', 'image'],
  soft: ['no', 'yes'],
  font: ['sharp', 'clean', 'story'],
  size: ['m', 's', 'l'],
  rows: ['lines', 'cards'],
  gap: ['cozy', 'compact'],
  corner: ['round', 'soft', 'sharp'],
  check: ['diamond', 'circle', 'square'],
  start: ['home', 'list', 'note', 'focus'],
  move: ['on', 'off']
};
const cleanLook = o => {
  const l = {}; o = o && typeof o === 'object' ? o : {};
  for (const k in LOOK) l[k] = LOOK[k].includes(o[k]) ? o[k] : LOOK[k][0];
  l.acc = /^#[0-9a-f]{6}$/i.test(o.acc) ? o.acc : '';
  l.dim = Number.isFinite(o.dim) ? Math.min(90, Math.max(20, o.dim)) : 75;
  return l;
};

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// Moves a colour towards the text colour until it can be read on every given surface.
const readable = (c, ink, ...on) => { for (let t = 0; t <= 1; t += .1) { const m = mix(c, ink, t); if (on.every(s => contrast(m, s) >= 4.5)) return m; } return ink; };
const onTop = c => { const dark = mix(c, '#000000', .86); return contrast(dark, c) >= 4.5 ? dark : contrast('#ffffff', c) >= 4.5 ? '#ffffff' : '#000000'; };
function colors(look) {
  const t = THEMES[look.theme], acc = look.acc || t.acc;
  const p2 = mix(t.up, t.moon, t.light ? .16 : .15), p3 = mix(t.up, t.hot, t.light ? .14 : .24);
  return {
    bg: t.bg, up: t.up, up2: t.up2, ink: t.ink, dim: t.dim, hot: t.hot, moon: t.moon, acc,
    acct: readable(acc, t.ink, t.bg, t.up), on: onTop(acc), onhot: onTop(t.hot), p2, p3,
    p2t: readable(t.moon, t.ink, p2), p3t: readable(t.hot, t.ink, p3), hott: readable(t.hot, t.ink, t.bg, t.up, t.up2),
    soft: mix(t.ink, t.dim, .4), line: mix(t.bg, t.ink, t.light ? .13 : .1), edge: mix(t.up2, t.dim, .55), nav: mix(t.bg, t.up, .6),
    sky1: t.sky[0], sky2: t.sky[1], orb1: t.orb[0], orb2: t.orb[1], hill: t.hill, tree: t.tree, cloak1: t.cloak[0], cloak2: t.cloak[1], rim: t.rim, glow: t.glow
  };
}
if (typeof module !== 'undefined') module.exports = { THEMES, LOOK, ACCENTS, cleanLook, colors, contrast, mix };
