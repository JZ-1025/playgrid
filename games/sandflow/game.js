(function (global) {
  'use strict';

  // =========================================================================
  // SANDFLOW CORE SIMULATION (Pure, Zero-DOM, Deterministic)
  // =========================================================================
  var W = 220;
  var H = 124;
  var N = W * H;

  var ELEM = {
    EMPTY: 0,
    SAND: 1,
    WATER: 2,
    STONE: 3,
    WOOD: 4,
    OIL: 5,
    FIRE: 6,
    STEAM: 7,
    PLANT: 8,
    GUNPOWDER: 9,
    ACID: 10,
    LAVA: 11,
    ICE: 12
  };
  var ELEM_COUNT = 13;
  var ERASE_ID = 99;

  var ELEM_META = [
    {
      id: ELEM.SAND, name: 'Sand', short: 'Sand', key: '1',
      color: '#e8c166', bg: '#4e3c16', glow: false,
      desc: 'Piles smoothly, sinks in water',
      brushScale: 1.0,
      icon: '<path d="M2 11L6.5 4l3 4 2-2.2L14 11z" fill="#f7d882"/>'
    },
    {
      id: ELEM.WATER, name: 'Water', short: 'Water', key: '2',
      color: '#4db8ff', bg: '#0f3052', glow: false,
      desc: 'Flows, boils, grows plants, cools lava',
      brushScale: 1.0,
      icon: '<path d="M8 2.2C5.2 6 3.5 8 3.5 10a4.5 4.5 0 0 0 9 0c0-2-1.7-4-4.5-7.8z" fill="#67cbff"/>'
    },
    {
      id: ELEM.STONE, name: 'Stone', short: 'Stone', key: '3',
      color: '#95a3b3', bg: '#2c343e', glow: false,
      desc: 'Solid wall, dissolved only by acid',
      brushScale: 1.0,
      icon: '<rect x="2.5" y="3.5" width="11" height="9" rx="2" fill="#9fb0c2"/>'
    },
    {
      id: ELEM.WOOD, name: 'Wood', short: 'Wood', key: '4',
      color: '#c4864b', bg: '#3d2512', glow: false,
      desc: 'Solid oak beam, burns slowly',
      brushScale: 1.0,
      icon: '<rect x="2" y="5" width="12" height="6" rx="1.2" fill="#c98c52"/><path d="M4 7.5h8M5 9.2h5" stroke="#6d3d19" stroke-width="1"/>'
    },
    {
      id: ELEM.OIL, name: 'Oil', short: 'Oil', key: '5',
      color: '#c9933b', bg: '#2b2010', glow: false,
      desc: 'Floats on water, ignites fast',
      brushScale: 1.0,
      icon: '<path d="M8 2.4c-2.5 3.6-4.2 5.4-4.2 7.4a4.2 4.2 0 0 0 8.4 0c0-2-1.7-3.8-4.2-7.4z" fill="#b87c24"/><path d="M6.2 9.2a1.8 1.8 0 0 0 1.8 1.8" stroke="#ffe194" stroke-width="1" fill="none"/>'
    },
    {
      id: ELEM.FIRE, name: 'Fire', short: 'Fire', key: '6',
      color: '#ff7b29', bg: '#4a1b08', glow: true,
      desc: 'Ignites flammables, boils water, melts ice',
      brushScale: 0.9,
      icon: '<path d="M8 1.8c1.5 2.5 4.2 4.4 4.2 7.6a4.2 4.2 0 0 1-8.4 0c0-2.1 1.1-3.6 2-4.6-.1 1.2.4 1.9 1.1 2.2C6.8 5.2 7.4 3.4 8 1.8z" fill="#ff9438"/>'
    },
    {
      id: ELEM.STEAM, name: 'Steam', short: 'Steam', key: '7',
      color: '#c7eefa', bg: '#223842', glow: false,
      desc: 'Rises & condenses back into water',
      brushScale: 0.9,
      icon: '<path d="M5 12c-1-1.5 1-2.5 0-4s1-2.5 0-4M8.5 12c-1-1.5 1-2.5 0-4s1-2.5 0-4M11.5 12c-1-1.5 1-2.5 0-4" stroke="#d5f3ff" stroke-width="1.3" stroke-linecap="round" fill="none"/>'
    },
    {
      id: ELEM.PLANT, name: 'Plant', short: 'Plant', key: '8',
      color: '#46d46c', bg: '#11361c', glow: false,
      desc: 'Organic vines that bloom with water',
      brushScale: 1.0,
      icon: '<path d="M8 13V5M8 9c-3 0-4-1.8-4-3.8 2 0 4 1 4 3.8zm0-2c3 0 4-1.8 4-3.8-2 0-4 1-4 3.8z" stroke="#4be073" stroke-width="1.4" fill="#4be073" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    {
      id: ELEM.GUNPOWDER, name: 'Powder', short: 'Powder', key: '9',
      color: '#9aa0a8', bg: '#25262b', glow: false,
      desc: 'Chain-detonates violently with fire',
      brushScale: 1.0,
      icon: '<circle cx="5.5" cy="10" r="1.4" fill="#aeb5be"/><circle cx="9.8" cy="10.5" r="1.3" fill="#828994"/><circle cx="8" cy="7.5" r="1.4" fill="#ffd26a"/><circle cx="11.2" cy="7.2" r="1.1" fill="#adb4be"/><circle cx="4.8" cy="7" r="1.1" fill="#7c828c"/>'
    },
    {
      id: ELEM.ACID, name: 'Acid', short: 'Acid', key: '0',
      color: '#96f73e', bg: '#1f380b', glow: true,
      desc: 'Corrodes stone, wood, sand & ice',
      brushScale: 1.0,
      icon: '<path d="M6.2 2.5h3.6M7 2.5v3.2L3.5 12a1 1 0 0 0 .9 1.5h7.2a1 1 0 0 0 .9-1.5L9 5.7V2.5" stroke="#9cf942" stroke-width="1.3" fill="rgba(150,247,62,0.35)" stroke-linejoin="round"/>'
    },
    {
      id: ELEM.LAVA, name: 'Lava', short: 'Lava', key: '-',
      color: '#ff5226', bg: '#4a1409', glow: true,
      desc: 'Molten glow; water cools it to stone',
      brushScale: 1.0,
      icon: '<path d="M2.5 12l2.2-6h6.6l2.2 6z" fill="#632316"/><path d="M5.6 6.2c.6 1.8 1 2.2 2.4 2.2s1.8-.4 2.4-2.2" stroke="#ff6f2e" stroke-width="2" fill="none" stroke-linecap="round"/>'
    },
    {
      id: ELEM.ICE, name: 'Ice', short: 'Ice', key: '=',
      color: '#8ee7ff', bg: '#163b4a', glow: false,
      desc: 'Frosty crystal; melts with heat',
      brushScale: 1.0,
      icon: '<path d="M8 2v12M2.8 5l10.4 6M13.2 5L2.8 11" stroke="#a6eeff" stroke-width="1.4" stroke-linecap="round"/>'
    }
  ];

  var ERASE_META = {
    id: ERASE_ID, name: 'Erase', short: 'Erase', key: 'E',
    color: '#ff8a9e', bg: '#3b1822', glow: false,
    desc: 'Erase elements (protects puzzle walls)',
    icon: '<path d="M3.5 12.5l5.8-7.5 3.7 3-5.8 7.5z" fill="#f7b2be" stroke="#ffdfe6" stroke-width="0.7" transform="translate(-0.5 -2)"/>'
  };

  var ELEM_NAMES = [
    'Empty', 'Sand', 'Water', 'Stone', 'Wood', 'Oil', 'Fire',
    'Steam', 'Plant', 'Gunpowder', 'Acid', 'Lava', 'Ice'
  ];

  function freshStats() {
    return {
      woodBurned: 0,
      oilBurned: 0,
      plantBurned: 0,
      stoneForged: 0,
      steamCreated: 0,
      iceMelted: 0,
      acidDissolved: 0,
      powderDetonated: 0,
      waterCondensed: 0,
      plantsGrown: 0
    };
  }

  // Deterministic PRNG helper (xorshift32)
  function xorshift32(state) {
    var x = state | 0;
    if (x === 0) x = 0x6d2b79f5;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return x | 0;
  }

  function inBounds(x, y) {
    return x >= 0 && x < W && y >= 0 && y < H;
  }

  // -------------------------------------------------------------------------
  // Drawing Helpers for Contraptions & Preset Worlds
  // -------------------------------------------------------------------------
  function makeBuilder(sim) {
    function put(x, y, el, lifeVal, varVal) {
      x = x | 0; y = y | 0;
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      sim.setCell(x, y, el, lifeVal, varVal);
    }
    function rect(x0, y0, x1, y1, el, lifeVal) {
      var ax = Math.max(0, Math.min(x0, x1) | 0);
      var bx = Math.min(W - 1, Math.max(x0, x1) | 0);
      var ay = Math.max(0, Math.min(y0, y1) | 0);
      var by = Math.min(H - 1, Math.max(y0, y1) | 0);
      for (var y = ay; y <= by; y++) {
        for (var x = ax; x <= bx; x++) {
          sim.setCell(x, y, el, lifeVal);
        }
      }
    }
    function hollowRect(x0, y0, x1, y1, t, el) {
      rect(x0, y0, x1, y0 + t - 1, el);
      rect(x0, y1 - t + 1, x1, y1, el);
      rect(x0, y0, x0 + t - 1, y1, el);
      rect(x1 - t + 1, y0, x1, y1, el);
    }
    function line(x0, y0, x1, y1, el, thick) {
      x0 = x0 | 0; y0 = y0 | 0; x1 = x1 | 0; y1 = y1 | 0;
      var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      var err = dx + dy;
      var r = (thick || 1) - 1;
      while (true) {
        if (r <= 0) put(x0, y0, el);
        else disc(x0, y0, r, el);
        if (x0 === x1 && y0 === y1) break;
        var e2 = err * 2;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    function disc(cx, cy, r, el, lifeVal) {
      var r2 = r * r;
      for (var dy = -r; dy <= r; dy++) {
        for (var dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy <= r2) {
            put(cx + dx, cy + dy, el, lifeVal);
          }
        }
      }
    }
    function seeds(x0, x1, y, step, el) {
      for (var x = x0; x <= x1; x += step) {
        put(x, y, el, 0);
        put(x, y - 1, el, 0);
      }
    }
    return { put: put, rect: rect, hollowRect: hollowRect, line: line, disc: disc, seeds: seeds };
  }

  // -------------------------------------------------------------------------
  // 10 Handcrafted Alchemy Puzzles
  // -------------------------------------------------------------------------
  var PUZZLES = [
    {
      id: 1,
      name: 'First Spark',
      subtitle: 'Ignition Basics',
      tutorial: true,
      tutorialStep: 1,
      tutorialTotal: 3,
      tutorialText: 'Select FIRE and pour onto the Oil & Wood tray!',
      tutorialElem: ELEM.FIRE,
      goalText: 'Burn 110 Oil & Wood',
      budgets: { 6: 90 },
      targetZones: [{ x: 84, y: 50, w: 52, h: 24, color: '#ff903a', label: 'Pour FIRE' }],
      build: function (sim, b) {
        // Ornate alchemy brazier on pedestal
        b.rect(72, 114, 148, 121, ELEM.STONE);
        b.rect(98, 99, 122, 113, ELEM.STONE);
        b.rect(92, 110, 128, 113, ELEM.STONE);
        // Bowl outer shell
        b.rect(76, 94, 144, 99, ELEM.STONE);
        b.rect(72, 74, 78, 96, ELEM.STONE);
        b.rect(142, 74, 148, 96, ELEM.STONE);
        b.rect(68, 74, 72, 79, ELEM.STONE);
        b.rect(148, 74, 152, 79, ELEM.STONE);
        // Decorative stone pillars
        b.rect(42, 92, 48, 121, ELEM.STONE);
        b.rect(38, 89, 52, 92, ELEM.STONE);
        b.rect(172, 92, 178, 121, ELEM.STONE);
        b.rect(168, 89, 182, 92, ELEM.STONE);
        // Stacked wood pyre
        b.rect(82, 85, 138, 93, ELEM.WOOD);
        b.rect(86, 80, 134, 84, ELEM.WOOD);
        // Cut air notches in wood for dramatic flames
        b.rect(96, 89, 100, 91, ELEM.EMPTY);
        b.rect(120, 89, 124, 91, ELEM.EMPTY);
        // Glossy oil pool on top of wood
        b.rect(82, 75, 138, 79, ELEM.OIL);
        // Small oil drip pockets
        b.rect(79, 80, 85, 93, ELEM.OIL);
        b.rect(135, 80, 141, 93, ELEM.OIL);
      },
      evaluate: function (sim) {
        var target = 110;
        var cur = sim.stats.woodBurned + sim.stats.oilBurned;
        var pct = Math.min(100, Math.floor((cur / target) * 100));
        return {
          pct: pct,
          solved: cur >= target,
          label: 'Burn Oil & Wood',
          pips: [{ text: Math.min(cur, target) + '/' + target + ' burned', done: cur >= target }]
        };
      }
    },

    {
      id: 2,
      name: 'Garden Spring',
      subtitle: 'Botanical Growth',
      tutorial: true,
      tutorialStep: 2,
      tutorialTotal: 3,
      tutorialText: 'Pour WATER into the planter cup to bloom 180+ vines!',
      tutorialElem: ELEM.WATER,
      goalText: 'Bloom 180+ Plant vines',
      budgets: { 2: 340 },
      targetZones: [{ x: 84, y: 50, w: 52, h: 26, color: '#59d0ff', label: 'Pour WATER' }],
      build: function (sim, b) {
        // Trellis pergola framing
        b.rect(62, 114, 158, 121, ELEM.STONE);
        b.rect(68, 42, 71, 113, ELEM.STONE);
        b.rect(149, 42, 152, 113, ELEM.STONE);
        b.rect(64, 38, 156, 41, ELEM.STONE);
        // Small hanging planter arches
        b.rect(78, 35, 96, 37, ELEM.STONE);
        b.rect(124, 35, 142, 37, ELEM.STONE);
        // Planter pedestal & bowl
        b.rect(96, 106, 124, 113, ELEM.STONE);
        b.rect(80, 101, 140, 106, ELEM.STONE);
        b.rect(76, 76, 81, 103, ELEM.STONE);
        b.rect(139, 76, 144, 103, ELEM.STONE);
        // Soil bed of sand
        b.rect(82, 93, 138, 100, ELEM.SAND);
        // Dormant emerald seed clusters
        b.seeds(88, 132, 92, 4, ELEM.PLANT);
        b.rect(108, 89, 112, 92, ELEM.PLANT);
        sim._pStart = sim.counts[ELEM.PLANT];
      },
      evaluate: function (sim) {
        var target = 180;
        var base = sim._pStart || 0;
        var cur = sim.counts[ELEM.PLANT];
        var pct = Math.max(0, Math.min(100, Math.floor(((cur - base) / (target - base)) * 100)));
        return {
          pct: pct,
          solved: cur >= target,
          label: 'Bloom 180+ Vines',
          pips: [{ text: cur + '/' + target + ' plants', done: cur >= target }]
        };
      }
    },

    {
      id: 3,
      name: 'Obsidian Bridge',
      subtitle: 'Cooling & Phase Change',
      tutorial: true,
      tutorialStep: 3,
      tutorialTotal: 3,
      tutorialText: 'Pour WATER onto the Lava trench to forge Stone!',
      tutorialElem: ELEM.WATER,
      goalText: 'Forge 110 Stone from Lava',
      budgets: { 2: 440 },
      targetZones: [{ x: 74, y: 50, w: 72, h: 26, color: '#59d0ff', label: 'Cool Lava' }],
      build: function (sim, b) {
        // Jagged volcanic canyon cliffs
        b.rect(0, 74, 58, 123, ELEM.STONE);
        b.rect(52, 79, 64, 123, ELEM.STONE);
        b.rect(58, 86, 67, 123, ELEM.STONE);
        b.rect(162, 74, 219, 123, ELEM.STONE);
        b.rect(156, 79, 168, 123, ELEM.STONE);
        b.rect(153, 86, 162, 123, ELEM.STONE);
        // Canyon floor
        b.rect(60, 102, 160, 123, ELEM.STONE);
        // Surface accents
        b.rect(20, 68, 44, 73, ELEM.STONE);
        b.rect(176, 68, 200, 73, ELEM.STONE);
        // Glowing molten lava trench
        b.rect(68, 86, 152, 101, ELEM.LAVA);
      },
      evaluate: function (sim) {
        var target = 110;
        var cur = sim.stats.stoneForged;
        var pct = Math.min(100, Math.floor((cur / target) * 100));
        return {
          pct: pct,
          solved: cur >= target,
          label: 'Forge Obsidian Stone',
          pips: [{ text: Math.min(cur, target) + '/' + target + ' stone', done: cur >= target }]
        };
      }
    },

    {
      id: 4,
      name: 'The Fuse',
      subtitle: 'Chain Detonation',
      tutorial: false,
      goalText: 'Blast the sealed crate via the fuse',
      budgets: { 6: 65 },
      targetZones: [{ x: 22, y: 26, w: 22, h: 20, color: '#ff903a', label: 'Ignite fuse' }],
      build: function (sim, b) {
        // Outer backdrop masonry base
        b.rect(10, 114, 210, 123, ELEM.STONE);
        // Left entry funnel
        b.rect(16, 26, 23, 56, ELEM.STONE);
        b.rect(42, 26, 48, 42, ELEM.STONE);
        // Upper horizontal tunnel floor & ceiling
        b.rect(16, 52, 128, 56, ELEM.STONE);
        b.rect(42, 38, 138, 42, ELEM.STONE);
        // Vertical bend down to lower tunnel
        b.rect(134, 38, 139, 98, ELEM.STONE);
        b.rect(114, 56, 119, 86, ELEM.STONE);
        // Lower tunnel running right into sealed crate vault
        b.rect(114, 96, 160, 102, ELEM.STONE);
        b.rect(134, 80, 156, 85, ELEM.STONE);
        // Sealed blast vault on right (completely enclosed above/right!)
        b.hollowRect(154, 34, 206, 104, 5, ELEM.STONE);
        // Open doorway from lower tunnel into vault
        b.rect(151, 86, 162, 95, ELEM.EMPTY);
        // Continuous gunpowder fuse (thick & gap-free!)
        b.rect(24, 43, 133, 51, ELEM.GUNPOWDER);
        // Fill funnel lip with gunpowder + touch of oil wick so sparks catch instantly
        b.rect(24, 38, 41, 42, ELEM.GUNPOWDER);
        b.rect(25, 36, 40, 37, ELEM.OIL);
        // Fill upper drop shaft tightly
        b.rect(120, 43, 133, 95, ELEM.GUNPOWDER);
        // Fill lower entry tunnel into vault
        b.rect(120, 86, 162, 95, ELEM.GUNPOWDER);
        // Dramatic crate inside sealed vault
        b.rect(163, 62, 197, 96, ELEM.WOOD);
        b.rect(167, 68, 193, 92, ELEM.GUNPOWDER);
        b.rect(175, 58, 185, 61, ELEM.OIL);
        // Count target crate flammables in vault
        sim._pZone = { x0: 159, y0: 40, x1: 201, y1: 99 };
        sim._pStart =
          sim.countInRect(159, 40, 201, 99, ELEM.WOOD) +
          sim.countInRect(159, 40, 201, 99, ELEM.GUNPOWDER);
      },
      evaluate: function (sim) {
        var z = sim._pZone;
        var rem =
          sim.countInRect(z.x0, z.y0, z.x1, z.y1, ELEM.WOOD) +
          sim.countInRect(z.x0, z.y0, z.x1, z.y1, ELEM.GUNPOWDER);
        var start = sim._pStart || 1;
        var destroyed = Math.max(0, start - rem);
        var goal = Math.floor(start * 0.72);
        var pct = Math.min(100, Math.floor((destroyed / goal) * 100));
        return {
          pct: pct,
          solved: destroyed >= goal,
          label: 'Blast Vault Crate',
          pips: [{ text: pct + '% destroyed', done: destroyed >= goal }]
        };
      }
    },

    {
      id: 5,
      name: 'Acid Key',
      subtitle: 'Corrosive Engineering',
      tutorial: false,
      goalText: 'Dissolve stone plug to water seeds',
      budgets: { 10: 260 },
      targetZones: [{ x: 102, y: 20, w: 18, h: 24, color: '#96f73e', label: 'Acid shaft' }],
      build: function (sim, b) {
        // Left elevated water reservoir
        b.rect(34, 62, 108, 67, ELEM.STONE);
        b.rect(34, 22, 39, 66, ELEM.STONE);
        // Divider wall with opening at bottom blocked by a narrow 4px plug!
        b.rect(103, 22, 108, 49, ELEM.STONE);
        // Spillway guide chute (right of plug)
        b.rect(114, 22, 119, 49, ELEM.STONE);
        b.rect(114, 62, 146, 67, ELEM.STONE);
        b.rect(146, 62, 152, 82, ELEM.STONE);
        // Seal top of water tank so acid only enters plug shaft
        b.rect(34, 20, 108, 24, ELEM.STONE);
        // Right side funnel wall preventing spill
        b.rect(114, 48, 152, 52, ELEM.STONE);
        // Thin stone key plug directly inside shaft (y: 50..61, x: 108..111)
        b.rect(108, 50, 111, 61, ELEM.STONE);
        // Open shaft above plug: x: 109..113, y: 20..49 (clear drop!)
        b.rect(109, 20, 113, 49, ELEM.EMPTY);
        // Water inside reservoir (pressurized flush against plug!)
        b.rect(40, 28, 102, 61, ELEM.WATER);
        // Lower chute funnel catching water into garden
        b.rect(134, 67, 140, 88, ELEM.EMPTY);
        b.rect(120, 67, 134, 80, ELEM.STONE);
        // Lower planter cup
        b.rect(86, 111, 186, 118, ELEM.STONE);
        b.rect(82, 86, 88, 117, ELEM.STONE);
        b.rect(184, 86, 190, 117, ELEM.STONE);
        // Sand & dormant seeds
        b.rect(89, 103, 183, 110, ELEM.SAND);
        b.seeds(98, 174, 102, 5, ELEM.PLANT);
        sim._pStart = sim.counts[ELEM.PLANT];
      },
      evaluate: function (sim) {
        var target = 120;
        var base = sim._pStart || 0;
        var cur = sim.counts[ELEM.PLANT];
        var pct = Math.max(0, Math.min(100, Math.floor(((cur - base) / (target - base)) * 100)));
        return {
          pct: pct,
          solved: cur >= target,
          label: 'Bloom Lower Garden',
          pips: [{ text: cur + '/' + target + ' plants', done: cur >= target }]
        };
      }
    },

    {
      id: 6,
      name: 'Thermal Lift',
      subtitle: 'Glacial Dam Thaw',
      tutorial: false,
      goalText: 'Melt the Ice dam to irrigate seeds',
      budgets: { 6: 280, 11: 110 },
      targetZones: [{ x: 98, y: 30, w: 20, h: 34, color: '#8ee7ff', label: 'Melt dam' }],
      build: function (sim, b) {
        // High left alpine basin
        b.rect(14, 24, 20, 69, ELEM.STONE);
        b.rect(14, 65, 99, 71, ELEM.STONE);
        // Thick insulated Ice dam (8px thick so cold water won't melt it!)
        b.rect(90, 30, 98, 64, ELEM.ICE);
        // Cold alpine water behind dam
        b.rect(21, 35, 89, 64, ELEM.WATER);
        // Sloped stone aqueduct leading to right garden basin
        b.line(98, 67, 134, 88, ELEM.STONE, 3);
        b.line(100, 70, 134, 91, ELEM.STONE, 2);
        // Lower right valley planter
        b.rect(126, 112, 204, 119, ELEM.STONE);
        b.rect(122, 88, 128, 118, ELEM.STONE);
        b.rect(200, 84, 206, 118, ELEM.STONE);
        // Soil & seeds
        b.rect(129, 104, 199, 111, ELEM.SAND);
        b.seeds(138, 190, 103, 5, ELEM.PLANT);
        // Support pillar under upper tank
        b.rect(34, 71, 44, 123, ELEM.STONE);
        b.rect(72, 71, 82, 123, ELEM.STONE);
        b.rect(14, 116, 126, 123, ELEM.STONE);
        sim._pStart = sim.counts[ELEM.PLANT];
      },
      evaluate: function (sim) {
        var target = 110;
        var base = sim._pStart || 0;
        var cur = sim.counts[ELEM.PLANT];
        var pct = Math.max(0, Math.min(100, Math.floor(((cur - base) / (target - base)) * 100)));
        return {
          pct: pct,
          solved: cur >= target,
          label: 'Irrigate Valley',
          pips: [
            { text: sim.stats.iceMelted + ' ice thawed', done: sim.stats.iceMelted >= 40 },
            { text: cur + '/' + target + ' plants', done: cur >= target }
          ]
        };
      }
    },

    {
      id: 7,
      name: 'Oil Reservoir',
      subtitle: 'Density & Buoyancy',
      tutorial: false,
      goalText: 'Float Oil across moat & ignite vault',
      budgets: { 5: 320, 6: 65 },
      targetZones: [
        { x: 56, y: 53, w: 94, h: 16, color: '#e0a943', label: 'Float OIL' },
        { x: 26, y: 50, w: 26, h: 16, color: '#ff903a', label: 'Ignite' }
      ],
      build: function (sim, b) {
        // Left igniter pier
        b.rect(16, 67, 52, 119, ELEM.STONE);
        b.rect(12, 54, 18, 119, ELEM.STONE);
        // Small starter oil wick on left pier lip extending slightly over moat edge
        b.rect(28, 63, 52, 66, ELEM.OIL);
        // Deep water moat floor & water fill (flush right under wick lip!)
        b.rect(52, 98, 158, 119, ELEM.STONE);
        b.rect(53, 67, 155, 97, ELEM.WATER);
        // Sealed right stone vault (can only be entered via waterline port!)
        b.hollowRect(155, 36, 206, 119, 5, ELEM.STONE);
        // Side opening right above waterline so floating oil bridges directly inside!
        b.rect(152, 61, 162, 69, ELEM.EMPTY);
        // Floating oil wick leading from waterline doorway into vault stockpile
        b.rect(153, 65, 168, 68, ELEM.OIL);
        // Inner wooden shelf holding gunpowder above water level
        b.rect(160, 70, 200, 74, ELEM.STONE);
        b.rect(165, 55, 196, 69, ELEM.WOOD);
        b.rect(169, 58, 192, 67, ELEM.GUNPOWDER);
        b.rect(166, 51, 195, 54, ELEM.OIL);
        sim._pZone = { x0: 160, y0: 41, x1: 200, y1: 74 };
        sim._pStart =
          sim.countInRect(160, 41, 200, 74, ELEM.WOOD) +
          sim.countInRect(160, 41, 200, 74, ELEM.GUNPOWDER);
      },
      evaluate: function (sim) {
        var z = sim._pZone;
        var rem =
          sim.countInRect(z.x0, z.y0, z.x1, z.y1, ELEM.WOOD) +
          sim.countInRect(z.x0, z.y0, z.x1, z.y1, ELEM.GUNPOWDER);
        var start = sim._pStart || 1;
        var destroyed = Math.max(0, start - rem);
        var goal = Math.floor(start * 0.72);
        var pct = Math.min(100, Math.floor((destroyed / goal) * 100));
        return {
          pct: pct,
          solved: destroyed >= goal,
          label: 'Detonate Distant Vault',
          pips: [{ text: pct + '% destroyed', done: destroyed >= goal }]
        };
      }
    },

    {
      id: 8,
      name: 'Steam Condenser',
      subtitle: 'Distillation Cycle',
      tutorial: false,
      goalText: 'Boil water to condense rain on terrace',
      budgets: { 11: 180, 6: 320 },
      targetZones: [{ x: 34, y: 60, w: 56, h: 20, color: '#ff6b35', label: 'Boil with LAVA' }],
      build: function (sim, b) {
        // Outer sealed distillation dome
        b.rect(20, 12, 198, 17, ELEM.STONE); // solid roof
        b.rect(20, 12, 26, 114, ELEM.STONE); // left wall
        b.rect(192, 12, 198, 114, ELEM.STONE); // right wall
        b.rect(20, 110, 198, 118, ELEM.STONE); // bottom floor
        // Slight curved corner bevels on ceiling to steer steam rightward
        b.line(26, 26, 36, 17, ELEM.STONE, 2);
        // Tall central divider wall (keeps water separate from terrace!)
        b.rect(96, 36, 105, 112, ELEM.STONE);
        // Boiler tank water (left chamber)
        b.rect(27, 78, 95, 109, ELEM.WATER);
        // Cold Ice condenser fin mounted along right ceiling
        b.rect(118, 18, 184, 23, ELEM.ICE);
        // High garden terrace (right chamber)
        b.rect(106, 76, 191, 82, ELEM.STONE);
        b.rect(106, 68, 191, 75, ELEM.SAND);
        b.seeds(114, 182, 67, 5, ELEM.PLANT);
        // Subtle lower-right overflow drip tray decoration
        b.rect(118, 94, 180, 99, ELEM.STONE);
        sim._pZone = { x0: 106, y0: 36, x1: 192, y1: 78 };
        sim._pStart = sim.countInRect(106, 36, 192, 78, ELEM.PLANT);
      },
      evaluate: function (sim) {
        var z = sim._pZone;
        var base = sim._pStart || 0;
        var cur = sim.countInRect(z.x0, z.y0, z.x1, z.y1, ELEM.PLANT);
        var target = 75;
        var pct = Math.max(0, Math.min(100, Math.floor(((cur - base) / (target - base)) * 100)));
        return {
          pct: pct,
          solved: cur >= target,
          label: 'Distill Rain to Terrace',
          pips: [
            { text: sim.stats.steamCreated + ' steam', done: sim.stats.steamCreated >= 120 },
            { text: cur + '/' + target + ' vines', done: cur >= target }
          ]
        };
      }
    },

    {
      id: 9,
      name: 'Cascade Reactor',
      subtitle: 'Multi-Stage Chain',
      tutorial: false,
      goalText: 'Burn 60, Thaw 35 Ice, Forge 35 Stone',
      budgets: { 6: 90, 5: 140, 2: 180, 11: 90 },
      targetZones: [{ x: 24, y: 26, w: 32, h: 18, color: '#ff903a', label: 'Start chain' }],
      build: function (sim, b) {
        // Upper-left combustion ramp
        b.rect(16, 48, 86, 53, ELEM.STONE);
        b.rect(16, 26, 22, 52, ELEM.STONE);
        b.rect(23, 41, 80, 47, ELEM.WOOD);
        b.rect(24, 37, 72, 40, ELEM.OIL);
        b.rect(73, 39, 81, 46, ELEM.GUNPOWDER);
        // Upper-middle water cistern plugged cleanly by thick Ice wall on its left!
        b.rect(82, 50, 146, 55, ELEM.STONE);
        b.rect(142, 22, 148, 54, ELEM.STONE);
        b.rect(82, 24, 89, 49, ELEM.ICE);
        b.rect(90, 28, 141, 49, ELEM.WATER);
        // Small gap under left ramp so melted water drops straight into Lava crucible!
        // Lower lava crucible
        b.rect(48, 108, 120, 118, ELEM.STONE);
        b.rect(42, 84, 48, 117, ELEM.STONE);
        b.rect(118, 88, 124, 117, ELEM.STONE);
        b.rect(49, 92, 117, 107, ELEM.LAVA);
        // Right garden terrace
        b.rect(124, 108, 204, 118, ELEM.STONE);
        b.rect(198, 84, 204, 117, ELEM.STONE);
        b.rect(125, 100, 197, 107, ELEM.SAND);
        b.seeds(134, 190, 99, 6, ELEM.PLANT);
        // Side stone framing
        b.rect(16, 114, 48, 118, ELEM.STONE);
      },
      evaluate: function (sim) {
        var burnCur = sim.stats.woodBurned + sim.stats.oilBurned;
        var iceCur = sim.stats.iceMelted;
        var stoneCur = sim.stats.stoneForged;
        var bDone = burnCur >= 60;
        var iDone = iceCur >= 35;
        var sDone = stoneCur >= 35;
        var frac =
          (Math.min(1, burnCur / 60) +
           Math.min(1, iceCur / 35) +
           Math.min(1, stoneCur / 35)) / 3;
        return {
          pct: Math.floor(frac * 100),
          solved: bDone && iDone && sDone,
          label: 'Trigger All 3 Reactions',
          pips: [
            { text: 'Burn ' + Math.min(burnCur, 60) + '/60', done: bDone },
            { text: 'Ice ' + Math.min(iceCur, 35) + '/35', done: iDone },
            { text: 'Stone ' + Math.min(stoneCur, 35) + '/35', done: sDone }
          ]
        };
      }
    },

    {
      id: 10,
      name: 'Grand Alchemist',
      subtitle: 'Master Crucible',
      tutorial: false,
      goalText: 'Complete Ignis, Obsidian, Aqua & Flora',
      budgets: { 6: 160, 2: 340, 5: 150, 10: 140 },
      targetZones: [
        { x: 24, y: 24, w: 74, h: 32, color: '#ff903a', label: 'IGNIS' },
        { x: 120, y: 22, w: 76, h: 38, color: '#8ee7ff', label: 'AQUA' },
        { x: 24, y: 74, w: 74, h: 32, color: '#ff6438', label: 'OBSIDIAN' },
        { x: 120, y: 74, w: 76, h: 32, color: '#4ee073', label: 'FLORA' }
      ],
      build: function (sim, b) {
        // Symmetrical 4-quadrant observatory
        b.hollowRect(14, 12, 206, 114, 4, ELEM.STONE);
        b.rect(108, 12, 112, 114, ELEM.STONE); // vertical divider
        b.rect(14, 62, 206, 66, ELEM.STONE);  // horizontal beam
        // Top-Left: IGNIS (Wood + Oil pyre)
        b.rect(28, 48, 92, 57, ELEM.WOOD);
        b.rect(34, 43, 86, 47, ELEM.OIL);
        b.rect(24, 58, 96, 61, ELEM.STONE);
        // Top-Right: AQUA (Ice vault + water pocket + acid drain plug)
        b.rect(126, 36, 162, 61, ELEM.ICE);
        b.rect(163, 38, 198, 61, ELEM.WATER);
        // Bottom-Left: OBSIDIAN (Lava crucible)
        b.rect(24, 92, 98, 109, ELEM.LAVA);
        // Bottom-Right: FLORA (Sand + dormant seeds)
        b.rect(116, 101, 201, 109, ELEM.SAND);
        b.seeds(124, 194, 100, 5, ELEM.PLANT);
        sim._pStart = sim.counts[ELEM.PLANT];
      },
      evaluate: function (sim) {
        var burnCur = sim.stats.woodBurned + sim.stats.oilBurned;
        var stoneCur = sim.stats.stoneForged;
        var iceCur = sim.stats.iceMelted;
        var plantCur = sim.counts[ELEM.PLANT];
        var plantTarget = 100;
        var bDone = burnCur >= 90;
        var sDone = stoneCur >= 60;
        var iDone = iceCur >= 40;
        var pDone = plantCur >= plantTarget;
        var base = sim._pStart || 0;
        var pFrac = Math.max(0, Math.min(1, (plantCur - base) / (plantTarget - base)));
        var frac =
          (Math.min(1, burnCur / 90) +
           Math.min(1, stoneCur / 60) +
           Math.min(1, iceCur / 40) +
           pFrac) / 4;
        return {
          pct: Math.floor(frac * 100),
          solved: bDone && sDone && iDone && pDone,
          label: 'Four Elemental Trials',
          pips: [
            { text: 'Ignis ' + Math.min(burnCur, 90) + '/90', done: bDone },
            { text: 'Obsidian ' + Math.min(stoneCur, 60) + '/60', done: sDone },
            { text: 'Aqua ' + Math.min(iceCur, 40) + '/40', done: iDone },
            { text: 'Flora ' + plantCur + '/' + plantTarget, done: pDone }
          ]
        };
      }
    }
  ];

  // -------------------------------------------------------------------------
  // Sandbox Preset Worlds + Live Ambient Title Scene
  // -------------------------------------------------------------------------
  var PRESETS = [
    {
      id: 'volcano',
      name: 'Volcano Caldera',
      desc: 'Erupting magma peak, snow ridges, oil pocket & ocean trench.'
    },
    {
      id: 'terrarium',
      name: 'Living Terrarium',
      desc: 'Sunlit glass cavern, hanging emerald vines & spring basin.'
    },
    {
      id: 'beakers',
      name: 'Lab Beakers',
      desc: 'Tilted stone flasks of Acid, Oil & Water above a powder tray.'
    },
    {
      id: 'avalanche',
      name: 'Alpine Avalanche',
      desc: 'Towering golden sand & ice peaks over a tiny oak cabin.'
    }
  ];

  function buildPreset(sim, presetId) {
    var b = makeBuilder(sim);
    if (presetId === 'volcano') {
      // Floor & mountain slopes
      b.rect(0, 114, W - 1, H - 1, ELEM.STONE);
      for (var x = 0; x < W; x++) {
        var d = Math.abs(x - 102);
        var ridge = Math.max(0, 62 - Math.floor(d * 0.85) + ((x * 7) % 5) - 2);
        if (d < 16) ridge = 56;
        if (d < 78) b.rect(x, 114 - ridge, x, 113, ELEM.STONE);
      }
      // Carve crater & lava chamber
      b.rect(89, 52, 115, 92, ELEM.LAVA);
      b.rect(92, 48, 112, 54, ELEM.EMPTY);
      b.rect(95, 55, 109, 64, ELEM.LAVA);
      // Snow / Ice caps on high shoulders
      b.rect(50, 74, 84, 78, ELEM.ICE);
      b.rect(122, 72, 152, 76, ELEM.ICE);
      // Left oil pocket
      b.rect(16, 102, 50, 113, ELEM.OIL);
      // Right coastal ocean waiting for obsidian!
      b.rect(164, 96, 219, 113, ELEM.WATER);
      b.rect(162, 110, 219, 113, ELEM.SAND);
    } else if (presetId === 'terrarium') {
      b.hollowRect(18, 12, 202, 116, 4, ELEM.STONE);
      // Upper hanging ledges
      b.rect(36, 44, 92, 49, ELEM.STONE);
      b.rect(36, 41, 90, 43, ELEM.SAND);
      b.seeds(42, 86, 40, 4, ELEM.PLANT);
      b.rect(130, 52, 186, 57, ELEM.STONE);
      b.rect(132, 49, 184, 51, ELEM.SAND);
      b.seeds(138, 180, 48, 4, ELEM.PLANT);
      // Wooden bridge connecting terraces
      b.rect(88, 47, 134, 50, ELEM.WOOD);
      // Bottom pond & sandy shores
      b.rect(22, 98, 70, 111, ELEM.SAND);
      b.rect(148, 98, 198, 111, ELEM.SAND);
      b.rect(71, 96, 147, 111, ELEM.WATER);
      // Lush starter vines
      b.rect(38, 86, 54, 97, ELEM.PLANT);
      b.rect(164, 84, 182, 97, ELEM.PLANT);
      // Gentle upper spring ice block dripping into pool
      b.rect(100, 18, 120, 24, ELEM.ICE);
      b.rect(104, 25, 116, 30, ELEM.WATER);
      // Small steam mist floating
      b.rect(92, 74, 128, 78, ELEM.STEAM);
    } else if (presetId === 'beakers') {
      b.rect(0, 116, W - 1, H - 1, ELEM.STONE);
      // Flask 1: Acid
      b.hollowRect(26, 22, 72, 68, 3, ELEM.STONE);
      b.rect(38, 22, 60, 25, ELEM.EMPTY);
      b.rect(30, 34, 68, 64, ELEM.ACID);
      // Flask 2: Water
      b.hollowRect(88, 18, 134, 66, 3, ELEM.STONE);
      b.rect(100, 18, 122, 21, ELEM.EMPTY);
      b.rect(92, 30, 130, 62, ELEM.WATER);
      // Flask 3: Oil
      b.hollowRect(150, 22, 196, 68, 3, ELEM.STONE);
      b.rect(162, 22, 184, 25, ELEM.EMPTY);
      b.rect(154, 34, 192, 64, ELEM.OIL);
      // Bottom reaction tray
      b.rect(28, 92, 194, 97, ELEM.WOOD);
      b.rect(58, 98, 162, 115, ELEM.GUNPOWDER);
      b.rect(30, 108, 55, 115, ELEM.SAND);
      b.rect(165, 108, 190, 115, ELEM.ICE);
    } else if (presetId === 'avalanche') {
      b.rect(0, 116, W - 1, H - 1, ELEM.STONE);
      // Left mountain peak
      b.line(6, 115, 78, 22, ELEM.STONE, 4);
      b.line(78, 22, 112, 86, ELEM.STONE, 3);
      // Ice & sand shelves perched precariously
      b.rect(42, 42, 82, 48, ELEM.ICE);
      b.rect(28, 22, 74, 41, ELEM.SAND);
      b.rect(50, 14, 68, 21, ELEM.GUNPOWDER);
      // Right snowy ridge
      b.line(140, 88, 190, 24, ELEM.STONE, 4);
      b.line(190, 24, 216, 115, ELEM.STONE, 4);
      b.rect(152, 30, 194, 46, ELEM.SAND);
      b.rect(160, 22, 186, 29, ELEM.ICE);
      // Cozy wooden cabin in valley
      b.rect(104, 100, 146, 115, ELEM.WOOD);
      b.rect(112, 106, 138, 115, ELEM.EMPTY);
      b.line(100, 100, 125, 86, ELEM.WOOD, 2);
      b.line(125, 86, 150, 100, ELEM.WOOD, 2);
      b.rect(118, 108, 130, 115, ELEM.PLANT);
    } else if (presetId === 'title') {
      // Beautiful serene living alchemy sculpture for the title screen
      b.rect(0, 118, W - 1, H - 1, ELEM.STONE);
      // Left floating golden sand hourglass funnel
      b.line(22, 36, 48, 66, ELEM.STONE, 2);
      b.line(78, 36, 52, 66, ELEM.STONE, 2);
      b.rect(28, 16, 72, 38, ELEM.SAND);
      // Right botanical waterfall terrace
      b.rect(142, 48, 198, 53, ELEM.STONE);
      b.rect(144, 40, 194, 47, ELEM.WATER);
      b.rect(146, 108, 210, 117, ELEM.SAND);
      b.seeds(152, 202, 107, 6, ELEM.PLANT);
      // Center obsidian lava basin
      b.rect(86, 98, 134, 117, ELEM.STONE);
      b.rect(90, 100, 130, 114, ELEM.LAVA);
      b.rect(96, 86, 124, 92, ELEM.STEAM);
    }
  }

  // -------------------------------------------------------------------------
  // Simulation Class
  // -------------------------------------------------------------------------
  function Simulation(seed) {
    this.width = W;
    this.height = H;
    this.size = N;
    this.grid = new Uint8Array(N);
    this.life = new Uint8Array(N);
    this.colorVar = new Uint8Array(N);
    this.updated = new Uint8Array(N);
    this.counts = new Int32Array(ELEM_COUNT);
    this.counts[0] = N;
    this.stats = freshStats();
    this.tick = 0;
    this.rngState = (seed || 0x13579bdf) | 0;
    this.fxEvents = [];
    this.mode = 'sandbox'; // 'puzzle' | 'sandbox' | 'title'
    this.puzzleIndex = 0;
    this.presetId = 'volcano';
    this.budgets = null; // null = unlimited
    this.allowedSet = null; // null = all allowed
    this._pStart = 0;
    this._pZone = null;
    this.completedPuzzles = {};
    this.shake = 0;
  }

  Simulation.prototype.rand = function () {
    this.rngState = xorshift32(this.rngState);
    return (this.rngState >>> 0) / 4294967296;
  };

  Simulation.prototype.randInt = function (max) {
    this.rngState = xorshift32(this.rngState);
    return (this.rngState >>> 0) % max;
  };

  Simulation.prototype.emitFx = function (type, x, y, r) {
    if (this.fxEvents.length > 96) return;
    this.fxEvents.push({ type: type, x: x, y: y, r: r || 1 });
  };

  Simulation.prototype.drainFx = function () {
    if (this.fxEvents.length === 0) return null;
    var out = this.fxEvents;
    this.fxEvents = [];
    return out;
  };

  Simulation.prototype.clear = function () {
    this.grid.fill(0);
    this.life.fill(0);
    this.colorVar.fill(0);
    this.updated.fill(0);
    this.counts.fill(0);
    this.counts[0] = N;
    this.stats = freshStats();
    this.tick = 0;
    this.fxEvents.length = 0;
    this._pStart = 0;
    this._pZone = null;
    this.shake = 0;
  };

  Simulation.prototype.defaultLife = function (elem) {
    switch (elem) {
      case ELEM.FIRE: return 30 + this.randInt(24);
      case ELEM.STEAM: return 190 + this.randInt(65);
      case ELEM.ACID: return 210 + this.randInt(45);
      case ELEM.ICE: return 255;
      case ELEM.WOOD: return 0;
      case ELEM.PLANT: return 0;
      default: return 0;
    }
  };

  Simulation.prototype.setCell = function (x, y, elem, lifeVal, varVal) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    var i = y * W + x;
    var prev = this.grid[i];
    if (prev !== elem) {
      this.counts[prev]--;
      this.counts[elem]++;
      this.grid[i] = elem;
    }
    this.life[i] = lifeVal !== undefined ? lifeVal : this.defaultLife(elem);
    this.colorVar[i] = varVal !== undefined ? varVal : this.randInt(256);
    this.updated[i] = 1;
  };

  Simulation.prototype.getCell = function (x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return ELEM.STONE;
    return this.grid[y * W + x];
  };

  Simulation.prototype.swap = function (i, j) {
    var gt = this.grid[i]; this.grid[i] = this.grid[j]; this.grid[j] = gt;
    var lt = this.life[i]; this.life[i] = this.life[j]; this.life[j] = lt;
    var vt = this.colorVar[i]; this.colorVar[i] = this.colorVar[j]; this.colorVar[j] = vt;
    this.updated[i] = 1;
    this.updated[j] = 1;
  };

  Simulation.prototype.countInRect = function (x0, y0, x1, y1, elem) {
    var ax = Math.max(0, x0 | 0), bx = Math.min(W - 1, x1 | 0);
    var ay = Math.max(0, y0 | 0), by = Math.min(H - 1, y1 | 0);
    var count = 0;
    for (var y = ay; y <= by; y++) {
      var row = y * W;
      for (var x = ax; x <= bx; x++) {
        if (this.grid[row + x] === elem) count++;
      }
    }
    return count;
  };

  Simulation.prototype.loadPuzzle = function (index, seed) {
    var idx = ((index % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
    this.mode = 'puzzle';
    this.puzzleIndex = idx;
    this.rngState = (seed || (0x9e3779b1 + idx * 1013904223)) | 0;
    this.clear();
    var p = PUZZLES[idx];
    this.budgets = {};
    this.allowedSet = {};
    var k;
    for (k in p.budgets) {
      if (Object.prototype.hasOwnProperty.call(p.budgets, k)) {
        this.budgets[k] = p.budgets[k];
        this.allowedSet[k] = true;
      }
    }
    var b = makeBuilder(this);
    p.build(this, b);
    this.updated.fill(0);
    return p;
  };

  Simulation.prototype.loadPreset = function (presetId, seed) {
    this.mode = presetId === 'title' ? 'title' : 'sandbox';
    this.presetId = presetId;
    this.rngState = (seed || 0x243f6a88) | 0;
    this.budgets = null;
    this.allowedSet = null;
    this.clear();
    buildPreset(this, presetId);
    this.updated.fill(0);
  };

  Simulation.prototype.getCurrentPuzzle = function () {
    return this.mode === 'puzzle' ? PUZZLES[this.puzzleIndex] : null;
  };

  Simulation.prototype.evaluateGoal = function () {
    if (this.mode !== 'puzzle') {
      return { pct: 0, solved: false, label: 'Free Sandbox Lab', pips: [] };
    }
    return PUZZLES[this.puzzleIndex].evaluate(this);
  };

  Simulation.prototype.hasAnyBudgetLeft = function () {
    if (!this.budgets) return true;
    for (var k in this.budgets) {
      if (Object.prototype.hasOwnProperty.call(this.budgets, k) && this.budgets[k] > 0) {
        return true;
      }
    }
    return false;
  };

  // Paint a disc of element (respects budget & protects puzzle stone on Erase)
  Simulation.prototype.paintCircle = function (cx, cy, brushSize, elem, opts) {
    opts = opts || {};
    var radius = Math.max(0, (brushSize | 0) - 1);
    var r2 = radius * radius;
    var placed = 0;
    var isErase = elem === ERASE_ID;
    var protectStone = opts.protectStone !== undefined ? opts.protectStone : (this.mode === 'puzzle');
    var ignoreBudget = !!opts.ignoreBudget;

    if (!isErase && this.budgets && !ignoreBudget) {
      if (!this.budgets[elem] || this.budgets[elem] <= 0) return 0;
    }

    // Subtle organic spray for gases/powders when brush >= 2
    var spray = !isErase && radius >= 2 && (elem === ELEM.SAND || elem === ELEM.GUNPOWDER || elem === ELEM.FIRE || elem === ELEM.STEAM);

    for (var dy = -radius; dy <= radius; dy++) {
      for (var dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        if (spray && this.rand() < 0.22) continue;
        var px = (cx + dx) | 0;
        var py = (cy + dy) | 0;
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        var i = py * W + px;
        var cur = this.grid[i];

        if (isErase) {
          if (cur === ELEM.EMPTY) continue;
          if (protectStone && cur === ELEM.STONE) continue;
          this.setCell(px, py, ELEM.EMPTY, 0);
          placed++;
        } else {
          if (cur === elem) continue;
          // In puzzle mode, only replace EMPTY (or FIRE/STEAM when pouring solids/liquids)
          if (this.mode === 'puzzle') {
            var canReplace =
              cur === ELEM.EMPTY ||
              (elem === ELEM.FIRE && (cur === ELEM.EMPTY || cur === ELEM.STEAM)) ||
              (elem === ELEM.WATER && (cur === ELEM.STEAM || cur === ELEM.FIRE)) ||
              (elem === ELEM.OIL && cur === ELEM.STEAM) ||
              (elem === ELEM.LAVA && (cur === ELEM.STEAM || cur === ELEM.FIRE)) ||
              (elem === ELEM.ACID && (cur === ELEM.STEAM || cur === ELEM.FIRE));
            if (!canReplace) continue;
          } else {
            // Sandbox: solids/liquids replace empty/steam/fire smoothly
            var canOverwrite =
              cur === ELEM.EMPTY ||
              cur === ELEM.STEAM ||
              (elem !== ELEM.STEAM && cur === ELEM.FIRE);
            if (!canOverwrite && elem !== ELEM.STONE && elem !== ELEM.ICE && elem !== ELEM.WOOD) {
              continue;
            }
          }
          if (this.budgets && !ignoreBudget) {
            if (this.budgets[elem] <= 0) return placed;
            this.budgets[elem]--;
          }
          this.setCell(px, py, elem);
          placed++;
        }
      }
    }
    return placed;
  };

  Simulation.prototype.paintLine = function (x0, y0, x1, y1, brushSize, elem, opts) {
    x0 = x0 | 0; y0 = y0 | 0; x1 = x1 | 0; y1 = y1 | 0;
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    var total = 0;
    var guard = 0;
    while (guard++ < 300) {
      total += this.paintCircle(x0, y0, brushSize, elem, opts);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return total;
  };

  // Gunpowder detonation helper
  Simulation.prototype.detonate = function (cx, cy) {
    var R = 6;
    var R2 = R * R;
    this.stats.powderDetonated++;
    this.shake = Math.min(10, this.shake + 3.2);
    this.emitFx('blast', cx, cy, R);

    for (var dy = -R; dy <= R; dy++) {
      var ny = cy + dy;
      if (ny < 0 || ny >= H) continue;
      for (var dx = -R; dx <= R; dx++) {
        var nx = cx + dx;
        if (nx < 0 || nx >= W) continue;
        var d2 = dx * dx + dy * dy;
        if (d2 > R2) continue;
        var ni = ny * W + nx;
        var nel = this.grid[ni];
        if (nel === ELEM.STONE) continue; // stone tunnels survive blasts!
        if (nel === ELEM.GUNPOWDER) {
          this.setCell(nx, ny, ELEM.FIRE, 24 + this.randInt(18));
          this.stats.powderDetonated++;
          if (d2 >= 16 && this.rand() < 0.3) {
            this.emitFx('blast', nx, ny, 4);
          }
        } else if (nel === ELEM.WOOD) {
          if (d2 <= 18) {
            this.setCell(nx, ny, ELEM.FIRE, 30 + this.randInt(25));
            this.stats.woodBurned++;
          } else {
            this.life[ni] = 75 + this.randInt(45);
          }
        } else if (nel === ELEM.OIL) {
          this.setCell(nx, ny, ELEM.FIRE, 34 + this.randInt(22));
          this.stats.oilBurned++;
        } else if (nel === ELEM.PLANT) {
          this.setCell(nx, ny, ELEM.FIRE, 20 + this.randInt(15));
          this.stats.plantBurned++;
        } else if (nel === ELEM.ICE) {
          this.setCell(nx, ny, this.rand() < 0.5 ? ELEM.WATER : ELEM.STEAM);
          this.stats.iceMelted++;
        } else if (nel === ELEM.SAND && d2 <= 20) {
          this.setCell(nx, ny, ELEM.FIRE, 12 + this.randInt(12));
        } else if (nel === ELEM.EMPTY && d2 <= 22 && this.rand() < 0.72) {
          this.setCell(nx, ny, ELEM.FIRE, 14 + this.randInt(18));
        } else if (nel === ELEM.WATER && d2 <= 14) {
          this.setCell(nx, ny, ELEM.STEAM, 200 + this.randInt(45));
          this.stats.steamCreated++;
        }
      }
    }
  };

  // Helper to check 4-neighbors quickly
  var DX4 = [0, 0, -1, 1];
  var DY4 = [-1, 1, 0, 0];

  Simulation.prototype.igniteCell = function (x, y) {
    var i = y * W + x;
    var el = this.grid[i];
    if (el === ELEM.OIL) {
      this.setCell(x, y, ELEM.FIRE, 34 + this.randInt(24));
      this.stats.oilBurned++;
      return true;
    }
    if (el === ELEM.GUNPOWDER) {
      this.detonate(x, y);
      return true;
    }
    if (el === ELEM.WOOD) {
      if (this.life[i] === 0) {
        this.life[i] = 85 + this.randInt(55);
      }
      return true;
    }
    if (el === ELEM.PLANT) {
      if (this.life[i] < 100) {
        this.life[i] = 128 + this.randInt(28);
      }
      return true;
    }
    return false;
  };

  // -------------------------------------------------------------------------
  // Main Cellular Automata Tick
  // -------------------------------------------------------------------------
  Simulation.prototype.step = function () {
    this.tick++;
    this.updated.fill(0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.35);

    var grid = this.grid;
    var life = this.life;
    var updated = this.updated;
    var leftToRight = (this.tick & 1) === 0;
    var xStart = leftToRight ? 0 : W - 1;
    var xEnd = leftToRight ? W : -1;
    var xStep = leftToRight ? 1 : -1;

    var x, y, i, el;

    // Pass 1: Bottom-to-Top (solids, powders, liquids, plants, ice)
    for (y = H - 1; y >= 0; y--) {
      var row = y * W;
      for (x = xStart; x !== xEnd; x += xStep) {
        i = row + x;
        if (updated[i]) continue;
        el = grid[i];
        if (el === ELEM.EMPTY || el === ELEM.STONE || el === ELEM.FIRE || el === ELEM.STEAM) {
          continue;
        }

        if (el === ELEM.SAND) {
          this.stepSand(x, y, i);
        } else if (el === ELEM.WATER) {
          this.stepWater(x, y, i);
        } else if (el === ELEM.OIL) {
          this.stepOil(x, y, i);
        } else if (el === ELEM.GUNPOWDER) {
          this.stepGunpowder(x, y, i);
        } else if (el === ELEM.ACID) {
          this.stepAcid(x, y, i);
        } else if (el === ELEM.LAVA) {
          this.stepLava(x, y, i);
        } else if (el === ELEM.WOOD) {
          this.stepWood(x, y, i);
        } else if (el === ELEM.PLANT) {
          this.stepPlant(x, y, i);
        } else if (el === ELEM.ICE) {
          this.stepIce(x, y, i);
        }
      }
    }

    // Pass 2: Top-to-Bottom (rising gases: fire & steam)
    for (y = 0; y < H; y++) {
      var row2 = y * W;
      for (x = xStart; x !== xEnd; x += xStep) {
        i = row2 + x;
        if (updated[i]) continue;
        el = grid[i];
        if (el === ELEM.FIRE) {
          this.stepFire(x, y, i);
        } else if (el === ELEM.STEAM) {
          this.stepSteam(x, y, i);
        }
      }
    }
  };

  Simulation.prototype.stepSand = function (x, y, i) {
    if (y >= H - 1) return;
    var below = i + W;
    var bEl = this.grid[below];
    if (bEl === ELEM.EMPTY || bEl === ELEM.STEAM || bEl === ELEM.FIRE) {
      this.swap(i, below);
      return;
    }
    if ((bEl === ELEM.WATER || bEl === ELEM.OIL) && this.rand() < 0.72) {
      this.swap(i, below);
      return;
    }
    var dir = (this.randInt(2) === 0) ? -1 : 1;
    for (var s = 0; s < 2; s++) {
      var nx = x + (s === 0 ? dir : -dir);
      if (nx < 0 || nx >= W) continue;
      var diag = below + (nx - x);
      var dEl = this.grid[diag];
      if (dEl === ELEM.EMPTY || dEl === ELEM.STEAM || dEl === ELEM.FIRE ||
          ((dEl === ELEM.WATER || dEl === ELEM.OIL) && this.rand() < 0.5)) {
        this.swap(i, diag);
        return;
      }
    }
  };

  Simulation.prototype.stepGunpowder = function (x, y, i) {
    // Check ignition from adjacent fire/lava
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var nel = this.grid[ny * W + nx];
      if (nel === ELEM.FIRE || nel === ELEM.LAVA) {
        this.detonate(x, y);
        return;
      }
    }
    this.stepSand(x, y, i);
  };

  Simulation.prototype.stepWater = function (x, y, i) {
    var grid = this.grid;
    // Check reactions with 4-neighbors
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var ni = ny * W + nx;
      var nel = grid[ni];
      if (nel === ELEM.LAVA) {
        this.setCell(nx, ny, ELEM.STONE, 0);
        this.setCell(x, y, ELEM.STEAM, 210 + this.randInt(45));
        this.stats.stoneForged++;
        this.stats.steamCreated++;
        // Thick obsidian plate: also crystallize lava cell directly underneath!
        if (ny + 1 < H && grid[(ny + 1) * W + nx] === ELEM.LAVA && this.rand() < 0.65) {
          this.setCell(nx, ny + 1, ELEM.STONE, 0);
          this.stats.stoneForged++;
        }
        this.emitFx('stone', nx, ny, 2);
        return;
      }
      if (nel === ELEM.FIRE) {
        this.setCell(x, y, ELEM.STEAM, 215 + this.randInt(40));
        if (this.rand() < 0.45) this.setCell(nx, ny, ELEM.STEAM, 150 + this.randInt(60));
        this.stats.steamCreated++;
        this.emitFx('steam', x, y, 1);
        return;
      }
    }

    // Movement down
    if (y < H - 1) {
      var below = i + W;
      var bEl = grid[below];
      if (bEl === ELEM.EMPTY || bEl === ELEM.STEAM) {
        this.swap(i, below);
        return;
      }
      // Water sinks beneath oil (oil floats!)
      if (bEl === ELEM.OIL && this.rand() < 0.55) {
        this.swap(i, below);
        return;
      }
      var dir = (this.randInt(2) === 0) ? -1 : 1;
      for (var s = 0; s < 2; s++) {
        var dx = s === 0 ? dir : -dir;
        var mx = x + dx;
        if (mx < 0 || mx >= W) continue;
        var diag = below + dx;
        var dEl = grid[diag];
        if (dEl === ELEM.EMPTY || dEl === ELEM.STEAM || (dEl === ELEM.OIL && this.rand() < 0.4)) {
          this.swap(i, diag);
          return;
        }
      }
    }

    // Horizontal dispersion (fast liquid leveling!)
    var hDir = (this.randInt(2) === 0) ? -1 : 1;
    for (var pass = 0; pass < 2; pass++) {
      var stepDir = pass === 0 ? hDir : -hDir;
      for (var d = 1; d <= 5; d++) {
        var tx = x + stepDir * d;
        if (tx < 0 || tx >= W) break;
        var ti = y * W + tx;
        var tEl = grid[ti];
        if (tEl === ELEM.EMPTY) {
          this.swap(i, ti);
          return;
        }
        if (tEl !== ELEM.WATER && tEl !== ELEM.STEAM) break;
      }
    }
  };

  Simulation.prototype.stepOil = function (x, y, i) {
    var grid = this.grid;
    // Highly flammable on contact with fire/lava
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var nel = grid[ny * W + nx];
      if (nel === ELEM.FIRE || nel === ELEM.LAVA) {
        this.setCell(x, y, ELEM.FIRE, 38 + this.randInt(24));
        this.stats.oilBurned++;
        this.emitFx('ember', x, y, 1);
        return;
      }
    }

    // Bubble up gently if sitting beneath water
    if (y > 0 && grid[i - W] === ELEM.WATER && this.rand() < 0.35) {
      this.swap(i, i - W);
      return;
    }

    // Fall into empty/steam (stops on water so it floats!)
    if (y < H - 1) {
      var below = i + W;
      var bEl = grid[below];
      if (bEl === ELEM.EMPTY || bEl === ELEM.STEAM) {
        this.swap(i, below);
        return;
      }
      var dir = (this.randInt(2) === 0) ? -1 : 1;
      for (var s = 0; s < 2; s++) {
        var dx = s === 0 ? dir : -dir;
        var mx = x + dx;
        if (mx < 0 || mx >= W) continue;
        var diag = below + dx;
        if (grid[diag] === ELEM.EMPTY || grid[diag] === ELEM.STEAM) {
          this.swap(i, diag);
          return;
        }
      }
    }

    // Spread smoothly sideways across water or stone!
    var hDir = (this.randInt(2) === 0) ? -1 : 1;
    for (var pass = 0; pass < 2; pass++) {
      var stepDir = pass === 0 ? hDir : -hDir;
      for (var d = 1; d <= 5; d++) {
        var tx = x + stepDir * d;
        if (tx < 0 || tx >= W) break;
        var ti = y * W + tx;
        var tEl = grid[ti];
        if (tEl === ELEM.EMPTY) {
          this.swap(i, ti);
          return;
        }
        if (tEl !== ELEM.OIL) break;
      }
    }
  };

  Simulation.prototype.stepWood = function (x, y, i) {
    var lf = this.life[i];
    if (lf === 0) return; // unburned oak

    // Actively burning wood!
    if (this.rand() < 0.16) {
      // Spawn flickering flame above or sideways
      for (var k = 0; k < 4; k++) {
        var nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        var ni = ny * W + nx;
        var nel = this.grid[ni];
        if (nel === ELEM.EMPTY && this.rand() < 0.55) {
          this.setCell(nx, ny, ELEM.FIRE, 24 + this.randInt(26));
          this.emitFx('ember', nx, ny, 1);
          break;
        }
      }
    }
    // Spread fire to neighbor flammables
    if (this.rand() < 0.14) {
      var dir = this.randInt(4);
      var sx = x + DX4[dir], sy = y + DY4[dir];
      if (sx >= 0 && sx < W && sy >= 0 && sy < H) {
        var sel = this.grid[sy * W + sx];
        if (sel === ELEM.OIL || sel === ELEM.GUNPOWDER || sel === ELEM.WOOD || sel === ELEM.PLANT) {
          this.igniteCell(sx, sy);
        } else if (sel === ELEM.WATER) {
          // Water extinguishes burning wood!
          this.life[i] = 0;
          this.setCell(sx, sy, ELEM.STEAM, 190 + this.randInt(40));
          this.stats.steamCreated++;
          return;
        }
      }
    }

    if (lf <= 2) {
      this.setCell(x, y, ELEM.FIRE, 18 + this.randInt(16));
      this.stats.woodBurned++;
    } else {
      this.life[i] = lf - (this.rand() < 0.72 ? 1 : 0);
    }
  };

  Simulation.prototype.stepPlant = function (x, y, i) {
    var lf = this.life[i];
    var grid = this.grid;

    // Burning plant state (100..255)
    if (lf >= 100) {
      if (this.rand() < 0.25) {
        var dir = this.randInt(4);
        var sx = x + DX4[dir], sy = y + DY4[dir];
        if (sx >= 0 && sx < W && sy >= 0 && sy < H) {
          var sel = grid[sy * W + sx];
          if (sel === ELEM.EMPTY) {
            this.setCell(sx, sy, ELEM.FIRE, 18 + this.randInt(18));
          } else if (sel === ELEM.PLANT && this.life[sy * W + sx] < 100) {
            this.life[sy * W + sx] = 128 + this.randInt(25);
          } else if (sel === ELEM.WOOD || sel === ELEM.OIL || sel === ELEM.GUNPOWDER) {
            this.igniteCell(sx, sy);
          } else if (sel === ELEM.WATER) {
            this.life[i] = 30;
            return;
          }
        }
      }
      if (lf <= 103) {
        this.setCell(x, y, ELEM.FIRE, 14 + this.randInt(12));
        this.stats.plantBurned++;
      } else {
        this.life[i] = lf - 2;
      }
      return;
    }

    // Check water hydration & fire ignition
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var ni = ny * W + nx;
      var nel = grid[ni];
      if (nel === ELEM.WATER) {
        if (lf < 76) this.life[i] = lf = 88;
        // Convert water into blooming plant growth!
        if (this.rand() < 0.09) {
          this.setCell(nx, ny, ELEM.PLANT, 84);
          this.stats.plantsGrown++;
          this.emitFx('bloom', nx, ny, 1);
          return;
        }
      } else if (nel === ELEM.FIRE || nel === ELEM.LAVA) {
        this.life[i] = 128 + this.randInt(28);
        return;
      }
    }

    // Capillary moisture transfer & organic vine sprouting
    if (lf > 10) {
      // Spread hydration gently to adjacent dry plant
      if (this.rand() < 0.35) {
        var cDir = this.randInt(4);
        var cx = x + DX4[cDir], cy = y + DY4[cDir];
        if (cx >= 0 && cx < W && cy >= 0 && cy < H) {
          var ci = cy * W + cx;
          if (grid[ci] === ELEM.PLANT && this.life[ci] < lf - 10) {
            this.life[ci] = lf - 8;
          }
        }
      }

      // Sprout lush new vine into empty air (favor upward & sideways branching)
      if (lf >= 24 && this.rand() < 0.08) {
        var growDirs = [
          [0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0]
        ];
        var pick = growDirs[this.randInt(growDirs.length)];
        var gx = x + pick[0], gy = y + pick[1];
        if (gx > 0 && gx < W - 1 && gy > 0 && gy < H - 1 && grid[gy * W + gx] === ELEM.EMPTY) {
          // Keep vines feathery and organic instead of solid blobs!
          var pNeighbors = 0;
          for (var n = 0; n < 4; n++) {
            var qx = gx + DX4[n], qy = gy + DY4[n];
            if (qx >= 0 && qx < W && qy >= 0 && qy < H && grid[qy * W + qx] === ELEM.PLANT) {
              pNeighbors++;
            }
          }
          if (pNeighbors <= 1 || (pNeighbors === 2 && this.rand() < 0.25)) {
            this.setCell(gx, gy, ELEM.PLANT, lf - 14);
            this.stats.plantsGrown++;
            this.life[i] = lf - 18;
          }
        }
      }

      if (this.rand() < 0.02 && lf > 0) this.life[i] = lf - 1;
    }
  };

  Simulation.prototype.stepAcid = function (x, y, i) {
    var grid = this.grid;
    var lf = this.life[i];

    // Corrosive reaction with 4-neighbors
    var startK = this.randInt(4);
    for (var s = 0; s < 4; s++) {
      var k = (startK + s) & 3;
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var ni = ny * W + nx;
      var nel = grid[ni];
      if (nel === ELEM.STONE || nel === ELEM.WOOD || nel === ELEM.PLANT ||
          nel === ELEM.SAND || nel === ELEM.ICE || nel === ELEM.GUNPOWDER) {
        var dissolveChance = (nel === ELEM.STONE) ? 0.14 :
                             (nel === ELEM.SAND || nel === ELEM.GUNPOWDER) ? 0.18 : 0.24;
        if (this.rand() < dissolveChance) {
          this.setCell(nx, ny, ELEM.EMPTY, 0);
          this.stats.acidDissolved++;
          this.emitFx('acid', nx, ny, 1);
          var drain = (nel === ELEM.STONE) ? 62 : 46;
          if (lf <= drain) {
            this.setCell(x, y, ELEM.EMPTY, 0);
            return;
          }
          this.life[i] = lf - drain;
          lf = this.life[i];
          break;
        }
      } else if (nel === ELEM.WATER && this.rand() < 0.008) {
        this.life[i] = lf > 10 ? lf - 10 : 0;
        if (this.life[i] === 0) {
          this.setCell(x, y, ELEM.WATER, 0);
          return;
        }
      } else if ((nel === ELEM.FIRE || nel === ELEM.LAVA) && this.rand() < 0.25) {
        this.setCell(x, y, ELEM.STEAM, 130 + this.randInt(40));
        this.stats.steamCreated++;
        return;
      }
    }

    // Gentle self-neutralization if spent very low
    if (lf <= 1) {
      this.setCell(x, y, ELEM.EMPTY, 0);
      return;
    }

    // Movement like heavy liquid
    if (y < H - 1) {
      var below = i + W;
      var bEl = grid[below];
      if (bEl === ELEM.EMPTY || bEl === ELEM.STEAM) {
        this.swap(i, below);
        return;
      }
      if (bEl === ELEM.OIL && this.rand() < 0.35) {
        this.swap(i, below);
        return;
      }
      var dir = (this.randInt(2) === 0) ? -1 : 1;
      for (var t = 0; t < 2; t++) {
        var dx = t === 0 ? dir : -dir;
        var mx = x + dx;
        if (mx < 0 || mx >= W) continue;
        var diag = below + dx;
        if (grid[diag] === ELEM.EMPTY || grid[diag] === ELEM.STEAM) {
          this.swap(i, diag);
          return;
        }
      }
    }

    var hDir = (this.randInt(2) === 0) ? -1 : 1;
    for (var pass = 0; pass < 2; pass++) {
      var stepDir = pass === 0 ? hDir : -hDir;
      for (var d = 1; d <= 4; d++) {
        var tx = x + stepDir * d;
        if (tx < 0 || tx >= W) break;
        var ti = y * W + tx;
        if (grid[ti] === ELEM.EMPTY) {
          this.swap(i, ti);
          return;
        }
        if (grid[ti] !== ELEM.ACID) break;
      }
    }
  };

  Simulation.prototype.stepLava = function (x, y, i) {
    var grid = this.grid;

    // Immediate elemental reactions on neighbors
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var ni = ny * W + nx;
      var nel = grid[ni];
      if (nel === ELEM.WATER) {
        this.setCell(x, y, ELEM.STONE, 0);
        this.setCell(nx, ny, ELEM.STEAM, 215 + this.randInt(40));
        this.stats.stoneForged++;
        this.stats.steamCreated++;
        if (y + 1 < H && grid[(y + 1) * W + x] === ELEM.LAVA && this.rand() < 0.65) {
          this.setCell(x, y + 1, ELEM.STONE, 0);
          this.stats.stoneForged++;
        }
        this.emitFx('stone', x, y, 2);
        return;
      }
      if (nel === ELEM.ICE) {
        this.setCell(nx, ny, ELEM.WATER, 0);
        this.stats.iceMelted++;
        if (this.rand() < 0.25) {
          this.setCell(x, y, ELEM.STONE, 0);
          this.stats.stoneForged++;
        }
        this.emitFx('steam', nx, ny, 1);
        return;
      }
      if (nel === ELEM.OIL || nel === ELEM.GUNPOWDER || nel === ELEM.WOOD || nel === ELEM.PLANT) {
        this.igniteCell(nx, ny);
      }
    }

    // Occasional rising ember sparkle above exposed lava
    if (y > 0 && grid[i - W] === ELEM.EMPTY && this.rand() < 0.012) {
      this.setCell(x, y - 1, ELEM.FIRE, 14 + this.randInt(14));
      this.emitFx('ember', x, y - 1, 1);
    }

    // Viscous movement (slower than water!)
    if (this.rand() > 0.52) return;

    if (y < H - 1) {
      var below = i + W;
      var bEl = grid[below];
      if (bEl === ELEM.EMPTY || bEl === ELEM.STEAM || bEl === ELEM.FIRE) {
        this.swap(i, below);
        return;
      }
      var dir = (this.randInt(2) === 0) ? -1 : 1;
      for (var s = 0; s < 2; s++) {
        var dx = s === 0 ? dir : -dir;
        var mx = x + dx;
        if (mx < 0 || mx >= W) continue;
        var diag = below + dx;
        if (grid[diag] === ELEM.EMPTY || grid[diag] === ELEM.STEAM || grid[diag] === ELEM.FIRE) {
          this.swap(i, diag);
          return;
        }
      }
    }

    var hDir = (this.randInt(2) === 0) ? -1 : 1;
    for (var pass = 0; pass < 2; pass++) {
      var stepDir = pass === 0 ? hDir : -hDir;
      for (var d = 1; d <= 2; d++) {
        var tx = x + stepDir * d;
        if (tx < 0 || tx >= W) break;
        var ti = y * W + tx;
        if (grid[ti] === ELEM.EMPTY) {
          this.swap(i, ti);
          return;
        }
        if (grid[ti] !== ELEM.LAVA) break;
      }
    }
  };

  Simulation.prototype.stepIce = function (x, y, i) {
    var grid = this.grid;
    var lf = this.life[i];
    if (lf === 0) lf = this.life[i] = 255;

    var meltHeat = 0;
    var touchesWater = false;
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var nel = grid[ny * W + nx];
      if (nel === ELEM.LAVA) meltHeat += 120;
      else if (nel === ELEM.FIRE) meltHeat += 65;
      else if (nel === ELEM.STEAM) {
        meltHeat += 16;
      } else if (nel === ELEM.WATER) {
        touchesWater = true;
      }
    }

    // Thick ice dams stay frozen cold against water; thin exposed edges slowly thaw!
    if (touchesWater && meltHeat === 0) {
      var iceNeighbors = 0;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          var qx = x + dx, qy = y + dy;
          if (qx >= 0 && qx < W && qy >= 0 && qy < H && grid[qy * W + qx] === ELEM.ICE) {
            iceNeighbors++;
          }
        }
      }
      if (iceNeighbors <= 3 && this.rand() < 0.08) {
        meltHeat += 12;
      }
    }

    if (meltHeat > 0) {
      if (lf <= meltHeat) {
        this.setCell(x, y, ELEM.WATER, 0);
        this.stats.iceMelted++;
        this.emitFx('melt', x, y, 1);
      } else {
        this.life[i] = lf - meltHeat;
      }
    }
  };

  Simulation.prototype.stepFire = function (x, y, i) {
    var grid = this.grid;
    var lf = this.life[i];

    // Check reactions with neighbors
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      var ni = ny * W + nx;
      var nel = grid[ni];
      if (nel === ELEM.WATER) {
        this.setCell(nx, ny, ELEM.STEAM, 220 + this.randInt(35));
        this.stats.steamCreated++;
        this.emitFx('steam', nx, ny, 1);
        if (this.rand() < 0.45) {
          this.setCell(x, y, ELEM.STEAM, 170 + this.randInt(60));
          return;
        }
      } else if (nel === ELEM.ICE) {
        this.setCell(nx, ny, ELEM.WATER, 0);
        this.stats.iceMelted++;
        this.emitFx('melt', nx, ny, 1);
        if (this.rand() < 0.28) {
          this.setCell(x, y, ELEM.STEAM, 180 + this.randInt(45));
          return;
        }
      } else if (nel === ELEM.OIL || nel === ELEM.GUNPOWDER || nel === ELEM.WOOD || nel === ELEM.PLANT) {
        this.igniteCell(nx, ny);
      }
    }

    // Flicker life decay (no phantom condensing steam so dry puzzles never self-rain!)
    var decay = 1 + (this.rand() < 0.55 ? 1 : 0);
    if (lf <= decay) {
      this.setCell(x, y, ELEM.EMPTY, 0);
      return;
    }
    this.life[i] = lf - decay;

    // Freshly dropped fire embers sink briefly so pouring onto trays/fuses/ice feels effortless!
    if (lf > 32 && y < H - 1 && grid[i + W] === ELEM.EMPTY && this.rand() < 0.7) {
      this.swap(i, i + W);
      return;
    }

    // Drift upward with organic flicker wobble
    if (y > 0) {
      var wobble = this.randInt(3) - 1;
      var tx = x + wobble;
      if (tx >= 0 && tx < W) {
        var upIdx = (y - 1) * W + tx;
        if (grid[upIdx] === ELEM.EMPTY) {
          this.swap(i, upIdx);
          return;
        }
      }
      var straightUp = i - W;
      if (grid[straightUp] === ELEM.EMPTY) {
        this.swap(i, straightUp);
        return;
      }
    }
    // Slight sideways spread under ceilings
    var sDir = this.randInt(2) === 0 ? -1 : 1;
    var sx = x + sDir;
    if (sx >= 0 && sx < W && grid[y * W + sx] === ELEM.EMPTY && this.rand() < 0.5) {
      this.swap(i, y * W + sx);
    }
  };

  Simulation.prototype.stepSteam = function (x, y, i) {
    var grid = this.grid;
    var lf = this.life[i];

    // Touching cold ICE condenses steam right back into falling WATER droplets!
    for (var k = 0; k < 4; k++) {
      var nx = x + DX4[k], ny = y + DY4[k];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      if (grid[ny * W + nx] === ELEM.ICE && this.rand() < 0.42) {
        this.setCell(x, y, ELEM.WATER, 0);
        this.stats.waterCondensed++;
        return;
      }
    }

    // Condense when life expires OR when trapped near very top cold glass
    if (lf <= 1 || (y <= 3 && this.rand() < 0.08)) {
      this.setCell(x, y, ELEM.WATER, 0);
      this.stats.waterCondensed++;
      return;
    }
    if (this.rand() < 0.65) {
      this.life[i] = lf - 1;
    }

    // Rise smoothly (bubbles up through water/oil too!)
    if (y > 0) {
      var above = i - W;
      var aEl = grid[above];
      if (aEl === ELEM.EMPTY) {
        this.swap(i, above);
        return;
      }
      if ((aEl === ELEM.WATER || aEl === ELEM.OIL) && this.rand() < 0.5) {
        this.swap(i, above);
        return;
      }
      var dir = (this.randInt(2) === 0) ? -1 : 1;
      for (var s = 0; s < 2; s++) {
        var dx = s === 0 ? dir : -dir;
        var mx = x + dx;
        if (mx < 0 || mx >= W) continue;
        var upDiag = above + dx;
        if (grid[upDiag] === ELEM.EMPTY) {
          this.swap(i, upDiag);
          return;
        }
      }
    }

    // Glide swiftly sideways beneath ceiling baffles!
    var hDir = (this.randInt(2) === 0) ? -1 : 1;
    for (var pass = 0; pass < 2; pass++) {
      var stepDir = pass === 0 ? hDir : -hDir;
      for (var d = 1; d <= 6; d++) {
        var tx = x + stepDir * d;
        if (tx < 0 || tx >= W) break;
        var ti = y * W + tx;
        if (grid[ti] === ELEM.EMPTY) {
          this.swap(i, ti);
          return;
        }
        if (grid[ti] !== ELEM.STEAM) break;
      }
    }
  };

  // Expose Core globally (works in jsc & browsers)
  var SandflowCore = {
    W: W,
    H: H,
    N: N,
    ELEM: ELEM,
    ELEM_COUNT: ELEM_COUNT,
    ERASE_ID: ERASE_ID,
    ELEM_META: ELEM_META,
    ERASE_META: ERASE_META,
    ELEM_NAMES: ELEM_NAMES,
    PUZZLES: PUZZLES,
    PRESETS: PRESETS,
    Simulation: Simulation
  };

  global.SandflowCore = SandflowCore;

  // Stop here when running headless in JavaScriptCore (no DOM)
  if (typeof document === 'undefined') return;

  // =========================================================================
  // BROWSER CLIENT: Renderer, Procedural Audio, Input, HUD & Game Loop
  // =========================================================================

  // Detect endianness once for fast Uint32Array ImageData packing
  var isLittleEndian = (function () {
    var buf = new ArrayBuffer(4);
    new Uint32Array(buf)[0] = 0x0a0b0c0d;
    return new Uint8Array(buf)[0] === 0x0d;
  })();

  function packRGBA(r, g, b, a) {
    if (isLittleEndian) {
      return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
    }
    return ((r & 255) << 24) | ((g & 255) << 16) | ((b & 255) << 8) | (a & 255);
  }

  function clamp255(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }

  // -------------------------------------------------------------------------
  // Procedural Web Audio API Engine
  // -------------------------------------------------------------------------
  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = false;
    this.lastPlayed = {};
  }

  SoundEngine.prototype.unlock = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) {}
      }
      return;
    }
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      var comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 6;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      // Build 1.2s white noise buffer
      var len = Math.floor(this.ctx.sampleRate * 1.2);
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    } catch (e) {
      this.ctx = null;
    }
  };

  SoundEngine.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  };

  SoundEngine.prototype.canPlay = function (tag, cooldownMs) {
    if (this.muted || !this.ctx || !this.master || this.ctx.state !== 'running') return false;
    var now = performance.now ? performance.now() : Date.now();
    if (this.lastPlayed[tag] && now - this.lastPlayed[tag] < cooldownMs) return false;
    this.lastPlayed[tag] = now;
    return true;
  };

  SoundEngine.prototype.noiseBurst = function (freq, q, dur, vol, filterType) {
    if (!this.noiseBuf) return;
    var ctx = this.ctx;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    var startOff = Math.random() * 0.7;
    var flt = ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.setValueAtTime(q || 1.2, t);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(t, startOff, dur + 0.02);
  };

  SoundEngine.prototype.playPour = function (elem) {
    if (elem === ELEM.SAND || elem === ELEM.GUNPOWDER) {
      if (!this.canPlay('pour_sand', 55)) return;
      var f = elem === ELEM.SAND ? 2100 + Math.random() * 500 : 1200 + Math.random() * 300;
      this.noiseBurst(f, 2.2, 0.06, 0.07, 'bandpass');
    } else if (elem === ELEM.WATER || elem === ELEM.OIL) {
      if (!this.canPlay('pour_water', 70)) return;
      var t = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'sine';
      var base = elem === ELEM.WATER ? 420 + Math.random() * 240 : 210 + Math.random() * 90;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.045);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.035, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.065);
    } else if (elem === ELEM.FIRE) {
      if (!this.canPlay('pour_fire', 65)) return;
      this.noiseBurst(750 + Math.random() * 500, 1.0, 0.075, 0.09, 'bandpass');
    } else if (elem === ELEM.ACID) {
      if (!this.canPlay('pour_acid', 65)) return;
      this.noiseBurst(4200 + Math.random() * 1200, 2.5, 0.06, 0.06, 'highpass');
    } else if (elem === ELEM.LAVA) {
      if (!this.canPlay('pour_lava', 90)) return;
      this.noiseBurst(280 + Math.random() * 120, 0.9, 0.09, 0.11, 'lowpass');
    } else if (elem === ELEM.STEAM) {
      if (!this.canPlay('pour_steam', 80)) return;
      this.noiseBurst(3400 + Math.random() * 600, 1.2, 0.08, 0.045, 'highpass');
    } else if (elem === ERASE_ID) {
      if (!this.canPlay('erase', 70)) return;
      this.noiseBurst(600, 1.8, 0.04, 0.04, 'lowpass');
    } else {
      if (!this.canPlay('pour_solid', 65)) return;
      var t2 = this.ctx.currentTime;
      var o = this.ctx.createOscillator();
      var g2 = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(elem === ELEM.ICE ? 980 : elem === ELEM.PLANT ? 540 : 280, t2);
      g2.gain.setValueAtTime(0.03, t2);
      g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.04);
      o.connect(g2);
      g2.connect(this.master);
      o.start(t2);
      o.stop(t2 + 0.045);
    }
  };

  SoundEngine.prototype.playBlast = function () {
    if (!this.canPlay('blast', 75)) return;
    var ctx = this.ctx;
    var t = ctx.currentTime;
    // Sub bass crunch
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.28);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.32);
    // Explosive roar
    this.noiseBurst(420, 0.65, 0.26, 0.28, 'lowpass');
  };

  SoundEngine.prototype.playFx = function (type) {
    if (type === 'blast') {
      this.playBlast();
    } else if (type === 'acid') {
      if (!this.canPlay('fx_acid', 90)) return;
      this.noiseBurst(4800 + Math.random() * 1400, 2.2, 0.055, 0.06, 'highpass');
    } else if (type === 'stone' || type === 'steam') {
      if (!this.canPlay('fx_steam', 110)) return;
      this.noiseBurst(2900 + Math.random() * 900, 1.4, 0.08, 0.055, 'highpass');
    } else if (type === 'ember') {
      if (!this.canPlay('fx_ember', 130)) return;
      this.noiseBurst(1600 + Math.random() * 1200, 3.0, 0.03, 0.045, 'bandpass');
    } else if (type === 'bloom') {
      if (!this.canPlay('fx_bloom', 240)) return;
      var notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      var f = notes[Math.floor(Math.random() * notes.length)];
      var t = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.025, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.18);
    }
  };

  SoundEngine.prototype.playClick = function () {
    if (!this.canPlay('click', 35)) return;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.03);
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.045);
  };

  SoundEngine.prototype.playVictory = function () {
    if (!this.canPlay('victory', 500)) return;
    var chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
    var ctx = this.ctx;
    var baseT = ctx.currentTime;
    for (var i = 0; i < chord.length; i++) {
      var t = baseT + i * 0.085;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(chord[i], t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.0);
    }
  };

  // -------------------------------------------------------------------------
  // Renderer (Crisp Offscreen Grid + Additive Elemental Bloom + FX Particles)
  // -------------------------------------------------------------------------
  function Renderer(canvas, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = sim;

    this.simCanvas = document.createElement('canvas');
    this.simCanvas.width = W;
    this.simCanvas.height = H;
    this.simCtx = this.simCanvas.getContext('2d');
    this.imgData = this.simCtx.createImageData(W, H);
    this.pixels = new Uint32Array(this.imgData.data.buffer);

    // Quarter-res bloom buffer for smooth additive particle glow
    this.gw = 55;
    this.gh = 31;
    this.glowCanvas = document.createElement('canvas');
    this.glowCanvas.width = this.gw;
    this.glowCanvas.height = this.gh;
    this.glowCtx = this.glowCanvas.getContext('2d');
    this.glowImg = this.glowCtx.createImageData(this.gw, this.gh);
    this.glowPix = new Uint32Array(this.glowImg.data.buffer);

    this.particles = [];
    this.rings = [];
  }

  Renderer.prototype.addFxEvents = function (events, audio) {
    if (!events) return;
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (audio) audio.playFx(ev.type);
      if (ev.type === 'blast') {
        this.rings.push({ x: ev.x, y: ev.y, r: 1, maxR: ev.r * 2.8, life: 1, color: '#ffcf6b' });
        for (var p = 0; p < 14; p++) {
          var ang = Math.random() * Math.PI * 2;
          var spd = 0.6 + Math.random() * 2.2;
          this.particles.push({
            x: ev.x, y: ev.y,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.5,
            life: 0.65 + Math.random() * 0.45,
            size: 1.5 + Math.random() * 2,
            color: p % 2 === 0 ? '#ffe082' : '#ff6b2b'
          });
        }
      } else if (ev.type === 'ember' && this.particles.length < 140) {
        this.particles.push({
          x: ev.x, y: ev.y,
          vx: (Math.random() - 0.5) * 0.5, vy: -0.4 - Math.random() * 0.7,
          life: 0.5 + Math.random() * 0.5,
          size: 1 + Math.random(),
          color: '#ffb454'
        });
      } else if (ev.type === 'acid' && this.particles.length < 140) {
        this.particles.push({
          x: ev.x, y: ev.y,
          vx: (Math.random() - 0.5) * 0.4, vy: -0.35 - Math.random() * 0.5,
          life: 0.45 + Math.random() * 0.35,
          size: 1 + Math.random() * 1.1,
          color: '#b4ff59'
        });
      } else if (ev.type === 'stone' && this.particles.length < 140) {
        this.particles.push({
          x: ev.x, y: ev.y,
          vx: (Math.random() - 0.5) * 0.6, vy: -0.5 - Math.random() * 0.6,
          life: 0.5 + Math.random() * 0.4,
          size: 1.2 + Math.random() * 1.2,
          color: '#d8f4ff'
        });
      } else if (ev.type === 'bloom' && this.particles.length < 140) {
        this.particles.push({
          x: ev.x, y: ev.y,
          vx: (Math.random() - 0.5) * 0.3, vy: -0.25 - Math.random() * 0.35,
          life: 0.55 + Math.random() * 0.3,
          size: 1 + Math.random(),
          color: '#8aff9e'
        });
      }
    }
  };

  Renderer.prototype.spawnCelebration = function () {
    var colors = ['#ffe07d', '#59d0ff', '#96f73e', '#ff8b42', '#70ffa0'];
    for (var i = 0; i < 60; i++) {
      this.particles.push({
        x: W * (0.25 + Math.random() * 0.5),
        y: H * (0.25 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 2.4,
        vy: -1.4 - Math.random() * 1.5,
        life: 1.2 + Math.random() * 0.9,
        size: 1.5 + Math.random() * 1.8,
        color: colors[i % colors.length]
      });
    }
  };

  Renderer.prototype.drawFrame = function (timeSec, pointer, selectedElem, brushSize, showTutorialZones) {
    var sim = this.sim;
    var grid = sim.grid;
    var life = sim.life;
    var cvar = sim.colorVar;
    var pix = this.pixels;
    var gw = this.gw;
    var gpix = this.glowPix;
    gpix.fill(0);

    var pulse = Math.sin(timeSec * 4.5);

    // 1. Write crisp painterly grain colors into offscreen ImageData
    for (var y = 0; y < H; y++) {
      var row = y * W;
      var gy = (y >> 2) * gw;
      for (var x = 0; x < W; x++) {
        var i = row + x;
        var el = grid[i];
        if (el === 0) {
          pix[i] = 0;
          continue;
        }
        var v = cvar[i];
        var lf = life[i];
        var r = 0, g = 0, b = 0, a = 255;

        switch (el) {
          case 1: // SAND: warm golden dune shimmer
            var s = ((v & 63) - 32) * 0.65;
            r = 228 + s; g = 186 + s * 0.9; b = 96 + s * 0.7;
            if ((v & 15) === 0) { r += 18; g += 16; b += 12; }
            break;
          case 2: // WATER: luminous translucent cobalt with subtle wave glint
            var wSh = Math.sin(timeSec * 3.8 + x * 0.14 + y * 0.19 + (v & 7)) * 10;
            r = 28 + (v & 15) + wSh * 0.4;
            g = 128 + (v & 31) * 0.9 + wSh;
            b = 228 + (v & 31) * 0.7 + wSh * 0.5;
            a = 222;
            break;
          case 3: // STONE: rich slate granite with grain & slight stratification
            var st = ((v & 31) - 16) + (((y & 3) === 0) ? -6 : 4);
            r = 94 + st; g = 104 + st; b = 118 + st;
            break;
          case 4: // WOOD: warm oak grain + glowing ember edges when burning!
            var wg = (((x + (y << 1)) & 7) === 0 ? -10 : 0) + ((v & 15) - 8);
            if (lf > 0) {
              var glow = 0.5 + 0.5 * Math.sin(timeSec * 14 + v);
              r = 165 + glow * 85; g = 62 + glow * 45; b = 18;
              gpix[gy + (x >> 2)] = packRGBA(255, 110, 30, 120);
            } else {
              r = 148 + wg; g = 92 + wg * 0.75; b = 46 + wg * 0.55;
            }
            break;
          case 5: // OIL: dark iridescent amber sheen
            var sheen = Math.sin(timeSec * 2.6 + x * 0.25 + y * 0.1) * 14;
            r = 92 + (v & 31) * 0.8 + sheen;
            g = 62 + (v & 15) * 0.9 + sheen * 0.6;
            b = 22 + (v & 15) * 0.45 + Math.max(0, sheen);
            break;
          case 6: // FIRE: blazing white-gold-orange plasma
            var heat = Math.min(1, lf / 38);
            var flk = ((v + (sim.tick * 7)) & 31) / 31;
            r = 255;
            g = 90 + heat * 140 + flk * 25;
            b = 18 + heat * heat * 165;
            gpix[gy + (x >> 2)] = packRGBA(255, 130, 35, 165);
            break;
          case 7: // STEAM: wispy pale cyan mist
            var stAlpha = Math.max(45, Math.min(170, lf * 0.68));
            r = 195 + (v & 15); g = 232 + (v & 15); b = 248;
            a = stAlpha;
            break;
          case 8: // PLANT: organic emerald vines (brighter when hydrated, glowing when burning!)
            if (lf >= 100) {
              var bG = 0.5 + 0.5 * Math.sin(timeSec * 16 + v);
              r = 215 + bG * 40; g = 75 + bG * 50; b = 20;
              gpix[gy + (x >> 2)] = packRGBA(255, 100, 20, 120);
            } else {
              var moist = Math.min(1, lf / 80);
              var leaf = (v & 31) - 12;
              r = 38 + leaf * 0.5 + moist * 18;
              g = 152 + leaf * 1.1 + moist * 46;
              b = 64 + leaf * 0.5 + moist * 14;
              if ((v & 31) === 31 && moist > 0.4) { r = 242; g = 220; b = 128; } // tiny blossom speck!
            }
            break;
          case 9: // GUNPOWDER: dark charcoal with metallic glint
            var gp = (v & 31) - 14;
            r = 74 + gp; g = 76 + gp; b = 84 + gp;
            if ((v & 63) === 0) { r = 235; g = 196; b = 112; }
            break;
          case 10: // ACID: neon radioactive lime with shimmering bubbles
            var ac = Math.sin(timeSec * 6 + v * 0.1 + y * 0.2) * 18;
            r = 128 + (v & 31) + ac * 0.6;
            g = 242 + (v & 15) * 0.5;
            b = 42 + (v & 15);
            gpix[gy + (x >> 2)] = packRGBA(120, 255, 45, 105);
            break;
          case 11: // LAVA: molten crimson-orange pulse
            var lv = 0.5 + 0.5 * Math.sin(timeSec * 3.1 + x * 0.18 + y * 0.14 + (v & 15) * 0.4);
            r = 250;
            g = 52 + lv * 105 + (v & 15);
            b = 14 + lv * 22;
            gpix[gy + (x >> 2)] = packRGBA(255, 82, 22, 155);
            break;
          case 12: // ICE: frosty cyan crystal with bright facet highlights
            var facet = ((x + y) & 7) === 0 ? 22 : ((v & 31) - 14);
            r = 138 + facet; g = 222 + facet * 0.8; b = 250;
            a = 236;
            break;
        }
        pix[i] = packRGBA(clamp255(r), clamp255(g), clamp255(b), clamp255(a));
      }
    }

    this.simCtx.putImageData(this.imgData, 0, 0);
    this.glowCtx.putImageData(this.glowImg, 0, 0);

    // 2. Render to display canvas
    var ctx = this.ctx;
    var cw = this.canvas.width;
    var ch = this.canvas.height;
    var sx = cw / W;
    var sy = ch / H;

    ctx.save();
    // Subtle dark laboratory backdrop with faint measurement grid
    var bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
    bgGrad.addColorStop(0, '#09101c');
    bgGrad.addColorStop(0.65, '#070b14');
    bgGrad.addColorStop(1, '#05080f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.strokeStyle = 'rgba(110, 170, 230, 0.045)';
    ctx.lineWidth = 1;
    var gridStep = cw / 22;
    ctx.beginPath();
    for (var gx = gridStep; gx < cw; gx += gridStep) {
      ctx.moveTo(gx, 0); ctx.lineTo(gx, ch);
    }
    for (var hy = gridStep; hy < ch; hy += gridStep) {
      ctx.moveTo(0, hy); ctx.lineTo(cw, hy);
    }
    ctx.stroke();

    // Screen shake on gunpowder detonation!
    if (sim.shake > 0.05) {
      ctx.translate(
        (Math.random() - 0.5) * sim.shake * 2.2,
        (Math.random() - 0.5) * sim.shake * 2.2
      );
    }

    // Crisp scaled cellular automata layer
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.simCanvas, 0, 0, cw, ch);

    // Additive elemental bloom glow pass!
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.62;
    ctx.drawImage(this.glowCanvas, 0, 0, cw, ch);
    ctx.globalAlpha = 0.28;
    ctx.drawImage(this.glowCanvas, -cw * 0.015, -ch * 0.015, cw * 1.03, ch * 1.03);
    ctx.globalAlpha = 1;

    // 3. FX Sparks & Blast Shockwaves
    for (var ri = this.rings.length - 1; ri >= 0; ri--) {
      var ring = this.rings[ri];
      ring.r += (ring.maxR - ring.r) * 0.2 + 0.5;
      ring.life -= 0.065;
      if (ring.life <= 0) {
        this.rings.splice(ri, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(ring.x * sx, ring.y * sy, ring.r * sx, 0, Math.PI * 2);
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = ring.life * 0.7;
      ctx.lineWidth = Math.max(1.5, ring.life * 6);
      ctx.stroke();
    }

    for (var pi = this.particles.length - 1; pi >= 0; pi--) {
      var pt = this.particles[pi];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.05;
      pt.life -= 0.025;
      if (pt.life <= 0) {
        this.particles.splice(pi, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x * sx, pt.y * sy, pt.size * sx * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // 4. Target Drop-Zone Guides (animated dashed boxes for tutorial & key puzzles!)
    var puzzle = sim.getCurrentPuzzle();
    if (puzzle && showTutorialZones && puzzle.targetZones && puzzle.targetZones.length > 0) {
      var zoneAlpha = 0.65 + 0.3 * pulse;
      for (var zi = 0; zi < puzzle.targetZones.length; zi++) {
        var tz = puzzle.targetZones[zi];
        var zx = tz.x * sx, zy = tz.y * sy, zw = tz.w * sx, zh = tz.h * sy;
        ctx.save();
        ctx.fillStyle = tz.color;
        ctx.globalAlpha = 0.08 + 0.06 * (pulse * 0.5 + 0.5);
        ctx.fillRect(zx, zy, zw, zh);
        ctx.globalAlpha = zoneAlpha;
        ctx.strokeStyle = tz.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -timeSec * 22;
        ctx.strokeRect(zx, zy, zw, zh);
        ctx.setLineDash([]);
        // Label tag + tiny down arrow
        ctx.font = 'bold ' + Math.max(10, Math.round(cw * 0.0115)) + 'px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#060a12';
        ctx.fillText(tz.label, zx + zw / 2 + 1, zy - 6);
        ctx.fillStyle = tz.color;
        ctx.fillText(tz.label, zx + zw / 2, zy - 7);
        // Bobbing chevron inside target zone
        var arrowY = zy + zh * 0.5 + Math.sin(timeSec * 5.2) * 5;
        ctx.beginPath();
        ctx.moveTo(zx + zw / 2 - 6, arrowY - 3);
        ctx.lineTo(zx + zw / 2, arrowY + 4);
        ctx.lineTo(zx + zw / 2 + 6, arrowY - 3);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Subtle Glass Lab Sheen Reflection
    var sheen = ctx.createLinearGradient(0, 0, cw * 0.65, ch * 0.85);
    sheen.addColorStop(0, 'rgba(180, 225, 255, 0.045)');
    sheen.addColorStop(0.28, 'rgba(180, 225, 255, 0.012)');
    sheen.addColorStop(0.32, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, cw, ch);

    // 6. Brush cursor preview ring
    if (pointer.inside) {
      var cr = Math.max(0.8, brushSize - 0.35) * sx;
      var meta = selectedElem === ERASE_ID ? ERASE_META : ELEM_META[selectedElem - 1];
      ctx.beginPath();
      ctx.arc(pointer.gx * sx, pointer.gy * sy, cr, 0, Math.PI * 2);
      ctx.strokeStyle = meta ? meta.color : '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.85;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  };

  // -------------------------------------------------------------------------
  // UI Controller & Main Loop
  // -------------------------------------------------------------------------
  function qs(id) {
    return document.getElementById(id);
  }

  var ui = {
    brandBtn: qs('brand-btn'),
    modeBadge: qs('mode-badge'),
    prevPuzzleBtn: qs('prev-puzzle-btn'),
    puzzleTitleBtn: qs('puzzle-title-btn'),
    puzzleTitleText: qs('puzzle-title-text'),
    puzzleSubText: qs('puzzle-sub-text'),
    nextPuzzleBtn: qs('next-puzzle-btn'),
    goalHud: qs('goal-hud'),
    goalRingProgress: qs('goal-ring-progress'),
    goalRingPct: qs('goal-ring-pct'),
    goalLabel: qs('goal-label'),
    goalPips: qs('goal-pips'),
    sandboxPresetsBar: qs('sandbox-presets-bar'),
    presetSelectBtn: qs('preset-select-btn'),
    pauseBtn: qs('pause-btn'),
    stepBtn: qs('step-btn'),
    resetBtn: qs('reset-btn'),
    clearBtn: qs('clear-btn'),
    tutorialBtn: qs('tutorial-btn'),
    muteBtn: qs('mute-btn'),
    simCanvas: qs('sim-canvas'),
    tutorialBanner: qs('tutorial-banner'),
    tutorialStepTag: qs('tutorial-step-tag'),
    tutorialText: qs('tutorial-text'),
    tutorialSkipBtn: qs('tutorial-skip-btn'),
    outOfBudgetBanner: qs('out-of-budget-banner'),
    toastBanner: qs('toast-banner'),
    paletteGrid: qs('palette-grid'),
    brushMinusBtn: qs('brush-minus-btn'),
    brushSizeReadout: qs('brush-size-readout'),
    brushSizeDot: qs('brush-size-dot'),
    brushPlusBtn: qs('brush-plus-btn'),
    titleOverlay: qs('title-overlay'),
    playBtn: qs('play-btn'),
    openPuzzlesBtn: qs('open-puzzles-btn'),
    openSandboxBtn: qs('open-sandbox-btn'),
    puzzleSelectOverlay: qs('puzzle-select-overlay'),
    puzzleGrid: qs('puzzle-grid'),
    closePuzzlesBtn: qs('close-puzzles-btn'),
    presetOverlay: qs('preset-overlay'),
    presetGrid: qs('preset-grid'),
    closePresetsBtn: qs('close-presets-btn'),
    victoryOverlay: qs('victory-overlay'),
    victoryTitle: qs('victory-title'),
    victorySubtitle: qs('victory-subtitle'),
    victoryStats: qs('victory-stats'),
    victoryNextBtn: qs('victory-next-btn'),
    victoryRetryBtn: qs('victory-retry-btn'),
    victoryPuzzlesBtn: qs('victory-puzzles-btn'),
    victorySandboxBtn: qs('victory-sandbox-btn')
  };

  var RING_CIRC = 2 * Math.PI * 14.5; // ~91.11

  var sim = new Simulation();
  var audio = new SoundEngine();
  var renderer = new Renderer(ui.simCanvas, sim);

  var state = {
    selectedElem: ELEM.FIRE,
    brushSize: 3,
    paused: false,
    started: false,
    tutorialDismissed: false,
    victoryShown: false,
    toastTimer: 0,
    ambientTimer: 0,
    pointer: { down: false, right: false, inside: false, gx: 110, gy: 62, lastGx: 110, lastGy: 62 },
    paletteBtns: {}
  };

  // Load saved progress safely
  try {
    var saved = localStorage.getItem('sandflow_progress_v1');
    if (saved) {
      var parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') sim.completedPuzzles = parsed;
    }
  } catch (e) {}

  function saveProgress() {
    try {
      localStorage.setItem('sandflow_progress_v1', JSON.stringify(sim.completedPuzzles));
    } catch (e) {}
  }

  function showToast(msg) {
    if (!ui.toastBanner) return;
    ui.toastBanner.textContent = msg;
    ui.toastBanner.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      ui.toastBanner.classList.add('hidden');
    }, 1800);
  }

  // Build bottom palette buttons once
  function buildPalette() {
    if (!ui.paletteGrid) return;
    ui.paletteGrid.innerHTML = '';
    var all = ELEM_META.concat([ERASE_META]);
    for (var i = 0; i < all.length; i++) {
      (function (meta) {
        var btn = document.createElement('button');
        btn.className = 'elem-btn';
        btn.type = 'button';
        btn.title = meta.name + ' (' + meta.key + ') — ' + meta.desc;
        btn.style.setProperty('--el-color', meta.color);
        btn.style.setProperty('--el-bg', meta.bg);
        btn.innerHTML =
          '<span class="elem-swatch"><svg viewBox="0 0 16 16">' + meta.icon + '</svg></span>' +
          '<span class="elem-name">' + meta.short + '</span>' +
          '<span class="elem-budget hidden"></span>';
        btn.addEventListener('click', function () {
          audio.unlock();
          selectElement(meta.id);
        });
        ui.paletteGrid.appendChild(btn);
        state.paletteBtns[meta.id] = {
          btn: btn,
          badge: btn.querySelector('.elem-budget')
        };
      })(all[i]);
    }
  }

  function selectElement(id) {
    if (id !== ERASE_ID && sim.allowedSet && !sim.allowedSet[id]) {
      showToast('Locked in this puzzle');
      return;
    }
    state.selectedElem = id;
    audio.playClick();
    refreshPalette();
  }

  function setBrushSize(sz) {
    state.brushSize = Math.max(1, Math.min(5, sz | 0));
    if (ui.brushSizeReadout) ui.brushSizeReadout.textContent = String(state.brushSize);
    if (ui.brushSizeDot) {
      var px = 5 + state.brushSize * 2.4;
      ui.brushSizeDot.style.width = px + 'px';
      ui.brushSizeDot.style.height = px + 'px';
    }
  }

  function refreshPalette() {
    var puzzle = sim.getCurrentPuzzle();
    var tutElem = (puzzle && puzzle.tutorial && !state.tutorialDismissed && !state.victoryShown)
      ? puzzle.tutorialElem : -1;

    var ids = [];
    for (var i = 0; i < ELEM_META.length; i++) ids.push(ELEM_META[i].id);
    ids.push(ERASE_ID);

    for (var j = 0; j < ids.length; j++) {
      var id = ids[j];
      var ref = state.paletteBtns[id];
      if (!ref) continue;
      var locked = (id !== ERASE_ID && sim.allowedSet && !sim.allowedSet[id]);
      var budget = (sim.budgets && id !== ERASE_ID && Object.prototype.hasOwnProperty.call(sim.budgets, id))
        ? sim.budgets[id] : null;

      ref.btn.classList.toggle('selected', state.selectedElem === id);
      ref.btn.classList.toggle('locked', !!locked);
      ref.btn.classList.toggle('depleted', budget !== null && budget <= 0);
      ref.btn.classList.toggle('tutorial-hint', id === tutElem && state.selectedElem !== tutElem);

      if (budget !== null && !locked) {
        ref.badge.classList.remove('hidden');
        ref.badge.textContent = String(budget);
        ref.badge.classList.toggle('zero', budget <= 0);
      } else {
        ref.badge.classList.add('hidden');
      }
    }
  }

  function refreshHUD() {
    var isPuzzle = sim.mode === 'puzzle';
    var puzzle = sim.getCurrentPuzzle();

    if (ui.goalHud) ui.goalHud.classList.toggle('hidden', !isPuzzle);
    if (ui.sandboxPresetsBar) ui.sandboxPresetsBar.classList.toggle('hidden', isPuzzle);
    if (ui.clearBtn) ui.clearBtn.classList.toggle('hidden', isPuzzle);
    if (ui.prevPuzzleBtn) ui.prevPuzzleBtn.classList.toggle('hidden', !isPuzzle);
    if (ui.nextPuzzleBtn) ui.nextPuzzleBtn.classList.toggle('hidden', !isPuzzle);

    if (isPuzzle && puzzle) {
      if (ui.modeBadge) ui.modeBadge.textContent = 'PUZZLE ' + puzzle.id + '/10';
      if (ui.puzzleTitleText) ui.puzzleTitleText.textContent = puzzle.name;
      if (ui.puzzleSubText) ui.puzzleSubText.textContent = '· ' + puzzle.subtitle;
      if (ui.prevPuzzleBtn) ui.prevPuzzleBtn.disabled = puzzle.id === 1;
      if (ui.nextPuzzleBtn) ui.nextPuzzleBtn.disabled = puzzle.id === PUZZLES.length;

      var showTut = puzzle.tutorial && !state.tutorialDismissed && !state.victoryShown && state.started;
      if (ui.tutorialBanner) ui.tutorialBanner.classList.toggle('hidden', !showTut);
      if (showTut) {
        if (ui.tutorialStepTag) ui.tutorialStepTag.textContent = 'TUTORIAL ' + puzzle.tutorialStep + '/' + puzzle.tutorialTotal;
        if (ui.tutorialText) ui.tutorialText.textContent = puzzle.tutorialText;
      }
    } else {
      var preset = null;
      for (var i = 0; i < PRESETS.length; i++) {
        if (PRESETS[i].id === sim.presetId) preset = PRESETS[i];
      }
      if (ui.modeBadge) ui.modeBadge.textContent = 'SANDBOX';
      if (ui.puzzleTitleText) ui.puzzleTitleText.textContent = preset ? preset.name : 'Free Lab';
      if (ui.puzzleSubText) ui.puzzleSubText.textContent = '· Unlimited';
      if (ui.tutorialBanner) ui.tutorialBanner.classList.add('hidden');
      if (ui.outOfBudgetBanner) ui.outOfBudgetBanner.classList.add('hidden');
    }

    if (ui.pauseBtn) ui.pauseBtn.classList.toggle('active', state.paused);
    if (ui.muteBtn) {
      ui.muteBtn.classList.toggle('active', audio.muted);
      ui.muteBtn.title = audio.muted ? 'Unmute Sound (M)' : 'Mute Sound (M)';
    }
    refreshPalette();
  }

  function updateGoalUI() {
    if (sim.mode !== 'puzzle') return;
    var res = sim.evaluateGoal();
    var pct = Math.max(0, Math.min(100, res.pct | 0));
    if (ui.goalRingPct) ui.goalRingPct.textContent = pct + '%';
    if (ui.goalRingProgress) {
      ui.goalRingProgress.style.strokeDashoffset = String(RING_CIRC * (1 - pct / 100));
      ui.goalRingProgress.style.stroke = res.solved ? '#96f73e' : (pct >= 60 ? '#ffd46a' : '#59d0ff');
    }
    if (ui.goalLabel) ui.goalLabel.textContent = res.label;
    if (ui.goalPips) {
      var html = '';
      for (var i = 0; i < res.pips.length; i++) {
        var pip = res.pips[i];
        html += '<span class="goal-pip' + (pip.done ? ' done' : '') + '">' + pip.text + '</span>';
      }
      ui.goalPips.innerHTML = html;
    }

    if (ui.outOfBudgetBanner) {
      ui.outOfBudgetBanner.classList.toggle('hidden', res.solved || sim.hasAnyBudgetLeft() || state.victoryShown);
    }

    if (res.solved && !state.victoryShown && state.started) {
      triggerVictory();
    }
  }

  function triggerVictory() {
    state.victoryShown = true;
    var puzzle = sim.getCurrentPuzzle();
    if (!puzzle) return;
    sim.completedPuzzles[puzzle.id] = true;
    saveProgress();
    audio.playVictory();
    renderer.spawnCelebration();

    if (ui.victoryTitle) ui.victoryTitle.textContent = puzzle.name;
    if (ui.victorySubtitle) {
      ui.victorySubtitle.textContent =
        puzzle.id === PUZZLES.length
          ? 'You mastered all 10 Alchemy Puzzles!'
          : 'Contraption solved — elemental equilibrium reached.';
    }
    if (ui.victoryStats) {
      var st = sim.stats;
      var items = [];
      if (st.woodBurned + st.oilBurned > 0) items.push([st.woodBurned + st.oilBurned, 'Burned']);
      if (st.stoneForged > 0) items.push([st.stoneForged, 'Stone Forged']);
      if (st.steamCreated > 0) items.push([st.steamCreated, 'Steam']);
      if (st.iceMelted > 0) items.push([st.iceMelted, 'Ice Thawed']);
      if (st.acidDissolved > 0) items.push([st.acidDissolved, 'Dissolved']);
      if (st.powderDetonated > 0) items.push([st.powderDetonated, 'Blasted']);
      if (sim.counts[ELEM.PLANT] > 0) items.push([sim.counts[ELEM.PLANT], 'Plants']);
      if (items.length === 0) items.push(['100%', 'Goal']);
      var html = '';
      for (var i = 0; i < Math.min(4, items.length); i++) {
        html += '<div class="stat-chip"><span class="stat-val">' + items[i][0] + '</span><span class="stat-lbl">' + items[i][1] + '</span></div>';
      }
      ui.victoryStats.innerHTML = html;
    }
    if (ui.victoryNextBtn) {
      ui.victoryNextBtn.textContent = puzzle.id === PUZZLES.length ? 'Enter Sandbox' : 'Next Puzzle';
    }
    if (ui.victoryOverlay) ui.victoryOverlay.classList.remove('hidden');
    refreshHUD();
  }

  function startPuzzle(idx, keepTutorial) {
    state.started = true;
    state.paused = false;
    state.victoryShown = false;
    if (!keepTutorial) state.tutorialDismissed = false;
    if (ui.titleOverlay) ui.titleOverlay.classList.add('hidden');
    if (ui.puzzleSelectOverlay) ui.puzzleSelectOverlay.classList.add('hidden');
    if (ui.presetOverlay) ui.presetOverlay.classList.add('hidden');
    if (ui.victoryOverlay) ui.victoryOverlay.classList.add('hidden');
    var p = sim.loadPuzzle(idx);
    // Select first allowed element automatically
    var firstKey = Object.keys(p.budgets)[0];
    state.selectedElem = p.tutorialElem || (firstKey ? parseInt(firstKey, 10) : ELEM.FIRE);
    renderer.particles.length = 0;
    renderer.rings.length = 0;
    refreshHUD();
    updateGoalUI();
  }

  function startSandbox(presetId) {
    state.started = true;
    state.paused = false;
    state.victoryShown = false;
    if (ui.titleOverlay) ui.titleOverlay.classList.add('hidden');
    if (ui.puzzleSelectOverlay) ui.puzzleSelectOverlay.classList.add('hidden');
    if (ui.presetOverlay) ui.presetOverlay.classList.add('hidden');
    if (ui.victoryOverlay) ui.victoryOverlay.classList.add('hidden');
    sim.loadPreset(presetId || 'volcano');
    renderer.particles.length = 0;
    renderer.rings.length = 0;
    refreshHUD();
    showToast('Sandbox Lab · All 12 elements unlocked');
  }

  function buildPuzzleModal() {
    if (!ui.puzzleGrid) return;
    ui.puzzleGrid.innerHTML = '';
    for (var i = 0; i < PUZZLES.length; i++) {
      (function (idx, p) {
        var btn = document.createElement('button');
        var done = !!sim.completedPuzzles[p.id];
        var cur = sim.mode === 'puzzle' && sim.puzzleIndex === idx;
        btn.className = 'puzzle-tile' + (done ? ' completed' : '') + (cur ? ' current' : '');
        btn.innerHTML =
          '<div class="tile-top"><span>#' + p.id + '</span>' +
          (done ? '<span class="tile-tag done-tag">SOLVED</span>' :
            (p.tutorial ? '<span class="tile-tag">TUTORIAL</span>' : '')) +
          '</div>' +
          '<div class="tile-name">' + p.name + '</div>' +
          '<div class="tile-goal">' + p.goalText + '</div>';
        btn.addEventListener('click', function () {
          audio.unlock();
          audio.playClick();
          startPuzzle(idx, true);
        });
        ui.puzzleGrid.appendChild(btn);
      })(i, PUZZLES[i]);
    }
  }

  function buildPresetModal() {
    if (!ui.presetGrid) return;
    ui.presetGrid.innerHTML = '';
    for (var i = 0; i < PRESETS.length; i++) {
      (function (pr) {
        var btn = document.createElement('button');
        btn.className = 'preset-tile';
        btn.innerHTML =
          '<div class="tile-name">' + pr.name + '</div>' +
          '<div class="tile-goal">' + pr.desc + '</div>';
        btn.addEventListener('click', function () {
          audio.unlock();
          audio.playClick();
          startSandbox(pr.id);
        });
        ui.presetGrid.appendChild(btn);
      })(PRESETS[i]);
    }
  }

  function pointerToGrid(ev) {
    var rect = ui.simCanvas.getBoundingClientRect();
    var gx = Math.floor(((ev.clientX - rect.left) / rect.width) * W);
    var gy = Math.floor(((ev.clientY - rect.top) / rect.height) * H);
    return {
      gx: Math.max(0, Math.min(W - 1, gx)),
      gy: Math.max(0, Math.min(H - 1, gy))
    };
  }

  function applyPaintStroke(fromGx, fromGy, toGx, toGy, isErase) {
    if (!state.started) return;
    var elem = isErase ? ERASE_ID : state.selectedElem;
    var count = sim.paintLine(fromGx, fromGy, toGx, toGy, state.brushSize, elem);
    if (count > 0) {
      audio.playPour(elem);
      if (sim.mode === 'puzzle') refreshPalette();
    }
  }

  function bindEvents() {
    if (ui.playBtn) ui.playBtn.addEventListener('click', function () {
      audio.unlock();
      audio.playClick();
      startPuzzle(0, false);
    });
    if (ui.openPuzzlesBtn) ui.openPuzzlesBtn.addEventListener('click', function () {
      audio.unlock(); audio.playClick();
      buildPuzzleModal();
      ui.puzzleSelectOverlay.classList.remove('hidden');
    });
    if (ui.openSandboxBtn) ui.openSandboxBtn.addEventListener('click', function () {
      audio.unlock(); audio.playClick();
      startSandbox('volcano');
    });
    if (ui.brandBtn) ui.brandBtn.addEventListener('click', function () {
      audio.unlock(); audio.playClick();
      state.started = false;
      state.victoryShown = false;
      ui.victoryOverlay.classList.add('hidden');
      ui.puzzleSelectOverlay.classList.add('hidden');
      ui.presetOverlay.classList.add('hidden');
      ui.titleOverlay.classList.remove('hidden');
      sim.loadPreset('title');
      refreshHUD();
    });
    if (ui.puzzleTitleBtn) ui.puzzleTitleBtn.addEventListener('click', function () {
      audio.unlock(); audio.playClick();
      if (sim.mode === 'puzzle') {
        buildPuzzleModal();
        ui.puzzleSelectOverlay.classList.remove('hidden');
      } else {
        buildPresetModal();
        ui.presetOverlay.classList.remove('hidden');
      }
    });
    if (ui.presetSelectBtn) ui.presetSelectBtn.addEventListener('click', function () {
      audio.unlock(); audio.playClick();
      buildPresetModal();
      ui.presetOverlay.classList.remove('hidden');
    });
    if (ui.closePuzzlesBtn) ui.closePuzzlesBtn.addEventListener('click', function () {
      ui.puzzleSelectOverlay.classList.add('hidden');
    });
    if (ui.closePresetsBtn) ui.closePresetsBtn.addEventListener('click', function () {
      ui.presetOverlay.classList.add('hidden');
    });
    if (ui.prevPuzzleBtn) ui.prevPuzzleBtn.addEventListener('click', function () {
      if (sim.mode === 'puzzle' && sim.puzzleIndex > 0) startPuzzle(sim.puzzleIndex - 1, true);
    });
    if (ui.nextPuzzleBtn) ui.nextPuzzleBtn.addEventListener('click', function () {
      if (sim.mode === 'puzzle' && sim.puzzleIndex < PUZZLES.length - 1) startPuzzle(sim.puzzleIndex + 1, true);
    });
    if (ui.pauseBtn) ui.pauseBtn.addEventListener('click', function () {
      state.paused = !state.paused;
      audio.playClick();
      refreshHUD();
    });
    if (ui.stepBtn) ui.stepBtn.addEventListener('click', function () {
      state.paused = true;
      sim.step();
      renderer.addFxEvents(sim.drainFx(), audio);
      updateGoalUI();
      refreshHUD();
    });
    if (ui.resetBtn) ui.resetBtn.addEventListener('click', function () {
      audio.playClick();
      if (sim.mode === 'puzzle') startPuzzle(sim.puzzleIndex, true);
      else startSandbox(sim.presetId);
    });
    if (ui.clearBtn) ui.clearBtn.addEventListener('click', function () {
      if (sim.mode !== 'puzzle') {
        audio.playClick();
        sim.clear();
        renderer.particles.length = 0;
        renderer.rings.length = 0;
        showToast('Canvas cleared');
      }
    });
    if (ui.tutorialBtn) ui.tutorialBtn.addEventListener('click', function () {
      audio.unlock(); audio.playClick();
      state.tutorialDismissed = false;
      startPuzzle(0, false);
    });
    if (ui.tutorialSkipBtn) ui.tutorialSkipBtn.addEventListener('click', function () {
      audio.playClick();
      state.tutorialDismissed = true;
      buildPuzzleModal();
      ui.puzzleSelectOverlay.classList.remove('hidden');
      refreshHUD();
    });
    if (ui.muteBtn) ui.muteBtn.addEventListener('click', function () {
      audio.unlock();
      audio.setMuted(!audio.muted);
      refreshHUD();
    });
    if (ui.brushMinusBtn) ui.brushMinusBtn.addEventListener('click', function () {
      setBrushSize(state.brushSize - 1);
    });
    if (ui.brushPlusBtn) ui.brushPlusBtn.addEventListener('click', function () {
      setBrushSize(state.brushSize + 1);
    });
    if (ui.victoryNextBtn) ui.victoryNextBtn.addEventListener('click', function () {
      audio.playClick();
      if (sim.puzzleIndex < PUZZLES.length - 1) startPuzzle(sim.puzzleIndex + 1, false);
      else startSandbox('volcano');
    });
    if (ui.victoryRetryBtn) ui.victoryRetryBtn.addEventListener('click', function () {
      audio.playClick();
      startPuzzle(sim.puzzleIndex, true);
    });
    if (ui.victoryPuzzlesBtn) ui.victoryPuzzlesBtn.addEventListener('click', function () {
      audio.playClick();
      ui.victoryOverlay.classList.add('hidden');
      buildPuzzleModal();
      ui.puzzleSelectOverlay.classList.remove('hidden');
    });
    if (ui.victorySandboxBtn) ui.victorySandboxBtn.addEventListener('click', function () {
      audio.playClick();
      startSandbox('terrarium');
    });

    // Canvas pointer controls (smooth Bresenham interpolation + right-click erase)
    ui.simCanvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    ui.simCanvas.addEventListener('pointerdown', function (e) {
      if (!state.started) return;
      audio.unlock();
      var pos = pointerToGrid(e);
      state.pointer.down = true;
      state.pointer.right = e.button === 2;
      state.pointer.inside = true;
      state.pointer.gx = state.pointer.lastGx = pos.gx;
      state.pointer.gy = state.pointer.lastGy = pos.gy;
      if (ui.simCanvas.setPointerCapture) {
        try { ui.simCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      applyPaintStroke(pos.gx, pos.gy, pos.gx, pos.gy, state.pointer.right);
    });
    ui.simCanvas.addEventListener('pointermove', function (e) {
      var pos = pointerToGrid(e);
      state.pointer.inside = true;
      state.pointer.gx = pos.gx;
      state.pointer.gy = pos.gy;
      if (state.pointer.down) {
        applyPaintStroke(state.pointer.lastGx, state.pointer.lastGy, pos.gx, pos.gy, state.pointer.right);
        state.pointer.lastGx = pos.gx;
        state.pointer.lastGy = pos.gy;
      }
    });
    ui.simCanvas.addEventListener('pointerup', function () {
      state.pointer.down = false;
      state.pointer.right = false;
    });
    ui.simCanvas.addEventListener('pointerleave', function () {
      state.pointer.inside = false;
      state.pointer.down = false;
    });
    ui.simCanvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      setBrushSize(state.brushSize + (e.deltaY < 0 ? 1 : -1));
    }, { passive: false });

    // Keyboard shortcuts
    window.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key;
      if (k === ' ') {
        e.preventDefault();
        if (state.started) {
          state.paused = !state.paused;
          refreshHUD();
        }
      } else if (k === '[') {
        setBrushSize(state.brushSize - 1);
      } else if (k === ']') {
        setBrushSize(state.brushSize + 1);
      } else if (k === 'r' || k === 'R') {
        if (state.started) {
          if (sim.mode === 'puzzle') startPuzzle(sim.puzzleIndex, true);
          else startSandbox(sim.presetId);
        }
      } else if (k === 'c' || k === 'C') {
        if (state.started && sim.mode === 'sandbox') {
          sim.clear();
          showToast('Canvas cleared');
        }
      } else if (k === 's' || k === 'S') {
        if (state.started) {
          state.paused = true;
          sim.step();
          renderer.addFxEvents(sim.drainFx(), audio);
          updateGoalUI();
          refreshHUD();
        }
      } else if (k === 'm' || k === 'M') {
        audio.unlock();
        audio.setMuted(!audio.muted);
        refreshHUD();
      } else if (k === 'e' || k === 'E') {
        selectElement(ERASE_ID);
      } else if (k === '?') {
        state.tutorialDismissed = false;
        startPuzzle(0, false);
      } else if (k === 'Escape') {
        ui.puzzleSelectOverlay.classList.add('hidden');
        ui.presetOverlay.classList.add('hidden');
      } else {
        for (var i = 0; i < ELEM_META.length; i++) {
          if (ELEM_META[i].key === k) {
            selectElement(ELEM_META[i].id);
            break;
          }
        }
      }
    });
  }

  // Keep canvas internal pixel resolution crisp
  function handleResize() {
    var rect = ui.simCanvas.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var targetW = Math.round(rect.width * dpr);
    var targetH = Math.round(rect.height * dpr);
    if (ui.simCanvas.width !== targetW || ui.simCanvas.height !== targetH) {
      ui.simCanvas.width = targetW;
      ui.simCanvas.height = targetH;
    }
  }

  // Main silky 60fps loop
  var lastFrame = 0;
  var hudCounter = 0;
  function frame(now) {
    var dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;

    // Gentle live droplets on the title screen backdrop!
    if (!state.started) {
      state.ambientTimer += dt;
      if (state.ambientTimer > 0.09) {
        state.ambientTimer = 0;
        sim.paintCircle(50, 18, 2, ELEM.SAND, { ignoreBudget: true });
        if (sim.tick % 4 === 0) sim.paintCircle(148, 34, 2, ELEM.WATER, { ignoreBudget: true });
        if (sim.tick % 6 === 0) sim.paintCircle(110, 96, 1, ELEM.FIRE, { ignoreBudget: true });
      }
    }

    // Continuous paint stream when holding pointer stationary
    if (state.started && state.pointer.down) {
      applyPaintStroke(state.pointer.gx, state.pointer.gy, state.pointer.gx, state.pointer.gy, state.pointer.right);
    }

    if (!state.paused) {
      sim.step();
      renderer.addFxEvents(sim.drainFx(), state.started ? audio : null);
    }

    hudCounter++;
    if (state.started && sim.mode === 'puzzle' && hudCounter % 5 === 0) {
      updateGoalUI();
    }

    var showTutZones = state.started && sim.mode === 'puzzle' && !state.victoryShown &&
      (!sim.getCurrentPuzzle().tutorial || !state.tutorialDismissed);
    renderer.drawFrame(now / 1000, state.pointer, state.selectedElem, state.brushSize, showTutZones);

    requestAnimationFrame(frame);
  }

  // Boot!
  buildPalette();
  setBrushSize(3);
  bindEvents();
  window.addEventListener('resize', handleResize);
  sim.loadPreset('title');
  refreshHUD();
  handleResize();
  requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : this);
