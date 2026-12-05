import { gem, icon, specimens } from './hud-art.js';

// Preview values for future balancing. Once research is playable, compare a fixed
// wave before and after each upgrade. Raise bonuses with no observable benefit
// and lower ones that make an alternative branch redundant.
const researchPaths = {
  energy: [
    [
      ['seed', 1, 'prism', 'Raw prism', '+5% beam damage', []],
    ],
    [
      ['flame', 0, 'Fire', 'Hotter flame', '+10% burn damage', ['seed']],
      ['water', 2, 'Water', 'Deep soak', '+15% soak duration', ['seed']],
    ],
    [
      ['magma', 0, 'Fire', 'Molten bed', '+20% Magma duration', ['flame']],
      ['steam', 1, 'prism', 'Pressure vessel', '+10% Steam Burst radius', ['flame', 'water']],
      ['frost', 2, 'Ice', 'Cold front', '+10% Ice slow strength', ['water']],
    ],
    [
      ['spark', 1, 'Lightning', 'Charged facets', '+10% Lightning strike damage', ['steam']],
      ['freeze', 2, 'Ice', 'Deep freeze', '+15% Flash Freeze duration', ['frost']],
    ],
    [
      ['arc', 1, 'Lightning', 'Forked arc', '+1 Chain Lightning target', ['spark']],
      ['lens', 2, 'Ice', 'Cold optics', '+1 tile of Ice Lens reach', ['freeze']],
    ],
    [
      ['light', 1, 'Light', 'Fine focus', '+10% weak-spot bonus damage', ['arc', 'lens']],
    ],
    [
      ['reveal', 1, 'Light', 'Afterimage', '+20% Flash Reveal duration', ['light']],
    ],
    [
      ['master', 1, 'prism', 'Master prism', '+10% reaction damage', ['reveal']],
    ],
  ],
  core: [
    [
      ['plate', 1, 'heart', 'Core plating', '+1 starting core integrity', []],
    ],
    [
      ['foundation', 0, 'Earth', 'Grinding stones', '+10% armor erosion', ['plate']],
      ['wind', 2, 'Wind', 'Tailwind', '+10% shove distance', ['plate']],
    ],
    [
      ['ground', 0, 'Earth', 'Ground wire', '+15% shield disruption duration', ['foundation']],
      ['gale', 2, 'Wind', 'Sandblasting', '+15% Sandstorm armor erosion', ['wind']],
    ],
    [
      ['root', 1, 'Nature', 'Deep roots', '+15% root duration', ['ground', 'gale']],
    ],
    [
      ['briar', 0, 'Nature', 'Knotted bramble', '+20% Bramble Wall durability', ['root']],
      ['reserve', 2, 'heart', 'Reserve charge', 'Recover 1 integrity after a flawless wave', ['root']],
    ],
    [
      ['bastion', 1, 'heart', 'Reinforced ward', '+1 maximum core integrity', ['briar', 'reserve']],
    ],
  ],
  workshop: [
    [
      ['bearing', 1, 'rotate', 'Polished bearings', '+10% rotation speed', []],
    ],
    [
      ['socket', 0, 'coin', 'Reusable sockets', '+10% tower sell refund', ['bearing']],
      ['jig', 2, 'upgrade', 'Pedestal jig', '−5% tower build cost', ['bearing']],
    ],
    [
      ['salvage', 0, 'coin', 'Essence sieve', '+5% essence per banish', ['socket']],
      ['tooling', 2, 'upgrade', 'Precision tools', '−5% tower upgrade cost', ['jig']],
    ],
    [
      ['stock', 1, 'coin', 'Stocked workshop', '+10% starting essence', ['salvage', 'tooling']],
    ],
    [
      ['bearing2', 1, 'rotate', 'Balanced rotor', '+10% rotation speed', ['stock']],
    ],
  ],
};

function renderPath(container, tiers) {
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

export function renderResearch(dialog) {
  const tabs = [...dialog.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => dialog.querySelector('#' + tab.getAttribute('aria-controls')));
  function select(index) {
    tabs.forEach((tab, position) => {
      const active = position === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
  }
  tabs.forEach((tab, index) => {
    renderPath(panels[index], researchPaths[tab.dataset.path]);
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      const destinations = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      const next = destinations[event.key];
      select(next);
      tabs[next].focus();
    });
  });
  select(0);
}
