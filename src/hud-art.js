const paths = {
  clay: 'M6 4 12 2l6 2 2 9-4 6H8l-4-6Z M8 10h2m4 0h2M4 16l-2 5h20l-2-5',
  golem: 'M12 2 21 5v6q0 7-9 11Q3 18 3 11V5Z M12 6v12M7 8l5-2 5 2',
  runner: 'M3 5l7 7-7 7h5l7-7-7-7Z M14 5l7 7-7 7',
  fullscreen: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  menu: 'M3 5h18M3 12h18M3 19h18',
  sun: 'M12 7a5 5 0 1 0 .01 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  moon: 'M20 15.5A8.8 8.8 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z',
  prism: 'M12 1 22 17 12 23 2 17Z M12 1 8 16 12 23 16 16Z M2 17 8 16 16 16 22 17',
  heart: 'm12 21-9-9C-1 5 7 0 12 7c5-7 13-2 9 5Z',
  coin: 'm12 2 9 5v10l-9 5-9-5V7Z M12 7l4 5-4 5-4-5Z',
  tree: 'M12 4v7m0 0-7 5m7-5 7 5 M12 1l3 3-3 3-3-3Z M5 14l3 3-3 3-3-3Z M19 14l3 3-3 3-3-3Z',
  rotate: 'M19 11a7 7 0 1 0-2 7 M19 4v7h-7',
  reset: 'M4 10a8 8 0 1 1 1 8 M4 4v6h6',
  move: 'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
  aim: 'M12 4a8 8 0 1 0 .01 0M12 1v6m0 10v6M1 12h6m10 0h6M12 11v2',
  upgrade: 'm5 14 7-7 7 7m-14 5 7-7 7 7',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close:'m6 6 12 12M18 6 6 18',
  play: 'M5 3 21 12 5 21Z M5 3l6 9-6 9 M11 12h10',
  fastForward: 'M2 5l10 7-10 7Z M12 5l10 7-10 7Z',
  pause: 'M4 6 7 3h2v15l-3 3H4Z M15 6l3-3h2v15l-3 3h-2Z',
  lock:'M6 11h12v10H6Z M8 11V8a4 4 0 0 1 8 0v3',
};
export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

// Each specimen has a distinct cut, shared by its shelf slot and research node.
export const specimens = [
  ['Fire','#ff9252','16,1 23,16 22,27 15,33 6,24 8,15 12,20','16,1 15,23 22,27 15,33 15,23 6,24'],
  ['Water','#63d8ed','16,1 25,19 24,26 16,33 7,27 6,20','16,1 12,22 16,33 19,22 25,19 12,22 6,20'],
  ['Ice','#a7d6ff','16,1 21,14 27,9 24,26 16,33 7,27 4,12 12,17','16,1 16,33 21,14 24,26 16,33 12,17 7,27'],
  ['Lightning','#c699ff','19,1 8,17 14,18 9,33 25,12 18,13','19,1 15,15 25,12 9,33 17,16 8,17'],
  ['Earth','#cfac79','14,5 23,8 28,21 21,30 10,32 4,21 7,12','14,5 11,17 21,15 23,8 21,15 21,30 11,17 4,21'],
  ['Wind','#87d9cd','24,3 19,14 26,11 19,25 9,32 13,21 5,22 13,9','24,3 13,15 5,22 19,14 13,21 9,32 19,25'],
  ['Nature','#a4cc80','25,2 25,16 20,27 8,32 5,22 10,10','25,2 8,32 10,10 15,19 25,16 15,19 20,27'],
  ['Light','#f4d988','16,1 20,12 29,17 20,21 16,33 12,22 3,17 12,12','16,1 16,17 29,17 16,17 16,33 16,17 3,17'],
];
export function gem([,color,outline,facets]) {
  return `<svg class="gem" viewBox="0 0 32 36" aria-hidden="true" style="color:${color}"><polygon points="${outline}" fill="currentColor" stroke="currentColor"/><polyline points="${facets}" fill="#101722" fill-opacity=".29" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/></svg>`;
}

// Enlarged specimen on the inspector's metal socket.
export function crystalPortrait([, color, outline, facets]) {
  return `<svg class="portrait" viewBox="0 0 94 112" aria-hidden="true" style="color:${color}">
    <defs>
      <linearGradient id="stone-face" x2=".8" y2="1">
        <stop stop-color="#fff"/><stop offset=".42" stop-color="currentColor"/><stop offset="1" stop-color="#263444"/>
      </linearGradient>
      <linearGradient id="brass">
        <stop stop-color="#69422c"/><stop offset=".32" stop-color="#f8d398"/><stop offset=".6" stop-color="#a7643b"/><stop offset="1" stop-color="#513426"/>
      </linearGradient>
    </defs>
    <path d="M10 88 23 74H71L84 88V98L68 106H26L10 98Z" fill="#121820" stroke="#080e13" stroke-width="3"/>
    <path d="M10 88 23 74H71L84 88 68 96H26Z" fill="#53616a"/>
    <path d="M10 89 26 97H68L84 89V94L68 102H26L10 94Z" fill="url(#brass)"/>
    <path d="M19 79 30 67H64L75 79V86L63 92H31L19 86Z" fill="#26313b" stroke="#101720" stroke-width="2"/>
    <ellipse cx="47" cy="76" rx="26" ry="10" fill="#101821" stroke="url(#brass)" stroke-width="4"/>
    <ellipse cx="47" cy="76" rx="18" ry="6" fill="currentColor"/>
    <g transform="translate(9 1) scale(2.375)" stroke-linejoin="round">
      <polygon points="${outline}" fill="url(#stone-face)" stroke="currentColor" stroke-width=".8"/>
      <polyline points="${facets}" fill="#101722" fill-opacity=".26" stroke="#fff4d8" stroke-opacity=".8" stroke-width=".55"/>
    </g>
    <path d="M22 72 33 79 37 87 26 83ZM72 72 61 79 57 87 68 83Z" fill="url(#brass)"/>
  </svg>`;
}
