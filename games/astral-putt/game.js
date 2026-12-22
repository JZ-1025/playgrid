(function (root) {
  'use strict';

  /* =========================================================================
   *  ASTRAL PUTT — Pure Physics Core & Level Data (Zero DOM Dependencies)
   * ========================================================================= */
  var WORLD_W = 1280;
  var WORLD_H = 720;
  var BOUNDS = { left: 38, right: 1242, top: 64, bottom: 662 };
  var BALL_R = 10;
  var CUP_R = 22;
  var MAX_DRAG = 210;
  var MIN_DRAG = 10;
  var MAX_SPEED = 780;
  var FIXED_DT = 1 / 120;
  var STOP_SPEED = 11;
  var STOP_HOLD_TIME = 0.28;
  var MAX_SHOT_TIME = 12.5;
  var WALL_BOUNCE = 0.82;
  var BRASS_BOUNCE = 0.86;
  var CUSHION_BOUNCE = 1.15;
  var BUMPER_BOUNCE = 1.18;
  var PLANET_BOUNCE = 0.68;

  var HOLES = [
    {
      id: 1,
      name: 'First Launch',
      par: 2,
      tutorial: {
        step: '1 / 3',
        text: 'Click & DRAG backwards from the Comet Ball to aim, then release to sink it in the glowing Cup!',
        kind: 'drag'
      },
      spawn: { x: 210, y: 363 },
      cup: { x: 1040, y: 363, r: CUP_R },
      planets: [],
      walls: [
        { x1: 300, y1: 230, x2: 960, y2: 230, thickness: 14, kind: 'brass' },
        { x1: 300, y1: 496, x2: 960, y2: 496, thickness: 14, kind: 'brass' }
      ],
      bumpers: [],
      boosts: [],
      wormholes: [],
      hazards: [],
      gems: [
        { x: 470, y: 363, r: 12 },
        { x: 640, y: 363, r: 12 },
        { x: 810, y: 363, r: 12 }
      ]
    },
    {
      id: 2,
      name: 'Gravity Slingshot',
      par: 2,
      tutorial: {
        step: '2 / 3',
        text: 'Aim beside the Planet — watch the dotted trajectory curve straight into the Cup!',
        kind: 'gravity'
      },
      spawn: { x: 200, y: 455 },
      cup: { x: 1055, y: 455, r: CUP_R },
      planets: [
        {
          id: 'p2_emerald',
          x: 628,
          y: 465,
          r: 48,
          gravityRadius: 245,
          strength: 1580,
          repulsive: false,
          theme: 'emerald',
          ringed: true
        }
      ],
      walls: [
        { x1: 420, y1: 604, x2: 836, y2: 604, thickness: 14, kind: 'brass' }
      ],
      bumpers: [],
      boosts: [],
      wormholes: [],
      hazards: [],
      gems: [
        { x: 485, y: 318, r: 12 },
        { x: 628, y: 274, r: 12 },
        { x: 772, y: 318, r: 12 }
      ]
    },
    {
      id: 3,
      name: 'Bank & Wormhole',
      par: 3,
      tutorial: {
        step: '3 / 3',
        text: 'Bounce off the Brass Wall or drop through the Wormhole to reach the Cup!',
        kind: 'bank_wormhole'
      },
      spawn: { x: 185, y: 520 },
      cup: { x: 1040, y: 195, r: CUP_R },
      planets: [],
      walls: [
        { x1: 120, y1: 356, x2: 850, y2: 356, thickness: 16, kind: 'brass' },
        { x1: 1020, y1: 625, x2: 1212, y2: 433, thickness: 18, kind: 'brass', highlight: true }
      ],
      bumpers: [],
      boosts: [],
      wormholes: [
        { id: 'w3a', pairId: 'A', x: 490, y: 520, r: 24, color: 'violet', exitAngle: null },
        { id: 'w3b', pairId: 'A', x: 520, y: 195, r: 24, color: 'violet', exitAngle: 0 }
      ],
      hazards: [],
      gems: [
        { x: 715, y: 195, r: 12 },
        { x: 890, y: 195, r: 12 },
        { x: 1010, y: 400, r: 12 }
      ]
    },
    {
      id: 4,
      name: 'Twin Moons',
      par: 3,
      spawn: { x: 160, y: 363 },
      cup: { x: 1118, y: 363, r: CUP_R },
      planets: [
        {
          id: 'p4_cyan',
          x: 472,
          y: 242,
          r: 40,
          gravityRadius: 205,
          strength: 1380,
          repulsive: false,
          theme: 'cyan',
          ringed: false
        },
        {
          id: 'p4_emerald',
          x: 808,
          y: 484,
          r: 40,
          gravityRadius: 205,
          strength: 1380,
          repulsive: false,
          theme: 'emerald',
          ringed: true
        }
      ],
      walls: [],
      bumpers: [],
      boosts: [],
      wormholes: [],
      hazards: [
        { shape: 'circle', x: 472, y: 558, r: 28 },
        { shape: 'circle', x: 808, y: 168, r: 28 }
      ],
      gems: [
        { x: 372, y: 363, r: 12 },
        { x: 640, y: 363, r: 12 },
        { x: 908, y: 363, r: 12 }
      ]
    },
    {
      id: 5,
      name: 'Pinball Observatory',
      par: 3,
      spawn: { x: 155, y: 545 },
      cup: { x: 1098, y: 175, r: CUP_R },
      planets: [],
      walls: [
        { x1: 430, y1: 363, x2: 810, y2: 363, thickness: 16, kind: 'cushion' },
        { x1: 1018, y1: 632, x2: 1212, y2: 438, thickness: 18, kind: 'cushion' },
        { x1: 106, y1: 215, x2: 265, y2: 105, thickness: 14, kind: 'brass' }
      ],
      bumpers: [
        { x: 560, y: 505, r: 24, restitution: BUMPER_BOUNCE },
        { x: 880, y: 245, r: 24, restitution: BUMPER_BOUNCE },
        { x: 635, y: 175, r: 24, restitution: BUMPER_BOUNCE }
      ],
      boosts: [
        { id: 'b5_1', x: 335, y: 545, angle: 0, length: 78, width: 24, boostSpeed: 650 }
      ],
      wormholes: [],
      hazards: [],
      gems: [
        { x: 560, y: 600, r: 12 },
        { x: 985, y: 400, r: 12 },
        { x: 865, y: 150, r: 12 }
      ]
    },
    {
      id: 6,
      name: 'White Dwarf',
      par: 3,
      spawn: { x: 170, y: 363 },
      cup: { x: 1105, y: 363, r: CUP_R },
      planets: [
        {
          id: 'p6_dwarf',
          x: 640,
          y: 363,
          r: 42,
          gravityRadius: 215,
          strength: 1320,
          repulsive: true,
          theme: 'dwarf',
          ringed: false
        }
      ],
      walls: [
        { x1: 455, y1: 125, x2: 640, y2: 102, thickness: 15, kind: 'brass' },
        { x1: 640, y1: 102, x2: 825, y2: 125, thickness: 15, kind: 'brass' },
        { x1: 455, y1: 601, x2: 640, y2: 624, thickness: 15, kind: 'brass' },
        { x1: 640, y1: 624, x2: 825, y2: 601, thickness: 15, kind: 'brass' }
      ],
      bumpers: [],
      boosts: [],
      wormholes: [],
      hazards: [],
      gems: [
        { x: 640, y: 190, r: 12 },
        { x: 640, y: 536, r: 12 },
        { x: 945, y: 363, r: 12 }
      ]
    },
    {
      id: 7,
      name: 'Eclipse Gate',
      par: 3,
      spawn: { x: 168, y: 525 },
      cup: { x: 1078, y: 505, r: CUP_R },
      planets: [
        {
          id: 'p7_amber',
          x: 690,
          y: 310,
          r: 48,
          gravityRadius: 245,
          strength: 1600,
          repulsive: false,
          theme: 'amber',
          ringed: true
        }
      ],
      walls: [],
      bumpers: [],
      boosts: [
        { id: 'b7_1', x: 335, y: 445, angle: -0.44, length: 78, width: 24, boostSpeed: 650 }
      ],
      wormholes: [],
      hazards: [
        { shape: 'bar', x1: 540, y1: 545, x2: 825, y2: 545, thickness: 22 }
      ],
      gems: [
        { x: 495, y: 295, r: 12 },
        { x: 690, y: 170, r: 12 },
        { x: 930, y: 350, r: 12 }
      ]
    },
    {
      id: 8,
      name: 'Binary Dance',
      par: 4,
      spawn: { x: 155, y: 363 },
      cup: { x: 1122, y: 363, r: CUP_R },
      planets: [
        {
          id: 'p8_binA',
          x: 640,
          y: 363,
          r: 32,
          gravityRadius: 175,
          strength: 1220,
          repulsive: false,
          theme: 'cyan',
          ringed: false,
          orbit: { cx: 640, cy: 363, radius: 120, speed: 0.52, phase: 0 }
        },
        {
          id: 'p8_binB',
          x: 640,
          y: 363,
          r: 32,
          gravityRadius: 175,
          strength: 1220,
          repulsive: false,
          theme: 'rose',
          ringed: true,
          orbit: { cx: 640, cy: 363, radius: 120, speed: 0.52, phase: Math.PI }
        }
      ],
      walls: [
        { x1: 440, y1: 112, x2: 840, y2: 112, thickness: 14, kind: 'brass' },
        { x1: 440, y1: 614, x2: 840, y2: 614, thickness: 14, kind: 'brass' }
      ],
      bumpers: [],
      boosts: [],
      wormholes: [],
      hazards: [],
      gems: [
        { x: 410, y: 363, r: 12 },
        { x: 640, y: 175, r: 12 },
        { x: 640, y: 551, r: 12 }
      ]
    },
    {
      id: 9,
      name: 'Prism Relay',
      par: 4,
      spawn: { x: 155, y: 525 },
      cup: { x: 1105, y: 185, r: CUP_R },
      planets: [
        {
          id: 'p9_em',
          x: 1068,
          y: 382,
          r: 30,
          gravityRadius: 145,
          strength: 950,
          repulsive: false,
          theme: 'emerald',
          ringed: false
        }
      ],
      walls: [
        { x1: 412, y1: 64, x2: 412, y2: 520, thickness: 16, kind: 'brass' },
        { x1: 852, y1: 205, x2: 852, y2: 662, thickness: 16, kind: 'brass' }
      ],
      bumpers: [
        { x: 632, y: 165, r: 22, restitution: BUMPER_BOUNCE }
      ],
      boosts: [
        { id: 'b9_1', x: 615, y: 405, angle: -0.98, length: 70, width: 22, boostSpeed: 590 }
      ],
      wormholes: [
        { id: 'w9a1', pairId: 'A', x: 255, y: 205, r: 24, color: 'violet', exitAngle: null },
        { id: 'w9a2', pairId: 'A', x: 525, y: 515, r: 24, color: 'violet', exitAngle: -0.58 },
        { id: 'w9b1', pairId: 'B', x: 740, y: 220, r: 24, color: 'aqua', exitAngle: null },
        { id: 'w9b2', pairId: 'B', x: 960, y: 495, r: 24, color: 'aqua', exitAngle: -1.12 }
      ],
      hazards: [
        { shape: 'circle', x: 660, y: 585, r: 26 }
      ],
      gems: [
        { x: 255, y: 365, r: 12 },
        { x: 635, y: 270, r: 12 },
        { x: 1098, y: 528, r: 12 }
      ]
    },
    {
      id: 10,
      name: 'Crimson Gauntlet',
      par: 4,
      spawn: { x: 155, y: 565 },
      cup: { x: 1102, y: 160, r: CUP_R },
      planets: [
        {
          id: 'p10_dwarf',
          x: 615,
          y: 525,
          r: 34,
          gravityRadius: 175,
          strength: 1160,
          repulsive: true,
          theme: 'dwarf',
          ringed: false
        },
        {
          id: 'p10_cyan',
          x: 892,
          y: 230,
          r: 38,
          gravityRadius: 195,
          strength: 1300,
          repulsive: false,
          theme: 'cyan',
          ringed: true
        }
      ],
      walls: [
        { x1: 992, y1: 632, x2: 1212, y2: 452, thickness: 18, kind: 'cushion' }
      ],
      bumpers: [],
      boosts: [
        { id: 'b10_1', x: 270, y: 230, angle: -0.05, length: 74, width: 22, boostSpeed: 640 }
      ],
      wormholes: [],
      hazards: [
        { shape: 'bar', x1: 410, y1: 505, x2: 805, y2: 235, thickness: 22 }
      ],
      gems: [
        { x: 425, y: 190, r: 12 },
        { x: 755, y: 128, r: 12 },
        { x: 938, y: 472, r: 12 }
      ]
    },
    {
      id: 11,
      name: 'Boost Pinball Alley',
      par: 4,
      spawn: { x: 145, y: 195 },
      cup: { x: 225, y: 538, r: CUP_R },
      planets: [
        {
          id: 'p11_orb',
          x: 560,
          y: 540,
          r: 25,
          gravityRadius: 135,
          strength: 920,
          repulsive: false,
          theme: 'cyan',
          ringed: false,
          orbit: { cx: 560, cy: 540, radius: 46, speed: 0.72, phase: 0.8 }
        }
      ],
      walls: [
        { x1: 110, y1: 363, x2: 945, y2: 363, thickness: 16, kind: 'brass' },
        { x1: 1110, y1: 92, x2: 1218, y2: 280, thickness: 18, kind: 'cushion' },
        { x1: 1110, y1: 632, x2: 1218, y2: 444, thickness: 18, kind: 'cushion' }
      ],
      bumpers: [
        { x: 600, y: 135, r: 23, restitution: BUMPER_BOUNCE },
        { x: 725, y: 255, r: 23, restitution: BUMPER_BOUNCE },
        { x: 1098, y: 363, r: 22, restitution: BUMPER_BOUNCE }
      ],
      boosts: [
        { id: 'b11_1', x: 320, y: 195, angle: 0, length: 78, width: 24, boostSpeed: 680 },
        { id: 'b11_2', x: 890, y: 538, angle: Math.PI, length: 78, width: 24, boostSpeed: 670 }
      ],
      wormholes: [],
      hazards: [],
      gems: [
        { x: 560, y: 210, r: 12 },
        { x: 1030, y: 363, r: 12 },
        { x: 560, y: 440, r: 12 }
      ]
    },
    {
      id: 12,
      name: 'Grand Orrery',
      par: 5,
      spawn: { x: 140, y: 545 },
      cup: { x: 1110, y: 205, r: CUP_R },
      planets: [
        {
          id: 'p12_emerald',
          x: 420,
          y: 445,
          r: 44,
          gravityRadius: 215,
          strength: 1380,
          repulsive: false,
          theme: 'emerald',
          ringed: false
        },
        {
          id: 'p12_dwarf',
          x: 660,
          y: 315,
          r: 36,
          gravityRadius: 185,
          strength: 1240,
          repulsive: true,
          theme: 'dwarf',
          ringed: false
        },
        {
          id: 'p12_amber',
          x: 900,
          y: 430,
          r: 44,
          gravityRadius: 215,
          strength: 1380,
          repulsive: false,
          theme: 'amber',
          ringed: true
        }
      ],
      walls: [
        { x1: 1005, y1: 102, x2: 1185, y2: 102, thickness: 14, kind: 'brass' },
        { x1: 1200, y1: 118, x2: 1200, y2: 295, thickness: 14, kind: 'brass' }
      ],
      bumpers: [],
      boosts: [
        { id: 'b12_1', x: 268, y: 545, angle: -0.32, length: 74, width: 24, boostSpeed: 640 }
      ],
      wormholes: [
        { id: 'w12a', pairId: 'A', x: 332, y: 190, r: 23, color: 'violet', exitAngle: null },
        { id: 'w12b', pairId: 'A', x: 895, y: 180, r: 23, color: 'violet', exitAngle: 0.12 }
      ],
      hazards: [
        { shape: 'circle', x: 660, y: 576, r: 28 },
        { shape: 'circle', x: 1055, y: 558, r: 26 }
      ],
      gems: [
        { x: 425, y: 240, r: 12 },
        { x: 660, y: 140, r: 12 },
        { x: 905, y: 285, r: 12 }
      ]
    }
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-8) {
      return { x: x1, y: y1, t: 0 };
    }
    var t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return { x: x1 + t * dx, y: y1 + t * dy, t: t };
  }

  function getPlanetPos(planet, time) {
    if (planet.orbit) {
      var ang = planet.orbit.phase + (time || 0) * planet.orbit.speed;
      return {
        x: planet.orbit.cx + Math.cos(ang) * planet.orbit.radius,
        y: planet.orbit.cy + Math.sin(ang) * planet.orbit.radius
      };
    }
    return { x: planet.x, y: planet.y };
  }

  function findPairedWormhole(hole, wh) {
    for (var i = 0; i < hole.wormholes.length; i++) {
      var other = hole.wormholes[i];
      if (other.pairId === wh.pairId && other.id !== wh.id) {
        return other;
      }
    }
    return null;
  }

  function computeLaunchVelocity(dragStart, dragCurrent) {
    var dx = dragStart.x - dragCurrent.x;
    var dy = dragStart.y - dragCurrent.y;
    var rawDist = Math.hypot(dx, dy);
    if (rawDist < MIN_DRAG) {
      return { vx: 0, vy: 0, power: 0, angle: 0, dragDist: rawDist, cancelled: true };
    }
    var clamped = Math.min(rawDist, MAX_DRAG);
    var power = (clamped - MIN_DRAG) / (MAX_DRAG - MIN_DRAG);
    // Smooth tactile curve: easy soft taps + satisfying long blasts
    var speed = 75 + Math.pow(power, 1.06) * (MAX_SPEED - 75);
    var nx = dx / rawDist;
    var ny = dy / rawDist;
    return {
      vx: nx * speed,
      vy: ny * speed,
      power: power,
      angle: Math.atan2(ny, nx),
      dragDist: clamped,
      cancelled: false
    };
  }

  function createSimState(hole, ballPos, launchVel, simTime, collectedGems) {
    var gems = [];
    for (var i = 0; i < hole.gems.length; i++) {
      gems.push(collectedGems ? Boolean(collectedGems[i]) : false);
    }
    return {
      x: ballPos.x,
      y: ballPos.y,
      vx: launchVel.vx,
      vy: launchVel.vy,
      r: BALL_R,
      time: simTime || 0,
      shotTime: 0,
      restTimer: 0,
      wormholeCooldown: 0,
      boostCooldowns: {},
      collectedGems: gems,
      gravityIntensity: 0,
      gravityPolarity: 0,
      sunk: false,
      hazard: false,
      stopped: false
    };
  }

  function isInsideBoostGate(bx, by, br, gate) {
    var dx = bx - gate.x;
    var dy = by - gate.y;
    var c = Math.cos(-gate.angle);
    var s = Math.sin(-gate.angle);
    var lx = dx * c - dy * s;
    var ly = dx * s + dy * c;
    var halfW = (gate.width || 24) * 0.5 + br * 0.65;
    var halfL = (gate.length || 74) * 0.5 + br * 0.4;
    return Math.abs(lx) <= halfW && Math.abs(ly) <= halfL;
  }

  function stepSimulation(hole, state, dt) {
    var events = [];
    if (state.sunk || state.hazard || state.stopped) {
      return events;
    }

    state.time += dt;
    state.shotTime += dt;
    if (state.wormholeCooldown > 0) {
      state.wormholeCooldown = Math.max(0, state.wormholeCooldown - dt);
    }
    for (var key in state.boostCooldowns) {
      if (Object.prototype.hasOwnProperty.call(state.boostCooldowns, key)) {
        state.boostCooldowns[key] -= dt;
        if (state.boostCooldowns[key] <= 0) {
          delete state.boostCooldowns[key];
        }
      }
    }

    // 1. Gravity forces from planets
    var ax = 0;
    var ay = 0;
    var maxGravRatio = 0;
    var maxGravPolarity = 0;
    var i;
    for (i = 0; i < hole.planets.length; i++) {
      var p = hole.planets[i];
      var pos = getPlanetPos(p, state.time);
      var dx = pos.x - state.x;
      var dy = pos.y - state.y;
      var d = Math.hypot(dx, dy);
      if (d < p.gravityRadius && d > 1e-4) {
        var effRange = Math.max(10, p.gravityRadius - p.r);
        var u = clamp((p.gravityRadius - d) / effRange, 0, 1);
        var accel = p.strength * Math.pow(u, 1.35);
        var sign = p.repulsive ? -1 : 1;
        ax += sign * (dx / d) * accel;
        ay += sign * (dy / d) * accel;
        if (u > maxGravRatio) {
          maxGravRatio = u;
          maxGravPolarity = sign;
        }
      }
    }
    state.gravityIntensity = maxGravRatio;
    state.gravityPolarity = maxGravPolarity;

    // Subtle cup lip attraction for dramatic near-misses
    var cdx = hole.cup.x - state.x;
    var cdy = hole.cup.y - state.y;
    var cd = Math.hypot(cdx, cdy);
    var curSpeed = Math.hypot(state.vx, state.vy);
    if (cd < hole.cup.r + 38 && cd > 1e-4 && curSpeed < 410) {
      var lipT = 1 - cd / (hole.cup.r + 38);
      var lipPull = 540 * lipT;
      ax += (cdx / cd) * lipPull;
      ay += (cdy / cd) * lipPull;
    }

    // 2. Integrate velocity + gentle cosmic drag
    state.vx += ax * dt;
    state.vy += ay * dt;

    var damp = Math.exp(-0.32 * dt);
    state.vx *= damp;
    state.vy *= damp;

    var spd = Math.hypot(state.vx, state.vy);
    if (spd < 150 && spd > 0.001) {
      var decel = 38 * dt;
      var nextSpd = Math.max(0, spd - decel);
      var ratio = nextSpd / spd;
      state.vx *= ratio;
      state.vy *= ratio;
    }
    // Gentle safety clamp on extreme velocity spikes
    spd = Math.hypot(state.vx, state.vy);
    if (spd > 920) {
      var sClamp = 920 / spd;
      state.vx *= sClamp;
      state.vy *= sClamp;
    }

    // 3. Advance position
    state.x += state.vx * dt;
    state.y += state.vy * dt;

    // 4. Outer observatory brass bounds
    var hitWall = false;
    var hitSpeed = 0;
    if (state.x - state.r < BOUNDS.left) {
      state.x = BOUNDS.left + state.r;
      hitSpeed = Math.max(hitSpeed, Math.abs(state.vx));
      state.vx = Math.abs(state.vx) * WALL_BOUNCE;
      hitWall = true;
    } else if (state.x + state.r > BOUNDS.right) {
      state.x = BOUNDS.right - state.r;
      hitSpeed = Math.max(hitSpeed, Math.abs(state.vx));
      state.vx = -Math.abs(state.vx) * WALL_BOUNCE;
      hitWall = true;
    }
    if (state.y - state.r < BOUNDS.top) {
      state.y = BOUNDS.top + state.r;
      hitSpeed = Math.max(hitSpeed, Math.abs(state.vy));
      state.vy = Math.abs(state.vy) * WALL_BOUNCE;
      hitWall = true;
    } else if (state.y + state.r > BOUNDS.bottom) {
      state.y = BOUNDS.bottom - state.r;
      hitSpeed = Math.max(hitSpeed, Math.abs(state.vy));
      state.vy = -Math.abs(state.vy) * WALL_BOUNCE;
      hitWall = true;
    }
    if (hitWall && hitSpeed > 18) {
      events.push({ type: 'bounce_brass', x: state.x, y: state.y, speed: hitSpeed });
    }

    // 5. Capsule walls & elastic cushions
    for (i = 0; i < hole.walls.length; i++) {
      var w = hole.walls[i];
      var cp = closestPointOnSegment(state.x, state.y, w.x1, w.y1, w.x2, w.y2);
      var wdx = state.x - cp.x;
      var wdy = state.y - cp.y;
      var wd = Math.hypot(wdx, wdy);
      var minDist = state.r + (w.thickness || 14) * 0.5;
      if (wd < minDist) {
        var nx, ny;
        if (wd > 1e-5) {
          nx = wdx / wd;
          ny = wdy / wd;
        } else {
          var sdx = w.x2 - w.x1;
          var sdy = w.y2 - w.y1;
          var slen = Math.hypot(sdx, sdy) || 1;
          nx = -sdy / slen;
          ny = sdx / slen;
        }
        state.x = cp.x + nx * minDist;
        state.y = cp.y + ny * minDist;
        var vn = state.vx * nx + state.vy * ny;
        if (vn < 0) {
          var rest = w.kind === 'cushion' ? CUSHION_BOUNCE : BRASS_BOUNCE;
          state.vx -= (1 + rest) * vn * nx;
          state.vy -= (1 + rest) * vn * ny;
          var newS = Math.hypot(state.vx, state.vy);
          if (newS > 820) {
            state.vx = (state.vx / newS) * 820;
            state.vy = (state.vy / newS) * 820;
          }
          events.push({
            type: w.kind === 'cushion' ? 'bounce_cushion' : 'bounce_brass',
            x: cp.x,
            y: cp.y,
            speed: Math.abs(vn),
            wallIndex: i
          });
        }
      }
    }

    // 6. Circular pinball bumpers
    for (i = 0; i < hole.bumpers.length; i++) {
      var b = hole.bumpers[i];
      var bdx = state.x - b.x;
      var bdy = state.y - b.y;
      var bd = Math.hypot(bdx, bdy);
      var bMin = state.r + b.r;
      if (bd < bMin && bd > 1e-5) {
        var bnx = bdx / bd;
        var bny = bdy / bd;
        state.x = b.x + bnx * bMin;
        state.y = b.y + bny * bMin;
        var bvn = state.vx * bnx + state.vy * bny;
        if (bvn < 0) {
          var brest = b.restitution || BUMPER_BOUNCE;
          state.vx -= (1 + brest) * bvn * bnx;
          state.vy -= (1 + brest) * bvn * bny;
          var bs = Math.hypot(state.vx, state.vy);
          if (bs < 280) {
            state.vx += bnx * (280 - bs) * 0.7;
            state.vy += bny * (280 - bs) * 0.7;
          }
          if (bs > 840) {
            state.vx = (state.vx / bs) * 840;
            state.vy = (state.vy / bs) * 840;
          }
          events.push({
            type: 'bounce_bumper',
            x: b.x + bnx * b.r,
            y: b.y + bny * b.r,
            speed: Math.abs(bvn),
            bumperIndex: i
          });
        }
      }
    }

    // 7. Solid planet cores (bounce cleanly so ball never hits singularity!)
    for (i = 0; i < hole.planets.length; i++) {
      var pl = hole.planets[i];
      var ppos = getPlanetPos(pl, state.time);
      var pdx = state.x - ppos.x;
      var pdy = state.y - ppos.y;
      var pd = Math.hypot(pdx, pdy);
      var pMin = state.r + pl.r;
      if (pd < pMin && pd > 1e-5) {
        var pnx = pdx / pd;
        var pny = pdy / pd;
        state.x = ppos.x + pnx * pMin;
        state.y = ppos.y + pny * pMin;
        var pvn = state.vx * pnx + state.vy * pny;
        if (pvn < 0) {
          state.vx -= (1 + PLANET_BOUNCE) * pvn * pnx;
          state.vy -= (1 + PLANET_BOUNCE) * pvn * pny;
          if (Math.abs(pvn) > 20) {
            events.push({
              type: 'bounce_planet',
              x: ppos.x + pnx * pl.r,
              y: ppos.y + pny * pl.r,
              speed: Math.abs(pvn),
              planetId: pl.id
            });
          }
        }
      }
    }

    // 8. Golden boost gates
    for (i = 0; i < hole.boosts.length; i++) {
      var g = hole.boosts[i];
      if (!state.boostCooldowns[g.id] && isInsideBoostGate(state.x, state.y, state.r, g)) {
        var gSpeed = Math.max(Math.hypot(state.vx, state.vy), g.boostSpeed || 640);
        var gx = Math.cos(g.angle);
        var gy = Math.sin(g.angle);
        // Smooth blend keeps player aiming agency while firing strongly down the gate
        var nvx = state.vx * 0.28 + gx * gSpeed * 0.85;
        var nvy = state.vy * 0.28 + gy * gSpeed * 0.85;
        var nSpd = Math.hypot(nvx, nvy) || 1;
        var finalSpd = clamp(Math.max(nSpd, g.boostSpeed || 640), 0, 860);
        state.vx = (nvx / nSpd) * finalSpd;
        state.vy = (nvy / nSpd) * finalSpd;
        state.boostCooldowns[g.id] = 0.28;
        events.push({ type: 'boost', x: g.x, y: g.y, angle: g.angle, gateId: g.id });
      }
    }

    // 9. Linked wormhole portals
    if (state.wormholeCooldown <= 0) {
      for (i = 0; i < hole.wormholes.length; i++) {
        var wh = hole.wormholes[i];
        if (dist(state.x, state.y, wh.x, wh.y) < wh.r + 3) {
          var target = findPairedWormhole(hole, wh);
          if (target) {
            var curSpd = Math.max(140, Math.hypot(state.vx, state.vy));
            var fromX = state.x;
            var fromY = state.y;
            state.x = target.x;
            state.y = target.y;
            if (typeof target.exitAngle === 'number') {
              state.vx = Math.cos(target.exitAngle) * curSpd;
              state.vy = Math.sin(target.exitAngle) * curSpd;
            } else {
              var outAng = Math.atan2(state.vy, state.vx);
              state.vx = Math.cos(outAng) * curSpd;
              state.vy = Math.sin(outAng) * curSpd;
            }
            // Push slightly forward so exit looks crisp
            var dirNorm = Math.hypot(state.vx, state.vy) || 1;
            state.x += (state.vx / dirNorm) * (target.r * 0.35);
            state.y += (state.vy / dirNorm) * (target.r * 0.35);
            state.wormholeCooldown = 0.28;
            events.push({
              type: 'wormhole',
              fromX: fromX,
              fromY: fromY,
              toX: target.x,
              toY: target.y,
              color: wh.color || 'violet'
            });
            break;
          }
        }
      }
    }

    // 10. Starlight gems
    for (i = 0; i < hole.gems.length; i++) {
      if (!state.collectedGems[i]) {
        var gem = hole.gems[i];
        if (dist(state.x, state.y, gem.x, gem.y) < gem.r + state.r + 3) {
          state.collectedGems[i] = true;
          var count = 0;
          for (var gi = 0; gi < state.collectedGems.length; gi++) {
            if (state.collectedGems[gi]) count++;
          }
          events.push({ type: 'gem', x: gem.x, y: gem.y, index: i, totalCollected: count });
        }
      }
    }

    // 11. Crimson void hazards
    for (i = 0; i < hole.hazards.length; i++) {
      var hz = hole.hazards[i];
      var hitHz = false;
      if (hz.shape === 'bar') {
        var hcp = closestPointOnSegment(state.x, state.y, hz.x1, hz.y1, hz.x2, hz.y2);
        if (dist(state.x, state.y, hcp.x, hcp.y) < (hz.thickness || 20) * 0.5 + state.r - 4) {
          hitHz = true;
        }
      } else {
        if (dist(state.x, state.y, hz.x, hz.y) < hz.r + state.r - 4) {
          hitHz = true;
        }
      }
      if (hitHz) {
        state.hazard = true;
        events.push({ type: 'hazard', x: state.x, y: state.y });
        return events;
      }
    }

    // 12. Black-hole flag (cup) sink check
    var cupDist = dist(state.x, state.y, hole.cup.x, hole.cup.y);
    var postSpeed = Math.hypot(state.vx, state.vy);
    if (cupDist < hole.cup.r + 1 && postSpeed < 510) {
      state.sunk = true;
      events.push({ type: 'sink', x: hole.cup.x, y: hole.cup.y, speed: postSpeed });
      return events;
    }

    // 13. Rest / max-shot stop check
    if (postSpeed < STOP_SPEED && state.gravityIntensity < 0.55) {
      state.restTimer += dt;
    } else if (postSpeed < STOP_SPEED * 0.7) {
      state.restTimer += dt;
    } else {
      state.restTimer = Math.max(0, state.restTimer - dt * 2);
    }

    if (state.restTimer >= STOP_HOLD_TIME || state.shotTime >= MAX_SHOT_TIME) {
      state.vx = 0;
      state.vy = 0;
      state.stopped = true;
      events.push({ type: 'stop', x: state.x, y: state.y, timedOut: state.shotTime >= MAX_SHOT_TIME });
    }

    return events;
  }

  function previewTrajectory(hole, ballPos, launchVel, simTime, options) {
    var opts = options || {};
    var duration = opts.duration || 2.35;
    var sampleEvery = opts.sampleEvery || 0.058;
    var sim = createSimState(hole, ballPos, launchVel, simTime, null);
    var steps = Math.floor(duration / FIXED_DT);
    var sampleAccum = 0;
    var points = [];
    var portalJumps = [];
    var outcome = 'timeout';
    var hazardPoint = null;
    var sinkPoint = null;

    for (var s = 0; s < steps; s++) {
      var evs = stepSimulation(hole, sim, FIXED_DT);
      var jumped = false;
      for (var ei = 0; ei < evs.length; ei++) {
        var ev = evs[ei];
        if (ev.type === 'wormhole') {
          portalJumps.push({ fromX: ev.fromX, fromY: ev.fromY, toX: ev.toX, toY: ev.toY, color: ev.color });
          jumped = true;
        }
      }
      sampleAccum += FIXED_DT;
      if (sampleAccum >= sampleEvery || jumped) {
        sampleAccum = 0;
        points.push({
          x: sim.x,
          y: sim.y,
          grav: sim.gravityIntensity,
          polarity: sim.gravityPolarity,
          jumped: jumped
        });
      }
      if (sim.sunk) {
        outcome = 'sink';
        sinkPoint = { x: hole.cup.x, y: hole.cup.y };
        points.push({ x: hole.cup.x, y: hole.cup.y, grav: 0, polarity: 0, jumped: false, isCup: true });
        break;
      }
      if (sim.hazard) {
        outcome = 'hazard';
        hazardPoint = { x: sim.x, y: sim.y };
        points.push({ x: sim.x, y: sim.y, grav: 0, polarity: 0, jumped: false, isHazard: true });
        break;
      }
      if (sim.stopped) {
        outcome = 'stop';
        break;
      }
    }

    return {
      points: points,
      portalJumps: portalJumps,
      outcome: outcome,
      hazardPoint: hazardPoint,
      sinkPoint: sinkPoint
    };
  }

  function simulateShot(hole, ballPos, launchVel, simTime, maxSteps) {
    var limit = maxSteps || Math.ceil(MAX_SHOT_TIME / FIXED_DT) + 10;
    var sim = createSimState(hole, ballPos, launchVel, simTime || 0, null);
    var gemsHit = 0;
    var eventsSeen = {};
    for (var s = 0; s < limit; s++) {
      var evs = stepSimulation(hole, sim, FIXED_DT);
      for (var i = 0; i < evs.length; i++) {
        eventsSeen[evs[i].type] = (eventsSeen[evs[i].type] || 0) + 1;
        if (evs[i].type === 'gem') gemsHit++;
      }
      if (sim.sunk || sim.hazard || sim.stopped) break;
    }
    return {
      x: sim.x,
      y: sim.y,
      time: sim.time,
      shotTime: sim.shotTime,
      sunk: sim.sunk,
      hazard: sim.hazard,
      stopped: sim.stopped,
      gemsHit: gemsHit,
      eventsSeen: eventsSeen
    };
  }

  function getRating(strokes, par) {
    if (strokes === 1) return 'HOLE-IN-ONE!';
    var diff = strokes - par;
    if (diff <= -3) return 'ALBATROSS!';
    if (diff === -2) return 'EAGLE!';
    if (diff === -1) return 'BIRDIE!';
    if (diff === 0) return 'PAR';
    if (diff === 1) return 'BOGEY';
    if (diff === 2) return 'DOUBLE BOGEY';
    return '+' + diff;
  }

  function validateHole(hole) {
    var errors = [];
    var inBounds = function (x, y, pad) {
      return x - pad >= BOUNDS.left && x + pad <= BOUNDS.right && y - pad >= BOUNDS.top && y + pad <= BOUNDS.bottom;
    };
    if (!inBounds(hole.spawn.x, hole.spawn.y, BALL_R)) {
      errors.push('spawn out of bounds');
    }
    if (!inBounds(hole.cup.x, hole.cup.y, hole.cup.r)) {
      errors.push('cup out of bounds');
    }
    if (dist(hole.spawn.x, hole.spawn.y, hole.cup.x, hole.cup.y) < BALL_R + hole.cup.r + 60) {
      errors.push('spawn too close to cup');
    }

    var checkEntityClear = function (name, x, y, r, skipCup) {
      if (dist(hole.spawn.x, hole.spawn.y, x, y) < BALL_R + r + 8) {
        errors.push(name + ' overlaps spawn');
      }
      if (!skipCup && dist(hole.cup.x, hole.cup.y, x, y) < hole.cup.r + r + 8) {
        errors.push(name + ' overlaps cup');
      }
    };

    var i, j;
    for (i = 0; i < hole.planets.length; i++) {
      var p = hole.planets[i];
      var pos = getPlanetPos(p, 0);
      if (p.orbit) {
        for (var k = 0; k < 8; k++) {
          var op = getPlanetPos(p, k * 1.5);
          if (!inBounds(op.x, op.y, p.r)) errors.push('orbit planet ' + p.id + ' exits bounds');
          checkEntityClear('orbit planet ' + p.id, op.x, op.y, p.r);
        }
      } else {
        if (!inBounds(pos.x, pos.y, p.r)) errors.push('planet ' + p.id + ' out of bounds');
        checkEntityClear('planet ' + p.id, pos.x, pos.y, p.r);
      }
      for (j = i + 1; j < hole.planets.length; j++) {
        var p2 = hole.planets[j];
        if (!p.orbit && !p2.orbit) {
          if (dist(p.x, p.y, p2.x, p2.y) < p.r + p2.r + 16) {
            errors.push('planets overlap: ' + p.id + ' & ' + p2.id);
          }
        }
      }
    }

    for (i = 0; i < hole.walls.length; i++) {
      var w = hole.walls[i];
      var half = (w.thickness || 14) * 0.5;
      var sc = closestPointOnSegment(hole.spawn.x, hole.spawn.y, w.x1, w.y1, w.x2, w.y2);
      if (dist(hole.spawn.x, hole.spawn.y, sc.x, sc.y) < BALL_R + half + 8) {
        errors.push('wall ' + i + ' overlaps spawn');
      }
      var cc = closestPointOnSegment(hole.cup.x, hole.cup.y, w.x1, w.y1, w.x2, w.y2);
      if (dist(hole.cup.x, hole.cup.y, cc.x, cc.y) < hole.cup.r + half + 8) {
        errors.push('wall ' + i + ' overlaps cup');
      }
    }

    for (i = 0; i < hole.bumpers.length; i++) {
      var b = hole.bumpers[i];
      if (!inBounds(b.x, b.y, b.r)) errors.push('bumper ' + i + ' out of bounds');
      checkEntityClear('bumper ' + i, b.x, b.y, b.r);
    }

    for (i = 0; i < hole.hazards.length; i++) {
      var hz = hole.hazards[i];
      if (hz.shape === 'bar') {
        var hsh = closestPointOnSegment(hole.spawn.x, hole.spawn.y, hz.x1, hz.y1, hz.x2, hz.y2);
        var hch = closestPointOnSegment(hole.cup.x, hole.cup.y, hz.x1, hz.y1, hz.x2, hz.y2);
        var hh = (hz.thickness || 20) * 0.5;
        if (dist(hole.spawn.x, hole.spawn.y, hsh.x, hsh.y) < BALL_R + hh + 12) {
          errors.push('hazard bar ' + i + ' too close to spawn');
        }
        if (dist(hole.cup.x, hole.cup.y, hch.x, hch.y) < hole.cup.r + hh + 12) {
          errors.push('hazard bar ' + i + ' too close to cup');
        }
      } else {
        if (!inBounds(hz.x, hz.y, hz.r)) errors.push('hazard ' + i + ' out of bounds');
        checkEntityClear('hazard ' + i, hz.x, hz.y, hz.r + 6);
      }
    }

    // Wormhole pairing check
    var pairCounts = {};
    for (i = 0; i < hole.wormholes.length; i++) {
      var wh = hole.wormholes[i];
      if (!inBounds(wh.x, wh.y, wh.r)) errors.push('wormhole ' + wh.id + ' out of bounds');
      pairCounts[wh.pairId] = (pairCounts[wh.pairId] || 0) + 1;
      checkEntityClear('wormhole ' + wh.id, wh.x, wh.y, wh.r, false);
    }
    for (var pid in pairCounts) {
      if (Object.prototype.hasOwnProperty.call(pairCounts, pid) && pairCounts[pid] !== 2) {
        errors.push('wormhole pair ' + pid + ' has ' + pairCounts[pid] + ' portals (expected 2)');
      }
    }

    for (i = 0; i < hole.gems.length; i++) {
      var g = hole.gems[i];
      if (!inBounds(g.x, g.y, g.r)) errors.push('gem ' + i + ' out of bounds');
      for (j = 0; j < hole.planets.length; j++) {
        var pl = hole.planets[j];
        if (!pl.orbit && dist(g.x, g.y, pl.x, pl.y) < pl.r + g.r + 8) {
          errors.push('gem ' + i + ' inside planet ' + pl.id);
        }
      }
      for (j = 0; j < hole.hazards.length; j++) {
        var h2 = hole.hazards[j];
        if (h2.shape === 'bar') {
          var hp = closestPointOnSegment(g.x, g.y, h2.x1, h2.y1, h2.x2, h2.y2);
          if (dist(g.x, g.y, hp.x, hp.y) < (h2.thickness || 20) * 0.5 + g.r + 8) {
            errors.push('gem ' + i + ' inside hazard bar ' + j);
          }
        } else if (dist(g.x, g.y, h2.x, h2.y) < h2.r + g.r + 8) {
          errors.push('gem ' + i + ' inside hazard ' + j);
        }
      }
    }

    return { id: hole.id, name: hole.name, valid: errors.length === 0, errors: errors };
  }

  function validateAllHoles() {
    var results = [];
    for (var i = 0; i < HOLES.length; i++) {
      results.push(validateHole(HOLES[i]));
    }
    return results;
  }

  var AstralPuttCore = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    BOUNDS: BOUNDS,
    BALL_R: BALL_R,
    CUP_R: CUP_R,
    MAX_DRAG: MAX_DRAG,
    MIN_DRAG: MIN_DRAG,
    MAX_SPEED: MAX_SPEED,
    FIXED_DT: FIXED_DT,
    HOLES: HOLES,
    getPlanetPos: getPlanetPos,
    computeLaunchVelocity: computeLaunchVelocity,
    createSimState: createSimState,
    stepSimulation: stepSimulation,
    previewTrajectory: previewTrajectory,
    simulateShot: simulateShot,
    getRating: getRating,
    validateHole: validateHole,
    validateAllHoles: validateAllHoles
  };

  root.AstralPuttCore = AstralPuttCore;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AstralPuttCore;
  }

  /* =========================================================================
   *  Browser Client: Sound, Renderer, UI, Game Loop (Skipped in Headless JSC)
   * ========================================================================= */
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  var STORAGE_KEY = 'astral_putt_progress_v1';

  /* ---------- Procedural Web Audio Engine ---------- */
  function createSoundEngine() {
    var ctx = null;
    var muted = false;
    var gravOsc = null;
    var gravGain = null;
    var gravFilter = null;

    function ensureContext() {
      if (muted) return null;
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ctx = new AC();
        } catch (e) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        try {
          ctx.resume();
        } catch (e) {
          /* ignore */
        }
      }
      return ctx;
    }

    function ensureGravityHum(ac) {
      if (gravOsc) return;
      gravOsc = ac.createOscillator();
      gravFilter = ac.createBiquadFilter();
      gravGain = ac.createGain();
      gravOsc.type = 'triangle';
      gravOsc.frequency.value = 110;
      gravFilter.type = 'lowpass';
      gravFilter.frequency.value = 280;
      gravGain.gain.value = 0;
      gravOsc.connect(gravFilter);
      gravFilter.connect(gravGain);
      gravGain.connect(ac.destination);
      gravOsc.start();
    }

    function updateGravityHum(intensity, polarity) {
      if (!ctx || muted) {
        if (gravGain && ctx) {
          gravGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        }
        return;
      }
      if (intensity > 0.05) {
        ensureGravityHum(ctx);
        var targetGain = Math.min(0.085, intensity * 0.085);
        var baseFreq = polarity < 0 ? 225 + intensity * 120 : 92 + intensity * 68;
        gravOsc.frequency.setTargetAtTime(baseFreq, ctx.currentTime, 0.06);
        gravFilter.frequency.setTargetAtTime(polarity < 0 ? 780 : 340 + intensity * 260, ctx.currentTime, 0.07);
        gravGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.06);
      } else if (gravGain) {
        gravGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      }
    }

    function playPutt(power) {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      var p = clamp(power, 0.08, 1);

      // Warm wood/brass body thwack
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160 + p * 120, t);
      osc.frequency.exponentialRampToValueAtTime(62 + p * 22, t + 0.13);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18 + p * 0.2, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.16);

      // Crisp metallic brass click
      var len = Math.floor(ac.sampleRate * 0.045);
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.24));
      }
      var noise = ac.createBufferSource();
      noise.buffer = buf;
      var hp = ac.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1850 + p * 850;
      hp.Q.value = 2.4;
      var ng = ac.createGain();
      ng.gain.value = 0.08 + p * 0.09;
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(ac.destination);
      noise.start(t);
    }

    function playBounce(kind, speed) {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      var v = clamp(speed / 550, 0.1, 1);
      var osc = ac.createOscillator();
      var g = ac.createGain();

      if (kind === 'cushion' || kind === 'bumper') {
        osc.type = 'sine';
        var startF = kind === 'bumper' ? 520 + v * 200 : 310 + v * 150;
        osc.frequency.setValueAtTime(startF * 0.72, t);
        osc.frequency.exponentialRampToValueAtTime(startF * 1.45, t + 0.08);
        osc.frequency.exponentialRampToValueAtTime(startF, t + 0.22);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.08 + v * 0.14, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      } else if (kind === 'planet') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140 + v * 70, t);
        osc.frequency.exponentialRampToValueAtTime(86, t + 0.16);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.07 + v * 0.12, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      } else {
        // Musical antique brass ping
        osc.type = 'triangle';
        var freqs = [440, 523.25, 587.33, 659.25];
        var bf = freqs[Math.floor(Math.random() * freqs.length)];
        osc.frequency.setValueAtTime(bf, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.05 + v * 0.11, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      }

      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    }

    function playBoost() {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      var osc1 = ac.createOscillator();
      var osc2 = ac.createOscillator();
      var g = ac.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(220, t);
      osc1.frequency.exponentialRampToValueAtTime(660, t + 0.22);
      osc2.frequency.setValueAtTime(330, t);
      osc2.frequency.exponentialRampToValueAtTime(990, t + 0.22);
      var filt = ac.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(600, t);
      filt.frequency.exponentialRampToValueAtTime(2600, t + 0.2);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc1.connect(filt);
      osc2.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.36);
      osc2.stop(t + 0.36);
    }

    function playWormhole() {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      var freqs = [290, 435];
      for (var i = 0; i < freqs.length; i++) {
        var osc = ac.createOscillator();
        var g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i] * 1.4, t);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.45, t + 0.16);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 2.1, t + 0.42);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.46);
      }
    }

    function playGem(count) {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      var notes = [659.25, 830.61, 987.77, 1318.51];
      var f = notes[clamp((count || 1) - 1, 0, notes.length - 1)];
      var osc = ac.createOscillator();
      var ov = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sine';
      ov.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      ov.frequency.setValueAtTime(f * 2, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      ov.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      ov.start(t);
      osc.stop(t + 0.58);
      ov.stop(t + 0.58);
    }

    function playHazard() {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.38);
      var lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, t);
      lp.frequency.exponentialRampToValueAtTime(120, t + 0.38);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    }

    function playSink(isHoleInOne) {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      var notes = isHoleInOne
        ? [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98]
        : [523.25, 659.25, 783.99, 987.77, 1174.66];
      for (var i = 0; i < notes.length; i++) {
        var st = t + i * 0.068;
        var osc = ac.createOscillator();
        var g = ac.createGain();
        osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(notes[i], st);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.11, st + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.85);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(st);
        osc.stop(st + 0.9);
      }
    }

    function toggleMute() {
      muted = !muted;
      if (muted && gravGain && ctx) {
        gravGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      }
      return muted;
    }

    return {
      unlock: ensureContext,
      updateGravityHum: updateGravityHum,
      playPutt: playPutt,
      playBounce: playBounce,
      playBoost: playBoost,
      playWormhole: playWormhole,
      playGem: playGem,
      playHazard: playHazard,
      playSink: playSink,
      toggleMute: toggleMute,
      isMuted: function () { return muted; }
    };
  }

  /* ---------- Progress Persistence ---------- */
  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {
      /* ignore */
    }
    return { holes: {}, muted: false };
  }

  function saveProgress(prog) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
    } catch (e) {
      /* ignore */
    }
  }

  /* ---------- Visual Backdrop Cache ---------- */
  function buildNebulaCanvas() {
    var c = document.createElement('canvas');
    c.width = WORLD_W;
    c.height = WORLD_H;
    var g = c.getContext('2d');

    var base = g.createLinearGradient(0, 0, WORLD_W, WORLD_H);
    base.addColorStop(0, '#070b1a');
    base.addColorStop(0.5, '#0e142f');
    base.addColorStop(1, '#141836');
    g.fillStyle = base;
    g.fillRect(0, 0, WORLD_W, WORLD_H);

    // Layered nebula gas clouds
    var clouds = [
      { x: 260, y: 200, r: 340, c0: 'rgba(56, 189, 248, 0.11)', c1: 'rgba(56, 189, 248, 0)' },
      { x: 980, y: 520, r: 390, c0: 'rgba(139, 92, 246, 0.14)', c1: 'rgba(139, 92, 246, 0)' },
      { x: 640, y: 340, r: 420, c0: 'rgba(16, 185, 129, 0.08)', c1: 'rgba(16, 185, 129, 0)' },
      { x: 1060, y: 160, r: 280, c0: 'rgba(244, 198, 120, 0.07)', c1: 'rgba(244, 198, 120, 0)' },
      { x: 190, y: 560, r: 300, c0: 'rgba(99, 102, 241, 0.12)', c1: 'rgba(99, 102, 241, 0)' }
    ];
    for (var i = 0; i < clouds.length; i++) {
      var cl = clouds[i];
      var rg = g.createRadialGradient(cl.x, cl.y, 12, cl.x, cl.y, cl.r);
      rg.addColorStop(0, cl.c0);
      rg.addColorStop(1, cl.c1);
      g.fillStyle = rg;
      g.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // Subtle antique brass astrolabe geometry
    g.save();
    g.translate(WORLD_W * 0.5, (BOUNDS.top + BOUNDS.bottom) * 0.5);
    g.strokeStyle = 'rgba(217, 180, 110, 0.055)';
    g.lineWidth = 1;
    var radii = [120, 220, 320, 440, 560];
    for (var r = 0; r < radii.length; r++) {
      g.beginPath();
      g.arc(0, 0, radii[r], 0, Math.PI * 2);
      g.stroke();
    }
    // Delicate cross meridians
    g.setLineDash([4, 10]);
    g.beginPath();
    g.moveTo(-620, 0);
    g.lineTo(620, 0);
    g.moveTo(0, -340);
    g.lineTo(0, 340);
    g.stroke();
    g.setLineDash([]);
    // Fine degree ticks on outer astrolabe circle
    g.strokeStyle = 'rgba(244, 220, 165, 0.075)';
    for (var d = 0; d < 72; d++) {
      var a = (d / 72) * Math.PI * 2;
      var inner = d % 6 === 0 ? 308 : 315;
      g.beginPath();
      g.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      g.lineTo(Math.cos(a) * 324, Math.sin(a) * 324);
      g.stroke();
    }
    g.restore();

    // Subtle constellation lines
    g.strokeStyle = 'rgba(186, 230, 253, 0.055)';
    g.lineWidth = 1;
    var consts = [
      [[90, 130], [165, 175], [235, 145], [295, 210]],
      [[980, 120], [1055, 155], [1120, 118], [1190, 168]],
      [[1020, 560], [1095, 590], [1170, 535]]
    ];
    for (var ci = 0; ci < consts.length; ci++) {
      g.beginPath();
      for (var pi = 0; pi < consts[ci].length; pi++) {
        if (pi === 0) g.moveTo(consts[ci][pi][0], consts[ci][pi][1]);
        else g.lineTo(consts[ci][pi][0], consts[ci][pi][1]);
      }
      g.stroke();
    }

    return c;
  }

  function buildStars() {
    var list = [];
    var colors = ['#ffffff', '#e0f2fe', '#fef3c7', '#e9d5ff', '#a7f3d0'];
    for (var i = 0; i < 165; i++) {
      list.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 0.55 + Math.pow(Math.random(), 2.2) * 1.9,
        baseA: 0.25 + Math.random() * 0.65,
        speed: 0.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        depth: 0.2 + Math.random() * 0.8,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
    return list;
  }

  /* ---------- Main Game Controller ---------- */
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  var sound = createSoundEngine();
  var progress = loadProgress();
  if (progress.muted) sound.toggleMute();

  var nebulaCanvas = buildNebulaCanvas();
  var stars = buildStars();

  // DOM References
  var hud = document.getElementById('hud');
  var hudHoleNum = document.getElementById('hudHoleNum');
  var hudHoleName = document.getElementById('hudHoleName');
  var hudPar = document.getElementById('hudPar');
  var hudStrokes = document.getElementById('hudStrokes');
  var hudStars = document.getElementById('hudStars');
  var toastEl = document.getElementById('toast');
  var hintBar = document.getElementById('hintBar');
  var tutorialBanner = document.getElementById('tutorialBanner');
  var tutorialBadge = document.getElementById('tutorialBadge');
  var tutorialText = document.getElementById('tutorialText');

  var titleOverlay = document.getElementById('titleOverlay');
  var btnPlay = document.getElementById('btnPlay');
  var btnTitleCourses = document.getElementById('btnTitleCourses');
  var titleProgress = document.getElementById('titleProgress');

  var holeClearOverlay = document.getElementById('holeClearOverlay');
  var clearRating = document.getElementById('clearRating');
  var clearHoleTitle = document.getElementById('clearHoleTitle');
  var clearStars = document.getElementById('clearStars');
  var clearStrokes = document.getElementById('clearStrokes');
  var clearPar = document.getElementById('clearPar');
  var clearBest = document.getElementById('clearBest');
  var clearNewBest = document.getElementById('clearNewBest');
  var btnClearReplay = document.getElementById('btnClearReplay');
  var btnClearNext = document.getElementById('btnClearNext');

  var courseCompleteOverlay = document.getElementById('courseCompleteOverlay');
  var finaleRank = document.getElementById('finaleRank');
  var finaleStrokes = document.getElementById('finaleStrokes');
  var finalePar = document.getElementById('finalePar');
  var finaleStars = document.getElementById('finaleStars');
  var finaleDelta = document.getElementById('finaleDelta');
  var btnFinaleCourses = document.getElementById('btnFinaleCourses');
  var btnFinaleReplay = document.getElementById('btnFinaleReplay');

  var coursesOverlay = document.getElementById('coursesOverlay');
  var courseGrid = document.getElementById('courseGrid');
  var drawerSummary = document.getElementById('drawerSummary');

  var btnCourses = document.getElementById('btnCourses');
  var btnCloseCourses = document.getElementById('btnCloseCourses');
  var btnTutorial = document.getElementById('btnTutorial');
  var btnReset = document.getElementById('btnReset');
  var btnMute = document.getElementById('btnMute');
  var btnSkipTutorial = document.getElementById('btnSkipTutorial');

  // Viewport transform cache
  var view = { w: 1280, h: 720, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

  // Game state
  var mode = 'title'; // 'title' | 'aiming' | 'moving' | 'sinking' | 'cleared' | 'finale'
  var holeIndex = 0;
  var currentHole = HOLES[0];
  var simTime = 0;
  var animTime = 0;
  var strokes = 0;
  var ball = { x: currentHole.spawn.x, y: currentHole.spawn.y, vx: 0, vy: 0 };
  var lastRestPos = { x: currentHole.spawn.x, y: currentHole.spawn.y };
  var activeSim = null;
  var collectedGems = [false, false, false];
  var tutorialSkipped = false;
  var hasTakenShotOnHole = false;
  var respawnFlash = 0;
  var sinkAnim = 0;
  var sinkStartPos = { x: 0, y: 0 };
  var sessionHoleStrokes = {};
  var pointerWorld = { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
  var drag = { active: false, pointerId: null, start: null, current: null, preview: null, launch: null };
  var trail = [];
  var particles = [];
  var ripples = [];
  var hitFlashes = { walls: {}, bumpers: {}, boosts: {}, planets: {} };
  var toastTimer = 0;
  var screenShake = 0;
  var simAccum = 0;
  var lastFrameTs = 0;

  var PLANET_THEMES = {
    emerald: {
      core: '#10b981',
      mid: '#047857',
      dark: '#062c29',
      hi: '#a7f3d0',
      band: 'rgba(110, 231, 183, 0.34)',
      ring: 'rgba(52, 211, 153, 0.42)',
      glow: 'rgba(52, 211, 153, 0.25)'
    },
    cyan: {
      core: '#22d3ee',
      mid: '#0e7490',
      dark: '#08263a',
      hi: '#cffafe',
      band: 'rgba(165, 243, 252, 0.32)',
      ring: 'rgba(103, 232, 249, 0.45)',
      glow: 'rgba(56, 189, 248, 0.26)'
    },
    amber: {
      core: '#f59e0b',
      mid: '#b45309',
      dark: '#3b1c08',
      hi: '#fef3c7',
      band: 'rgba(253, 230, 138, 0.36)',
      ring: 'rgba(251, 191, 36, 0.46)',
      glow: 'rgba(251, 191, 36, 0.26)'
    },
    rose: {
      core: '#f472b6',
      mid: '#be185d',
      dark: '#3d0e28',
      hi: '#fce7f3',
      band: 'rgba(251, 207, 232, 0.34)',
      ring: 'rgba(244, 114, 182, 0.44)',
      glow: 'rgba(244, 114, 182, 0.25)'
    },
    dwarf: {
      core: '#f0f9ff',
      mid: '#bae6fd',
      dark: '#38bdf8',
      hi: '#ffffff',
      band: 'rgba(255, 255, 255, 0.5)',
      ring: 'rgba(224, 242, 254, 0.65)',
      glow: 'rgba(224, 242, 254, 0.42)'
    }
  };

  var WORMHOLE_COLORS = {
    violet: { main: '#c084fc', deep: '#4c1d95', hi: '#f5d0fe', glow: 'rgba(192, 132, 252, 0.4)' },
    aqua: { main: '#2dd4bf', deep: '#115e59', hi: '#fef08a', glow: 'rgba(45, 212, 191, 0.4)' }
  };

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(vw * dpr));
    canvas.height = Math.max(1, Math.floor(vh * dpr));
    var scale = Math.min(vw / WORLD_W, vh / WORLD_H);
    view.w = vw;
    view.h = vh;
    view.dpr = dpr;
    view.scale = scale;
    view.offsetX = (vw - WORLD_W * scale) * 0.5;
    view.offsetY = (vh - WORLD_H * scale) * 0.5;
  }

  function clientToWorld(cx, cy) {
    return {
      x: (cx - view.offsetX) / view.scale,
      y: (cy - view.offsetY) / view.scale
    };
  }

  function showToast(msg, isGold) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('gold', Boolean(isGold));
    toastEl.classList.remove('hidden');
    toastTimer = 1.65;
  }

  function spawnParticles(x, y, count, color, speedMin, speedMax, lifeMin, lifeMax, size) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var s = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: lifeMin + Math.random() * (lifeMax - lifeMin),
        maxLife: lifeMax,
        r: (size || 2.8) * (0.55 + Math.random() * 0.9),
        color: color
      });
    }
  }

  function spawnRipple(x, y, color, maxR, duration) {
    ripples.push({ x: x, y: y, r: 8, maxR: maxR || 55, life: duration || 0.48, maxLife: duration || 0.48, color: color });
  }

  function spawnConfettiRing(x, y, isAce) {
    var cols = isAce
      ? ['#fff9db', '#fde047', '#67e8f9', '#34d399', '#f472b6']
      : ['#fef08a', '#f4dca5', '#67e8f9', '#34d399'];
    var n = isAce ? 62 : 42;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      var s = 120 + Math.random() * (isAce ? 260 : 190);
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.75 + Math.random() * 0.65,
        maxLife: 1.4,
        r: 2.5 + Math.random() * 3.8,
        color: cols[i % cols.length]
      });
    }
    spawnRipple(x, y, '#fef08a', isAce ? 135 : 95, 0.75);
    spawnRipple(x, y, '#67e8f9', isAce ? 95 : 65, 0.55);
  }

  function updateHud() {
    hudHoleNum.textContent = 'HOLE ' + currentHole.id + '/' + HOLES.length;
    hudHoleName.textContent = currentHole.name;
    hudPar.textContent = String(currentHole.par);
    hudStrokes.textContent = String(strokes);

    hudStars.innerHTML = '';
    for (var i = 0; i < currentHole.gems.length; i++) {
      var pip = document.createElement('span');
      pip.className = 'star-pip' + (collectedGems[i] ? ' earned' : '');
      hudStars.appendChild(pip);
    }

    btnMute.classList.toggle('muted', sound.isMuted());
    updateTutorialBanner();
  }

  function updateTutorialBanner() {
    var show =
      (mode === 'aiming' || mode === 'moving') &&
      !tutorialSkipped &&
      Boolean(currentHole.tutorial);
    if (show) {
      tutorialBadge.textContent = currentHole.tutorial.step;
      tutorialText.textContent = currentHole.tutorial.text;
      tutorialBanner.classList.remove('hidden');
      hintBar.classList.add('hidden');
    } else {
      tutorialBanner.classList.add('hidden');
      if (mode === 'aiming' || mode === 'moving') {
        hintBar.classList.remove('hidden');
      } else {
        hintBar.classList.add('hidden');
      }
    }
  }

  function loadHole(index, options) {
    var opts = options || {};
    holeIndex = clamp(index, 0, HOLES.length - 1);
    currentHole = HOLES[holeIndex];
    strokes = 0;
    ball = { x: currentHole.spawn.x, y: currentHole.spawn.y, vx: 0, vy: 0 };
    lastRestPos = { x: currentHole.spawn.x, y: currentHole.spawn.y };
    activeSim = null;
    collectedGems = currentHole.gems.map(function () { return false; });
    hasTakenShotOnHole = false;
    respawnFlash = 0.4;
    sinkAnim = 0;
    drag.active = false;
    drag.start = null;
    drag.current = null;
    drag.preview = null;
    drag.launch = null;
    trail = [];
    particles = [];
    ripples = [];
    hitFlashes = { walls: {}, bumpers: {}, boosts: {}, planets: {} };
    sound.updateGravityHum(0, 0);

    if (!opts.keepMode) {
      mode = 'aiming';
      hud.classList.remove('hidden');
      titleOverlay.classList.add('hidden');
      holeClearOverlay.classList.add('hidden');
      courseCompleteOverlay.classList.add('hidden');
      coursesOverlay.classList.add('hidden');
    }
    updateHud();
  }

  function getProgressTotals() {
    var completed = 0;
    var totalStars = 0;
    var totalStrokes = 0;
    var totalPar = 0;
    for (var i = 0; i < HOLES.length; i++) {
      var h = HOLES[i];
      totalPar += h.par;
      var rec = progress.holes[h.id];
      if (rec && rec.completed) {
        completed++;
        totalStars += rec.bestStars || 0;
        totalStrokes += rec.bestStrokes || h.par;
      }
    }
    return { completed: completed, totalStars: totalStars, totalStrokes: totalStrokes, totalPar: totalPar };
  }

  function updateTitleProgress() {
    var totals = getProgressTotals();
    if (totals.completed > 0) {
      btnTitleCourses.classList.remove('hidden');
      titleProgress.textContent = totals.completed + '/12 Cleared · ' + totals.totalStars + '/36 Starlight Gems';
      titleProgress.classList.remove('hidden');
    } else {
      btnTitleCourses.classList.add('hidden');
      titleProgress.classList.add('hidden');
    }
  }

  function renderCourseDrawer() {
    courseGrid.innerHTML = '';
    var totals = getProgressTotals();
    drawerSummary.textContent = totals.completed + '/12 Cleared · ' + totals.totalStars + '/36 ★';

    for (var i = 0; i < HOLES.length; i++) {
      (function (idx) {
        var h = HOLES[idx];
        var rec = progress.holes[h.id] || {};
        var tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'course-tile' +
          (idx === holeIndex ? ' active' : '') +
          (rec.completed ? ' cleared' : '');

        var top = document.createElement('div');
        top.className = 'tile-top';
        var num = document.createElement('span');
        num.className = 'tile-num';
        num.textContent = 'HOLE ' + h.id;
        var par = document.createElement('span');
        par.className = 'tile-par';
        par.textContent = 'PAR ' + h.par;
        top.appendChild(num);
        top.appendChild(par);

        var name = document.createElement('div');
        name.className = 'tile-name';
        name.textContent = h.name;

        var bottom = document.createElement('div');
        bottom.className = 'tile-bottom';
        var stars = document.createElement('div');
        stars.className = 'tile-stars';
        for (var s = 0; s < h.gems.length; s++) {
          var pip = document.createElement('span');
          pip.className = 'star-pip' + (s < (rec.bestStars || 0) ? ' earned' : '');
          stars.appendChild(pip);
        }
        var rightTag = document.createElement('span');
        if (rec.completed) {
          rightTag.className = 'tile-best';
          rightTag.textContent = 'BEST ' + rec.bestStrokes;
        } else if (h.tutorial) {
          rightTag.className = 'tile-tutorial-tag';
          rightTag.textContent = 'GUIDE';
        }
        bottom.appendChild(stars);
        bottom.appendChild(rightTag);

        tile.appendChild(top);
        tile.appendChild(name);
        tile.appendChild(bottom);

        tile.addEventListener('click', function () {
          sound.unlock();
          loadHole(idx);
        });
        courseGrid.appendChild(tile);
      })(i);
    }
  }

  function finishHole() {
    mode = 'cleared';
    sound.updateGravityHum(0, 0);
    var starsEarned = 0;
    for (var i = 0; i < collectedGems.length; i++) {
      if (collectedGems[i]) starsEarned++;
    }
    sessionHoleStrokes[currentHole.id] = strokes;

    var prev = progress.holes[currentHole.id];
    var isNewBest = false;
    var bestStrokes = strokes;
    var bestStars = starsEarned;
    if (!prev || !prev.completed) {
      isNewBest = true;
    } else {
      if (strokes < prev.bestStrokes) {
        isNewBest = true;
      } else {
        bestStrokes = prev.bestStrokes;
      }
      if (starsEarned > (prev.bestStars || 0)) {
        isNewBest = true;
      } else {
        bestStars = prev.bestStars || 0;
      }
    }
    progress.holes[currentHole.id] = {
      completed: true,
      bestStrokes: bestStrokes,
      bestStars: bestStars
    };
    saveProgress(progress);

    clearRating.textContent = getRating(strokes, currentHole.par);
    clearHoleTitle.textContent = 'Hole ' + currentHole.id + ' · ' + currentHole.name;
    clearStrokes.textContent = String(strokes);
    clearPar.textContent = String(currentHole.par);
    clearBest.textContent = String(bestStrokes);
    clearNewBest.classList.toggle('hidden', !isNewBest);

    clearStars.innerHTML = '';
    for (var s = 0; s < currentHole.gems.length; s++) {
      var pip = document.createElement('span');
      pip.className = 'star-pip' + (collectedGems[s] ? ' earned' : '');
      clearStars.appendChild(pip);
    }

    btnClearNext.textContent = holeIndex === HOLES.length - 1 ? 'Finale' : 'Next Hole';
    holeClearOverlay.classList.remove('hidden');
    updateHud();
  }

  function showFinale() {
    mode = 'finale';
    holeClearOverlay.classList.add('hidden');
    var totals = getProgressTotals();
    var runStrokes = 0;
    var allSessionComplete = true;
    for (var i = 0; i < HOLES.length; i++) {
      var sid = HOLES[i].id;
      if (typeof sessionHoleStrokes[sid] === 'number') {
        runStrokes += sessionHoleStrokes[sid];
      } else {
        allSessionComplete = false;
      }
    }
    var displayStrokes = allSessionComplete ? runStrokes : totals.totalStrokes;
    var delta = displayStrokes - totals.totalPar;

    var rank = 'CELESTIAL VOYAGER';
    if (totals.totalStars >= 32 && delta <= -4) rank = 'ASTRAL GRANDMASTER';
    else if (totals.totalStars >= 24 || delta <= 0) rank = 'NEBULA ACE';
    else if (delta <= 6) rank = 'STARLIGHT PRO';

    finaleRank.textContent = rank;
    finaleStrokes.textContent = String(displayStrokes);
    finalePar.textContent = String(totals.totalPar);
    finaleStars.textContent = totals.totalStars + '/36';
    finaleDelta.textContent = delta === 0
      ? 'Even Par Across the Orrery'
      : (delta < 0 ? delta + ' Under Par!' : '+' + delta + ' Over Par');

    courseCompleteOverlay.classList.remove('hidden');
    spawnConfettiRing(WORLD_W * 0.5, WORLD_H * 0.48, true);
  }

  /* ---------- Event Handling ---------- */
  function refreshPreview() {
    if (!drag.active || !drag.start || !drag.current) return;
    var launch = computeLaunchVelocity(drag.start, drag.current);
    drag.launch = launch;
    if (launch.cancelled) {
      drag.preview = null;
      return;
    }
    drag.preview = previewTrajectory(currentHole, { x: ball.x, y: ball.y }, launch, simTime, {
      duration: 2.75,
      sampleEvery: 0.062
    });
  }

  function handlePointerDown(e) {
    sound.unlock();
    if (mode !== 'aiming') return;
    if (e.button === 2) {
      drag.active = false;
      drag.preview = null;
      return;
    }
    if (!coursesOverlay.classList.contains('hidden')) return;
    var wp = clientToWorld(e.clientX, e.clientY);
    pointerWorld = wp;
    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.start = { x: wp.x, y: wp.y };
    drag.current = { x: wp.x, y: wp.y };
    drag.launch = null;
    drag.preview = null;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
  }

  function handlePointerMove(e) {
    var wp = clientToWorld(e.clientX, e.clientY);
    pointerWorld = wp;
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    drag.current = { x: wp.x, y: wp.y };
    refreshPreview();
  }

  function handlePointerUp(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    var wp = clientToWorld(e.clientX, e.clientY);
    drag.current = { x: wp.x, y: wp.y };
    var launch = computeLaunchVelocity(drag.start, drag.current);
    drag.active = false;
    drag.preview = null;
    drag.launch = null;

    if (mode !== 'aiming' || launch.cancelled) return;

    // Launch!
    strokes += 1;
    hasTakenShotOnHole = true;
    lastRestPos = { x: ball.x, y: ball.y };
    activeSim = createSimState(currentHole, ball, launch, simTime, collectedGems);
    trail = [{ x: ball.x, y: ball.y, grav: 0, polarity: 0 }];
    mode = 'moving';
    sound.playPutt(launch.power);
    spawnParticles(ball.x, ball.y, 12, '#fef3c7', 40, 140, 0.25, 0.5, 2.5);
    spawnRipple(ball.x, ball.y, '#f4dca5', 42, 0.35);
    updateHud();
  }

  function handleKeyDown(e) {
    if (e.key === 'm' || e.key === 'M') {
      var m = sound.toggleMute();
      progress.muted = m;
      saveProgress(progress);
      updateHud();
      showToast(m ? 'AUDIO MUTED' : 'AUDIO ON', true);
      return;
    }
    if (e.key === 'Escape') {
      if (!coursesOverlay.classList.contains('hidden')) {
        coursesOverlay.classList.add('hidden');
        return;
      }
      if (drag.active) {
        drag.active = false;
        drag.preview = null;
        drag.launch = null;
        showToast('SHOT CANCELLED', true);
      }
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      if (mode === 'aiming' || mode === 'moving' || mode === 'cleared') {
        sound.unlock();
        loadHole(holeIndex);
      }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (mode === 'title') {
        e.preventDefault();
        sound.unlock();
        loadHole(0);
      } else if (mode === 'cleared') {
        e.preventDefault();
        if (holeIndex === HOLES.length - 1) showFinale();
        else loadHole(holeIndex + 1);
      }
    }
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('pointercancel', handlePointerUp);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('resize', resizeCanvas);

  btnPlay.addEventListener('click', function () {
    sound.unlock();
    tutorialSkipped = false;
    loadHole(0);
  });
  btnTitleCourses.addEventListener('click', function () {
    sound.unlock();
    renderCourseDrawer();
    coursesOverlay.classList.remove('hidden');
  });
  btnCourses.addEventListener('click', function () {
    sound.unlock();
    renderCourseDrawer();
    coursesOverlay.classList.remove('hidden');
  });
  btnCloseCourses.addEventListener('click', function () {
    coursesOverlay.classList.add('hidden');
  });
  coursesOverlay.addEventListener('click', function (e) {
    if (e.target === coursesOverlay) coursesOverlay.classList.add('hidden');
  });
  btnReset.addEventListener('click', function () {
    sound.unlock();
    loadHole(holeIndex);
  });
  btnMute.addEventListener('click', function () {
    var m = sound.toggleMute();
    progress.muted = m;
    saveProgress(progress);
    updateHud();
  });
  btnTutorial.addEventListener('click', function () {
    sound.unlock();
    tutorialSkipped = false;
    if (holeIndex <= 2) {
      hasTakenShotOnHole = false;
      updateTutorialBanner();
      showToast('TUTORIAL ACTIVE', true);
    } else {
      loadHole(0);
      showToast('TUTORIAL · HOLE 1', true);
    }
  });
  btnSkipTutorial.addEventListener('click', function () {
    tutorialSkipped = true;
    updateTutorialBanner();
  });
  btnClearReplay.addEventListener('click', function () {
    sound.unlock();
    loadHole(holeIndex);
  });
  btnClearNext.addEventListener('click', function () {
    sound.unlock();
    if (holeIndex === HOLES.length - 1) showFinale();
    else loadHole(holeIndex + 1);
  });
  btnFinaleCourses.addEventListener('click', function () {
    courseCompleteOverlay.classList.add('hidden');
    renderCourseDrawer();
    coursesOverlay.classList.remove('hidden');
  });
  btnFinaleReplay.addEventListener('click', function () {
    sound.unlock();
    sessionHoleStrokes = {};
    loadHole(0);
  });

  /* ---------- Simulation Update ---------- */
  function handleSimEvents(events) {
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.type === 'bounce_brass') {
        sound.playBounce('brass', ev.speed);
        spawnParticles(ev.x, ev.y, 7, '#f4dca5', 45, 165, 0.2, 0.42, 2.2);
        if (typeof ev.wallIndex === 'number') hitFlashes.walls[ev.wallIndex] = 1;
        screenShake = Math.max(screenShake, clamp(ev.speed / 280, 0, 3));
      } else if (ev.type === 'bounce_cushion') {
        sound.playBounce('cushion', ev.speed);
        spawnParticles(ev.x, ev.y, 12, '#67e8f9', 65, 220, 0.22, 0.5, 2.6);
        spawnRipple(ev.x, ev.y, '#2dd4bf', 48, 0.36);
        if (typeof ev.wallIndex === 'number') hitFlashes.walls[ev.wallIndex] = 1;
        screenShake = Math.max(screenShake, 4.2);
      } else if (ev.type === 'bounce_bumper') {
        sound.playBounce('bumper', ev.speed);
        spawnParticles(ev.x, ev.y, 15, '#fde047', 75, 250, 0.25, 0.55, 2.8);
        spawnRipple(ev.x, ev.y, '#fb7185', 56, 0.4);
        if (typeof ev.bumperIndex === 'number') hitFlashes.bumpers[ev.bumperIndex] = 1;
        screenShake = Math.max(screenShake, 5);
      } else if (ev.type === 'bounce_planet') {
        sound.playBounce('planet', ev.speed);
        spawnParticles(ev.x, ev.y, 10, '#a7f3d0', 40, 150, 0.24, 0.48, 2.4);
        if (ev.planetId) hitFlashes.planets[ev.planetId] = 1;
        screenShake = Math.max(screenShake, 3);
      } else if (ev.type === 'boost') {
        sound.playBoost();
        spawnParticles(ev.x, ev.y, 18, '#fde68a', 90, 290, 0.25, 0.55, 3);
        spawnRipple(ev.x, ev.y, '#f59e0b', 62, 0.42);
        hitFlashes.boosts[ev.gateId] = 1;
        screenShake = Math.max(screenShake, 4);
      } else if (ev.type === 'wormhole') {
        sound.playWormhole();
        var wc = (WORMHOLE_COLORS[ev.color] || WORMHOLE_COLORS.violet).main;
        spawnParticles(ev.fromX, ev.fromY, 18, wc, 40, 180, 0.3, 0.6, 2.8);
        spawnParticles(ev.toX, ev.toY, 22, '#ffffff', 60, 220, 0.3, 0.65, 2.6);
        spawnRipple(ev.fromX, ev.fromY, wc, 58, 0.42);
        spawnRipple(ev.toX, ev.toY, wc, 66, 0.48);
        // Break trail segment cleanly on teleport
        trail.push({ breakSegment: true });
      } else if (ev.type === 'gem') {
        collectedGems[ev.index] = true;
        sound.playGem(ev.totalCollected);
        spawnParticles(ev.x, ev.y, 18, '#fde047', 65, 210, 0.35, 0.72, 3.2);
        spawnParticles(ev.x, ev.y, 8, '#67e8f9', 50, 150, 0.25, 0.55, 2.4);
        spawnRipple(ev.x, ev.y, '#fef08a', 52, 0.45);
        updateHud();
      } else if (ev.type === 'hazard') {
        sound.playHazard();
        spawnParticles(ev.x, ev.y, 26, '#fb7185', 50, 230, 0.35, 0.75, 3.2);
        spawnRipple(ev.x, ev.y, '#f43f5e', 75, 0.5);
        screenShake = 7.5;
        // +1 stroke penalty & instant clean respawn at last resting spot!
        strokes += 1;
        showToast('+1 VOID HAZARD', false);
        ball.x = lastRestPos.x;
        ball.y = lastRestPos.y;
        ball.vx = 0;
        ball.vy = 0;
        activeSim = null;
        trail = [];
        respawnFlash = 0.65;
        mode = 'aiming';
        sound.updateGravityHum(0, 0);
        updateHud();
      } else if (ev.type === 'sink') {
        var isAce = strokes === 1;
        sound.playSink(isAce);
        sound.updateGravityHum(0, 0);
        sinkStartPos = { x: ball.x, y: ball.y };
        sinkAnim = 0;
        mode = 'sinking';
        activeSim = null;
        spawnConfettiRing(ev.x, ev.y, isAce);
        screenShake = isAce ? 6.5 : 3.5;
      } else if (ev.type === 'stop') {
        ball.x = activeSim.x;
        ball.y = activeSim.y;
        ball.vx = 0;
        ball.vy = 0;
        lastRestPos = { x: ball.x, y: ball.y };
        activeSim = null;
        mode = 'aiming';
        sound.updateGravityHum(0, 0);
      }
    }
  }

  function update(dt) {
    animTime += dt;

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) {
        toastEl.classList.add('hidden');
      }
    }
    if (screenShake > 0) {
      screenShake = Math.max(0, screenShake - dt * 22);
    }
    if (respawnFlash > 0) {
      respawnFlash = Math.max(0, respawnFlash - dt);
    }

    // Decay hit flashes
    var dictKey, k;
    var flashGroups = [hitFlashes.walls, hitFlashes.bumpers, hitFlashes.boosts, hitFlashes.planets];
    for (var fi = 0; fi < flashGroups.length; fi++) {
      dictKey = flashGroups[fi];
      for (k in dictKey) {
        if (Object.prototype.hasOwnProperty.call(dictKey, k)) {
          dictKey[k] -= dt * 3.8;
          if (dictKey[k] <= 0) delete dictKey[k];
        }
      }
    }

    // Update particles & ripples
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-2.4 * dt);
        p.vy *= Math.exp(-2.4 * dt);
      }
    }
    for (i = ripples.length - 1; i >= 0; i--) {
      var rp = ripples[i];
      rp.life -= dt;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
      } else {
        var t = 1 - rp.life / rp.maxLife;
        rp.r = 8 + (rp.maxR - 8) * (1 - Math.pow(1 - t, 3));
      }
    }

    // Ambient cosmic motion
    if (mode === 'title' || mode === 'aiming' || mode === 'cleared' || mode === 'finale') {
      simTime += dt;
      if (mode === 'aiming' && drag.active) {
        refreshPreview();
      }
      if (mode === 'aiming' && trail.length > 0) {
        trail.shift();
        if (trail.length > 0) trail.shift();
      }
    } else if (mode === 'moving' && activeSim) {
      simAccum += Math.min(dt, 0.05);
      while (simAccum >= FIXED_DT && mode === 'moving' && activeSim) {
        simAccum -= FIXED_DT;
        var evs = stepSimulation(currentHole, activeSim, FIXED_DT);
        simTime = activeSim.time;
        ball.x = activeSim.x;
        ball.y = activeSim.y;
        ball.vx = activeSim.vx;
        ball.vy = activeSim.vy;
        sound.updateGravityHum(activeSim.gravityIntensity, activeSim.gravityPolarity);
        handleSimEvents(evs);
      }
      if (mode === 'moving') {
        trail.push({
          x: ball.x,
          y: ball.y,
          grav: activeSim ? activeSim.gravityIntensity : 0,
          polarity: activeSim ? activeSim.gravityPolarity : 0
        });
        if (trail.length > 36) trail.shift();
      }
    } else if (mode === 'sinking') {
      sinkAnim += dt;
      var st = clamp(sinkAnim / 0.65, 0, 1);
      var ease = 1 - Math.pow(1 - st, 2.4);
      var swirl = (1 - ease) * 0.25;
      var ang = sinkAnim * 12;
      var dx = sinkStartPos.x - currentHole.cup.x;
      var dy = sinkStartPos.y - currentHole.cup.y;
      var baseR = Math.hypot(dx, dy) * (1 - ease);
      var baseA = Math.atan2(dy, dx) + ease * 4.5 + swirl;
      ball.x = currentHole.cup.x + Math.cos(baseA) * baseR;
      ball.y = currentHole.cup.y + Math.sin(baseA) * baseR;
      if (trail.length > 0) trail.shift();
      void ang;
      if (st >= 1) {
        finishHole();
      }
    }
  }

  /* ---------- Rendering ---------- */
  function drawStars() {
    var px = (pointerWorld.x - WORLD_W * 0.5) * 0.015;
    var py = (pointerWorld.y - WORLD_H * 0.5) * 0.015;
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var tw = 0.6 + 0.4 * Math.sin(animTime * st.speed + st.phase);
      ctx.globalAlpha = st.baseA * tw;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(st.x - px * st.depth, st.y - py * st.depth, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawArenaFrame() {
    var x = BOUNDS.left;
    var y = BOUNDS.top;
    var w = BOUNDS.right - BOUNDS.left;
    var h = BOUNDS.bottom - BOUNDS.top;

    // Subtle inset playfield glow
    ctx.save();
    ctx.beginPath();
    roundRectPath(ctx, x, y, w, h, 18);
    var fg = ctx.createRadialGradient(WORLD_W * 0.5, y + h * 0.5, 40, WORLD_W * 0.5, y + h * 0.5, 760);
    fg.addColorStop(0, 'rgba(20, 29, 64, 0.22)');
    fg.addColorStop(1, 'rgba(6, 9, 22, 0.46)');
    ctx.fillStyle = fg;
    ctx.fill();

    // Fine observatory dot grid
    ctx.fillStyle = 'rgba(217, 180, 110, 0.08)';
    for (var gx = x + 42; gx < BOUNDS.right - 20; gx += 68) {
      for (var gy = y + 40; gy < BOUNDS.bottom - 20; gy += 68) {
        ctx.fillRect(gx - 0.8, gy - 0.8, 1.6, 1.6);
      }
    }

    // Outer brass bevel border
    var borderGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    borderGrad.addColorStop(0, '#9a7438');
    borderGrad.addColorStop(0.28, '#f0d596');
    borderGrad.addColorStop(0.55, '#9d7a3c');
    borderGrad.addColorStop(0.8, '#e8c780');
    borderGrad.addColorStop(1, '#7c5c2a');
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 4;
    ctx.shadowColor = 'rgba(244, 220, 165, 0.28)';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Fine inner gold hairline
    ctx.beginPath();
    roundRectPath(ctx, x + 5, y + 5, w - 10, h - 10, 14);
    ctx.strokeStyle = 'rgba(244, 220, 165, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function roundRectPath(c, x, y, w, h, r) {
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

  function drawGravityWells() {
    for (var i = 0; i < currentHole.planets.length; i++) {
      var p = currentHole.planets[i];
      var pos = getPlanetPos(p, simTime);
      var theme = PLANET_THEMES[p.theme] || PLANET_THEMES.emerald;

      // Orbit path for moving binary planets
      if (p.orbit) {
        ctx.save();
        ctx.setLineDash([6, 8]);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.orbit.cx, p.orbit.cy, p.orbit.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft translucent gravity pull aura
      var gg = ctx.createRadialGradient(pos.x, pos.y, p.r * 0.9, pos.x, pos.y, p.gravityRadius);
      if (p.repulsive) {
        gg.addColorStop(0, 'rgba(224, 242, 254, 0.24)');
        gg.addColorStop(0.6, 'rgba(56, 189, 248, 0.08)');
        gg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      } else {
        gg.addColorStop(0, theme.glow);
        gg.addColorStop(0.65, 'rgba(52, 211, 153, 0.05)');
        gg.addColorStop(1, 'rgba(52, 211, 153, 0)');
      }
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.gravityRadius, 0, Math.PI * 2);
      ctx.fill();

      // Animated inward/outward wave pulse ring
      var wavePhase = (animTime * 0.42 + i * 0.37) % 1;
      var waveR = p.repulsive
        ? p.r + 8 + wavePhase * (p.gravityRadius - p.r - 8)
        : p.gravityRadius - wavePhase * (p.gravityRadius - p.r - 8);
      ctx.strokeStyle = p.repulsive
        ? 'rgba(224, 242, 254, ' + (0.28 * (1 - wavePhase)).toFixed(3) + ')'
        : theme.ring.replace(/[\d.]+\)$/, (0.24 * (1 - Math.abs(wavePhase - 0.5) * 1.8)).toFixed(3) + ')');
      ctx.lineWidth = p.repulsive ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, waveR, 0, Math.PI * 2);
      ctx.stroke();

      // Exact boundary dashed gravity ring
      var isTutorialPlanet = currentHole.tutorial && currentHole.tutorial.kind === 'gravity' && !tutorialSkipped;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(animTime * (p.repulsive ? -0.14 : 0.11));
      ctx.setLineDash([8, 9]);
      ctx.lineWidth = isTutorialPlanet ? 2.6 : 1.6;
      ctx.strokeStyle = isTutorialPlanet
        ? 'rgba(103, 232, 249, ' + (0.55 + 0.3 * Math.sin(animTime * 4)) + ')'
        : (p.repulsive ? 'rgba(224, 242, 254, 0.46)' : theme.ring);
      ctx.beginPath();
      ctx.arc(0, 0, p.gravityRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlanetRingsHalf(pos, p, theme, front) {
    if (!p.ringed) return;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(-0.34);
    ctx.beginPath();
    if (front) {
      ctx.ellipse(0, 0, p.r * 1.85, p.r * 0.48, 0, 0, Math.PI);
    } else {
      ctx.ellipse(0, 0, p.r * 1.85, p.r * 0.48, 0, Math.PI, Math.PI * 2);
    }
    ctx.strokeStyle = theme.ring;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    if (front) {
      ctx.ellipse(0, 0, p.r * 1.56, p.r * 0.4, 0, 0, Math.PI);
    } else {
      ctx.ellipse(0, 0, p.r * 1.56, p.r * 0.4, 0, Math.PI, Math.PI * 2);
    }
    ctx.strokeStyle = 'rgba(244, 220, 165, 0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawPlanets() {
    for (var i = 0; i < currentHole.planets.length; i++) {
      var p = currentHole.planets[i];
      var pos = getPlanetPos(p, simTime);
      var theme = PLANET_THEMES[p.theme] || PLANET_THEMES.emerald;
      var flash = hitFlashes.planets[p.id] || 0;

      drawPlanetRingsHalf(pos, p, theme, false);

      // Soft rim glow
      var rim = ctx.createRadialGradient(pos.x, pos.y, p.r * 0.72, pos.x, pos.y, p.r + 14);
      rim.addColorStop(0, theme.glow);
      rim.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.r + 14, 0, Math.PI * 2);
      ctx.fill();

      // Clipped globe body
      ctx.save();
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.r, 0, Math.PI * 2);
      ctx.clip();

      var bg = ctx.createRadialGradient(
        pos.x - p.r * 0.32,
        pos.y - p.r * 0.32,
        p.r * 0.08,
        pos.x,
        pos.y,
        p.r * 1.08
      );
      bg.addColorStop(0, theme.hi);
      bg.addColorStop(0.28, theme.core);
      bg.addColorStop(0.75, theme.mid);
      bg.addColorStop(1, theme.dark);
      ctx.fillStyle = bg;
      ctx.fillRect(pos.x - p.r, pos.y - p.r, p.r * 2, p.r * 2);

      // Painted ceramic swirl bands
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(-0.28 + animTime * 0.04);
      ctx.fillStyle = theme.band;
      ctx.beginPath();
      ctx.ellipse(0, -p.r * 0.25, p.r * 1.35, p.r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, p.r * 0.22, p.r * 1.35, p.r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Specular highlight
      var sg = ctx.createRadialGradient(pos.x - p.r * 0.34, pos.y - p.r * 0.38, 1, pos.x - p.r * 0.34, pos.y - p.r * 0.38, p.r * 0.45);
      sg.addColorStop(0, 'rgba(255,255,255,0.65)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(pos.x - p.r, pos.y - p.r, p.r * 2, p.r * 2);

      // Repulsive White Dwarf star-core emblem
      if (p.repulsive) {
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(animTime * 0.8);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-p.r * 0.36, 0);
        ctx.lineTo(p.r * 0.36, 0);
        ctx.moveTo(0, -p.r * 0.36);
        ctx.lineTo(0, p.r * 0.36);
        ctx.stroke();
        ctx.restore();
      }

      if (flash > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (flash * 0.55) + ')';
        ctx.fillRect(pos.x - p.r, pos.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.restore();

      // Thin antique bezel ring
      ctx.strokeStyle = p.repulsive ? '#ffffff' : 'rgba(244, 220, 165, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.r, 0, Math.PI * 2);
      ctx.stroke();

      drawPlanetRingsHalf(pos, p, theme, true);
    }
  }

  function drawHazards() {
    var pulse = 0.5 + 0.5 * Math.sin(animTime * 4.2);
    for (var i = 0; i < currentHole.hazards.length; i++) {
      var hz = currentHole.hazards[i];
      ctx.save();
      if (hz.shape === 'bar') {
        var t = hz.thickness || 22;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(244, 63, 94, ' + (0.28 + pulse * 0.14) + ')';
        ctx.lineWidth = t + 14;
        ctx.beginPath();
        ctx.moveTo(hz.x1, hz.y1);
        ctx.lineTo(hz.x2, hz.y2);
        ctx.stroke();

        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = t;
        ctx.stroke();

        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -animTime * 36;
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#240712';
        ctx.lineWidth = t - 8;
        ctx.stroke();
      } else {
        var hg = ctx.createRadialGradient(hz.x, hz.y, hz.r * 0.25, hz.x, hz.y, hz.r + 14);
        hg.addColorStop(0, '#1e040c');
        hg.addColorStop(0.62, '#881337');
        hg.addColorStop(0.78, 'rgba(251, 113, 133, 0.72)');
        hg.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.r + 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#18050b';
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.r - 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(251, 113, 133, ' + (0.68 + pulse * 0.3) + ')';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.r + 1, animTime * 1.4, animTime * 1.4 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  function drawBoostGates() {
    for (var i = 0; i < currentHole.boosts.length; i++) {
      var g = currentHole.boosts[i];
      var flash = hitFlashes.boosts[g.id] || 0;
      var hw = (g.width || 24) * 0.5;
      var hl = (g.length || 74) * 0.5;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);

      // Warm golden field glow
      var bg = ctx.createLinearGradient(-hw - 12, 0, hw + 18, 0);
      bg.addColorStop(0, 'rgba(251, 191, 36, 0.08)');
      bg.addColorStop(0.5, 'rgba(251, 191, 36, ' + (0.28 + flash * 0.38) + ')');
      bg.addColorStop(1, 'rgba(251, 191, 36, 0.04)');
      ctx.fillStyle = bg;
      ctx.fillRect(-hw - 6, -hl, (hw + 6) * 2 + 12, hl * 2);

      // Animated golden chevrons
      ctx.strokeStyle = flash > 0 ? '#ffffff' : '#fde047';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (var c = 0; c < 3; c++) {
        var ph = ((animTime * 2.2 + c / 3) % 1);
        var cx = -hw * 0.9 + ph * hw * 2.1;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.95;
        ctx.beginPath();
        ctx.moveTo(cx - 8, -hl * 0.42);
        ctx.lineTo(cx + 6, 0);
        ctx.lineTo(cx - 8, hl * 0.42);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Brass pylons at both ends
      var pylons = [-hl, hl];
      for (var pi = 0; pi < pylons.length; pi++) {
        ctx.fillStyle = '#d9b46e';
        ctx.strokeStyle = '#fff3cf';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, pylons[pi], 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawWormholes() {
    // Draw subtle pair link tether when tutorial hints bank_wormhole
    if (currentHole.tutorial && currentHole.tutorial.kind === 'bank_wormhole' && !tutorialSkipped) {
      if (currentHole.wormholes.length >= 2) {
        var wa = currentHole.wormholes[0];
        var wb = currentHole.wormholes[1];
        ctx.save();
        ctx.setLineDash([5, 9]);
        ctx.lineDashOffset = -animTime * 24;
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.36)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wa.x, wa.y);
        ctx.quadraticCurveTo(wa.x - 95, (wa.y + wb.y) * 0.5, wb.x, wb.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (var i = 0; i < currentHole.wormholes.length; i++) {
      var wh = currentHole.wormholes[i];
      var col = WORMHOLE_COLORS[wh.color] || WORMHOLE_COLORS.violet;
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 4 + i * 1.4);

      ctx.save();
      ctx.translate(wh.x, wh.y);

      // Outer glow
      var wg = ctx.createRadialGradient(0, 0, 4, 0, 0, wh.r + 18);
      wg.addColorStop(0, '#ffffff');
      wg.addColorStop(0.24, col.hi);
      wg.addColorStop(0.55, col.glow);
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(0, 0, wh.r + 18, 0, Math.PI * 2);
      ctx.fill();

      // Deep center
      ctx.fillStyle = '#090418';
      ctx.beginPath();
      ctx.arc(0, 0, wh.r - 4, 0, Math.PI * 2);
      ctx.fill();

      // Swirling arcs
      ctx.rotate(animTime * 2.2);
      ctx.strokeStyle = col.main;
      ctx.lineWidth = 2.6;
      for (var a = 0; a < 3; a++) {
        ctx.beginPath();
        ctx.arc(0, 0, wh.r - 2, (a * Math.PI * 2) / 3, (a * Math.PI * 2) / 3 + 1.25);
        ctx.stroke();
      }
      ctx.rotate(-animTime * 3.8);
      ctx.strokeStyle = col.hi;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, wh.r * 0.55, 0, Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();

      // Tutorial highlight ring
      if (currentHole.tutorial && currentHole.tutorial.kind === 'bank_wormhole' && !tutorialSkipped && i === 0) {
        ctx.strokeStyle = 'rgba(192, 132, 252, ' + (0.45 + pulse * 0.45) + ')';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(wh.x, wh.y, wh.r + 9 + pulse * 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Directional exit arrow if portal has fixed exitAngle
      if (typeof wh.exitAngle === 'number') {
        ctx.save();
        ctx.translate(wh.x + Math.cos(wh.exitAngle) * (wh.r + 11), wh.y + Math.sin(wh.exitAngle) * (wh.r + 11));
        ctx.rotate(wh.exitAngle);
        ctx.strokeStyle = col.hi;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(5, 0);
        ctx.lineTo(-4, 6);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawWallsAndBumpers() {
    var i;
    var tutorialBank = currentHole.tutorial && currentHole.tutorial.kind === 'bank_wormhole' && !tutorialSkipped;
    for (i = 0; i < currentHole.walls.length; i++) {
      var w = currentHole.walls[i];
      var th = w.thickness || 14;
      var flash = hitFlashes.walls[i] || 0;
      var isCushion = w.kind === 'cushion';
      ctx.save();
      ctx.lineCap = 'round';

      // Glow aura
      if (isCushion || (tutorialBank && w.highlight)) {
        var gp = 0.4 + 0.35 * Math.sin(animTime * 4.5);
        ctx.strokeStyle = isCushion
          ? 'rgba(45, 212, 191, ' + (0.28 + flash * 0.45) + ')'
          : 'rgba(244, 220, 165, ' + (gp * 0.55) + ')';
        ctx.lineWidth = th + 12;
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
      }

      // Base shadow stroke
      ctx.strokeStyle = isCushion ? '#0d4f4f' : '#573f1b';
      ctx.lineWidth = th + 2;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      // Main beveled bar
      var grad = ctx.createLinearGradient(w.x1, w.y1, w.x2, w.y2);
      if (isCushion) {
        grad.addColorStop(0, '#14b8a6');
        grad.addColorStop(0.5, '#67e8f9');
        grad.addColorStop(1, '#2dd4bf');
      } else {
        grad.addColorStop(0, '#a67f3d');
        grad.addColorStop(0.5, '#f4dca5');
        grad.addColorStop(1, '#b68e46');
      }
      ctx.strokeStyle = flash > 0.25 ? '#ffffff' : grad;
      ctx.lineWidth = th - 2;
      ctx.stroke();

      // Rivet end caps
      var ends = [[w.x1, w.y1], [w.x2, w.y2]];
      for (var ei = 0; ei < ends.length; ei++) {
        ctx.fillStyle = isCushion ? '#cffafe' : '#fff3cf';
        ctx.beginPath();
        ctx.arc(ends[ei][0], ends[ei][1], 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Circular pinball bumpers
    for (i = 0; i < currentHole.bumpers.length; i++) {
      var b = currentHole.bumpers[i];
      var bf = hitFlashes.bumpers[i] || 0;
      var sr = b.r + bf * 5;
      ctx.save();
      var bg = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, sr + 10);
      bg.addColorStop(0, 'rgba(253, 224, 71, 0.3)');
      bg.addColorStop(0.7, 'rgba(251, 113, 133, 0.24)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, sr + 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bf > 0 ? '#fff9db' : '#23163b';
      ctx.strokeStyle = bf > 0 ? '#fde047' : '#fb7185';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, sr * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawGems() {
    for (var i = 0; i < currentHole.gems.length; i++) {
      if (collectedGems[i]) continue;
      var g = currentHole.gems[i];
      var bob = Math.sin(animTime * 3.1 + i * 1.3) * 3.2;
      var gx = g.x;
      var gy = g.y + bob;
      var pulse = 0.85 + 0.15 * Math.sin(animTime * 5 + i);

      ctx.save();
      ctx.translate(gx, gy);
      var gg = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      gg.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
      gg.addColorStop(0.55, 'rgba(103, 232, 249, 0.2)');
      gg.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      // 4-point starlight crystal
      ctx.scale(pulse, pulse);
      var outer = g.r + 1.5;
      var inner = 4.2;
      ctx.beginPath();
      for (var k = 0; k < 8; k++) {
        var r = k % 2 === 0 ? outer : inner;
        var a = (k / 8) * Math.PI * 2 - Math.PI * 0.5;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      var sg = ctx.createLinearGradient(-outer, -outer, outer, outer);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.45, '#fde047');
      sg.addColorStop(1, '#38bdf8');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCup() {
    var cup = currentHole.cup;
    var pulse = 0.5 + 0.5 * Math.sin(animTime * 3.4);

    ctx.save();
    ctx.translate(cup.x, cup.y);

    // Lip pull soft halo
    var halo = ctx.createRadialGradient(0, 0, cup.r * 0.6, 0, 0, cup.r + 32);
    halo.addColorStop(0, 'rgba(244, 220, 165, 0.34)');
    halo.addColorStop(0.55, 'rgba(103, 232, 249, 0.14)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, cup.r + 32, 0, Math.PI * 2);
    ctx.fill();

    // Expanding target pulse ring
    ctx.strokeStyle = 'rgba(244, 220, 165, ' + (0.28 + pulse * 0.25) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, cup.r + 6 + pulse * 7, 0, Math.PI * 2);
    ctx.stroke();

    // Event horizon center
    ctx.fillStyle = '#03040b';
    ctx.beginPath();
    ctx.arc(0, 0, cup.r, 0, Math.PI * 2);
    ctx.fill();

    // Swirling inner ring
    ctx.save();
    ctx.rotate(-animTime * 1.6);
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, cup.r - 5, 0, Math.PI * 1.1);
    ctx.stroke();
    ctx.restore();

    // Gold observatory bezel
    ctx.strokeStyle = '#f4dca5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, cup.r, 0, Math.PI * 2);
    ctx.stroke();

    // Graceful brass flag pin & fluttering silk pennant
    var flagWave = Math.sin(animTime * 4.2) * 3.5;
    ctx.strokeStyle = '#f4dca5';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -48);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, -47);
    ctx.quadraticCurveTo(14, -44 + flagWave, 26, -38 + flagWave * 0.7);
    ctx.quadraticCurveTo(13, -33 + flagWave * 0.4, 0, -29);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff9db';
    ctx.beginPath();
    ctx.arc(0, -49, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTrajectoryPreview() {
    if (!drag.active || !drag.preview || !drag.launch || drag.launch.cancelled) return;
    var pv = drag.preview;
    var pts = pv.points;

    // Tactile slingshot cue behind ball
    var pullDx = drag.current.x - drag.start.x;
    var pullDy = drag.current.y - drag.start.y;
    var rawPull = Math.hypot(pullDx, pullDy);
    var clampedPull = Math.min(rawPull, MAX_DRAG);
    var pnx = rawPull > 1e-4 ? pullDx / rawPull : 0;
    var pny = rawPull > 1e-4 ? pullDy / rawPull : 0;
    var handleX = ball.x + pnx * clampedPull * 0.72;
    var handleY = ball.y + pny * clampedPull * 0.72;
    var pwr = drag.launch.power;
    var powerColor = pwr < 0.45 ? '#f8f5ec' : (pwr < 0.8 ? '#fbbf24' : '#67e8f9');

    ctx.save();
    // Power ring around ball
    ctx.strokeStyle = powerColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R + 10, -Math.PI * 0.5, -Math.PI * 0.5 + pwr * Math.PI * 2);
    ctx.stroke();

    // Rubberized gold slingshot cord
    ctx.strokeStyle = 'rgba(244, 220, 165, 0.52)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(handleX, handleY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = powerColor;
    ctx.beginPath();
    ctx.arc(handleX, handleY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0f24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Subtle % readout near handle
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = 'rgba(255, 249, 219, 0.9)';
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(pwr * 100) + '%', handleX, handleY - 12);

    // Dotted trajectory preview
    for (var i = 0; i < pts.length; i++) {
      var pt = pts[i];
      var frac = 1 - i / Math.max(1, pts.length);
      var alpha = 0.2 + frac * 0.78;
      var dotR = pt.isCup ? 7 : (2.1 + frac * 2.2);

      if (pt.isHazard) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pt.x - 6, pt.y - 6);
        ctx.lineTo(pt.x + 6, pt.y + 6);
        ctx.moveTo(pt.x + 6, pt.y - 6);
        ctx.lineTo(pt.x - 6, pt.y + 6);
        ctx.stroke();
      } else if (pt.isCup) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, CUP_R + 3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        var dc = pt.grav > 0.14
          ? (pt.polarity < 0 ? 'rgba(224, 242, 254, ' + alpha + ')' : 'rgba(103, 232, 249, ' + alpha + ')')
          : 'rgba(255, 245, 214, ' + alpha + ')';
        if (pt.grav > 0.14) {
          ctx.fillStyle = pt.polarity < 0 ? 'rgba(56, 189, 248, ' + (alpha * 0.35) + ')' : 'rgba(52, 211, 153, ' + (alpha * 0.35) + ')';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, dotR + 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = dc;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTutorialCanvasGuide() {
    if (mode !== 'aiming' || drag.active || tutorialSkipped || hasTakenShotOnHole || !currentHole.tutorial) return;
    var kind = currentHole.tutorial.kind;
    if (kind === 'drag') {
      var loop = (animTime * 0.72) % 1;
      var pull = Math.sin(clamp(loop * 1.25, 0, 1) * Math.PI * 0.5);
      var gx = ball.x - 18 - pull * 105;
      var gy = ball.y;
      var alpha = loop < 0.85 ? 0.88 : (1 - loop) / 0.15;

      ctx.save();
      ctx.globalAlpha = alpha;
      // Ghost aim preview forward
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ball.x + 18, ball.y);
      ctx.lineTo(ball.x + 18 + pull * 210, ball.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ghost drag-back arrow
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ball.x - 12, ball.y);
      ctx.lineTo(gx, gy);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(gx + 10, gy - 7);
      ctx.lineTo(gx, gy);
      ctx.lineTo(gx + 10, gy + 7);
      ctx.stroke();

      // Glowing ghost fingertip ring
      ctx.strokeStyle = '#fff9db';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
      ctx.beginPath();
      ctx.arc(gx, gy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'gravity') {
      // Gentle curving hint arrow over the Emerald Planet
      ctx.save();
      ctx.setLineDash([5, 9]);
      ctx.lineDashOffset = -animTime * 28;
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ball.x + 14, ball.y - 10);
      ctx.quadraticCurveTo(628, 225, currentHole.cup.x - 16, currentHole.cup.y - 14);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTrail() {
    if (trail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 1; i < trail.length; i++) {
      var a = trail[i - 1];
      var b = trail[i];
      if (a.breakSegment || b.breakSegment) continue;
      var t = i / trail.length;
      ctx.strokeStyle = b.grav > 0.2
        ? (b.polarity < 0 ? 'rgba(224, 242, 254, ' + (t * 0.65) + ')' : 'rgba(103, 232, 249, ' + (t * 0.68) + ')')
        : 'rgba(254, 243, 199, ' + (t * 0.62) + ')';
      ctx.lineWidth = Math.max(1, t * BALL_R * 1.45);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBall() {
    var scale = mode === 'sinking' ? clamp(1 - sinkAnim / 0.65, 0.08, 1) : 1;
    var r = BALL_R * scale;

    ctx.save();
    ctx.translate(ball.x, ball.y);

    // Respawn / ready magnetic anchor ring
    if (mode === 'aiming' && !drag.active) {
      var ap = 0.5 + 0.5 * Math.sin(animTime * 3.8);
      ctx.strokeStyle = 'rgba(244, 220, 165, ' + (0.28 + ap * 0.25) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, BALL_R + 6 + ap * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (respawnFlash > 0) {
      ctx.strokeStyle = 'rgba(103, 232, 249, ' + respawnFlash + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, BALL_R + 18 * (1 - respawnFlash), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Luminous comet halo
    var halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.5);
    halo.addColorStop(0, 'rgba(254, 243, 199, 0.52)');
    halo.addColorStop(0.5, 'rgba(103, 232, 249, 0.16)');
    halo.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Porcelain & gold sphere
    var bg = ctx.createRadialGradient(-r * 0.34, -r * 0.34, r * 0.1, 0, 0, r);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.45, '#fbf7ec');
    bg.addColorStop(0.84, '#dfd2b5');
    bg.addColorStop(1, '#9f824a');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Gold equatorial bezel seam
    ctx.strokeStyle = 'rgba(217, 180, 110, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.94, r * 0.34, -0.35 + animTime * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle ivory rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawEffects() {
    var i;
    for (i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      ctx.globalAlpha = clamp(rp.life / rp.maxLife, 0, 1) * 0.72;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * clamp(p.life / p.maxLife + 0.25, 0.25, 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);

    // Fill outer margin seamlessly with deep space indigo
    ctx.fillStyle = '#070a17';
    ctx.fillRect(0, 0, view.w, view.h);

    // Micro screen shake on crisp impacts
    var sx = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    var sy = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;

    ctx.translate(view.offsetX + sx, view.offsetY + sy);
    ctx.scale(view.scale, view.scale);

    ctx.drawImage(nebulaCanvas, 0, 0);
    drawStars();
    drawArenaFrame();
    drawGravityWells();
    drawHazards();
    drawBoostGates();
    drawWormholes();
    drawWallsAndBumpers();
    drawPlanets();
    drawGems();
    drawCup();
    drawTutorialCanvasGuide();
    drawTrajectoryPreview();
    drawTrail();
    drawBall();
    drawEffects();

    ctx.restore();
  }

  function frame(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    var dt = clamp((ts - lastFrameTs) / 1000, 0, 0.05);
    lastFrameTs = ts;
    update(dt);
    render();
    window.requestAnimationFrame(frame);
  }

  /* ---------- Boot ---------- */
  resizeCanvas();
  updateTitleProgress();
  // Showcase Hole 2's gorgeous ringed emerald planet behind the title screen!
  currentHole = HOLES[1];
  ball = { x: currentHole.spawn.x, y: currentHole.spawn.y, vx: 0, vy: 0 };
  collectedGems = currentHole.gems.map(function () { return false; });
  window.requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
