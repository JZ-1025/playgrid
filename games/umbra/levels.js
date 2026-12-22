// Twelve handcrafted chambers + sandbox starter layout
(function (global) {
  'use strict';

  const WORLD_W = 1100;
  const WORLD_H = 680;
  const BORDER = 36;

  const LEVELS = [
    // I. First Shade — wordless discovery of shadow vs sunlight
    {
      roman: 'I',
      name: 'First Shade',
      hint: 'move',
      spawn: { x: 305, y: 395 },
      portal: { x: 935, y: 310, r: 26 },
      lights: [
        { id: 's1', type: 'fixed', x: 135, y: 130, radius: 1450 }
      ],
      obstacles: [
        { type: 'circle', x: 240, y: 295, r: 48 },
        { type: 'circle', x: 495, y: 345, r: 54 },
        { type: 'circle', x: 720, y: 260, r: 58 }
      ],
      switches: [],
      levers: [],
      gates: [],
      pearls: [
        { x: 415, y: 565 },
        { x: 830, y: 535 }
      ]
    },

    // II. The Brass Rail — the big reveal: drag the sun!
    {
      roman: 'II',
      name: 'The Brass Rail',
      hint: 'drag',
      spawn: { x: 785, y: 525 },
      portal: { x: 250, y: 525, r: 26 },
      lights: [
        { id: 's1', type: 'line', x1: 155, y1: 105, x2: 945, y2: 105, t: 0.12, radius: 1450 }
      ],
      obstacles: [
        { type: 'rect', x: 550, y: 340, w: 175, h: 52, angle: 0 }
      ],
      switches: [],
      levers: [],
      gates: [],
      pearls: [
        { x: 925, y: 555 },
        { x: 550, y: 575 }
      ]
    },

    // III. The Sundial — 360-degree orbital sun sweeping
    {
      roman: 'III',
      name: 'The Sundial',
      hint: null,
      spawn: { x: 350, y: 505 },
      portal: { x: 765, y: 165, r: 26 },
      lights: [
        {
          id: 's1',
          type: 'arc',
          cx: 550,
          cy: 340,
          orbitR: 285,
          a1: 0,
          a2: Math.PI * 2,
          fullCircle: true,
          t: 0.875, // -45 deg (top-right)
          radius: 1450
        }
      ],
      obstacles: [
        { type: 'circle', x: 440, y: 260, r: 46 },
        { type: 'circle', x: 660, y: 260, r: 46 },
        { type: 'circle', x: 440, y: 420, r: 46 },
        { type: 'circle', x: 660, y: 420, r: 46 }
      ],
      switches: [],
      levers: [],
      gates: [],
      pearls: [
        { x: 335, y: 165 },
        { x: 765, y: 515 }
      ]
    },

    // IV. Moon-Eye — silver sigil blooms in darkness
    {
      roman: 'IV',
      name: 'Moon-Eye',
      hint: null,
      spawn: { x: 205, y: 340 },
      portal: { x: 965, y: 375, r: 26 },
      lights: [
        { id: 's1', type: 'line', x1: 150, y1: 95, x2: 950, y2: 95, t: 0.72, radius: 1450 }
      ],
      obstacles: [
        { type: 'circle', x: 350, y: 265, r: 52 },
        { type: 'circle', x: 545, y: 365, r: 44 },
        { type: 'circle', x: 720, y: 265, r: 52 },
        // Portal sanctuary walls leaving doorway at y: 280..385
        { type: 'rect', x: 865, y: 155, w: 22, h: 240, angle: 0 },
        { type: 'rect', x: 865, y: 520, w: 22, h: 256, angle: 0 }
      ],
      switches: [
        { id: 'sw1', kind: 'moon', x: 350, y: 465, r: 24 }
      ],
      levers: [],
      gates: [
        { x: 865, y: 333, w: 18, h: 118, angle: 0, requires: ['sw1'] }
      ],
      pearls: [
        { x: 350, y: 575 },
        { x: 540, y: 555 }
      ]
    },

    // V. Sun-Crystal — golden sigil demands light while you stay hidden
    {
      roman: 'V',
      name: 'Sun-Crystal',
      hint: null,
      spawn: { x: 465, y: 340 },
      portal: { x: 965, y: 340, r: 26 },
      lights: [
        { id: 's1', type: 'line', x1: 95, y1: 120, x2: 95, y2: 560, t: 0.5, radius: 1450 }
      ],
      obstacles: [
        { type: 'circle', x: 370, y: 340, r: 62 },
        { type: 'circle', x: 582, y: 248, r: 50 },
        { type: 'circle', x: 582, y: 432, r: 50 },
        // Portal sanctuary walls leaving doorway at y: 278..402
        { type: 'rect', x: 855, y: 156, w: 22, h: 244, angle: 0 },
        { type: 'rect', x: 855, y: 524, w: 22, h: 244, angle: 0 }
      ],
      switches: [
        { id: 'sw1', kind: 'sun', x: 565, y: 340, r: 24 }
      ],
      levers: [],
      gates: [
        { x: 855, y: 340, w: 18, h: 126, angle: 0, requires: ['sw1'] }
      ],
      pearls: [
        { x: 755, y: 165 },
        { x: 755, y: 515 }
      ]
    },

    // VI. The Clockwork — ride moving shadows across a sunlit gallery
    {
      roman: 'VI',
      name: 'The Clockwork',
      hint: null,
      spawn: { x: 265, y: 340 },
      portal: { x: 980, y: 340, r: 26 },
      lights: [
        { id: 's1', type: 'fixed', x: 88, y: 340, radius: 1450 }
      ],
      obstacles: [
        { type: 'rect', x: 205, y: 340, w: 34, h: 122, angle: 0 },
        { type: 'circle', x: 575, y: 135, r: 36 },
        { type: 'circle', x: 575, y: 545, r: 36 },
        // Moving brass clockwork spheres
        { type: 'patrolOrb', x1: 375, y1: 150, x2: 375, y2: 530, r: 50, speed: 0.72, phase: 0 },
        { type: 'orbitOrb', cx: 575, cy: 340, rx: 72, ry: 160, r: 52, speed: 0.62, phase: 1.5 },
        { type: 'patrolOrb', x1: 775, y1: 150, x2: 775, y2: 530, r: 50, speed: 0.76, phase: Math.PI }
      ],
      switches: [],
      levers: [],
      gates: [],
      pearls: [
        { x: 675, y: 115 },
        { x: 675, y: 565 },
        { x: 895, y: 520 }
      ]
    },

    // VII. Double Eclipse — two suns; intersect their shadows for true umbra
    {
      roman: 'VII',
      name: 'Double Eclipse',
      hint: null,
      spawn: { x: 295, y: 445 },
      portal: { x: 815, y: 185, r: 26 },
      lights: [
        { id: 's1', type: 'fixed', x: 125, y: 115, radius: 1450 },
        { id: 's2', type: 'line', x1: 975, y1: 115, x2: 975, y2: 565, t: 0.85, radius: 1450 }
      ],
      obstacles: [
        // Starting umbra pair
        { type: 'circle', x: 230, y: 315, r: 56 },
        { type: 'circle', x: 425, y: 465, r: 54 },
        // Central crossing pillars forming rich overlapping umbra pockets
        { type: 'circle', x: 355, y: 315, r: 50 },
        { type: 'circle', x: 490, y: 255, r: 58 },
        { type: 'circle', x: 665, y: 330, r: 58 },
        // Portal umbra pair
        { type: 'circle', x: 675, y: 170, r: 56 },
        { type: 'circle', x: 895, y: 255, r: 50 }
      ],
      switches: [],
      levers: [],
      gates: [],
      pearls: [
        { x: 560, y: 335 },
        { x: 755, y: 465 }
      ]
    },

    // VIII. The Masons — push obsidian blocks to carry your own shadow
    {
      roman: 'VIII',
      name: 'The Masons',
      hint: 'push',
      spawn: { x: 255, y: 340 },
      portal: { x: 965, y: 340, r: 26 },
      lights: [
        { id: 's1', type: 'fixed', x: 110, y: 340, radius: 1450 }
      ],
      obstacles: [
        { type: 'circle', x: 192, y: 340, r: 42 },
        { type: 'circle', x: 355, y: 255, r: 42 },
        // Pushable obsidian cubes
        { type: 'pushBlock', x: 325, y: 340, w: 66, h: 66 },
        { type: 'pushBlock', x: 445, y: 230, w: 66, h: 66 },
        // Portal sanctuary walls
        { type: 'rect', x: 860, y: 156, w: 22, h: 244, angle: 0 },
        { type: 'rect', x: 860, y: 524, w: 22, h: 244, angle: 0 }
      ],
      switches: [
        { id: 'sw1', kind: 'moon', x: 645, y: 195, r: 24 }
      ],
      levers: [],
      gates: [
        { x: 860, y: 340, w: 18, h: 126, angle: 0, requires: ['sw1'] }
      ],
      pearls: [
        { x: 645, y: 525 },
        { x: 760, y: 155 }
      ]
    },

    // IX. The Lantern Scarabs — total darkness patrolled by light-bearers
    {
      roman: 'IX',
      name: 'The Lantern Scarabs',
      hint: null,
      spawn: { x: 96, y: 340 },
      portal: { x: 995, y: 340, r: 26 },
      lights: [
        {
          id: 'sc1',
          type: 'scarab',
          path: [
            { x: 265, y: 150 },
            { x: 470, y: 150 },
            { x: 470, y: 530 },
            { x: 265, y: 530 }
          ],
          closed: true,
          speed: 118,
          t: 0.35,
          radius: 440
        },
        {
          id: 'sc2',
          type: 'scarab',
          path: [
            { x: 630, y: 530 },
            { x: 845, y: 530 },
            { x: 845, y: 150 },
            { x: 630, y: 150 }
          ],
          closed: true,
          speed: 122,
          t: 0.15,
          radius: 440
        }
      ],
      obstacles: [
        // Protective entryway sanctuary wall shielding spawn from all scarab angles
        { type: 'rect', x: 162, y: 340, w: 22, h: 220, angle: 0 },
        // Central divider with two wide arches
        { type: 'rect', x: 550, y: 115, w: 24, h: 162, angle: 0 },
        { type: 'rect', x: 550, y: 340, w: 24, h: 140, angle: 0 },
        { type: 'rect', x: 550, y: 565, w: 24, h: 162, angle: 0 },
        // Cover pillars inside both halls
        { type: 'circle', x: 365, y: 245, r: 44 },
        { type: 'circle', x: 365, y: 435, r: 44 },
        { type: 'circle', x: 735, y: 435, r: 44 },
        { type: 'circle', x: 820, y: 340, r: 42 },
        // Portal sanctuary walls
        { type: 'rect', x: 920, y: 156, w: 22, h: 244, angle: 0 },
        { type: 'rect', x: 920, y: 524, w: 22, h: 244, angle: 0 }
      ],
      switches: [
        { id: 'sw1', kind: 'sun', x: 735, y: 225, r: 24 }
      ],
      levers: [],
      gates: [
        { x: 920, y: 340, w: 18, h: 126, angle: 0, requires: ['sw1'], grace: 1.4 }
      ],
      pearls: [
        { x: 360, y: 340 },
        { x: 690, y: 105 },
        { x: 735, y: 575 }
      ]
    },

    // X. The Mill of Hours — giant rotating shutter wheel + harmonic timing
    {
      roman: 'X',
      name: 'The Mill of Hours',
      hint: 'lever',
      spawn: { x: 220, y: 340 },
      portal: { x: 965, y: 340, r: 26 },
      lights: [
        { id: 's1', type: 'fixed', x: 550, y: 340, radius: 1450 }
      ],
      obstacles: [
        {
          type: 'wheel',
          id: 'w1',
          cx: 550,
          cy: 340,
          blades: 4,
          innerR: 54,
          outerR: 158,
          thickness: 44,
          speed: 0.42,
          phase: 0 // blades at 0, 90, 180, 270 deg at t=0
        },
        // Outer sanctuary corner pillars
        { type: 'circle', x: 310, y: 165, r: 38 },
        { type: 'circle', x: 790, y: 165, r: 38 },
        { type: 'circle', x: 310, y: 515, r: 38 },
        { type: 'circle', x: 790, y: 515, r: 38 },
        // Portal sanctuary walls
        { type: 'rect', x: 880, y: 156, w: 22, h: 244, angle: 0 },
        { type: 'rect', x: 880, y: 524, w: 22, h: 244, angle: 0 }
      ],
      switches: [
        { id: 'sw1', kind: 'moon', x: 550, y: 100, r: 24 },
        { id: 'sw2', kind: 'sun', x: 675, y: 555, r: 24 }
      ],
      levers: [
        { id: 'lv1', x: 230, y: 120, r: 20, targetWheelId: 'w1' },
        { id: 'lv2', x: 810, y: 585, r: 20, targetWheelId: 'w1' }
      ],
      gates: [
        { x: 880, y: 340, w: 18, h: 126, angle: 0, requires: ['sw1', 'sw2'], grace: 1.15 }
      ],
      pearls: [
        { x: 550, y: 590 },
        { x: 145, y: 560 },
        { x: 765, y: 95 }
      ]
    },

    // XI. Twin Horizons — orbital arc + push block + moon-eye + sun-crystal
    {
      roman: 'XI',
      name: 'Twin Horizons',
      hint: null,
      spawn: { x: 350, y: 455 },
      portal: { x: 960, y: 493, r: 26 },
      lights: [
        {
          id: 's1',
          type: 'arc',
          cx: 550,
          cy: 340,
          orbitR: 280,
          a1: -Math.PI * 0.92,
          a2: -Math.PI * 0.08,
          fullCircle: false,
          t: 0.2,
          radius: 1450
        }
      ],
      obstacles: [
        { type: 'circle', x: 340, y: 330, r: 48 },
        { type: 'circle', x: 565, y: 225, r: 38 },
        { type: 'circle', x: 720, y: 315, r: 48 },
        // Pushable block to shade the Moon-Eye
        { type: 'pushBlock', x: 475, y: 430, w: 66, h: 66 },
        // Portal sanctuary walls leaving doorway around (865, 423)
        { type: 'rect', x: 865, y: 198, w: 22, h: 326, angle: 0 },
        { type: 'rect', x: 865, y: 568, w: 22, h: 164, angle: 0 }
      ],
      switches: [
        { id: 'sw1', kind: 'moon', x: 420, y: 555, r: 24 },
        { id: 'sw2', kind: 'sun', x: 680, y: 520, r: 24 }
      ],
      levers: [],
      gates: [
        { x: 865, y: 423, w: 18, h: 128, angle: 0, requires: ['sw1', 'sw2'], grace: 0.7 }
      ],
      pearls: [
        { x: 175, y: 565 },
        { x: 645, y: 375 },
        { x: 775, y: 590 }
      ]
    },

    // XII. The Grand Eclipse — twin opposing suns, inner orrery, grand central altar
    {
      roman: 'XII',
      name: 'The Grand Eclipse',
      hint: null,
      spawn: { x: 550, y: 570 },
      portal: { x: 550, y: 338, r: 28, isFinale: true },
      lights: [
        {
          id: 'sL',
          type: 'arc',
          cx: 550,
          cy: 340,
          orbitR: 440,
          a1: Math.PI * 0.86,
          a2: Math.PI * 1.14,
          fullCircle: false,
          t: 0.5, // starts at left (110, 340)
          radius: 1450
        },
        {
          id: 'sR',
          type: 'arc',
          cx: 550,
          cy: 340,
          orbitR: 440,
          a1: -Math.PI * 0.14,
          a2: Math.PI * 0.14,
          fullCircle: false,
          t: 0.5, // starts at right (990, 340)
          radius: 1450
        }
      ],
      obstacles: [
        // Central Eclipse Temple enclosing the Altar (open at bottom gate!)
        { type: 'rect', x: 482, y: 335, w: 20, h: 132, angle: 0 },
        { type: 'rect', x: 618, y: 335, w: 20, h: 132, angle: 0 },
        { type: 'rect', x: 550, y: 274, w: 156, h: 20, angle: 0 },
        // Starting double-umbra sanctuary pillars
        { type: 'circle', x: 425, y: 505, r: 50 },
        { type: 'circle', x: 675, y: 505, r: 50 },
        // Mid-flank shadow pillars
        { type: 'circle', x: 285, y: 255, r: 48 },
        { type: 'circle', x: 815, y: 255, r: 48 },
        { type: 'circle', x: 350, y: 385, r: 42 },
        { type: 'circle', x: 750, y: 385, r: 42 },
        // Orbiting Twin Orrery Spheres
        { type: 'orbitOrb', cx: 550, cy: 340, rx: 200, ry: 175, r: 36, speed: 0.45, phase: 0 },
        { type: 'orbitOrb', cx: 550, cy: 340, rx: 200, ry: 175, r: 36, speed: 0.45, phase: Math.PI }
      ],
      switches: [
        { id: 'sw1', kind: 'moon', x: 390, y: 170, r: 24 },
        { id: 'sw2', kind: 'sun', x: 710, y: 170, r: 24 }
      ],
      levers: [],
      gates: [
        { x: 550, y: 400, w: 120, h: 18, angle: 0, requires: ['sw1', 'sw2'], grace: 1.0 }
      ],
      pearls: [
        { x: 550, y: 115 },
        { x: 260, y: 555 },
        { x: 840, y: 555 }
      ]
    }
  ];

  const SANDBOX_PRESET = {
    roman: '∞',
    name: 'Orrery Sandbox',
    hint: null,
    isSandbox: true,
    spawn: { x: 550, y: 455 },
    portal: null,
    lights: [
      { id: 'sb1', type: 'free', x: 260, y: 190, radius: 1450 }
    ],
    obstacles: [
      { type: 'circle', x: 430, y: 330, r: 46 },
      { type: 'circle', x: 670, y: 330, r: 46 },
      { type: 'pushBlock', x: 550, y: 330, w: 64, h: 64 }
    ],
    switches: [],
    levers: [],
    gates: [],
    pearls: []
  };

  global.GAME_DATA = {
    WORLD_W,
    WORLD_H,
    BORDER,
    LEVELS,
    SANDBOX_PRESET
  };
})(typeof window !== 'undefined' ? window : globalThis);
