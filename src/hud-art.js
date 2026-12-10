const paths = {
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
  play:'m8 4 12 8-12 8Z', pause:'M8 5v14M16 5v14',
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
