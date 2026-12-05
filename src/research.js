import { gem, icon, specimens } from './hud-art.js';

// Preview values for future balancing. Once research is playable, compare a fixed
// wave before and after each upgrade. Raise bonuses with no observable benefit
// and lower ones that make an alternative branch redundant.
const tiers = [
  [
    ['bearing', 1, 'rotate', 'Polished bearings', '+10% rotation speed', []],
  ],
  [
    ['socket', 0, 'coin', 'Reusable sockets', '+10% tower sell refund', ['bearing']],
    ['flame', 1, 'Fire', 'Hotter flame', '+10% burn damage', ['bearing']],
    ['water', 2, 'Water', 'Deep soak', '+15% soak duration', ['bearing']],
  ],
  [
    ['salvage', 0, 'coin', 'Essence sieve', '+5% essence per banish', ['socket']],
    ['steam', 1, 'prism', 'Pressure vessel', '+10% Steam Burst radius', ['flame', 'water']],
    ['frost', 2, 'Ice', 'Cold front', '+10% Ice slow strength', ['water']],
  ],
  [
    ['foundation', 0, 'Earth', 'Grinding stones', '+10% armor erosion', ['salvage']],
    ['spark', 1, 'Lightning', 'Charged facets', '+10% Lightning strike damage', ['steam']],
    ['freeze', 2, 'Ice', 'Deep freeze', '+15% Flash Freeze duration', ['frost']],
  ],
  [
    ['magma', 0, 'Fire', 'Molten bed', '+20% Magma duration', ['foundation']],
    ['arc', 1, 'Lightning', 'Forked arc', '+1 Chain Lightning target', ['spark']],
    ['wind', 2, 'Wind', 'Tailwind', '+10% shove distance', ['freeze']],
  ],
  [
    ['root', 0, 'Nature', 'Deep roots', '+15% root duration', ['magma']],
    ['ground', 1, 'Earth', 'Ground wire', '+15% shield disruption duration', ['magma', 'arc']],
    ['gale', 2, 'Wind', 'Sandblasting', '+15% Sandstorm armor erosion', ['wind']],
  ],
  [
    ['briar', 0, 'Nature', 'Knotted bramble', '+20% Bramble Wall durability', ['root']],
    ['light', 1, 'Light', 'Fine focus', '+10% weak-spot bonus damage', ['ground']],
    ['lens', 2, 'Ice', 'Cold optics', '+1 tile of Ice Lens reach', ['gale']],
  ],
  [
    ['bastion', 0, 'heart', 'Reinforced ward', '+1 maximum core integrity', ['briar']],
    ['reveal', 1, 'Light', 'Afterimage', '+20% Flash Reveal duration', ['light', 'lens']],
    ['bearing2', 2, 'rotate', 'Balanced rotor', '+10% rotation speed', ['lens']],
  ],
  [
    ['master', 1, 'prism', 'Master prism', '+10% reaction damage', ['bastion', 'reveal', 'bearing2']],
  ],
];

export function renderResearch(container) {
  const previous = new Map();
  for (const tier of tiers) {
    // All links join adjacent rows. Render the same prerequisite data as both
    // lines in the diagram and text for keyboard and screen-reader users.
    if (previous.size) {
      const links = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      links.setAttribute('class', 'research-links');
      links.setAttribute('viewBox', '0 0 6 32');
      links.setAttribute('preserveAspectRatio', 'none');
      links.setAttribute('aria-hidden', 'true');
      for (const [, column, , , , parents] of tier) {
        for (const parent of parents) {
          const start = previous.get(parent).column * 2 + 1;
          const end = column * 2 + 1;
          const line = document.createElementNS(links.namespaceURI, 'path');
          line.setAttribute('d', `M${start} 0 C${start} 23 ${end} 9 ${end} 32`);
          links.append(line);
        }
      }
      container.append(links);
    }
    const row = document.createElement('div');
    row.className = 'research-tier';
    for (const [id, column, symbol, name, bonus, parents] of tier) {
      const node = document.createElement('div');
      node.className = 'research-node';
      node.style.gridColumn = column + 1;
      const specimen = specimens.find(([element]) => element === symbol);
      const requirement = parents.map(parent => previous.get(parent).name).join(' + ');
      node.title = requirement ? `Requires ${requirement}` : 'Starting research';
      node.innerHTML = `<i>${specimen ? gem(specimen) : icon(symbol)}</i><strong>${name}</strong><span>${bonus}</span><small>${node.title}</small>`;
      row.append(node);
      previous.set(id, { column, name });
    }
    container.append(row);
  }
}
