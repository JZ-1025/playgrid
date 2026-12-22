(function (global) {
  'use strict';

  // =========================================================================
  // CONSTANTS & PALETTE
  // =========================================================================
  var W = 1280;
  var H = 720;
  var BORDER = 40;

  var MONK_R = 17;
  var EXIT_R = 32;
  var RELIC_R = 18;
  var GRAVITY = 235;
  var AIR_ACCEL = 580;
  var AIR_SOFT_CAP = 320;
  var MAX_SPEED = 780;
  var RESPAWN_TIME = 0.35;

  var COLORS = {
    bg: '#0a1014',
    bgMid: '#101b22',
    stone: '#16242c',
    stoneDark: '#0e181e',
    stoneRim: '#32515f',
    copper: '#d89660',
    copperLight: '#f3c193',
    copperDark: '#6e4526',
    N: '#2ef2a3',
    NCore: '#c8ffea',
    NDeep: '#0d694a',
    S: '#ff7a45',
    SCore: '#ffe0cf',
    SDeep: '#8c3114',
    hazard: '#ff3b5c',
    hazardCore: '#ffc4cf',
    hazardBase: '#28131a',
    relic: '#49f7b5',
    relicCore: '#e8fff6',
    exitGold: '#f2c777'
  };

  var STORAGE_KEY = 'magnetic_monks_save_v1';

  // =========================================================================
  // UTILITY MATH
  // =========================================================================
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hypot(dx, dy) {
    return Math.sqrt(dx * dx + dy * dy);
  }

  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return { x: x1, y: y1, t: 0 };
    var t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return { x: x1 + dx * t, y: y1 + dy * t, t: t };
  }

  function circleIntersectsRect(cx, cy, r, rect) {
    var closestX = clamp(cx, rect.x, rect.x + rect.w);
    var closestY = clamp(cy, rect.y, rect.y + rect.h);
    var dx = cx - closestX;
    var dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function shrinkHazardRect(h) {
    var pad = 4;
    var rx = h.x + (h.dir === 'right' ? 0 : pad);
    var ry = h.y + (h.dir === 'down' ? 0 : pad);
    var rw = Math.max(4, h.w - (h.dir === 'left' || h.dir === 'right' ? pad : pad * 2));
    var rh = Math.max(4, h.h - (h.dir === 'up' || h.dir === 'down' ? pad : pad * 2));
    return { x: rx, y: ry, w: rw, h: rh };
  }

  // =========================================================================
  // 12 HANDCRAFTED SANCTUARY CHAMBERS
  // =========================================================================
  var CHAMBERS = [
    // -----------------------------------------------------------------------
    // CHAMBER 1: Push & Pull (Guided Tutorial I)
    // -----------------------------------------------------------------------
    {
      id: 1,
      name: 'Push & Pull',
      tag: 'Guided Tutorial I',
      tutorial: 'chamber1',
      startPolarity: 'N',
      spawn: { x: 165, y: 455 },
      exit: { x: 1120, y: 410 },
      relic: { x: 790, y: 235 },
      solids: [
        { x: 40, y: 490, w: 300, h: 190 },
        { x: 920, y: 465, w: 320, h: 215 }
      ],
      hazards: [
        { x: 340, y: 650, w: 580, h: 30, dir: 'up' }
      ],
      gates: [],
      magnets: [
        { id: 'c1_main', type: 'pole', x: 620, y: 325, polarity: 'N', r: 28, range: 430, strength: 1620 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 2: Ceiling Glide (Guided Tutorial II)
    // -----------------------------------------------------------------------
    {
      id: 2,
      name: 'Ceiling Glide',
      tag: 'Guided Tutorial II',
      tutorial: 'chamber2',
      startPolarity: 'N',
      spawn: { x: 135, y: 390 },
      exit: { x: 1140, y: 370 },
      relic: { x: 640, y: 315 },
      solids: [
        { x: 40, y: 425, w: 200, h: 255 },
        { x: 1030, y: 425, w: 210, h: 255 },
        { x: 40, y: 40, w: 1200, h: 115 }
      ],
      hazards: [
        { x: 240, y: 650, w: 790, h: 30, dir: 'up' }
      ],
      gates: [],
      magnets: [
        { id: 'c2_r1', type: 'rail', x1: 235, y1: 159, x2: 465, y2: 159, dir: 'down', polarity: 'N', range: 365, strength: 1560 },
        { id: 'c2_r2', type: 'rail', x1: 525, y1: 159, x2: 755, y2: 159, dir: 'down', polarity: 'S', range: 365, strength: 1560 },
        { id: 'c2_r3', type: 'rail', x1: 815, y1: 159, x2: 990, y2: 159, dir: 'down', polarity: 'N', range: 365, strength: 1560 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 3: Jade Chimney (Vertical Repulsion Elevator)
    // -----------------------------------------------------------------------
    {
      id: 3,
      name: 'Jade Chimney',
      tag: 'Repulsion Shaft',
      startPolarity: 'S',
      spawn: { x: 130, y: 585 },
      exit: { x: 1120, y: 185 },
      relic: { x: 135, y: 195 },
      solids: [
        { x: 40, y: 620, w: 460, h: 60 },
        { x: 740, y: 240, w: 500, h: 440 },
        { x: 40, y: 250, w: 225, h: 36 }
      ],
      hazards: [
        { x: 500, y: 650, w: 240, h: 30, dir: 'up' },
        { x: 70, y: 286, w: 165, h: 22, dir: 'down' },
        { x: 716, y: 450, w: 24, h: 145, dir: 'left' }
      ],
      gates: [],
      magnets: [
        { type: 'rail', x1: 270, y1: 616, x2: 470, y2: 616, dir: 'up', polarity: 'N', range: 320, strength: 1780 },
        { type: 'pole', x: 325, y: 430, polarity: 'S', r: 24, range: 320, strength: 1580 },
        { type: 'pole', x: 675, y: 315, polarity: 'N', r: 24, range: 330, strength: 1620 },
        { type: 'pole', x: 830, y: 120, polarity: 'S', r: 22, range: 290, strength: 1480 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 4: Twin Slingshot (Dual-Pole Orbital Slingshots)
    // -----------------------------------------------------------------------
    {
      id: 4,
      name: 'Twin Slingshot',
      tag: 'Dual-Pole Slingshot',
      startPolarity: 'N',
      spawn: { x: 125, y: 392 },
      exit: { x: 1140, y: 265 },
      relic: { x: 640, y: 200 },
      solids: [
        { x: 40, y: 430, w: 190, h: 250 },
        { x: 1030, y: 320, w: 210, h: 360 },
        { x: 595, y: 250, w: 90, h: 220 }
      ],
      hazards: [
        { x: 230, y: 650, w: 800, h: 30, dir: 'up' },
        { x: 573, y: 272, w: 22, h: 176, dir: 'left' },
        { x: 685, y: 272, w: 22, h: 176, dir: 'right' }
      ],
      gates: [],
      magnets: [
        { type: 'pole', x: 415, y: 425, polarity: 'N', r: 28, range: 355, strength: 1660 },
        { type: 'pole', x: 640, y: 115, polarity: 'S', r: 24, range: 320, strength: 1540 },
        { type: 'pole', x: 865, y: 345, polarity: 'S', r: 28, range: 355, strength: 1660 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 5: Veil of Polarity (Polarity-Locked Phase Gates)
    // -----------------------------------------------------------------------
    {
      id: 5,
      name: 'Veil of Polarity',
      tag: 'Phase Gates',
      startPolarity: 'N',
      spawn: { x: 120, y: 492 },
      exit: { x: 1135, y: 390 },
      relic: { x: 620, y: 205 },
      solids: [
        { x: 40, y: 530, w: 230, h: 150 },
        { x: 390, y: 40, w: 36, h: 290 },
        { x: 390, y: 530, w: 36, h: 150 },
        { x: 530, y: 470, w: 180, h: 210 },
        { x: 820, y: 40, w: 36, h: 230 },
        { x: 820, y: 470, w: 36, h: 210 },
        { x: 990, y: 445, w: 250, h: 235 }
      ],
      hazards: [
        { x: 270, y: 650, w: 120, h: 30, dir: 'up' },
        { x: 426, y: 650, w: 104, h: 30, dir: 'up' },
        { x: 710, y: 650, w: 110, h: 30, dir: 'up' },
        { x: 856, y: 650, w: 134, h: 30, dir: 'up' }
      ],
      gates: [
        { x: 396, y: 330, w: 24, h: 200, allow: 'N' },
        { x: 826, y: 270, w: 24, h: 200, allow: 'S' }
      ],
      magnets: [
        { type: 'pole', x: 515, y: 375, polarity: 'S', r: 24, range: 355, strength: 1640 },
        { type: 'pole', x: 620, y: 118, polarity: 'N', r: 20, range: 275, strength: 1450 },
        { type: 'pole', x: 925, y: 345, polarity: 'N', r: 24, range: 375, strength: 1680 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 6: The Bronze Ferry (Track-Moving Poles)
    // -----------------------------------------------------------------------
    {
      id: 6,
      name: 'The Bronze Ferry',
      tag: 'Moving Track Poles',
      startPolarity: 'N',
      spawn: { x: 120, y: 412 },
      exit: { x: 1150, y: 395 },
      relic: { x: 640, y: 370 },
      solids: [
        { x: 40, y: 450, w: 185, h: 230 },
        { x: 1055, y: 450, w: 185, h: 230 },
        { x: 595, y: 40, w: 90, h: 235 },
        { x: 595, y: 465, w: 90, h: 215 }
      ],
      hazards: [
        { x: 225, y: 650, w: 370, h: 30, dir: 'up' },
        { x: 685, y: 650, w: 370, h: 30, dir: 'up' },
        { x: 330, y: 40, w: 180, h: 24, dir: 'down' },
        { x: 770, y: 40, w: 180, h: 24, dir: 'down' }
      ],
      gates: [],
      magnets: [
        { type: 'mover', x1: 275, y1: 315, x2: 535, y2: 315, speed: 1.05, phase: 0, polarity: 'N', r: 25, range: 330, strength: 1680 },
        { type: 'mover', x1: 745, y1: 315, x2: 1005, y2: 315, speed: 1.05, phase: Math.PI, polarity: 'S', r: 25, range: 330, strength: 1680 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 7: Temple Pendulum (Swinging Magnetic Pendulums)
    // -----------------------------------------------------------------------
    {
      id: 7,
      name: 'Temple Pendulum',
      tag: 'Magnetic Pendulums',
      startPolarity: 'N',
      spawn: { x: 120, y: 432 },
      exit: { x: 1140, y: 295 },
      relic: { x: 635, y: 215 },
      solids: [
        { x: 40, y: 470, w: 185, h: 210 },
        { x: 1030, y: 350, w: 210, h: 330 },
        { x: 605, y: 525, w: 70, h: 155 }
      ],
      hazards: [
        { x: 225, y: 650, w: 380, h: 30, dir: 'up' },
        { x: 675, y: 650, w: 355, h: 30, dir: 'up' },
        { x: 605, y: 501, w: 70, h: 24, dir: 'up' }
      ],
      gates: [],
      magnets: [
        { type: 'pendulum', px: 430, py: 78, length: 280, amp: 0.52, speed: 1.25, phase: 0, polarity: 'N', r: 26, range: 335, strength: 1680 },
        { type: 'pendulum', px: 830, py: 78, length: 270, amp: 0.52, speed: 1.25, phase: Math.PI * 0.85, polarity: 'S', r: 26, range: 335, strength: 1700 },
        { type: 'pole', x: 1015, y: 170, polarity: 'N', r: 20, range: 265, strength: 1380 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 8: The Repulsion Wells (Floor Catapult Chain)
    // -----------------------------------------------------------------------
    {
      id: 8,
      name: 'The Repulsion Wells',
      tag: 'Catapult Chain',
      startPolarity: 'S',
      spawn: { x: 112, y: 392 },
      exit: { x: 1145, y: 285 },
      relic: { x: 714, y: 208 },
      solids: [
        { x: 40, y: 430, w: 150, h: 250 },
        { x: 190, y: 590, w: 210, h: 90 },
        { x: 400, y: 360, w: 56, h: 320 },
        { x: 456, y: 590, w: 230, h: 90 },
        { x: 686, y: 300, w: 56, h: 380 },
        { x: 742, y: 590, w: 230, h: 90 },
        { x: 1050, y: 340, w: 190, h: 340 }
      ],
      hazards: [
        { x: 400, y: 338, w: 56, h: 22, dir: 'up' },
        { x: 686, y: 278, w: 56, h: 22, dir: 'up' },
        { x: 972, y: 650, w: 78, h: 30, dir: 'up' }
      ],
      gates: [],
      magnets: [
        { type: 'rail', x1: 215, y1: 586, x2: 375, y2: 586, dir: 'up', polarity: 'N', range: 330, strength: 1860 },
        { type: 'rail', x1: 480, y1: 586, x2: 660, y2: 586, dir: 'up', polarity: 'S', range: 345, strength: 1920 },
        { type: 'rail', x1: 765, y1: 586, x2: 945, y2: 586, dir: 'up', polarity: 'N', range: 335, strength: 1860 },
        { type: 'pole', x: 428, y: 150, polarity: 'S', r: 20, range: 265, strength: 1320 },
        { type: 'pole', x: 714, y: 118, polarity: 'N', r: 20, range: 265, strength: 1340 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 9: Phase Gauntlet (Serpentine Two-Story Gates)
    // -----------------------------------------------------------------------
    {
      id: 9,
      name: 'Phase Gauntlet',
      tag: 'Serpentine Gates',
      startPolarity: 'N',
      spawn: { x: 115, y: 272 },
      exit: { x: 135, y: 560 },
      relic: { x: 1165, y: 145 },
      solids: [
        { x: 40, y: 310, w: 960, h: 40 },
        { x: 40, y: 615, w: 230, h: 65 },
        { x: 1015, y: 615, w: 225, h: 65 }
      ],
      hazards: [
        { x: 295, y: 288, w: 675, h: 22, dir: 'up' },
        { x: 270, y: 650, w: 745, h: 30, dir: 'up' }
      ],
      gates: [
        { x: 404, y: 40, w: 22, h: 248, allow: 'N' },
        { x: 724, y: 40, w: 22, h: 248, allow: 'S' },
        { x: 564, y: 350, w: 22, h: 300, allow: 'N' }
      ],
      magnets: [
        { type: 'rail', x1: 155, y1: 48, x2: 530, y2: 48, dir: 'down', polarity: 'S', range: 315, strength: 1580 },
        { type: 'rail', x1: 580, y1: 48, x2: 945, y2: 48, dir: 'down', polarity: 'N', range: 315, strength: 1580 },
        { type: 'rail', x1: 630, y1: 354, x2: 1030, y2: 354, dir: 'down', polarity: 'N', range: 335, strength: 1620 },
        { type: 'rail', x1: 225, y1: 354, x2: 530, y2: 354, dir: 'down', polarity: 'S', range: 335, strength: 1620 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 10: Clockwork Orbit (Vertical Track Elevators)
    // -----------------------------------------------------------------------
    {
      id: 10,
      name: 'Clockwork Orbit',
      tag: 'Elevator Tracks',
      startPolarity: 'N',
      spawn: { x: 120, y: 562 },
      exit: { x: 1145, y: 205 },
      relic: { x: 540, y: 545 },
      solids: [
        { x: 40, y: 600, w: 180, h: 80 },
        { x: 1055, y: 260, w: 185, h: 420 },
        { x: 585, y: 270, w: 110, h: 190 }
      ],
      hazards: [
        { x: 220, y: 650, w: 835, h: 30, dir: 'up' },
        { x: 563, y: 290, w: 22, h: 150, dir: 'left' },
        { x: 695, y: 290, w: 22, h: 150, dir: 'right' }
      ],
      gates: [
        { x: 628, y: 40, w: 24, h: 230, allow: 'N' },
        { x: 628, y: 460, w: 24, h: 190, allow: 'S' }
      ],
      magnets: [
        { type: 'mover', x1: 385, y1: 165, x2: 385, y2: 525, speed: 1.1, phase: 0, polarity: 'N', r: 26, range: 325, strength: 1680 },
        { type: 'mover', x1: 880, y1: 165, x2: 880, y2: 525, speed: 1.1, phase: Math.PI, polarity: 'S', r: 26, range: 325, strength: 1680 },
        { type: 'pole', x: 755, y: 155, polarity: 'S', r: 22, range: 295, strength: 1520 },
        { type: 'pole', x: 745, y: 545, polarity: 'N', r: 20, range: 270, strength: 1480 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 11: Monk's Crucible (Pendulum + Gates + Rails)
    // -----------------------------------------------------------------------
    {
      id: 11,
      name: "Monk's Crucible",
      tag: 'Combo Mastery',
      startPolarity: 'N',
      spawn: { x: 108, y: 542 },
      exit: { x: 1145, y: 315 },
      relic: { x: 660, y: 155 },
      solids: [
        { x: 40, y: 580, w: 280, h: 100 },
        { x: 320, y: 450, w: 32, h: 230 },
        { x: 320, y: 40, w: 32, h: 190 },
        { x: 960, y: 40, w: 32, h: 115 },
        { x: 960, y: 370, w: 280, h: 310 },
        { x: 625, y: 515, w: 50, h: 165 }
      ],
      hazards: [
        { x: 352, y: 650, w: 273, h: 30, dir: 'up' },
        { x: 675, y: 650, w: 285, h: 30, dir: 'up' },
        { x: 625, y: 493, w: 50, h: 22, dir: 'up' }
      ],
      gates: [
        { x: 325, y: 230, w: 22, h: 220, allow: 'S' },
        { x: 965, y: 155, w: 22, h: 215, allow: 'N' }
      ],
      magnets: [
        { type: 'rail', x1: 155, y1: 576, x2: 305, y2: 576, dir: 'up', polarity: 'S', range: 315, strength: 1860 },
        { type: 'pendulum', px: 560, py: 78, length: 265, amp: 0.56, speed: 1.3, phase: 0.3, polarity: 'N', r: 26, range: 345, strength: 1720 },
        { type: 'rail', x1: 710, y1: 105, x2: 945, y2: 105, dir: 'down', polarity: 'S', range: 325, strength: 1720 },
        { type: 'pole', x: 1055, y: 235, polarity: 'S', r: 20, range: 265, strength: 1380 }
      ]
    },

    // -----------------------------------------------------------------------
    // CHAMBER 12: Grand Sanctuary (The Finale)
    // -----------------------------------------------------------------------
    {
      id: 12,
      name: 'Grand Sanctuary',
      tag: 'The Finale',
      startPolarity: 'S',
      spawn: { x: 105, y: 557 },
      exit: { x: 1150, y: 185 },
      relic: { x: 755, y: 115 },
      solids: [
        { x: 40, y: 595, w: 240, h: 85 },
        { x: 280, y: 450, w: 30, h: 230 },
        { x: 280, y: 40, w: 30, h: 195 },
        { x: 960, y: 40, w: 28, h: 40 },
        { x: 960, y: 265, w: 28, h: 415 },
        { x: 1045, y: 240, w: 195, h: 440 }
      ],
      hazards: [
        { x: 310, y: 650, w: 650, h: 30, dir: 'up' },
        { x: 938, y: 310, w: 22, h: 280, dir: 'left' }
      ],
      gates: [
        { x: 284, y: 235, w: 22, h: 215, allow: 'N' },
        { x: 964, y: 80, w: 22, h: 185, allow: 'S' }
      ],
      magnets: [
        { type: 'rail', x1: 125, y1: 591, x2: 260, y2: 591, dir: 'up', polarity: 'N', range: 305, strength: 1860 },
        { type: 'mover', x1: 365, y1: 325, x2: 515, y2: 325, speed: 1.15, phase: 0, polarity: 'S', r: 24, range: 315, strength: 1680 },
        { type: 'pendulum', px: 645, py: 75, length: 285, amp: 0.48, speed: 1.35, phase: 0.8, polarity: 'N', r: 25, range: 325, strength: 1720 },
        { type: 'pole', x: 830, y: 420, polarity: 'S', r: 24, range: 315, strength: 1720 },
        { type: 'pole', x: 855, y: 175, polarity: 'N', r: 24, range: 325, strength: 1760 },
        { type: 'pole', x: 1065, y: 155, polarity: 'N', r: 20, range: 265, strength: 1420 }
      ]
    }
  ];

  // =========================================================================
  // GEOMETRY & MAGNET KINEMATICS HELPERS (PURE / HEADLESS-SAFE)
  // =========================================================================
  function buildChamberSolids(chamber) {
    var borders = [
      { x: 0, y: 0, w: W, h: BORDER, isBorder: true },
      { x: 0, y: H - BORDER, w: W, h: BORDER, isBorder: true },
      { x: 0, y: 0, w: BORDER, h: H, isBorder: true },
      { x: W - BORDER, y: 0, w: BORDER, h: H, isBorder: true }
    ];
    return borders.concat(chamber.solids);
  }

  function getMagnetState(m, t) {
    if (m.type === 'pole') {
      return { x: m.x, y: m.y, vx: 0, vy: 0, r: m.r || 24 };
    }
    if (m.type === 'mover') {
      var wave = 0.5 - 0.5 * Math.cos(t * m.speed + (m.phase || 0));
      var dWave = 0.5 * m.speed * Math.sin(t * m.speed + (m.phase || 0));
      return {
        x: lerp(m.x1, m.x2, wave),
        y: lerp(m.y1, m.y2, wave),
        vx: (m.x2 - m.x1) * dWave,
        vy: (m.y2 - m.y1) * dWave,
        r: m.r || 25
      };
    }
    if (m.type === 'pendulum') {
      var angle = m.amp * Math.sin(t * m.speed + (m.phase || 0));
      var dAngle = m.amp * m.speed * Math.cos(t * m.speed + (m.phase || 0));
      var x = m.px + Math.sin(angle) * m.length;
      var y = m.py + Math.cos(angle) * m.length;
      return {
        x: x,
        y: y,
        vx: Math.cos(angle) * m.length * dAngle,
        vy: -Math.sin(angle) * m.length * dAngle,
        angle: angle,
        r: m.r || 25
      };
    }
    // Rail returns midpoint by default; closest anchor computed per query point
    return {
      x: (m.x1 + m.x2) * 0.5,
      y: (m.y1 + m.y2) * 0.5,
      vx: 0,
      vy: 0,
      r: 10
    };
  }

  function getMagnetAnchor(m, t, px, py) {
    if (m.type === 'rail') {
      var cp = closestPointOnSegment(px, py, m.x1, m.y1, m.x2, m.y2);
      return { x: cp.x, y: cp.y, vx: 0, vy: 0, r: 10 };
    }
    return getMagnetState(m, t);
  }

  function computeMagneticForces(chamber, monk, t) {
    var ax = 0;
    var ay = 0;
    var links = [];
    var totalForce = 0;
    var attractWeight = 0;
    var repelWeight = 0;

    for (var i = 0; i < chamber.magnets.length; i++) {
      var m = chamber.magnets[i];
      var anchor = getMagnetAnchor(m, t, monk.x, monk.y);
      var dx = monk.x - anchor.x;
      var dy = monk.y - anchor.y;
      var dist = hypot(dx, dy);

      if (dist < m.range) {
        var railAtten = 1;
        if (m.type === 'rail') {
          // One-sided emission (prevents ceiling rails bleeding upward through floors)
          if (m.dir === 'down' && dy < -10) continue;
          if (m.dir === 'up' && dy > 10) continue;
          // Focused corridor taper past rail endpoints so adjacent ceiling rails hand off cleanly!
          var segMinX = Math.min(m.x1, m.x2);
          var segMaxX = Math.max(m.x1, m.x2);
          var overhangX = monk.x < segMinX ? (segMinX - monk.x) : (monk.x > segMaxX ? (monk.x - segMaxX) : 0);
          if (overhangX > 95) continue;
          if (overhangX > 22) {
            railAtten = clamp(1 - (overhangX - 22) / 73, 0, 1);
          }
        }

        var safeDist = dist < 1 ? 1 : dist;
        var nx = dx / safeDist;
        var ny = dy / safeDist;
        var u = clamp(1 - dist / m.range, 0, 1);
        var smoothEdge = clamp(u * 4.5, 0, 1);
        var curve = smoothEdge * (0.34 + 0.66 * Math.pow(u, 0.72));
        var same = monk.polarity === m.polarity;
        var dir = same ? 1 : -1;
        var accel = m.strength * (same ? 1.18 : 1.02) * curve * railAtten;

        ax += dir * nx * accel;
        ay += dir * ny * accel;
        totalForce += accel;
        if (same) repelWeight += accel;
        else attractWeight += accel;

        links.push({
          magnet: m,
          anchor: anchor,
          dx: dx,
          dy: dy,
          nx: nx,
          ny: ny,
          dist: dist,
          u: u,
          same: same,
          accel: accel
        });
      }
    }

    return {
      ax: ax,
      ay: ay,
      links: links,
      totalForce: totalForce,
      attractWeight: attractWeight,
      repelWeight: repelWeight
    };
  }

  // =========================================================================
  // CHAMBER VALIDATOR (USED BY JSC VERIFICATION & SELF-CHECK)
  // =========================================================================
  function validateAllChambers() {
    var report = { ok: true, count: CHAMBERS.length, chambers: [] };

    for (var idx = 0; idx < CHAMBERS.length; idx++) {
      var c = CHAMBERS[idx];
      var errors = [];
      var solids = buildChamberSolids(c);

      // 1. Spawn inside playable area & clear of solids, hazards, gates
      if (c.spawn.x < BORDER + MONK_R || c.spawn.x > W - BORDER - MONK_R ||
          c.spawn.y < BORDER + MONK_R || c.spawn.y > H - BORDER - MONK_R) {
        errors.push('Spawn out of interior bounds');
      }
      for (var s = 0; s < solids.length; s++) {
        if (circleIntersectsRect(c.spawn.x, c.spawn.y, MONK_R - 1, solids[s])) {
          errors.push('Spawn overlaps solid #' + s);
        }
        if (circleIntersectsRect(c.exit.x, c.exit.y, EXIT_R - 4, solids[s])) {
          errors.push('Exit overlaps solid #' + s);
        }
        if (c.relic && circleIntersectsRect(c.relic.x, c.relic.y, RELIC_R - 2, solids[s])) {
          errors.push('Relic overlaps solid #' + s);
        }
      }

      for (var h = 0; h < c.hazards.length; h++) {
        var hr = shrinkHazardRect(c.hazards[h]);
        if (circleIntersectsRect(c.spawn.x, c.spawn.y, MONK_R + 12, hr)) {
          errors.push('Spawn too close to / overlaps hazard #' + h);
        }
        if (circleIntersectsRect(c.exit.x, c.exit.y, EXIT_R + 8, hr)) {
          errors.push('Exit overlaps hazard #' + h);
        }
        if (c.relic && circleIntersectsRect(c.relic.x, c.relic.y, RELIC_R + 4, hr)) {
          errors.push('Relic overlaps hazard #' + h);
        }
      }

      for (var g = 0; g < c.gates.length; g++) {
        var gate = c.gates[g];
        if (gate.allow !== 'N' && gate.allow !== 'S') {
          errors.push('Gate #' + g + ' invalid polarity');
        }
        if (circleIntersectsRect(c.spawn.x, c.spawn.y, MONK_R + 6, gate)) {
          errors.push('Spawn overlaps gate #' + g);
        }
        if (circleIntersectsRect(c.exit.x, c.exit.y, EXIT_R, gate)) {
          errors.push('Exit overlaps gate #' + g);
        }
      }

      // 2. Magnet validity & reachability graph from spawn to exit
      if (!c.magnets || c.magnets.length === 0) {
        errors.push('Chamber has no magnets');
      }

      var magnetCoverage = [];
      for (var mi = 0; mi < c.magnets.length; mi++) {
        var m = c.magnets[mi];
        if (m.polarity !== 'N' && m.polarity !== 'S') {
          errors.push('Magnet #' + mi + ' invalid polarity');
        }
        if (!(m.range >= 200 && m.range <= 450)) {
          errors.push('Magnet #' + mi + ' unusual range: ' + m.range);
        }
        if (!(m.strength >= 900 && m.strength <= 2400)) {
          errors.push('Magnet #' + mi + ' unusual strength: ' + m.strength);
        }

        // Check magnet motion bounds stay inside playable frame
        for (var ts = 0; ts <= 8; ts++) {
          var st = getMagnetState(m, ts * 0.7);
          if (st.x < BORDER || st.x > W - BORDER || st.y < BORDER || st.y > H - BORDER) {
            errors.push('Magnet #' + mi + ' moves out of bounds at t=' + (ts * 0.7));
            break;
          }
        }
        magnetCoverage.push(m);
      }

      // 3. Check reachability: can spawn reach at least one magnet (allowing walk along spawn ledge)
      //    and can the magnet chain + air jump reach exit?
      var nodes = [];
      nodes.push({ kind: 'spawn', x: c.spawn.x, y: c.spawn.y, r: 220 }); // spawn ledge walk + jump margin
      for (var j = 0; j < c.magnets.length; j++) {
        var mg = c.magnets[j];
        if (mg.type === 'rail') {
          nodes.push({ kind: 'magnet', idx: j, x: mg.x1, y: mg.y1, r: mg.range });
          nodes.push({ kind: 'magnet', idx: j, x: (mg.x1 + mg.x2) * 0.5, y: (mg.y1 + mg.y2) * 0.5, r: mg.range });
          nodes.push({ kind: 'magnet', idx: j, x: mg.x2, y: mg.y2, r: mg.range });
        } else if (mg.type === 'mover') {
          nodes.push({ kind: 'magnet', idx: j, x: mg.x1, y: mg.y1, r: mg.range });
          nodes.push({ kind: 'magnet', idx: j, x: mg.x2, y: mg.y2, r: mg.range });
        } else if (mg.type === 'pendulum') {
          var leftX = mg.px - Math.sin(mg.amp) * mg.length;
          var rightX = mg.px + Math.sin(mg.amp) * mg.length;
          var midY = mg.py + Math.cos(mg.amp * 0.5) * mg.length;
          nodes.push({ kind: 'magnet', idx: j, x: leftX, y: midY, r: mg.range });
          nodes.push({ kind: 'magnet', idx: j, x: mg.px, y: mg.py + mg.length, r: mg.range });
          nodes.push({ kind: 'magnet', idx: j, x: rightX, y: midY, r: mg.range });
        } else {
          nodes.push({ kind: 'magnet', idx: j, x: mg.x, y: mg.y, r: mg.range });
        }
      }
      var exitNodeIdx = nodes.length;
      nodes.push({ kind: 'exit', x: c.exit.x, y: c.exit.y, r: 185 });

      var visited = {};
      var queue = [0];
      visited[0] = true;
      while (queue.length > 0) {
        var cur = queue.shift();
        var a = nodes[cur];
        for (var k = 0; k < nodes.length; k++) {
          if (visited[k]) continue;
          var b = nodes[k];
          var d = hypot(a.x - b.x, a.y - b.y);
          // Same magnet sub-samples connect automatically; otherwise fields + slingshot flight connect
          var sameMag = (a.kind === 'magnet' && b.kind === 'magnet' && a.idx === b.idx);
          var reach = (a.kind === 'spawn' || b.kind === 'exit') ? (a.r + b.r) : (Math.max(a.r, b.r) + 170);
          if (sameMag || d <= reach) {
            visited[k] = true;
            queue.push(k);
          }
        }
      }
      if (!visited[exitNodeIdx]) {
        errors.push('Exit unreachable via magnetic field chain from spawn');
      }

      // 4. Verify initial spawn safety (first 0.5s idle without input must NOT hit a hazard)
      var simMonk = { x: c.spawn.x, y: c.spawn.y, vx: 0, vy: 0, polarity: c.startPolarity };
      var idleDead = false;
      for (var step = 0; step < 30; step++) {
        var dt = 1 / 60;
        var mf = computeMagneticForces(c, simMonk, step * dt);
        simMonk.vx += mf.ax * dt;
        simMonk.vy += (GRAVITY + mf.ay) * dt;
        simMonk.vx *= 0.99;
        simMonk.vy *= 0.99;
        simMonk.x += simMonk.vx * dt;
        simMonk.y += simMonk.vy * dt;
        // Solid resolve
        for (var rs = 0; rs < solids.length; rs++) {
          resolveCircleRect(simMonk, MONK_R, solids[rs]);
        }
        for (var rh = 0; rh < c.hazards.length; rh++) {
          if (circleIntersectsRect(simMonk.x, simMonk.y, MONK_R - 2, shrinkHazardRect(c.hazards[rh]))) {
            idleDead = true;
          }
        }
      }
      if (idleDead) {
        errors.push('Player dies within 0.5s idle at spawn');
      }

      if (errors.length > 0) report.ok = false;
      report.chambers.push({
        id: c.id,
        name: c.name,
        magnets: c.magnets.length,
        gates: c.gates.length,
        hazards: c.hazards.length,
        ok: errors.length === 0,
        errors: errors
      });
    }

    return report;
  }

  function resolveCircleRect(body, radius, rect) {
    var closestX = clamp(body.x, rect.x, rect.x + rect.w);
    var closestY = clamp(body.y, rect.y, rect.y + rect.h);
    var dx = body.x - closestX;
    var dy = body.y - closestY;
    var distSq = dx * dx + dy * dy;

    if (distSq >= radius * radius) return null;

    var nx = 0;
    var ny = 0;
    var pen = 0;

    if (distSq < 1e-6) {
      // Center is inside rect: push out through nearest edge
      var leftPen = body.x - rect.x;
      var rightPen = rect.x + rect.w - body.x;
      var topPen = body.y - rect.y;
      var botPen = rect.y + rect.h - body.y;
      var minPen = Math.min(leftPen, rightPen, topPen, botPen);
      if (minPen === topPen) { nx = 0; ny = -1; pen = topPen + radius; }
      else if (minPen === botPen) { nx = 0; ny = 1; pen = botPen + radius; }
      else if (minPen === leftPen) { nx = -1; ny = 0; pen = leftPen + radius; }
      else { nx = 1; ny = 0; pen = rightPen + radius; }
    } else {
      var dist = Math.sqrt(distSq);
      nx = dx / dist;
      ny = dy / dist;
      pen = radius - dist;
    }

    body.x += nx * pen;
    body.y += ny * pen;

    var vn = body.vx * nx + body.vy * ny;
    if (vn < 0) {
      var bounce = ny < -0.6 ? 0.12 : 0.24;
      body.vx -= (1 + bounce) * vn * nx;
      body.vy -= (1 + bounce) * vn * ny;
    }
    return { nx: nx, ny: ny, pen: pen };
  }

  // Expose core module for jsc verification and debugging
  global.__MAGNETIC_MONKS__ = {
    W: W,
    H: H,
    MONK_R: MONK_R,
    CHAMBERS: CHAMBERS,
    buildChamberSolids: buildChamberSolids,
    getMagnetState: getMagnetState,
    getMagnetAnchor: getMagnetAnchor,
    computeMagneticForces: computeMagneticForces,
    validateAllChambers: validateAllChambers
  };

  // Stop here if running in headless JS environment (e.g. jsc)
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  // =========================================================================
  // PROCEDURAL WEB AUDIO ENGINE
  // =========================================================================
  function SoundEngine() {
    this.ctx = null;
    this.muted = false;
    this.humOscA = null;
    this.humOscB = null;
    this.humFilter = null;
    this.humGain = null;
    this.ready = false;
  }

  SoundEngine.prototype.unlock = function () {
    if (this.ready) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return;
    }
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.ready = true;
      this.initHum();
    } catch (e) {
      this.ready = false;
    }
  };

  SoundEngine.prototype.initHum = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    var oscA = this.ctx.createOscillator();
    var oscB = this.ctx.createOscillator();
    var filter = this.ctx.createBiquadFilter();
    var gain = this.ctx.createGain();

    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(98, now);
    oscB.frequency.setValueAtTime(147, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.Q.setValueAtTime(2.5, now);

    gain.gain.setValueAtTime(0.0001, now);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    oscA.start(now);
    oscB.start(now);

    this.humOscA = oscA;
    this.humOscB = oscB;
    this.humFilter = filter;
    this.humGain = gain;
  };

  SoundEngine.prototype.updateHum = function (forceStrength, isRepelling, active) {
    if (!this.ready || !this.humGain || !this.ctx) return;
    var now = this.ctx.currentTime;
    if (this.muted || !active || forceStrength < 35) {
      this.humGain.gain.setTargetAtTime(0.0001, now, 0.08);
      return;
    }
    var ratio = clamp(forceStrength / 1550, 0, 1);
    var targetGain = 0.012 + ratio * 0.055;
    var baseFreq = isRepelling ? (122 + ratio * 75) : (88 + ratio * 42);
    var cutoff = isRepelling ? (320 + ratio * 520) : (210 + ratio * 260);

    this.humGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.humOscA.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.humOscB.frequency.setTargetAtTime(baseFreq * 1.498, now, 0.06);
    this.humFilter.frequency.setTargetAtTime(cutoff, now, 0.06);
  };

  SoundEngine.prototype.playFlip = function (toPolarity, slingshotBoost) {
    if (this.muted || !this.ready || !this.ctx) return;
    var now = this.ctx.currentTime;

    // 1. Magnetic snap-thump
    var thump = this.ctx.createOscillator();
    var thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(toPolarity === 'N' ? 165 : 138, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.095);
    thumpGain.gain.setValueAtTime(0.22, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
    thump.connect(thumpGain);
    thumpGain.connect(this.ctx.destination);
    thump.start(now);
    thump.stop(now + 0.12);

    // 2. Polarity harmonic click (Mint = bright ascending crystal, Amber = warm descending bronze)
    var chime = this.ctx.createOscillator();
    var chimeGain = this.ctx.createGain();
    chime.type = toPolarity === 'N' ? 'triangle' : 'sine';
    if (toPolarity === 'N') {
      chime.frequency.setValueAtTime(490, now);
      chime.frequency.exponentialRampToValueAtTime(740, now + 0.075);
    } else {
      chime.frequency.setValueAtTime(430, now);
      chime.frequency.exponentialRampToValueAtTime(285, now + 0.085);
    }
    chimeGain.gain.setValueAtTime(0.13, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
    chime.connect(chimeGain);
    chimeGain.connect(this.ctx.destination);
    chime.start(now);
    chime.stop(now + 0.14);

    // 3. Extra crisp slingshot shimmer if flipped into repel right near a pole
    if (slingshotBoost) {
      var spark = this.ctx.createOscillator();
      var sparkGain = this.ctx.createGain();
      spark.type = 'sine';
      spark.frequency.setValueAtTime(toPolarity === 'N' ? 980 : 660, now + 0.01);
      spark.frequency.exponentialRampToValueAtTime(toPolarity === 'N' ? 1480 : 990, now + 0.13);
      sparkGain.gain.setValueAtTime(0.085, now + 0.01);
      sparkGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
      spark.connect(sparkGain);
      sparkGain.connect(this.ctx.destination);
      spark.start(now + 0.01);
      spark.stop(now + 0.17);
    }
  };

  SoundEngine.prototype.playRelic = function () {
    if (this.muted || !this.ready || !this.ctx) return;
    var now = this.ctx.currentTime;
    var notes = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6 jade chime
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.055;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0007, t + 0.65);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    }
  };

  SoundEngine.prototype.playGateBlocked = function () {
    if (this.muted || !this.ready || !this.ctx) return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.09);
    var flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(420, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  };

  SoundEngine.prototype.playDeath = function () {
    if (this.muted || !this.ready || !this.ctx) return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.22);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  };

  SoundEngine.prototype.playRespawn = function () {
    if (this.muted || !this.ready || !this.ctx) return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  };

  SoundEngine.prototype.playClear = function () {
    if (this.muted || !this.ready || !this.ctx) return;
    var now = this.ctx.currentTime;

    // Serene bronze temple gong (fundamental + metallic partials)
    var partials = [
      { freq: 110.0, amp: 0.22, dur: 2.3 },
      { freq: 164.8, amp: 0.13, dur: 1.9 },
      { freq: 237.5, amp: 0.09, dur: 1.5 },
      { freq: 356.0, amp: 0.055, dur: 1.1 },
      { freq: 523.2, amp: 0.045, dur: 0.9 }
    ];
    for (var i = 0; i < partials.length; i++) {
      var p = partials[i];
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(p.freq, now);
      osc.frequency.exponentialRampToValueAtTime(p.freq * 0.985, now + p.dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0006, now + p.dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + p.dur + 0.04);
    }

    // Serene pentatonic lotus flourish
    var bell = [440, 554.37, 659.25, 880];
    for (var b = 0; b < bell.length; b++) {
      var t = now + 0.12 + b * 0.08;
      var bo = this.ctx.createOscillator();
      var bg = this.ctx.createGain();
      bo.type = 'sine';
      bo.frequency.setValueAtTime(bell[b], t);
      bg.gain.setValueAtTime(0.001, t);
      bg.gain.linearRampToValueAtTime(0.075, t + 0.015);
      bg.gain.exponentialRampToValueAtTime(0.0007, t + 0.9);
      bo.connect(bg);
      bg.connect(this.ctx.destination);
      bo.start(t);
      bo.stop(t + 0.95);
    }
  };

  // =========================================================================
  // PERSISTENCE (LOCALSTORAGE WITH SAFE FALLBACK)
  // =========================================================================
  function loadSave() {
    var def = {
      currentChamber: 0,
      cleared: {},
      relics: {},
      bestTime: {},
      muted: false,
      tutorialSeen: false
    };
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      return {
        currentChamber: typeof parsed.currentChamber === 'number'
          ? clamp(Math.floor(parsed.currentChamber), 0, CHAMBERS.length - 1)
          : 0,
        cleared: parsed.cleared && typeof parsed.cleared === 'object' ? parsed.cleared : {},
        relics: parsed.relics && typeof parsed.relics === 'object' ? parsed.relics : {},
        bestTime: parsed.bestTime && typeof parsed.bestTime === 'object' ? parsed.bestTime : {},
        muted: Boolean(parsed.muted),
        tutorialSeen: Boolean(parsed.tutorialSeen)
      };
    } catch (e) {
      return def;
    }
  }

  function writeSave(save) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {
      // Ignore storage errors in restricted environments
    }
  }

  // =========================================================================
  // GAME RUNTIME STATE & DOM HOOKUP
  // =========================================================================
  var canvas = document.getElementById('game-canvas');
  var ctx = canvas.getContext('2d');

  var dom = {
    hud: document.getElementById('hud'),
    controlsBar: document.getElementById('controls-bar'),
    chamberNum: document.getElementById('hud-chamber-num'),
    chamberName: document.getElementById('hud-chamber-name'),
    polarityPill: document.getElementById('hud-polarity'),
    polarityLabel: document.getElementById('hud-polarity-label'),
    relicCount: document.getElementById('hud-relic-count'),
    btnTutorial: document.getElementById('btn-tutorial'),
    btnChambers: document.getElementById('btn-chambers'),
    btnRestart: document.getElementById('btn-restart'),
    btnMute: document.getElementById('btn-mute'),
    titleOverlay: document.getElementById('title-overlay'),
    btnPlay: document.getElementById('btn-play'),
    btnTitleTutorial: document.getElementById('btn-title-tutorial'),
    btnTitleChambers: document.getElementById('btn-title-chambers'),
    tutorialModal: document.getElementById('tutorial-modal'),
    btnReplayGuided: document.getElementById('btn-replay-guided'),
    btnCloseTutorial: document.getElementById('btn-close-tutorial'),
    clearOverlay: document.getElementById('clear-overlay'),
    clearEyebrow: document.getElementById('clear-eyebrow'),
    clearTitle: document.getElementById('clear-title'),
    clearTime: document.getElementById('clear-time'),
    clearFlips: document.getElementById('clear-flips'),
    clearRelic: document.getElementById('clear-relic'),
    clearVictoryMsg: document.getElementById('clear-victory-msg'),
    btnNextChamber: document.getElementById('btn-next-chamber'),
    btnReplayChamber: document.getElementById('btn-replay-chamber'),
    btnClearChambers: document.getElementById('btn-clear-chambers'),
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    btnCloseDrawer: document.getElementById('btn-close-drawer'),
    drawerClearedCount: document.getElementById('drawer-cleared-count'),
    drawerRelicCount: document.getElementById('drawer-relic-count'),
    chamberList: document.getElementById('chamber-list'),
    btnDrawerTutorial: document.getElementById('btn-drawer-tutorial'),
    btnResetSave: document.getElementById('btn-reset-save')
  };

  var sound = new SoundEngine();
  var save = loadSave();
  sound.muted = save.muted;

  var state = {
    mode: 'title', // 'title' | 'playing' | 'clear'
    modalOpen: null, // null | 'tutorial' | 'drawer'
    chamberIndex: save.currentChamber || 0,
    chamber: CHAMBERS[save.currentChamber || 0],
    solids: [],
    time: 0,
    runTime: 0,
    flips: 0,
    respawnTimer: 0,
    clearAnimTimer: 0,
    relicTakenRun: false,
    shakeTime: 0,
    shakeMag: 0,
    lastGateBumpTime: -1,
    flipFlash: 0,
    flipRings: [],
    particles: [],
    embers: [],
    trail: [],
    keys: { left: false, right: false },
    monk: {
      x: 165,
      y: 455,
      vx: 0,
      vy: 0,
      polarity: 'N',
      tilt: 0,
      blinkTimer: 2.5,
      lookX: 1,
      lookY: 0,
      mood: 'calm', // 'calm' | 'thrill' | 'joy'
      moodTimer: 0
    },
    lastForces: { ax: 0, ay: 0, links: [], totalForce: 0, attractWeight: 0, repelWeight: 0 },
    tutorialStep: 1,
    tutorialTimer: 0,
    tutorialReplayActive: false
  };

  // Seed ambient temple embers
  for (var e = 0; e < 38; e++) {
    state.embers.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vy: -(12 + Math.random() * 22),
      vx: (Math.random() - 0.5) * 10,
      size: 1.2 + Math.random() * 2.2,
      alpha: 0.16 + Math.random() * 0.34,
      hue: Math.random() < 0.6 ? 'N' : 'S',
      phase: Math.random() * Math.PI * 2
    });
  }

  // =========================================================================
  // PARTICLES & JUICE HELPERS
  // =========================================================================
  function spawnParticles(x, y, count, color, speedMin, speedMax, lifeMin, lifeMax, sizeMin, sizeMax) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = lerp(speedMin, speedMax, Math.random());
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: lerp(lifeMin, lifeMax, Math.random()),
        maxLife: 0,
        size: lerp(sizeMin || 2, sizeMax || 4.5, Math.random()),
        color: color
      });
      state.particles[state.particles.length - 1].maxLife = state.particles[state.particles.length - 1].life;
    }
  }

  function addFlipRing(x, y, polarity, strong) {
    state.flipRings.push({
      x: x,
      y: y,
      r: MONK_R,
      maxR: strong ? 128 : 82,
      life: strong ? 0.36 : 0.28,
      maxLife: strong ? 0.36 : 0.28,
      color: polarity === 'N' ? COLORS.N : COLORS.S
    });
  }

  function triggerShake(mag, dur) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTime = Math.max(state.shakeTime, dur);
  }

  // =========================================================================
  // CHAMBER LOADING & HUD SYNC
  // =========================================================================
  function countKeys(obj) {
    var n = 0;
    for (var k in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k]) n++;
    }
    return n;
  }

  function updateHUD() {
    var c = state.chamber;
    var numStr = (c.id < 10 ? '0' : '') + c.id + ' / ' + CHAMBERS.length;
    dom.chamberNum.textContent = numStr;
    dom.chamberName.textContent = c.name;

    var isN = state.monk.polarity === 'N';
    dom.polarityPill.className = 'polarity-pill ' + (isN ? 'polarity-n' : 'polarity-s');
    dom.polarityLabel.textContent = isN ? 'NORTH · MINT' : 'SOUTH · AMBER';

    var relicsTotal = countKeys(save.relics);
    dom.relicCount.textContent = relicsTotal + ' / ' + CHAMBERS.length;
    dom.btnMute.textContent = sound.muted ? '♪ Off' : '♪ On';

    // Update Title button text if returning player
    var clearedTotal = countKeys(save.cleared);
    if (clearedTotal > 0 && save.currentChamber > 0) {
      dom.btnPlay.textContent = 'CONTINUE CHAMBER ' + (save.currentChamber + 1);
    } else {
      dom.btnPlay.textContent = 'ENTER SANCTUARY';
    }
  }

  function buildChamberDrawer() {
    dom.chamberList.innerHTML = '';
    var clearedTotal = countKeys(save.cleared);
    var relicsTotal = countKeys(save.relics);
    dom.drawerClearedCount.textContent = clearedTotal + ' / ' + CHAMBERS.length + ' Cleared';
    dom.drawerRelicCount.textContent = '◆ ' + relicsTotal + ' / ' + CHAMBERS.length + ' Relics';

    for (var i = 0; i < CHAMBERS.length; i++) {
      (function (idx) {
        var ch = CHAMBERS[idx];
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'chamber-row' + (idx === state.chamberIndex ? ' active' : '');

        var isCleared = Boolean(save.cleared[ch.id]);
        var hasRelic = Boolean(save.relics[ch.id]);
        var numTxt = (ch.id < 10 ? '0' : '') + ch.id;

        row.innerHTML =
          '<div class="chamber-row-left">' +
            '<span class="row-num">' + numTxt + '</span>' +
            '<div class="row-info">' +
              '<span class="row-title">' + ch.name + '</span>' +
              '<span class="row-tag">' + ch.tag + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="chamber-row-badges">' +
            '<span class="' + (hasRelic ? 'badge-relic-got' : 'badge-dim') + '" title="Jade Relic">◆</span>' +
            '<span class="' + (isCleared ? 'badge-clear' : 'badge-dim') + '" title="Chamber Cleared">' + (isCleared ? '✓' : '○') + '</span>' +
          '</div>';

        row.addEventListener('click', function () {
          sound.unlock();
          closeModals();
          startChamber(idx, false);
        });
        dom.chamberList.appendChild(row);
      })(i);
    }
  }

  function resetMonkToSpawn(isRespawn) {
    var c = state.chamber;
    state.monk.x = c.spawn.x;
    state.monk.y = c.spawn.y;
    state.monk.vx = 0;
    state.monk.vy = 0;
    state.monk.polarity = c.startPolarity;
    state.monk.tilt = 0;
    state.monk.mood = 'calm';
    state.monk.moodTimer = 0;
    state.trail = [];
    state.relicTakenRun = false;
    state.flipFlash = 0.25;
    state.respawnTimer = 0;
    if (!isRespawn) {
      state.runTime = 0;
      state.flips = 0;
      state.tutorialStep = 1;
      state.tutorialTimer = 0;
    } else {
      // Reset tutorial step cleanly if dying during guided tutorial
      if (c.tutorial === 'chamber1' || c.tutorial === 'chamber2') {
        state.tutorialStep = 1;
        state.tutorialTimer = 0;
      }
      sound.playRespawn();
      spawnParticles(c.spawn.x, c.spawn.y, 14, c.startPolarity === 'N' ? COLORS.N : COLORS.S, 40, 170, 0.2, 0.45, 2, 4);
      addFlipRing(c.spawn.x, c.spawn.y, c.startPolarity, false);
    }
    updateHUD();
  }

  function loadChamber(idx) {
    state.chamberIndex = clamp(idx, 0, CHAMBERS.length - 1);
    state.chamber = CHAMBERS[state.chamberIndex];
    state.solids = buildChamberSolids(state.chamber);
    state.particles = [];
    state.flipRings = [];
    state.clearAnimTimer = 0;
    save.currentChamber = state.chamberIndex;
    writeSave(save);
    resetMonkToSpawn(false);
    buildChamberDrawer();
  }

  function startChamber(idx, fromTutorialButton) {
    state.tutorialReplayActive = Boolean(fromTutorialButton);
    state.mode = 'playing';
    dom.titleOverlay.classList.add('hidden');
    dom.clearOverlay.classList.add('hidden');
    dom.hud.classList.remove('hidden');
    dom.controlsBar.classList.remove('hidden');
    loadChamber(idx);
  }

  function openModal(which) {
    state.modalOpen = which;
    sound.updateHum(0, false, false);
    if (which === 'tutorial') {
      dom.tutorialModal.classList.remove('hidden');
      dom.drawerBackdrop.classList.add('hidden');
    } else if (which === 'drawer') {
      buildChamberDrawer();
      dom.drawerBackdrop.classList.remove('hidden');
      dom.tutorialModal.classList.add('hidden');
    }
  }

  function closeModals() {
    state.modalOpen = null;
    dom.tutorialModal.classList.add('hidden');
    dom.drawerBackdrop.classList.add('hidden');
  }

  // =========================================================================
  // POLARITY FLIP ACTION
  // =========================================================================
  function flipPolarity() {
    if (state.mode !== 'playing' || state.modalOpen || state.respawnTimer > 0) return;

    sound.unlock();
    var m = state.monk;
    m.polarity = m.polarity === 'N' ? 'S' : 'N';
    state.flips++;
    state.flipFlash = 1.0;

    var color = m.polarity === 'N' ? COLORS.N : COLORS.S;
    var slingshot = false;

    // Immediate crisp magnetic snap impulse when flipping near poles/rails
    for (var i = 0; i < state.chamber.magnets.length; i++) {
      var mag = state.chamber.magnets[i];
      var anchor = getMagnetAnchor(mag, state.time, m.x, m.y);
      var dx = m.x - anchor.x;
      var dy = m.y - anchor.y;
      var dist = hypot(dx, dy);
      if (dist < mag.range * 0.85) {
        if (mag.type === 'rail') {
          if (mag.dir === 'down' && dy < -10) continue;
          if (mag.dir === 'up' && dy > 10) continue;
          var rMinX = Math.min(mag.x1, mag.x2);
          var rMaxX = Math.max(mag.x1, mag.x2);
          var overX = m.x < rMinX ? (rMinX - m.x) : (m.x > rMaxX ? (m.x - rMaxX) : 0);
          if (overX > 85) continue;
        }
        var safeD = dist < 1 ? 1 : dist;
        var nx = dx / safeD;
        var ny = dy / safeD;
        var proximity = clamp(1 - dist / (mag.range * 0.85), 0.15, 1);

        if (m.polarity === mag.polarity) {
          // REPEL slingshot kick!
          var kick = 165 * proximity;
          m.vx += nx * kick;
          m.vy += ny * kick;
          // Gentle heroic lift assist when slingshotting sideways off circular poles
          if (mag.type !== 'rail' && ny > -0.25 && ny < 0.65) {
            m.vy -= 115 * proximity;
          }
          slingshot = true;
          m.mood = 'thrill';
          m.moodTimer = 0.55;
        } else {
          // ATTRACT immediate responsive tug
          var tug = 68 * proximity;
          m.vx -= nx * tug;
          m.vy -= ny * tug;
        }
      }
    }

    if (slingshot) {
      triggerShake(4.2, 0.12);
    }

    sound.playFlip(m.polarity, slingshot);
    addFlipRing(m.x, m.y, m.polarity, slingshot);
    spawnParticles(m.x, m.y, slingshot ? 22 : 14, color, 65, slingshot ? 290 : 210, 0.18, 0.44, 2, 4.5);
    updateHUD();
  }

  // =========================================================================
  // INTERACTIVE GUIDED TUTORIAL STATE MACHINE (CHAMBERS 1 & 2)
  // =========================================================================
  function updateTutorial(dt) {
    var tut = state.chamber.tutorial;
    if (!tut) return;
    state.tutorialTimer += dt;
    var m = state.monk;

    if (tut === 'chamber1') {
      // Main pole is at (620, 325), Mint ('N')
      var dPole = hypot(m.x - 620, m.y - 325);
      if (state.tutorialStep === 1) {
        // Advance once player feels the field or approaches edge or after 3.2s or flips to Amber
        if (m.polarity === 'S' || m.x > 255 || state.tutorialTimer > 3.5) {
          state.tutorialStep = 2;
        }
      }
      if (state.tutorialStep === 2) {
        // Advance to Step 3 once player has flipped to Amber AND been pulled close to the Mint pole!
        if (m.polarity === 'S' && (dPole < 175 || m.x > 495)) {
          state.tutorialStep = 3;
        }
      }
      if (state.tutorialStep === 3) {
        // If player slips back to left platform as Mint, gently show Step 2 again
        if (m.x < 310 && m.polarity === 'N') {
          state.tutorialStep = 2;
        }
      }
    } else if (tut === 'chamber2') {
      // Ceiling rails: R1 Mint (235..465), R2 Amber (525..755), R3 Mint (815..1035)
      if (state.tutorialStep === 1) {
        if (m.x > 390 || (m.polarity === 'S' && m.x > 310)) {
          state.tutorialStep = 2;
        }
      }
      if (state.tutorialStep === 2) {
        if (m.x > 700) {
          state.tutorialStep = 3;
        }
      }
    }
  }

  function getTutorialPrompt() {
    var tut = state.chamber.tutorial;
    if (tut === 'chamber1') {
      if (state.tutorialStep === 1) {
        return {
          step: 1,
          total: 3,
          title: 'STEP 1 · POLARITY LAW',
          text: 'Notice your color! SAME color REPELS (pushes away) · OPPOSITE color ATTRACTS (pulls in).',
          sub: 'Nudge right with D / → toward the Mint pole to feel it push back.'
        };
      }
      if (state.tutorialStep === 2) {
        return {
          step: 2,
          total: 3,
          title: 'STEP 2 · PULL ACROSS THE GAP',
          text: 'Press SPACE or CLICK to flip your polarity from Mint to Amber — feel the Mint pole pull you across the gap!',
          sub: 'Opposite colors attract smoothly across the chasm.'
        };
      }
      return {
        step: 3,
        total: 3,
        title: 'STEP 3 · SLINGSHOT TO THE GATE',
        text: 'Flip back to Mint right near the pole to slingshot into the Sanctuary Gate!',
        sub: 'Bonus: Arc high to claim the glowing Jade Relic.'
      };
    }
    if (tut === 'chamber2') {
      if (state.tutorialStep === 1) {
        return {
          step: 1,
          total: 3,
          title: 'CEILING GLIDE · STEP 1',
          text: 'Press SPACE or CLICK to flip to AMBER — cling beneath the first Mint ceiling magnet!',
          sub: 'Hold D / → lightly to glide forward beneath the rail.'
        };
      }
      if (state.tutorialStep === 2) {
        return {
          step: 2,
          total: 3,
          title: 'CEILING GLIDE · STEP 2',
          text: 'The next ceiling rail is AMBER — flip to MINT as you pass between rails to keep gliding!',
          sub: 'The rail behind you pushes forward while the rail ahead pulls you in.'
        };
      }
      return {
        step: 3,
        total: 3,
        title: 'CEILING GLIDE · STEP 3',
        text: 'Flip back to AMBER under the final Mint rail to glide cleanly onto the Sanctuary ledge!',
        sub: 'Alternate Mint & Amber cleanly over the hazard floor.'
      };
    }
    return null;
  }

  // =========================================================================
  // PHYSICS SIMULATION TICK
  // =========================================================================
  function triggerDeath() {
    if (state.respawnTimer > 0 || state.mode !== 'playing') return;
    state.respawnTimer = RESPAWN_TIME;
    sound.playDeath();
    sound.updateHum(0, false, false);
    triggerShake(7.5, 0.18);
    spawnParticles(state.monk.x, state.monk.y, 26, COLORS.hazard, 90, 310, 0.2, 0.45, 2.2, 5.2);
    spawnParticles(state.monk.x, state.monk.y, 14, COLORS.copperLight, 60, 220, 0.2, 0.4, 2, 4);
  }

  function triggerChamberClear() {
    state.mode = 'clear';
    state.clearAnimTimer = 0.01;
    state.monk.mood = 'joy';
    state.monk.moodTimer = 3.0;
    sound.updateHum(0, false, false);
    sound.playClear();

    var ch = state.chamber;
    save.cleared[ch.id] = true;
    if (state.relicTakenRun) {
      save.relics[ch.id] = true;
    }
    if (!save.bestTime[ch.id] || state.runTime < save.bestTime[ch.id]) {
      save.bestTime[ch.id] = Number(state.runTime.toFixed(2));
    }
    if (ch.id <= 2) {
      save.tutorialSeen = true;
    }
    if (state.chamberIndex + 1 < CHAMBERS.length) {
      save.currentChamber = state.chamberIndex + 1;
    }
    writeSave(save);

    spawnParticles(ch.exit.x, ch.exit.y, 38, COLORS.N, 80, 340, 0.4, 0.95, 2.5, 5.5);
    spawnParticles(ch.exit.x, ch.exit.y, 24, COLORS.exitGold, 60, 260, 0.4, 0.9, 2, 4.5);

    // Populate Clear Overlay
    var isFinale = state.chamberIndex === CHAMBERS.length - 1;
    dom.clearEyebrow.textContent = isFinale ? 'ALL 12 SANCTUARIES CONQUERED' : 'CHAMBER ' + ch.id + ' CLEARED';
    dom.clearTitle.textContent = isFinale ? 'Master of Dual Polarity' : ch.name;
    dom.clearTime.textContent = state.runTime.toFixed(1) + 's';
    dom.clearFlips.textContent = String(state.flips);

    var relicBanked = Boolean(save.relics[ch.id]);
    dom.clearRelic.textContent = state.relicTakenRun
      ? '◆ Claimed!'
      : (relicBanked ? '◆ Banked' : '◇ Missed');
    dom.clearRelic.style.color = (state.relicTakenRun || relicBanked) ? COLORS.N : '#93aba3';

    if (isFinale) {
      var totalCleared = countKeys(save.cleared);
      var totalRelics = countKeys(save.relics);
      dom.clearVictoryMsg.textContent =
        'You harmonized all ' + totalCleared + ' / ' + CHAMBERS.length +
        ' sanctuaries and gathered ' + totalRelics + ' / ' + CHAMBERS.length + ' Jade Relics!';
      dom.clearVictoryMsg.classList.remove('hidden');
      dom.btnNextChamber.textContent = 'REPLAY FROM CHAMBER 1';
    } else {
      dom.clearVictoryMsg.classList.add('hidden');
      dom.btnNextChamber.textContent = 'NEXT CHAMBER (Space)';
    }

    updateHUD();
    buildChamberDrawer();
    dom.clearOverlay.classList.remove('hidden');
  }

  function stepPhysics(dt) {
    state.time += dt;

    // Ambient embers always drift gracefully
    for (var ei = 0; ei < state.embers.length; ei++) {
      var em = state.embers[ei];
      em.y += em.vy * dt;
      em.x += (em.vx + Math.sin(state.time * 0.9 + em.phase) * 8) * dt;
      if (em.y < BORDER) {
        em.y = H - BORDER;
        em.x = BORDER + Math.random() * (W - BORDER * 2);
      }
      if (em.x < BORDER) em.x = W - BORDER;
      if (em.x > W - BORDER) em.x = BORDER;
    }

    // Update particles & flip rings
    for (var pi = state.particles.length - 1; pi >= 0; pi--) {
      var p = state.particles[pi];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(pi, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.92, dt * 60);
        p.vy *= Math.pow(0.92, dt * 60);
      }
    }

    for (var ri = state.flipRings.length - 1; ri >= 0; ri--) {
      var ring = state.flipRings[ri];
      ring.life -= dt;
      if (ring.life <= 0) {
        state.flipRings.splice(ri, 1);
      } else {
        var prog = 1 - ring.life / ring.maxLife;
        ring.r = lerp(MONK_R, ring.maxR, 1 - Math.pow(1 - prog, 3));
      }
    }

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.shakeTime === 0) state.shakeMag = 0;
    }

    if (state.flipFlash > 0) {
      state.flipFlash = Math.max(0, state.flipFlash - dt * 3.8);
    }

    if (state.mode !== 'playing' || state.modalOpen) {
      sound.updateHum(0, false, false);
      return;
    }

    // Zero-friction 0.35s respawn countdown
    if (state.respawnTimer > 0) {
      state.respawnTimer -= dt;
      if (state.respawnTimer <= 0) {
        resetMonkToSpawn(true);
      }
      return;
    }

    state.runTime += dt;
    var m = state.monk;
    var c = state.chamber;

    // 1. Magnetic Forces
    var mf = computeMagneticForces(c, m, dt === 0 ? state.time : state.time);
    state.lastForces = mf;

    var ax = mf.ax;
    var ay = GRAVITY + mf.ay;

    // 2. Subtle directional air nudging (A/D or Left/Right)
    var moveDir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
    if (moveDir !== 0) {
      // Full steering up to soft cap, softer nudge when already boosted by slingshot
      var along = m.vx * moveDir;
      var scale = along < AIR_SOFT_CAP ? 1.0 : 0.35;
      ax += moveDir * AIR_ACCEL * scale;
    }

    // Integrate velocity
    m.vx += ax * dt;
    m.vy += ay * dt;

    // 3. Smooth magnetic clinging & moving-pole carry when attracted close
    for (var li = 0; li < mf.links.length; li++) {
      var lk = mf.links[li];
      if (!lk.same && lk.dist < lk.anchor.r + MONK_R + 34) {
        // Damp radial bounce so clinging beneath ceiling rails & poles feels silky
        var rVel = (m.vx - lk.anchor.vx) * lk.nx + (m.vy - lk.anchor.vy) * lk.ny;
        var damp = Math.min(1, dt * 7.5);
        m.vx -= lk.nx * rVel * damp;
        m.vy -= lk.ny * rVel * damp;

        // Carry momentum smoothly on moving track poles & pendulums
        if (lk.magnet.type === 'mover' || lk.magnet.type === 'pendulum') {
          var carry = Math.min(1, dt * 4.5);
          m.vx = lerp(m.vx, lk.anchor.vx + moveDir * 110, carry * 0.55);
          m.vy = lerp(m.vy, lk.anchor.vy, carry * 0.45);
        }
      }
    }

    // Air drag & speed cap
    var drag = Math.pow(0.992, dt * 60);
    m.vx *= drag;
    m.vy *= drag;

    var spd = hypot(m.vx, m.vy);
    if (spd > MAX_SPEED) {
      var sc = MAX_SPEED / spd;
      m.vx *= sc;
      m.vy *= sc;
    }

    // Move position
    m.x += m.vx * dt;
    m.y += m.vy * dt;

    // 4. Collide with temple solids
    var grounded = false;
    for (var si = 0; si < state.solids.length; si++) {
      var hit = resolveCircleRect(m, MONK_R, state.solids[si]);
      if (hit && hit.ny < -0.65) {
        grounded = true;
      }
    }

    if (grounded && moveDir === 0 && mf.totalForce < 260) {
      m.vx *= Math.pow(0.86, dt * 60);
    }

    // 5. Collide with polarity-locked Phase Gates (solid only when polarity mismatches!)
    for (var gi = 0; gi < c.gates.length; gi++) {
      var gate = c.gates[gi];
      if (m.polarity !== gate.allow) {
        var gHit = resolveCircleRect(m, MONK_R, gate);
        if (gHit) {
          // Crisp deflect sparks
          if (state.time - state.lastGateBumpTime > 0.16) {
            state.lastGateBumpTime = state.time;
            sound.playGateBlocked();
            spawnParticles(
              m.x - gHit.nx * MONK_R,
              m.y - gHit.ny * MONK_R,
              9,
              gate.allow === 'N' ? COLORS.N : COLORS.S,
              60, 190, 0.15, 0.32, 2, 3.8
            );
          }
        }
      }
    }

    // 6. Collide physically with circular magnetic pole cores (slide smoothly around them!)
    for (var mi = 0; mi < c.magnets.length; mi++) {
      var mg = c.magnets[mi];
      if (mg.type === 'rail') continue;
      var st = getMagnetState(mg, state.time);
      var dx = m.x - st.x;
      var dy = m.y - st.y;
      var dist = hypot(dx, dy);
      var minDist = MONK_R + st.r;
      if (dist < minDist) {
        var sd = dist < 0.01 ? 0.01 : dist;
        var nx = dx / sd;
        var ny = dy / sd;
        m.x = st.x + nx * minDist;
        m.y = st.y + ny * minDist;
        var rvx = m.vx - st.vx;
        var rvy = m.vy - st.vy;
        var vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          var rest = m.polarity === mg.polarity ? 0.42 : 0.06;
          m.vx -= (1 + rest) * vn * nx;
          m.vy -= (1 + rest) * vn * ny;
        }
      }
    }

    // 7. Hazard collision check (slightly forgiving inner hitbox)
    for (var hi = 0; hi < c.hazards.length; hi++) {
      var hr = shrinkHazardRect(c.hazards[hi]);
      if (circleIntersectsRect(m.x, m.y, MONK_R - 2, hr)) {
        triggerDeath();
        return;
      }
    }

    // 8. Jade Relic pickup check
    if (c.relic && !state.relicTakenRun) {
      if (hypot(m.x - c.relic.x, m.y - c.relic.y) < MONK_R + RELIC_R) {
        state.relicTakenRun = true;
        m.mood = 'joy';
        m.moodTimer = 1.1;
        sound.playRelic();
        spawnParticles(c.relic.x, c.relic.y, 24, COLORS.relic, 70, 260, 0.3, 0.72, 2, 4.8);
        addFlipRing(c.relic.x, c.relic.y, 'N', false);
      }
    }

    // 9. Sanctuary Gate (Exit) check
    if (hypot(m.x - c.exit.x, m.y - c.exit.y) < MONK_R + EXIT_R) {
      triggerChamberClear();
      return;
    }

    // 10. Visual monk expressiveness, trail, audio hum & tutorial state
    m.tilt = lerp(m.tilt, clamp(m.vx * 0.00065, -0.34, 0.34), Math.min(1, dt * 10));
    var targetLookX = spd > 40 ? m.vx / spd : (moveDir !== 0 ? moveDir : 0.4);
    var targetLookY = spd > 40 ? m.vy / spd : 0;
    m.lookX = lerp(m.lookX, targetLookX, Math.min(1, dt * 8));
    m.lookY = lerp(m.lookY, targetLookY, Math.min(1, dt * 8));

    m.blinkTimer -= dt;
    if (m.blinkTimer < -0.11) {
      m.blinkTimer = 2.4 + Math.random() * 2.8;
    }
    if (m.moodTimer > 0) {
      m.moodTimer -= dt;
      if (m.moodTimer <= 0) m.mood = 'calm';
    } else if (spd > 430) {
      m.mood = 'thrill';
    } else {
      m.mood = 'calm';
    }

    // Breadcrumb energy trail
    state.trail.push({ x: m.x, y: m.y, polarity: m.polarity, alpha: 1 });
    if (state.trail.length > 18) state.trail.shift();
    for (var ti = 0; ti < state.trail.length; ti++) {
      state.trail[ti].alpha = (ti + 1) / state.trail.length;
    }

    sound.updateHum(mf.totalForce, mf.repelWeight > mf.attractWeight, true);
    updateTutorial(dt);
  }

  // =========================================================================
  // RENDERER (JADE-OBSIDIAN TEMPLE + CURVED MAGNETIC FLUX RIBBONS)
  // =========================================================================
  function roundedRectPath(context, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    context.beginPath();
    context.moveTo(x + rad, y);
    context.lineTo(x + w - rad, y);
    context.quadraticCurveTo(x + w, y, x + w, y + rad);
    context.lineTo(x + w, y + h - rad);
    context.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    context.lineTo(x + rad, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - rad);
    context.lineTo(x, y + rad);
    context.quadraticCurveTo(x, y, x + rad, y);
    context.closePath();
  }

  function drawBackdrop() {
    var grad = ctx.createRadialGradient(W * 0.5, H * 0.44, 60, W * 0.5, H * 0.5, W * 0.68);
    grad.addColorStop(0, '#112028');
    grad.addColorStop(0.58, '#0a1014');
    grad.addColorStop(1, '#060a0d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle parallax temple sanctuary arches & carved columns
    var px = (state.monk.x - W * 0.5) * -0.025;
    var py = (state.monk.y - H * 0.5) * -0.02;

    ctx.save();
    ctx.translate(px, py);

    // Faint temple grid / stone relief panels
    ctx.strokeStyle = 'rgba(72, 134, 128, 0.055)';
    ctx.lineWidth = 1;
    for (var gx = 120; gx < W; gx += 160) {
      ctx.beginPath();
      ctx.moveTo(gx, 40);
      ctx.lineTo(gx, H - 40);
      ctx.stroke();
    }
    for (var gy = 140; gy < H; gy += 140) {
      ctx.beginPath();
      ctx.moveTo(40, gy);
      ctx.lineTo(W - 40, gy);
      ctx.stroke();
    }

    // Distant sanctuary pillars & jade filigree arches
    var pillarXs = [180, 440, 840, 1100];
    for (var i = 0; i < pillarXs.length; i++) {
      var colX = pillarXs[i];
      ctx.fillStyle = 'rgba(13, 24, 30, 0.62)';
      ctx.fillRect(colX - 24, 40, 48, H - 80);
      ctx.strokeStyle = 'rgba(216, 150, 96, 0.08)';
      ctx.strokeRect(colX - 24, 40, 48, H - 80);

      // Subtle jade lotus ornament on pillar
      ctx.strokeStyle = 'rgba(46, 242, 163, 0.07)';
      ctx.beginPath();
      ctx.moveTo(colX, 110);
      ctx.lineTo(colX + 10, 130);
      ctx.lineTo(colX, 150);
      ctx.lineTo(colX - 10, 130);
      ctx.closePath();
      ctx.stroke();
    }

    // Central distant temple halo arch
    ctx.strokeStyle = 'rgba(46, 242, 163, 0.05)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.54, 240, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(216, 150, 96, 0.05)';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.54, 265, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Floating incense embers / jade dust motes
    for (var ei = 0; ei < state.embers.length; ei++) {
      var em = state.embers[ei];
      var col = em.hue === 'N' ? 'rgba(46, 242, 163,' : 'rgba(255, 148, 92,';
      ctx.fillStyle = col + em.alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSolids() {
    for (var i = 0; i < state.solids.length; i++) {
      var s = state.solids[i];
      var g = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
      g.addColorStop(0, '#1a2b34');
      g.addColorStop(1, '#0d161b');
      ctx.fillStyle = g;
      ctx.fillRect(s.x, s.y, s.w, s.h);

      // Carved inner inset lines
      ctx.strokeStyle = 'rgba(130, 196, 182, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);

      // Subtle copper trim along exposed top surfaces of interior platforms
      if (!s.isBorder && s.w >= 48) {
        ctx.fillStyle = 'rgba(216, 150, 96, 0.45)';
        ctx.fillRect(s.x + 2, s.y, s.w - 4, 3);
        ctx.fillStyle = 'rgba(46, 242, 163, 0.16)';
        ctx.fillRect(s.x + 6, s.y + 4, s.w - 12, 2);
      }

      // Subtle masonry brick seams
      if (!s.isBorder && s.w >= 90 && s.h >= 60) {
        ctx.strokeStyle = 'rgba(6, 11, 15, 0.42)';
        ctx.lineWidth = 1;
        for (var sy = s.y + 38; sy < s.y + s.h - 10; sy += 38) {
          ctx.beginPath();
          ctx.moveTo(s.x + 4, sy);
          ctx.lineTo(s.x + s.w - 4, sy);
          ctx.stroke();
        }
      }
    }

    // Decorative copper corner filigree on outer chamber border
    ctx.strokeStyle = 'rgba(216, 150, 96, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(BORDER, BORDER, W - BORDER * 2, H - BORDER * 2);
  }

  function drawHazards() {
    var pulse = 0.78 + 0.22 * Math.sin(state.time * 5.2);
    for (var i = 0; i < state.chamber.hazards.length; i++) {
      var h = state.chamber.hazards[i];
      ctx.save();

      // Soft crimson warning aura
      ctx.fillStyle = 'rgba(255, 59, 92, ' + (0.14 * pulse).toFixed(2) + ')';
      ctx.fillRect(h.x - 3, h.y - 3, h.w + 6, h.h + 6);

      var toothSize = 18;
      ctx.fillStyle = COLORS.hazardBase;
      ctx.strokeStyle = COLORS.hazard;
      ctx.lineWidth = 1.6;

      if (h.dir === 'up' || h.dir === 'down') {
        var count = Math.max(2, Math.round(h.w / toothSize));
        var tw = h.w / count;
        var baseY = h.dir === 'up' ? h.y + h.h : h.y;
        var tipY = h.dir === 'up' ? h.y : h.y + h.h;

        // Base bar
        ctx.fillStyle = '#251018';
        ctx.fillRect(h.x, h.dir === 'up' ? baseY - 6 : baseY, h.w, 6);

        for (var t = 0; t < count; t++) {
          var tx = h.x + t * tw;
          var grad = ctx.createLinearGradient(tx, baseY, tx, tipY);
          grad.addColorStop(0, '#401423');
          grad.addColorStop(0.65, '#d62849');
          grad.addColorStop(1, '#ff9db0');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(tx + 1, baseY);
          ctx.lineTo(tx + tw * 0.5, tipY);
          ctx.lineTo(tx + tw - 1, baseY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        var countV = Math.max(2, Math.round(h.h / toothSize));
        var th = h.h / countV;
        var baseX = h.dir === 'left' ? h.x + h.w : h.x;
        var tipX = h.dir === 'left' ? h.x : h.x + h.w;

        ctx.fillStyle = '#251018';
        ctx.fillRect(h.dir === 'left' ? baseX - 6 : baseX, h.y, 6, h.h);

        for (var tv = 0; tv < countV; tv++) {
          var ty = h.y + tv * th;
          var gradV = ctx.createLinearGradient(baseX, ty, tipX, ty);
          gradV.addColorStop(0, '#401423');
          gradV.addColorStop(0.65, '#d62849');
          gradV.addColorStop(1, '#ff9db0');
          ctx.fillStyle = gradV;
          ctx.beginPath();
          ctx.moveTo(baseX, ty + 1);
          ctx.lineTo(tipX, ty + th * 0.5);
          ctx.lineTo(baseX, ty + th - 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function drawGates() {
    for (var i = 0; i < state.chamber.gates.length; i++) {
      var g = state.chamber.gates[i];
      var isN = g.allow === 'N';
      var col = isN ? COLORS.N : COLORS.S;
      var open = state.monk.polarity === g.allow;
      var midX = g.x + g.w * 0.5;
      var midY = g.y + g.h * 0.5;

      ctx.save();
      // Emitter caps top & bottom
      ctx.fillStyle = COLORS.copperDark;
      ctx.strokeStyle = COLORS.copper;
      ctx.lineWidth = 1.5;
      ctx.fillRect(g.x - 4, g.y, g.w + 8, 9);
      ctx.strokeRect(g.x - 4, g.y, g.w + 8, 9);
      ctx.fillRect(g.x - 4, g.y + g.h - 9, g.w + 8, 9);
      ctx.strokeRect(g.x - 4, g.y + g.h - 9, g.w + 8, 9);

      if (open) {
        // Translucent shimmering open veil
        ctx.fillStyle = isN ? 'rgba(46, 242, 163, 0.11)' : 'rgba(255, 122, 69, 0.11)';
        ctx.fillRect(g.x + 2, g.y + 9, g.w - 4, g.h - 18);

        ctx.strokeStyle = isN ? 'rgba(46, 242, 163, 0.42)' : 'rgba(255, 122, 69, 0.42)';
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = -state.time * 42;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(midX, g.y + 10);
        ctx.lineTo(midX, g.y + g.h - 10);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Solid luminous barrier lattice
        ctx.fillStyle = isN ? 'rgba(46, 242, 163, 0.34)' : 'rgba(255, 122, 69, 0.36)';
        ctx.fillRect(g.x, g.y + 9, g.w, g.h - 18);

        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(g.x + 1, g.y + 9, g.w - 2, g.h - 18);

        // Energy diagonal cross-bars
        ctx.strokeStyle = isN ? 'rgba(200, 255, 234, 0.48)' : 'rgba(255, 224, 207, 0.48)';
        ctx.lineWidth = 1.2;
        var offset = (state.time * 36) % 24;
        ctx.beginPath();
        for (var yy = g.y + 12 + offset; yy < g.y + g.h - 14; yy += 24) {
          ctx.moveTo(g.x + 2, yy);
          ctx.lineTo(g.x + g.w - 2, yy + 10);
        }
        ctx.stroke();
      }

      // Center diamond emblem showing N or S
      ctx.fillStyle = open ? 'rgba(10, 18, 22, 0.72)' : '#0a1216';
      ctx.strokeStyle = col;
      ctx.lineWidth = open ? 1.4 : 2.2;
      ctx.beginPath();
      ctx.moveTo(midX, midY - 14);
      ctx.lineTo(midX + 12, midY);
      ctx.lineTo(midX, midY + 14);
      ctx.lineTo(midX - 12, midY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.font = 'bold 12px "SF Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.allow, midX, midY + 0.5);
      ctx.restore();
    }
  }

  function drawMagnets() {
    var t = state.time;
    for (var i = 0; i < state.chamber.magnets.length; i++) {
      var m = state.chamber.magnets[i];
      var isN = m.polarity === 'N';
      var col = isN ? COLORS.N : COLORS.S;
      var coreCol = isN ? COLORS.NCore : COLORS.SCore;
      var deepCol = isN ? COLORS.NDeep : COLORS.SDeep;

      ctx.save();

      if (m.type === 'rail') {
        // Soft rounded magnetic field envelope around rail
        var angle = Math.atan2(m.y2 - m.y1, m.x2 - m.x1);
        var len = hypot(m.x2 - m.x1, m.y2 - m.y1);
        var mx = (m.x1 + m.x2) * 0.5;
        var my = (m.y1 + m.y2) * 0.5;

        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(angle);

        // Directional magnetic field curtain matching rail emission side
        var pulse = 0.08 + 0.04 * Math.sin(t * 2.8 + i);
        var beamDir = m.dir === 'up' ? -1 : 1;
        var beamH = m.range * 0.78;
        var fieldGrad = ctx.createLinearGradient(0, 0, 0, beamDir * beamH);
        fieldGrad.addColorStop(0, isN ? 'rgba(46, 242, 163, 0.16)' : 'rgba(255, 122, 69, 0.16)');
        fieldGrad.addColorStop(0.65, isN ? 'rgba(46, 242, 163, 0.04)' : 'rgba(255, 122, 69, 0.04)');
        fieldGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = fieldGrad;
        ctx.fillRect(-len * 0.5 - 22, beamDir > 0 ? 4 : -beamH - 4, len + 44, beamH);

        ctx.strokeStyle = isN
          ? 'rgba(46, 242, 163, ' + (pulse + 0.14).toFixed(2) + ')'
          : 'rgba(255, 122, 69, ' + (pulse + 0.14).toFixed(2) + ')';
        ctx.lineWidth = 1.3;
        ctx.setLineDash([7, 9]);
        ctx.lineDashOffset = -t * 24;
        ctx.strokeRect(-len * 0.5 - 22, beamDir > 0 ? 6 : -beamH - 4, len + 44, beamH);
        ctx.setLineDash([]);

        // Copper housing bar
        ctx.fillStyle = '#201712';
        ctx.strokeStyle = COLORS.copper;
        ctx.lineWidth = 2;
        roundedRectPath(ctx, -len * 0.5 - 6, -9, len + 12, 18, 8);
        ctx.fill();
        ctx.stroke();

        // Luminous inner polarity strip
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        roundedRectPath(ctx, -len * 0.5 + 2, -4, len - 4, 8, 4);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Etched N / S badges along strip
        ctx.fillStyle = '#07120e';
        ctx.font = 'bold 11px "SF Mono", Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var badges = Math.max(2, Math.floor(len / 75));
        for (var b = 0; b < badges; b++) {
          var bx = lerp(-len * 0.5 + 26, len * 0.5 - 26, badges === 1 ? 0.5 : b / (badges - 1));
          ctx.fillStyle = '#0a1418';
          ctx.beginPath();
          ctx.arc(bx, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.fillText(m.polarity, bx, 0.5);
        }

        ctx.restore();
        ctx.restore();
        continue;
      }

      // Draw track for moving poles
      if (m.type === 'mover') {
        ctx.strokeStyle = 'rgba(216, 150, 96, 0.35)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();

        ctx.strokeStyle = isN ? 'rgba(46, 242, 163, 0.4)' : 'rgba(255, 122, 69, 0.4)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Track end-cap rivets
        var ends = [{ x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 }];
        for (var ei = 0; ei < 2; ei++) {
          ctx.fillStyle = COLORS.copperDark;
          ctx.strokeStyle = COLORS.copperLight;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(ends[ei].x, ends[ei].y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      var st = getMagnetState(m, t);

      // Draw pendulum pivot & braided bronze arm
      if (m.type === 'pendulum') {
        // Faint swing arc guide
        ctx.strokeStyle = 'rgba(216, 150, 96, 0.14)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.arc(m.px, m.py, m.length, Math.PI * 0.5 - m.amp, Math.PI * 0.5 + m.amp);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bronze rod
        ctx.strokeStyle = COLORS.copper;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(m.px, m.py);
        ctx.lineTo(st.x, st.y);
        ctx.stroke();

        // Pivot hub
        ctx.fillStyle = '#251a13';
        ctx.strokeStyle = COLORS.copperLight;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.px, m.py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Outer magnetic field range ring (subtle concentric sacred aura)
      var auraGrad = ctx.createRadialGradient(st.x, st.y, st.r, st.x, st.y, m.range);
      auraGrad.addColorStop(0, isN ? 'rgba(46, 242, 163, 0.16)' : 'rgba(255, 122, 69, 0.16)');
      auraGrad.addColorStop(0.55, isN ? 'rgba(46, 242, 163, 0.045)' : 'rgba(255, 122, 69, 0.045)');
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(st.x, st.y, m.range, 0, Math.PI * 2);
      ctx.fill();

      // Rotating dashed outer field boundary
      ctx.strokeStyle = isN ? 'rgba(46, 242, 163, 0.22)' : 'rgba(255, 122, 69, 0.22)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([7, 11]);
      ctx.lineDashOffset = (isN ? -1 : 1) * t * 18;
      ctx.beginPath();
      ctx.arc(st.x, st.y, m.range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner pulsing wave ring inside field
      var waveR = st.r + ((t * 58 + i * 70) % (m.range - st.r));
      var waveAlpha = (1 - (waveR - st.r) / (m.range - st.r)) * 0.22;
      ctx.strokeStyle = (isN ? 'rgba(46, 242, 163, ' : 'rgba(255, 122, 69, ') + waveAlpha.toFixed(2) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(st.x, st.y, waveR, 0, Math.PI * 2);
      ctx.stroke();

      // Solid pole core housing (copper bezel + luminous crystal core)
      ctx.shadowColor = col;
      ctx.shadowBlur = 18;
      var coreGrad = ctx.createRadialGradient(st.x - st.r * 0.25, st.y - st.r * 0.25, 2, st.x, st.y, st.r);
      coreGrad.addColorStop(0, coreCol);
      coreGrad.addColorStop(0.5, col);
      coreGrad.addColorStop(1, deepCol);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Brushed copper outer bezel
      ctx.strokeStyle = COLORS.copperLight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.stroke();

      // Inner dark rune disk + crisp N/S glyph
      ctx.fillStyle = 'rgba(7, 14, 17, 0.72)';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r * 0.56, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreCol;
      ctx.font = 'bold ' + Math.round(st.r * 0.72) + 'px "SF Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.polarity, st.x, st.y + 1);

      ctx.restore();
    }
  }

  function drawMagneticFluxRibbons() {
    if (state.respawnTimer > 0) return;
    var links = state.lastForces.links;
    if (!links || links.length === 0) return;

    var m = state.monk;
    var t = state.time;

    for (var i = 0; i < links.length; i++) {
      var lk = links[i];
      var intensity = clamp(lk.u * 1.15, 0.12, 1);
      var ax = lk.anchor.x;
      var ay = lk.anchor.y;
      var mx = m.x;
      var my = m.y;

      var dx = mx - ax;
      var dy = my - ay;
      var dist = Math.max(1, lk.dist);
      var perpX = -dy / dist;
      var perpY = dx / dist;

      // Color coding: REPEL = electric same-color push beam; ATTRACT = warm harmonic pull beam
      var mainCol = lk.same
        ? (m.polarity === 'N' ? COLORS.N : COLORS.S)
        : (lk.magnet.polarity === 'N' ? '#ff9f66' : '#6cf7c5');
      var accentCol = lk.same
        ? (m.polarity === 'N' ? '#baffea' : '#ffe0cf')
        : '#ffe8b6';

      ctx.save();
      ctx.lineCap = 'round';

      // Draw 3 curved dipole flux ribbons (center + 2 bowing side arcs)
      var bows = [-1, 0, 1];
      for (var b = 0; b < bows.length; b++) {
        var side = bows[b];
        var wobble = Math.sin(t * (lk.same ? 11 : 7) + b * 2.1 + i) * (6 + intensity * 7);
        var bend = side * (22 + dist * 0.14) + wobble;
        var cx = (ax + mx) * 0.5 + perpX * bend;
        var cy = (ay + my) * 0.5 + perpY * bend;

        // Soft glowing underlay
        ctx.strokeStyle = mainCol;
        ctx.globalAlpha = (side === 0 ? 0.32 : 0.19) * intensity;
        ctx.lineWidth = (side === 0 ? 6.5 : 4) * (0.55 + intensity * 0.6);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(cx, cy, mx, my);
        ctx.stroke();

        // Animated flowing energy dashed core
        ctx.strokeStyle = accentCol;
        ctx.globalAlpha = (side === 0 ? 0.85 : 0.55) * intensity;
        ctx.lineWidth = (side === 0 ? 2.4 : 1.5) * (0.6 + intensity * 0.5);
        ctx.setLineDash(lk.same ? [10, 12] : [14, 10]);
        // Motion flows OUTWARD from pole to monk when repelling, INWARD from monk to pole when attracting!
        ctx.lineDashOffset = lk.same ? -t * 140 : t * 115;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(cx, cy, mx, my);
        ctx.stroke();
      }

      ctx.setLineDash([]);

      // Directional Force Chevrons marching along center flux line
      var chevCount = dist > 140 ? 3 : 2;
      var flowDir = lk.same ? 1 : -1;
      for (var c = 0; c < chevCount; c++) {
        var phase = ((t * (lk.same ? 1.5 : 1.15) * flowDir + c / chevCount) % 1 + 1) % 1;
        var px = lerp(ax, mx, phase);
        var py = lerp(ay, my, phase);
        var ang = Math.atan2(dy * flowDir, dx * flowDir);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.strokeStyle = accentCol;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * intensity * 0.92;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-6, -5.5);
        ctx.lineTo(3, 0);
        ctx.lineTo(-6, 5.5);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  function drawRelicAndExit() {
    var c = state.chamber;
    var t = state.time;

    // 1. Jade Relic
    if (c.relic && !state.relicTakenRun) {
      var rx = c.relic.x;
      var ry = c.relic.y + Math.sin(t * 3.1) * 5.5;
      var banked = Boolean(save.relics[c.id]);

      ctx.save();
      ctx.translate(rx, ry);

      // Subtle golden filigree halo
      ctx.strokeStyle = banked ? 'rgba(130, 240, 195, 0.3)' : 'rgba(242, 199, 119, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 21 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();

      // Faceted Jade Lotus Gem
      ctx.rotate(Math.sin(t * 1.6) * 0.14);
      if (!banked) {
        ctx.shadowColor = COLORS.relic;
        ctx.shadowBlur = 16;
      }
      ctx.fillStyle = banked ? 'rgba(73, 247, 181, 0.28)' : COLORS.relic;
      ctx.strokeStyle = banked ? 'rgba(200, 255, 234, 0.55)' : COLORS.relicCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(11, -3);
      ctx.lineTo(7, 13);
      ctx.lineTo(0, 16);
      ctx.lineTo(-7, 13);
      ctx.lineTo(-11, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner crystal facet line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();
    }

    // 2. Sanctuary Gate (Exit Portal)
    var ex = c.exit.x;
    var ey = c.exit.y;
    ctx.save();
    ctx.translate(ex, ey);

    // Outer radiant lotus glow
    var glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
    glow.addColorStop(0, 'rgba(242, 224, 155, 0.45)');
    glow.addColorStop(0.5, 'rgba(46, 242, 163, 0.2)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    // Rotating sacred copper & jade rings
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = COLORS.exitGold;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, EXIT_R + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-t * 1.4);
    ctx.strokeStyle = COLORS.N;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, EXIT_R - 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Luminous inner temple portal core
    var coreG = ctx.createRadialGradient(0, 0, 2, 0, 0, EXIT_R - 9);
    coreG.addColorStop(0, '#fffdf0');
    coreG.addColorStop(0.55, '#83ffd0');
    coreG.addColorStop(1, 'rgba(20, 95, 76, 0.25)');
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(0, 0, EXIT_R - 9, 0, Math.PI * 2);
    ctx.fill();

    // Subtle label below gate
    ctx.fillStyle = 'rgba(242, 219, 165, 0.72)';
    ctx.font = 'bold 10px "SF Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SANCTUARY', 0, EXIT_R + 18);

    ctx.restore();
  }

  function drawMonk() {
    if (state.respawnTimer > 0) {
      // Reform swirl preview at spawn during 0.35s respawn
      var prog = 1 - state.respawnTimer / RESPAWN_TIME;
      var sp = state.chamber.spawn;
      var colR = state.chamber.startPolarity === 'N' ? COLORS.N : COLORS.S;
      ctx.save();
      ctx.strokeStyle = colR;
      ctx.globalAlpha = prog * 0.85;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, lerp(38, MONK_R, prog), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    var m = state.monk;
    var isN = m.polarity === 'N';
    var polCol = isN ? COLORS.N : COLORS.S;
    var polCore = isN ? COLORS.NCore : COLORS.SCore;

    // Energy trail behind floating monk
    for (var ti = 0; ti < state.trail.length; ti++) {
      var tr = state.trail[ti];
      ctx.fillStyle = tr.polarity === 'N' ? COLORS.N : COLORS.S;
      ctx.globalAlpha = tr.alpha * 0.24;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, MONK_R * (0.28 + tr.alpha * 0.42), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    var bob = Math.sin(state.time * 4.5) * 1.6;
    ctx.translate(m.x, m.y + bob);
    ctx.rotate(m.tilt);

    // Outer magnetic halo ring
    ctx.shadowColor = polCol;
    ctx.shadowBlur = 16 + state.flipFlash * 16;
    ctx.strokeStyle = polCol;
    ctx.lineWidth = 2.8 + state.flipFlash * 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, MONK_R + 4.5 + state.flipFlash * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Two tiny orbiting prayer beads on the magnetic halo
    for (var b = 0; b < 2; b++) {
      var ba = state.time * (isN ? 3.2 : -3.2) + b * Math.PI;
      var bx = Math.cos(ba) * (MONK_R + 4.5);
      var by = Math.sin(ba) * (MONK_R + 4.5);
      ctx.fillStyle = polCore;
      ctx.beginPath();
      ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Copper-and-jade automaton monk chassis
    var bodyGrad = ctx.createRadialGradient(-5, -6, 2, 0, 0, MONK_R);
    bodyGrad.addColorStop(0, '#f4c69a');
    bodyGrad.addColorStop(0.55, '#c47e49');
    bodyGrad.addColorStop(1, '#5c361b');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, MONK_R, 0, Math.PI * 2);
    ctx.fill();

    // Jade robe collar arc at base
    ctx.fillStyle = isN ? '#14523d' : '#5e2916';
    ctx.beginPath();
    ctx.arc(0, 2, MONK_R - 1.5, 0.28, Math.PI - 0.28);
    ctx.fill();

    // Copper monk crown / forehead jewel
    ctx.fillStyle = polCol;
    ctx.beginPath();
    ctx.arc(0, -MONK_R + 4.2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Obsidian face visor
    ctx.fillStyle = '#091115';
    ctx.strokeStyle = 'rgba(243, 193, 147, 0.45)';
    ctx.lineWidth = 1.2;
    roundedRectPath(ctx, -11.5, -6.5, 23, 12.5, 6);
    ctx.fill();
    ctx.stroke();

    // Expressive glowing automaton eyes!
    var exOff = clamp(m.lookX * 2.4, -2.5, 2.5);
    var eyOff = clamp(m.lookY * 1.6, -1.6, 1.6);
    var blinking = m.blinkTimer < 0;

    ctx.fillStyle = polCore;
    ctx.strokeStyle = polCore;
    ctx.shadowColor = polCol;
    ctx.shadowBlur = 7;

    if (m.mood === 'joy') {
      // Happy glowing crescent eyes (^ ^)
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      for (var sideJ = -1; sideJ <= 1; sideJ += 2) {
        var cxJ = sideJ * 4.6 + exOff * 0.4;
        ctx.beginPath();
        ctx.arc(cxJ, 0.5, 3, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (blinking) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7 + exOff, -0.5 + eyOff);
      ctx.lineTo(-2.5 + exOff, -0.5 + eyOff);
      ctx.moveTo(2.5 + exOff, -0.5 + eyOff);
      ctx.lineTo(7 + exOff, -0.5 + eyOff);
      ctx.stroke();
    } else {
      var eyeH = m.mood === 'thrill' ? 3.8 : 3.0;
      var eyeW = m.mood === 'thrill' ? 2.9 : 2.5;
      for (var side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.ellipse(side * 4.6 + exOff, -0.5 + eyOff, eyeW, eyeH, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  function drawEffects() {
    // Flip shockwave rings
    for (var i = 0; i < state.flipRings.length; i++) {
      var r = state.flipRings[i];
      var a = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 2.5 * a + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp particles
    for (var p = 0; p < state.particles.length; p++) {
      var pt = state.particles[p];
      var pa = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = pa;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * pa), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // =========================================================================
  // INTERACTIVE ON-CANVAS TUTORIAL OVERLAY & PULSING FORCE ARROWS
  // =========================================================================
  function drawPulsingArrow(x1, y1, x2, y2, color, label) {
    var pulse = 0.65 + 0.35 * Math.sin(state.time * 6.5);
    var dx = x2 - x1;
    var dy = y2 - y1;
    var ang = Math.atan2(dy, dx);

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.5) * 13, y2 - Math.sin(ang - 0.5) * 13);
    ctx.lineTo(x2 - Math.cos(ang + 0.5) * 13, y2 - Math.sin(ang + 0.5) * 13);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    if (label) {
      ctx.font = 'bold 12px "SF Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#091115';
      var lx = (x1 + x2) * 0.5;
      var ly = (y1 + y2) * 0.5 - 14;
      var tw = ctx.measureText(label).width + 14;
      roundedRectPath(ctx, lx - tw * 0.5, ly - 10, tw, 20, 6);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }

  function drawInteractiveTutorial() {
    if (state.mode !== 'playing' || state.modalOpen) return;
    var prompt = getTutorialPrompt();
    if (!prompt) return;

    var m = state.monk;
    var tut = state.chamber.tutorial;

    // 1. Live pulsing magnetic force arrows in world space!
    if (tut === 'chamber1') {
      var poleX = 620;
      var poleY = 325;
      if (state.tutorialStep === 1) {
        // Show push arrow away from Mint pole while Mint
        drawPulsingArrow(poleX - 45, poleY + 18, poleX - 150, poleY + 58, COLORS.N, 'SAME = REPEL');
      } else if (state.tutorialStep === 2) {
        if (m.polarity === 'N') {
          drawPulsingArrow(m.x + 28, m.y - 10, m.x + 125, m.y - 45, COLORS.S, 'FLIP TO AMBER!');
        } else {
          drawPulsingArrow(m.x + 24, m.y - 10, poleX - 42, poleY + 12, COLORS.S, 'ATTRACTING!');
        }
      } else if (state.tutorialStep === 3) {
        // Show slingshot trajectory arrow from pole toward Sanctuary Gate!
        drawPulsingArrow(poleX + 38, poleY - 10, poleX + 195, poleY - 58, COLORS.N, 'FLIP MINT · SLINGSHOT!');
      }
    } else if (tut === 'chamber2') {
      if (state.tutorialStep === 1) {
        drawPulsingArrow(310, 345, 340, 175, COLORS.S, m.polarity === 'N' ? 'FLIP AMBER ↑' : 'CLINGING!');
      } else if (state.tutorialStep === 2) {
        drawPulsingArrow(500, 225, 620, 175, COLORS.N, m.polarity === 'S' ? 'FLIP MINT →' : 'GLIDING!');
      } else {
        drawPulsingArrow(790, 225, 935, 180, COLORS.S, m.polarity === 'N' ? 'FLIP AMBER →' : 'TO THE GATE!');
      }
    }

    // 2. Floating Guided Step Banner (cleanly below HUD)
    ctx.save();
    var boxW = 790;
    var boxH = 82;
    var bx = (W - boxW) * 0.5;
    var by = 60;

    ctx.fillStyle = 'rgba(8, 16, 21, 0.88)';
    ctx.strokeStyle = 'rgba(46, 242, 163, 0.42)';
    ctx.lineWidth = 1.6;
    roundedRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.fill();
    ctx.stroke();

    // Step indicator pills on top-left of card
    ctx.font = 'bold 11px "SF Mono", Menlo, monospace';
    ctx.fillStyle = COLORS.copperLight;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(prompt.title, bx + 18, by + 20);

    // Step progress dots on top-right
    for (var d = 1; d <= prompt.total; d++) {
      var dotX = bx + boxW - 22 - (prompt.total - d) * 16;
      ctx.fillStyle = d <= prompt.step ? COLORS.N : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(dotX, by + 20, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main step instruction
    ctx.fillStyle = '#f0faf6';
    ctx.font = '600 15px "Avenir Next", "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(prompt.text, bx + 18, by + 44);

    // Subtle secondary hint
    ctx.fillStyle = '#97b8ad';
    ctx.font = '500 12.5px "Avenir Next", "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(prompt.sub, bx + 18, by + 65);
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (state.shakeTime > 0 && state.shakeMag > 0) {
      var sx = (Math.random() - 0.5) * 2 * state.shakeMag;
      var sy = (Math.random() - 0.5) * 2 * state.shakeMag;
      ctx.translate(sx, sy);
    }

    drawBackdrop();
    drawSolids();
    drawHazards();
    drawGates();
    drawMagnets();
    drawMagneticFluxRibbons();
    drawRelicAndExit();
    drawMonk();
    drawEffects();
    drawInteractiveTutorial();

    ctx.restore();
  }

  // =========================================================================
  // MAIN FIXED-TIMESTEP ANIMATION LOOP
  // =========================================================================
  var lastFrame = 0;
  var accum = 0;
  var FIXED_DT = 1 / 120;

  function loop(ts) {
    if (!lastFrame) lastFrame = ts;
    var elapsed = Math.min(0.05, (ts - lastFrame) / 1000);
    lastFrame = ts;

    accum += elapsed;
    while (accum >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      accum -= FIXED_DT;
    }

    render();
    window.requestAnimationFrame(loop);
  }

  // =========================================================================
  // INPUT & UI EVENT LISTENERS
  // =========================================================================
  window.addEventListener('keydown', function (e) {
    var code = e.code;

    if (code === 'Space' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'Tab') {
      e.preventDefault();
    }

    if (code === 'KeyA' || code === 'ArrowLeft') state.keys.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') state.keys.right = true;

    if (e.repeat) return;

    if (code === 'Escape') {
      if (state.modalOpen) closeModals();
      return;
    }

    if (code === 'KeyM') {
      toggleMute();
      return;
    }

    if (code === 'Tab') {
      if (state.modalOpen === 'drawer') closeModals();
      else openModal('drawer');
      return;
    }

    if (state.modalOpen) return;

    if (state.mode === 'title') {
      if (code === 'Space' || code === 'Enter') {
        sound.unlock();
        startChamber(save.currentChamber || 0, false);
      }
      return;
    }

    if (state.mode === 'clear') {
      if (code === 'Space' || code === 'Enter') {
        advanceToNextChamber();
      } else if (code === 'KeyR') {
        startChamber(state.chamberIndex, false);
      }
      return;
    }

    // Playing state
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') {
      flipPolarity();
    } else if (code === 'KeyR') {
      sound.unlock();
      resetMonkToSpawn(true);
    }
  });

  window.addEventListener('keyup', function (e) {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') state.keys.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') state.keys.right = false;
  });

  window.addEventListener('blur', function () {
    state.keys.left = false;
    state.keys.right = false;
  });

  // Left-click / tap directly on canvas flips polarity!
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    sound.unlock();
    if (state.mode === 'playing' && !state.modalOpen) {
      flipPolarity();
    }
  });

  function toggleMute() {
    sound.unlock();
    sound.muted = !sound.muted;
    save.muted = sound.muted;
    writeSave(save);
    if (sound.muted) sound.updateHum(0, false, false);
    updateHUD();
  }

  function advanceToNextChamber() {
    sound.unlock();
    var nextIdx = state.chamberIndex + 1 < CHAMBERS.length ? state.chamberIndex + 1 : 0;
    startChamber(nextIdx, false);
  }

  // Title buttons
  dom.btnPlay.addEventListener('click', function () {
    sound.unlock();
    startChamber(save.currentChamber || 0, false);
  });

  dom.btnTitleTutorial.addEventListener('click', function () {
    sound.unlock();
    startChamber(0, true);
  });

  dom.btnTitleChambers.addEventListener('click', function () {
    sound.unlock();
    openModal('drawer');
  });

  // HUD buttons
  dom.btnTutorial.addEventListener('click', function () {
    sound.unlock();
    openModal('tutorial');
  });

  dom.btnChambers.addEventListener('click', function () {
    sound.unlock();
    openModal('drawer');
  });

  dom.btnRestart.addEventListener('click', function () {
    sound.unlock();
    if (state.mode === 'playing') resetMonkToSpawn(true);
  });

  dom.btnMute.addEventListener('click', toggleMute);

  // Tutorial Modal buttons
  dom.btnReplayGuided.addEventListener('click', function () {
    sound.unlock();
    closeModals();
    startChamber(0, true);
  });

  dom.btnCloseTutorial.addEventListener('click', closeModals);

  // Chamber Clear buttons
  dom.btnNextChamber.addEventListener('click', advanceToNextChamber);

  dom.btnReplayChamber.addEventListener('click', function () {
    sound.unlock();
    startChamber(state.chamberIndex, false);
  });

  dom.btnClearChambers.addEventListener('click', function () {
    sound.unlock();
    openModal('drawer');
  });

  // Drawer buttons
  dom.btnCloseDrawer.addEventListener('click', closeModals);
  dom.drawerBackdrop.addEventListener('click', function (e) {
    if (e.target === dom.drawerBackdrop) closeModals();
  });

  dom.btnDrawerTutorial.addEventListener('click', function () {
    sound.unlock();
    closeModals();
    startChamber(0, true);
  });

  dom.btnResetSave.addEventListener('click', function () {
    save = {
      currentChamber: 0,
      cleared: {},
      relics: {},
      bestTime: {},
      muted: sound.muted,
      tutorialSeen: false
    };
    writeSave(save);
    buildChamberDrawer();
    updateHUD();
  });

  // =========================================================================
  // INITIALIZE LIVE BACKGROUND CHAMBER & START LOOP
  // =========================================================================
  loadChamber(save.currentChamber || 0);
  updateHUD();
  window.requestAnimationFrame(loop);
})(typeof globalThis !== 'undefined' ? globalThis : window);
