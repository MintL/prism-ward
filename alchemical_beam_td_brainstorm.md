# Game Design Brainstorm: Alchemical Beam Tower Defense

## 1. High-Level Concept
* **Genre:** Real-time Grid-Based Tower Defense (inspired by *Defense Grid: The Awakening*).
* **Theme:** Alchemy, Crystals & Arcane Geometry. Players defend an Alchemical Core (or the Philosopher's Stone) using crystal pedestals that project elemental energy beams across a 2D grid.
* **Core Hook:** Beams penetrate and continuously damage/affect all enemies walking through their tiles. When two beams intersect at a 90-degree angle on a tile, they trigger a unique **Alchemical Transmutation** (a combined ability) at that intersection.
* **Tech Note:** Built *with* AI tools as a standalone, offline game (no runtime LLM/API dependencies).

---

## 2. Core Mechanics & Grid Rules

### Grid & Beam Alignment
* **Standard 2D Grid:** Towers are placed on designated grid tiles alongside the enemy path.
* **Penetrating Beams:** Beams pass through all enemies in a straight line until hitting a wall/blocker or the edge of the map.
* **Path Alignment Strategy:** Long straight path corridors are high-value tactical zones because enemies walking *along* a beam take continuous damage/effects for multiple tiles.
* **Single-Direction Win Condition:** Enemies spawn from a portal and march toward the Alchemical Core at the end of the path (no "core-stealing" backtracking mechanic). Enemies reaching the core deduct lives/core energy.

### 90-Degree Real-Time Rotation
* **Cardinal Directions Only:** Towers fire horizontally or vertically (Up, Down, Left, Right) and can be rotated in **90-degree increments**.
* **Tactical Switching:** Rotating a tower 90 degrees lets players dynamically switch between:
  1. Firing down a **long straight corridor** (sustained volume damage/control).
  2. Firing **perpendicularly across another beam** to create a high-impact intersection trap on a specific tile.
* **Snappy Real-Time Feel:** Fast rotation animation (~0.2s) with tactile audio feedback (stone grinding/crystal hum) so players can actively "play" their towers mid-wave.

### Real-Time Flow (Defense Grid Pacing)
* **On-the-Fly Building & Upgrading:** Enemies drop resources (*Essence* / *Aether*) upon dissolving, allowing players to build, upgrade, rotate, and sell towers in real time during active waves.
* **Player Controls:**
  * Left-click to place/upgrade.
  * Right-click (or `R`) for instant 90-degree rotation.
  * Tactical Pause (`Spacebar`) to plan complex setups.
  * Fast-Forward (`2x` / `3x`) to speed up waves.
* **Tower Upgrade Tiers:** Clear 3-tier visual progression (e.g., *Raw Crystal* -> *Cut Prism* -> *Master Core*), making beams thicker, brighter, and intersections more potent.
* **High Sell Refund:** Generous refund percentage to encourage mid-wave experimentation and repositioning.

---

## 3. Alchemical Elements & Intersection Combos

Each tower projects a beam tied to a core alchemical element with a distinct base ability. When two beams cross at 90 degrees, an **Intersection Reaction** occurs on that specific tile.

### Base Elements (Towers)
1. **Sulfur (Red/Orange — Damage):** Burns all enemies passing through the beam's tiles.
2. **Quicksilver (Silver/Blue — Slow):** Chills and slows down enemies moving along the beam.
3. **Salt (White/Green — Knockback):** Pushes enemies backward along the path (especially deadly when aligned with a long corridor).
4. **Aether (Purple — Chain/Split):** Arcs energy from enemies inside the beam to nearby enemies.

### Intersection Transmutations (90° Crossings)
| Beam A | Beam B | Intersection Effect | Gameplay Impact |
| :--- | :--- | :--- | :--- |
| **Sulfur** (Damage) | **Quicksilver** (Slow) | **Acidic Vapor / Thermal Shock** | Creates a toxic/steam cloud on the intersection tile that strips armor and deals heavy DoT. |
| **Sulfur** (Damage) | **Salt** (Knockback) | **Detonation** | Triggers an explosive blast whenever an enemy enters the intersection, damaging nearby foes. |
| **Quicksilver** (Slow) | **Salt** (Knockback) | **Crystallization** | Freezes enemies solid on the tile for ~1.5 seconds (ideal for holding targets inside a perpendicular Sulfur beam). |
| **Aether** (Chain) | **Any Other Element** | **Arcane Diffusion** | Spreads the paired beam's effect (Burn, Slow, or Knockback) in an AoE pulse around the intersection. |
| **Same Element** | **Same Element** | **Overcharge** | Doubles the base beam intensity and widens the effect on the crossing tile. |

---

## 4. Map Objects, Enemies & Progression

### Interactive Map Tiles & Obstacles
* **Rotatable Mirrors / Prisms:** Fixed or buildable objects that bounce a beam 90 degrees around corners, enabling a single beam to cover multiple corridors or cross itself.
* **Beam Blockers:** Stone pillars or terrain that stop beams. Some destructible blockers could potentially be shattered by specific high-energy intersections.
* **Amplification Runes:** Special floor tiles along the path that double the potency of any intersection created directly on top of them.

### Enemy Archetypes (Design Ideas)
* **Directional Shield Bearers:** Block frontal beams, forcing players to flank them from the side or rear using 90-degree rotations.
* **Phase / Ethereal Wraiths:** Immune to single beams; can *only* be damaged or slowed inside active beam intersections.
* **Swarm Splitters:** Break into smaller, faster fragments upon death—requiring quick rotation into AoE intersections.
* **Heavy Golems:** High-health targets designed to test sustained corridor beams combined with Crystallization/Knockback traps.

### Campaign Structure (Gradual Unlocks)
* **Handcrafted Campaign:** Progressive levels that introduce mechanics organically rather than all at once.
  * *Levels 1–2:* Sulfur beams + Mirrors (teaching corridor alignment and 90° rotation).
  * *Level 3:* Unlock Quicksilver (introducing the first intersection combo).
  * *Levels 4–5:* Unlock Salt & Aether (expanding combo possibilities and tactical rotation).
* **Alchemist's Lab (Meta-Progression):** Earn stars/knowledge points from completed levels to unlock permanent upgrades (e.g., faster rotation speed, larger intersection radius, higher sell refunds) and replay earlier maps on harder difficulties.
