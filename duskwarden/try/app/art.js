// Vesper, the Duskwarden: an original character drawn for this app.
// `rank` (0-6) adds wisps, a brighter lantern and, later, the owl companion and antlers.
function heroArt(rank) {
  const wisps = [[62, 96], [322, 150], [104, 118], [352, 236], [40, 140], [296, 88]].slice(0, rank)
    .map(([x, y], i) => `<g class="wisp" style="animation-delay:${-i * 1.3}s"><circle cx="${x}" cy="${y}" r="13" fill="url(#gl)"/><path d="M${x} ${y - 9}q6 7 0 13q-6-6 0-13z" fill="#d9fff3"/></g>`).join('');
  const antlers = rank >= 5 ? `<g fill="none" stroke="#c8d6df" stroke-width="4" stroke-linecap="round"><path d="M176 92C160 74 158 56 140 46M164 73C152 70 146 72 136 66M158 60C158 50 154 42 156 32"/><path d="M214 92C230 74 232 56 250 46M226 73C238 70 244 72 254 66M232 60C232 50 236 42 234 32"/></g>` : '';
  const owl = rank >= 3 ? `<g transform="translate(126 134)"><path d="M0 14C0-4 26-4 26 14C28 32 20 42 13 42C5 42-2 32 0 14z" fill="#31455a"/><path d="M1 6L4-6L11 1M25 6L22-6L15 1" fill="#31455a"/><path d="M6 24q7 12 14 0q-1 14-7 16q-6-2-7-16z" fill="#6b8597"/><circle cx="8" cy="12" r="5" fill="#ffb38a"/><circle cx="18" cy="12" r="5" fill="#ffb38a"/><circle cx="8" cy="12" r="2" fill="#0a1218"/><circle cx="18" cy="12" r="2" fill="#0a1218"/><path d="M13 14l-2 4h4z" fill="#ff7d56"/></g>` : '';
  return `<svg viewBox="0 0 390 300" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Vesper, a hooded warden holding a glowing lantern under a large moon">
<defs>
<linearGradient id="sk" x2="0" y2="1"><stop stop-color="#0c1b26"/><stop offset="1" stop-color="#1d4350"/></linearGradient>
<linearGradient id="mn" x2="0" y2="1"><stop stop-color="#f2f7ec"/><stop offset="1" stop-color="#9cc9c4"/></linearGradient>
<linearGradient id="ck" x2="1" y2="1"><stop stop-color="#1b2c38"/><stop offset="1" stop-color="#0a141b"/></linearGradient>
<linearGradient id="fd" x2="0" y2="1"><stop stop-color="#0b1319" stop-opacity="0"/><stop offset="1" stop-color="#0b1319"/></linearGradient>
<radialGradient id="gl"><stop stop-color="#8dffd9" stop-opacity=".85"/><stop offset="1" stop-color="#5ff0c4" stop-opacity="0"/></radialGradient>
</defs>
<rect width="390" height="300" fill="url(#sk)"/>
<g fill="#cfe9e4"><circle cx="38" cy="40" r="1.4"/><circle cx="82" cy="72" r="1"/><circle cx="330" cy="34" r="1.6"/><circle cx="364" cy="92" r="1"/><circle cx="300" cy="60" r="1"/><circle cx="20" cy="104" r="1.2"/></g>
<circle cx="195" cy="128" r="100" fill="url(#mn)"/>
<g fill="#86b5b4" opacity=".45"><circle cx="138" cy="84" r="15"/><circle cx="256" cy="104" r="20"/><circle cx="248" cy="60" r="8"/><circle cx="118" cy="140" r="9"/></g>
<path d="M0 236C50 196 74 214 112 190C150 214 250 196 288 184C326 208 350 196 390 226V300H0z" fill="#17353f"/>
<g fill="#10262f"><path d="M26 300V206l-16 26 9-2-15 28h52l-15-28 9 2z"/><path d="M356 300V196l-18 30 10-2-17 32h54l-17-32 10 2z"/><path d="M78 300v-70l-12 20 7-2-11 20h36l-11-20 7 2z"/></g>
${antlers}
<path d="M195 82C150 82 146 128 150 152C112 176 98 236 86 300H306C296 236 280 176 240 152C244 128 240 82 195 82z" fill="url(#ck)"/>
<path d="M195 82C222 82 240 108 240 152C280 176 296 236 306 300H288C278 240 258 190 226 166C232 130 222 98 195 82z" fill="#4f8d92"/>
<path d="M195 100C168 104 164 134 172 156C180 168 210 168 218 156C226 134 222 104 195 100z" fill="#050b0f"/>
<path d="M176 134q9-5 15 3q-9 4-15-3zM214 134q-9-5-15 3q9 4 15-3z" fill="#8dffd9"/>
<path d="M158 158C174 184 216 184 232 158L238 176C216 204 174 204 152 176z" fill="#e2693f"/>
<path d="M222 182q20 32 12 78l-15-10-10 14q8-46-2-74z" fill="#b94c2c"/>
<circle cx="195" cy="188" r="7" fill="#f2d9a8"/><path d="M198 183a6 6 0 1 0 0 10a7 7 0 0 1 0-10z" fill="#7a4a2a"/>
<path d="M150 300C146 258 156 224 168 204M236 300C240 262 234 236 226 214" stroke="#2b4655" stroke-width="3" fill="none"/>
<path d="M246 212C262 206 280 198 292 184L300 194C290 214 268 228 250 234z" fill="#1b2c38"/>
<path d="M296 300L298 96" stroke="#7d6a58" stroke-width="6"/><path d="M298 98C298 76 336 74 334 102" stroke="#7d6a58" stroke-width="6" fill="none" stroke-linecap="round"/>
<circle cx="297" cy="188" r="8" fill="#e8c4a0"/>
<circle class="glow" cx="334" cy="130" r="${44 + rank * 5}" fill="url(#gl)"/>
<path d="M334 102v8M322 112h24l5 8h-34z" stroke="#33434a" stroke-width="3" fill="#33434a"/><path d="M320 121h28l-4 26h-20z" fill="#aaffe4"/><path d="M334 126q7 9 0 17q-7-8 0-17z" fill="#fff"/><path d="M320 121l4 26M348 121l-4 26M318 149h32" stroke="#33434a" stroke-width="4" stroke-linecap="round"/>
${owl}${wisps}
<rect y="190" width="390" height="110" fill="url(#fd)"/>
</svg>`;
}
