/* ==========================================================================
   SKYVAULT — Kinetic 2D Grappling-Hook Speedrun Platformer
   Pure headless core (SkyvaultCore) + Browser Canvas/Audio/UI runtime.
   Zero external dependencies, zero ES modules, zero network requests.
   ========================================================================== */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------------
     1. PHYSICS CONSTANTS
     ------------------------------------------------------------------------ */
  var CONSTANTS = {
    DT: 1 / 120,
    MAX_FRAME_DT: 0.05,
    PLAYER_W: 24,
    PLAYER_H: 38,

    GRAVITY: 1750,
    FALL_GRAVITY_MULT: 1.22,
    APEX_GRAVITY_MULT: 0.78,
    APEX_VEL_THRESHOLD: 95,
    MAX_FALL_SPEED: 980,

    MAX_RUN_SPEED: 345,
    RUN_ACCEL: 3300,
    RUN_DECEL: 3500,
    TURN_ACCEL_MULT: 1.48,
    AIR_ACCEL: 2400,
    AIR_DECEL: 380,
    AIR_OVER_SPEED_DRAG: 120,

    JUMP_VEL: -625,
    JUMP_CUT_MULT: 0.5,
    JUMP_CUT_THRESHOLD: -210,
    COYOTE_TIME: 0.11,
    JUMP_BUFFER: 0.12,

    WALL_SLIDE_MAX: 150,
    WALL_COYOTE_TIME: 0.11,
    WALL_JUMP_VX: 385,
    WALL_JUMP_VY: -600,
    WALL_JUMP_LOCK: 0.11,

    GRAPPLE_RANGE: 280,
    GRAPPLE_MIN_LEN: 56,
    SWING_GRAVITY: 1580,
    SWING_PUMP_ACCEL: 920,
    SWING_ARC_AMP: 1.0012,
    MAX_SWING_SPEED: 880,
    SWING_RELEASE_BOOST: 1.13,
    SWING_RELEASE_UP_BOOST: 105,
    SWING_JUMP_BOOST: 1.15,
    SWING_JUMP_VY_BOOST: -175,
    MAX_LAUNCH_SPEED: 940,

    DASH_SPEED: 745,
    DASH_DURATION: 0.155,
    DASH_COOLDOWN: 0.08,
    DASH_END_VX_MULT: 0.62,
    DASH_END_VY_MULT: 0.48,
    WAVEDASH_SPEED: 530,

    ORB_RADIUS: 34,
    ORB_RESPAWN_TIME: 2.2,
    ORB_BUOYANCY_VY: -145,

    SPRING_POWER_DEFAULT: 890,
    SPRING_COOLDOWN: 0.14,

    PORTAL_RADIUS: 44,
    CHECKPOINT_W: 42,
    CHECKPOINT_H: 76,
    DEATH_RESPAWN_TIME: 0.2,

    SPIKE_INSET_X: 5,
    SPIKE_INSET_TIP: 4,

    GHOST_SAMPLE_INTERVAL: 1 / 30,
    GHOST_MAX_SAMPLES: 1500,

    SCARF_NODES: 9,
    HIGH_SPEED_LINE_THRESHOLD: 510
  };

  /* ------------------------------------------------------------------------
     2. HANDCRAFTED COURSES (Course 0 "Sky Trial" + 10 Sky-Temple Courses)
     ------------------------------------------------------------------------ */
  function plat(x, y, w, h, kind) {
    return { x: x, y: y, w: w, h: h, kind: kind || 'sandstone' };
  }
  function anchor(x, y) {
    return { x: x, y: y };
  }
  function orb(x, y) {
    return { x: x, y: y };
  }
  function spring(x, y, power, dir) {
    return { x: x, y: y, w: 46, h: 14, power: power || CONSTANTS.SPRING_POWER_DEFAULT, dir: dir || 'up' };
  }
  function spike(x, y, w, h, dir) {
    return { x: x, y: y, w: w, h: h || 16, dir: dir || 'up' };
  }
  function cp(x, y) {
    return { x: x, y: y };
  }

  var COURSES = [
    /* --- COURSE 0: SKY TRIAL (Interactive Tutorial, zero hazards) --- */
    {
      id: 0,
      code: '00',
      name: 'Sky Trial',
      subtitle: 'Guided Tutorial',
      isTutorial: true,
      safeVoid: true,
      worldW: 1840,
      worldH: 740,
      spawn: { x: 100, y: 422 },
      portal: { x: 1620, y: 378 },
      medals: { splus: 5.5, gold: 7.5, silver: 11.0, bronze: 18.0 },
      platforms: [
        plat(0, 460, 320, 110, 'sandstone'),
        plat(445, 460, 290, 110, 'sandstone'),
        plat(1010, 440, 250, 120, 'sandstone'),
        plat(1445, 430, 310, 120, 'sandstone'),
        /* Gentle decorative stepping cloud-stone ledges below gaps for zero frustration */
        plat(310, 560, 150, 50, 'sandstone'),
        plat(725, 580, 300, 50, 'sandstone'),
        plat(1250, 550, 210, 50, 'sandstone')
      ],
      anchors: [
        anchor(870, 290)
      ],
      orbs: [
        orb(1345, 385)
      ],
      springs: [],
      spikes: [],
      checkpoints: [],
      tutorialTriggers: [
        { step: 1, minX: 0, text: 'Run (A/D) and JUMP (Space) across the gap.' },
        { step: 2, minX: 430, text: 'HOLD Left-Click (or E) near the pulsing Brass Anchor to Grapple & Swing!' },
        { step: 3, minX: 990, text: 'Hit SHIFT to Air-Dash through the Wind Orb and enter the Sky Portal!' }
      ]
    },

    /* --- COURSE 1: SUNBREAK CAUSEWAY --- */
    {
      id: 1,
      code: '01',
      name: 'Sunbreak Causeway',
      subtitle: 'Momentum Awakening',
      worldW: 2380,
      worldH: 760,
      spawn: { x: 100, y: 462 },
      portal: { x: 2150, y: 342 },
      medals: { splus: 6.2, gold: 8.5, silver: 12.0, bronze: 18.0 },
      platforms: [
        plat(0, 500, 320, 120, 'sandstone'),
        plat(455, 470, 250, 120, 'sandstone'),
        plat(960, 440, 280, 130, 'sandstone'),
        plat(1310, 515, 220, 90, 'obsidian'),
        plat(1560, 430, 220, 120, 'sandstone'),
        plat(1975, 395, 290, 130, 'sandstone')
      ],
      anchors: [
        anchor(830, 295),
        anchor(1430, 275),
        anchor(1865, 240)
      ],
      orbs: [
        orb(1870, 365)
      ],
      springs: [
        spring(1140, 426, 780, 'up')
      ],
      spikes: [
        spike(1355, 499, 130, 16, 'up')
      ],
      checkpoints: [
        cp(1040, 440)
      ]
    },

    /* --- COURSE 2: TWIN PENDULUMS --- */
    {
      id: 2,
      code: '02',
      name: 'Twin Pendulums',
      subtitle: 'Pendulum Rhythm',
      worldW: 2660,
      worldH: 780,
      spawn: { x: 100, y: 472 },
      portal: { x: 2445, y: 270 },
      medals: { splus: 6.8, gold: 9.2, silver: 13.0, bronze: 20.0 },
      platforms: [
        plat(0, 510, 300, 120, 'sandstone'),
        plat(570, 480, 210, 130, 'sandstone'),
        plat(1110, 450, 200, 130, 'obsidian'),
        plat(1650, 415, 220, 130, 'sandstone'),
        plat(2240, 325, 300, 130, 'sandstone'),
        /* Upper bonus spire for spring shortcut */
        plat(850, 225, 160, 28, 'obsidian')
      ],
      anchors: [
        anchor(435, 320),
        anchor(945, 325),
        anchor(1480, 260),
        anchor(1995, 230),
        anchor(2145, 195)
      ],
      orbs: [
        orb(1500, 390),
        orb(2090, 330)
      ],
      springs: [
        spring(645, 466, 860, 'up')
      ],
      spikes: [
        spike(1165, 434, 90, 16, 'up')
      ],
      checkpoints: [
        cp(1720, 415)
      ]
    },

    /* --- COURSE 3: GALE STEPS --- */
    {
      id: 3,
      code: '03',
      name: 'Gale Steps',
      subtitle: 'Wall-Kick Chimney',
      worldW: 2480,
      worldH: 920,
      spawn: { x: 100, y: 692 },
      portal: { x: 2260, y: 248 },
      medals: { splus: 7.4, gold: 10.0, silver: 14.5, bronze: 22.0 },
      platforms: [
        plat(0, 730, 340, 120, 'sandstone'),
        /* Obsidian wall-jump chimney */
        plat(430, 360, 68, 390, 'obsidian'),
        plat(650, 290, 68, 430, 'obsidian'),
        /* Top chimney exit ledge */
        plat(650, 290, 320, 56, 'sandstone'),
        /* Upper aerial orb run */
        plat(1190, 315, 200, 56, 'sandstone'),
        plat(1590, 335, 190, 56, 'obsidian'),
        plat(2055, 305, 300, 80, 'sandstone'),
        /* Safety catch terrace beneath chimney */
        plat(340, 780, 400, 70, 'sandstone'),
        /* Mid-bridge */
        plat(1370, 510, 220, 44, 'obsidian')
      ],
      anchors: [
        anchor(395, 515),
        anchor(1090, 195),
        anchor(1495, 185),
        anchor(1915, 175)
      ],
      orbs: [
        orb(1080, 295),
        orb(1495, 295),
        orb(1885, 285),
        orb(1975, 270)
      ],
      springs: [
        spring(265, 716, 920, 'up'),
        spring(1455, 496, 860, 'up')
      ],
      spikes: [
        spike(1235, 299, 75, 16, 'up'),
        spike(1640, 319, 85, 16, 'up')
      ],
      checkpoints: [
        cp(820, 290),
        cp(1615, 335)
      ]
    },

    /* --- COURSE 4: AMBER SPIRE --- */
    {
      id: 4,
      code: '04',
      name: 'Amber Spire',
      subtitle: 'Vertical Ascent',
      worldW: 2580,
      worldH: 940,
      spawn: { x: 100, y: 712 },
      portal: { x: 2350, y: 248 },
      medals: { splus: 7.8, gold: 10.6, silver: 15.0, bronze: 23.0 },
      platforms: [
        plat(0, 750, 320, 110, 'sandstone'),
        plat(440, 620, 210, 70, 'sandstone'),
        plat(760, 440, 190, 60, 'obsidian'),
        plat(580, 260, 200, 48, 'sandstone'),
        /* Spire crest & hanging arch */
        plat(1120, 250, 260, 56, 'sandstone'),
        plat(1520, 110, 220, 115, 'obsidian'),
        plat(1520, 385, 240, 64, 'sandstone'),
        plat(1930, 460, 170, 56, 'obsidian'),
        plat(2150, 305, 310, 90, 'sandstone'),
        /* Side kick pillar */
        plat(960, 300, 60, 220, 'obsidian')
      ],
      anchors: [
        anchor(665, 455),
        anchor(980, 165),
        anchor(1465, 285),
        anchor(1860, 260),
        anchor(2075, 195)
      ],
      orbs: [
        orb(695, 330),
        orb(1855, 375),
        orb(2050, 310)
      ],
      springs: [
        spring(250, 736, 930, 'up'),
        spring(565, 606, 900, 'up'),
        spring(1990, 446, 910, 'up')
      ],
      spikes: [
        spike(1215, 234, 90, 16, 'up'),
        spike(1570, 225, 120, 16, 'down')
      ],
      checkpoints: [
        cp(1155, 250),
        cp(1635, 385)
      ]
    },

    /* --- COURSE 5: CRIMSON VIADUCT --- */
    {
      id: 5,
      code: '05',
      name: 'Crimson Viaduct',
      subtitle: 'Thornweave Bridge',
      worldW: 2920,
      worldH: 780,
      spawn: { x: 95, y: 462 },
      portal: { x: 2700, y: 365 },
      medals: { splus: 8.2, gold: 11.2, silver: 16.0, bronze: 24.0 },
      platforms: [
        plat(0, 500, 290, 120, 'sandstone'),
        plat(410, 500, 320, 70, 'obsidian'),
        plat(880, 470, 260, 70, 'sandstone'),
        plat(1290, 505, 320, 70, 'obsidian'),
        plat(1770, 465, 240, 80, 'sandstone'),
        plat(2180, 470, 220, 70, 'obsidian'),
        plat(2525, 420, 280, 120, 'sandstone'),
        /* Low obsidian lintels creating fast sling slots */
        plat(505, 260, 140, 85, 'obsidian'),
        plat(1380, 250, 140, 90, 'obsidian'),
        plat(2210, 230, 160, 95, 'obsidian')
      ],
      anchors: [
        anchor(360, 330),
        anchor(800, 300),
        anchor(1210, 310),
        anchor(1690, 285),
        anchor(2100, 285),
        anchor(2460, 255)
      ],
      orbs: [
        orb(795, 425),
        orb(1215, 435),
        orb(1685, 405),
        orb(2095, 400),
        orb(2455, 375)
      ],
      springs: [
        spring(1070, 456, 820, 'up')
      ],
      spikes: [
        spike(515, 484, 110, 16, 'up'),
        spike(530, 345, 90, 16, 'down'),
        spike(1385, 489, 125, 16, 'up'),
        spike(1405, 340, 90, 16, 'down'),
        spike(2230, 454, 115, 16, 'up')
      ],
      checkpoints: [
        cp(950, 470),
        cp(1865, 465)
      ]
    },

    /* --- COURSE 6: WINDMILL CHORUS --- */
    {
      id: 6,
      code: '06',
      name: 'Windmill Chorus',
      subtitle: 'Aerial Chain-Swing',
      worldW: 3120,
      worldH: 820,
      spawn: { x: 95, y: 422 },
      portal: { x: 2890, y: 315 },
      medals: { splus: 7.9, gold: 10.8, silver: 15.5, bronze: 24.0 },
      platforms: [
        plat(0, 460, 270, 120, 'sandstone'),
        plat(960, 485, 190, 65, 'obsidian'),
        plat(1820, 455, 190, 65, 'sandstone'),
        plat(2700, 370, 300, 120, 'sandstone'),
        /* Optional low safety piers with spikes on edges */
        plat(550, 620, 180, 46, 'obsidian'),
        plat(1420, 600, 180, 46, 'obsidian'),
        plat(2290, 560, 180, 46, 'obsidian')
      ],
      anchors: [
        anchor(395, 290),
        anchor(660, 250),
        anchor(860, 280),
        anchor(1265, 265),
        anchor(1545, 225),
        anchor(1735, 270),
        anchor(2145, 240),
        anchor(2420, 195),
        anchor(2610, 225)
      ],
      orbs: [
        orb(530, 395),
        orb(775, 420),
        orb(1400, 390),
        orb(1640, 405),
        orb(2280, 355),
        orb(2525, 345)
      ],
      springs: [
        spring(615, 606, 940, 'up'),
        spring(1485, 586, 940, 'up'),
        spring(2355, 546, 940, 'up')
      ],
      spikes: [
        spike(565, 604, 38, 16, 'up'),
        spike(1435, 584, 38, 16, 'up'),
        spike(2305, 544, 38, 16, 'up')
      ],
      checkpoints: [
        cp(1055, 485),
        cp(1915, 455)
      ]
    },

    /* --- COURSE 7: OBSIDIAN SHAFT --- */
    {
      id: 7,
      code: '07',
      name: 'Obsidian Shaft',
      subtitle: 'Dive & Rebound',
      worldW: 2860,
      worldH: 1020,
      spawn: { x: 95, y: 242 },
      portal: { x: 2620, y: 270 },
      medals: { splus: 8.6, gold: 11.8, silver: 17.0, bronze: 25.0 },
      platforms: [
        plat(0, 280, 300, 80, 'sandstone'),
        /* First plunge cliff walls */
        plat(440, 260, 72, 410, 'obsidian'),
        plat(440, 820, 460, 70, 'obsidian'),
        plat(860, 460, 210, 60, 'sandstone'),
        /* Mid-canyon wall-kick shaft */
        plat(1230, 360, 66, 380, 'obsidian'),
        plat(1450, 280, 66, 390, 'obsidian'),
        plat(1450, 280, 260, 56, 'sandstone'),
        /* Second drop & ascent */
        plat(1880, 690, 260, 66, 'obsidian'),
        plat(2210, 480, 150, 54, 'sandstone'),
        plat(2430, 325, 310, 90, 'sandstone'),
        /* Low rescue bridge under shaft */
        plat(1190, 790, 360, 56, 'sandstone')
      ],
      anchors: [
        anchor(395, 485),
        anchor(695, 580),
        anchor(1150, 280),
        anchor(1800, 470),
        anchor(2100, 330),
        anchor(2345, 225)
      ],
      orbs: [
        orb(620, 700),
        orb(1160, 440),
        orb(1795, 380),
        orb(2050, 540),
        orb(2360, 355)
      ],
      springs: [
        spring(790, 806, 940, 'up'),
        spring(1320, 776, 960, 'up'),
        spring(1985, 676, 940, 'up')
      ],
      spikes: [
        spike(560, 804, 150, 16, 'up'),
        spike(1900, 674, 58, 16, 'up'),
        spike(2065, 674, 58, 16, 'up')
      ],
      checkpoints: [
        cp(955, 460),
        cp(1560, 280)
      ]
    },

    /* --- COURSE 8: SOLSTICE SPRINGS --- */
    {
      id: 8,
      code: '08',
      name: 'Solstice Springs',
      subtitle: 'Vaulting Arcs',
      worldW: 3260,
      worldH: 900,
      spawn: { x: 100, y: 612 },
      portal: { x: 3030, y: 265 },
      medals: { splus: 8.4, gold: 11.4, silver: 16.5, bronze: 25.0 },
      platforms: [
        plat(0, 650, 310, 110, 'sandstone'),
        plat(500, 610, 180, 64, 'obsidian'),
        plat(880, 420, 210, 64, 'sandstone'),
        plat(1320, 640, 190, 64, 'obsidian'),
        plat(1720, 410, 220, 64, 'sandstone'),
        plat(2180, 600, 190, 64, 'obsidian'),
        plat(2560, 390, 170, 60, 'sandstone'),
        plat(2840, 320, 310, 95, 'sandstone'),
        /* High obsidian dividers */
        plat(1190, 130, 80, 210, 'obsidian'),
        plat(2040, 120, 80, 210, 'obsidian')
      ],
      anchors: [
        anchor(410, 455),
        anchor(750, 265),
        anchor(1210, 440),
        anchor(1585, 250),
        anchor(2060, 415),
        anchor(2435, 245),
        anchor(2785, 195)
      ],
      orbs: [
        orb(735, 395),
        orb(1190, 520),
        orb(1570, 380),
        orb(2040, 505),
        orb(2445, 365),
        orb(2765, 315)
      ],
      springs: [
        spring(565, 596, 930, 'up'),
        spring(1390, 626, 950, 'up'),
        spring(2250, 586, 950, 'up'),
        spring(2620, 376, 780, 'up')
      ],
      spikes: [
        spike(940, 404, 70, 16, 'up'),
        spike(1790, 394, 70, 16, 'up'),
        spike(1198, 340, 64, 16, 'down'),
        spike(2048, 330, 64, 16, 'down')
      ],
      checkpoints: [
        cp(1040, 420),
        cp(1895, 410)
      ]
    },

    /* --- COURSE 9: VALKYRIE RUN --- */
    {
      id: 9,
      code: '09',
      name: 'Valkyrie Run',
      subtitle: 'High-Speed Gauntlet',
      worldW: 3680,
      worldH: 860,
      spawn: { x: 95, y: 492 },
      portal: { x: 3455, y: 315 },
      medals: { splus: 9.6, gold: 13.0, silver: 18.5, bronze: 28.0 },
      platforms: [
        plat(0, 530, 300, 120, 'sandstone'),
        plat(430, 510, 220, 70, 'obsidian'),
        plat(960, 470, 260, 75, 'sandstone'),
        plat(1360, 540, 240, 70, 'obsidian'),
        plat(1750, 440, 200, 70, 'sandstone'),
        /* Fast wall-kick kink */
        plat(2090, 260, 60, 280, 'obsidian'),
        plat(2290, 220, 60, 270, 'obsidian'),
        plat(2290, 490, 280, 70, 'sandstone'),
        plat(2730, 510, 230, 70, 'obsidian'),
        plat(3245, 370, 315, 110, 'sandstone'),
        /* Lower lintel challenge */
        plat(2770, 210, 160, 85, 'obsidian')
      ],
      anchors: [
        anchor(375, 345),
        anchor(800, 290),
        anchor(1265, 310),
        anchor(1645, 270),
        anchor(2015, 265),
        anchor(2645, 310),
        anchor(2960, 290),
        anchor(3135, 215)
      ],
      orbs: [
        orb(770, 425),
        orb(880, 410),
        orb(1655, 420),
        orb(2640, 430),
        orb(3060, 385),
        orb(3165, 345)
      ],
      springs: [
        spring(580, 496, 860, 'up'),
        spring(1530, 526, 900, 'up'),
        spring(2890, 496, 880, 'up')
      ],
      spikes: [
        spike(475, 494, 80, 16, 'up'),
        spike(1400, 524, 100, 16, 'up'),
        spike(1815, 424, 75, 16, 'up'),
        spike(2760, 494, 95, 16, 'up'),
        spike(2790, 295, 120, 16, 'down')
      ],
      checkpoints: [
        cp(1080, 470),
        cp(2415, 490)
      ]
    },

    /* --- COURSE 10: CROWN OF THE SKYVAULT --- */
    {
      id: 10,
      code: '10',
      name: 'Crown of the Skyvault',
      subtitle: 'Grand Citadel Finale',
      worldW: 4060,
      worldH: 980,
      spawn: { x: 100, y: 612 },
      portal: { x: 3825, y: 270 },
      medals: { splus: 11.0, gold: 14.8, silver: 21.0, bronze: 32.0 },
      platforms: [
        /* Opening terrace */
        plat(0, 650, 320, 120, 'sandstone'),
        plat(470, 595, 220, 70, 'obsidian'),
        /* Obsidian twin chimney */
        plat(820, 330, 64, 340, 'obsidian'),
        plat(1040, 270, 64, 360, 'obsidian'),
        plat(1040, 270, 250, 56, 'sandstone'),
        /* Soaring zenith anchor run */
        plat(1790, 410, 200, 62, 'sandstone'),
        plat(2330, 540, 230, 66, 'obsidian'),
        /* Hanging thorn arch */
        plat(2690, 145, 210, 120, 'obsidian'),
        plat(2690, 430, 240, 64, 'sandstone'),
        /* Final sky-dive & summit portal */
        plat(3130, 640, 220, 68, 'obsidian'),
        plat(3620, 325, 320, 110, 'sandstone'),
        /* Rescue pad under chimney */
        plat(760, 720, 360, 60, 'sandstone')
      ],
      anchors: [
        anchor(395, 445),
        anchor(750, 415),
        anchor(1410, 175),
        anchor(1640, 200),
        anchor(2140, 245),
        anchor(2595, 290),
        anchor(3035, 335),
        anchor(3370, 390),
        anchor(3535, 230)
      ],
      orbs: [
        orb(1465, 310),
        orb(1675, 340),
        orb(2135, 390),
        orb(2240, 445),
        orb(2610, 415),
        orb(3025, 480),
        orb(3395, 515),
        orb(3505, 380)
      ],
      springs: [
        spring(620, 581, 880, 'up'),
        spring(930, 706, 960, 'up'),
        spring(2415, 526, 930, 'up'),
        spring(3210, 626, 970, 'up')
      ],
      spikes: [
        spike(510, 579, 80, 16, 'up'),
        spike(1855, 394, 70, 16, 'up'),
        spike(2345, 524, 52, 16, 'up'),
        spike(2495, 524, 52, 16, 'up'),
        spike(2725, 265, 140, 16, 'down'),
        spike(3145, 624, 48, 16, 'up'),
        spike(3285, 624, 48, 16, 'up')
      ],
      checkpoints: [
        cp(1165, 270),
        cp(2815, 430)
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     3. PURE UTILITY FUNCTIONS
     ------------------------------------------------------------------------ */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var totalMs = Math.round(sec * 1000);
    var mins = Math.floor(totalMs / 60000);
    var rem = totalMs - mins * 60000;
    var secs = Math.floor(rem / 1000);
    var ms = rem - secs * 1000;
    var mStr = mins < 10 ? '0' + mins : '' + mins;
    var sStr = secs < 10 ? '0' + secs : '' + secs;
    var msStr = ms < 10 ? '00' + ms : ms < 100 ? '0' + ms : '' + ms;
    return mStr + ':' + sStr + '.' + msStr;
  }

  function formatDelta(deltaSec) {
    var sign = deltaSec <= 0 ? '-' : '+';
    var abs = Math.abs(deltaSec);
    return sign + abs.toFixed(3) + 's';
  }

  function getMedalForTime(course, timeSec) {
    if (!course || !course.medals || !isFinite(timeSec) || timeSec <= 0) return 'none';
    var m = course.medals;
    if (timeSec <= m.splus) return 'splus';
    if (timeSec <= m.gold) return 'gold';
    if (timeSec <= m.silver) return 'silver';
    if (timeSec <= m.bronze) return 'bronze';
    return 'none';
  }

  function medalLabel(medal) {
    if (medal === 'splus') return 'S+';
    if (medal === 'gold') return 'GOLD';
    if (medal === 'silver') return 'SILVER';
    if (medal === 'bronze') return 'BRONZE';
    return '--';
  }

  function medalRank(medal) {
    if (medal === 'splus') return 4;
    if (medal === 'gold') return 3;
    if (medal === 'silver') return 2;
    if (medal === 'bronze') return 1;
    return 0;
  }

  function getNextMedalTarget(course, bestTime) {
    var m = course.medals;
    if (!bestTime || !isFinite(bestTime)) {
      return { medal: 'splus', time: m.splus };
    }
    if (bestTime <= m.splus) return { medal: 'splus', time: m.splus };
    if (bestTime <= m.gold) return { medal: 'splus', time: m.splus };
    if (bestTime <= m.silver) return { medal: 'gold', time: m.gold };
    if (bestTime <= m.bronze) return { medal: 'silver', time: m.silver };
    return { medal: 'bronze', time: m.bronze };
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function distSq(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return dx * dx + dy * dy;
  }

  /* ------------------------------------------------------------------------
     4. STATE CREATION & ANCHOR TARGETING
     ------------------------------------------------------------------------ */
  function createPlayerState(course, checkpointPos) {
    var sx = checkpointPos ? checkpointPos.x : course.spawn.x;
    var sy = checkpointPos ? checkpointPos.y : course.spawn.y;
    var scarf = [];
    for (var i = 0; i < CONSTANTS.SCARF_NODES; i++) {
      scarf.push({ x: sx + CONSTANTS.PLAYER_W * 0.5 - i * 4, y: sy + 12 });
    }
    return {
      x: sx,
      y: sy,
      w: CONSTANTS.PLAYER_W,
      h: CONSTANTS.PLAYER_H,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      wallDir: 0,
      wallCoyoteTimer: 0,
      lastWallDir: 0,
      wallJumpLockTimer: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpPrevHeld: false,

      dashes: 1,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      dashPrevHeld: false,

      grappleIndex: -1,
      grappleLen: 0,
      grapplePrevHeld: false,
      grappleLockIndex: -1,
      grappleTension: 0,

      dead: false,
      deathTimer: 0,
      finished: false,
      scaleX: 1,
      scaleY: 1,
      runCycle: 0,
      stepAccum: 0,
      scarf: scarf
    };
  }

  function createCourseRuntime(course) {
    var orbStates = [];
    for (var i = 0; i < course.orbs.length; i++) {
      orbStates.push({ active: true, timer: 0 });
    }
    var springStates = [];
    for (var j = 0; j < course.springs.length; j++) {
      springStates.push({ cooldown: 0, compress: 0 });
    }
    var cpStates = [];
    for (var k = 0; k < course.checkpoints.length; k++) {
      cpStates.push({ activated: false });
    }
    return {
      course: course,
      player: createPlayerState(course, null),
      orbs: orbStates,
      springs: springStates,
      checkpoints: cpStates,
      activeCheckpointIndex: -1,
      runTime: 0,
      timerStarted: false,
      lastSafeX: course.spawn.x,
      lastSafeY: course.spawn.y,
      tutorialStep: 1,
      ghostSamples: [],
      ghostSampleTimer: 0
    };
  }

  function findBestAnchor(player, anchors, range, mode, aimX, aimY) {
    var cx = player.x + player.w * 0.5;
    var cy = player.y + player.h * 0.5;
    var r = range || CONSTANTS.GRAPPLE_RANGE;
    var rSq = r * r;
    var bestIdx = -1;
    var bestScore = Infinity;

    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      var dSq = distSq(cx, cy, a.x, a.y);
      if (dSq > rSq) continue;
      var d = Math.sqrt(dSq);
      var score = d;

      if (mode === 'cursor' && isFinite(aimX) && isFinite(aimY)) {
        var cursorDist = Math.sqrt(distSq(aimX, aimY, a.x, a.y));
        /* Blend player proximity and cursor aim generously so fast clicks feel snappy */
        score = cursorDist * 0.88 + d * 0.25;
      } else {
        /* Auto-target prefers anchors ahead of facing/velocity and slightly above player */
        var dx = a.x - cx;
        var dy = a.y - cy;
        var dirSign = Math.abs(player.vx) > 60 ? (player.vx >= 0 ? 1 : -1) : player.facing;
        if (dx * dirSign > 10) score -= 95;
        else if (dx * dirSign < -35) score += 110;
        if (dy < 15) score -= 45;
      }

      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  /* ------------------------------------------------------------------------
     5. COLLISION HELPERS
     ------------------------------------------------------------------------ */
  function resolveHorizontal(p, platforms) {
    for (var i = 0; i < platforms.length; i++) {
      var pl = platforms[i];
      if (!rectsOverlap(p, pl)) continue;
      if (p.vx > 0) {
        p.x = pl.x - p.w;
        p.vx = 0;
      } else if (p.vx < 0) {
        p.x = pl.x + pl.w;
        p.vx = 0;
      } else {
        /* Push out along smaller penetration if stationary */
        var overlapL = (p.x + p.w) - pl.x;
        var overlapR = (pl.x + pl.w) - p.x;
        p.x = overlapL < overlapR ? pl.x - p.w : pl.x + pl.w;
      }
    }
  }

  function resolveVertical(p, platforms) {
    var landed = false;
    for (var i = 0; i < platforms.length; i++) {
      var pl = platforms[i];
      if (!rectsOverlap(p, pl)) continue;
      if (p.vy > 0) {
        p.y = pl.y - p.h;
        p.vy = 0;
        landed = true;
      } else if (p.vy < 0) {
        p.y = pl.y + pl.h;
        p.vy = 0;
      } else {
        var overlapT = (p.y + p.h) - pl.y;
        var overlapB = (pl.y + pl.h) - p.y;
        if (overlapT <= overlapB) {
          p.y = pl.y - p.h;
          landed = true;
        } else {
          p.y = pl.y + pl.h;
        }
      }
    }
    return landed;
  }

  function detectWall(p, platforms) {
    var probe = 3;
    var wall = 0;
    for (var i = 0; i < platforms.length; i++) {
      var pl = platforms[i];
      if (p.y + p.h <= pl.y + 4 || p.y >= pl.y + pl.h - 4) continue;
      if (Math.abs((p.x + p.w) - pl.x) <= probe) {
        wall = 1;
        break;
      }
      if (Math.abs(p.x - (pl.x + pl.w)) <= probe) {
        wall = -1;
        break;
      }
    }
    return wall;
  }

  function detectGrounded(p, platforms) {
    for (var i = 0; i < platforms.length; i++) {
      var pl = platforms[i];
      if (p.x + p.w <= pl.x + 1 || p.x >= pl.x + pl.w - 1) continue;
      if (Math.abs((p.y + p.h) - pl.y) <= 2) return true;
    }
    return false;
  }

  function respawnAtCheckpoint(rt) {
    var c = rt.course;
    var pos = null;
    if (rt.activeCheckpointIndex >= 0 && c.checkpoints[rt.activeCheckpointIndex]) {
      var chk = c.checkpoints[rt.activeCheckpointIndex];
      pos = { x: chk.x - CONSTANTS.PLAYER_W * 0.5, y: chk.y - CONSTANTS.PLAYER_H };
    }
    rt.player = createPlayerState(c, pos);
    for (var i = 0; i < rt.orbs.length; i++) {
      rt.orbs[i].active = true;
      rt.orbs[i].timer = 0;
    }
    for (var j = 0; j < rt.springs.length; j++) {
      rt.springs[j].cooldown = 0;
      rt.springs[j].compress = 0;
    }
  }

  function updateScarf(p, dt) {
    var s = p.scarf;
    if (!s || s.length === 0) return;
    var hx = p.x + p.w * 0.5 - p.facing * 5;
    var hy = p.y + 13;
    s[0].x = hx;
    s[0].y = hy;
    var segLen = 5.2;
    var windX = -p.facing * 65 - p.vx * 0.14;
    var windY = -12 - p.vy * 0.06;
    for (var i = 1; i < s.length; i++) {
      var prev = s[i - 1];
      var cur = s[i];
      cur.x += windX * dt;
      cur.y += (windY + Math.sin(i * 1.1 + p.runCycle * 3.5) * 32) * dt;
      var dx = cur.x - prev.x;
      var dy = cur.y - prev.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > segLen && d > 0.0001) {
        cur.x = prev.x + (dx / d) * segLen;
        cur.y = prev.y + (dy / d) * segLen;
      }
    }
  }

  /* ------------------------------------------------------------------------
     6. FIXED-TIMESTEP PHYSICS STEP (Pure & Deterministic)
     ------------------------------------------------------------------------ */
  function stepPhysics(rt, input, dt, events) {
    var ev = events || [];
    var c = rt.course;
    var p = rt.player;

    if (p.finished) return ev;

    /* Tick orb & spring timers even during brief death burst */
    for (var oi = 0; oi < rt.orbs.length; oi++) {
      if (!rt.orbs[oi].active) {
        rt.orbs[oi].timer -= dt;
        if (rt.orbs[oi].timer <= 0) {
          rt.orbs[oi].active = true;
          rt.orbs[oi].timer = 0;
        }
      }
    }
    for (var si = 0; si < rt.springs.length; si++) {
      if (rt.springs[si].cooldown > 0) rt.springs[si].cooldown -= dt;
      if (rt.springs[si].compress > 0) rt.springs[si].compress = Math.max(0, rt.springs[si].compress - dt * 5);
    }

    if (rt.timerStarted) {
      rt.runTime += dt;
    }

    if (p.dead) {
      p.deathTimer -= dt;
      if (p.deathTimer <= 0) {
        respawnAtCheckpoint(rt);
        ev.push({ type: 'respawn', x: rt.player.x + rt.player.w * 0.5, y: rt.player.y + rt.player.h * 0.5 });
      }
      return ev;
    }

    var moveX = clamp((input.right ? 1 : 0) - (input.left ? 1 : 0), -1, 1);
    var moveY = clamp((input.down ? 1 : 0) - (input.up ? 1 : 0), -1, 1);
    var jumpHeld = !!input.jump;
    var jumpPressed = jumpHeld && !p.jumpPrevHeld;
    var dashHeld = !!input.dash;
    var dashPressed = dashHeld && !p.dashPrevHeld;
    var grappleHeld = !!input.grapple;
    var grappleMode = input.grappleMode || 'auto';

    if (moveX !== 0 || jumpPressed || dashPressed || grappleHeld) {
      rt.timerStarted = true;
    }

    if (moveX !== 0 && p.wallJumpLockTimer <= 0) {
      p.facing = moveX > 0 ? 1 : -1;
    }

    /* Squash/stretch spring-back */
    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 16);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 16);

    /* Cooldowns & buffers */
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.wallJumpLockTimer > 0) p.wallJumpLockTimer -= dt;

    if (p.grounded) {
      p.coyoteTimer = CONSTANTS.COYOTE_TIME;
      p.dashes = 1;
      rt.lastSafeX = p.x;
      rt.lastSafeY = p.y;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.wallDir !== 0 && !p.grounded) {
      p.wallCoyoteTimer = CONSTANTS.WALL_COYOTE_TIME;
      p.lastWallDir = p.wallDir;
      p.dashes = 1;
    } else {
      p.wallCoyoteTimer = Math.max(0, p.wallCoyoteTimer - dt);
    }

    if (jumpPressed) {
      p.jumpBufferTimer = CONSTANTS.JUMP_BUFFER;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    /* Determine lock-on anchor when not grappling */
    p.grappleLockIndex = findBestAnchor(p, c.anchors, CONSTANTS.GRAPPLE_RANGE, grappleMode, input.aimX, input.aimY);

    /* Trigger Grapple Latch */
    if (grappleHeld && p.grappleIndex === -1 && p.grappleLockIndex >= 0 && p.dashTimer <= 0) {
      var targetAnchor = c.anchors[p.grappleLockIndex];
      var pcx = p.x + p.w * 0.5;
      var pcy = p.y + p.h * 0.5;
      var adx = pcx - targetAnchor.x;
      var ady = pcy - targetAnchor.y;
      var adist = Math.sqrt(adx * adx + ady * ady);
      p.grappleIndex = p.grappleLockIndex;
      p.grappleLen = clamp(adist, CONSTANTS.GRAPPLE_MIN_LEN, CONSTANTS.GRAPPLE_RANGE);
      /* Crisp initial tug so low-speed catches still arc dynamically */
      if (Math.sqrt(p.vx * p.vx + p.vy * p.vy) < 260 && adist > 20) {
        p.vx += (-adx / adist) * 105 + p.facing * 95;
        p.vy += (-ady / adist) * 110;
      }
      p.dashes = 1;
      p.scaleX = 0.88;
      p.scaleY = 1.16;
      ev.push({ type: 'grapple_latch', x: targetAnchor.x, y: targetAnchor.y });
    }

    /* Trigger Air-Dash */
    if (dashPressed && p.dashes > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      if (p.grappleIndex !== -1) {
        p.grappleIndex = -1;
        p.grappleTension = 0;
        ev.push({ type: 'grapple_release', x: p.x + p.w * 0.5, y: p.y + p.h * 0.5, boost: false });
      }
      var dx = moveX;
      var dy = moveY;
      if (dx === 0 && dy === 0) {
        dx = p.facing;
        dy = 0;
      }
      var len = Math.sqrt(dx * dx + dy * dy);
      p.dashDirX = dx / len;
      p.dashDirY = dy / len;
      p.dashTimer = CONSTANTS.DASH_DURATION;
      p.dashes -= 1;
      p.vx = p.dashDirX * CONSTANTS.DASH_SPEED;
      p.vy = p.dashDirY * CONSTANTS.DASH_SPEED;
      p.scaleX = Math.abs(p.dashDirX) > Math.abs(p.dashDirY) ? 1.34 : 0.74;
      p.scaleY = Math.abs(p.dashDirX) > Math.abs(p.dashDirY) ? 0.72 : 1.32;
      ev.push({ type: 'dash', x: p.x + p.w * 0.5, y: p.y + p.h * 0.5, dirX: p.dashDirX, dirY: p.dashDirY });
    }

    /* Movement Branches: Dash / Grapple Pendulum / Standard Run & Air */
    var wasGrounded = p.grounded;
    var releasedGrappleByInput = false;

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * CONSTANTS.DASH_SPEED;
      p.vy = p.dashDirY * CONSTANTS.DASH_SPEED;
      /* Wave-dash / jump-cancel dash if pressing jump near ground */
      if (jumpPressed && (p.grounded || p.coyoteTimer > 0)) {
        p.dashTimer = 0;
        p.dashCooldown = CONSTANTS.DASH_COOLDOWN;
        p.vy = CONSTANTS.JUMP_VEL;
        p.vx = (p.dashDirX !== 0 ? (p.dashDirX > 0 ? 1 : -1) : p.facing) * CONSTANTS.WAVEDASH_SPEED;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.scaleX = 0.78;
        p.scaleY = 1.28;
        ev.push({ type: 'jump', x: p.x + p.w * 0.5, y: p.y + p.h });
      } else if (p.dashTimer <= 0) {
        p.dashCooldown = CONSTANTS.DASH_COOLDOWN;
        p.vx *= CONSTANTS.DASH_END_VX_MULT;
        p.vy *= CONSTANTS.DASH_END_VY_MULT;
      }
    } else if (p.grappleIndex !== -1) {
      var anc = c.anchors[p.grappleIndex];
      var gcx = p.x + p.w * 0.5;
      var gcy = p.y + p.h * 0.5;

      /* Release via letting go of button OR Jump-Cancel Swing Launch */
      if (!grappleHeld) {
        releasedGrappleByInput = true;
        var spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        var boosted = false;
        if (spd > 240) {
          boosted = true;
          p.vx *= CONSTANTS.SWING_RELEASE_BOOST;
          p.vy *= CONSTANTS.SWING_RELEASE_BOOST;
          if (gcy >= anc.y - 25 && Math.abs(p.vx) > 190 && p.vy > -220) {
            p.vy -= CONSTANTS.SWING_RELEASE_UP_BOOST;
          }
          var newSpd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
          if (newSpd > CONSTANTS.MAX_LAUNCH_SPEED) {
            var sScale = CONSTANTS.MAX_LAUNCH_SPEED / newSpd;
            p.vx *= sScale;
            p.vy *= sScale;
          }
        }
        p.grappleIndex = -1;
        p.grappleTension = 0;
        ev.push({ type: 'grapple_release', x: gcx, y: gcy, boost: boosted });
      } else if (jumpPressed) {
        releasedGrappleByInput = true;
        p.grappleIndex = -1;
        p.grappleTension = 0;
        p.vx *= CONSTANTS.SWING_JUMP_BOOST;
        p.vy = Math.min(p.vy + CONSTANTS.SWING_JUMP_VY_BOOST, -470);
        if (Math.abs(p.vx) < 160 && moveX !== 0) p.vx = moveX * 300;
        var jSpd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (jSpd > CONSTANTS.MAX_LAUNCH_SPEED) {
          var jScale = CONSTANTS.MAX_LAUNCH_SPEED / jSpd;
          p.vx *= jScale;
          p.vy *= jScale;
        }
        p.jumpBufferTimer = 0;
        p.coyoteTimer = 0;
        p.scaleX = 0.74;
        p.scaleY = 1.3;
        ev.push({ type: 'swing_launch', x: gcx, y: gcy });
      } else {
        /* Real Pendulum Swing Physics */
        p.vy += CONSTANTS.SWING_GRAVITY * dt;
        var rx = gcx - anc.x;
        var ry = gcy - anc.y;
        var dist = Math.sqrt(rx * rx + ry * ry);
        if (dist > 0.001) {
          var nx = rx / dist;
          var ny = ry / dist;
          /* Tangent pointing mostly rightward at bottom of arc */
          var tx = ny;
          var ty = -nx;
          if (tx < 0) {
            tx = -tx;
            ty = -ty;
          }
          if (moveX !== 0) {
            var pump = moveX * CONSTANTS.SWING_PUMP_ACCEL;
            p.vx += tx * pump * dt;
            p.vy += ty * pump * dt;
          }
          /* Optional manual reel up/down with W/S */
          if (moveY < 0 && p.grappleLen > CONSTANTS.GRAPPLE_MIN_LEN) {
            p.grappleLen = Math.max(CONSTANTS.GRAPPLE_MIN_LEN, p.grappleLen - 140 * dt);
          } else if (moveY > 0 && p.grappleLen < CONSTANTS.GRAPPLE_RANGE) {
            p.grappleLen = Math.min(CONSTANTS.GRAPPLE_RANGE, p.grappleLen + 110 * dt);
          }
          /* Cable tension constraint */
          if (dist >= p.grappleLen - 1) {
            var vDotN = p.vx * nx + p.vy * ny;
            if (vDotN > 0) {
              p.vx -= vDotN * nx;
              p.vy -= vDotN * ny;
            }
            /* Slight momentum amplification on active arc swing */
            var curSpd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
            if (curSpd > 140 && curSpd < CONSTANTS.MAX_SWING_SPEED) {
              p.vx *= CONSTANTS.SWING_ARC_AMP;
              p.vy *= CONSTANTS.SWING_ARC_AMP;
            }
            p.grappleTension = clamp(curSpd / 650 + Math.max(0, vDotN) / 400, 0.2, 1);
          } else {
            p.grappleTension = clamp(Math.sqrt(p.vx * p.vx + p.vy * p.vy) / 800, 0.08, 0.55);
          }
          if (Math.abs(p.vx) > 40) p.facing = p.vx >= 0 ? 1 : -1;
        }
      }
    }

    if (p.dashTimer <= 0 && p.grappleIndex === -1 && !releasedGrappleByInput) {
      /* Standard Ground & Air Horizontal Control */
      var accel = p.grounded ? CONSTANTS.RUN_ACCEL : CONSTANTS.AIR_ACCEL;
      var decel = p.grounded ? CONSTANTS.RUN_DECEL : CONSTANTS.AIR_DECEL;
      if (p.wallJumpLockTimer <= 0) {
        if (moveX !== 0) {
          var targetVx = moveX * CONSTANTS.MAX_RUN_SPEED;
          var reversing = (p.vx > 20 && moveX < 0) || (p.vx < -20 && moveX > 0);
          if (reversing) accel *= CONSTANTS.TURN_ACCEL_MULT;

          if (!p.grounded && Math.abs(p.vx) > CONSTANTS.MAX_RUN_SPEED && Math.sign(p.vx) === moveX) {
            /* Preserve high aerial swing/dash speed with very gentle drag! */
            var drag = CONSTANTS.AIR_OVER_SPEED_DRAG * dt;
            if (p.vx > 0) p.vx = Math.max(CONSTANTS.MAX_RUN_SPEED, p.vx - drag);
            else p.vx = Math.min(-CONSTANTS.MAX_RUN_SPEED, p.vx + drag);
          } else if (p.vx < targetVx) {
            p.vx = Math.min(targetVx, p.vx + accel * dt);
          } else if (p.vx > targetVx) {
            p.vx = Math.max(targetVx, p.vx - accel * dt);
          }
        } else {
          if (p.vx > 0) p.vx = Math.max(0, p.vx - decel * dt);
          else if (p.vx < 0) p.vx = Math.min(0, p.vx + decel * dt);
        }
      }

      /* Buffered Jump / Coyote Jump / Wall-Jump */
      if (p.jumpBufferTimer > 0) {
        if (p.coyoteTimer > 0) {
          p.vy = CONSTANTS.JUMP_VEL;
          p.grounded = false;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          p.scaleX = 0.76;
          p.scaleY = 1.28;
          ev.push({ type: 'jump', x: p.x + p.w * 0.5, y: p.y + p.h });
        } else if (p.wallCoyoteTimer > 0 && p.lastWallDir !== 0) {
          var kickDir = -p.lastWallDir;
          p.vx = kickDir * CONSTANTS.WALL_JUMP_VX;
          p.vy = CONSTANTS.WALL_JUMP_VY;
          p.facing = kickDir;
          p.wallCoyoteTimer = 0;
          p.wallJumpLockTimer = CONSTANTS.WALL_JUMP_LOCK;
          p.jumpBufferTimer = 0;
          p.dashes = 1;
          p.scaleX = 0.74;
          p.scaleY = 1.26;
          ev.push({ type: 'wall_jump', x: p.x + p.w * 0.5 + p.lastWallDir * (p.w * 0.5), y: p.y + p.h * 0.5, dir: kickDir });
        }
      }

      /* Variable jump height cut */
      if (!jumpHeld && p.jumpPrevHeld && p.vy < CONSTANTS.JUMP_CUT_THRESHOLD) {
        p.vy *= CONSTANTS.JUMP_CUT_MULT;
      }

      /* Gravity with apex hang & fast fall */
      var g = CONSTANTS.GRAVITY;
      if (Math.abs(p.vy) < CONSTANTS.APEX_VEL_THRESHOLD && jumpHeld && !p.grounded) {
        g *= CONSTANTS.APEX_GRAVITY_MULT;
      } else if (p.vy > 0) {
        g *= CONSTANTS.FALL_GRAVITY_MULT;
      }
      p.vy = Math.min(CONSTANTS.MAX_FALL_SPEED, p.vy + g * dt);

      /* Wall slide cap */
      if (!p.grounded && p.wallDir !== 0 && p.vy > CONSTANTS.WALL_SLIDE_MAX) {
        p.vy = CONSTANTS.WALL_SLIDE_MAX;
        if (Math.random() < 0.22) {
          ev.push({ type: 'wall_slide', x: p.x + (p.wallDir > 0 ? p.w : 0), y: p.y + p.h * 0.4 });
        }
      }
    }

    /* Integrate position & resolve collisions */
    p.x += p.vx * dt;
    /* Soft left boundary */
    if (p.x < 0) {
      p.x = 0;
      if (p.vx < 0) p.vx = 0;
    }
    if (p.x + p.w > c.worldW) {
      p.x = c.worldW - p.w;
      if (p.vx > 0) p.vx = 0;
    }
    resolveHorizontal(p, c.platforms);

    p.y += p.vy * dt;
    var landed = resolveVertical(p, c.platforms);

    /* Enforce tether rope circle constraint after platform resolution */
    if (p.grappleIndex !== -1) {
      var ancPost = c.anchors[p.grappleIndex];
      var ccx = p.x + p.w * 0.5;
      var ccy = p.y + p.h * 0.5;
      var ddx = ccx - ancPost.x;
      var ddy = ccy - ancPost.y;
      var dd = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dd > p.grappleLen && dd > 0.001) {
        var targetCx = ancPost.x + (ddx / dd) * p.grappleLen;
        var targetCy = ancPost.y + (ddy / dd) * p.grappleLen;
        p.x = targetCx - p.w * 0.5;
        p.y = targetCy - p.h * 0.5;
        resolveHorizontal(p, c.platforms);
        if (resolveVertical(p, c.platforms)) landed = true;
      }
    }

    p.grounded = landed || detectGrounded(p, c.platforms);
    p.wallDir = p.grounded ? 0 : detectWall(p, c.platforms);

    if (p.grounded && !wasGrounded) {
      p.scaleX = 1.22;
      p.scaleY = 0.8;
      p.dashes = 1;
      ev.push({ type: 'land', x: p.x + p.w * 0.5, y: p.y + p.h });
    }

    /* Footstep cycle */
    if (p.grounded && Math.abs(p.vx) > 70) {
      p.runCycle += Math.abs(p.vx) * dt * 0.045;
      p.stepAccum += Math.abs(p.vx) * dt;
      if (p.stepAccum > 78) {
        p.stepAccum = 0;
        ev.push({ type: 'footstep', x: p.x + p.w * 0.5, y: p.y + p.h });
      }
    } else {
      p.runCycle += dt * 2.2;
    }

    /* Interact with Wind Orbs */
    var pcx2 = p.x + p.w * 0.5;
    var pcy2 = p.y + p.h * 0.5;
    for (var o = 0; o < c.orbs.length; o++) {
      if (!rt.orbs[o].active) continue;
      var ob = c.orbs[o];
      if (distSq(pcx2, pcy2, ob.x, ob.y) <= CONSTANTS.ORB_RADIUS * CONSTANTS.ORB_RADIUS) {
        rt.orbs[o].active = false;
        rt.orbs[o].timer = CONSTANTS.ORB_RESPAWN_TIME;
        p.dashes = 1;
        p.dashCooldown = 0;
        if (p.vy > 110 && p.dashTimer <= 0) {
          p.vy = CONSTANTS.ORB_BUOYANCY_VY;
        }
        ev.push({ type: 'orb', x: ob.x, y: ob.y });
      }
    }

    /* Interact with Spring Launch Pads */
    for (var s = 0; s < c.springs.length; s++) {
      if (rt.springs[s].cooldown > 0) continue;
      var sp = c.springs[s];
      var spBox = { x: sp.x - 4, y: sp.y - 6, w: sp.w + 8, h: sp.h + 8 };
      if (rectsOverlap(p, spBox)) {
        rt.springs[s].cooldown = CONSTANTS.SPRING_COOLDOWN;
        rt.springs[s].compress = 1;
        p.vy = -sp.power;
        p.grounded = false;
        p.dashTimer = 0;
        p.dashes = 1;
        if (p.grappleIndex !== -1) p.grappleIndex = -1;
        p.scaleX = 0.72;
        p.scaleY = 1.38;
        ev.push({ type: 'spring', x: sp.x + sp.w * 0.5, y: sp.y });
      }
    }

    /* Interact with Checkpoints */
    for (var k = 0; k < c.checkpoints.length; k++) {
      var chk = c.checkpoints[k];
      var chkBox = {
        x: chk.x - CONSTANTS.CHECKPOINT_W * 0.5,
        y: chk.y - CONSTANTS.CHECKPOINT_H,
        w: CONSTANTS.CHECKPOINT_W,
        h: CONSTANTS.CHECKPOINT_H
      };
      if (rectsOverlap(p, chkBox) && !rt.checkpoints[k].activated) {
        rt.checkpoints[k].activated = true;
        rt.activeCheckpointIndex = k;
        ev.push({ type: 'checkpoint', x: chk.x, y: chk.y - 42, index: k });
      }
    }

    /* Interact with Crimson Thorns / Spikes (forgiving inset hitbox) */
    for (var spk = 0; spk < c.spikes.length; spk++) {
      var sk = c.spikes[spk];
      var hb = {
        x: sk.x + CONSTANTS.SPIKE_INSET_X,
        y: sk.dir === 'down' ? sk.y : sk.y + CONSTANTS.SPIKE_INSET_TIP,
        w: Math.max(4, sk.w - CONSTANTS.SPIKE_INSET_X * 2),
        h: Math.max(4, sk.h - CONSTANTS.SPIKE_INSET_TIP)
      };
      if (rectsOverlap(p, hb)) {
        p.dead = true;
        p.deathTimer = CONSTANTS.DEATH_RESPAWN_TIME;
        p.grappleIndex = -1;
        p.grappleTension = 0;
        p.vx = 0;
        p.vy = 0;
        ev.push({ type: 'death', x: pcx2, y: pcy2 });
        break;
      }
    }

    /* Void Check */
    if (!p.dead && p.y > c.worldH + 70) {
      if (c.safeVoid) {
        /* Course 0 zero-hazard gentle recovery */
        p.x = rt.lastSafeX;
        p.y = rt.lastSafeY - 8;
        p.vx = 0;
        p.vy = -120;
        p.dashes = 1;
        p.grappleIndex = -1;
        ev.push({ type: 'respawn', x: p.x + p.w * 0.5, y: p.y + p.h * 0.5 });
      } else {
        p.dead = true;
        p.deathTimer = CONSTANTS.DEATH_RESPAWN_TIME;
        p.grappleIndex = -1;
        p.grappleTension = 0;
        ev.push({ type: 'death', x: pcx2, y: c.worldH });
      }
    }

    /* Update Tutorial Step (Course 0) */
    if (c.isTutorial && c.tutorialTriggers) {
      for (var t = c.tutorialTriggers.length - 1; t >= 0; t--) {
        if (pcx2 >= c.tutorialTriggers[t].minX) {
          rt.tutorialStep = c.tutorialTriggers[t].step;
          break;
        }
      }
    }

    /* Portal Finish Check */
    if (!p.dead && distSq(pcx2, pcy2, c.portal.x, c.portal.y) <= CONSTANTS.PORTAL_RADIUS * CONSTANTS.PORTAL_RADIUS) {
      p.finished = true;
      p.grappleIndex = -1;
      p.grappleTension = 0;
      ev.push({ type: 'portal_clear', x: c.portal.x, y: c.portal.y, time: rt.runTime });
    }

    /* Ghost Sampling */
    if (rt.timerStarted && !p.finished && rt.ghostSamples.length < CONSTANTS.GHOST_MAX_SAMPLES) {
      rt.ghostSampleTimer += dt;
      if (rt.ghostSampleTimer >= CONSTANTS.GHOST_SAMPLE_INTERVAL) {
        rt.ghostSampleTimer -= CONSTANTS.GHOST_SAMPLE_INTERVAL;
        var st = p.dashTimer > 0 ? 3 : p.grappleIndex !== -1 ? 2 : p.grounded ? 0 : 1;
        rt.ghostSamples.push([
          Math.round(rt.runTime * 1000) / 1000,
          Math.round(p.x * 10) / 10,
          Math.round(p.y * 10) / 10,
          p.facing,
          st,
          p.grappleIndex
        ]);
      }
    }

    /* Update Flowing Scarf */
    updateScarf(p, dt);

    p.jumpPrevHeld = jumpHeld;
    p.dashPrevHeld = dashHeld;
    p.grapplePrevHeld = grappleHeld;
    return ev;
  }

  function interpolateGhost(samples, t) {
    if (!samples || samples.length === 0) return null;
    if (t <= samples[0][0]) {
      return { x: samples[0][1], y: samples[0][2], facing: samples[0][3], state: samples[0][4], grappleIndex: samples[0][5] };
    }
    var last = samples[samples.length - 1];
    if (t >= last[0]) {
      return null;
    }
    var lo = 0;
    var hi = samples.length - 1;
    while (lo + 1 < hi) {
      var mid = (lo + hi) >> 1;
      if (samples[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    var a = samples[lo];
    var b = samples[hi];
    var span = b[0] - a[0];
    var u = span > 0.0001 ? clamp((t - a[0]) / span, 0, 1) : 0;
    return {
      x: a[1] + (b[1] - a[1]) * u,
      y: a[2] + (b[2] - a[2]) * u,
      facing: a[3],
      state: a[4],
      grappleIndex: a[5]
    };
  }

  /* ------------------------------------------------------------------------
     7. COURSE VALIDATOR & REACHABILITY ANALYZER (used in headless verification)
     ------------------------------------------------------------------------ */
  function validateCourse(course) {
    var errors = [];
    var warnings = [];

    if (!course || typeof course.id !== 'number') {
      return { ok: false, errors: ['Invalid course object'], warnings: [] };
    }
    var w = course.worldW;
    var h = course.worldH;
    var spBox = { x: course.spawn.x, y: course.spawn.y, w: CONSTANTS.PLAYER_W, h: CONSTANTS.PLAYER_H };

    /* 1. Medals check */
    var m = course.medals;
    if (!m || !isFinite(m.splus) || !isFinite(m.gold) || !isFinite(m.silver) || !isFinite(m.bronze) ||
        !(0 < m.splus && m.splus < m.gold && m.gold < m.silver && m.silver < m.bronze)) {
      errors.push('Course ' + course.id + ': Invalid or non-monotonic medal thresholds');
    }

    /* 2. Bounds checks */
    if (spBox.x < 0 || spBox.y < 0 || spBox.x + spBox.w > w || spBox.y + spBox.h > h) {
      errors.push('Course ' + course.id + ': Spawn out of bounds');
    }
    if (course.portal.x < 30 || course.portal.x > w - 30 || course.portal.y < 30 || course.portal.y > h - 30) {
      errors.push('Course ' + course.id + ': Portal out of bounds');
    }

    var i;
    for (i = 0; i < course.platforms.length; i++) {
      var pl = course.platforms[i];
      if (pl.x < 0 || pl.y < 0 || pl.x + pl.w > w || pl.y + pl.h > h) {
        errors.push('Course ' + course.id + ': Platform ' + i + ' out of bounds');
      }
      if (rectsOverlap(spBox, pl)) {
        errors.push('Course ' + course.id + ': Spawn overlaps platform ' + i);
      }
      var portBox = { x: course.portal.x - 18, y: course.portal.y - 26, w: 36, h: 52 };
      if (rectsOverlap(portBox, pl)) {
        errors.push('Course ' + course.id + ': Portal overlaps platform ' + i);
      }
    }

    for (i = 0; i < course.spikes.length; i++) {
      var sk = course.spikes[i];
      if (sk.x < 0 || sk.y < 0 || sk.x + sk.w > w || sk.y + sk.h > h) {
        errors.push('Course ' + course.id + ': Spike ' + i + ' out of bounds');
      }
      if (rectsOverlap(spBox, sk)) {
        errors.push('Course ' + course.id + ': Spawn overlaps spike ' + i);
      }
    }

    for (i = 0; i < course.anchors.length; i++) {
      var an = course.anchors[i];
      if (an.x < 0 || an.x > w || an.y < 0 || an.y > h) {
        errors.push('Course ' + course.id + ': Anchor ' + i + ' out of bounds');
      }
      for (var pIdx = 0; pIdx < course.platforms.length; pIdx++) {
        var pp = course.platforms[pIdx];
        if (an.x > pp.x && an.x < pp.x + pp.w && an.y > pp.y && an.y < pp.y + pp.h) {
          errors.push('Course ' + course.id + ': Anchor ' + i + ' inside platform ' + pIdx);
        }
      }
    }

    for (i = 0; i < course.orbs.length; i++) {
      var ob = course.orbs[i];
      if (ob.x < 0 || ob.x > w || ob.y < 0 || ob.y > h) {
        errors.push('Course ' + course.id + ': Orb ' + i + ' out of bounds');
      }
    }

    for (i = 0; i < course.springs.length; i++) {
      var sg = course.springs[i];
      if (sg.x < 0 || sg.y < 0 || sg.x + sg.w > w || sg.y + sg.h > h) {
        errors.push('Course ' + course.id + ': Spring ' + i + ' out of bounds');
      }
    }

    /* 3. Anchor reachability sanity check: every anchor should be reachable from some feature */
    var nodes = [];
    for (i = 0; i < course.platforms.length; i++) {
      var plN = course.platforms[i];
      nodes.push({ type: 'plat', idx: i, x: plN.x, y: plN.y, w: plN.w, h: plN.h, cx: plN.x + plN.w * 0.5, cy: plN.y });
    }
    for (i = 0; i < course.anchors.length; i++) {
      nodes.push({ type: 'anchor', idx: i, x: course.anchors[i].x, y: course.anchors[i].y, cx: course.anchors[i].x, cy: course.anchors[i].y });
    }
    for (i = 0; i < course.orbs.length; i++) {
      nodes.push({ type: 'orb', idx: i, x: course.orbs[i].x, y: course.orbs[i].y, cx: course.orbs[i].x, cy: course.orbs[i].y });
    }
    var portalNodeIdx = nodes.length;
    nodes.push({ type: 'portal', x: course.portal.x, y: course.portal.y, cx: course.portal.x, cy: course.portal.y });

    function canReach(a, b) {
      if (a.type === 'plat') {
        var ax1 = a.x;
        var ax2 = a.x + a.w;
        var ayTop = a.y;
        /* Nearest point on platform top edge or vertical wall face to target */
        var refX = clamp(b.cx, ax1, ax2);
        var refY = clamp(b.cy, a.y, a.y + a.h);
        var dxEdge = b.cx - refX;
        var dyTop = b.cy - ayTop;
        var dTop = Math.sqrt(dxEdge * dxEdge + dyTop * dyTop);
        if (b.type === 'anchor') {
          /* Player can jump up 110px and still grapple GRAPPLE_RANGE=280 */
          return dTop <= CONSTANTS.GRAPPLE_RANGE + 115 ||
                 Math.sqrt((b.cx - refX) * (b.cx - refX) + (b.cy - (ayTop - 95)) * (b.cy - (ayTop - 95))) <= CONSTANTS.GRAPPLE_RANGE;
        }
        if (b.type === 'plat') {
          var gapX = b.x > ax2 ? b.x - ax2 : a.x > b.x + b.w ? a.x - (b.x + b.w) : 0;
          var rise = ayTop - b.y;
          /* Normal jump+dash or wall-kick climb */
          if (gapX <= 390 && rise <= 200) return true;
          /* Spring pad on source platform */
          for (var s = 0; s < course.springs.length; s++) {
            var sp = course.springs[s];
            if (sp.x + sp.w > ax1 && sp.x < ax2 && Math.abs((sp.y + sp.h) - ayTop) <= 8) {
              var sH = (sp.power * sp.power) / (2 * CONSTANTS.GRAVITY) + 115;
              if (rise <= sH && gapX <= 460) return true;
            }
          }
          /* Wall-jump between tall vertical sides */
          if (gapX <= 220 && a.h >= 120 && b.h >= 120 && Math.abs(ayTop - b.y) <= 360) return true;
          return false;
        }
        /* Orb or Portal */
        return Math.abs(dxEdge) <= 380 && (ayTop - b.cy) <= 300 && (b.cy - (a.y + a.h)) <= 220;
      }
      if (a.type === 'anchor') {
        var adx = b.cx - a.cx;
        var ady = b.cy - a.cy;
        var ad = Math.sqrt(adx * adx + ady * ady);
        if (b.type === 'anchor') return ad <= 560;
        if (b.type === 'plat') {
          var nearX = clamp(a.cx, b.x, b.x + b.w);
          var ndx = nearX - a.cx;
          var ndy = b.y - a.cy;
          return Math.abs(ndx) <= 500 && ndy >= -200 && ndy <= 520;
        }
        return ad <= 520;
      }
      if (a.type === 'orb') {
        var odx = b.cx - a.cx;
        var ody = b.cy - a.cy;
        var od = Math.sqrt(odx * odx + ody * ody);
        if (b.type === 'anchor') return od <= CONSTANTS.GRAPPLE_RANGE + 170;
        if (b.type === 'plat') {
          var ox = clamp(a.cx, b.x, b.x + b.w);
          return Math.abs(ox - a.cx) <= 290 && (a.cy - b.y) <= 170;
        }
        return od <= 290;
      }
      return false;
    }

    var startPlatIdx = -1;
    for (i = 0; i < course.platforms.length; i++) {
      var p0 = course.platforms[i];
      if (spBox.x + spBox.w > p0.x && spBox.x < p0.x + p0.w && Math.abs((spBox.y + spBox.h) - p0.y) <= 6) {
        startPlatIdx = i;
        break;
      }
    }
    if (startPlatIdx === -1) {
      errors.push('Course ' + course.id + ': Spawn is not grounded on a platform');
    } else {
      var visited = {};
      var queue = [startPlatIdx];
      visited[startPlatIdx] = true;
      while (queue.length > 0) {
        var cur = queue.shift();
        for (var nxt = 0; nxt < nodes.length; nxt++) {
          if (visited[nxt]) continue;
          if (canReach(nodes[cur], nodes[nxt])) {
            visited[nxt] = true;
            queue.push(nxt);
          }
        }
      }
      if (!visited[portalNodeIdx]) {
        errors.push('Course ' + course.id + ': Portal is NOT reachable from spawn in reachability graph');
      }
      for (i = 0; i < course.anchors.length; i++) {
        var aNodeIdx = course.platforms.length + i;
        if (!visited[aNodeIdx]) {
          warnings.push('Course ' + course.id + ': Anchor ' + i + ' unreachable in coarse graph');
        }
      }
    }

    return {
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings
    };
  }

  function validateAllCourses() {
    var allOk = true;
    var results = [];
    for (var i = 0; i < COURSES.length; i++) {
      var r = validateCourse(COURSES[i]);
      results.push({ id: COURSES[i].id, name: COURSES[i].name, ok: r.ok, errors: r.errors, warnings: r.warnings });
      if (!r.ok) allOk = false;
    }
    return { ok: allOk, results: results };
  }

  var SkyvaultCore = {
    CONSTANTS: CONSTANTS,
    COURSES: COURSES,
    formatTime: formatTime,
    formatDelta: formatDelta,
    getMedalForTime: getMedalForTime,
    medalLabel: medalLabel,
    medalRank: medalRank,
    getNextMedalTarget: getNextMedalTarget,
    rectsOverlap: rectsOverlap,
    createPlayerState: createPlayerState,
    createCourseRuntime: createCourseRuntime,
    findBestAnchor: findBestAnchor,
    stepPhysics: stepPhysics,
    interpolateGhost: interpolateGhost,
    validateCourse: validateCourse,
    validateAllCourses: validateAllCourses
  };

  root.SkyvaultCore = SkyvaultCore;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SkyvaultCore;
  }

  /* ------------------------------------------------------------------------
     8. BROWSER RUNTIME (strictly guarded so headless JSC loads cleanly)
     ------------------------------------------------------------------------ */
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  /* --- Procedural Web Audio Engine --- */
  function SkyAudio() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
  }

  SkyAudio.prototype.unlock = function () {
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
      var len = Math.floor(this.ctx.sampleRate * 0.45);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = this.noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } catch (e) {
      this.ctx = null;
    }
  };

  SkyAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.muted) this.stopSwingHum();
  };

  SkyAudio.prototype.playNoise = function (duration, filterFreq, gainVal, endFreq) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    try {
      var now = this.ctx.currentTime;
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(filterFreq, now);
      if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      flt.Q.value = 1.2;
      var gn = this.ctx.createGain();
      gn.gain.setValueAtTime(gainVal, now);
      gn.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(flt);
      flt.connect(gn);
      gn.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch (e) {}
  };

  SkyAudio.prototype.playTone = function (type, f0, f1, duration, gainVal, delay) {
    if (this.muted || !this.ctx) return;
    try {
      var now = this.ctx.currentTime + (delay || 0);
      var osc = this.ctx.createOscillator();
      var gn = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + duration);
      gn.gain.setValueAtTime(gainVal, now);
      gn.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gn);
      gn.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  };

  SkyAudio.prototype.updateSwingHum = function (active, tension, speed) {
    if (this.muted || !this.ctx || !active) {
      this.stopSwingHum();
      return;
    }
    try {
      var now = this.ctx.currentTime;
      if (!this.humOsc) {
        this.humOsc = this.ctx.createOscillator();
        this.humFilter = this.ctx.createBiquadFilter();
        this.humGain = this.ctx.createGain();
        this.humOsc.type = 'sawtooth';
        this.humFilter.type = 'lowpass';
        this.humFilter.Q.value = 3.5;
        this.humGain.gain.setValueAtTime(0.001, now);
        this.humOsc.connect(this.humFilter);
        this.humFilter.connect(this.humGain);
        this.humGain.connect(this.ctx.destination);
        this.humOsc.start(now);
      }
      var freq = 135 + clamp(speed / 6, 0, 140) + tension * 95;
      var cutoff = 380 + tension * 1100;
      var vol = 0.015 + tension * 0.032;
      this.humOsc.frequency.setTargetAtTime(freq, now, 0.04);
      this.humFilter.frequency.setTargetAtTime(cutoff, now, 0.04);
      this.humGain.gain.setTargetAtTime(vol, now, 0.05);
    } catch (e) {}
  };

  SkyAudio.prototype.stopSwingHum = function () {
    if (this.humOsc && this.ctx) {
      try {
        var now = this.ctx.currentTime;
        this.humGain.gain.setTargetAtTime(0.0001, now, 0.02);
        var o = this.humOsc;
        this.humOsc = null;
        setTimeout(function () { try { o.stop(); o.disconnect(); } catch (e) {} }, 60);
      } catch (e) {
        this.humOsc = null;
      }
    }
  };

  SkyAudio.prototype.sfx = function (name, extra) {
    if (this.muted || !this.ctx) return;
    switch (name) {
      case 'footstep':
        this.playNoise(0.045, 780 + Math.random() * 240, 0.035, 320);
        break;
      case 'land':
        this.playNoise(0.08, 420, 0.06, 150);
        this.playTone('triangle', 120, 62, 0.07, 0.06);
        break;
      case 'jump':
        this.playTone('triangle', 240, 510, 0.12, 0.09);
        this.playNoise(0.11, 900, 0.04, 2100);
        break;
      case 'wall_jump':
        this.playTone('square', 280, 590, 0.09, 0.055);
        this.playNoise(0.08, 1200, 0.055, 480);
        break;
      case 'grapple_latch':
        this.playTone('triangle', 980, 420, 0.07, 0.11);
        this.playTone('square', 1480, 740, 0.045, 0.045);
        this.playNoise(0.05, 2200, 0.05, 700);
        break;
      case 'grapple_release':
        this.stopSwingHum();
        if (extra) {
          this.playTone('sine', 420, 860, 0.13, 0.08);
          this.playNoise(0.12, 1100, 0.045, 2600);
        } else {
          this.playTone('sine', 340, 220, 0.06, 0.04);
        }
        break;
      case 'swing_launch':
        this.stopSwingHum();
        this.playTone('triangle', 390, 960, 0.16, 0.11);
        this.playTone('sine', 780, 1320, 0.14, 0.07, 0.02);
        this.playNoise(0.14, 1300, 0.06, 3200);
        break;
      case 'dash':
        this.playNoise(0.18, 1600, 0.13, 280);
        this.playTone('sine', 240, 78, 0.14, 0.12);
        break;
      case 'orb':
        this.playTone('sine', 660, 990, 0.16, 0.09);
        this.playTone('triangle', 1320, 1760, 0.2, 0.05, 0.035);
        break;
      case 'spring':
        this.playTone('triangle', 210, 820, 0.22, 0.11);
        this.playTone('sine', 420, 1080, 0.16, 0.06, 0.02);
        break;
      case 'checkpoint':
        this.playTone('triangle', 523.25, 523.25, 0.26, 0.08, 0);
        this.playTone('triangle', 783.99, 783.99, 0.34, 0.08, 0.07);
        break;
      case 'death':
        this.stopSwingHum();
        this.playTone('sawtooth', 160, 48, 0.19, 0.09);
        this.playNoise(0.16, 520, 0.09, 120);
        break;
      case 'medal':
        var tier = extra || 'bronze';
        var notes = tier === 'splus' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] :
                    tier === 'gold' ? [440, 554.37, 659.25, 880] :
                    tier === 'silver' ? [392, 493.88, 587.33] :
                    [349.23, 440, 523.25];
        for (var i = 0; i < notes.length; i++) {
          this.playTone('triangle', notes[i], notes[i], 0.42, 0.09, i * 0.075);
          this.playTone('sine', notes[i] * 2, notes[i] * 2, 0.28, 0.03, i * 0.075);
        }
        break;
    }
  };

  /* --- Persistent Save Storage --- */
  var SAVE_KEY = 'skyvault_save_v1';
  function loadSave() {
    var fallback = { tutorialCompleted: false, muted: false, courses: {} };
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      return {
        tutorialCompleted: !!parsed.tutorialCompleted,
        muted: !!parsed.muted,
        courses: parsed.courses && typeof parsed.courses === 'object' ? parsed.courses : {}
      };
    } catch (e) {
      return fallback;
    }
  }
  function persistSave(data) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  /* --- Game Application Controller --- */
  function SkyvaultApp() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.audio = new SkyAudio();
    this.save = loadSave();
    this.audio.setMuted(this.save.muted);

    /* DOM references (every ID matches index.html) */
    this.dom = {
      hud: document.getElementById('hud'),
      hudCourseNum: document.getElementById('hud-course-num'),
      hudCourseName: document.getElementById('hud-course-name'),
      hudNextMedal: document.getElementById('hud-next-medal'),
      hudNextTime: document.getElementById('hud-next-time'),
      hudTimer: document.getElementById('hud-timer'),
      hudDelta: document.getElementById('hud-delta'),
      hudDashPip: document.getElementById('hud-dash-pip'),
      hudSpeed: document.getElementById('hud-speed'),
      hudGhostChip: document.getElementById('hud-ghost-chip'),
      iconSoundOn: document.getElementById('icon-sound-on'),
      iconSoundOff: document.getElementById('icon-sound-off'),
      btnHudTutorial: document.getElementById('btn-hud-tutorial'),
      btnHudCourses: document.getElementById('btn-hud-courses'),
      btnHudRestart: document.getElementById('btn-hud-restart'),
      btnHudMute: document.getElementById('btn-hud-mute'),
      btnHudPause: document.getElementById('btn-hud-pause'),

      tutorialBanner: document.getElementById('tutorial-banner'),
      tutDot1: document.getElementById('tut-dot-1'),
      tutDot2: document.getElementById('tut-dot-2'),
      tutDot3: document.getElementById('tut-dot-3'),
      tutStepLabel: document.getElementById('tut-step-label'),
      tutMessage: document.getElementById('tut-message'),
      btnTutSkip: document.getElementById('btn-tut-skip'),

      trialCompleteBanner: document.getElementById('trial-complete-banner'),

      overlayTitle: document.getElementById('overlay-title'),
      btnPlay: document.getElementById('btn-play'),
      btnTitleCourses: document.getElementById('btn-title-courses'),
      btnTitleTutorial: document.getElementById('btn-title-tutorial'),
      titleMedalsSummary: document.getElementById('title-medals-summary'),
      titleSplusSummary: document.getElementById('title-splus-summary'),

      overlayCourses: document.getElementById('overlay-courses'),
      coursesProgressText: document.getElementById('courses-progress-text'),
      btnCoursesClose: document.getElementById('btn-courses-close'),
      courseGrid: document.getElementById('course-grid'),

      overlayFinish: document.getElementById('overlay-finish'),
      finishCourseLabel: document.getElementById('finish-course-label'),
      finishMedalBadge: document.getElementById('finish-medal-badge'),
      finishPbTag: document.getElementById('finish-pb-tag'),
      finishTime: document.getElementById('finish-time'),
      finishDelta: document.getElementById('finish-delta'),
      finishThresholds: document.getElementById('finish-thresholds'),
      btnFinishRetry: document.getElementById('btn-finish-retry'),
      btnFinishNext: document.getElementById('btn-finish-next'),
      btnFinishCourses: document.getElementById('btn-finish-courses'),

      overlayPause: document.getElementById('overlay-pause'),
      pauseCourseLabel: document.getElementById('pause-course-label'),
      btnPauseResume: document.getElementById('btn-pause-resume'),
      btnPauseRestart: document.getElementById('btn-pause-restart'),
      btnPauseCourses: document.getElementById('btn-pause-courses'),
      btnPauseTutorial: document.getElementById('btn-pause-tutorial'),
      btnPauseTitle: document.getElementById('btn-pause-title')
    };

    /* App Modes: 'title' | 'playing' | 'paused' | 'finished' | 'trial_complete' */
    this.mode = 'title';
    this.previousModeBeforeCourses = 'title';
    this.currentCourseIdx = 1;
    this.rt = createCourseRuntime(COURSES[1]);
    this.bestGhost = null;

    /* Visual/juice state */
    this.viewW = 1280;
    this.viewH = 720;
    this.dpr = 1;
    this.camX = 0;
    this.camY = 0;
    this.camZoom = 1;
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.hitStopTimer = 0;
    this.trialCompleteTimer = 0;
    this.worldClock = 0;
    this.accumulator = 0;
    this.lastFrameTime = 0;
    this.lastTutStep = 0;
    this.lastDashReady = true;
    this.deltaShowTimer = 0;

    this.particles = [];
    this.afterimages = [];
    this.rings = [];
    this.stars = [];
    this.clouds = [];
    this.spires = [];

    /* Input State */
    this.keys = {};
    this.mouseScreenX = 0;
    this.mouseScreenY = 0;
    this.mouseLeftDown = false;
    this.mouseRightDown = false;

    this.initScenery();
    this.bindEvents();
    this.handleResize();
    this.updateMuteUI();
    this.refreshTitleStats();
    this.renderCourseGrid();
    this.setOverlay('title');

    this.lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.loop = this.loop.bind(this);
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(this.loop);
    }
  }

  SkyvaultApp.prototype.initScenery = function () {
    var i;
    /* Deterministic seeded pseudo-random for rich consistent sky-temple vista */
    var seed = 4219;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (i = 0; i < 95; i++) {
      this.stars.push({
        x: rand(),
        y: rand() * 0.62,
        r: 0.7 + rand() * 1.6,
        tw: rand() * Math.PI * 2,
        sp: 0.8 + rand() * 1.8
      });
    }
    for (i = 0; i < 18; i++) {
      this.clouds.push({
        x: rand() * 2400 - 300,
        y: 120 + rand() * 480,
        w: 180 + rand() * 280,
        h: 34 + rand() * 58,
        layer: i % 3,
        speed: 6 + (i % 3) * 7 + rand() * 4
      });
    }
    for (i = 0; i < 14; i++) {
      this.spires.push({
        x: i * 240 + rand() * 90,
        w: 58 + rand() * 90,
        h: 110 + rand() * 210,
        layer: i % 2,
        hasArch: rand() > 0.45
      });
    }
  };

  SkyvaultApp.prototype.handleResize = function () {
    if (!this.canvas) return;
    var parent = this.canvas.parentElement;
    var w = (parent && parent.clientWidth) ? parent.clientWidth : (window.innerWidth || 1280);
    var h = (parent && parent.clientHeight) ? parent.clientHeight : (window.innerHeight || 720);
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(200, h);
    this.dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    /* Scale cleanly so ~640 vertical world units fit inside any 16:9 viewport */
    this.camZoom = Math.min(this.viewW / 1080, this.viewH / 610);
    this.camZoom = clamp(this.camZoom, 0.55, 1.55);
  };

  SkyvaultApp.prototype.setOverlay = function (name) {
    if (!this.dom.overlayTitle) return;
    this.dom.overlayTitle.classList.toggle('hidden', name !== 'title');
    this.dom.overlayCourses.classList.toggle('hidden', name !== 'courses');
    this.dom.overlayFinish.classList.toggle('hidden', name !== 'finish');
    this.dom.overlayPause.classList.toggle('hidden', name !== 'pause');
    this.dom.hud.classList.toggle('hidden', name === 'title');
    this.dom.tutorialBanner.classList.toggle('hidden', !(name === 'none' && this.rt.course.isTutorial));
    this.dom.trialCompleteBanner.classList.toggle('hidden', name !== 'trial_complete');
  };

  SkyvaultApp.prototype.refreshTitleStats = function () {
    var cleared = 0;
    var splus = 0;
    for (var i = 1; i < COURSES.length; i++) {
      var rec = this.save.courses[COURSES[i].id];
      if (rec && rec.bestTime > 0) {
        cleared++;
        if (rec.medal === 'splus') splus++;
      }
    }
    this.dom.titleMedalsSummary.textContent = cleared + ' / 10 Courses Cleared';
    this.dom.titleSplusSummary.textContent = splus + ' S+';
    this.dom.coursesProgressText.textContent = cleared + ' / 10 Cleared \u2022 ' + splus + ' S+';
  };

  SkyvaultApp.prototype.renderCourseGrid = function () {
    var grid = this.dom.courseGrid;
    if (!grid) return;
    grid.innerHTML = '';
    var self = this;
    for (var i = 0; i < COURSES.length; i++) {
      (function (c) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'course-card' + (c.isTutorial ? ' tutorial-card' : '');
        var rec = self.save.courses[c.id];
        var medal = rec ? rec.medal : 'none';
        var timeText = rec && rec.bestTime ? formatTime(rec.bestTime) : '--:--.---';
        btn.innerHTML =
          '<div class="course-card-top">' +
            '<span class="course-card-num">' + (c.isTutorial ? 'TRIAL' : 'COURSE ' + c.code) + '</span>' +
            '<span class="medal-badge medal-' + medal + '">' + medalLabel(medal) + '</span>' +
          '</div>' +
          '<div class="course-card-name">' + c.name + '</div>' +
          '<div class="course-card-meta tabular">' +
            '<span>PB: ' + timeText + '</span>' +
            '<span>S+ ' + c.medals.splus.toFixed(1) + 's</span>' +
          '</div>';
        btn.addEventListener('click', function () {
          self.audio.unlock();
          self.startCourse(c.id);
        });
        grid.appendChild(btn);
      })(COURSES[i]);
    }
  };

  SkyvaultApp.prototype.updateMuteUI = function () {
    var m = this.audio.muted;
    this.dom.iconSoundOn.classList.toggle('hidden', m);
    this.dom.iconSoundOff.classList.toggle('hidden', !m);
  };

  SkyvaultApp.prototype.toggleMute = function () {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.muted);
    this.save.muted = this.audio.muted;
    persistSave(this.save);
    this.updateMuteUI();
  };

  SkyvaultApp.prototype.startCourse = function (courseId) {
    var idx = clamp(courseId, 0, COURSES.length - 1);
    this.currentCourseIdx = idx;
    var c = COURSES[idx];
    this.rt = createCourseRuntime(c);
    var rec = this.save.courses[c.id];
    this.bestGhost = (rec && rec.ghost && rec.ghost.length > 1) ? rec.ghost : null;

    this.particles.length = 0;
    this.afterimages.length = 0;
    this.rings.length = 0;
    this.shakeTime = 0;
    this.hitStopTimer = 0;
    this.accumulator = 0;
    this.lastTutStep = 0;
    this.deltaShowTimer = 0;
    this.audio.stopSwingHum();

    this.dom.hudCourseNum.textContent = c.code;
    this.dom.hudCourseName.textContent = c.name;
    var nextTarget = getNextMedalTarget(c, rec ? rec.bestTime : null);
    this.dom.hudNextMedal.textContent = medalLabel(nextTarget.medal);
    this.dom.hudNextMedal.className = 'medal-badge medal-' + nextTarget.medal;
    this.dom.hudNextTime.textContent = formatTime(nextTarget.time);
    this.dom.hudGhostChip.classList.toggle('hidden', !this.bestGhost);
    this.dom.hudDelta.classList.add('hidden');
    this.dom.hudTimer.textContent = '00:00.000';

    /* Snap camera to spawn right away */
    this.camX = c.spawn.x + 140 - (this.viewW / this.camZoom) * 0.35;
    this.camY = c.spawn.y - (this.viewH / this.camZoom) * 0.62;
    this.clampCamera();

    this.mode = 'playing';
    this.setOverlay('none');
    this.updateTutorialUI(true);
  };

  SkyvaultApp.prototype.openCourses = function () {
    if (!this.dom.overlayCourses.classList.contains('hidden')) return;
    this.previousModeBeforeCourses = this.mode;
    if (this.mode === 'playing') this.mode = 'paused';
    this.audio.stopSwingHum();
    this.refreshTitleStats();
    this.renderCourseGrid();
    this.setOverlay('courses');
  };

  SkyvaultApp.prototype.closeCourses = function () {
    if (this.previousModeBeforeCourses === 'title') {
      this.mode = 'title';
      this.setOverlay('title');
    } else if (this.previousModeBeforeCourses === 'finished') {
      this.mode = 'finished';
      this.setOverlay('finish');
    } else {
      this.mode = 'paused';
      this.dom.pauseCourseLabel.textContent = (this.rt.course.isTutorial ? 'Sky Trial' : 'Course ' + this.rt.course.code) + ' \u2022 ' + this.rt.course.name;
      this.setOverlay('pause');
    }
  };

  SkyvaultApp.prototype.togglePause = function () {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.audio.stopSwingHum();
      this.dom.pauseCourseLabel.textContent = (this.rt.course.isTutorial ? 'Sky Trial' : 'Course ' + this.rt.course.code) + ' \u2022 ' + this.rt.course.name;
      this.setOverlay('pause');
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      this.setOverlay('none');
      this.lastFrameTime = performance.now();
    }
  };

  SkyvaultApp.prototype.updateTutorialUI = function (force) {
    var c = this.rt.course;
    if (!c.isTutorial) return;
    var step = this.rt.tutorialStep;
    if (!force && step === this.lastTutStep) return;
    this.lastTutStep = step;
    var trigger = c.tutorialTriggers[step - 1] || c.tutorialTriggers[0];
    this.dom.tutMessage.textContent = trigger.text;
    this.dom.tutStepLabel.textContent = 'SKY TRIAL \u2022 ' + step + '/3';
    this.dom.tutDot1.className = 'tut-dot ' + (step === 1 ? 'active' : 'done');
    this.dom.tutDot2.className = 'tut-dot ' + (step === 2 ? 'active' : (step > 2 ? 'done' : ''));
    this.dom.tutDot3.className = 'tut-dot ' + (step === 3 ? 'active' : '');
  };

  SkyvaultApp.prototype.onPortalClear = function (timeSec) {
    var c = this.rt.course;
    var medal = getMedalForTime(c, timeSec);
    var prev = this.save.courses[c.id];
    var prevBest = prev && isFinite(prev.bestTime) ? prev.bestTime : null;
    var isPB = prevBest === null || timeSec < prevBest;
    var delta = prevBest !== null ? timeSec - prevBest : null;

    if (isPB) {
      this.save.courses[c.id] = {
        bestTime: timeSec,
        medal: medal,
        ghost: this.rt.ghostSamples.slice(0, CONSTANTS.GHOST_MAX_SAMPLES)
      };
    } else if (medalRank(medal) > medalRank(prev.medal)) {
      this.save.courses[c.id].medal = medal;
    }

    if (c.isTutorial) {
      this.save.tutorialCompleted = true;
      persistSave(this.save);
      this.audio.sfx('medal', 'gold');
      this.hitStopTimer = 0.08;
      this.spawnBurst(c.portal.x, c.portal.y, '#4be8ff', 28, 360);
      this.spawnBurst(c.portal.x, c.portal.y, '#f0c068', 22, 300);
      this.rings.push({ x: c.portal.x, y: c.portal.y, r: 16, maxR: 150, color: '#4be8ff', life: 0.55, maxLife: 0.55 });
      this.mode = 'trial_complete';
      this.trialCompleteTimer = 1.65;
      this.setOverlay('trial_complete');
      return;
    }

    persistSave(this.save);
    this.refreshTitleStats();
    this.audio.sfx('medal', medal);
    this.hitStopTimer = 0.08;
    this.addShake(0.22, 8);
    this.spawnBurst(c.portal.x, c.portal.y, '#4be8ff', 32, 380);
    this.spawnBurst(c.portal.x, c.portal.y, '#f0c068', 26, 320);
    this.rings.push({ x: c.portal.x, y: c.portal.y, r: 14, maxR: 160, color: '#f0c068', life: 0.55, maxLife: 0.55 });

    this.dom.finishCourseLabel.textContent = 'COURSE ' + c.code + ' \u2022 ' + c.name.toUpperCase();
    this.dom.finishMedalBadge.textContent = medalLabel(medal);
    this.dom.finishMedalBadge.className = 'finish-medal-badge medal-' + medal;
    this.dom.finishPbTag.classList.toggle('hidden', !isPB);
    this.dom.finishTime.textContent = formatTime(timeSec);

    if (delta !== null) {
      this.dom.finishDelta.textContent = (isPB ? 'New Personal Best ' : 'vs PB ') + formatDelta(delta);
      this.dom.finishDelta.className = 'finish-delta tabular ' + (delta <= 0 ? 'ahead' : 'behind');
    } else {
      this.dom.finishDelta.textContent = 'First Clear Recorded!';
      this.dom.finishDelta.className = 'finish-delta tabular ahead';
    }

    var m = c.medals;
    var tiers = [
      { key: 'splus', label: 'S+', time: m.splus },
      { key: 'gold', label: 'GOLD', time: m.gold },
      { key: 'silver', label: 'SILVER', time: m.silver },
      { key: 'bronze', label: 'BRONZE', time: m.bronze }
    ];
    var html = '';
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i];
      var earned = timeSec <= t.time;
      html += '<div class="threshold-box ' + (earned ? 'earned' : '') + '">' +
        '<span class="medal-badge medal-' + t.key + '">' + t.label + '</span>' +
        '<span class="threshold-val tabular">' + t.time.toFixed(1) + 's</span>' +
      '</div>';
    }
    this.dom.finishThresholds.innerHTML = html;
    this.dom.btnFinishNext.textContent = this.currentCourseIdx < COURSES.length - 1 ? 'NEXT (ENTER)' : 'COURSES';

    this.mode = 'finished';
    this.setOverlay('finish');
  };

  SkyvaultApp.prototype.handleEvents = function (events) {
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      switch (e.type) {
        case 'footstep':
          this.audio.sfx('footstep');
          this.spawnDust(e.x, e.y, 2);
          break;
        case 'land':
          this.audio.sfx('land');
          this.spawnDust(e.x, e.y, 6);
          break;
        case 'jump':
          this.audio.sfx('jump');
          this.spawnDust(e.x, e.y, 7);
          break;
        case 'wall_jump':
          this.audio.sfx('wall_jump');
          this.spawnBurst(e.x, e.y, '#f0c068', 8, 170);
          break;
        case 'wall_slide':
          this.particles.push({
            x: e.x, y: e.y,
            vx: -this.rt.player.wallDir * (20 + Math.random() * 40),
            vy: -30 - Math.random() * 40,
            r: 2 + Math.random() * 2,
            color: '#f0c068',
            life: 0.2, maxLife: 0.2
          });
          break;
        case 'grapple_latch':
          this.audio.sfx('grapple_latch');
          this.addShake(0.08, 3);
          this.spawnBurst(e.x, e.y, '#4be8ff', 10, 220);
          this.rings.push({ x: e.x, y: e.y, r: 8, maxR: 44, color: '#4be8ff', life: 0.22, maxLife: 0.22 });
          break;
        case 'grapple_release':
          this.audio.sfx('grapple_release', e.boost);
          if (e.boost) this.spawnBurst(e.x, e.y, '#f0c068', 8, 160);
          break;
        case 'swing_launch':
          this.audio.sfx('swing_launch');
          this.addShake(0.11, 4.5);
          this.spawnBurst(e.x, e.y, '#4be8ff', 14, 260);
          this.spawnBurst(e.x, e.y, '#f0c068', 8, 220);
          this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 58, color: '#f0c068', life: 0.25, maxLife: 0.25 });
          break;
        case 'dash':
          this.audio.sfx('dash');
          this.addShake(0.09, 4);
          this.spawnBurst(e.x, e.y, '#4be8ff', 12, 240);
          this.rings.push({ x: e.x, y: e.y, r: 8, maxR: 50, color: '#4be8ff', life: 0.22, maxLife: 0.22 });
          break;
        case 'orb':
          this.audio.sfx('orb');
          this.hitStopTimer = 0.024;
          this.spawnBurst(e.x, e.y, '#4effb8', 16, 260);
          this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 62, color: '#4effb8', life: 0.3, maxLife: 0.3 });
          break;
        case 'spring':
          this.audio.sfx('spring');
          this.addShake(0.1, 4);
          this.spawnBurst(e.x, e.y, '#f0c068', 14, 260);
          this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 64, color: '#f0c068', life: 0.28, maxLife: 0.28 });
          break;
        case 'checkpoint':
          this.audio.sfx('checkpoint');
          this.spawnBurst(e.x, e.y, '#4be8ff', 18, 210);
          this.rings.push({ x: e.x, y: e.y, r: 12, maxR: 72, color: '#4be8ff', life: 0.35, maxLife: 0.35 });
          /* Show brief PB delta at checkpoint if ghost exists */
          var rec = this.save.courses[this.rt.course.id];
          if (rec && rec.bestTime > 0) {
            this.dom.hudDelta.textContent = 'CHECKPOINT ' + formatTime(this.rt.runTime);
            this.dom.hudDelta.className = 'timer-delta tabular ahead';
            this.dom.hudDelta.classList.remove('hidden');
            this.deltaShowTimer = 2.0;
          }
          break;
        case 'death':
          this.audio.sfx('death');
          this.addShake(0.16, 7);
          this.spawnBurst(e.x, e.y, '#ff4f6a', 24, 340);
          this.spawnBurst(e.x, e.y, '#f0c068', 10, 220);
          break;
        case 'respawn':
          this.spawnBurst(e.x, e.y, '#4be8ff', 12, 160);
          break;
        case 'portal_clear':
          this.onPortalClear(e.time);
          break;
      }
    }
  };

  SkyvaultApp.prototype.addShake = function (duration, mag) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeMag = Math.max(this.shakeMag, mag);
  };

  SkyvaultApp.prototype.spawnDust = function (x, y, count) {
    for (var i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 2,
        vx: (Math.random() - 0.5) * 95,
        vy: -20 - Math.random() * 55,
        r: 2 + Math.random() * 2.8,
        color: 'rgba(217, 179, 130, 0.85)',
        life: 0.25 + Math.random() * 0.16,
        maxLife: 0.41
      });
    }
  };

  SkyvaultApp.prototype.spawnBurst = function (x, y, color, count, speed) {
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      var sp = speed * (0.35 + Math.random() * 0.7);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        r: 2 + Math.random() * 3,
        color: color,
        life: 0.22 + Math.random() * 0.26,
        maxLife: 0.48
      });
    }
  };

  SkyvaultApp.prototype.bindEvents = function () {
    var self = this;

    window.addEventListener('resize', function () { self.handleResize(); });

    window.addEventListener('keydown', function (ev) {
      var code = ev.code || '';
      var key = ev.key ? ev.key.toLowerCase() : '';
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) >= 0) {
        ev.preventDefault();
      }
      self.audio.unlock();
      self.keys[code] = true;
      self.keys[key] = true;

      if (ev.repeat) return;

      if (key === 'm') {
        self.toggleMute();
        return;
      }

      if (self.mode === 'title') {
        if (code === 'Enter' || code === 'Space') {
          self.startCourse(self.save.tutorialCompleted ? 1 : 0);
        }
        return;
      }

      if (self.mode === 'trial_complete') {
        if (code === 'Enter' || code === 'Space') {
          self.startCourse(1);
        }
        return;
      }

      if (self.mode === 'finished') {
        if (key === 'r') {
          self.startCourse(self.currentCourseIdx);
        } else if (code === 'Enter' || code === 'Space') {
          if (self.currentCourseIdx < COURSES.length - 1) self.startCourse(self.currentCourseIdx + 1);
          else self.openCourses();
        }
        return;
      }

      if (code === 'Escape' || key === 'p') {
        if (!self.dom.overlayCourses.classList.contains('hidden')) {
          self.closeCourses();
        } else {
          self.togglePause();
        }
        return;
      }

      if (key === 'r' && (self.mode === 'playing' || self.mode === 'paused')) {
        self.startCourse(self.currentCourseIdx);
      }
    });

    window.addEventListener('keyup', function (ev) {
      if (ev.code) self.keys[ev.code] = false;
      if (ev.key) self.keys[ev.key.toLowerCase()] = false;
    });

    window.addEventListener('blur', function () {
      self.keys = {};
      self.mouseLeftDown = false;
      self.mouseRightDown = false;
      self.audio.stopSwingHum();
    });

    if (this.canvas) {
      this.canvas.addEventListener('mousemove', function (ev) {
        var rect = self.canvas.getBoundingClientRect();
        self.mouseScreenX = ev.clientX - rect.left;
        self.mouseScreenY = ev.clientY - rect.top;
      });
      this.canvas.addEventListener('mousedown', function (ev) {
        self.audio.unlock();
        var rect = self.canvas.getBoundingClientRect();
        self.mouseScreenX = ev.clientX - rect.left;
        self.mouseScreenY = ev.clientY - rect.top;
        if (ev.button === 0) self.mouseLeftDown = true;
        if (ev.button === 2) self.mouseRightDown = true;
      });
      window.addEventListener('mouseup', function (ev) {
        if (ev.button === 0) self.mouseLeftDown = false;
        if (ev.button === 2) self.mouseRightDown = false;
      });
      this.canvas.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
      });
    }

    /* Button Listeners */
    this.dom.btnPlay.addEventListener('click', function () {
      self.audio.unlock();
      self.startCourse(self.save.tutorialCompleted ? 1 : 0);
    });
    this.dom.btnTitleCourses.addEventListener('click', function () { self.audio.unlock(); self.openCourses(); });
    this.dom.btnTitleTutorial.addEventListener('click', function () { self.audio.unlock(); self.startCourse(0); });

    this.dom.btnHudTutorial.addEventListener('click', function () { self.audio.unlock(); self.startCourse(0); });
    this.dom.btnHudCourses.addEventListener('click', function () { self.audio.unlock(); self.openCourses(); });
    this.dom.btnHudRestart.addEventListener('click', function () { self.audio.unlock(); self.startCourse(self.currentCourseIdx); });
    this.dom.btnHudMute.addEventListener('click', function () { self.toggleMute(); });
    this.dom.btnHudPause.addEventListener('click', function () { self.audio.unlock(); self.togglePause(); });

    this.dom.btnTutSkip.addEventListener('click', function () {
      self.audio.unlock();
      self.save.tutorialCompleted = true;
      persistSave(self.save);
      self.startCourse(1);
    });

    this.dom.btnCoursesClose.addEventListener('click', function () { self.closeCourses(); });

    this.dom.btnFinishRetry.addEventListener('click', function () { self.startCourse(self.currentCourseIdx); });
    this.dom.btnFinishNext.addEventListener('click', function () {
      if (self.currentCourseIdx < COURSES.length - 1) self.startCourse(self.currentCourseIdx + 1);
      else self.openCourses();
    });
    this.dom.btnFinishCourses.addEventListener('click', function () { self.openCourses(); });

    this.dom.btnPauseResume.addEventListener('click', function () { self.togglePause(); });
    this.dom.btnPauseRestart.addEventListener('click', function () { self.startCourse(self.currentCourseIdx); });
    this.dom.btnPauseCourses.addEventListener('click', function () { self.openCourses(); });
    this.dom.btnPauseTutorial.addEventListener('click', function () { self.startCourse(0); });
    this.dom.btnPauseTitle.addEventListener('click', function () {
      self.mode = 'title';
      self.audio.stopSwingHum();
      self.refreshTitleStats();
      self.setOverlay('title');
    });
  };

  SkyvaultApp.prototype.gatherInput = function () {
    var k = this.keys;
    var left = !!(k.KeyA || k.ArrowLeft || k.a);
    var right = !!(k.KeyD || k.ArrowRight || k.d);
    var up = !!(k.KeyW || k.ArrowUp || k.w);
    var down = !!(k.KeyS || k.ArrowDown || k.s);
    var jump = !!(k.Space || k.KeyW || k.ArrowUp || k.w);
    var dash = !!(k.ShiftLeft || k.ShiftRight || this.mouseRightDown);
    var autoGrapple = !!(k.KeyE || k.KeyJ || k.e || k.j);
    var cursorGrapple = !!this.mouseLeftDown;
    var aimX = this.camX + this.mouseScreenX / this.camZoom;
    var aimY = this.camY + this.mouseScreenY / this.camZoom;
    return {
      left: left,
      right: right,
      up: up,
      down: down,
      jump: jump,
      dash: dash,
      grapple: autoGrapple || cursorGrapple,
      grappleMode: cursorGrapple ? 'cursor' : 'auto',
      aimX: aimX,
      aimY: aimY
    };
  };

  SkyvaultApp.prototype.clampCamera = function () {
    var c = this.rt.course;
    var vw = this.viewW / this.camZoom;
    var vh = this.viewH / this.camZoom;
    var maxCamX = Math.max(0, c.worldW - vw);
    var maxCamY = Math.max(-80, c.worldH - vh + 40);
    this.camX = clamp(this.camX, 0, maxCamX);
    this.camY = clamp(this.camY, -80, maxCamY);
  };

  SkyvaultApp.prototype.updateEffects = function (dt) {
    var i;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.deltaShowTimer > 0) {
      this.deltaShowTimer -= dt;
      if (this.deltaShowTimer <= 0) this.dom.hudDelta.classList.add('hidden');
    }
    for (i = this.particles.length - 1; i >= 0; i--) {
      var pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
    }
    for (i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    for (i = this.rings.length - 1; i >= 0; i--) {
      var rg = this.rings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      var prog = 1 - rg.life / rg.maxLife;
      rg.r = 8 + (rg.maxR - 8) * (1 - Math.pow(1 - prog, 3));
    }
    for (i = 0; i < this.clouds.length; i++) {
      this.clouds[i].x -= this.clouds[i].speed * dt;
      if (this.clouds[i].x + this.clouds[i].w < -400) {
        this.clouds[i].x = 2200;
      }
    }
  };

  SkyvaultApp.prototype.updateHUD = function () {
    var p = this.rt.player;
    this.dom.hudTimer.textContent = formatTime(this.rt.runTime);
    var spd = Math.round(Math.sqrt(p.vx * p.vx + p.vy * p.vy));
    this.dom.hudSpeed.textContent = '' + spd;
    var dashReady = p.dashes > 0;
    if (dashReady !== this.lastDashReady) {
      this.lastDashReady = dashReady;
      this.dom.hudDashPip.classList.toggle('ready', dashReady);
    }
    if (this.rt.course.isTutorial) {
      this.updateTutorialUI(false);
    }
  };

  SkyvaultApp.prototype.loop = function (now) {
    var rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    var frameDt = clamp(rawDt, 0, CONSTANTS.MAX_FRAME_DT);
    this.worldClock += frameDt;

    if (this.mode === 'title') {
      /* Slow panoramic sky-temple drift on title screen */
      var cTitle = this.rt.course;
      var panMax = Math.max(0, cTitle.worldW - this.viewW / this.camZoom);
      this.camX = (Math.sin(this.worldClock * 0.14) * 0.5 + 0.5) * panMax;
      this.camY = 25;
      this.updateEffects(frameDt);
    } else if (this.mode === 'trial_complete') {
      this.trialCompleteTimer -= frameDt;
      this.updateEffects(frameDt);
      if (this.trialCompleteTimer <= 0) {
        this.startCourse(1);
      }
    } else if (this.mode === 'playing') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - frameDt);
      } else {
        this.accumulator += frameDt;
        var input = this.gatherInput();
        var steps = 0;
        while (this.accumulator >= CONSTANTS.DT && steps < 8) {
          var ev = stepPhysics(this.rt, input, CONSTANTS.DT, []);
          this.handleEvents(ev);
          this.accumulator -= CONSTANTS.DT;
          steps++;
          if (this.rt.player.dashTimer > 0 || Math.sqrt(this.rt.player.vx * this.rt.player.vx + this.rt.player.vy * this.rt.player.vy) > 640) {
            if (steps % 2 === 0 && this.afterimages.length < 18) {
              this.afterimages.push({
                x: this.rt.player.x,
                y: this.rt.player.y,
                w: this.rt.player.w,
                h: this.rt.player.h,
                life: 0.18,
                maxLife: 0.18,
                color: this.rt.player.dashTimer > 0 ? '#4be8ff' : '#f0c068'
              });
            }
          }
          if (this.mode !== 'playing') break;
        }
      }

      var pl = this.rt.player;
      var spdNow = Math.sqrt(pl.vx * pl.vx + pl.vy * pl.vy);
      this.audio.updateSwingHum(pl.grappleIndex !== -1 && this.mode === 'playing', pl.grappleTension, spdNow);

      /* Smooth look-ahead camera */
      var vw = this.viewW / this.camZoom;
      var vh = this.viewH / this.camZoom;
      var targetCamX = pl.x + pl.w * 0.5 + clamp(pl.vx * 0.28, -110, 175) - vw * 0.42;
      var targetCamY = pl.y + pl.h * 0.5 + clamp(pl.vy * 0.12, -70, 90) - vh * 0.56;
      this.camX += (targetCamX - this.camX) * Math.min(1, frameDt * 8.5);
      this.camY += (targetCamY - this.camY) * Math.min(1, frameDt * 6.5);
      this.clampCamera();

      this.updateEffects(frameDt);
      this.updateHUD();
    } else {
      this.updateEffects(frameDt * 0.35);
    }

    this.render();
    requestAnimationFrame(this.loop);
  };

  /* ------------------------------------------------------------------------
     9. RENDERING (Twilight-Gold & Slate-Indigo Sky-Temple Aesthetic)
     ------------------------------------------------------------------------ */
  SkyvaultApp.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx) return;
    var W = this.viewW;
    var H = this.viewH;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    /* Sky Backdrop Gradient */
    var skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, '#0c1228');
    skyGrad.addColorStop(0.52, '#1d2444');
    skyGrad.addColorStop(0.84, '#3b2d47');
    skyGrad.addColorStop(1, '#5e3d44');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    /* Warm Dusk Solar Halo */
    var sunX = W * 0.72 - this.camX * 0.03;
    var sunY = H * 0.72;
    var halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, H * 0.52);
    halo.addColorStop(0, 'rgba(245, 198, 120, 0.36)');
    halo.addColorStop(0.32, 'rgba(218, 138, 92, 0.16)');
    halo.addColorStop(1, 'rgba(59, 45, 71, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    /* Twinkling Starfield */
    for (var st = 0; st < this.stars.length; st++) {
      var s = this.stars[st];
      var alpha = 0.25 + 0.55 * (Math.sin(this.worldClock * s.sp + s.tw) * 0.5 + 0.5);
      ctx.fillStyle = 'rgba(255, 244, 222, ' + alpha.toFixed(2) + ')';
      var sx = ((s.x * W - this.camX * 0.02) % W + W) % W;
      ctx.fillRect(sx, s.y * H, s.r, s.r);
    }

    /* Distant Temple Ruin Silhouettes (2 Parallax Layers) */
    for (var layer = 0; layer <= 1; layer++) {
      var pFactor = layer === 0 ? 0.08 : 0.16;
      ctx.fillStyle = layer === 0 ? 'rgba(20, 24, 46, 0.58)' : 'rgba(26, 26, 48, 0.72)';
      for (var sp = 0; sp < this.spires.length; sp++) {
        var tr = this.spires[sp];
        if (tr.layer !== layer) continue;
        var rx = ((tr.x - this.camX * pFactor) % (W + 420) + (W + 420)) % (W + 420) - 210;
        var ry = H - tr.h * (layer === 0 ? 0.92 : 0.78);
        ctx.fillRect(rx, ry, tr.w, H - ry);
        /* Stepped temple crown */
        ctx.fillRect(rx - 8, ry, tr.w + 16, 12);
        ctx.fillRect(rx + tr.w * 0.2, ry - 18, tr.w * 0.6, 18);
        /* Warm sunlit top rim */
        ctx.fillStyle = layer === 0 ? 'rgba(240, 192, 104, 0.12)' : 'rgba(240, 192, 104, 0.18)';
        ctx.fillRect(rx - 8, ry, tr.w + 16, 2);
        if (tr.hasArch) {
          ctx.fillStyle = layer === 0 ? 'rgba(59, 45, 71, 0.5)' : 'rgba(72, 50, 68, 0.55)';
          ctx.fillRect(rx + tr.w * 0.34, ry + 34, tr.w * 0.32, 46);
        }
        ctx.fillStyle = layer === 0 ? 'rgba(20, 24, 46, 0.58)' : 'rgba(26, 26, 48, 0.72)';
      }
    }

    /* Parallax Golden-Indigo Clouds */
    for (var cl = 0; cl < this.clouds.length; cl++) {
      var cloud = this.clouds[cl];
      var cPar = 0.09 + cloud.layer * 0.07;
      var cx = ((cloud.x - this.camX * cPar) % (W + 700) + (W + 700)) % (W + 700) - 350;
      var cy = (cloud.y / 720) * H;
      var cAlpha = 0.12 + cloud.layer * 0.05;
      var cGrad = ctx.createLinearGradient(0, cy, 0, cy + cloud.h);
      cGrad.addColorStop(0, 'rgba(240, 192, 130, ' + cAlpha + ')');
      cGrad.addColorStop(1, 'rgba(42, 34, 62, ' + (cAlpha * 0.3) + ')');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cloud.w, cloud.h, cloud.h * 0.5);
      ctx.fill();
    }

    /* World Transform + Screen Shake */
    var shX = 0;
    var shY = 0;
    if (this.shakeTime > 0) {
      shX = (Math.random() - 0.5) * 2 * this.shakeMag;
      shY = (Math.random() - 0.5) * 2 * this.shakeMag;
    }

    ctx.save();
    ctx.translate(shX, shY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    var c = this.rt.course;
    var p = this.rt.player;

    /* Platforms (Sandstone & Obsidian Temple Architecture) */
    for (var i = 0; i < c.platforms.length; i++) {
      this.drawPlatform(ctx, c.platforms[i]);
    }

    /* Spikes / Crimson Void Thorns */
    for (var sk = 0; sk < c.spikes.length; sk++) {
      this.drawSpikes(ctx, c.spikes[sk]);
    }

    /* Spring Launch Pads */
    for (var spIdx = 0; spIdx < c.springs.length; spIdx++) {
      this.drawSpring(ctx, c.springs[spIdx], this.rt.springs[spIdx]);
    }

    /* Checkpoints */
    for (var cpIdx = 0; cpIdx < c.checkpoints.length; cpIdx++) {
      this.drawCheckpoint(ctx, c.checkpoints[cpIdx], this.rt.checkpoints[cpIdx]);
    }

    /* Wind Orbs */
    for (var obIdx = 0; obIdx < c.orbs.length; obIdx++) {
      this.drawOrb(ctx, c.orbs[obIdx], this.rt.orbs[obIdx]);
    }

    /* Sky Portal Finish Gate */
    this.drawPortal(ctx, c.portal);

    /* Course 0 Subtle Ground Guidance Arrows */
    if (c.isTutorial) {
      this.drawTutorialGuides(ctx, c);
    }

    /* Best Ghost Replay Silhouette */
    if (this.bestGhost && this.rt.timerStarted && !p.finished) {
      var ghost = interpolateGhost(this.bestGhost, this.rt.runTime);
      if (ghost) {
        this.drawGhost(ctx, ghost, c.anchors);
      }
    }

    /* Brass Grapple Anchors & Lock-On Sightline */
    for (var aIdx = 0; aIdx < c.anchors.length; aIdx++) {
      var isLocked = (p.grappleIndex === -1 && p.grappleLockIndex === aIdx && !p.dead && !p.finished);
      var isAttached = (p.grappleIndex === aIdx);
      this.drawAnchor(ctx, c.anchors[aIdx], isLocked, isAttached);
    }

    /* Active Tension-Reactive Grapple Rope */
    if (p.grappleIndex !== -1 && !p.dead) {
      this.drawGrappleRope(ctx, p, c.anchors[p.grappleIndex]);
    } else if (p.grappleLockIndex !== -1 && !p.dead && !p.finished && this.mode === 'playing') {
      /* Faint dotted targeting sightline when in range */
      var target = c.anchors[p.grappleLockIndex];
      ctx.save();
      ctx.strokeStyle = 'rgba(75, 232, 255, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(p.x + p.w * 0.5, p.y + p.h * 0.42);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.restore();
    }

    /* Dash / High-Speed Afterimages */
    for (var ai = 0; ai < this.afterimages.length; ai++) {
      var img = this.afterimages[ai];
      ctx.globalAlpha = (img.life / img.maxLife) * 0.38;
      ctx.fillStyle = img.color;
      ctx.beginPath();
      ctx.roundRect(img.x, img.y, img.w, img.h, 6);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* Player Character + Flowing Golden Scarf */
    if (!p.dead) {
      this.drawScarf(ctx, p);
      this.drawPlayer(ctx, p);
    }

    /* Shockwave Rings */
    for (var ri = 0; ri < this.rings.length; ri++) {
      var rg = this.rings[ri];
      ctx.save();
      ctx.globalAlpha = clamp(rg.life / rg.maxLife, 0, 1);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    /* Particles */
    for (var pi = 0; pi < this.particles.length; pi++) {
      var pt = this.particles[pi];
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore(); /* End World Transform */

    /* High-Velocity Radial Speed Lines */
    var pSpeed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (this.mode === 'playing' && !p.dead && pSpeed > CONSTANTS.HIGH_SPEED_LINE_THRESHOLD) {
      var intensity = clamp((pSpeed - CONSTANTS.HIGH_SPEED_LINE_THRESHOLD) / 360, 0, 1);
      this.drawSpeedLines(ctx, W, H, p.vx, p.vy, intensity);
    }

    /* Subtle edge vignette */
    var vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.34, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,8,20,0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
  };

  SkyvaultApp.prototype.drawPlatform = function (ctx, pl) {
    var isObsidian = pl.kind === 'obsidian';
    /* Body gradient */
    var grad = ctx.createLinearGradient(0, pl.y, 0, pl.y + pl.h);
    if (isObsidian) {
      grad.addColorStop(0, '#2b3252');
      grad.addColorStop(1, '#121526');
    } else {
      grad.addColorStop(0, '#5a4661');
      grad.addColorStop(1, '#2a223b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(pl.x, pl.y, pl.w, pl.h);

    /* Subtle masonry seams */
    ctx.strokeStyle = isObsidian ? 'rgba(75, 232, 255, 0.08)' : 'rgba(240, 192, 104, 0.09)';
    ctx.lineWidth = 1;
    var stepX = 48;
    for (var bx = pl.x + stepX; bx < pl.x + pl.w; bx += stepX) {
      ctx.beginPath();
      ctx.moveTo(bx, pl.y + 10);
      ctx.lineTo(bx, pl.y + pl.h);
      ctx.stroke();
    }

    /* Sunlit carved top ledge */
    ctx.fillStyle = isObsidian ? '#4be8ff' : '#e0b06e';
    ctx.fillRect(pl.x, pl.y, pl.w, isObsidian ? 4 : 7);
    if (!isObsidian) {
      ctx.fillStyle = '#a8703b';
      ctx.fillRect(pl.x, pl.y + 7, pl.w, 4);
    }

    /* Crisp wall-jump accent strips on obsidian vertical walls */
    if (isObsidian && pl.h >= 120) {
      ctx.fillStyle = 'rgba(240, 192, 104, 0.55)';
      ctx.fillRect(pl.x, pl.y + 6, 3, pl.h - 12);
      ctx.fillRect(pl.x + pl.w - 3, pl.y + 6, 3, pl.h - 12);
    }

    /* Border */
    ctx.strokeStyle = isObsidian ? 'rgba(75, 232, 255, 0.25)' : 'rgba(240, 192, 104, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pl.x + 0.5, pl.y + 0.5, pl.w - 1, pl.h - 1);
  };

  SkyvaultApp.prototype.drawSpikes = function (ctx, sk) {
    var count = Math.max(2, Math.floor(sk.w / 14));
    var toothW = sk.w / count;
    ctx.fillStyle = '#ff3f63';
    ctx.beginPath();
    for (var i = 0; i < count; i++) {
      var x0 = sk.x + i * toothW;
      var xm = x0 + toothW * 0.5;
      var x1 = x0 + toothW;
      if (sk.dir === 'down') {
        ctx.moveTo(x0, sk.y);
        ctx.lineTo(x1, sk.y);
        ctx.lineTo(xm, sk.y + sk.h);
      } else {
        ctx.moveTo(x0, sk.y + sk.h);
        ctx.lineTo(x1, sk.y + sk.h);
        ctx.lineTo(xm, sk.y);
      }
    }
    ctx.closePath();
    ctx.fill();

    /* Bright tip highlight */
    ctx.strokeStyle = 'rgba(255, 200, 210, 0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  SkyvaultApp.prototype.drawSpring = function (ctx, sp, state) {
    var comp = state ? state.compress * 5 : 0;
    var topY = sp.y + comp;
    /* Base */
    ctx.fillStyle = '#3b2e3f';
    ctx.fillRect(sp.x, sp.y + sp.h - 5, sp.w, 5);
    /* Coil lines */
    ctx.strokeStyle = '#d49a42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sp.x + 8, sp.y + sp.h - 4);
    ctx.lineTo(sp.x + sp.w - 8, topY + 5);
    ctx.moveTo(sp.x + sp.w - 8, sp.y + sp.h - 4);
    ctx.lineTo(sp.x + 8, topY + 5);
    ctx.stroke();
    /* Glowing brass pad top */
    ctx.fillStyle = '#ffd16d';
    ctx.beginPath();
    ctx.roundRect(sp.x - 2, topY, sp.w + 4, 6, 3);
    ctx.fill();
    /* Upward chevron glow */
    ctx.strokeStyle = 'rgba(75, 232, 255, 0.7)';
    ctx.lineWidth = 1.6;
    var mx = sp.x + sp.w * 0.5;
    ctx.beginPath();
    ctx.moveTo(mx - 8, topY - 5);
    ctx.lineTo(mx, topY - 12);
    ctx.lineTo(mx + 8, topY - 5);
    ctx.stroke();
  };

  SkyvaultApp.prototype.drawCheckpoint = function (ctx, chk, state) {
    var active = state && state.activated;
    var x = chk.x;
    var y = chk.y;
    ctx.fillStyle = '#2d2942';
    ctx.fillRect(x - 5, y - 58, 10, 58);
    ctx.fillStyle = active ? '#4be8ff' : '#a67a3e';
    ctx.fillRect(x - 10, y - 10, 20, 10);
    /* Floating crystal diamond */
    var bob = Math.sin(this.worldClock * 3.5 + x) * 3;
    ctx.save();
    ctx.translate(x, y - 64 + bob);
    ctx.rotate(Math.PI * 0.25);
    if (active) {
      ctx.shadowColor = '#4be8ff';
      ctx.shadowBlur = 16;
    }
    ctx.fillStyle = active ? '#4be8ff' : '#856d55';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  };

  SkyvaultApp.prototype.drawOrb = function (ctx, ob, state) {
    var bob = Math.sin(this.worldClock * 4.2 + ob.x * 0.02) * 5;
    var y = ob.y + bob;
    if (!state.active) {
      ctx.strokeStyle = 'rgba(78, 255, 184, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(ob.x, y, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    /* Outer glow halo */
    var g = ctx.createRadialGradient(ob.x, y, 2, ob.x, y, 26);
    g.addColorStop(0, 'rgba(78, 255, 184, 0.55)');
    g.addColorStop(1, 'rgba(78, 255, 184, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ob.x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    /* Rotating crystal */
    ctx.save();
    ctx.translate(ob.x, y);
    ctx.rotate(this.worldClock * 1.9);
    ctx.fillStyle = '#4effb8';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eafff5';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  SkyvaultApp.prototype.drawAnchor = function (ctx, a, isLocked, isAttached) {
    var pulse = Math.sin(this.worldClock * 6) * 0.5 + 0.5;
    /* Lock-on range ring when reachable */
    if (isLocked || isAttached) {
      ctx.save();
      ctx.strokeStyle = isAttached ? 'rgba(75, 232, 255, 0.92)' : 'rgba(240, 192, 104, ' + (0.55 + pulse * 0.4) + ')';
      ctx.lineWidth = isAttached ? 2.6 : 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, isAttached ? 28 : 26 + pulse * 9, 0, Math.PI * 2);
      ctx.stroke();

      /* Subtle outer capture ring ticks */
      ctx.strokeStyle = 'rgba(75, 232, 255, 0.45)';
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(a.x, a.y, 40, this.worldClock * 2.2, this.worldClock * 2.2 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    /* Rotating ornate brass octagon */
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(this.worldClock * (isAttached ? 2.4 : 0.65));
    ctx.fillStyle = '#332630';
    ctx.strokeStyle = isAttached ? '#4be8ff' : '#f0c068';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var ang = (Math.PI * 2 * i) / 8;
      var rr = i % 2 === 0 ? 14 : 11;
      var px = Math.cos(ang) * rr;
      var py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    /* Electric cyan core */
    var coreGrad = ctx.createRadialGradient(a.x, a.y, 1, a.x, a.y, 10);
    coreGrad.addColorStop(0, '#eaffff');
    coreGrad.addColorStop(0.5, '#4be8ff');
    coreGrad.addColorStop(1, 'rgba(75, 232, 255, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 10, 0, Math.PI * 2);
    ctx.fill();
  };

  SkyvaultApp.prototype.drawGrappleRope = function (ctx, p, anc) {
    var px = p.x + p.w * 0.5;
    var py = p.y + p.h * 0.42;
    var t = p.grappleTension;
    var r = Math.round(240 + (75 - 240) * t);
    var g = Math.round(192 + (232 - 192) * t);
    var b = Math.round(104 + (255 - 104) * t);
    var strokeCol = 'rgb(' + r + ',' + g + ',' + b + ')';

    ctx.save();
    ctx.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ', 0.36)';
    ctx.lineWidth = 7 + t * 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(anc.x, anc.y);
    ctx.stroke();

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(anc.x, anc.y);
    ctx.stroke();
    ctx.restore();
  };

  SkyvaultApp.prototype.drawPortal = function (ctx, portal) {
    var x = portal.x;
    var y = portal.y;
    var t = this.worldClock;

    /* Outer ambient bloom */
    var bg = ctx.createRadialGradient(x, y, 8, x, y, 68);
    bg.addColorStop(0, 'rgba(75, 232, 255, 0.52)');
    bg.addColorStop(0.55, 'rgba(240, 192, 104, 0.25)');
    bg.addColorStop(1, 'rgba(75, 232, 255, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x, y, 68, 0, Math.PI * 2);
    ctx.fill();

    /* Ornate stone arch pillars */
    ctx.fillStyle = '#382e47';
    ctx.strokeStyle = '#f0c068';
    ctx.lineWidth = 2;
    ctx.fillRect(x - 32, y - 42, 10, 88);
    ctx.fillRect(x + 22, y - 42, 10, 88);
    ctx.beginPath();
    ctx.arc(x, y - 16, 32, Math.PI, 0);
    ctx.lineWidth = 6;
    ctx.stroke();

    /* Swirling vortex rings */
    ctx.save();
    ctx.translate(x, y);
    for (var i = 0; i < 3; i++) {
      ctx.rotate(t * (1.8 - i * 0.45) * (i % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = i === 0 ? '#eaffff' : i === 1 ? '#4be8ff' : '#f0c068';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18 - i * 4, 28 - i * 5, 0, 0, Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  };

  SkyvaultApp.prototype.drawTutorialGuides = function (ctx, c) {
    /* Subtle pulsing world-space chevron prompts over key tutorial beats */
    var bounce = Math.sin(this.worldClock * 5) * 4;
    ctx.save();
    ctx.font = 'bold 12px ui-sans-serif, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(240, 192, 104, 0.85)';
    ctx.fillText('JUMP \u2192', 375, 420 + bounce);
    ctx.fillStyle = 'rgba(75, 232, 255, 0.9)';
    ctx.fillText('HOLD LMB / E', c.anchors[0].x, c.anchors[0].y - 44 + bounce);
    ctx.fillStyle = 'rgba(78, 255, 184, 0.92)';
    ctx.fillText('SHIFT DASH \u2192', c.orbs[0].x, c.orbs[0].y - 34 + bounce);
    ctx.restore();
  };

  SkyvaultApp.prototype.drawScarf = function (ctx, p) {
    var s = p.scarf;
    if (!s || s.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var i = 0; i < s.length - 1; i++) {
      var u = 1 - i / s.length;
      ctx.strokeStyle = p.dashes > 0 ? 'rgba(240, 192, 104, ' + (0.28 + u * 0.68) + ')' : 'rgba(75, 232, 255, ' + (0.25 + u * 0.65) + ')';
      ctx.lineWidth = 2.2 + u * 4.5;
      ctx.beginPath();
      ctx.moveTo(s[i].x, s[i].y);
      ctx.lineTo(s[i + 1].x, s[i + 1].y);
      ctx.stroke();
    }
    ctx.restore();
  };

  SkyvaultApp.prototype.drawPlayer = function (ctx, p) {
    var cx = p.x + p.w * 0.5;
    var bottomY = p.y + p.h;
    var tilt = clamp(p.vx * 0.00042, -0.22, 0.22);

    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.rotate(tilt);
    ctx.scale(p.scaleX, p.scaleY);

    /* Grounded cloak shadow */
    if (p.grounded) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Animated stride legs */
    var swing = p.grounded && Math.abs(p.vx) > 40 ? Math.sin(p.runCycle) * 6 : (p.grounded ? 0 : 4);
    ctx.strokeStyle = '#181c36';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(-4 + swing, -2);
    ctx.moveTo(4, -12);
    ctx.lineTo(4 - swing, -2);
    ctx.stroke();

    /* Tunic / Cloak Torso */
    var bodyGrad = ctx.createLinearGradient(-11, -30, 11, -8);
    bodyGrad.addColorStop(0, p.dashes > 0 ? '#2b3860' : '#254a68');
    bodyGrad.addColorStop(1, '#121830');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = p.dashes > 0 ? '#f0c068' : '#4be8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10, -29, 20, 20, 6);
    ctx.fill();
    ctx.stroke();

    /* Hood / Head */
    ctx.fillStyle = '#18203c';
    ctx.beginPath();
    ctx.arc(0, -33, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.dashes > 0 ? '#f0c068' : '#4be8ff';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* Glowing Cyan Visor Eyes */
    ctx.fillStyle = p.dashTimer > 0 ? '#ffffff' : '#4be8ff';
    ctx.shadowColor = '#4be8ff';
    ctx.shadowBlur = 8;
    ctx.fillRect(p.facing > 0 ? 1 : -7, -35.5, 6, 3.2);

    ctx.restore();
  };

  SkyvaultApp.prototype.drawGhost = function (ctx, g, anchors) {
    ctx.save();
    ctx.globalAlpha = 0.36;
    /* Ghost tether if grappling */
    if (g.grappleIndex >= 0 && anchors[g.grappleIndex]) {
      ctx.strokeStyle = '#4be8ff';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(g.x + 12, g.y + 16);
      ctx.lineTo(anchors[g.grappleIndex].x, anchors[g.grappleIndex].y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#4be8ff';
    ctx.beginPath();
    ctx.roundRect(g.x + 2, g.y + 9, 20, 22, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(g.x + 12, g.y + 5, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  SkyvaultApp.prototype.drawSpeedLines = function (ctx, W, H, vx, vy, intensity) {
    var ang = Math.atan2(vy, vx);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(ang);
    ctx.strokeStyle = 'rgba(200, 245, 255, ' + (intensity * 0.28).toFixed(3) + ')';
    ctx.lineWidth = 1.5;
    var count = 14;
    for (var i = 0; i < count; i++) {
      var side = i % 2 === 0 ? -1 : 1;
      var offsetY = side * (H * 0.16 + ((i * 53) % (H * 0.36)));
      var offsetX = ((this.worldClock * 1400 + i * 211) % W) - W * 0.5;
      var len = 55 + intensity * 110;
      ctx.beginPath();
      ctx.moveTo(offsetX, offsetY);
      ctx.lineTo(offsetX + len, offsetY);
      ctx.stroke();
    }
    ctx.restore();
  };

  /* Boot cleanly on DOM ready */
  function boot() {
    root.skyvaultApp = new SkyvaultApp();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
