/* PRISM WEAVER — Optical Laser & Additive Color-Mixing Crystal Puzzle
 * Zero external dependencies. Runs offline via file:// and inside 16:9 iframes.
 */
(function (global) {
  'use strict';

  // ==================== COLOR & DIRECTION CONSTANTS ====================
  var DX = [0, 1, 0, -1]; // 0: UP, 1: RIGHT, 2: DOWN, 3: LEFT
  var DY = [-1, 0, 1, 0];
  var OPP = [2, 3, 0, 1];

  var COLOR_INFO = {
    1: { code: 'R', name: 'Red',     hex: '#ff3b5c', rgb: [255, 59, 92],   core: '#ffd6de' },
    2: { code: 'G', name: 'Green',   hex: '#22ff7a', rgb: [34, 255, 122],  core: '#d9ffe8' },
    4: { code: 'B', name: 'Blue',    hex: '#3a9bff', rgb: [58, 155, 255],  core: '#d8ecff' },
    3: { code: 'Y', name: 'Yellow',  hex: '#ffe64d', rgb: [255, 230, 77],  core: '#fff9cc' },
    5: { code: 'M', name: 'Magenta', hex: '#ff4dff', rgb: [255, 77, 255],  core: '#ffd9ff' },
    6: { code: 'C', name: 'Cyan',    hex: '#2cf7ff', rgb: [44, 247, 255],  core: '#d8feff' },
    7: { code: 'W', name: 'White',   hex: '#f5fbff', rgb: [238, 248, 255], core: '#ffffff' }
  };

  var PORTAL_STYLES = [
    { primary: '#c57aff', secondary: '#ffd166', label: 'I' },
    { primary: '#2cf2d5', secondary: '#ff7a96', label: 'II' }
  ];

  function reflectDir(dir, ori) {
    // ori 0 = '/' : UP<->RIGHT (0<->1), DOWN<->LEFT (2<->3) => dir ^ 1
    // ori 1 = '\' : UP<->LEFT  (0<->3), RIGHT<->DOWN (1<->2) => 3 - dir
    return ori === 0 ? (dir ^ 1) : (3 - dir);
  }

  // ==================== 12 HANDCRAFTED PUZZLES ====================
  var LEVELS = [
    // STAGE 1: Interactive Tutorial 1 — Rotation
    {
      id: 1,
      name: 'First Reflection',
      tag: 'Tutorial 1 · Rotate',
      cols: 7,
      rows: 5,
      inventory: { mirror: 0, splitter: 0 },
      tutorialType: 'rotate',
      bannerTag: 'TUTORIAL 1',
      bannerText: 'Click the glowing Mirror to rotate it and bounce the Red laser into the Target Crystal!',
      pieces: [
        { x: 1, y: 3, type: 'emitter', color: 1, dir: 1 },
        { x: 5, y: 1, type: 'target', color: 1 },
        { x: 5, y: 3, type: 'mirror', ori: 1 },
        { x: 3, y: 1, type: 'wall' }
      ],
      solution: {
        rotations: [{ x: 5, y: 3, ori: 0 }],
        placements: []
      }
    },

    // STAGE 2: Interactive Tutorial 2 — Inventory Placement
    {
      id: 2,
      name: 'Place & Aim',
      tag: 'Tutorial 2 · Inventory',
      cols: 7,
      rows: 5,
      inventory: { mirror: 1, splitter: 0 },
      tutorialType: 'place',
      bannerTag: 'TUTORIAL 2',
      bannerText: 'Select the spare Mirror from the bottom tray and click the marked tile to place it!',
      pieces: [
        { x: 1, y: 1, type: 'emitter', color: 2, dir: 1 },
        { x: 5, y: 1, type: 'mirror', ori: 1, fixed: true },
        { x: 1, y: 3, type: 'target', color: 2 },
        { x: 3, y: 2, type: 'wall' }
      ],
      solution: {
        rotations: [],
        placements: [{ x: 5, y: 3, type: 'mirror', ori: 0 }]
      }
    },

    // STAGE 3: Interactive Tutorial 3 — Additive RGB Color Mixing
    {
      id: 3,
      name: 'Color Alchemy',
      tag: 'Tutorial 3 · Mixing',
      cols: 8,
      rows: 5,
      inventory: { mirror: 1, splitter: 0 },
      tutorialType: 'mix',
      bannerTag: 'TUTORIAL 3',
      bannerText: 'Guide BOTH Red and Blue beams into the Magenta Crystal (R + B = Magenta)!',
      pieces: [
        { x: 1, y: 1, type: 'emitter', color: 1, dir: 1 },
        { x: 1, y: 3, type: 'emitter', color: 4, dir: 1 },
        { x: 5, y: 2, type: 'target', color: 5 },
        { x: 5, y: 1, type: 'mirror', ori: 0 },
        { x: 3, y: 2, type: 'wall' }
      ],
      solution: {
        rotations: [{ x: 5, y: 1, ori: 1 }],
        placements: [{ x: 5, y: 3, type: 'mirror', ori: 0 }]
      }
    },

    // STAGE 4: Introduces Beam Splitters
    {
      id: 4,
      name: 'Twin Beams',
      tag: 'Beam Splitters',
      cols: 8,
      rows: 5,
      inventory: { mirror: 0, splitter: 1 },
      bannerTag: 'NEW PIECE',
      bannerText: 'Beam Splitters pass light straight through AND reflect a 90° copy. Power both Green crystals!',
      pieces: [
        { x: 0, y: 2, type: 'emitter', color: 2, dir: 1 },
        { x: 7, y: 2, type: 'target', color: 2 },
        { x: 6, y: 4, type: 'target', color: 2 },
        { x: 3, y: 4, type: 'mirror', ori: 0 },
        { x: 5, y: 0, type: 'wall' },
        { x: 5, y: 1, type: 'wall' },
        { x: 6, y: 3, type: 'wall' },
        { x: 1, y: 4, type: 'wall' }
      ],
      solution: {
        rotations: [{ x: 3, y: 4, ori: 1 }],
        placements: [{ x: 3, y: 2, type: 'splitter', ori: 1 }]
      }
    },

    // STAGE 5: Yellow Mixing + Dual Purity
    {
      id: 5,
      name: 'Golden Cross',
      tag: 'Yellow Mixing',
      cols: 8,
      rows: 6,
      inventory: { mirror: 1, splitter: 1 },
      bannerTag: 'RGB ALCHEMY',
      bannerText: 'Combine Red + Green into the Yellow Crystal while keeping both pure Red and Green crystals lit.',
      pieces: [
        { x: 0, y: 1, type: 'emitter', color: 1, dir: 1 },
        { x: 0, y: 4, type: 'emitter', color: 2, dir: 1 },
        { x: 7, y: 1, type: 'target', color: 1 },
        { x: 7, y: 4, type: 'target', color: 2 },
        { x: 4, y: 2, type: 'target', color: 3 },
        { x: 4, y: 1, type: 'splitter', ori: 0 },
        { x: 4, y: 3, type: 'wall' },
        { x: 6, y: 2, type: 'wall' }
      ],
      solution: {
        rotations: [{ x: 4, y: 1, ori: 1 }],
        placements: [
          { x: 2, y: 4, type: 'splitter', ori: 0 },
          { x: 2, y: 2, type: 'mirror', ori: 0 }
        ]
      }
    },

    // STAGE 6: Color Filters & Separating White Light
    {
      id: 6,
      name: 'Chromatic Gate',
      tag: 'Color Filters',
      cols: 9,
      rows: 6,
      inventory: { mirror: 1, splitter: 2 },
      bannerTag: 'NEW PIECE',
      bannerText: 'Color Filters separate White light into pure R, G, and B channels. Mix Green + Blue to forge Cyan!',
      pieces: [
        { x: 0, y: 2, type: 'emitter', color: 7, dir: 1 },
        { x: 4, y: 0, type: 'wall' },
        { x: 4, y: 1, type: 'filter', color: 1 },
        { x: 4, y: 2, type: 'wall' },
        { x: 4, y: 3, type: 'filter', color: 4 },
        { x: 4, y: 4, type: 'filter', color: 2 },
        { x: 4, y: 5, type: 'wall' },
        { x: 6, y: 1, type: 'target', color: 1 },
        { x: 7, y: 3, type: 'target', color: 6 },
        { x: 2, y: 1, type: 'mirror', ori: 1 },
        { x: 3, y: 4, type: 'mirror', ori: 0 },
        { x: 7, y: 4, type: 'mirror', ori: 1 }
      ],
      solution: {
        rotations: [
          { x: 2, y: 1, ori: 0 },
          { x: 3, y: 4, ori: 1 },
          { x: 7, y: 4, ori: 0 }
        ],
        placements: [
          { x: 2, y: 2, type: 'splitter', ori: 0 },
          { x: 3, y: 2, type: 'mirror', ori: 1 },
          { x: 3, y: 3, type: 'splitter', ori: 1 }
        ]
      }
    },

    // STAGE 7: Linked Portals
    {
      id: 7,
      name: 'Quantum Leap',
      tag: 'Linked Portals',
      cols: 9,
      rows: 6,
      inventory: { mirror: 1, splitter: 2 },
      bannerTag: 'NEW PIECE',
      bannerText: 'Linked Portals teleport beams across walls preserving color and direction. Send two beams at 90°!',
      pieces: [
        { x: 0, y: 1, type: 'emitter', color: 4, dir: 1 },
        { x: 0, y: 4, type: 'emitter', color: 1, dir: 1 },
        { x: 4, y: 0, type: 'wall' },
        { x: 4, y: 1, type: 'wall' },
        { x: 4, y: 2, type: 'wall' },
        { x: 4, y: 3, type: 'wall' },
        { x: 4, y: 4, type: 'wall' },
        { x: 4, y: 5, type: 'wall' },
        { x: 2, y: 2, type: 'portal', pairId: 0 },
        { x: 6, y: 2, type: 'portal', pairId: 0 },
        { x: 6, y: 5, type: 'target', color: 4 },
        { x: 8, y: 2, type: 'target', color: 1 },
        { x: 7, y: 4, type: 'target', color: 5 },
        { x: 2, y: 1, type: 'mirror', ori: 0 },
        { x: 1, y: 2, type: 'mirror', ori: 1 }
      ],
      solution: {
        rotations: [
          { x: 2, y: 1, ori: 1 },
          { x: 1, y: 2, ori: 0 }
        ],
        placements: [
          { x: 1, y: 4, type: 'mirror', ori: 0 },
          { x: 6, y: 4, type: 'splitter', ori: 1 },
          { x: 7, y: 2, type: 'splitter', ori: 1 }
        ]
      }
    },

    // STAGE 8: Three-Color White Mixing
    {
      id: 8,
      name: 'Triad Prism',
      tag: 'Pure White Light',
      cols: 9,
      rows: 6,
      inventory: { mirror: 0, splitter: 2 },
      bannerTag: 'TRIAD MIX',
      bannerText: 'Converge Red, Green, and Blue into Pure White (R + G + B = W) while lighting Yellow and Cyan!',
      pieces: [
        { x: 0, y: 1, type: 'emitter', color: 1, dir: 1 },
        { x: 4, y: 0, type: 'emitter', color: 2, dir: 2 },
        { x: 8, y: 1, type: 'emitter', color: 4, dir: 3 },
        { x: 3, y: 4, type: 'filter', color: 1 },
        { x: 5, y: 4, type: 'filter', color: 4 },
        { x: 2, y: 2, type: 'target', color: 3 },
        { x: 6, y: 3, type: 'target', color: 6 },
        { x: 4, y: 4, type: 'target', color: 7 },
        { x: 2, y: 1, type: 'mirror', ori: 0 },
        { x: 6, y: 1, type: 'mirror', ori: 1 },
        { x: 2, y: 4, type: 'mirror', ori: 0 },
        { x: 6, y: 4, type: 'mirror', ori: 1 }
      ],
      solution: {
        rotations: [
          { x: 2, y: 1, ori: 1 },
          { x: 6, y: 1, ori: 0 },
          { x: 2, y: 4, ori: 1 },
          { x: 6, y: 4, ori: 0 }
        ],
        placements: [
          { x: 4, y: 2, type: 'splitter', ori: 0 },
          { x: 4, y: 3, type: 'splitter', ori: 1 }
        ]
      }
    },

    // STAGE 9: Four Chambers — Dual Portals + Filter Gates
    {
      id: 9,
      name: 'Four Chambers',
      tag: 'Dual Portals',
      cols: 9,
      rows: 7,
      inventory: { mirror: 1, splitter: 2 },
      bannerTag: 'CHAMBERS',
      bannerText: 'Route White light through both Portal pairs and filter pure beams into the sealed vault.',
      pieces: [
        { x: 0, y: 1, type: 'emitter', color: 7, dir: 1 },
        // Vertical wall divider at x=4 with Blue Filter at (4,5)
        { x: 4, y: 0, type: 'wall' },
        { x: 4, y: 1, type: 'wall' },
        { x: 4, y: 2, type: 'wall' },
        { x: 4, y: 3, type: 'wall' },
        { x: 4, y: 4, type: 'wall' },
        { x: 4, y: 5, type: 'filter', color: 4 },
        { x: 4, y: 6, type: 'wall' },
        // Horizontal wall divider at y=3 with Red Filter at (6,3)
        { x: 0, y: 3, type: 'wall' },
        { x: 1, y: 3, type: 'wall' },
        { x: 2, y: 3, type: 'wall' },
        { x: 3, y: 3, type: 'wall' },
        { x: 5, y: 3, type: 'wall' },
        { x: 6, y: 3, type: 'filter', color: 1 },
        { x: 7, y: 3, type: 'wall' },
        { x: 8, y: 3, type: 'wall' },
        // Chamber filters
        { x: 7, y: 1, type: 'filter', color: 2 },
        { x: 2, y: 6, type: 'filter', color: 1 },
        // Portals
        { x: 3, y: 1, type: 'portal', pairId: 0 },
        { x: 5, y: 1, type: 'portal', pairId: 0 },
        { x: 3, y: 2, type: 'portal', pairId: 1 },
        { x: 0, y: 6, type: 'portal', pairId: 1 },
        // Targets
        { x: 8, y: 1, type: 'target', color: 2 },
        { x: 3, y: 6, type: 'target', color: 1 },
        { x: 6, y: 5, type: 'target', color: 5 },
        // Pre-placed rotatable
        { x: 1, y: 2, type: 'mirror', ori: 0 },
        { x: 1, y: 6, type: 'splitter', ori: 1 }
      ],
      solution: {
        rotations: [
          { x: 1, y: 2, ori: 1 },
          { x: 1, y: 6, ori: 0 }
        ],
        placements: [
          { x: 1, y: 1, type: 'splitter', ori: 1 },
          { x: 6, y: 1, type: 'splitter', ori: 1 },
          { x: 1, y: 5, type: 'mirror', ori: 0 }
        ]
      }
    },

    // STAGE 10: Reverse-Splitter Beam Combiner through Portal
    {
      id: 10,
      name: 'Prism Combiner',
      tag: 'Beam Synthesis',
      cols: 10,
      rows: 6,
      inventory: { mirror: 0, splitter: 3 },
      bannerTag: 'SYNTHESIS',
      bannerText: 'Use Splitters as Beam Combiners to weave Red, Green, and Blue into one White beam through the Portal!',
      pieces: [
        { x: 0, y: 2, type: 'emitter', color: 1, dir: 1 },
        { x: 1, y: 5, type: 'emitter', color: 2, dir: 0 },
        { x: 2, y: 0, type: 'emitter', color: 4, dir: 2 },
        // Wall barrier
        { x: 4, y: 0, type: 'wall' },
        { x: 4, y: 1, type: 'wall' },
        { x: 4, y: 2, type: 'wall' },
        { x: 4, y: 3, type: 'wall' },
        { x: 4, y: 4, type: 'wall' },
        { x: 4, y: 5, type: 'wall' },
        { x: 3, y: 1, type: 'wall' },
        { x: 3, y: 3, type: 'wall' },
        // Portals
        { x: 3, y: 2, type: 'portal', pairId: 0 },
        { x: 5, y: 2, type: 'portal', pairId: 0 },
        // Filters
        { x: 6, y: 1, type: 'filter', color: 1 },
        { x: 8, y: 3, type: 'filter', color: 4 },
        // Targets
        { x: 1, y: 0, type: 'target', color: 3 },
        { x: 2, y: 5, type: 'target', color: 7 },
        { x: 7, y: 2, type: 'target', color: 7 },
        { x: 6, y: 0, type: 'target', color: 1 },
        { x: 8, y: 5, type: 'target', color: 4 },
        // Pre-placed rotatable
        { x: 8, y: 2, type: 'mirror', ori: 0 }
      ],
      solution: {
        rotations: [{ x: 8, y: 2, ori: 1 }],
        placements: [
          { x: 1, y: 2, type: 'splitter', ori: 0 },
          { x: 2, y: 2, type: 'splitter', ori: 1 },
          { x: 6, y: 2, type: 'splitter', ori: 0 }
        ]
      }
    },

    // STAGE 11: Chromatic Tapestry — 5-Crystal Zero-Contamination Matrix
    {
      id: 11,
      name: 'Chromatic Tapestry',
      tag: 'Precision Matrix',
      cols: 10,
      rows: 7,
      inventory: { mirror: 0, splitter: 3 },
      bannerTag: 'PRECISION',
      bannerText: 'Weave Yellow, Cyan, Magenta, Green, and White simultaneously without over-saturating any crystal!',
      pieces: [
        { x: 0, y: 1, type: 'emitter', color: 1, dir: 1 },
        { x: 0, y: 3, type: 'emitter', color: 2, dir: 1 },
        { x: 0, y: 5, type: 'emitter', color: 4, dir: 1 },
        { x: 6, y: 3, type: 'wall' },
        { x: 2, y: 2, type: 'wall' },
        { x: 3, y: 4, type: 'wall' },
        { x: 9, y: 0, type: 'wall' },
        { x: 9, y: 6, type: 'wall' },
        { x: 8, y: 2, type: 'filter', color: 1 },
        { x: 8, y: 4, type: 'filter', color: 4 },
        { x: 4, y: 3, type: 'target', color: 2 },
        { x: 5, y: 3, type: 'target', color: 7 },
        { x: 7, y: 1, type: 'target', color: 3 },
        { x: 7, y: 5, type: 'target', color: 6 },
        { x: 8, y: 3, type: 'target', color: 5 },
        // Pre-placed rotatable
        { x: 8, y: 1, type: 'mirror', ori: 0 },
        { x: 8, y: 5, type: 'mirror', ori: 1 },
        { x: 2, y: 3, type: 'splitter', ori: 0 },
        { x: 3, y: 3, type: 'splitter', ori: 1 },
        { x: 5, y: 1, type: 'splitter', ori: 0 }
      ],
      solution: {
        rotations: [
          { x: 8, y: 1, ori: 1 },
          { x: 8, y: 5, ori: 0 },
          { x: 2, y: 3, ori: 1 },
          { x: 3, y: 3, ori: 0 },
          { x: 5, y: 1, ori: 1 }
        ],
        placements: [
          { x: 3, y: 1, type: 'splitter', ori: 0 },
          { x: 2, y: 5, type: 'splitter', ori: 1 },
          { x: 5, y: 5, type: 'splitter', ori: 0 }
        ]
      }
    },

    // STAGE 12: Grand Spectrum — Finale with ALL 7 Colors!
    {
      id: 12,
      name: 'Grand Spectrum',
      tag: 'Finale · All 7 Colors',
      cols: 10,
      rows: 7,
      inventory: { mirror: 1, splitter: 2 },
      bannerTag: 'FINALE',
      bannerText: 'Awaken all 7 crystals of the complete spectrum (R, G, B, Y, M, C, W) in one resonant symphony!',
      pieces: [
        { x: 0, y: 0, type: 'emitter', color: 1, dir: 2 },
        { x: 0, y: 3, type: 'emitter', color: 2, dir: 1 },
        { x: 0, y: 6, type: 'emitter', color: 4, dir: 0 },
        { x: 1, y: 2, type: 'wall' },
        { x: 5, y: 2, type: 'wall' },
        { x: 5, y: 4, type: 'wall' },
        { x: 9, y: 0, type: 'wall' },
        { x: 9, y: 6, type: 'wall' },
        // Portal Pair
        { x: 2, y: 4, type: 'portal', pairId: 0 },
        { x: 2, y: 3, type: 'portal', pairId: 0 },
        // Protective Filters
        { x: 3, y: 1, type: 'filter', color: 1 },
        { x: 3, y: 5, type: 'filter', color: 4 },
        // All 7 Target Crystals
        { x: 2, y: 1, type: 'target', color: 1 },
        { x: 3, y: 3, type: 'target', color: 2 },
        { x: 2, y: 5, type: 'target', color: 4 },
        { x: 4, y: 2, type: 'target', color: 5 },
        { x: 4, y: 3, type: 'target', color: 7 },
        { x: 6, y: 1, type: 'target', color: 3 },
        { x: 7, y: 5, type: 'target', color: 6 },
        // Pre-placed rotatable pieces
        { x: 0, y: 1, type: 'mirror', ori: 0 },
        { x: 0, y: 5, type: 'mirror', ori: 1 },
        { x: 1, y: 3, type: 'mirror', ori: 0 },
        { x: 4, y: 1, type: 'splitter', ori: 0 },
        { x: 4, y: 5, type: 'splitter', ori: 1 }
      ],
      solution: {
        rotations: [
          { x: 0, y: 1, ori: 1 },
          { x: 0, y: 5, ori: 0 },
          { x: 1, y: 3, ori: 1 },
          { x: 4, y: 1, ori: 1 },
          { x: 4, y: 5, ori: 0 }
        ],
        placements: [
          { x: 1, y: 4, type: 'mirror', ori: 1 },
          { x: 6, y: 3, type: 'splitter', ori: 0 },
          { x: 7, y: 3, type: 'splitter', ori: 1 }
        ]
      }
    }
  ];

  // ==================== CORE OPTICAL SIMULATION ENGINE ====================
  function createState(levelIndex) {
    var level = LEVELS[levelIndex];
    var grid = [];
    for (var y = 0; y < level.rows; y++) {
      var row = [];
      for (var x = 0; x < level.cols; x++) {
        row.push({ type: 'empty', x: x, y: y });
      }
      grid.push(row);
    }

    for (var i = 0; i < level.pieces.length; i++) {
      var p = level.pieces[i];
      var cell = {
        type: p.type,
        x: p.x,
        y: p.y,
        color: p.color || 0,
        dir: p.dir || 0,
        ori: p.ori || 0,
        fixed: !!p.fixed,
        pairId: p.pairId !== undefined ? p.pairId : -1,
        placed: false,
        visualAngle: (p.ori || 0) === 0 ? -Math.PI / 4 : Math.PI / 4
      };
      grid[p.y][p.x] = cell;
    }

    return {
      levelIndex: levelIndex,
      level: level,
      cols: level.cols,
      rows: level.rows,
      grid: grid,
      inventory: {
        mirror: level.inventory.mirror || 0,
        splitter: level.inventory.splitter || 0
      },
      moves: 0,
      solved: false
    };
  }

  function simulate(state) {
    var cols = state.cols;
    var rows = state.rows;
    var grid = state.grid;

    // Build portal twins map
    var portalsByPair = {};
    var portalTwin = {};
    var emitters = [];
    var targets = [];

    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var cell = grid[y][x];
        if (cell.type === 'emitter') {
          emitters.push(cell);
        } else if (cell.type === 'target') {
          targets.push(cell);
        } else if (cell.type === 'portal') {
          if (!portalsByPair[cell.pairId]) portalsByPair[cell.pairId] = [];
          portalsByPair[cell.pairId].push(cell);
        }
      }
    }

    for (var pairId in portalsByPair) {
      if (portalsByPair[pairId].length === 2) {
        var a = portalsByPair[pairId][0];
        var b = portalsByPair[pairId][1];
        portalTwin[a.x + ',' + a.y] = b;
        portalTwin[b.x + ',' + b.y] = a;
      }
    }

    // Half-segment color bitmasks: halfSeg[y][x][dir] = bitmask (0..7)
    // Directed flows for spark animation: flowSegments[] = { x1, y1, x2, y2, color, dir }
    var halfSeg = [];
    var targetReceived = [];
    for (var ry = 0; ry < rows; ry++) {
      var hRow = [];
      var tRow = [];
      for (var rx = 0; rx < cols; rx++) {
        hRow.push([0, 0, 0, 0]);
        tRow.push(0);
      }
      halfSeg.push(hRow);
      targetReceived.push(tRow);
    }

    var visited = new Uint8Array(cols * rows * 4 * 3);
    var queue = [];
    var flares = []; // { x, y, color, kind, offsetDir }
    var flowMap = {}; // key "x,y,d" -> colorMask for animated motes
    var iterations = 0;
    var maxStates = cols * rows * 4 * 3;

    function enqueue(x, y, dir, chIdx) {
      var key = ((y * cols + x) * 4 + dir) * 3 + chIdx;
      if (visited[key]) return;
      visited[key] = 1;
      queue.push([x, y, dir, chIdx]);
    }

    for (var e = 0; e < emitters.length; e++) {
      var em = emitters[e];
      for (var cIdx = 0; cIdx < 3; cIdx++) {
        if ((em.color & (1 << cIdx)) !== 0) {
          enqueue(em.x, em.y, em.dir, cIdx);
        }
      }
    }

    var head = 0;
    while (head < queue.length) {
      var item = queue[head++];
      var x = item[0];
      var y = item[1];
      var d = item[2];
      var chIdx = item[3];
      var ch = 1 << chIdx;
      iterations++;

      // Outgoing half-segment from (x, y) center to edge d
      halfSeg[y][x][d] |= ch;
      var fKey = x + ',' + y + ',' + d;
      flowMap[fKey] = (flowMap[fKey] || 0) | ch;

      var nx = x + DX[d];
      var ny = y + DY[d];

      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) {
        continue;
      }

      var nextCell = grid[ny][nx];
      if (nextCell.type === 'wall' || nextCell.type === 'emitter') {
        flares.push({ x: x, y: y, dir: d, color: ch, kind: 'wall' });
        continue;
      }

      // Incoming half-segment from edge OPP[d] to (nx, ny) center
      var inEdge = OPP[d];
      halfSeg[ny][nx][inEdge] |= ch;
      var fInKey = nx + ',' + ny + ',' + d + ',in';
      flowMap[fInKey] = (flowMap[fInKey] || 0) | ch;

      if (nextCell.type === 'empty') {
        enqueue(nx, ny, d, chIdx);
      } else if (nextCell.type === 'target') {
        targetReceived[ny][nx] |= ch;
        flares.push({ x: nx, y: ny, dir: d, color: ch, kind: 'crystal' });
        enqueue(nx, ny, d, chIdx);
      } else if (nextCell.type === 'filter') {
        if ((ch & nextCell.color) !== 0) {
          flares.push({ x: nx, y: ny, dir: d, color: ch, kind: 'filterPass' });
          enqueue(nx, ny, d, chIdx);
        } else {
          flares.push({ x: nx, y: ny, dir: d, color: ch, kind: 'filterBlock' });
        }
      } else if (nextCell.type === 'mirror') {
        var rDir = reflectDir(d, nextCell.ori);
        flares.push({ x: nx, y: ny, dir: rDir, color: ch, kind: 'mirror' });
        enqueue(nx, ny, rDir, chIdx);
      } else if (nextCell.type === 'splitter') {
        var sDir = reflectDir(d, nextCell.ori);
        flares.push({ x: nx, y: ny, dir: sDir, color: ch, kind: 'splitter' });
        enqueue(nx, ny, d, chIdx);
        enqueue(nx, ny, sDir, chIdx);
      } else if (nextCell.type === 'portal') {
        flares.push({ x: nx, y: ny, dir: d, color: ch, kind: 'portal' });
        var twin = portalTwin[nx + ',' + ny];
        if (twin) {
          flares.push({ x: twin.x, y: twin.y, dir: d, color: ch, kind: 'portal' });
          enqueue(twin.x, twin.y, d, chIdx);
        }
      }
    }

    // Aggregate target statuses
    var targetStates = [];
    var litCount = 0;
    for (var ti = 0; ti < targets.length; ti++) {
      var tgt = targets[ti];
      var rec = targetReceived[tgt.y][tgt.x];
      var satisfied = rec === tgt.color;
      var wrong = rec !== 0 && ((rec & ~tgt.color) !== 0);
      var partial = rec !== 0 && !satisfied && !wrong;
      if (satisfied) litCount++;
      targetStates.push({
        x: tgt.x,
        y: tgt.y,
        required: tgt.color,
        received: rec,
        satisfied: satisfied,
        wrong: wrong,
        partial: partial
      });
    }

    // Build merged flows array for beam mote rendering
    var flows = [];
    for (var k in flowMap) {
      var parts = k.split(',');
      var fx = parseInt(parts[0], 10);
      var fy = parseInt(parts[1], 10);
      var fd = parseInt(parts[2], 10);
      var isIn = parts.length === 4;
      flows.push({ x: fx, y: fy, dir: fd, isIn: isIn, color: flowMap[k] });
    }

    // Merge flares by tile+kind
    var flareMap = {};
    var mergedFlares = [];
    for (var fi = 0; fi < flares.length; fi++) {
      var fl = flares[fi];
      var fk = fl.x + ',' + fl.y + ',' + fl.kind + ',' + (fl.kind === 'wall' ? fl.dir : 0);
      if (!flareMap[fk]) {
        flareMap[fk] = { x: fl.x, y: fl.y, dir: fl.dir, color: fl.color, kind: fl.kind };
        mergedFlares.push(flareMap[fk]);
      } else {
        flareMap[fk].color |= fl.color;
      }
    }

    return {
      halfSeg: halfSeg,
      targetReceived: targetReceived,
      targets: targetStates,
      litCount: litCount,
      totalTargets: targets.length,
      allSolved: targets.length > 0 && litCount === targets.length,
      flares: mergedFlares,
      flows: flows,
      iterations: iterations,
      maxStates: maxStates
    };
  }

  // ==================== SMART HINT ENGINE ====================
  function getSmartHint(state) {
    var sol = state.level.solution;
    var grid = state.grid;
    var i, x, y, cell, p;

    // 1. Check if any player-placed piece is on a tile NOT in solution placements,
    //    or has the wrong piece type for that solution tile.
    var solPlaceMap = {};
    for (i = 0; i < sol.placements.length; i++) {
      p = sol.placements[i];
      solPlaceMap[p.x + ',' + p.y] = p;
    }

    for (y = 0; y < state.rows; y++) {
      for (x = 0; x < state.cols; x++) {
        cell = grid[y][x];
        if (cell.placed) {
          var targetP = solPlaceMap[x + ',' + y];
          if (!targetP || targetP.type !== cell.type) {
            return {
              action: 'remove',
              x: x,
              y: y,
              pieceType: cell.type,
              message: 'Right-click (or Pick Up) the highlighted ' + cap(cell.type) + ' to return it to the tray.'
            };
          }
        }
      }
    }

    // 2. Check pre-placed rotatable pieces that need rotation
    for (i = 0; i < sol.rotations.length; i++) {
      var rot = sol.rotations[i];
      cell = grid[rot.y][rot.x];
      if (cell.ori !== rot.ori) {
        return {
          action: 'rotate',
          x: rot.x,
          y: rot.y,
          targetOri: rot.ori,
          pieceType: cell.type,
          message: 'Click the highlighted ' + cap(cell.type) + ' to rotate it to ' + (rot.ori === 0 ? '/' : '\\') + '.'
        };
      }
    }

    // 3. Check player-placed pieces already on the right tile that need rotation
    for (i = 0; i < sol.placements.length; i++) {
      p = sol.placements[i];
      cell = grid[p.y][p.x];
      if (cell.placed && cell.type === p.type && cell.ori !== p.ori) {
        return {
          action: 'rotate',
          x: p.x,
          y: p.y,
          targetOri: p.ori,
          pieceType: p.type,
          message: 'Click the highlighted ' + cap(p.type) + ' to rotate it to ' + (p.ori === 0 ? '/' : '\\') + '.'
        };
      }
    }

    // 4. Check missing solution placements
    for (i = 0; i < sol.placements.length; i++) {
      p = sol.placements[i];
      cell = grid[p.y][p.x];
      if (cell.type === 'empty') {
        return {
          action: 'place',
          x: p.x,
          y: p.y,
          pieceType: p.type,
          targetOri: p.ori,
          message: 'Select a ' + cap(p.type) + ' from the tray and place it on the highlighted tile (' + (p.ori === 0 ? '/' : '\\') + ').'
        };
      }
    }

    return null;
  }

  function applyHintStep(state, hint) {
    if (!hint) return false;
    var cell = state.grid[hint.y][hint.x];
    if (hint.action === 'remove') {
      if (!cell.placed) return false;
      state.inventory[cell.type]++;
      state.grid[hint.y][hint.x] = { type: 'empty', x: hint.x, y: hint.y };
      state.moves++;
      return true;
    }
    if (hint.action === 'rotate') {
      if (cell.fixed || (cell.type !== 'mirror' && cell.type !== 'splitter')) return false;
      cell.ori = cell.ori === 0 ? 1 : 0;
      state.moves++;
      return true;
    }
    if (hint.action === 'place') {
      if (cell.type !== 'empty' || state.inventory[hint.pieceType] <= 0) return false;
      state.inventory[hint.pieceType]--;
      state.grid[hint.y][hint.x] = {
        type: hint.pieceType,
        x: hint.x,
        y: hint.y,
        ori: 0, // Player placement defaults to '/'
        fixed: false,
        placed: true,
        visualAngle: -Math.PI / 4
      };
      state.moves++;
      return true;
    }
    return false;
  }

  function cap(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // Export pure core for JSC verification & testing
  global.PrismWeaverCore = {
    DX: DX,
    DY: DY,
    OPP: OPP,
    COLOR_INFO: COLOR_INFO,
    LEVELS: LEVELS,
    reflectDir: reflectDir,
    createState: createState,
    simulate: simulate,
    getSmartHint: getSmartHint,
    applyHintStep: applyHintStep
  };

  // Stop here when running headless in JSC
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  // ==================== PROCEDURAL WEB AUDIO ENGINE ====================
  var SoundEngine = (function () {
    var ctx = null;
    var muted = false;
    var CHORD_FREQS = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98]; // C5 E5 G5 B5 D6 E6 G6

    function ensure() {
      if (muted) return null;
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function tone(freq, dur, type, gainVal, delay, freqEnd) {
      var c = ensure();
      if (!c) return;
      var now = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    return {
      isMuted: function () { return muted; },
      setMuted: function (m) { muted = !!m; },
      rotate: function () {
        tone(1160, 0.09, 'triangle', 0.085, 0, 1480);
        tone(2320, 0.06, 'sine', 0.04, 0.01, 2650);
      },
      place: function () {
        tone(460, 0.12, 'sine', 0.11, 0, 620);
        tone(920, 0.11, 'triangle', 0.065, 0.015, 1140);
      },
      pickup: function () {
        tone(760, 0.1, 'triangle', 0.075, 0, 480);
      },
      hint: function () {
        tone(880, 0.16, 'sine', 0.07, 0);
        tone(1318.5, 0.22, 'sine', 0.06, 0.07);
      },
      crystalLock: function (index) {
        var f = CHORD_FREQS[index % CHORD_FREQS.length];
        tone(f, 0.55, 'sine', 0.1, 0);
        tone(f * 2, 0.38, 'triangle', 0.045, 0.02);
        tone(f * 1.5, 0.45, 'sine', 0.035, 0.04);
      },
      crystalUnlock: function () {
        tone(310, 0.13, 'sine', 0.045, 0, 240);
      },
      stageClear: function () {
        var notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
        for (var i = 0; i < notes.length; i++) {
          tone(notes[i], 0.85, 'sine', 0.085, i * 0.068);
          tone(notes[i] * 2, 0.55, 'triangle', 0.03, i * 0.068 + 0.02);
        }
      },
      uiClick: function () {
        tone(680, 0.055, 'sine', 0.05, 0, 760);
      }
    };
  })();

  // ==================== STORAGE PERSISTENCE ====================
  var STORAGE_KEY = 'prism_weaver_save_v1';
  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { solved: {}, lastStage: 0, muted: false };
      var parsed = JSON.parse(raw);
      return {
        solved: parsed.solved || {},
        lastStage: typeof parsed.lastStage === 'number' ? parsed.lastStage : 0,
        muted: !!parsed.muted
      };
    } catch (e) {
      return { solved: {}, lastStage: 0, muted: false };
    }
  }

  function saveProgress(prog) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
    } catch (e) {}
  }

  // ==================== GAME CONTROLLER & RENDERER ====================
  var progress = loadProgress();
  SoundEngine.setMuted(progress.muted);

  var state = createState(Math.min(Math.max(0, progress.lastStage), LEVELS.length - 1));
  var sim = simulate(state);

  // Interaction & UI state
  var selectedTool = null; // null | 'mirror' | 'splitter' | 'pickup'
  var previewOri = 0; // 0 = '/', 1 = '\'
  var activeHint = null;
  var hoverCell = null; // { x, y }
  var dragState = null; // { active, fromTray, fromCell, pieceType, ori, startX, startY, curX, curY }
  var prevLitKeys = {};
  var clearPendingTimer = null;
  var showTitle = true;

  // Visual effects
  var shockwaves = []; // { x, y, color, radius, maxRadius, alpha }
  var sparkBurst = []; // { x, y, vx, vy, color, life, maxLife, size }
  var beamMotes = [];  // flowing beam sparkles
  var timeSec = 0;
  var lastFrameMs = 0;

  // Layout metrics (computed on resize/render)
  var layout = {
    cssW: 800,
    cssH: 450,
    dpr: 1,
    tile: 64,
    boardX: 0,
    boardY: 0,
    boardW: 0,
    boardH: 0
  };

  // DOM References
  var canvas = document.getElementById('bench-canvas');
  var ctx = canvas.getContext('2d');
  var stageEl = document.getElementById('bench-stage');

  var hudStageNum = document.getElementById('hud-stage-num');
  var hudStageName = document.getElementById('hud-stage-name');
  var calloutBanner = document.getElementById('callout-banner');
  var calloutTag = document.getElementById('callout-tag');
  var calloutText = document.getElementById('callout-text');
  var benchTooltip = document.getElementById('bench-tooltip');

  var slotMirror = document.getElementById('slot-mirror');
  var slotSplitter = document.getElementById('slot-splitter');
  var slotPickup = document.getElementById('slot-pickup');
  var glyphMirror = document.getElementById('glyph-mirror');
  var glyphSplitter = document.getElementById('glyph-splitter');
  var countMirror = document.getElementById('count-mirror');
  var countSplitter = document.getElementById('count-splitter');
  var crystalPips = document.getElementById('crystal-pips');
  var crystalCounter = document.getElementById('crystal-counter');

  var overlayTitle = document.getElementById('overlay-title');
  var overlayClear = document.getElementById('overlay-clear');
  var overlayStages = document.getElementById('overlay-stages');
  var overlayTutorial = document.getElementById('overlay-tutorial');

  var btnPlay = document.getElementById('btn-play');
  var btnHome = document.getElementById('btn-home');
  var btnStages = document.getElementById('btn-stages');
  var btnTitleStages = document.getElementById('btn-title-stages');
  var btnTutorial = document.getElementById('btn-tutorial');
  var btnHint = document.getElementById('btn-hint');
  var btnReset = document.getElementById('btn-reset');
  var btnMute = document.getElementById('btn-mute');
  var muteIcon = document.getElementById('mute-icon');
  var muteLabel = document.getElementById('mute-label');

  var btnNextStage = document.getElementById('btn-next-stage');
  var btnReplayStage = document.getElementById('btn-replay-stage');
  var btnClearStages = document.getElementById('btn-clear-stages');
  var btnCloseStages = document.getElementById('btn-close-stages');
  var btnCloseTutorial = document.getElementById('btn-close-tutorial');
  var btnStartGuided = document.getElementById('btn-start-guided');
  var btnResumeFromTut = document.getElementById('btn-resume-from-tut');

  var clearBadge = document.getElementById('clear-badge');
  var clearTitle = document.getElementById('clear-title');
  var clearSub = document.getElementById('clear-sub');
  var clearMoves = document.getElementById('clear-moves');
  var clearProgress = document.getElementById('clear-progress');
  var stagesGrid = document.getElementById('stages-grid');
  var stagesProgressText = document.getElementById('stages-progress-text');

  // ==================== LEVEL LOADING & STATE UPDATE ====================
  function solvedCount() {
    var c = 0;
    for (var i = 0; i < LEVELS.length; i++) {
      if (progress.solved[LEVELS[i].id]) c++;
    }
    return c;
  }

  function loadLevel(idx, keepTitle) {
    if (clearPendingTimer) {
      clearTimeout(clearPendingTimer);
      clearPendingTimer = null;
    }
    state = createState(idx);
    selectedTool = null;
    previewOri = 0;
    activeHint = null;
    dragState = null;
    shockwaves = [];
    sparkBurst = [];
    beamMotes = [];

    sim = simulate(state);
    prevLitKeys = {};
    for (var i = 0; i < sim.targets.length; i++) {
      if (sim.targets[i].satisfied) {
        prevLitKeys[sim.targets[i].x + ',' + sim.targets[i].y] = true;
      }
    }

    progress.lastStage = idx;
    saveProgress(progress);

    if (!keepTitle) {
      showTitle = false;
      overlayTitle.classList.add('hidden');
    }
    overlayClear.classList.add('hidden');
    overlayStages.classList.add('hidden');
    overlayTutorial.classList.add('hidden');

    computeLayout();
    seedBeamMotes();
    updateHUD();
  }

  function recomputeSim(triggerSound) {
    sim = simulate(state);

    var newlyLit = 0;
    var newlyUnlit = 0;
    var nextLitKeys = {};

    for (var i = 0; i < sim.targets.length; i++) {
      var t = sim.targets[i];
      var key = t.x + ',' + t.y;
      if (t.satisfied) {
        nextLitKeys[key] = true;
        if (!prevLitKeys[key]) {
          newlyLit++;
          spawnCrystalBurst(t.x, t.y, t.required);
        }
      } else if (prevLitKeys[key]) {
        newlyUnlit++;
      }
    }

    if (triggerSound) {
      if (newlyLit > 0) {
        SoundEngine.crystalLock(Math.max(0, sim.litCount - 1));
      } else if (newlyUnlit > 0) {
        SoundEngine.crystalUnlock();
      }
    }

    prevLitKeys = nextLitKeys;

    // Clear active hint if that hint action was completed
    if (activeHint) {
      var nextHint = getSmartHint(state);
      if (!nextHint || sim.allSolved) {
        activeHint = null;
      } else if (
        nextHint.x !== activeHint.x ||
        nextHint.y !== activeHint.y ||
        nextHint.action !== activeHint.action
      ) {
        activeHint = null;
      }
    }

    updateHUD();

    if (sim.allSolved && !state.solved) {
      state.solved = true;
      activeHint = null;
      selectedTool = null;
      progress.solved[state.level.id] = true;
      saveProgress(progress);
      updateHUD();

      // Grand sparkle burst on all crystals
      for (var k = 0; k < sim.targets.length; k++) {
        spawnCrystalBurst(sim.targets[k].x, sim.targets[k].y, sim.targets[k].required, true);
      }

      if (triggerSound) {
        SoundEngine.stageClear();
      }

      clearPendingTimer = setTimeout(function () {
        showStageClearModal();
      }, 620);
    }
  }

  function spawnCrystalBurst(gx, gy, colorMask, big) {
    var cx = layout.boardX + (gx + 0.5) * layout.tile;
    var cy = layout.boardY + (gy + 0.5) * layout.tile;
    var ci = COLOR_INFO[colorMask] || COLOR_INFO[7];
    shockwaves.push({
      x: cx,
      y: cy,
      color: ci.hex,
      radius: layout.tile * 0.2,
      maxRadius: layout.tile * (big ? 1.85 : 1.3),
      alpha: 0.95
    });
    var count = big ? 22 : 14;
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      var spd = (big ? 95 : 65) + Math.random() * 90;
      sparkBurst.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: ci.hex,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 1.8 + Math.random() * 2.2
      });
    }
  }

  function seedBeamMotes() {
    beamMotes = [];
    for (var i = 0; i < 42; i++) {
      beamMotes.push({
        t: Math.random(),
        speed: 0.75 + Math.random() * 0.85,
        flowIndex: i,
        size: 1.4 + Math.random() * 1.5
      });
    }
  }

  // ==================== HUD & MODAL UPDATES ====================
  function updateHUD() {
    var lv = state.level;
    hudStageNum.textContent = 'STAGE ' + lv.id + ' / ' + LEVELS.length;
    hudStageName.textContent = lv.name;

    // Update Title button label
    var sc = solvedCount();
    if (sc === 0) {
      btnPlay.textContent = 'Start Tutorial (Stage 1)';
    } else if (sc >= LEVELS.length) {
      btnPlay.textContent = 'Replay Stage ' + (state.levelIndex + 1);
    } else {
      btnPlay.textContent = 'Continue Stage ' + (state.levelIndex + 1);
    }

    // Inventory tray
    countMirror.textContent = '×' + state.inventory.mirror;
    countSplitter.textContent = '×' + state.inventory.splitter;
    glyphMirror.textContent = previewOri === 0 ? '/' : '\\';
    glyphSplitter.textContent = previewOri === 0 ? '◇/' : '◇\\';

    slotMirror.classList.toggle('is-empty', state.inventory.mirror <= 0);
    slotSplitter.classList.toggle('is-empty', state.inventory.splitter <= 0);
    slotMirror.classList.toggle('active', selectedTool === 'mirror');
    slotSplitter.classList.toggle('active', selectedTool === 'splitter');
    slotPickup.classList.toggle('active', selectedTool === 'pickup');

    var hasPlaced = false;
    for (var y = 0; y < state.rows; y++) {
      for (var x = 0; x < state.cols; x++) {
        if (state.grid[y][x].placed) hasPlaced = true;
      }
    }
    slotPickup.classList.toggle('is-empty', !hasPlaced && selectedTool !== 'pickup');

    // Pulsing guide on tray slot for tutorial / hint
    var pulseMirror = false;
    var pulseSplitter = false;
    if (!state.solved) {
      if (lv.tutorialType === 'place' && state.inventory.mirror > 0 && selectedTool !== 'mirror') {
        pulseMirror = true;
      }
      if (lv.tutorialType === 'mix' && state.inventory.mirror > 0 && selectedTool !== 'mirror') {
        var rMirror = state.grid[1][5];
        if (rMirror && rMirror.ori === 1) pulseMirror = true;
      }
      if (activeHint && activeHint.action === 'place') {
        if (activeHint.pieceType === 'mirror' && selectedTool !== 'mirror') pulseMirror = true;
        if (activeHint.pieceType === 'splitter' && selectedTool !== 'splitter') pulseSplitter = true;
      }
    }
    slotMirror.classList.toggle('pulse-guide', pulseMirror);
    slotSplitter.classList.toggle('pulse-guide', pulseSplitter);

    // Crystal progress pips
    crystalPips.innerHTML = '';
    for (var i = 0; i < sim.targets.length; i++) {
      var t = sim.targets[i];
      var ci = COLOR_INFO[t.required] || COLOR_INFO[7];
      var pip = document.createElement('span');
      pip.className = 'crystal-pip' + (t.satisfied ? ' lit' : (t.wrong ? ' wrong' : ''));
      pip.style.color = ci.hex;
      pip.title = ci.name + ' Crystal: ' + (t.satisfied ? 'Powered' : (t.wrong ? 'Wrong color!' : 'Unpowered'));
      crystalPips.appendChild(pip);
    }
    crystalCounter.textContent = sim.litCount + ' / ' + sim.totalTargets;

    // Mute button
    var muted = SoundEngine.isMuted();
    btnMute.classList.toggle('is-muted', muted);
    muteIcon.textContent = muted ? '✕' : '♪';
    muteLabel.textContent = muted ? 'Muted' : 'Sound';

    updateCalloutBanner();
  }

  function updateCalloutBanner() {
    if (showTitle || state.solved) {
      calloutBanner.classList.add('hidden');
      return;
    }

    if (activeHint) {
      calloutBanner.classList.remove('hidden');
      calloutBanner.classList.add('is-hint');
      calloutTag.textContent = 'SMART HINT';
      calloutText.textContent = activeHint.message;
      return;
    }

    calloutBanner.classList.remove('is-hint');
    var lv = state.level;

    if (lv.tutorialType === 'rotate') {
      calloutBanner.classList.remove('hidden');
      calloutTag.textContent = 'TUTORIAL 1 / 3';
      calloutText.textContent = 'Click the glowing Mirror to rotate it and bounce the Red laser into the Target Crystal!';
      return;
    }

    if (lv.tutorialType === 'place') {
      calloutBanner.classList.remove('hidden');
      calloutTag.textContent = 'TUTORIAL 2 / 3';
      var targetTile = state.grid[3][5];
      if (state.inventory.mirror > 0) {
        if (selectedTool !== 'mirror') {
          calloutText.textContent = 'Select the spare Mirror from the bottom tray (or drag it onto the bench).';
        } else {
          calloutText.textContent = 'Now click the glowing target tile to place the Mirror and complete the beam!';
        }
      } else if (targetTile.placed && targetTile.ori !== 0) {
        calloutText.textContent = 'Click the placed Mirror to rotate it to / and aim Green into the Crystal!';
      } else {
        calloutText.textContent = 'Right-click a placed Mirror to pick it back up, then place it on the glowing tile!';
      }
      return;
    }

    if (lv.tutorialType === 'mix') {
      calloutBanner.classList.remove('hidden');
      calloutTag.textContent = 'TUTORIAL 3 / 3';
      calloutText.textContent = 'Guide BOTH Red and Blue beams into the Magenta Crystal (R + B = Magenta)!';
      return;
    }

    if (lv.bannerText) {
      calloutBanner.classList.remove('hidden');
      calloutTag.textContent = lv.bannerTag || 'OPTICS';
      calloutText.textContent = lv.bannerText;
      return;
    }

    calloutBanner.classList.add('hidden');
  }

  function showStageClearModal() {
    var lv = state.level;
    var isFinal = state.levelIndex === LEVELS.length - 1;
    var sc = solvedCount();

    clearBadge.textContent = isFinal && sc === LEVELS.length ? 'MASTER PRISM WEAVER' : 'RESONANCE LOCKED';
    clearTitle.textContent = isFinal ? 'Grand Spectrum Complete!' : ('Stage ' + lv.id + ' Complete!');
    clearSub.textContent = isFinal
      ? 'All 7 colors united in flawless optical harmony.'
      : (lv.name + ' solved — all crystals resonating.');
    clearMoves.textContent = String(state.moves);
    clearProgress.textContent = sc + ' / ' + LEVELS.length;

    if (isFinal) {
      btnNextStage.textContent = 'Play Again from Stage 1';
    } else {
      btnNextStage.textContent = 'Next: ' + LEVELS[state.levelIndex + 1].name + ' →';
    }

    overlayClear.classList.remove('hidden');
  }

  function openStageSelect() {
    stagesGrid.innerHTML = '';
    var sc = solvedCount();
    stagesProgressText.textContent = sc + ' / ' + LEVELS.length + ' Puzzles Solved';

    for (var i = 0; i < LEVELS.length; i++) {
      (function (idx) {
        var lv = LEVELS[idx];
        var isSolved = !!progress.solved[lv.id];
        var btn = document.createElement('button');
        btn.className = 'stage-tile' + (isSolved ? ' solved' : '') + (idx === state.levelIndex ? ' current' : '');
        btn.innerHTML =
          '<div class="stage-tile-top">' +
          '<span>STAGE ' + lv.id + '</span>' +
          '<span class="stage-check">' + (isSolved ? '✓ SOLVED' : '○') + '</span>' +
          '</div>' +
          '<div class="stage-tile-name">' + lv.name + '</div>' +
          '<div class="stage-tile-tag">' + lv.tag + '</div>';
        btn.addEventListener('click', function () {
          SoundEngine.uiClick();
          loadLevel(idx, false);
        });
        stagesGrid.appendChild(btn);
      })(i);
    }

    overlayStages.classList.remove('hidden');
  }

  // ==================== LAYOUT & COORDINATE MAPPING ====================
  function computeLayout() {
    var rect = stageEl.getBoundingClientRect();
    var cssW = Math.max(320, rect.width);
    var cssH = Math.max(220, rect.height);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    // Leave top breathing room for callout banner & margins around bench
    var padTop = 52;
    var padBottom = 18;
    var padX = 28;
    var availW = Math.max(200, cssW - padX * 2);
    var availH = Math.max(150, cssH - padTop - padBottom);

    var tile = Math.floor(Math.min(availW / state.cols, availH / state.rows));
    tile = Math.max(30, Math.min(tile, 92));

    var boardW = tile * state.cols;
    var boardH = tile * state.rows;
    var boardX = Math.floor((cssW - boardW) / 2);
    var boardY = Math.floor(padTop + (availH - boardH) / 2);

    layout.cssW = cssW;
    layout.cssH = cssH;
    layout.dpr = dpr;
    layout.tile = tile;
    layout.boardX = boardX;
    layout.boardY = boardY;
    layout.boardW = boardW;
    layout.boardH = boardH;
  }

  function screenToCell(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var px = clientX - rect.left;
    var py = clientY - rect.top;
    var gx = Math.floor((px - layout.boardX) / layout.tile);
    var gy = Math.floor((py - layout.boardY) / layout.tile);
    if (gx < 0 || gx >= state.cols || gy < 0 || gy >= state.rows) {
      return null;
    }
    return { x: gx, y: gy, px: px, py: py };
  }

  // ==================== BOARD ACTIONS ====================
  function rotateCell(x, y) {
    var cell = state.grid[y][x];
    if (cell.fixed) return false;
    if (cell.type !== 'mirror' && cell.type !== 'splitter') return false;
    cell.ori = cell.ori === 0 ? 1 : 0;
    state.moves++;
    SoundEngine.rotate();
    recomputeSim(true);
    return true;
  }

  function placePiece(x, y, pieceType, ori) {
    var cell = state.grid[y][x];
    if (cell.type !== 'empty') return false;
    if (state.inventory[pieceType] <= 0) return false;

    state.inventory[pieceType]--;
    var o = ori !== undefined ? ori : previewOri;
    state.grid[y][x] = {
      type: pieceType,
      x: x,
      y: y,
      ori: o,
      fixed: false,
      placed: true,
      visualAngle: o === 0 ? -Math.PI / 4 : Math.PI / 4
    };
    state.moves++;
    if (state.inventory[pieceType] <= 0 && selectedTool === pieceType) {
      selectedTool = null;
    }
    SoundEngine.place();
    recomputeSim(true);
    return true;
  }

  function pickupPiece(x, y) {
    var cell = state.grid[y][x];
    if (!cell.placed) return false;
    var pt = cell.type;
    state.inventory[pt]++;
    state.grid[y][x] = { type: 'empty', x: x, y: y };
    state.moves++;
    SoundEngine.pickup();
    recomputeSim(true);
    return true;
  }

  function handleTileLeftClick(x, y) {
    if (state.solved || showTitle) return;
    var cell = state.grid[y][x];

    if (selectedTool === 'pickup') {
      if (cell.placed) {
        pickupPiece(x, y);
        // Auto-exit pickup mode if no placed pieces remain
        var anyPlaced = false;
        for (var ry = 0; ry < state.rows; ry++) {
          for (var rx = 0; rx < state.cols; rx++) {
            if (state.grid[ry][rx].placed) anyPlaced = true;
          }
        }
        if (!anyPlaced) {
          selectedTool = null;
          updateHUD();
        }
      }
      return;
    }

    if ((selectedTool === 'mirror' || selectedTool === 'splitter') && cell.type === 'empty') {
      placePiece(x, y, selectedTool, previewOri);
      return;
    }

    if (cell.type === 'mirror' || cell.type === 'splitter') {
      if (!cell.fixed) {
        rotateCell(x, y);
      }
    }
  }

  // ==================== POINTER & DRAG INTERACTION ====================
  function updateTooltip(clientX, clientY) {
    if (showTitle || !overlayClear.classList.contains('hidden') || !overlayStages.classList.contains('hidden') || !overlayTutorial.classList.contains('hidden')) {
      benchTooltip.classList.add('hidden');
      return;
    }
    var hit = screenToCell(clientX, clientY);
    if (!hit) {
      benchTooltip.classList.add('hidden');
      canvas.style.cursor = selectedTool ? 'crosshair' : 'default';
      return;
    }
    var cell = state.grid[hit.y][hit.x];
    var tip = '';
    var cursor = 'default';

    if (cell.type === 'target') {
      var req = COLOR_INFO[cell.color];
      var rec = sim.targetReceived[hit.y][hit.x];
      if (rec === cell.color) {
        tip = req.name + ' Crystal · Powered!';
      } else if (rec === 0) {
        tip = req.name + ' Crystal · Needs ' + colorRecipe(cell.color);
      } else if ((rec & ~cell.color) !== 0) {
        tip = 'Wrong Color! Needs ' + req.name + ', receiving ' + COLOR_INFO[rec].name;
      } else {
        tip = req.name + ' Crystal · Has ' + COLOR_INFO[rec].name + ', needs ' + colorRecipe(cell.color & ~rec);
      }
    } else if (cell.type === 'filter') {
      tip = COLOR_INFO[cell.color].name + ' Filter · Passes only ' + COLOR_INFO[cell.color].name;
    } else if (cell.type === 'portal') {
      tip = 'Linked Portal ' + PORTAL_STYLES[cell.pairId % PORTAL_STYLES.length].label + ' · Teleports beams';
    } else if (cell.type === 'emitter') {
      tip = COLOR_INFO[cell.color].name + ' Laser Emitter';
    } else if (cell.type === 'mirror' || cell.type === 'splitter') {
      if (cell.fixed) {
        tip = 'Locked ' + cap(cell.type);
      } else if (selectedTool === 'pickup' && cell.placed) {
        tip = 'Click to return ' + cap(cell.type) + ' to tray';
        cursor = 'pointer';
      } else if (cell.placed) {
        tip = cap(cell.type) + ' · Click: Rotate · Drag / R-Click: Move or Return';
        cursor = 'pointer';
      } else {
        tip = cap(cell.type) + ' · Click to Rotate';
        cursor = 'pointer';
      }
    } else if (cell.type === 'empty') {
      if (selectedTool === 'mirror' || selectedTool === 'splitter') {
        cursor = 'crosshair';
      }
    }

    canvas.style.cursor = cursor;
    if (tip) {
      benchTooltip.textContent = tip;
      var cx = layout.boardX + (hit.x + 0.5) * layout.tile;
      var cy = layout.boardY + hit.y * layout.tile;
      benchTooltip.style.left = Math.max(90, Math.min(layout.cssW - 90, cx)) + 'px';
      benchTooltip.style.top = Math.max(36, cy) + 'px';
      benchTooltip.classList.remove('hidden');
    } else {
      benchTooltip.classList.add('hidden');
    }
  }

  function colorRecipe(mask) {
    var parts = [];
    if (mask & 1) parts.push('R');
    if (mask & 2) parts.push('G');
    if (mask & 4) parts.push('B');
    return parts.join('+');
  }

  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    if (state.solved || showTitle) return;
    var hit = screenToCell(e.clientX, e.clientY);
    if (hit && state.grid[hit.y][hit.x].placed) {
      pickupPiece(hit.x, hit.y);
      updateTooltip(e.clientX, e.clientY);
    } else if (selectedTool) {
      selectedTool = null;
      updateHUD();
    }
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || state.solved || showTitle) return;
    var hit = screenToCell(e.clientX, e.clientY);
    if (!hit) return;
    var cell = state.grid[hit.y][hit.x];
    if (cell.placed && selectedTool !== 'pickup') {
      dragState = {
        active: false,
        fromTray: false,
        fromCell: { x: hit.x, y: hit.y },
        pieceType: cell.type,
        ori: cell.ori,
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        curY: e.clientY
      };
    } else {
      handleTileLeftClick(hit.x, hit.y);
      updateTooltip(e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointermove', function (e) {
    var hit = screenToCell(e.clientX, e.clientY);
    hoverCell = hit ? { x: hit.x, y: hit.y } : null;

    if (dragState) {
      dragState.curX = e.clientX;
      dragState.curY = e.clientY;
      var dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      if (!dragState.active && dist > 8) {
        dragState.active = true;
      }
      benchTooltip.classList.add('hidden');
      return;
    }
    updateTooltip(e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', function (e) {
    if (!dragState) return;
    var ds = dragState;
    dragState = null;

    var hit = screenToCell(e.clientX, e.clientY);

    if (ds.fromTray) {
      if (ds.active && hit && state.grid[hit.y][hit.x].type === 'empty') {
        placePiece(hit.x, hit.y, ds.pieceType, previewOri);
      }
      return;
    }

    // Dragging an existing placed piece
    if (!ds.active) {
      // Short click -> rotate!
      handleTileLeftClick(ds.fromCell.x, ds.fromCell.y);
      updateTooltip(e.clientX, e.clientY);
      return;
    }

    // Dragged placed piece to a new empty tile or off-board to return
    if (hit) {
      if (hit.x === ds.fromCell.x && hit.y === ds.fromCell.y) {
        return; // Dropped back on same cell
      }
      if (state.grid[hit.y][hit.x].type === 'empty') {
        // Move placed piece cleanly
        state.grid[ds.fromCell.y][ds.fromCell.x] = { type: 'empty', x: ds.fromCell.x, y: ds.fromCell.y };
        state.grid[hit.y][hit.x] = {
          type: ds.pieceType,
          x: hit.x,
          y: hit.y,
          ori: ds.ori,
          fixed: false,
          placed: true,
          visualAngle: ds.ori === 0 ? -Math.PI / 4 : Math.PI / 4
        };
        state.moves++;
        SoundEngine.place();
        recomputeSim(true);
      }
    } else {
      // Dropped outside board -> return to tray!
      pickupPiece(ds.fromCell.x, ds.fromCell.y);
    }
  });

  // Tray drag-and-click bindings
  function bindTrayTool(el, toolName) {
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || state.solved || showTitle) return;
      if (toolName !== 'pickup' && state.inventory[toolName] <= 0) return;
      if (toolName !== 'pickup') {
        dragState = {
          active: false,
          fromTray: true,
          fromCell: null,
          pieceType: toolName,
          ori: previewOri,
          startX: e.clientX,
          startY: e.clientY,
          curX: e.clientX,
          curY: e.clientY
        };
      }
    });

    el.addEventListener('click', function () {
      if (state.solved || showTitle) return;
      if (toolName !== 'pickup' && state.inventory[toolName] <= 0) return;
      SoundEngine.uiClick();
      selectedTool = selectedTool === toolName ? null : toolName;
      updateHUD();
    });
  }

  bindTrayTool(slotMirror, 'mirror');
  bindTrayTool(slotSplitter, 'splitter');
  bindTrayTool(slotPickup, 'pickup');

  // ==================== BUTTON & KEYBOARD EVENTS ====================
  btnPlay.addEventListener('click', function () {
    SoundEngine.uiClick();
    showTitle = false;
    overlayTitle.classList.add('hidden');
    updateHUD();
  });

  btnHome.addEventListener('click', function () {
    SoundEngine.uiClick();
    showTitle = true;
    overlayTitle.classList.remove('hidden');
    overlayStages.classList.add('hidden');
    overlayTutorial.classList.add('hidden');
    overlayClear.classList.add('hidden');
    updateHUD();
  });

  btnStages.addEventListener('click', function () {
    SoundEngine.uiClick();
    openStageSelect();
  });

  btnTitleStages.addEventListener('click', function () {
    SoundEngine.uiClick();
    openStageSelect();
  });

  btnClearStages.addEventListener('click', function () {
    SoundEngine.uiClick();
    overlayClear.classList.add('hidden');
    openStageSelect();
  });

  btnCloseStages.addEventListener('click', function () {
    SoundEngine.uiClick();
    overlayStages.classList.add('hidden');
  });

  btnTutorial.addEventListener('click', function () {
    SoundEngine.uiClick();
    overlayTutorial.classList.remove('hidden');
  });

  btnCloseTutorial.addEventListener('click', function () {
    SoundEngine.uiClick();
    overlayTutorial.classList.add('hidden');
  });

  btnResumeFromTut.addEventListener('click', function () {
    SoundEngine.uiClick();
    overlayTutorial.classList.add('hidden');
  });

  btnStartGuided.addEventListener('click', function () {
    SoundEngine.uiClick();
    loadLevel(0, false);
  });

  btnHint.addEventListener('click', function () {
    if (showTitle || state.solved) return;
    activeHint = getSmartHint(state);
    if (activeHint) {
      SoundEngine.hint();
      if (activeHint.action === 'place' && state.inventory[activeHint.pieceType] > 0) {
        selectedTool = activeHint.pieceType;
        previewOri = activeHint.targetOri;
      }
      updateHUD();
    }
  });

  btnReset.addEventListener('click', function () {
    if (showTitle) return;
    SoundEngine.pickup();
    loadLevel(state.levelIndex, false);
  });

  btnMute.addEventListener('click', function () {
    var next = !SoundEngine.isMuted();
    SoundEngine.setMuted(next);
    progress.muted = next;
    saveProgress(progress);
    if (!next) SoundEngine.uiClick();
    updateHUD();
  });

  btnNextStage.addEventListener('click', function () {
    SoundEngine.uiClick();
    var nextIdx = (state.levelIndex + 1) % LEVELS.length;
    loadLevel(nextIdx, false);
  });

  btnReplayStage.addEventListener('click', function () {
    SoundEngine.uiClick();
    loadLevel(state.levelIndex, false);
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!overlayStages.classList.contains('hidden')) {
        overlayStages.classList.add('hidden');
        return;
      }
      if (!overlayTutorial.classList.contains('hidden')) {
        overlayTutorial.classList.add('hidden');
        return;
      }
      if (selectedTool) {
        selectedTool = null;
        updateHUD();
      }
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      btnMute.click();
      return;
    }

    if (!overlayClear.classList.contains('hidden') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      btnNextStage.click();
      return;
    }

    if (showTitle) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        btnPlay.click();
      }
      return;
    }

    if (e.key === 'r' || e.key === 'R') {
      btnReset.click();
    } else if (e.key === 'h' || e.key === 'H') {
      btnHint.click();
    } else if (e.key === '?' || e.key === '/') {
      btnTutorial.click();
    } else if (e.key === '1' && state.inventory.mirror > 0) {
      selectedTool = selectedTool === 'mirror' ? null : 'mirror';
      SoundEngine.uiClick();
      updateHUD();
    } else if (e.key === '2' && state.inventory.splitter > 0) {
      selectedTool = selectedTool === 'splitter' ? null : 'splitter';
      SoundEngine.uiClick();
      updateHUD();
    } else if (e.key === '3') {
      selectedTool = selectedTool === 'pickup' ? null : 'pickup';
      SoundEngine.uiClick();
      updateHUD();
    } else if (e.key === ' ') {
      if (selectedTool === 'mirror' || selectedTool === 'splitter') {
        e.preventDefault();
        previewOri = previewOri === 0 ? 1 : 0;
        SoundEngine.rotate();
        updateHUD();
      }
    }
  });

  window.addEventListener('resize', computeLayout);

  // ==================== CANVAS RENDERER ====================
  function render(nowMs) {
    var dt = lastFrameMs ? Math.min(0.05, (nowMs - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = nowMs;
    timeSec += dt;

    // Smooth visual rotation interpolation for mirrors/splitters
    for (var y = 0; y < state.rows; y++) {
      for (var x = 0; x < state.cols; x++) {
        var cell = state.grid[y][x];
        if (cell.type === 'mirror' || cell.type === 'splitter') {
          var targetAng = cell.ori === 0 ? -Math.PI / 4 : Math.PI / 4;
          cell.visualAngle += (targetAng - cell.visualAngle) * Math.min(1, dt * 18);
        }
      }
    }

    // Update shockwaves & bursts
    for (var si = shockwaves.length - 1; si >= 0; si--) {
      var sw = shockwaves[si];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 6.5) + dt * 28;
      sw.alpha -= dt * 1.45;
      if (sw.alpha <= 0.01) shockwaves.splice(si, 1);
    }

    for (var pi = sparkBurst.length - 1; pi >= 0; pi--) {
      var sp = sparkBurst[pi];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.pow(0.18, dt);
      sp.vy *= Math.pow(0.18, dt);
      sp.life -= dt;
      if (sp.life <= 0) sparkBurst.splice(pi, 1);
    }

    // Begin frame
    ctx.save();
    ctx.scale(layout.dpr, layout.dpr);
    ctx.clearRect(0, 0, layout.cssW, layout.cssH);

    drawOpticalBenchBase();
    drawGuideHighlights();
    drawBeamsAdditive(dt);
    drawPieces();
    drawGhostPreview();
    drawEffectsAdditive();

    ctx.restore();
    requestAnimationFrame(render);
  }

  function drawOpticalBenchBase() {
    var bx = layout.boardX;
    var by = layout.boardY;
    var bw = layout.boardW;
    var bh = layout.boardH;
    var t = layout.tile;

    // Subtle ambient table glow behind bench
    var bgGrad = ctx.createRadialGradient(
      bx + bw * 0.5, by + bh * 0.5, Math.min(bw, bh) * 0.1,
      bx + bw * 0.5, by + bh * 0.5, Math.max(bw, bh) * 0.72
    );
    bgGrad.addColorStop(0, 'rgba(26, 48, 92, 0.28)');
    bgGrad.addColorStop(1, 'rgba(6, 10, 20, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, layout.cssW, layout.cssH);

    // Outer metallic sapphire glass frame
    var pad = 10;
    ctx.save();
    roundRect(ctx, bx - pad, by - pad, bw + pad * 2, bh + pad * 2, 14);
    ctx.fillStyle = 'rgba(10, 17, 34, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(102, 174, 255, 0.28)';
    ctx.stroke();

    // Inner glass bench slab
    roundRect(ctx, bx, by, bw, bh, 8);
    var slabGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    slabGrad.addColorStop(0, '#0b1428');
    slabGrad.addColorStop(0.5, '#091122');
    slabGrad.addColorStop(1, '#070d1b');
    ctx.fillStyle = slabGrad;
    ctx.fill();
    ctx.restore();

    // Etched optical bench grid lines & corner alignment marks
    ctx.save();
    ctx.beginPath();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(112, 168, 255, 0.09)';
    for (var x = 1; x < state.cols; x++) {
      var lx = bx + x * t + 0.5;
      ctx.moveTo(lx, by);
      ctx.lineTo(lx, by + bh);
    }
    for (var y = 1; y < state.rows; y++) {
      var ly = by + y * t + 0.5;
      ctx.moveTo(bx, ly);
      ctx.lineTo(bx + bw, ly);
    }
    ctx.stroke();

    // Recessed socket dimples at tile centers
    for (var gy = 0; gy < state.rows; gy++) {
      for (var gx = 0; gx < state.cols; gx++) {
        var cx = bx + (gx + 0.5) * t;
        var cy = by + (gy + 0.5) * t;
        var cell = state.grid[gy][gx];
        if (cell.type === 'empty') {
          ctx.fillStyle = 'rgba(130, 185, 255, 0.14)';
          ctx.beginPath();
          ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Hover highlight on interactive tiles
    if (hoverCell && !state.solved && !showTitle) {
      var hc = state.grid[hoverCell.y][hoverCell.x];
      var hx = bx + hoverCell.x * t;
      var hy = by + hoverCell.y * t;
      var canPlace = hc.type === 'empty' && (selectedTool === 'mirror' || selectedTool === 'splitter');
      var canRotate = !hc.fixed && (hc.type === 'mirror' || hc.type === 'splitter');
      if (canPlace || canRotate || (selectedTool === 'pickup' && hc.placed)) {
        roundRect(ctx, hx + 3, hy + 3, t - 6, t - 6, 7);
        ctx.fillStyle = selectedTool === 'pickup' && hc.placed
          ? 'rgba(255, 148, 84, 0.12)'
          : 'rgba(64, 224, 255, 0.08)';
        ctx.fill();
        ctx.strokeStyle = selectedTool === 'pickup' && hc.placed
          ? 'rgba(255, 158, 96, 0.55)'
          : 'rgba(84, 232, 255, 0.42)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }

    // Outer glass rim sheen
    roundRect(ctx, bx, by, bw, bh, 8);
    ctx.strokeStyle = 'rgba(128, 198, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawGuideHighlights() {
    if (state.solved || showTitle) return;
    var lv = state.level;
    var pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2);

    // Smart Hint Highlight takes priority when active
    if (activeHint) {
      var hColor = activeHint.action === 'remove' ? '#ff8b52' : '#ffd466';
      var label = activeHint.action === 'remove' ? 'PICK UP'
        : activeHint.action === 'rotate' ? ('ROTATE ' + (activeHint.targetOri === 0 ? '/' : '\\'))
        : ('PLACE ' + (activeHint.targetOri === 0 ? '/' : '\\'));
      drawPulseTile(activeHint.x, activeHint.y, hColor, pulse, label);
      if (activeHint.action === 'place') {
        drawHintGhost(activeHint.x, activeHint.y, activeHint.pieceType, activeHint.targetOri, 0.42 + pulse * 0.28);
      }
      return;
    }

    // Tutorial Stage 1: Pulsing ring around mirror (5, 3)
    if (lv.tutorialType === 'rotate') {
      drawPulseTile(5, 3, '#ffd466', pulse, 'CLICK');
    }

    // Tutorial Stage 2: Pulsing ring around target empty tile (5, 3)
    if (lv.tutorialType === 'place') {
      var c2 = state.grid[3][5];
      if (c2.type === 'empty') {
        drawPulseTile(5, 3, '#ffd466', pulse, selectedTool === 'mirror' ? 'PLACE HERE' : 'TARGET');
        drawHintGhost(5, 3, 'mirror', 0, 0.35 + pulse * 0.25);
      } else if (c2.ori !== 0) {
        drawPulseTile(5, 3, '#ffd466', pulse, 'ROTATE');
      }
    }

    // Tutorial Stage 3: Pulsing rings on (5, 1) and (5, 3)
    if (lv.tutorialType === 'mix') {
      if (state.grid[1][5].ori !== 1) {
        drawPulseTile(5, 1, '#ff6b8a', pulse, 'ROTATE');
      }
      if (state.grid[3][5].type === 'empty') {
        drawPulseTile(5, 3, '#64b5ff', pulse, 'PLACE');
        drawHintGhost(5, 3, 'mirror', 0, 0.28 + pulse * 0.2);
      } else if (state.grid[3][5].ori !== 0) {
        drawPulseTile(5, 3, '#64b5ff', pulse, 'ROTATE');
      }
    }
  }

  function drawPulseTile(gx, gy, color, pulse, label) {
    var t = layout.tile;
    var cx = layout.boardX + (gx + 0.5) * t;
    var cy = layout.boardY + (gy + 0.5) * t;
    var r = t * (0.42 + pulse * 0.08);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.55 + pulse * 0.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.14 + pulse * 0.12;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fill();

    if (label) {
      ctx.globalAlpha = 0.95;
      ctx.font = '800 ' + Math.max(9, Math.round(t * 0.145)) + 'px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#08101e';
      var tw = ctx.measureText(label).width + 10;
      var ly = cy - t * 0.56;
      if (gy === 0) ly = cy + t * 0.56;
      roundRect(ctx, cx - tw / 2, ly - 8, tw, 16, 8);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(label, cx, ly + 0.5);
    }
    ctx.restore();
  }

  function drawHintGhost(gx, gy, pieceType, ori, alpha) {
    var t = layout.tile;
    var cx = layout.boardX + (gx + 0.5) * t;
    var cy = layout.boardY + (gy + 0.5) * t;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    var ang = ori === 0 ? -Math.PI / 4 : Math.PI / 4;
    ctx.rotate(ang);
    if (pieceType === 'splitter') {
      ctx.strokeStyle = '#ffd466';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(-t * 0.24, -t * 0.24, t * 0.48, t * 0.48);
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = '#ffe999';
    ctx.lineWidth = Math.max(3, t * 0.065);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-t * 0.3, 0);
    ctx.lineTo(t * 0.3, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawBeamsAdditive(dt) {
    var t = layout.tile;
    var bx = layout.boardX;
    var by = layout.boardY;
    var shimmer = 0.92 + 0.08 * Math.sin(timeSec * 8.5);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // Draw every active half-segment with multi-pass additive bloom
    for (var y = 0; y < state.rows; y++) {
      for (var x = 0; x < state.cols; x++) {
        var segs = sim.halfSeg[y][x];
        var cx = bx + (x + 0.5) * t;
        var cy = by + (y + 0.5) * t;
        var cell = state.grid[y][x];

        for (var d = 0; d < 4; d++) {
          var mask = segs[d];
          if (!mask) continue;

          var ci = COLOR_INFO[mask] || COLOR_INFO[7];
          var startOffset = (cell.type === 'emitter' && d === cell.dir) ? t * 0.22 : 0;
          var x1 = cx + DX[d] * startOffset;
          var y1 = cy + DY[d] * startOffset;
          var x2 = cx + DX[d] * (t * 0.5);
          var y2 = cy + DY[d] * (t * 0.5);

          // Pass 1: Wide soft bloom
          ctx.strokeStyle = 'rgba(' + ci.rgb[0] + ',' + ci.rgb[1] + ',' + ci.rgb[2] + ',' + (0.17 * shimmer) + ')';
          ctx.lineWidth = t * 0.42;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Pass 2: Medium glowing aura
          ctx.strokeStyle = 'rgba(' + ci.rgb[0] + ',' + ci.rgb[1] + ',' + ci.rgb[2] + ',' + (0.48 * shimmer) + ')';
          ctx.lineWidth = t * 0.17;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Pass 3: Crisp saturated beam
          ctx.strokeStyle = ci.hex;
          ctx.lineWidth = Math.max(2.6, t * 0.074);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Pass 4: Hot incandescent inner filament
          ctx.strokeStyle = ci.core;
          ctx.lineWidth = Math.max(1.2, t * 0.028);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
    }

    // Refracting flowing spark motes along active beams
    if (sim.flows.length > 0) {
      for (var mi = 0; mi < beamMotes.length; mi++) {
        var m = beamMotes[mi];
        m.t += dt * m.speed * 1.9;
        if (m.t >= 1) {
          m.t -= 1;
          m.flowIndex = Math.floor(Math.random() * sim.flows.length);
        }
        var fl = sim.flows[m.flowIndex % sim.flows.length];
        var mci = COLOR_INFO[fl.color] || COLOR_INFO[7];
        var fcx = bx + (fl.x + 0.5) * t;
        var fcy = by + (fl.y + 0.5) * t;
        var sx, sy, ex, ey;
        if (fl.isIn) {
          var inDir = OPP[fl.dir];
          sx = fcx + DX[inDir] * (t * 0.5);
          sy = fcy + DY[inDir] * (t * 0.5);
          ex = fcx;
          ey = fcy;
        } else {
          sx = fcx;
          sy = fcy;
          ex = fcx + DX[fl.dir] * (t * 0.5);
          ey = fcy + DY[fl.dir] * (t * 0.5);
        }
        var mx = sx + (ex - sx) * m.t;
        var my = sy + (ey - sy) * m.t;
        var alpha = Math.sin(m.t * Math.PI) * 0.85;

        ctx.fillStyle = 'rgba(' + mci.rgb[0] + ',' + mci.rgb[1] + ',' + mci.rgb[2] + ',' + alpha + ')';
        ctx.beginPath();
        ctx.arc(mx, my, m.size * 1.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,' + (alpha * 0.9) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, m.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Specular impact / reflection flares
    for (var fi = 0; fi < sim.flares.length; fi++) {
      var fr = sim.flares[fi];
      var fci = COLOR_INFO[fr.color] || COLOR_INFO[7];
      var fx = bx + (fr.x + 0.5) * t;
      var fy = by + (fr.y + 0.5) * t;
      if (fr.kind === 'wall') {
        fx += DX[fr.dir] * (t * 0.48);
        fy += DY[fr.dir] * (t * 0.48);
      }
      var rad = fr.kind === 'crystal' ? t * 0.38 : (fr.kind === 'wall' ? t * 0.16 : t * 0.24);
      var grad = ctx.createRadialGradient(fx, fy, 1, fx, fy, rad);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      grad.addColorStop(0.32, 'rgba(' + fci.rgb[0] + ',' + fci.rgb[1] + ',' + fci.rgb[2] + ', 0.65)');
      grad.addColorStop(1, 'rgba(' + fci.rgb[0] + ',' + fci.rgb[1] + ',' + fci.rgb[2] + ', 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPieces() {
    var t = layout.tile;
    var bx = layout.boardX;
    var by = layout.boardY;

    for (var y = 0; y < state.rows; y++) {
      for (var x = 0; x < state.cols; x++) {
        var cell = state.grid[y][x];
        if (cell.type === 'empty') continue;

        // Hide original tile if actively dragging this placed piece
        if (dragState && dragState.active && !dragState.fromTray &&
            dragState.fromCell.x === x && dragState.fromCell.y === y) {
          continue;
        }

        var cx = bx + (x + 0.5) * t;
        var cy = by + (y + 0.5) * t;

        if (cell.type === 'wall') {
          drawWall(cx, cy, t);
        } else if (cell.type === 'emitter') {
          drawEmitter(cx, cy, t, cell);
        } else if (cell.type === 'mirror') {
          drawMirror(cx, cy, t, cell);
        } else if (cell.type === 'splitter') {
          drawSplitter(cx, cy, t, cell);
        } else if (cell.type === 'filter') {
          drawFilter(cx, cy, t, cell);
        } else if (cell.type === 'portal') {
          drawPortal(cx, cy, t, cell);
        } else if (cell.type === 'target') {
          drawTargetCrystal(cx, cy, t, cell);
        }
      }
    }
  }

  function drawWall(cx, cy, t) {
    var s = t * 0.84;
    var x0 = cx - s / 2;
    var y0 = cy - s / 2;
    ctx.save();
    roundRect(ctx, x0, y0, s, s, t * 0.12);
    var g = ctx.createLinearGradient(x0, y0, x0 + s, y0 + s);
    g.addColorStop(0, '#1c2947');
    g.addColorStop(0.5, '#111a30');
    g.addColorStop(1, '#090f1d');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 168, 255, 0.25)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Inner obsidian bevel
    var ins = s * 0.62;
    roundRect(ctx, cx - ins / 2, cy - ins / 2, ins, ins, t * 0.06);
    ctx.fillStyle = 'rgba(7, 11, 22, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 178, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawEmitter(cx, cy, t, cell) {
    var ci = COLOR_INFO[cell.color] || COLOR_INFO[7];
    var ang = (cell.dir - 1) * (Math.PI / 2); // dir 1 (RIGHT) = 0 rad

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);

    // Barrel nozzle
    roundRect(ctx, 0, -t * 0.16, t * 0.42, t * 0.32, 4);
    ctx.fillStyle = '#1b2b4a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 205, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing aperture lens
    ctx.fillStyle = ci.hex;
    ctx.fillRect(t * 0.34, -t * 0.11, t * 0.07, t * 0.22);

    // Sculpted housing body
    ctx.beginPath();
    ctx.arc(0, 0, t * 0.32, 0, Math.PI * 2);
    var bodyGrad = ctx.createRadialGradient(-t * 0.08, -t * 0.08, 2, 0, 0, t * 0.34);
    bodyGrad.addColorStop(0, '#2c416b');
    bodyGrad.addColorStop(0.65, '#131f3a');
    bodyGrad.addColorStop(1, '#091020');
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(155, 210, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Illuminated core gem
    var pulse = 0.88 + 0.12 * Math.sin(timeSec * 4.5);
    ctx.beginPath();
    ctx.arc(0, 0, t * 0.145 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = ci.hex;
    ctx.shadowColor = ci.hex;
    ctx.shadowBlur = 14;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, t * 0.065, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  function drawMirror(cx, cy, t, cell) {
    ctx.save();
    ctx.translate(cx, cy);

    // Base socket indicates Fixed vs Rotatable vs Player-Placed
    ctx.beginPath();
    ctx.arc(0, 0, t * 0.33, 0, Math.PI * 2);
    if (cell.fixed) {
      ctx.fillStyle = 'rgba(32, 26, 20, 0.78)';
      ctx.strokeStyle = 'rgba(205, 168, 98, 0.55)';
    } else if (cell.placed) {
      ctx.fillStyle = 'rgba(26, 20, 56, 0.74)';
      ctx.strokeStyle = 'rgba(176, 128, 255, 0.65)';
    } else {
      ctx.fillStyle = 'rgba(13, 28, 54, 0.72)';
      ctx.strokeStyle = 'rgba(84, 212, 255, 0.45)';
    }
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();

    // Subtle rotation corner dots on rotatable sockets
    if (!cell.fixed) {
      ctx.fillStyle = cell.placed ? 'rgba(204, 166, 255, 0.6)' : 'rgba(110, 224, 255, 0.5)';
      for (var k = 0; k < 4; k++) {
        var qa = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(qa) * t * 0.33, Math.sin(qa) * t * 0.33, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Mirror blade
    ctx.rotate(cell.visualAngle);
    var halfLen = t * 0.35;
    var thick = Math.max(5.5, t * 0.1);

    // Metallic bevel housing
    roundRect(ctx, -halfLen, -thick / 2, halfLen * 2, thick, thick * 0.45);
    var mGrad = ctx.createLinearGradient(0, -thick / 2, 0, thick / 2);
    mGrad.addColorStop(0, '#f4fbff');
    mGrad.addColorStop(0.35, '#8ee8ff');
    mGrad.addColorStop(0.65, '#3b6496');
    mGrad.addColorStop(1, '#dceeff');
    ctx.fillStyle = mGrad;
    ctx.shadowColor = 'rgba(120, 226, 255, 0.55)';
    ctx.shadowBlur = 8;
    ctx.fill();

    // Razor silver reflection line
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-halfLen * 0.85, 0);
    ctx.lineTo(halfLen * 0.85, 0);
    ctx.stroke();

    ctx.restore();
  }

  function drawSplitter(cx, cy, t, cell) {
    ctx.save();
    ctx.translate(cx, cy);

    // Socket ring
    ctx.beginPath();
    ctx.arc(0, 0, t * 0.35, 0, Math.PI * 2);
    if (cell.placed) {
      ctx.fillStyle = 'rgba(24, 24, 58, 0.62)';
      ctx.strokeStyle = 'rgba(182, 132, 255, 0.65)';
    } else {
      ctx.fillStyle = 'rgba(12, 32, 56, 0.58)';
      ctx.strokeStyle = 'rgba(84, 232, 255, 0.45)';
    }
    ctx.lineWidth = 1.3;
    ctx.fill();
    ctx.stroke();

    // Translucent crystal prism diamond housing
    var dRad = t * 0.29;
    ctx.beginPath();
    ctx.moveTo(0, -dRad);
    ctx.lineTo(dRad, 0);
    ctx.lineTo(0, dRad);
    ctx.lineTo(-dRad, 0);
    ctx.closePath();
    var pGrad = ctx.createLinearGradient(-dRad, -dRad, dRad, dRad);
    pGrad.addColorStop(0, 'rgba(120, 244, 255, 0.28)');
    pGrad.addColorStop(0.5, 'rgba(205, 165, 255, 0.16)');
    pGrad.addColorStop(1, 'rgba(65, 200, 255, 0.32)');
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 244, 255, 0.82)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Half-silvered dichroic splitter plane (dashed + translucent glow)
    ctx.rotate(cell.visualAngle);
    var halfLen = t * 0.33;
    ctx.strokeStyle = 'rgba(155, 248, 255, 0.92)';
    ctx.lineWidth = Math.max(2.6, t * 0.052);
    ctx.setLineDash([t * 0.11, t * 0.065]);
    ctx.lineCap = 'round';
    ctx.shadowColor = '#46f2ff';
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(-halfLen, 0);
    ctx.lineTo(halfLen, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function drawFilter(cx, cy, t, cell) {
    var ci = COLOR_INFO[cell.color] || COLOR_INFO[1];
    var s = t * 0.78;
    var x0 = cx - s / 2;
    var y0 = cy - s / 2;

    ctx.save();
    // Stained-glass tinted aperture frame
    roundRect(ctx, x0, y0, s, s, t * 0.12);
    ctx.fillStyle = 'rgba(' + ci.rgb[0] + ',' + ci.rgb[1] + ',' + ci.rgb[2] + ', 0.22)';
    ctx.fill();
    ctx.strokeStyle = ci.hex;
    ctx.lineWidth = 2;
    ctx.shadowColor = ci.hex;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Optical grating bars inside filter
    ctx.strokeStyle = 'rgba(' + ci.rgb[0] + ',' + ci.rgb[1] + ',' + ci.rgb[2] + ', 0.45)';
    ctx.lineWidth = 1.25;
    for (var i = -1; i <= 1; i++) {
      var off = i * s * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + off, y0 + s * 0.14);
      ctx.lineTo(cx + off, y0 + s * 0.86);
      ctx.stroke();
    }

    // Accessible channel code badge (R / G / B)
    var br = t * 0.15;
    var bx0 = x0 + s - br * 0.85;
    var by0 = y0 + br * 0.85;
    ctx.fillStyle = '#07101f';
    ctx.beginPath();
    ctx.arc(bx0, by0, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ci.hex;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = ci.hex;
    ctx.font = '800 ' + Math.max(9, Math.round(t * 0.17)) + 'px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ci.code, bx0, by0 + 0.5);

    ctx.restore();
  }

  function drawPortal(cx, cy, t, cell) {
    var ps = PORTAL_STYLES[cell.pairId % PORTAL_STYLES.length];
    var r = t * 0.34;
    var spin = timeSec * (cell.pairId % 2 === 0 ? 1.8 : -1.8);

    ctx.save();
    ctx.translate(cx, cy);

    // Outer ambient glow
    var g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.35);
    g.addColorStop(0, 'rgba(10, 14, 30, 0.85)');
    g.addColorStop(0.55, ps.primary + '55');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Rotating dashed outer arc
    ctx.save();
    ctx.rotate(spin);
    ctx.strokeStyle = ps.primary;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([r * 0.65, r * 0.32]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Counter-rotating inner ring
    ctx.save();
    ctx.rotate(-spin * 1.5);
    ctx.strokeStyle = ps.secondary;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([r * 0.42, r * 0.28]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Pair glyph (I / II)
    ctx.fillStyle = '#f2f7ff';
    ctx.font = '800 ' + Math.max(10, Math.round(t * 0.18)) + 'px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ps.label, 0, 0.5);

    ctx.restore();
  }

  function drawTargetCrystal(cx, cy, t, cell) {
    var req = COLOR_INFO[cell.color] || COLOR_INFO[7];
    var rec = sim.targetReceived[cell.y][cell.x];
    var satisfied = rec === cell.color;
    var wrong = rec !== 0 && ((rec & ~cell.color) !== 0);
    var partial = rec !== 0 && !satisfied && !wrong;

    var r = t * 0.32;
    var pulse = 0.5 + 0.5 * Math.sin(timeSec * (satisfied ? 4.2 : 2.6));

    ctx.save();
    ctx.translate(cx, cy);

    // Radiant halo when locked in
    if (satisfied) {
      ctx.save();
      ctx.rotate(timeSec * 0.65);
      ctx.strokeStyle = req.hex;
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.lineWidth = 1.6;
      drawHexagon(ctx, 0, 0, r * (1.24 + pulse * 0.08));
      ctx.stroke();
      ctx.restore();

      var halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.6);
      halo.addColorStop(0, 'rgba(' + req.rgb[0] + ',' + req.rgb[1] + ',' + req.rgb[2] + ', 0.55)');
      halo.addColorStop(1, 'rgba(' + req.rgb[0] + ',' + req.rgb[1] + ',' + req.rgb[2] + ', 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (wrong) {
      // Flickering amber-red warning ring for over-saturated / wrong color
      ctx.strokeStyle = '#ff6b4a';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Faceted Hexagonal Crystal Body
    drawHexagon(ctx, 0, 0, r);
    if (satisfied) {
      var fillG = ctx.createRadialGradient(-r * 0.2, -r * 0.25, 1, 0, 0, r * 1.1);
      fillG.addColorStop(0, '#ffffff');
      fillG.addColorStop(0.35, req.hex);
      fillG.addColorStop(1, 'rgba(' + req.rgb[0] + ',' + req.rgb[1] + ',' + req.rgb[2] + ', 0.78)');
      ctx.fillStyle = fillG;
      ctx.shadowColor = req.hex;
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (partial || wrong) {
      var recInfo = COLOR_INFO[rec] || req;
      ctx.fillStyle = 'rgba(' + recInfo.rgb[0] + ',' + recInfo.rgb[1] + ',' + recInfo.rgb[2] + ', 0.34)';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(11, 18, 36, 0.85)';
      ctx.fill();
    }

    ctx.strokeStyle = req.hex;
    ctx.lineWidth = satisfied ? 2.4 : 2;
    ctx.stroke();

    // Inner facet lines
    ctx.strokeStyle = satisfied ? 'rgba(255, 255, 255, 0.7)' : 'rgba(' + req.rgb[0] + ',' + req.rgb[1] + ',' + req.rgb[2] + ', 0.38)';
    ctx.lineWidth = 1;
    drawHexagon(ctx, 0, 0, r * 0.54);
    ctx.stroke();

    // Crisp color letter inside gem when unpowered for instant readability
    if (!satisfied) {
      ctx.fillStyle = req.hex;
      ctx.font = '800 ' + Math.max(10, Math.round(t * 0.19)) + 'px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(req.code, 0, 0.5);
    } else {
      ctx.fillStyle = '#07101f';
      ctx.font = '900 ' + Math.max(10, Math.round(t * 0.18)) + 'px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', 0, 1);
    }

    // Colorblind-accessible RGB mini-pip indicators along bottom edge of tile
    var bits = [1, 2, 4];
    var pipSpacing = Math.max(8, t * 0.16);
    var pipY = t * 0.39;
    var pipR = Math.max(2.6, t * 0.052);
    for (var bi = 0; bi < 3; bi++) {
      var bit = bits[bi];
      var needBit = (cell.color & bit) !== 0;
      var gotBit = (rec & bit) !== 0;
      if (!needBit && !gotBit) continue;

      var px = (bi - 1) * pipSpacing;
      var bci = COLOR_INFO[bit];

      ctx.beginPath();
      ctx.arc(px, pipY, pipR, 0, Math.PI * 2);
      if (needBit && gotBit) {
        ctx.fillStyle = bci.hex;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      } else if (needBit && !gotBit) {
        ctx.fillStyle = '#081020';
        ctx.fill();
        ctx.strokeStyle = bci.hex;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (!needBit && gotBit) {
        // Unwanted extra channel warning!
        ctx.fillStyle = bci.hex;
        ctx.fill();
        ctx.strokeStyle = '#ff4242';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawGhostPreview() {
    if (state.solved || showTitle) return;
    var t = layout.tile;

    // Active drag ghost follows pointer
    if (dragState && dragState.active) {
      var rect = canvas.getBoundingClientRect();
      var px = dragState.curX - rect.left;
      var py = dragState.curY - rect.top;
      var fakeCell = {
        type: dragState.pieceType,
        ori: dragState.ori,
        placed: true,
        fixed: false,
        visualAngle: dragState.ori === 0 ? -Math.PI / 4 : Math.PI / 4
      };
      ctx.save();
      ctx.globalAlpha = 0.85;
      if (dragState.pieceType === 'mirror') {
        drawMirror(px, py, t, fakeCell);
      } else {
        drawSplitter(px, py, t, fakeCell);
      }
      ctx.restore();
      return;
    }

    // Hover placement ghost when a tray tool is selected
    if ((selectedTool === 'mirror' || selectedTool === 'splitter') && hoverCell) {
      var hc = state.grid[hoverCell.y][hoverCell.x];
      if (hc.type === 'empty') {
        var cx = layout.boardX + (hoverCell.x + 0.5) * t;
        var cy = layout.boardY + (hoverCell.y + 0.5) * t;
        var ghost = {
          type: selectedTool,
          ori: previewOri,
          placed: true,
          fixed: false,
          visualAngle: previewOri === 0 ? -Math.PI / 4 : Math.PI / 4
        };
        ctx.save();
        ctx.globalAlpha = 0.52;
        if (selectedTool === 'mirror') {
          drawMirror(cx, cy, t, ghost);
        } else {
          drawSplitter(cx, cy, t, ghost);
        }
        ctx.restore();
      }
    }
  }

  function drawEffectsAdditive() {
    if (shockwaves.length === 0 && sparkBurst.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (var i = 0; i < shockwaves.length; i++) {
      var sw = shockwaves[i];
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (var j = 0; j < sparkBurst.length; j++) {
      var sp = sparkBurst[j];
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ==================== GEOMETRY HELPERS ====================
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function drawHexagon(c, x, y, r) {
    c.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI / 3) * i - Math.PI / 2;
      var px = x + Math.cos(ang) * r;
      var py = y + Math.sin(ang) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  // ==================== BOOTSTRAP ====================
  loadLevel(state.levelIndex, true);
  requestAnimationFrame(render);
})(typeof globalThis !== 'undefined' ? globalThis : window);
