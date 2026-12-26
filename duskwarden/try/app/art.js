// Vesper, the Duskwarden, and the skies behind: drawn for this app, coloured by the current theme.
const stop = (o, v, a = 1) => `<stop offset="${o}" style="stop-color:var(--${v});stop-opacity:${a}"/>`;
const DEFS = `<defs>
<linearGradient id="sk" x2="0" y2="1">${stop(0, 'sky1')}${stop(.85, 'sky2')}</linearGradient>
<linearGradient id="mn" x2="0" y2="1">${stop(0, 'orb1')}${stop(1, 'orb2')}</linearGradient>
<linearGradient id="ck" x2=".9" y2="1">${stop(0, 'cloak1')}${stop(1, 'cloak2')}</linearGradient>
<linearGradient id="fl" x2="0" y2="1">${stop(0, 'cloak2', 0)}${stop(1, 'cloak2')}</linearGradient>
<radialGradient id="co">${stop(.5, 'orb2', 0)}${stop(.52, 'orb1')}${stop(.56, 'orb2', .75)}${stop(.72, 'orb2', .25)}${stop(1, 'orb2', 0)}</radialGradient>
<radialGradient id="hz">${stop(0, 'orb2', .55)}${stop(1, 'orb2', 0)}</radialGradient>
<radialGradient id="gl">${stop(0, 'glow', .85)}${stop(1, 'glow', 0)}</radialGradient>
<linearGradient id="au" x2="0" y2="1">${stop(0, 'acc', 0)}${stop(.7, 'acc', .55)}${stop(1, 'acc', 0)}</linearGradient>
</defs>`;
const c = v => `style="fill:var(--${v})"`;
const STARS = [[38, 40, 1.4], [82, 72, 1], [330, 34, 1.6], [364, 92, 1], [300, 60, 1], [20, 104, 1.2], [120, 28, 1], [58, 142, .9], [348, 150, .9], [262, 20, 1.1], [16, 18, .9], [376, 52, 1.2]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
const PINES = `<g ${c('tree')}><path d="M26 300V206l-16 26 9-2-15 28h52l-15-28 9 2z"/><path d="M356 300V196l-18 30 10-2-17 32h54l-17-32 10 2z"/><path d="M78 300v-70l-12 20 7-2-11 20h36l-11-20 7 2z"/></g>`;
const RUINS = `<g ${c('tree')}><path d="M0 300V214h10v-10h9v10h9v-10h9v10h8v-34l13-24 13 24v36l14 10v74z"/><path d="M390 300V188l-10-8v-22l-11-22-11 22v40h-9v-9h-9v9h-10v24l-16 12v66z"/></g>
<g ${c('glow')} opacity=".8"><path d="M55 190q3-6 6 0v9h-6z"/><path d="M366 172q3-6 6 0v9h-6z"/><path d="M345 214q3-6 6 0v8h-6z"/></g>`;
const SKY = {
  eclipse: `<circle cx="195" cy="118" r="190" fill="url(#hz)"/><g ${c('orb1')} opacity=".13"><path d="M195 118L60-60h30zM195 118L330-50h-22zM195 118L-40 96v26zM195 118L430 70v34zM195 118L178-80h20z"/></g>
    <circle cx="195" cy="118" r="172" fill="url(#co)"/><circle cx="195" cy="118" r="88" ${c('sky1')}/><circle cx="262" cy="60" r="26" fill="url(#gl)"/><circle cx="262" cy="60" r="5" ${c('orb1')}/>`,
  moon: `<circle cx="195" cy="128" r="150" fill="url(#hz)" opacity=".5"/><circle cx="195" cy="128" r="100" fill="url(#mn)"/><g ${c('orb2')} opacity=".6"><circle cx="138" cy="84" r="15"/><circle cx="256" cy="104" r="20"/><circle cx="248" cy="60" r="8"/><circle cx="118" cy="140" r="9"/></g>`,
  crescent: `<circle cx="82" cy="78" r="90" fill="url(#hz)" opacity=".6"/><path d="M96 34A46 46 0 1 0 122 104A40 40 0 1 1 96 34z" fill="url(#mn)"/>
    <g ${c('orb1')}><path d="M268 44l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM160 38l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>`,
  aurora: `<g fill="url(#au)"><path d="M-10 60C60 10 110 90 190 50S320 10 400 60V190C330 130 270 200 190 160S60 140-10 200z"/><path d="M-10 110C80 60 130 130 220 90S340 70 400 110V210C320 170 260 220 190 190S60 180-10 220z" opacity=".7"/></g><circle cx="318" cy="52" r="17" fill="url(#mn)"/>`
};
const sky = scene => `<rect width="390" height="300" fill="url(#sk)"/><g ${c('orb1')} opacity=".8">${STARS}</g>${SKY[scene]}
<path d="M0 236C50 196 74 214 112 190C150 214 250 196 288 184C326 208 350 196 390 226V300H0z" ${c('hill')}/>${scene === 'eclipse' ? RUINS : PINES}`;
// `rank` (0-6) adds wisps, a brighter lantern and, later, the owl companion and antlers.
function vesper(rank, hood) {
  const wisps = [[62, 96], [322, 60], [104, 118], [356, 206], [40, 140], [296, 88]].slice(0, rank)
    .map(([x, y], i) => `<g class="wisp" style="animation-delay:${-i * 1.3}s"><circle cx="${x}" cy="${y}" r="13" fill="url(#gl)"/><path d="M${x} ${y - 9}q6 7 0 13q-6-6 0-13z" ${c('glow')}/></g>`).join('');
  const antlers = rank >= 5 ? `<g fill="none" style="stroke:var(--moon)" stroke-width="4" stroke-linecap="round"><path d="M176 95C158 76 157 57 139 46M162 75C150 72 144 74 134 68M156 61C157 51 153 43 155 33"/><path d="M214 95C232 76 233 57 251 46M228 75C240 72 246 74 256 68M234 61C233 51 237 43 235 33"/></g>` : '';
  const owl = rank >= 3 ? `<g transform="translate(120 132)"><path d="M0 14C0-4 26-4 26 14C28 32 20 42 13 42C5 42-2 32 0 14zM1 6L4-6L11 1M25 6L22-6L15 1" ${c('edge')}/><path d="M6 24q7 12 14 0q-1 14-7 16q-6-2-7-16z" ${c('dim')}/><g ${c('moon')}><circle cx="8" cy="12" r="5"/><circle cx="18" cy="12" r="5"/></g><g fill="#0a0a10"><circle cx="8" cy="12" r="2"/><circle cx="18" cy="12" r="2"/></g><path d="M13 14l-2 4h4z" ${c('hot')}/></g>` : '';
  return `${antlers}
${hood ? `<path d="M190 66C178 82 150 104 149 152C112 176 98 236 86 300H306C296 236 280 176 241 152C240 112 214 90 190 66z" fill="url(#ck)"/>
<path d="M190 66C214 90 240 112 241 152C280 176 296 236 306 300H290C280 240 262 192 228 168C234 128 222 100 190 66z" ${c('rim')}/>
<path d="M190 66C178 82 150 104 149 152C112 176 98 236 86 300H90C104 238 118 182 155 156C154 112 178 88 190 66z" ${c('rim')} opacity=".45"/>` : `<path d="M195 82C150 82 146 128 150 152C112 176 98 236 86 300H306C296 236 280 176 240 152C244 128 240 82 195 82z" fill="url(#ck)"/><path d="M195 82C222 82 240 108 240 152C280 176 296 236 306 300H288C278 240 258 190 226 166C232 130 222 98 195 82z" ${c('rim')}/>`}
<path d="M194 98C168 106 163 136 172 158C180 170 210 170 218 158C227 136 221 106 194 98z" fill="#07050a"/>
<g ${c('glow')}><ellipse cx="183" cy="136" rx="15" ry="9" fill="url(#gl)" opacity=".5"/><ellipse cx="207" cy="136" rx="15" ry="9" fill="url(#gl)" opacity=".5"/><path d="M174 132q11-3 17 5q-11 4-17-5zM216 132q-11-3-17 5q11 4 17-5z"/></g>
<path d="M156 160C174 186 216 186 234 160L240 178C216 206 174 206 150 178z" ${c('hot')}/><path d="M150 178C174 206 216 206 240 178L238 172C214 197 176 197 152 172z" fill="#000" opacity=".22"/>
<path d="M222 184q20 32 12 78l-15-10-10 14q8-46-2-74z" ${c('hot')}/><path d="M222 184q20 32 12 78l-15-10-10 14q8-46-2-74z" fill="#000" opacity=".25"/>
<circle cx="195" cy="190" r="8" ${c('moon')}/><circle cx="197.500" cy="188.500" r="6" ${c('cloak2')}/>
<path d="M150 300C146 258 156 226 168 206M236 300C240 262 234 236 226 214M118 300C120 270 128 240 138 222" style="stroke:var(--edge)" opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M246 212C262 206 280 198 292 184L300 194C290 214 268 228 250 234z" ${c('cloak1')}/>
<path d="M296 300L298 96M298 98C298 76 336 74 334 102" stroke="#7d6353" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="297" cy="188" r="8" fill="#e8c4a0"/>
<circle cx="334" cy="130" r="${46 + rank * 5}" fill="url(#gl)"/>
<path d="M334 102v8M322 112h24l5 8h-34z" stroke="#2f2a33" stroke-width="3" fill="#2f2a33"/><path d="M320 121h28l-4 26h-20z" ${c('glow')}/><path d="M334 126q7 9 0 17q-7-8 0-17z" fill="#fff"/><path d="M320 121l4 26M348 121l-4 26M318 149h32" stroke="#2f2a33" stroke-width="4" stroke-linecap="round"/>
${owl}${wisps}`;
}
const heroArt = (rank, scene = 'moon', who = 'vesper', low = false) => `<svg viewBox="0 ${low ? '52 390 248' : '0 390 300'}" preserveAspectRatio="xMidYMin slice" role="img" aria-label="${who !== 'none' ? 'Vesper, a hooded warden holding a glowing lantern' : 'A night sky over dark hills'}">${DEFS}${sky(scene)}${who === 'none' ? '' : vesper(rank, who === 'hood')}</svg>`;
// The layer behind the whole app.
function backArt(kind) {
  if (kind === 'plain' || kind === 'image') return '';
  let s = 7; const r = n => (s = s * 16807 % 2147483647) / 2147483647 * n;
  const dots = Array.from({ length: kind === 'stars' ? 90 : 34 }, () => `<circle cx="${r(400).toFixed(0)}" cy="${r(860).toFixed(0)}" r="${(.5 + r(1.1)).toFixed(1)}" opacity="${(.2 + r(.6)).toFixed(2)}"/>`).join('');
  return (kind === 'embers' ? Array.from({ length: 14 }, () => `<i style="left:${r(100).toFixed(0)}%;width:${(3 + r(4)).toFixed(0)}px;animation-duration:${(9 + r(10)).toFixed(1)}s;animation-delay:-${r(19).toFixed(1)}s"></i>`).join('')
    : `<svg viewBox="0 0 400 860" preserveAspectRatio="xMidYMin slice" aria-hidden="true" ${c('moon')}>${dots}</svg>`);
}
