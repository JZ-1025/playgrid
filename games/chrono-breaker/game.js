(function (globalScope) {
  'use strict';

  /* =========================================================================
   * 1. PURE POLAR GEOMETRY, PHYSICS MATH & STAGE DEFINITIONS (Testable in jsc)
   * ========================================================================= */
  const TWO_PI = Math.PI * 2;
  const ARENA_RADIUS = 300;
  const PADDLE_RADIUS = 272;
  const PADDLE_THICKNESS = 11;
  const ORB_RADIUS = 7.5;
  const CORE_RADIUS = 38;
  const BOSS_CORE_RADIUS = 44;
  const BASE_PADDLE_HALF_ARC = 0.255; // ~29.2 deg full span ~ 0.51 rad
  const WIDE_PADDLE_MULT = 1.46;
  const BASE_ORB_SPEED = 325;
  const SUPER_ORB_SPEED_MULT = 1.56;
  const MAX_ACTIVE_ORBS = 9;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function normalizeAngle(a) {
    let r = a % TWO_PI;
    if (r < 0) r += TWO_PI;
    return r;
  }

  function angleDiff(a, b) {
    let d = (a - b) % TWO_PI;
    if (d > Math.PI) d -= TWO_PI;
    if (d <= -Math.PI) d += TWO_PI;
    return d;
  }

  /**
   * Exact closest-point collision test between a circle at (x, y) with `radius`
   * and an annular sector (polar-arc brick) covering radius [r1, r2] and
   * world angle [a0, a1] (with a1 > a0 and a1 - a0 < TWO_PI).
   * Returns null if no collision, or { hit, cx, cy, nx, ny, penetration, dist }.
   */
  function circleVsAnnularSector(x, y, radius, r1, r2, a0, a1) {
    const r = Math.hypot(x, y);
    if (r + radius < r1 || r - radius > r2) {
      return null;
    }

    const span = a1 - a0;
    const halfSpan = span * 0.5;
    const aMid = a0 + halfSpan;
    const theta = r > 1e-6 ? Math.atan2(y, x) : aMid;
    const delta = angleDiff(theta, aMid);

    // Case A: Circle center angle is inside the angular wedge [a0, a1]
    if (Math.abs(delta) <= halfSpan) {
      if (r >= r1 && r <= r2) {
        // Center is deeply inside the brick: push out along minimum penetration edge
        const dInner = r - r1;
        const dOuter = r2 - r;
        const dRay0 = r * Math.sin(Math.min(Math.PI * 0.5, Math.abs(angleDiff(theta, a0))));
        const dRay1 = r * Math.sin(Math.min(Math.PI * 0.5, Math.abs(angleDiff(theta, a1))));

        const minD = Math.min(dInner, dOuter, dRay0, dRay1);
        const ux = r > 1e-6 ? x / r : Math.cos(aMid);
        const uy = r > 1e-6 ? y / r : Math.sin(aMid);

        if (minD === dOuter) {
          return {
            hit: true,
            cx: r2 * ux,
            cy: r2 * uy,
            nx: ux,
            ny: uy,
            penetration: radius + dOuter,
            dist: 0
          };
        }
        if (minD === dInner) {
          return {
            hit: true,
            cx: r1 * ux,
            cy: r1 * uy,
            nx: -ux,
            ny: -uy,
            penetration: radius + dInner,
            dist: 0
          };
        }
        if (minD === dRay0) {
          // Outward normal from a0 boundary points in decreasing-angle direction
          const nx = Math.sin(a0);
          const ny = -Math.cos(a0);
          return {
            hit: true,
            cx: r * Math.cos(a0),
            cy: r * Math.sin(a0),
            nx: nx,
            ny: ny,
            penetration: radius + dRay0,
            dist: 0
          };
        }
        // Outward normal from a1 boundary points in increasing-angle direction
        const nx = -Math.sin(a1);
        const ny = Math.cos(a1);
        return {
          hit: true,
          cx: r * Math.cos(a1),
          cy: r * Math.sin(a1),
          nx: nx,
          ny: ny,
          penetration: radius + dRay1,
          dist: 0
        };
      }

      // Outside inner or outer arc, within angular span
      const rc = r < r1 ? r1 : r2;
      const ux = r > 1e-6 ? x / r : Math.cos(aMid);
      const uy = r > 1e-6 ? y / r : Math.sin(aMid);
      const cx = rc * ux;
      const cy = rc * uy;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist >= radius) return null;

      const nx = dist > 1e-6 ? dx / dist : (r < r1 ? -ux : ux);
      const ny = dist > 1e-6 ? dy / dist : (r < r1 ? -uy : uy);
      return {
        hit: true,
        cx: cx,
        cy: cy,
        nx: nx,
        ny: ny,
        penetration: radius - dist,
        dist: dist
      };
    }

    // Case B: Center angle is outside the angular wedge -> closest point lies on radial side a0 or a1
    const c0x = Math.cos(a0);
    const c0y = Math.sin(a0);
    const t0 = clamp(x * c0x + y * c0y, r1, r2);
    const p0x = t0 * c0x;
    const p0y = t0 * c0y;
    const d0Sq = (x - p0x) * (x - p0x) + (y - p0y) * (y - p0y);

    const c1x = Math.cos(a1);
    const c1y = Math.sin(a1);
    const t1 = clamp(x * c1x + y * c1y, r1, r2);
    const p1x = t1 * c1x;
    const p1y = t1 * c1y;
    const d1Sq = (x - p1x) * (x - p1x) + (y - p1y) * (y - p1y);

    const useFirst = d0Sq <= d1Sq;
    const cx = useFirst ? p0x : p1x;
    const cy = useFirst ? p0y : p1y;
    const distSq = useFirst ? d0Sq : d1Sq;
    if (distSq >= radius * radius) return null;

    const dist = Math.sqrt(distSq);
    const dx = x - cx;
    const dy = y - cy;
    let nx, ny;
    if (dist > 1e-6) {
      nx = dx / dist;
      ny = dy / dist;
    } else if (useFirst) {
      nx = Math.sin(a0);
      ny = -Math.cos(a0);
    } else {
      nx = -Math.sin(a1);
      ny = Math.cos(a1);
    }

    return {
      hit: true,
      cx: cx,
      cy: cy,
      nx: nx,
      ny: ny,
      penetration: radius - dist,
      dist: dist
    };
  }

  /**
   * Computes a guaranteed inward velocity vector when an orb bounces off
   * the curved 360-degree paddle.
   */
  function computePaddleBounce(orbAngle, paddleAngle, paddleHalfArc, speed, paddleAngVel) {
    const u = clamp(angleDiff(orbAngle, paddleAngle) / Math.max(0.08, paddleHalfArc), -1, 1);
    const spin = clamp((paddleAngVel || 0) * 0.032, -0.12, 0.12);
    const alpha = clamp(u * 0.62 + spin, -0.74, 0.74);

    // Inward unit vector (-cos, -sin) and increasing-angle tangent (-sin, cos)
    const ix = -Math.cos(orbAngle);
    const iy = -Math.sin(orbAngle);
    const tx = -Math.sin(orbAngle);
    const ty = Math.cos(orbAngle);

    const cosA = Math.cos(alpha);
    const sinA = Math.sin(alpha);
    const dx = ix * cosA + tx * sinA;
    const dy = iy * cosA + ty * sinA;
    const len = Math.hypot(dx, dy) || 1;
    return {
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      offset: u
    };
  }

  /**
   * Finds all alive destructible bricks within `blastDist` of a detonating Nova brick.
   */
  function findNovaBlastNeighbors(sourceBrick, sourceRing, rings, blastDist) {
    const srcR = (sourceRing.r1 + sourceRing.r2) * 0.5;
    const srcA = (sourceBrick.a0 + sourceBrick.a1) * 0.5 + sourceRing.angle;
    const sx = srcR * Math.cos(srcA);
    const sy = srcR * Math.sin(srcA);
    const blastSq = blastDist * blastDist;
    const results = [];

    for (let ri = 0; ri < rings.length; ri++) {
      const ring = rings[ri];
      const rMid = (ring.r1 + ring.r2) * 0.5;
      for (let bi = 0; bi < ring.bricks.length; bi++) {
        const b = ring.bricks[bi];
        if (!b.alive || b === sourceBrick || b.type === 'shield') continue;
        const aMid = (b.a0 + b.a1) * 0.5 + ring.angle;
        const bx = rMid * Math.cos(aMid);
        const by = rMid * Math.sin(aMid);
        const dSq = (bx - sx) * (bx - sx) + (by - sy) * (by - sy);
        if (dSq <= blastSq) {
          results.push({ brick: b, ring: ring, ringIndex: ri, bx: bx, by: by });
        }
      }
    }
    return results;
  }

  /* ================= 10 HANDCRAFTED CITADEL STAGES ================= */
  const STAGE_THEMES = [
    { primary: '#38f2ff', secondary: '#4b7bff', accent: '#69a8ff', glow: 'rgba(56,242,255,0.22)' },
    { primary: '#2ceeff', secondary: '#ff45b8', accent: '#b76bff', glow: 'rgba(255,69,184,0.2)' },
    { primary: '#ff7048', secondary: '#ff465e', accent: '#ffd854', glow: 'rgba(255,96,64,0.22)' },
    { primary: '#a76bff', secondary: '#38f2ff', accent: '#53ffd2', glow: 'rgba(167,107,255,0.22)' },
    { primary: '#ffd854', secondary: '#ff465e', accent: '#ff9642', glow: 'rgba(255,70,94,0.28)' }, // Stage 5 Boss
    { primary: '#39ff9e', secondary: '#38c7ff', accent: '#4b7bff', glow: 'rgba(57,255,158,0.2)' },
    { primary: '#56f5ff', secondary: '#ff4eb8', accent: '#ffe169', glow: 'rgba(86,245,255,0.22)' },
    { primary: '#ff9c38', secondary: '#5e96ff', accent: '#38f2ff', glow: 'rgba(255,156,56,0.22)' },
    { primary: '#c76bff', secondary: '#38f2ff', accent: '#ff45b8', glow: 'rgba(199,107,255,0.24)' },
    { primary: '#ff3f6c', secondary: '#ffd854', accent: '#b66bff', glow: 'rgba(255,63,108,0.32)' }  // Stage 10 Boss
  ];

  const HANDCRAFTED_STAGES = [
    // Stage 1: OUTER GATE
    {
      name: 'OUTER GATE',
      coreHp: 3,
      isBoss: false,
      orbSpeed: 312,
      rings: [
        {
          r1: 78, r2: 108, speed: 0.26, gapRad: 0.06,
          pattern: ['normal', 'normal', 'prism', 'normal', 'normal', 'normal', 'prism', 'normal']
        },
        {
          r1: 120, r2: 152, speed: -0.20, gapRad: 0.055,
          pattern: ['normal', 'nova', 'normal', 'normal', 'normal', 'normal', 'nova', 'normal', 'normal', 'normal']
        }
      ]
    },
    // Stage 2: TWIN HELIX
    {
      name: 'TWIN HELIX',
      coreHp: 4,
      isBoss: false,
      orbSpeed: 325,
      rings: [
        {
          r1: 72, r2: 102, speed: 0.40, gapRad: 0.055,
          pattern: ['armored', 'normal', null, 'prism', 'normal', 'armored', 'normal', null, 'prism', 'normal']
        },
        {
          r1: 114, r2: 146, speed: -0.34, gapRad: 0.05,
          pattern: ['normal', 'nova', 'normal', 'armored', 'normal', null, 'normal', 'nova', 'normal', 'armored', 'normal', null]
        }
      ]
    },
    // Stage 3: NOVA CLUSTER
    {
      name: 'NOVA CLUSTER',
      coreHp: 4,
      isBoss: false,
      orbSpeed: 334,
      rings: [
        {
          r1: 68, r2: 96, speed: -0.32, gapRad: 0.06,
          pattern: ['normal', 'nova', 'normal', 'prism', 'normal', 'nova', 'normal', 'prism']
        },
        {
          r1: 106, r2: 136, speed: 0.36, gapRad: 0.05,
          pattern: ['nova', 'normal', 'normal', 'nova', 'normal', 'normal', 'nova', 'normal', 'normal', 'nova', 'normal', 'normal']
        },
        {
          r1: 146, r2: 174, speed: -0.25, gapRad: 0.05,
          pattern: ['normal', 'armored', 'normal', null, 'normal', 'armored', 'normal', null, 'normal', 'armored', 'normal', null]
        }
      ]
    },
    // Stage 4: PRISM VAULT
    {
      name: 'PRISM VAULT',
      coreHp: 5,
      isBoss: false,
      orbSpeed: 342,
      rings: [
        {
          r1: 70, r2: 98, speed: 0.44, gapRad: 0.055,
          pattern: ['prism', 'normal', 'nova', 'normal', 'prism', 'normal', 'prism', 'normal', 'nova', 'prism']
        },
        {
          r1: 108, r2: 138, speed: -0.38, gapRad: 0.05,
          pattern: ['armored', 'normal', 'armored', 'normal', 'armored', 'normal', 'armored', 'normal', 'armored', 'normal', 'armored', 'normal']
        },
        {
          r1: 148, r2: 176, speed: 0.28, gapRad: 0.05,
          pattern: ['normal', null, 'armored', 'normal', null, 'nova', 'normal', null, 'armored', 'normal', null, 'nova']
        }
      ]
    },
    // Stage 5: BOSS — AEGIS REACTOR
    {
      name: 'AEGIS REACTOR',
      coreHp: 12,
      isBoss: true,
      bossInterval: 4.4,
      orbSpeed: 350,
      rings: [
        {
          r1: 66, r2: 80, speed: 0.70, gapRad: 0.08,
          pattern: ['shield', null, null, 'shield', null, null]
        },
        {
          r1: 92, r2: 122, speed: -0.42, gapRad: 0.055,
          pattern: ['armored', 'nova', 'normal', 'prism', 'armored', 'armored', 'nova', 'normal', 'prism', 'armored']
        },
        {
          r1: 134, r2: 166, speed: 0.34, gapRad: 0.048,
          pattern: ['normal', 'armored', 'normal', 'normal', 'nova', 'normal', null, 'normal', 'armored', 'normal', 'normal', 'nova', 'normal', null]
        }
      ]
    },
    // Stage 6: COUNTER-VORTEX
    {
      name: 'COUNTER-VORTEX',
      coreHp: 6,
      isBoss: false,
      orbSpeed: 358,
      rings: [
        {
          r1: 68, r2: 96, speed: 0.60, gapRad: 0.055,
          pattern: ['armored', 'normal', 'nova', 'normal', null, 'armored', 'normal', 'nova', 'normal', null]
        },
        {
          r1: 106, r2: 136, speed: -0.64, gapRad: 0.05,
          pattern: ['normal', 'prism', 'armored', null, 'normal', 'normal', 'normal', 'prism', 'armored', null, 'normal', 'normal']
        },
        {
          r1: 146, r2: 176, speed: 0.48, gapRad: 0.048,
          pattern: ['normal', 'normal', 'nova', 'armored', 'normal', null, 'prism', 'normal', 'normal', 'nova', 'armored', 'normal', null, 'prism']
        }
      ]
    },
    // Stage 7: DIAMOND LATTICE
    {
      name: 'DIAMOND LATTICE',
      coreHp: 6,
      isBoss: false,
      orbSpeed: 365,
      rings: [
        {
          r1: 64, r2: 86, speed: -0.48, gapRad: 0.06,
          pattern: ['normal', null, 'nova', null, 'normal', null, 'prism', null]
        },
        {
          r1: 94, r2: 118, speed: 0.48, gapRad: 0.05,
          pattern: [null, 'armored', null, 'normal', null, 'nova', null, 'armored', null, 'normal', null, 'prism']
        },
        {
          r1: 126, r2: 150, speed: -0.42, gapRad: 0.05,
          pattern: ['normal', null, 'armored', null, 'normal', null, 'armored', null, 'normal', null, 'armored', null]
        },
        {
          r1: 158, r2: 184, speed: 0.35, gapRad: 0.045,
          pattern: [null, 'normal', null, 'nova', null, 'armored', null, 'prism', null, 'normal', null, 'nova', null, 'armored', null, 'normal']
        }
      ]
    },
    // Stage 8: IRON CITADEL
    {
      name: 'IRON CITADEL',
      coreHp: 7,
      isBoss: false,
      orbSpeed: 372,
      rings: [
        {
          r1: 68, r2: 96, speed: 0.50, gapRad: 0.055,
          pattern: ['nova', 'prism', 'normal', 'armored', 'normal', 'nova', 'prism', 'normal', 'armored', 'normal']
        },
        {
          r1: 106, r2: 138, speed: -0.45, gapRad: 0.05,
          pattern: ['armored', 'armored', 'nova', 'armored', 'armored', 'nova', 'armored', 'armored', 'nova', 'armored', 'armored', 'nova']
        },
        {
          r1: 148, r2: 176, speed: 0.38, gapRad: 0.048,
          pattern: ['armored', 'normal', 'normal', 'prism', 'normal', 'armored', null, 'armored', 'normal', 'normal', 'prism', 'normal', 'armored', null]
        },
        {
          r1: 190, r2: 204, speed: -0.66, gapRad: 0.08,
          pattern: ['shield', null, null, null, 'shield', null, null, null]
        }
      ]
    },
    // Stage 9: HYPER-GYRE
    {
      name: 'HYPER-GYRE',
      coreHp: 8,
      isBoss: false,
      orbSpeed: 380,
      rings: [
        {
          r1: 66, r2: 90, speed: 0.76, gapRad: 0.055,
          pattern: ['armored', 'nova', 'normal', 'prism', null, 'armored', 'nova', 'normal', 'prism', null]
        },
        {
          r1: 98, r2: 124, speed: -0.68, gapRad: 0.05,
          pattern: ['normal', 'armored', 'nova', 'normal', 'normal', null, 'normal', 'armored', 'nova', 'normal', 'normal', null]
        },
        {
          r1: 132, r2: 158, speed: 0.58, gapRad: 0.048,
          pattern: ['armored', 'normal', 'prism', 'normal', 'armored', 'nova', null, 'armored', 'normal', 'prism', 'normal', 'armored', 'nova', null]
        },
        {
          r1: 166, r2: 192, speed: -0.50, gapRad: 0.045,
          pattern: ['normal', 'nova', 'armored', 'normal', null, 'normal', 'prism', 'normal', 'normal', 'nova', 'armored', 'normal', null, 'normal', 'prism', 'normal']
        }
      ]
    },
    // Stage 10: BOSS — CHRONO OVERLORD
    {
      name: 'CHRONO OVERLORD',
      coreHp: 20,
      isBoss: true,
      bossInterval: 3.6,
      orbSpeed: 388,
      rings: [
        {
          r1: 66, r2: 80, speed: 0.80, gapRad: 0.075,
          pattern: ['shield', null, null, 'shield', null, null, 'shield', null, null]
        },
        {
          r1: 90, r2: 118, speed: -0.56, gapRad: 0.05,
          pattern: ['armored', 'nova', 'armored', 'prism', 'armored', 'nova', 'armored', 'prism', 'armored', 'nova', 'armored', 'prism']
        },
        {
          r1: 128, r2: 156, speed: 0.48, gapRad: 0.048,
          pattern: ['normal', 'armored', 'nova', 'normal', 'armored', 'normal', null, 'normal', 'armored', 'nova', 'normal', 'armored', 'normal', null]
        },
        {
          r1: 166, r2: 194, speed: -0.42, gapRad: 0.045,
          pattern: ['armored', 'normal', 'normal', 'prism', 'nova', 'normal', 'armored', null, 'armored', 'normal', 'normal', 'prism', 'nova', 'normal', 'armored', null]
        }
      ]
    }
  ];

  function buildRingFromSpec(spec, ringIndex, theme, speedMult) {
    const count = spec.pattern.length;
    const slotSpan = TWO_PI / count;
    const gap = Math.min(spec.gapRad || 0.05, slotSpan * 0.35);
    const bricks = [];

    for (let i = 0; i < count; i++) {
      const type = spec.pattern[i];
      if (!type) continue;
      const a0 = i * slotSpan + gap * 0.5;
      const a1 = (i + 1) * slotSpan - gap * 0.5;
      const hp = type === 'armored' ? 2 : type === 'shield' ? 999 : 1;
      const color =
        type === 'normal'
          ? (ringIndex % 2 === 0 ? theme.primary : theme.secondary)
          : type === 'armored'
            ? '#9eb7e0'
            : type === 'nova'
              ? '#ff465e'
              : type === 'prism'
                ? '#c97bff'
                : '#ffd854';

      bricks.push({
        id: 'r' + ringIndex + '_b' + i,
        type: type,
        a0: a0,
        a1: a1,
        hp: hp,
        maxHp: hp,
        alive: true,
        color: color,
        flash: 0,
        stunTimer: 0
      });
    }

    return {
      r1: spec.r1,
      r2: spec.r2,
      angle: ringIndex * 0.31,
      speed: spec.speed * (speedMult || 1),
      baseSpeed: spec.speed * (speedMult || 1),
      bricks: bricks
    };
  }

  function createStage(stageNum) {
    const isOverdrive = stageNum > HANDCRAFTED_STAGES.length;
    const baseIndex = (stageNum - 1) % HANDCRAFTED_STAGES.length;
    const tier = Math.floor((stageNum - 1) / HANDCRAFTED_STAGES.length);
    const def = HANDCRAFTED_STAGES[baseIndex];
    const theme = STAGE_THEMES[baseIndex];

    const speedMult = 1 + tier * 0.14;
    const rings = def.rings.map(function (rSpec, idx) {
      return buildRingFromSpec(rSpec, idx, theme, speedMult);
    });

    const coreHp = def.coreHp + tier * (def.isBoss ? 6 : 2);
    const orbSpeed = Math.min(470, def.orbSpeed + tier * 24);

    return {
      stageNum: stageNum,
      name: isOverdrive ? 'OVERDRIVE ' + def.name : def.name,
      isOverdrive: isOverdrive,
      isBoss: def.isBoss,
      coreRadius: def.isBoss ? BOSS_CORE_RADIUS : CORE_RADIUS,
      coreHp: coreHp,
      coreMaxHp: coreHp,
      bossInterval: def.isBoss ? Math.max(2.3, (def.bossInterval || 4.0) - tier * 0.35) : 0,
      bossPhase2: false,
      orbSpeed: orbSpeed,
      theme: theme,
      rings: rings
    };
  }

  function createTutorialStage(step) {
    const theme = STAGE_THEMES[0];
    if (step === 1) {
      return {
        stageNum: 0,
        name: 'ORBIT CALIBRATION',
        isOverdrive: false,
        isBoss: false,
        coreRadius: 34,
        coreHp: 1,
        coreMaxHp: 1,
        bossInterval: 0,
        bossPhase2: false,
        orbSpeed: 285,
        theme: theme,
        rings: []
      };
    }
    if (step === 2) {
      return {
        stageNum: 0,
        name: 'ORBITAL DEFLECTION',
        isOverdrive: false,
        isBoss: false,
        coreRadius: 34,
        coreHp: 99,
        coreMaxHp: 99,
        bossInterval: 0,
        bossPhase2: false,
        orbSpeed: 295,
        theme: theme,
        rings: [
          buildRingFromSpec(
            {
              r1: 92, r2: 128, speed: 0.22, gapRad: 0.09,
              pattern: ['normal', 'normal', 'normal', 'normal', 'normal', 'normal']
            },
            0,
            theme,
            1
          )
        ]
      };
    }
    // Step 3: Chrono Catch & Super-Shot into Core
    return {
      stageNum: 0,
      name: 'CHRONO SUPER-SHOT',
      isOverdrive: false,
      isBoss: false,
      coreRadius: 40,
      coreHp: 1,
      coreMaxHp: 1,
      bossInterval: 0,
      bossPhase2: false,
      orbSpeed: 295,
      theme: STAGE_THEMES[1],
      rings: [
        buildRingFromSpec(
          {
            r1: 94, r2: 124, speed: 0.18, gapRad: 0.06,
            pattern: ['normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal']
          },
          0,
          STAGE_THEMES[1],
          1
        )
      ]
    };
  }

  function countDestructibleBricks(rings) {
    let n = 0;
    for (let i = 0; i < rings.length; i++) {
      const bricks = rings[i].bricks;
      for (let j = 0; j < bricks.length; j++) {
        if (bricks[j].alive && bricks[j].type !== 'shield') n++;
      }
    }
    return n;
  }

  // Export core pure math & stage builders for verification in jsc and browser inspection
  const ChronoBreakerCore = {
    ARENA_RADIUS: ARENA_RADIUS,
    PADDLE_RADIUS: PADDLE_RADIUS,
    PADDLE_THICKNESS: PADDLE_THICKNESS,
    ORB_RADIUS: ORB_RADIUS,
    CORE_RADIUS: CORE_RADIUS,
    BOSS_CORE_RADIUS: BOSS_CORE_RADIUS,
    BASE_PADDLE_HALF_ARC: BASE_PADDLE_HALF_ARC,
    HANDCRAFTED_STAGES: HANDCRAFTED_STAGES,
    clamp: clamp,
    normalizeAngle: normalizeAngle,
    angleDiff: angleDiff,
    circleVsAnnularSector: circleVsAnnularSector,
    computePaddleBounce: computePaddleBounce,
    findNovaBlastNeighbors: findNovaBlastNeighbors,
    createStage: createStage,
    createTutorialStage: createTutorialStage,
    countDestructibleBricks: countDestructibleBricks
  };
  globalScope.ChronoBreakerCore = ChronoBreakerCore;

  // Exit cleanly when running headless in jsc (no DOM)
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  /* =========================================================================
   * 2. PROCEDURAL WEB AUDIO API SOUND ENGINE
   * ========================================================================= */
  const CHIME_SCALE = [
    329.63, 369.99, 415.30, 493.88, 554.37, 659.25,
    739.99, 830.61, 987.77, 1108.73, 1318.51, 1479.98
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.magnetNodes = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 8;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);

        // Prebuild reusable 0.6s noise buffer for Nova booms & laser crackle
        const len = Math.floor(this.ctx.sampleRate * 0.6);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      } catch (e) {
        this.ctx = null;
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
      }
      if (this.muted) this.stopMagnetHum();
    }

    ready() {
      if (this.muted) return false;
      if (!this.ctx) this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return true;
    }

    playBrickHit(combo) {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const idx = clamp((combo || 1) - 1, 0, CHIME_SCALE.length - 1);
      const freq = CHIME_SCALE[idx];

      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.09);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.22, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.17);
      osc2.stop(now + 0.12);
    }

    playArmorClink() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1420, now);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.11);
      osc2.stop(now + 0.11);
    }

    playNovaBoom() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;

      // Sub-bass drop
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(148, now);
      sub.frequency.exponentialRampToValueAtTime(30, now + 0.42);
      subGain.gain.setValueAtTime(0.55, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      sub.connect(subGain);
      subGain.connect(this.master);
      sub.start(now);
      sub.stop(now + 0.46);

      // Low-pass filtered explosion burst
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(140, now + 0.36);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.38, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

        src.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.master);
        src.start(now);
        src.stop(now + 0.4);
      }
    }

    playPaddleBounce() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.07);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playMagnetCatch() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;

      // Futuristic magnetic lock sweep
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(380, now);
      filter.frequency.exponentialRampToValueAtTime(1200, now + 0.14);
      filter.Q.value = 4.5;

      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.19);

      this.startMagnetHum();
    }

    startMagnetHum() {
      if (!this.ready() || this.magnetNodes) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(128, now);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(9.5, now);
      lfoGain.gain.setValueAtTime(18, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.Q.value = 5;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.08);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      lfo.start(now);
      this.magnetNodes = { osc: osc, lfo: lfo, gain: gain };
    }

    stopMagnetHum() {
      if (!this.magnetNodes || !this.ctx) {
        this.magnetNodes = null;
        return;
      }
      const nodes = this.magnetNodes;
      this.magnetNodes = null;
      try {
        const now = this.ctx.currentTime;
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setTargetAtTime(0.0001, now, 0.025);
        nodes.osc.stop(now + 0.09);
        nodes.lfo.stop(now + 0.09);
      } catch (e) {}
    }

    playSuperLaunch() {
      this.stopMagnetHum();
      if (!this.ready()) return;
      const now = this.ctx.currentTime;

      // Plasma railgun downward chirp
      const laser = this.ctx.createOscillator();
      const laserGain = this.ctx.createGain();
      laser.type = 'sawtooth';
      laser.frequency.setValueAtTime(1380, now);
      laser.frequency.exponentialRampToValueAtTime(175, now + 0.24);
      laserGain.gain.setValueAtTime(0.28, now);
      laserGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.24);

      laser.connect(filter);
      filter.connect(laserGain);
      laserGain.connect(this.master);
      laser.start(now);
      laser.stop(now + 0.27);

      // Sub kick
      const punch = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(190, now);
      punch.frequency.exponentialRampToValueAtTime(48, now + 0.16);
      pGain.gain.setValueAtTime(0.42, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      punch.connect(pGain);
      pGain.connect(this.master);
      punch.start(now);
      punch.stop(now + 0.19);
    }

    playPowerUp() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + i * 0.045;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.17);
      }
    }

    playShieldSave() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(960, now + 0.18);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playCoreHit(isSuper) {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isSuper ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(isSuper ? 520 : 340, now);
      osc.frequency.exponentialRampToValueAtTime(isSuper ? 110 : 140, now + 0.22);
      gain.gain.setValueAtTime(isSuper ? 0.36 : 0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    playCitadelBreach() {
      this.stopMagnetHum();
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      this.playNovaBoom();

      const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
      for (let i = 0; i < chord.length; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + i * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chord[i], t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.58);
      }
    }

    playLifeLost() {
      this.stopMagnetHum();
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.42);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.46);
    }

    playTutorialChime() {
      if (!this.ready()) return;
      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + i * 0.065;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.23);
      }
    }
  }

  /* =========================================================================
   * 3. SAFE LOCALSTORAGE PERSISTENCE
   * ========================================================================= */
  const STORAGE_KEYS = {
    bestScore: 'chrono_breaker_best_score',
    bestStage: 'chrono_breaker_best_stage',
    tutorialDone: 'chrono_breaker_tutorial_done',
    muted: 'chrono_breaker_muted'
  };

  function readStorage(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      window.localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  /* =========================================================================
   * 4. MAIN GAME ENGINE & RENDERER
   * ========================================================================= */
  const POWERUP_META = {
    MULTI: { color: '#38f2ff', label: 'MULTI +2' },
    WIDE: { color: '#39ff9e', label: 'WIDE ARC' },
    SHIELD: { color: '#ffd854', label: '360° SHIELD' },
    PULSE: { color: '#ff45b8', label: 'PULSE PIERCE' }
  };
  const POWERUP_TYPES = ['MULTI', 'WIDE', 'SHIELD', 'PULSE'];

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const sound = new SoundEngine();

  // DOM References
  const ui = {
    hudLeft: document.getElementById('hud-left'),
    hudRight: document.getElementById('hud-right'),
    bottomHint: document.getElementById('bottom-hint'),
    score: document.getElementById('hud-score'),
    best: document.getElementById('hud-best'),
    combo: document.getElementById('hud-combo'),
    stageNum: document.getElementById('hud-stage-num'),
    stageTag: document.getElementById('hud-stage-tag'),
    stageName: document.getElementById('hud-stage-name'),
    coreBar: document.getElementById('hud-core-bar'),
    coreText: document.getElementById('hud-core-text'),
    bricks: document.getElementById('hud-bricks'),
    lives: document.getElementById('hud-lives'),
    chronoBar: document.getElementById('hud-chrono-bar'),
    chronoStatus: document.getElementById('hud-chrono-status'),
    powerups: document.getElementById('hud-powerups'),
    btnTutorialHud: document.getElementById('btn-tutorial-hud'),
    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause'),
    tutorialBanner: document.getElementById('tutorial-banner'),
    tutorialStepPill: document.getElementById('tutorial-step-pill'),
    tutorialText: document.getElementById('tutorial-text'),
    tutorialProgressFill: document.getElementById('tutorial-progress-fill'),
    tutorialProgressText: document.getElementById('tutorial-progress-text'),
    btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
    stageBanner: document.getElementById('stage-banner'),
    stageBannerSub: document.getElementById('stage-banner-sub'),
    stageBannerMain: document.getElementById('stage-banner-main'),
    overlayTitle: document.getElementById('overlay-title'),
    titleStats: document.getElementById('title-stats'),
    titleBestScore: document.getElementById('title-best-score'),
    titleBestStage: document.getElementById('title-best-stage'),
    titleFirstHint: document.getElementById('title-first-hint'),
    btnPlay: document.getElementById('btn-play'),
    btnTutorialTitle: document.getElementById('btn-tutorial-title'),
    overlayPause: document.getElementById('overlay-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseTutorial: document.getElementById('btn-pause-tutorial'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseTitle: document.getElementById('btn-pause-title'),
    overlayVictory: document.getElementById('overlay-victory'),
    vicScore: document.getElementById('vic-score'),
    vicCombo: document.getElementById('vic-combo'),
    btnEndless: document.getElementById('btn-endless'),
    btnVicRestart: document.getElementById('btn-vic-restart'),
    overlayGameOver: document.getElementById('overlay-gameover'),
    goNewBest: document.getElementById('go-new-best'),
    goScore: document.getElementById('go-score'),
    goBest: document.getElementById('go-best'),
    goStage: document.getElementById('go-stage'),
    goCombo: document.getElementById('go-combo'),
    btnRetry: document.getElementById('btn-retry'),
    btnGoTutorial: document.getElementById('btn-go-tutorial'),
    btnGoTitle: document.getElementById('btn-go-title')
  };

  // Persistent Stats
  let bestScore = parseInt(readStorage(STORAGE_KEYS.bestScore, '0'), 10) || 0;
  let bestStage = parseInt(readStorage(STORAGE_KEYS.bestStage, '1'), 10) || 1;
  let tutorialDone = readStorage(STORAGE_KEYS.tutorialDone, '0') === '1';
  const savedMuted = readStorage(STORAGE_KEYS.muted, '0') === '1';
  sound.setMuted(savedMuted);

  // Viewport & Arena Transform
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  let arenaCx = viewW * 0.5;
  let arenaCy = viewH * 0.5;
  let arenaScale = 1;

  // Background Starfield
  const stars = [];
  for (let i = 0; i < 85; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random(),
      size: 0.7 + Math.random() * 1.7,
      alpha: 0.18 + Math.random() * 0.55,
      twinkleSpeed: 0.7 + Math.random() * 2.2,
      phase: Math.random() * TWO_PI
    });
  }

  // Mutable Game State
  const state = {
    mode: 'title', // 'title' | 'tutorial' | 'playing' | 'paused' | 'stage_clear' | 'victory' | 'gameover'
    prevModeBeforePause: 'playing',
    time: 0,
    timeScale: 1,
    hitstop: 0,
    shake: 0,
    score: 0,
    runHadNewBest: false,
    lives: 3,
    maxLives: 5,
    combo: 0,
    maxCombo: 1,
    comboTimer: 0,
    stageNum: 1,
    stage: createStage(1),
    stageTransitionTimer: 0,
    pendingNextStage: null,
    bannerTimer: 0,
    coreFlash: 0,
    coreExposedNotified: false,
    bossFireTimer: 3.5,
    bossTelegraph: 0,
    shieldFlash: 0,

    // Paddle & Input
    paddleAngle: Math.PI * 0.5, // starts at bottom
    paddleTargetAngle: Math.PI * 0.5,
    paddleAngVel: 0,
    paddleHalfArc: BASE_PADDLE_HALF_ARC,
    controlMode: 'mouse',
    mouseActive: false,
    mouseX: 0,
    mouseY: 0,
    keys: { left: false, right: false, space: false },
    pointerDown: false,
    chronoHold: false,
    launchConsumed: false,
    chronoEnergy: 100,
    chronoGlow: 0,

    // Power-Up Timers
    wideTimer: 0,
    pulseTimer: 0,
    shieldActive: false,

    // Entities
    orbs: [],
    powerups: [],
    bolts: [],
    particles: [],
    shockwaves: [],
    popups: [],

    // Tutorial State
    tutorial: {
      step: 1,
      sweepAccum: 0,
      lastAngle: Math.PI * 0.5,
      bricksBroken: 0,
      hasCaught: false,
      stepDoneDelay: 0
    }
  };

  /* ================= LAYOUT & RESIZE ================= */
  function updateArenaTransform() {
    const isTutorial = state.mode === 'tutorial' || (state.mode === 'paused' && state.prevModeBeforePause === 'tutorial');
    const wide = viewW / Math.max(1, viewH) >= 1.28;
    const topPad = isTutorial && wide ? 106 : 24;
    const bottomPad = isTutorial && !wide ? 116 : 36;
    const sideHudReserve = wide ? Math.min(252, viewW * 0.215) : 18;

    const availW = Math.max(180, viewW - sideHudReserve * 2);
    const availH = Math.max(180, viewH - topPad - bottomPad);
    const pxRadius = Math.min(availW, availH) * 0.485;

    arenaCx = viewW * 0.5;
    arenaCy = topPad + availH * 0.5;
    arenaScale = pxRadius / ARENA_RADIUS;
  }

  function handleResize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(1, Math.floor(viewW * dpr));
    canvas.height = Math.max(1, Math.floor(viewH * dpr));
    updateArenaTransform();
  }

  /* ================= ENTITY HELPERS ================= */
  function createOrb(angle, speed, docked) {
    const r = PADDLE_RADIUS - PADDLE_THICKNESS * 0.5 - ORB_RADIUS - 3;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    return {
      x: x,
      y: y,
      vx: -Math.cos(angle) * speed,
      vy: -Math.sin(angle) * speed,
      speed: speed,
      docked: !!docked,
      caught: false,
      catchTime: 0,
      superShot: false,
      superTimer: 0,
      superPierceLeft: 0,
      trail: [],
      hitCooldowns: Object.create(null),
      noHitTimer: 0
    };
  }

  function addShockwave(x, y, maxR, color, lineWidth) {
    state.shockwaves.push({
      x: x,
      y: y,
      r: 8,
      maxR: maxR,
      color: color,
      lineWidth: lineWidth || 3.5,
      life: 0,
      maxLife: 0.42
    });
  }

  function addPopup(x, y, text, color, scale) {
    state.popups.push({
      x: x,
      y: y,
      vy: -36,
      text: text,
      color: color || '#ffffff',
      scale: scale || 1,
      life: 0,
      maxLife: 0.95
    });
  }

  function spawnShards(x, y, color, count, speedScale) {
    const mult = speedScale || 1;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * TWO_PI;
      const spd = (55 + Math.random() * 195) * mult;
      state.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.2 + Math.random() * 4.8,
        rot: Math.random() * TWO_PI,
        vrot: (Math.random() - 0.5) * 14,
        color: color,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.42,
        shard: i % 2 === 0
      });
    }
  }

  function spawnPowerUpDrop(x, y) {
    const r = Math.hypot(x, y) || 1;
    const ux = x / r;
    const uy = y / r;
    // Slight preference to useful power-ups; avoid stacking SHIELD if already active
    let pool = POWERUP_TYPES;
    if (state.shieldActive) {
      pool = ['MULTI', 'WIDE', 'PULSE'];
    }
    const type = pool[Math.floor(Math.random() * pool.length)];
    state.powerups.push({
      type: type,
      x: x,
      y: y,
      vx: ux * 78,
      vy: uy * 78,
      rot: 0,
      radius: 13,
      alive: true
    });
  }

  function showBanner(sub, main, duration, isBossAlert) {
    ui.stageBannerSub.textContent = sub;
    ui.stageBannerMain.textContent = main;
    ui.stageBanner.classList.toggle('boss-alert', !!isBossAlert);
    ui.stageBanner.classList.remove('hidden');
    state.bannerTimer = duration || 1.8;
  }

  function addShake(amount) {
    state.shake = Math.min(18, Math.max(state.shake, amount));
  }

  function addScore(points, x, y, customLabel) {
    if (state.mode === 'tutorial') return;
    const mult = Math.max(1, Math.min(8, state.combo));
    const total = Math.round(points * mult);
    state.score += total;
    if (state.score > bestScore) {
      bestScore = state.score;
      state.runHadNewBest = true;
      writeStorage(STORAGE_KEYS.bestScore, bestScore);
    }
    if (x !== undefined && y !== undefined) {
      addPopup(x, y, customLabel || ('+' + total), mult >= 4 ? '#ffd854' : '#e8f8ff', mult >= 4 ? 1.1 : 0.95);
    }
  }

  function registerCombo() {
    state.combo = Math.min(8, state.combo + 1);
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    state.comboTimer = 2.1;
    ui.combo.classList.remove('pop');
    void ui.combo.offsetWidth;
    ui.combo.classList.add('pop');
  }

  /* ================= GAME FLOW & STAGE TRANSITIONS ================= */
  function syncOverlays() {
    const inGameHud =
      state.mode === 'playing' ||
      state.mode === 'tutorial' ||
      state.mode === 'stage_clear' ||
      state.mode === 'paused';

    ui.hudLeft.classList.toggle('hidden', !inGameHud);
    ui.hudRight.classList.toggle('hidden', !inGameHud);
    ui.bottomHint.classList.toggle('hidden', !inGameHud);

    const showTut = state.mode === 'tutorial' || (state.mode === 'paused' && state.prevModeBeforePause === 'tutorial');
    ui.tutorialBanner.classList.toggle('hidden', !showTut);

    ui.overlayTitle.classList.toggle('hidden', state.mode !== 'title');
    ui.overlayPause.classList.toggle('hidden', state.mode !== 'paused');
    ui.overlayVictory.classList.toggle('hidden', state.mode !== 'victory');
    ui.overlayGameOver.classList.toggle('hidden', state.mode !== 'gameover');

    updateArenaTransform();
    refreshTitleMeta();
    refreshMuteButton();
    refreshHUD();
  }

  function refreshTitleMeta() {
    if (bestScore > 0) {
      ui.titleStats.classList.remove('hidden');
      ui.titleBestScore.textContent = bestScore.toLocaleString();
      ui.titleBestStage.textContent = String(bestStage);
    } else {
      ui.titleStats.classList.add('hidden');
    }
    ui.titleFirstHint.classList.toggle('hidden', tutorialDone);
  }

  function refreshMuteButton() {
    ui.btnMute.textContent = sound.muted ? 'SFX: OFF' : 'SFX: ON';
    ui.btnMute.classList.toggle('muted', sound.muted);
  }

  function loadStage(stageNum, keepPowerups) {
    sound.stopMagnetHum();
    state.stageNum = stageNum;
    state.stage = createStage(stageNum);
    state.coreFlash = 0;
    state.coreExposedNotified = false;
    state.bossFireTimer = state.stage.isBoss ? 2.8 : 0;
    state.bossTelegraph = 0;
    state.powerups = [];
    state.bolts = [];
    state.chronoHold = false;
    state.launchConsumed = false;
    state.chronoEnergy = Math.max(state.chronoEnergy, 85);

    if (!keepPowerups) {
      state.wideTimer = 0;
      state.pulseTimer = 0;
      state.shieldActive = false;
    }

    if (stageNum > bestStage) {
      bestStage = stageNum;
      writeStorage(STORAGE_KEYS.bestStage, bestStage);
    }

    // Spawn 1 docked orb ready on the paddle
    state.orbs = [createOrb(state.paddleAngle, state.stage.orbSpeed, true)];

    const sub = state.stage.isBoss
      ? 'WARNING — BOSS REACTOR'
      : state.stage.isOverdrive
        ? 'ENDLESS OVERDRIVE • STAGE ' + stageNum
        : 'STAGE ' + stageNum + ' / 10';
    showBanner(sub, state.stage.name, 1.85, state.stage.isBoss);
    refreshHUD();
  }

  function startNewRun() {
    sound.init();
    state.mode = 'playing';
    state.score = 0;
    state.runHadNewBest = false;
    state.lives = 3;
    state.combo = 0;
    state.maxCombo = 1;
    state.comboTimer = 0;
    state.chronoEnergy = 100;
    state.wideTimer = 0;
    state.pulseTimer = 0;
    state.shieldActive = false;
    state.particles = [];
    state.shockwaves = [];
    state.popups = [];
    state.paddleAngle = Math.PI * 0.5;
    state.paddleTargetAngle = Math.PI * 0.5;
    loadStage(1, false);
    syncOverlays();
  }

  function startTutorial() {
    sound.init();
    sound.stopMagnetHum();
    state.mode = 'tutorial';
    state.score = 0;
    state.lives = 3;
    state.combo = 0;
    state.comboTimer = 0;
    state.chronoEnergy = 100;
    state.wideTimer = 0;
    state.pulseTimer = 0;
    state.shieldActive = false;
    state.powerups = [];
    state.bolts = [];
    state.particles = [];
    state.shockwaves = [];
    state.popups = [];
    state.paddleAngle = Math.PI * 0.5;
    state.paddleTargetAngle = Math.PI * 0.5;
    state.chronoHold = false;
    state.launchConsumed = false;

    setupTutorialStep(1);
    syncOverlays();
  }

  function setupTutorialStep(step) {
    sound.stopMagnetHum();
    state.tutorial.step = step;
    state.tutorial.stepDoneDelay = 0;
    state.tutorial.sweepAccum = 0;
    state.tutorial.lastAngle = state.paddleAngle;
    state.tutorial.bricksBroken = 0;
    state.tutorial.hasCaught = false;
    state.stage = createTutorialStage(step);
    state.stageNum = 0;
    state.chronoEnergy = 100;
    state.orbs = [];
    state.powerups = [];
    state.bolts = [];

    if (step === 1) {
      ui.tutorialStepPill.textContent = 'STEP 1 / 3';
      ui.tutorialText.textContent = 'Move your Mouse (or A / D) to orbit your curved paddle around the arena rim!';
      ui.tutorialProgressFill.style.width = '0%';
      ui.tutorialProgressText.textContent = '0° / 90°';
      showBanner('INTERACTIVE WARM-UP', 'STEP 1: ORBIT PADDLE', 1.35, false);
    } else if (step === 2) {
      ui.tutorialStepPill.textContent = 'STEP 2 / 3';
      ui.tutorialText.textContent = 'Bounce the plasma orb to shatter 3 glowing tutorial bricks!';
      ui.tutorialProgressFill.style.width = '0%';
      ui.tutorialProgressText.textContent = '0 / 3 Bricks';
      const orb = createOrb(state.paddleAngle, state.stage.orbSpeed, false);
      // Slight angled launch so it hits a brick right away and rebounds naturally
      const aimAngle = state.paddleAngle + Math.PI + 0.16;
      orb.vx = Math.cos(aimAngle) * orb.speed;
      orb.vy = Math.sin(aimAngle) * orb.speed;
      state.orbs = [orb];
      showBanner('WARM-UP STEP 2', 'SHATTER 3 BRICKS', 1.25, false);
    } else if (step === 3) {
      ui.tutorialStepPill.textContent = 'STEP 3 / 3';
      ui.tutorialText.textContent =
        'HOLD Left-Click or SPACE as the orb hits your paddle to Magnet-Catch, aim at the center core, and RELEASE for a Super-Shot!';
      ui.tutorialProgressFill.style.width = '10%';
      ui.tutorialProgressText.textContent = 'Hold Click / Space to Catch';

      // Spawn orb travelling gently outward straight toward the player's paddle!
      const pAng = state.paddleAngle;
      const startR = 136;
      const orb = createOrb(pAng, 255, false);
      orb.x = Math.cos(pAng) * startR;
      orb.y = Math.sin(pAng) * startR;
      orb.vx = Math.cos(pAng) * 165;
      orb.vy = Math.sin(pAng) * 165;
      state.orbs = [orb];
      showBanner('SIGNATURE MOVE', 'CHRONO CATCH & SUPER-SHOT', 1.45, false);
    }
    refreshHUD();
  }

  function finishTutorialToStage1(breached) {
    tutorialDone = true;
    writeStorage(STORAGE_KEYS.tutorialDone, '1');
    sound.stopMagnetHum();
    state.mode = 'playing';
    state.score = 0;
    state.runHadNewBest = false;
    state.lives = 3;
    state.combo = 0;
    state.maxCombo = 1;
    state.comboTimer = 0;
    state.chronoEnergy = 100;
    state.wideTimer = 0;
    state.pulseTimer = 0;
    state.shieldActive = false;
    loadStage(1, false);
    if (breached) {
      showBanner('TRAINING COMPLETE', 'CITADEL BREACHED — STAGE 1', 2.2, false);
    }
    syncOverlays();
  }

  function triggerCitadelBreach() {
    sound.playCitadelBreach();
    addShake(16);
    state.hitstop = 0.055;
    addShockwave(0, 0, ARENA_RADIUS * 1.1, '#38f2ff', 6);
    addShockwave(0, 0, ARENA_RADIUS * 0.85, '#ff45b8', 4);
    spawnShards(0, 0, '#ffffff', 28, 1.5);
    spawnShards(0, 0, state.stage.theme.primary, 34, 1.35);

    // Tutorial Step 3 Completion
    if (state.mode === 'tutorial') {
      // Shatter all tutorial bricks dramatically
      for (let ri = 0; ri < state.stage.rings.length; ri++) {
        const ring = state.stage.rings[ri];
        const rMid = (ring.r1 + ring.r2) * 0.5;
        for (let bi = 0; bi < ring.bricks.length; bi++) {
          const b = ring.bricks[bi];
          if (!b.alive) continue;
          b.alive = false;
          const aMid = (b.a0 + b.a1) * 0.5 + ring.angle;
          spawnShards(rMid * Math.cos(aMid), rMid * Math.sin(aMid), b.color, 10, 1.1);
        }
      }
      ui.tutorialProgressFill.style.width = '100%';
      ui.tutorialProgressText.textContent = 'CITADEL BREACHED!';
      state.mode = 'stage_clear';
      state.stageTransitionTimer = 1.65;
      state.pendingNextStage = 'tutorial_complete';
      showBanner('WARM-UP COMPLETE', 'CITADEL BREACHED — STAGE 1', 1.8, false);
      return;
    }

    // Regular / Boss Stage Breach: detonate all remaining bricks for bonus!
    let bonusBricks = 0;
    for (let ri = 0; ri < state.stage.rings.length; ri++) {
      const ring = state.stage.rings[ri];
      const rMid = (ring.r1 + ring.r2) * 0.5;
      for (let bi = 0; bi < ring.bricks.length; bi++) {
        const b = ring.bricks[bi];
        if (!b.alive) continue;
        b.alive = false;
        const aMid = (b.a0 + b.a1) * 0.5 + ring.angle;
        const bx = rMid * Math.cos(aMid);
        const by = rMid * Math.sin(aMid);
        spawnShards(bx, by, b.color, 7, 1.05);
        if (b.type !== 'shield') bonusBricks++;
      }
    }

    const stageBonus = 600 + state.stageNum * 150 + bonusBricks * 50;
    addScore(stageBonus, 0, -24, 'CORE BREACH +' + stageBonus);

    // Award +1 Orbital Core on Boss defeat (up to maxLives)
    if (state.stage.isBoss && state.lives < state.maxLives) {
      state.lives++;
      addPopup(0, 26, '+1 ORBITAL CORE!', '#39ff9e', 1.25);
    }

    state.orbs = [];
    state.bolts = [];
    state.powerups = [];
    state.mode = 'stage_clear';
    state.stageTransitionTimer = 1.9;

    if (state.stageNum === HANDCRAFTED_STAGES.length) {
      state.pendingNextStage = 'victory';
      showBanner('FINAL BOSS DESTROYED', 'CHRONO OVERLORD BREACHED!', 2.0, false);
    } else {
      state.pendingNextStage = state.stageNum + 1;
      showBanner(
        'STAGE ' + state.stageNum + ' CLEARED',
        'CITADEL BREACHED — STAGE ' + (state.stageNum + 1),
        1.9,
        false
      );
    }
    refreshHUD();
  }

  function triggerGameOver() {
    sound.playLifeLost();
    state.mode = 'gameover';
    ui.goScore.textContent = state.score.toLocaleString();
    ui.goBest.textContent = bestScore.toLocaleString();
    ui.goStage.textContent = String(state.stageNum);
    ui.goCombo.textContent = 'x' + state.maxCombo;
    ui.goNewBest.classList.toggle('hidden', !state.runHadNewBest || state.score === 0);
    syncOverlays();
  }

  function togglePause() {
    if (state.mode === 'playing' || state.mode === 'tutorial') {
      sound.stopMagnetHum();
      state.prevModeBeforePause = state.mode;
      state.mode = 'paused';
      syncOverlays();
    } else if (state.mode === 'paused') {
      state.mode = state.prevModeBeforePause;
      syncOverlays();
    }
  }

  /* ================= BRICK DAMAGE & NOVA CHAIN ================= */
  function damageBrick(brick, ring, ringIndex, damage, fromNova, isSuper) {
    if (!brick.alive) return;

    // Boss Deflector Shields: normal hits bounce; Super-Shot stuns them open!
    if (brick.type === 'shield') {
      if (isSuper) {
        brick.stunTimer = 3.2;
        brick.flash = 1;
        sound.playArmorClink();
        addShake(5);
        const rMid = (ring.r1 + ring.r2) * 0.5;
        const aMid = (brick.a0 + brick.a1) * 0.5 + ring.angle;
        const sx = rMid * Math.cos(aMid);
        const sy = rMid * Math.sin(aMid);
        spawnShards(sx, sy, '#ffd854', 12, 1.1);
        addPopup(sx, sy, 'SHIELD STUNNED!', '#ffd854', 1.05);
      } else {
        brick.flash = 0.7;
        sound.playArmorClink();
      }
      return;
    }

    brick.hp -= damage;
    brick.flash = 1;
    const rMid = (ring.r1 + ring.r2) * 0.5;
    const aMid = (brick.a0 + brick.a1) * 0.5 + ring.angle;
    const bx = rMid * Math.cos(aMid);
    const by = rMid * Math.sin(aMid);

    // Recharge Chrono Energy on hits
    state.chronoEnergy = Math.min(100, state.chronoEnergy + (fromNova ? 4 : 8.5));

    if (brick.hp > 0) {
      sound.playArmorClink();
      spawnShards(bx, by, '#d6e6ff', 6, 0.75);
      addShake(2.2);
      return;
    }

    // Brick shattered!
    brick.alive = false;
    registerCombo();

    if (brick.type === 'nova') {
      sound.playNovaBoom();
      addShake(11);
      state.hitstop = Math.max(state.hitstop, 0.03);
      addShockwave(bx, by, 78, '#ff465e', 4.5);
      addShockwave(bx, by, 54, '#ffd854', 2.8);
      spawnShards(bx, by, '#ff465e', 18, 1.35);
      spawnShards(bx, by, '#ffd854', 10, 1.1);
      addScore(200, bx, by, fromNova ? 'NOVA CHAIN!' : 'NOVA BLAST!');

      // Blast neighbors on same ring and adjacent rings!
      const neighbors = findNovaBlastNeighbors(brick, ring, state.stage.rings, 66);
      for (let i = 0; i < neighbors.length; i++) {
        const nb = neighbors[i];
        if (nb.brick.alive) {
          damageBrick(nb.brick, nb.ring, nb.ringIndex, 2, true, false);
        }
      }
    } else if (brick.type === 'prism') {
      sound.playBrickHit(state.combo + 2);
      addShake(3.8);
      addShockwave(bx, by, 38, '#c97bff', 2.6);
      spawnShards(bx, by, '#38f2ff', 9, 1.0);
      spawnShards(bx, by, '#ff45b8', 9, 1.0);
      addScore(180, bx, by);
      spawnPowerUpDrop(bx, by);
    } else {
      sound.playBrickHit(state.combo);
      addShake(isSuper ? 4.2 : 2.5);
      spawnShards(bx, by, brick.color, brick.type === 'armored' ? 14 : 10, isSuper ? 1.2 : 0.95);
      addScore(brick.type === 'armored' ? 250 : 100, bx, by);
    }

    // Tutorial Step 2 Progress
    if (state.mode === 'tutorial' && state.tutorial.step === 2) {
      state.tutorial.bricksBroken++;
      const broken = Math.min(3, state.tutorial.bricksBroken);
      ui.tutorialProgressFill.style.width = Math.round((broken / 3) * 100) + '%';
      ui.tutorialProgressText.textContent = broken + ' / 3 Bricks';
      if (state.tutorial.bricksBroken >= 3 && state.tutorial.stepDoneDelay <= 0) {
        sound.playTutorialChime();
        state.tutorial.stepDoneDelay = 0.7;
        addPopup(0, -18, 'GREAT DEFLECTION!', '#39ff9e', 1.25);
      }
    }

    // Check if all destructible bricks are cleared -> expose Core Reactor!
    if (state.mode === 'playing' && !state.coreExposedNotified) {
      if (countDestructibleBricks(state.stage.rings) === 0) {
        state.coreExposedNotified = true;
        if (!state.stage.isBoss && state.stage.coreHp > 1) {
          state.stage.coreHp = 1;
        }
        addShockwave(0, 0, 110, '#ffd854', 3.5);
        addPopup(0, -52, 'CORE EXPOSED!', '#ffd854', 1.3);
      }
    }
  }

  function applyPowerUp(type, x, y) {
    sound.playPowerUp();
    addShockwave(x, y, 52, POWERUP_META[type].color, 3);
    addPopup(x, y - 10, POWERUP_META[type].label, POWERUP_META[type].color, 1.18);
    addScore(150);

    if (type === 'MULTI') {
      const source = state.orbs.find(function (o) { return !o.docked; }) || state.orbs[0];
      if (source) {
        const baseSpeed = state.stage.orbSpeed;
        const baseAngle = Math.atan2(source.vy, source.vx);
        const spreads = [-0.32, 0.32];
        for (let i = 0; i < spreads.length; i++) {
          if (state.orbs.length >= MAX_ACTIVE_ORBS) break;
          const clone = createOrb(state.paddleAngle, baseSpeed, false);
          clone.x = source.x;
          clone.y = source.y;
          clone.vx = Math.cos(baseAngle + spreads[i]) * baseSpeed;
          clone.vy = Math.sin(baseAngle + spreads[i]) * baseSpeed;
          state.orbs.push(clone);
        }
      }
    } else if (type === 'WIDE') {
      state.wideTimer = Math.min(22, state.wideTimer + 14);
    } else if (type === 'SHIELD') {
      state.shieldActive = true;
      state.shieldFlash = 1;
    } else if (type === 'PULSE') {
      state.pulseTimer = Math.min(15, state.pulseTimer + 9);
    }
  }

  /* ================= LAUNCH & CHRONO RELEASE ================= */
  function releaseCaughtOrbs() {
    let released = false;
    for (let i = 0; i < state.orbs.length; i++) {
      const orb = state.orbs[i];
      if (!orb.caught) continue;
      orb.caught = false;
      orb.superShot = true;
      orb.superTimer = 0.88;
      orb.superPierceLeft = 6;
      orb.hitCooldowns = Object.create(null);
      const launchSpeed = state.stage.orbSpeed * SUPER_ORB_SPEED_MULT;
      orb.speed = launchSpeed;
      // Fire dead-straight inward along the laser preview toward the Citadel Core!
      orb.vx = -Math.cos(state.paddleAngle) * launchSpeed;
      orb.vy = -Math.sin(state.paddleAngle) * launchSpeed;
      released = true;

      addShockwave(orb.x, orb.y, 64, '#38f2ff', 4);
      addShockwave(orb.x, orb.y, 44, '#ff45b8', 2.5);
      spawnShards(orb.x, orb.y, '#38f2ff', 14, 1.25);
      addPopup(orb.x * 0.75, orb.y * 0.75, 'SUPER-SHOT!', '#38f2ff', 1.2);
    }
    if (released) {
      state.timeScale = 1.0;
      sound.playSuperLaunch();
      addShake(6.5);
      if (state.mode !== 'tutorial') {
        state.chronoEnergy = Math.max(0, state.chronoEnergy - 18);
      }
    } else {
      sound.stopMagnetHum();
    }
  }

  function launchDockedOrbs() {
    let launched = false;
    for (let i = 0; i < state.orbs.length; i++) {
      const orb = state.orbs[i];
      if (!orb.docked) continue;
      orb.docked = false;
      const spd = state.stage.orbSpeed;
      orb.speed = spd;
      const ang = state.paddleAngle + Math.PI + clamp(state.paddleAngVel * 0.04, -0.18, 0.18);
      orb.vx = Math.cos(ang) * spd;
      orb.vy = Math.sin(ang) * spd;
      launched = true;
    }
    if (launched) {
      sound.playPaddleBounce();
    }
    return launched;
  }

  /* ================= PHYSICS UPDATE ================= */
  function updateTitleDemo(dt) {
    state.time += dt;
    for (let i = 0; i < state.stage.rings.length; i++) {
      state.stage.rings[i].angle = normalizeAngle(state.stage.rings[i].angle + state.stage.rings[i].speed * dt);
    }
    state.paddleAngle = normalizeAngle(state.paddleAngle + 0.45 * dt);
  }

  function updateSimulation(realDt) {
    state.time += realDt;

    // Banner decay
    if (state.bannerTimer > 0) {
      state.bannerTimer -= realDt;
      if (state.bannerTimer <= 0) {
        ui.stageBanner.classList.add('hidden');
      }
    }

    if (state.mode === 'title') {
      updateTitleDemo(realDt);
      return;
    }
    if (state.mode === 'paused' || state.mode === 'gameover' || state.mode === 'victory') {
      updateVisualFX(realDt * 0.4);
      return;
    }

    // Stage transition delay (after Citadel Breach)
    if (state.mode === 'stage_clear') {
      updateVisualFX(realDt);
      state.stageTransitionTimer -= realDt;
      if (state.stageTransitionTimer <= 0) {
        const next = state.pendingNextStage;
        state.pendingNextStage = null;
        if (next === 'tutorial_complete') {
          finishTutorialToStage1(true);
        } else if (next === 'victory') {
          state.mode = 'victory';
          ui.vicScore.textContent = state.score.toLocaleString();
          ui.vicCombo.textContent = 'x' + state.maxCombo;
          syncOverlays();
        } else if (typeof next === 'number') {
          state.mode = 'playing';
          loadStage(next, true);
          syncOverlays();
        }
      }
      return;
    }

    // Hitstop micro-freeze for meaty impact feel
    if (state.hitstop > 0) {
      state.hitstop -= realDt;
      updateVisualFX(realDt * 0.25);
      return;
    }

    // Determine Chrono-Slow time scale
    const hasCaughtOrb = state.orbs.some(function (o) { return o.caught; });
    const hasDockedOrb = state.orbs.some(function (o) { return o.docked; });
    const wantMagnet = state.chronoHold && !hasDockedOrb && (state.chronoEnergy > 4 || state.mode === 'tutorial');

    // Check if any outward-moving orb is approaching the rim while holding Magnet
    let orbApproaching = false;
    if (wantMagnet && !hasCaughtOrb) {
      for (let i = 0; i < state.orbs.length; i++) {
        const o = state.orbs[i];
        const r = Math.hypot(o.x, o.y);
        const radialVel = r > 1e-4 ? (o.x * o.vx + o.y * o.vy) / r : 0;
        if (r > PADDLE_RADIUS * 0.58 && radialVel > 0) {
          orbApproaching = true;
          break;
        }
      }
    }

    let targetScale = 1.0;
    if (hasCaughtOrb) {
      targetScale = 0.16;
    } else if (orbApproaching) {
      targetScale = 0.30;
    }
    state.timeScale += (targetScale - state.timeScale) * Math.min(1, realDt * 14);
    state.chronoGlow += ((hasCaughtOrb || wantMagnet ? 1 : 0) - state.chronoGlow) * Math.min(1, realDt * 10);

    // Chrono Energy drain & regen
    if (state.mode === 'tutorial') {
      state.chronoEnergy = 100;
    } else if (hasCaughtOrb) {
      state.chronoEnergy -= realDt * 42;
      if (state.chronoEnergy <= 0) {
        state.chronoEnergy = 0;
        releaseCaughtOrbs();
      }
    } else if (orbApproaching) {
      state.chronoEnergy = Math.max(0, state.chronoEnergy - realDt * 24);
    } else if (wantMagnet) {
      state.chronoEnergy = Math.max(0, state.chronoEnergy - realDt * 7);
    } else {
      state.chronoEnergy = Math.min(100, state.chronoEnergy + realDt * 15);
    }

    // If user released button while orb was caught, launch Super-Shot
    if (!state.chronoHold && hasCaughtOrb) {
      releaseCaughtOrbs();
    }

    const worldDt = realDt * state.timeScale;

    // Power-up timers (real time)
    if (state.wideTimer > 0) state.wideTimer = Math.max(0, state.wideTimer - realDt);
    if (state.pulseTimer > 0) state.pulseTimer = Math.max(0, state.pulseTimer - realDt);
    if (state.comboTimer > 0) {
      state.comboTimer -= realDt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.coreFlash > 0) state.coreFlash = Math.max(0, state.coreFlash - realDt * 4.5);
    if (state.shieldFlash > 0) state.shieldFlash = Math.max(0, state.shieldFlash - realDt * 3);

    // Smooth paddle arc width
    const targetHalfArc = BASE_PADDLE_HALF_ARC * (state.wideTimer > 0 ? WIDE_PADDLE_MULT : 1);
    state.paddleHalfArc += (targetHalfArc - state.paddleHalfArc) * Math.min(1, realDt * 10);

    // Update Paddle Position (Always responsive in realDt even during Chrono-Slow!)
    const prevPaddleAngle = state.paddleAngle;
    if (state.controlMode === 'keyboard') {
      // Starting at bottom rim (PI/2): Left/A slides visually left (+angle), Right/D slides visually right (-angle)
      const dir = (state.keys.left ? 1 : 0) - (state.keys.right ? 1 : 0);
      const kbSpeed = hasCaughtOrb ? 2.6 : 4.05;
      state.paddleAngle = normalizeAngle(state.paddleAngle + dir * kbSpeed * realDt);
      state.paddleTargetAngle = state.paddleAngle;
    } else if (state.mouseActive) {
      const diff = angleDiff(state.paddleTargetAngle, state.paddleAngle);
      const step = diff * Math.min(1, realDt * 24);
      state.paddleAngle = normalizeAngle(state.paddleAngle + step);
    }
    state.paddleAngVel = angleDiff(state.paddleAngle, prevPaddleAngle) / Math.max(0.001, realDt);

    // Tutorial Step 1: track total angular sweep
    if (state.mode === 'tutorial' && state.tutorial.step === 1) {
      const deltaSweep = Math.abs(angleDiff(state.paddleAngle, state.tutorial.lastAngle));
      state.tutorial.lastAngle = state.paddleAngle;
      state.tutorial.sweepAccum += deltaSweep;
      const deg = Math.min(90, Math.round((state.tutorial.sweepAccum * 180) / Math.PI));
      ui.tutorialProgressFill.style.width = Math.round((deg / 90) * 100) + '%';
      ui.tutorialProgressText.textContent = deg + '° / 90°';

      if (state.tutorial.sweepAccum >= Math.PI * 0.5 && state.tutorial.stepDoneDelay <= 0) {
        sound.playTutorialChime();
        state.tutorial.stepDoneDelay = 0.65;
        addPopup(0, -18, 'ORBIT LOCKED!', '#39ff9e', 1.3);
        addShockwave(0, 0, PADDLE_RADIUS, '#39ff9e', 3.5);
      }
    }

    // Handle Tutorial step transitions
    if (state.mode === 'tutorial' && state.tutorial.stepDoneDelay > 0) {
      state.tutorial.stepDoneDelay -= realDt;
      if (state.tutorial.stepDoneDelay <= 0) {
        if (state.tutorial.step === 1) {
          setupTutorialStep(2);
          return;
        } else if (state.tutorial.step === 2) {
          setupTutorialStep(3);
          return;
        }
      }
    }

    // Rotate Citadel Rings & update brick flashes/stuns
    for (let ri = 0; ri < state.stage.rings.length; ri++) {
      const ring = state.stage.rings[ri];
      ring.angle = normalizeAngle(ring.angle + ring.speed * worldDt);
      for (let bi = 0; bi < ring.bricks.length; bi++) {
        const b = ring.bricks[bi];
        if (b.flash > 0) b.flash = Math.max(0, b.flash - realDt * 5);
        if (b.stunTimer > 0) b.stunTimer = Math.max(0, b.stunTimer - worldDt);
      }
    }

    // Boss Reactor Counter-Bolt Attacks (Stages 5, 10, Overdrive Bosses)
    if (state.mode === 'playing' && state.stage.isBoss) {
      updateBossBehavior(worldDt);
    }

    // Update Orbs with Sub-stepping for Tunnel-Proof Collisions
    updateOrbs(worldDt, realDt, wantMagnet);

    // Update Falling Radial Power-Ups
    updatePowerUps(worldDt);

    // Update Boss Counter-Bolts
    updateBolts(worldDt);

    // Update Particles, Shockwaves & Popups
    updateVisualFX(realDt);
  }

  function updateBossBehavior(dt) {
    // Phase 2 trigger at <= 50% HP
    if (!state.stage.bossPhase2 && state.stage.coreHp <= state.stage.coreMaxHp * 0.5) {
      state.stage.bossPhase2 = true;
      sound.playNovaBoom();
      addShake(10);
      addShockwave(0, 0, 220, '#ff465e', 4.5);
      addPopup(0, -56, 'OVERDRIVE PHASE 2!', '#ff465e', 1.35);
      for (let i = 0; i < state.stage.rings.length; i++) {
        state.stage.rings[i].speed = -state.stage.rings[i].baseSpeed * 1.28;
      }
    }

    state.bossFireTimer -= dt;
    if (state.bossFireTimer <= 0.85 && state.bossFireTimer > 0) {
      state.bossTelegraph = 1 - state.bossFireTimer / 0.85;
    } else if (state.bossFireTimer <= 0) {
      state.bossTelegraph = 0;
      const interval = state.stage.bossPhase2 ? state.stage.bossInterval * 0.78 : state.stage.bossInterval;
      state.bossFireTimer = interval;

      // Fire 1 (or 2 in Phase 2) deflectable EMP Counter-Bolts toward the rim!
      const count = state.stage.bossPhase2 ? 2 : 1;
      const aimBase = state.paddleAngle + (Math.random() - 0.5) * 0.6;
      for (let i = 0; i < count; i++) {
        const ang = aimBase + (count === 2 ? (i === 0 ? -0.35 : 0.35) : 0);
        const r0 = state.stage.coreRadius + 6;
        state.bolts.push({
          x: Math.cos(ang) * r0,
          y: Math.sin(ang) * r0,
          vx: Math.cos(ang) * 145,
          vy: Math.sin(ang) * 145,
          deflected: false,
          radius: 7,
          alive: true
        });
      }
      addShockwave(0, 0, state.stage.coreRadius + 36, '#ff9c38', 2.8);
    }
  }

  function updateBolts(dt) {
    for (let i = state.bolts.length - 1; i >= 0; i--) {
      const bolt = state.bolts[i];
      if (!bolt.alive) {
        state.bolts.splice(i, 1);
        continue;
      }
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      const r = Math.hypot(bolt.x, bolt.y);

      if (!bolt.deflected) {
        // Check Paddle Parry!
        if (r >= PADDLE_RADIUS - PADDLE_THICKNESS - bolt.radius && r <= PADDLE_RADIUS + PADDLE_THICKNESS + bolt.radius) {
          const bAng = Math.atan2(bolt.y, bolt.x);
          if (Math.abs(angleDiff(bAng, state.paddleAngle)) <= state.paddleHalfArc + 0.08) {
            bolt.deflected = true;
            bolt.vx = -Math.cos(bAng) * 340;
            bolt.vy = -Math.sin(bAng) * 340;
            sound.playShieldSave();
            addShake(4);
            addShockwave(bolt.x, bolt.y, 44, '#39ff9e', 3);
            addPopup(bolt.x * 0.8, bolt.y * 0.8, 'COUNTER PARRY!', '#39ff9e', 1.12);
            continue;
          }
        }
        // Dissipate harmlessly at rim (small Chrono chip, never costs a life)
        if (r >= ARENA_RADIUS) {
          bolt.alive = false;
          spawnShards(bolt.x, bolt.y, '#ff9c38', 6, 0.7);
          state.chronoEnergy = Math.max(0, state.chronoEnergy - 12);
        }
      } else {
        // Deflected bolt slams back into Boss Core!
        if (r <= state.stage.coreRadius + bolt.radius) {
          bolt.alive = false;
          hitCoreReactor(2, true, bolt.x, bolt.y);
          addScore(400, 0, -34, 'PARRY HIT +400');
        }
      }
    }
  }

  function updatePowerUps(dt) {
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const p = state.powerups[i];
      if (!p.alive) {
        state.powerups.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += dt * 2.8;

      const r = Math.hypot(p.x, p.y);
      // Check Paddle Collection
      if (r >= PADDLE_RADIUS - PADDLE_THICKNESS - p.radius && r <= PADDLE_RADIUS + PADDLE_THICKNESS + p.radius) {
        const ang = Math.atan2(p.y, p.x);
        if (Math.abs(angleDiff(ang, state.paddleAngle)) <= state.paddleHalfArc + 0.09) {
          p.alive = false;
          applyPowerUp(p.type, p.x, p.y);
          state.powerups.splice(i, 1);
          continue;
        }
      }

      if (r > ARENA_RADIUS + 18) {
        state.powerups.splice(i, 1);
      }
    }
  }

  function hitCoreReactor(damage, isSuper, hitX, hitY) {
    // Tutorial Step 2 ignores core hits
    if (state.mode === 'tutorial' && state.tutorial.step === 2) {
      sound.playArmorClink();
      return;
    }
    // Tutorial Step 3 requires Super-Shot to breach the Core!
    if (state.mode === 'tutorial' && state.tutorial.step === 3 && !isSuper) {
      sound.playArmorClink();
      state.coreFlash = 0.6;
      addPopup(0, -50, 'USE SUPER-SHOT!', '#ffd854', 1.15);
      return;
    }

    state.stage.coreHp = Math.max(0, state.stage.coreHp - damage);
    state.coreFlash = 1;
    sound.playCoreHit(isSuper);
    addShake(isSuper ? 10 : 5.5);
    addShockwave(hitX, hitY, isSuper ? 95 : 54, isSuper ? '#ff45b8' : '#ffd854', isSuper ? 4.5 : 3);
    spawnShards(hitX, hitY, isSuper ? '#38f2ff' : '#ffd854', isSuper ? 18 : 10, 1.2);
    registerCombo();

    if (state.mode === 'playing') {
      addScore(isSuper ? 350 : 150, hitX, hitY - 12, isSuper ? 'CRIT CORE!' : 'CORE HIT!');
    }

    if (state.stage.coreHp <= 0) {
      triggerCitadelBreach();
    }
  }

  function updateOrbs(worldDt, realDt, wantMagnet) {
    const isTraining = state.mode === 'tutorial';
    const dockRadius = PADDLE_RADIUS - PADDLE_THICKNESS * 0.5 - ORB_RADIUS - 3;

    for (let oi = state.orbs.length - 1; oi >= 0; oi--) {
      const orb = state.orbs[oi];

      // Tick per-brick hit cooldowns
      for (const key in orb.hitCooldowns) {
        orb.hitCooldowns[key] -= worldDt;
        if (orb.hitCooldowns[key] <= 0) delete orb.hitCooldowns[key];
      }

      // Docked or Magnet-Caught Orbs track the paddle smoothly
      if (orb.docked || orb.caught) {
        orb.x = Math.cos(state.paddleAngle) * dockRadius;
        orb.y = Math.sin(state.paddleAngle) * dockRadius;
        orb.trail.length = 0;
        if (orb.caught) {
          orb.catchTime += realDt;
        }
        continue;
      }

      // Super-Shot duration decay
      if (orb.superShot) {
        orb.superTimer -= realDt;
        if (orb.superTimer <= 0 || orb.superPierceLeft <= 0) {
          orb.superShot = false;
          const curLen = Math.hypot(orb.vx, orb.vy) || 1;
          orb.speed = state.stage.orbSpeed;
          orb.vx = (orb.vx / curLen) * orb.speed;
          orb.vy = (orb.vy / curLen) * orb.speed;
        }
      }

      // Sub-step motion to prevent tunneling
      const speed = Math.hypot(orb.vx, orb.vy) || state.stage.orbSpeed;
      const moveDist = speed * worldDt;
      const steps = Math.max(1, Math.min(8, Math.ceil(moveDist / (ORB_RADIUS * 0.45))));
      const subDt = worldDt / steps;
      let orbRemoved = false;

      for (let s = 0; s < steps; s++) {
        orb.x += orb.vx * subDt;
        orb.y += orb.vy * subDt;
        orb.noHitTimer += subDt;

        // 1. Core Reactor Collision
        const distFromCenter = Math.hypot(orb.x, orb.y);
        const coreHitDist = state.stage.coreRadius + ORB_RADIUS;
        if (distFromCenter < coreHitDist) {
          const nx = distFromCenter > 1e-5 ? orb.x / distFromCenter : 1;
          const ny = distFromCenter > 1e-5 ? orb.y / distFromCenter : 0;
          orb.x = nx * (coreHitDist + 0.4);
          orb.y = ny * (coreHitDist + 0.4);

          const vDotN = orb.vx * nx + orb.vy * ny;
          if (vDotN < 0) {
            orb.vx -= 2 * vDotN * nx;
            orb.vy -= 2 * vDotN * ny;
          }

          const wasSuper = orb.superShot;
          if (wasSuper) {
            orb.superShot = false;
            orb.superPierceLeft = 0;
            orb.speed = state.stage.orbSpeed;
          }
          normalizeOrbSpeed(orb, orb.speed);
          orb.noHitTimer = 0;

          hitCoreReactor(wasSuper ? 3 : 1, wasSuper, nx * state.stage.coreRadius, ny * state.stage.coreRadius);
          if (state.mode !== 'playing' && state.mode !== 'tutorial') {
            return; // Stage breached!
          }
        }

        // 2. Polar-Arc Bricks Collision
        const isPulse = state.pulseTimer > 0;
        let hitSomethingThisSubstep = false;
        for (let ri = 0; ri < state.stage.rings.length; ri++) {
          const ring = state.stage.rings[ri];
          const rNow = Math.hypot(orb.x, orb.y);
          if (rNow + ORB_RADIUS < ring.r1 || rNow - ORB_RADIUS > ring.r2) continue;

          for (let bi = 0; bi < ring.bricks.length; bi++) {
            const brick = ring.bricks[bi];
            if (!brick.alive) continue;
            if (brick.type === 'shield' && brick.stunTimer > 0) continue;
            if (orb.hitCooldowns[brick.id] > 0) continue;

            const a0 = brick.a0 + ring.angle;
            const a1 = brick.a1 + ring.angle;
            const col = circleVsAnnularSector(orb.x, orb.y, ORB_RADIUS, ring.r1, ring.r2, a0, a1);
            if (!col) continue;

            orb.noHitTimer = 0;
            const isShield = brick.type === 'shield';
            const shouldPierce = !isShield && (orb.superShot || isPulse);

            if (!shouldPierce) {
              orb.x += col.nx * (col.penetration + 0.25);
              orb.y += col.ny * (col.penetration + 0.25);
              const vDotN = orb.vx * col.nx + orb.vy * col.ny;
              if (vDotN < 0) {
                orb.vx -= 2 * vDotN * col.nx;
                orb.vy -= 2 * vDotN * col.ny;
                // Add subtle tangential transfer from spinning ring
                const rCol = Math.hypot(col.cx, col.cy);
                const tangSpeed = ring.speed * rCol * 0.08;
                const aCol = Math.atan2(col.cy, col.cx);
                orb.vx += -Math.sin(aCol) * tangSpeed;
                orb.vy += Math.cos(aCol) * tangSpeed;
                normalizeOrbSpeed(orb, orb.speed);
              }
            }

            if (orb.superShot && !isShield) {
              orb.superPierceLeft--;
            }

            orb.hitCooldowns[brick.id] = shouldPierce ? 0.16 : 0.04;
            damageBrick(brick, ring, ri, orb.superShot ? 2 : 1, false, orb.superShot);
            hitSomethingThisSubstep = true;
            if (!shouldPierce) break;
          }
          if (hitSomethingThisSubstep && !orb.superShot && !isPulse) break;
        }

        // 3. Curved 360° Paddle Collision & Chrono Magnet-Catch
        const rAfter = Math.hypot(orb.x, orb.y);
        const radialVel = rAfter > 1e-4 ? (orb.x * orb.vx + orb.y * orb.vy) / rAfter : 0;
        const innerPaddleFace = PADDLE_RADIUS - PADDLE_THICKNESS * 0.5 - ORB_RADIUS;
        const outerPaddleFace = PADDLE_RADIUS + PADDLE_THICKNESS * 0.5 + ORB_RADIUS;

        if (radialVel > 0 && rAfter >= innerPaddleFace - (wantMagnet ? 10 : 0) && rAfter <= outerPaddleFace + 5) {
          const orbAng = Math.atan2(orb.y, orb.x);
          const angularPad = (ORB_RADIUS / PADDLE_RADIUS) + (wantMagnet ? 0.095 : 0.032);
          if (Math.abs(angleDiff(orbAng, state.paddleAngle)) <= state.paddleHalfArc + angularPad) {
            const alreadyHoldingOne = state.orbs.some(function (o) { return o.caught; });
            if (wantMagnet && !alreadyHoldingOne && (state.chronoEnergy >= 10 || isTraining)) {
              // MAGNET-CATCH!
              orb.caught = true;
              orb.catchTime = 0;
              orb.superShot = false;
              orb.x = Math.cos(state.paddleAngle) * dockRadius;
              orb.y = Math.sin(state.paddleAngle) * dockRadius;
              orb.trail.length = 0;
              sound.playMagnetCatch();
              addShockwave(orb.x, orb.y, 44, '#38f2ff', 3);

              if (isTraining && state.tutorial.step === 3 && !state.tutorial.hasCaught) {
                state.tutorial.hasCaught = true;
                ui.tutorialText.textContent =
                  'ORB CAUGHT! Aim the glowing laser at the center core and RELEASE Click / SPACE for a Super-Shot!';
                ui.tutorialProgressFill.style.width = '62%';
                ui.tutorialProgressText.textContent = 'Aim & Release!';
              }
              break;
            } else {
              // Crisp Curved Paddle Bounce!
              orb.x = Math.cos(orbAng) * (innerPaddleFace - 0.5);
              orb.y = Math.sin(orbAng) * (innerPaddleFace - 0.5);
              orb.superShot = false;
              orb.speed = state.stage.orbSpeed;
              const bounce = computePaddleBounce(
                orbAng,
                state.paddleAngle,
                state.paddleHalfArc,
                orb.speed,
                state.paddleAngVel
              );
              orb.vx = bounce.vx;
              orb.vy = bounce.vy;
              orb.noHitTimer = 0;
              state.combo = 0;
              sound.playPaddleBounce();
              spawnShards(orb.x, orb.y, '#38f2ff', 6, 0.7);
            }
          }
        }

        // 4. Outer Arena Rim — Training Shield / Emergency 360° Shield / Miss!
        const rFinal = Math.hypot(orb.x, orb.y);
        if (rFinal + ORB_RADIUS >= ARENA_RADIUS) {
          const rimAng = Math.atan2(orb.y, orb.x);

          if (isTraining) {
            // Invincible Rim Shield! Reflect safely back inward
            orb.x = Math.cos(rimAng) * (ARENA_RADIUS - ORB_RADIUS - 1);
            orb.y = Math.sin(rimAng) * (ARENA_RADIUS - ORB_RADIUS - 1);
            const bounce = computePaddleBounce(rimAng, rimAng, 0.4, orb.speed, 0);
            orb.vx = bounce.vx;
            orb.vy = bounce.vy;
            state.shieldFlash = 0.85;
            sound.playShieldSave();
            addShockwave(orb.x, orb.y, 34, '#39ff9e', 2.5);
          } else if (state.shieldActive) {
            // 360° Emergency Barrier Shield saves the orb (1 use!)
            state.shieldActive = false;
            state.shieldFlash = 1;
            orb.x = Math.cos(rimAng) * (ARENA_RADIUS - ORB_RADIUS - 1);
            orb.y = Math.sin(rimAng) * (ARENA_RADIUS - ORB_RADIUS - 1);
            const bounce = computePaddleBounce(rimAng, rimAng, 0.4, state.stage.orbSpeed, 0);
            orb.vx = bounce.vx;
            orb.vy = bounce.vy;
            orb.speed = state.stage.orbSpeed;
            sound.playShieldSave();
            addShake(5);
            addShockwave(0, 0, ARENA_RADIUS, '#ffd854', 4.5);
            addPopup(orb.x * 0.72, orb.y * 0.72, 'SHIELD SAVED!', '#ffd854', 1.2);
          } else if (rFinal - ORB_RADIUS > ARENA_RADIUS + 4) {
            // Orb escaped the arena!
            spawnShards(Math.cos(rimAng) * ARENA_RADIUS, Math.sin(rimAng) * ARENA_RADIUS, '#ff465e', 14, 1.0);
            state.orbs.splice(oi, 1);
            orbRemoved = true;
            break;
          }
        }

        // Anti-orbit stall safeguard: if an orb glides tangentially without hitting anything for 5s, nudge slightly inward
        if (orb.noHitTimer > 5.0) {
          const rCur = Math.hypot(orb.x, orb.y) || 1;
          orb.vx += (-orb.x / rCur) * 45 * subDt;
          orb.vy += (-orb.y / rCur) * 45 * subDt;
          normalizeOrbSpeed(orb, orb.speed);
        }
      }

      if (orbRemoved) continue;

      // Record Plasma Trail
      orb.trail.push({ x: orb.x, y: orb.y, superShot: orb.superShot });
      const maxTrail = orb.superShot ? 18 : 11;
      while (orb.trail.length > maxTrail) orb.trail.shift();
    }

    // Check if ALL active orbs were lost (only in normal gameplay)
    if (state.mode === 'playing' && state.orbs.length === 0) {
      state.lives--;
      state.combo = 0;
      addShake(11);
      if (state.lives <= 0) {
        triggerGameOver();
      } else {
        sound.playLifeLost();
        addPopup(0, -10, 'ORBITAL CORE LOST', '#ff465e', 1.25);
        state.chronoEnergy = Math.max(state.chronoEnergy, 65);
        state.orbs = [createOrb(state.paddleAngle, state.stage.orbSpeed, true)];
      }
    }
  }

  function normalizeOrbSpeed(orb, targetSpeed) {
    const len = Math.hypot(orb.vx, orb.vy);
    if (len < 1e-4) {
      orb.vx = -Math.cos(state.paddleAngle) * targetSpeed;
      orb.vy = -Math.sin(state.paddleAngle) * targetSpeed;
      return;
    }
    orb.vx = (orb.vx / len) * targetSpeed;
    orb.vy = (orb.vy / len) * targetSpeed;
  }

  function updateVisualFX(dt) {
    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - dt * 36);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      p.rot += p.vrot * dt;
    }

    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        state.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.life / sw.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      sw.r = 8 + (sw.maxR - 8) * ease;
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        state.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.2, dt);
    }
  }

  /* ================= HUD DOM SYNC ================= */
  let hudTick = 0;
  function refreshHUD() {
    ui.score.textContent = state.score.toLocaleString();
    ui.best.textContent = bestScore.toLocaleString();

    if (state.combo >= 2 && state.mode !== 'tutorial') {
      ui.combo.textContent = 'x' + state.combo + ' COMBO';
      ui.combo.classList.remove('hidden');
    } else {
      ui.combo.classList.add('hidden');
    }

    if (state.mode === 'tutorial' || (state.mode === 'paused' && state.prevModeBeforePause === 'tutorial')) {
      ui.stageNum.textContent = 'WARM-UP RING';
      ui.stageTag.textContent = 'TRAINING';
      ui.stageTag.className = 'stage-tag tag-training';
      ui.stageName.textContent = state.stage.name;
    } else {
      ui.stageNum.textContent = state.stage.isOverdrive
        ? 'OVERDRIVE ' + state.stageNum
        : 'STAGE ' + state.stageNum + ' / 10';
      if (state.stage.isBoss) {
        ui.stageTag.textContent = 'BOSS';
        ui.stageTag.className = 'stage-tag';
      } else if (state.stage.isOverdrive) {
        ui.stageTag.textContent = 'ENDLESS';
        ui.stageTag.className = 'stage-tag tag-overdrive';
      } else {
        ui.stageTag.className = 'stage-tag hidden';
      }
      ui.stageName.textContent = state.stage.name;
    }

    const corePct = state.stage.coreMaxHp > 0
      ? Math.round((state.stage.coreHp / state.stage.coreMaxHp) * 100)
      : 0;
    ui.coreBar.style.width = corePct + '%';
    ui.coreText.textContent = state.stage.coreHp + ' / ' + state.stage.coreMaxHp;
    ui.bricks.textContent = String(countDestructibleBricks(state.stage.rings));

    // Lives Orbs
    const slots = Math.max(3, state.lives);
    let livesHtml = '';
    for (let i = 0; i < slots; i++) {
      livesHtml += '<span class="life-orb' + (i < state.lives ? '' : ' lost') + '"></span>';
    }
    if (ui.lives.innerHTML !== livesHtml) {
      ui.lives.innerHTML = livesHtml;
    }

    // Chrono Energy
    ui.chronoBar.style.width = Math.round(state.chronoEnergy) + '%';
    const hasCaught = state.orbs.some(function (o) { return o.caught; });
    if (hasCaught) {
      ui.chronoStatus.textContent = 'CHRONO LOCK';
      ui.chronoStatus.className = 'chrono-status active';
    } else if (state.chronoEnergy < 14 && state.mode !== 'tutorial') {
      ui.chronoStatus.textContent = 'RECHARGING';
      ui.chronoStatus.className = 'chrono-status low';
    } else {
      ui.chronoStatus.textContent = state.chronoHold ? 'MAGNET ON' : 'READY';
      ui.chronoStatus.className = 'chrono-status' + (state.chronoHold ? ' active' : '');
    }

    // Active Power-Ups list
    const items = [];
    if (state.shieldActive) {
      items.push({ name: '360° SHIELD', color: '#ffd854', pct: 100, right: '1 SAVE' });
    }
    if (state.wideTimer > 0) {
      items.push({
        name: 'WIDE ARC',
        color: '#39ff9e',
        pct: Math.min(100, (state.wideTimer / 14) * 100),
        right: state.wideTimer.toFixed(1) + 's'
      });
    }
    if (state.pulseTimer > 0) {
      items.push({
        name: 'PULSE PIERCE',
        color: '#ff45b8',
        pct: Math.min(100, (state.pulseTimer / 9) * 100),
        right: state.pulseTimer.toFixed(1) + 's'
      });
    }

    if (items.length === 0) {
      ui.powerups.innerHTML = '<div class="powerup-empty">Break Prism bricks for upgrades</div>';
    } else {
      let html = '';
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        html +=
          '<div class="powerup-row">' +
          '<div class="powerup-row-top" style="color:' + it.color + '">' +
          '<span>' + it.name + '</span><span class="mono">' + it.right + '</span></div>' +
          '<div class="powerup-bar-track"><div class="powerup-bar-fill" style="width:' +
          Math.round(it.pct) + '%;background:' + it.color + '"></div></div></div>';
      }
      ui.powerups.innerHTML = html;
    }
  }

  /* =========================================================================
   * 5. CRISP RETINA CANVAS RENDERER
   * ========================================================================= */
  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Deep Space-Crimson / Cobalt Backdrop (#090b16)
    ctx.fillStyle = '#090b16';
    ctx.fillRect(0, 0, viewW, viewH);

    // Ambient Radial Nebula Glow
    const nebulaR = Math.max(viewW, viewH) * 0.62;
    const neb = ctx.createRadialGradient(arenaCx, arenaCy, 12, arenaCx, arenaCy, nebulaR);
    if (state.stage.isBoss) {
      neb.addColorStop(0, 'rgba(255, 55, 92, 0.16)');
      neb.addColorStop(0.42, 'rgba(34, 18, 56, 0.34)');
      neb.addColorStop(1, 'rgba(9, 11, 22, 0)');
    } else {
      neb.addColorStop(0, state.stage.theme.glow);
      neb.addColorStop(0.45, 'rgba(20, 32, 74, 0.28)');
      neb.addColorStop(1, 'rgba(9, 11, 22, 0)');
    }
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle Drifting Starfield
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * st.twinkleSpeed + st.phase);
      ctx.fillStyle = 'rgba(200, 225, 255, ' + (st.alpha * twinkle).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(st.x * viewW, st.y * viewH, st.size, 0, TWO_PI);
      ctx.fill();
    }

    // Chrono-Slow Time-Dilation Vignette
    const slowIntensity = clamp((1 - state.timeScale) / 0.84, 0, 1);
    if (slowIntensity > 0.02) {
      const vig = ctx.createRadialGradient(
        arenaCx, arenaCy, ARENA_RADIUS * arenaScale * 0.45,
        arenaCx, arenaCy, Math.max(viewW, viewH) * 0.7
      );
      vig.addColorStop(0, 'rgba(56, 242, 255, 0)');
      vig.addColorStop(0.75, 'rgba(72, 42, 168, ' + (0.24 * slowIntensity).toFixed(3) + ')');
      vig.addColorStop(1, 'rgba(56, 242, 255, ' + (0.28 * slowIntensity).toFixed(3) + ')');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // Apply Arena Center + Screen Shake + Canonical Scale
    let shakeX = 0;
    let shakeY = 0;
    if (state.shake > 0.2) {
      shakeX = (Math.random() - 0.5) * state.shake * 1.4;
      shakeY = (Math.random() - 0.5) * state.shake * 1.4;
    }

    ctx.translate(arenaCx + shakeX, arenaCy + shakeY);
    ctx.scale(arenaScale, arenaScale);

    drawArenaGrid(slowIntensity);
    drawCoreReactor();
    drawCitadelRings();
    drawAimLaserPreview();
    drawPowerUps();
    drawBossBolts();
    drawCurvedPaddle();
    drawOrbs();
    drawShockwaves();
    drawParticles();
    drawPopups();

    ctx.restore();
  }

  function drawArenaGrid(slowIntensity) {
    // Deep Arena Floor Disc
    const floorGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, ARENA_RADIUS);
    floorGrad.addColorStop(0, 'rgba(24, 34, 72, 0.34)');
    floorGrad.addColorStop(0.7, 'rgba(11, 16, 36, 0.62)');
    floorGrad.addColorStop(1, 'rgba(7, 9, 20, 0.88)');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.arc(0, 0, ARENA_RADIUS, 0, TWO_PI);
    ctx.fill();

    // Subtle Polar Radar Concentric Rings & Radial Spokes
    ctx.strokeStyle = 'rgba(92, 138, 224, 0.08)';
    ctx.lineWidth = 1;
    const gridRadii = [84, 142, 200, PADDLE_RADIUS];
    for (let i = 0; i < gridRadii.length; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, gridRadii[i], 0, TWO_PI);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * TWO_PI) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
      ctx.lineTo(Math.cos(a) * ARENA_RADIUS, Math.sin(a) * ARENA_RADIUS);
      ctx.stroke();
    }

    // Chrono-Slow Expanding Time Ripples
    if (slowIntensity > 0.05) {
      for (let i = 0; i < 3; i++) {
        const phase = ((state.time * 0.65 + i / 3) % 1);
        const rr = 48 + phase * (ARENA_RADIUS - 48);
        ctx.strokeStyle = 'rgba(56, 242, 255, ' + ((1 - phase) * 0.24 * slowIntensity).toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, TWO_PI);
        ctx.stroke();
      }
    }

    // Tutorial Step 1: Glowing 90-degree Sweep Guide Arc
    if (state.mode === 'tutorial' && state.tutorial.step === 1) {
      const prog = clamp(state.tutorial.sweepAccum / (Math.PI * 0.5), 0, 1);
      ctx.save();
      ctx.strokeStyle = 'rgba(57, 255, 158, 0.28)';
      ctx.lineWidth = 8;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, PADDLE_RADIUS, state.paddleAngle - 0.85, state.paddleAngle + 0.85);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#39ff9e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 72, -Math.PI * 0.5, -Math.PI * 0.5 + prog * TWO_PI);
      ctx.stroke();
      ctx.restore();
    }

    // Outer Arena Boundary Rim
    const isTraining = state.mode === 'tutorial';
    if (isTraining) {
      // Invincible Training Shield Rim
      ctx.save();
      ctx.strokeStyle = 'rgba(57, 255, 158, ' + (0.62 + state.shieldFlash * 0.38).toFixed(2) + ')';
      ctx.lineWidth = 3.5 + state.shieldFlash * 2.5;
      ctx.shadowColor = '#39ff9e';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, ARENA_RADIUS, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    } else if (state.shieldActive) {
      // Active 360° Golden Emergency Barrier Ring
      ctx.save();
      const pulse = 0.75 + 0.25 * Math.sin(state.time * 7);
      ctx.strokeStyle = 'rgba(255, 216, 84, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#ffd854';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, ARENA_RADIUS, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    } else {
      // Crisp Neon Arena Rim with Danger Accent
      ctx.strokeStyle = state.shieldFlash > 0
        ? 'rgba(255, 216, 84, ' + (0.4 + state.shieldFlash * 0.6).toFixed(2) + ')'
        : 'rgba(84, 134, 240, 0.42)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, ARENA_RADIUS, 0, TWO_PI);
      ctx.stroke();

      // Subtle Rim Degree Ticks
      ctx.strokeStyle = 'rgba(130, 175, 255, 0.28)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 36; i++) {
        const a = (i * TWO_PI) / 36;
        const inner = i % 3 === 0 ? ARENA_RADIUS - 7 : ARENA_RADIUS - 3.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * ARENA_RADIUS, Math.sin(a) * ARENA_RADIUS);
        ctx.stroke();
      }
    }
  }

  function drawCoreReactor() {
    const r = state.stage.coreRadius;
    const isBoss = state.stage.isBoss;
    const isTutStep1Or2 = state.mode === 'tutorial' && (state.tutorial.step === 1 || state.tutorial.step === 2);
    const hpRatio = state.stage.coreMaxHp > 0 ? state.stage.coreHp / state.stage.coreMaxHp : 0;

    ctx.save();

    // Boss EMP Charge Telegraph Ring
    if (isBoss && state.bossTelegraph > 0) {
      const tr = r + 10 + (1 - state.bossTelegraph) * 42;
      ctx.strokeStyle = 'rgba(255, 156, 56, ' + (state.bossTelegraph * 0.85).toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, tr, 0, TWO_PI);
      ctx.stroke();
    }

    // Core Outer Halo
    const pulse = 1 + Math.sin(state.time * (isBoss ? 6.5 : 4.2)) * 0.06;
    const coreColor = isTutStep1Or2
      ? '#4b7bff'
      : isBoss
        ? (state.stage.bossPhase2 ? '#ff325e' : '#ff5268')
        : state.coreExposedNotified
          ? '#ffd854'
          : '#ff5278';

    const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.75 * pulse);
    halo.addColorStop(0, state.coreFlash > 0.1 ? 'rgba(255,255,255,0.9)' : coreColor);
    halo.addColorStop(0.55, isBoss ? 'rgba(255, 62, 92, 0.25)' : 'rgba(56, 242, 255, 0.16)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.75 * pulse, 0, TWO_PI);
    ctx.fill();

    // Core Body
    const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.32, state.coreFlash > 0.15 ? '#ffffff' : coreColor);
    bodyGrad.addColorStop(0.82, isBoss ? '#590d28' : '#182454');
    bodyGrad.addColorStop(1, '#0c1026');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.fill();

    // Rotating Inner Reactor Geometry (Hexagon / Octagon)
    const sides = isBoss ? 8 : 6;
    ctx.save();
    ctx.rotate(state.time * (isBoss ? -1.4 : 0.9));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (i * TWO_PI) / sides;
      const rr = r * 0.58;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.stroke();
    ctx.restore();

    // Core HP Ring around Perimeter
    if (!isTutStep1Or2) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5.5, 0, TWO_PI);
      ctx.stroke();

      ctx.strokeStyle = state.coreFlash > 0.2 ? '#ffffff' : (isBoss ? '#ffd854' : '#38f2ff');
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r + 5.5, -Math.PI * 0.5, -Math.PI * 0.5 + hpRatio * TWO_PI);
      ctx.stroke();
      ctx.lineCap = 'butt';

      // Center Core HP Numeral
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 ' + (isBoss ? '17px' : '15px') + ' "SF Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(state.stage.coreHp), 0, 1);
    }

    // Tutorial Step 3 Target Reticle on Core
    if (state.mode === 'tutorial' && state.tutorial.step === 3) {
      ctx.save();
      ctx.rotate(-state.time * 1.6);
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 14, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCitadelRings() {
    for (let ri = 0; ri < state.stage.rings.length; ri++) {
      const ring = state.stage.rings[ri];
      for (let bi = 0; bi < ring.bricks.length; bi++) {
        const b = ring.bricks[bi];
        if (!b.alive) continue;

        const a0 = b.a0 + ring.angle;
        const a1 = b.a1 + ring.angle;
        const aMid = (a0 + a1) * 0.5;
        const r1 = ring.r1;
        const r2 = ring.r2;
        const rMid = (r1 + r2) * 0.5;
        const stunned = b.type === 'shield' && b.stunTimer > 0;

        ctx.save();
        if (stunned) ctx.globalAlpha = 0.22 + 0.14 * Math.sin(state.time * 28);

        // Build Crisp Polar-Arc Sector Path
        ctx.beginPath();
        ctx.arc(0, 0, r2, a0, a1, false);
        ctx.arc(0, 0, r1, a1, a0, true);
        ctx.closePath();

        // Fill by Brick Type
        let fillColor = b.color;
        let strokeColor = '#ffffff';
        if (b.type === 'prism') {
          const hue = (state.time * 130 + bi * 42 + ri * 70) % 360;
          fillColor = 'hsl(' + hue.toFixed(0) + ', 95%, 64%)';
          strokeColor = '#ffffff';
        } else if (b.type === 'nova') {
          const glow = 0.78 + 0.22 * Math.sin(state.time * 9 + bi);
          fillColor = glow > 0.88 ? '#ff6454' : '#ff3d56';
          strokeColor = '#ffd854';
        } else if (b.type === 'armored') {
          fillColor = b.hp === 2 ? '#6e84ab' : '#4a5a7a';
          strokeColor = b.hp === 2 ? '#dbe9ff' : '#ff9c38';
        } else if (b.type === 'shield') {
          fillColor = '#d9a536';
          strokeColor = '#fff3b8';
        } else {
          strokeColor = 'rgba(255, 255, 255, 0.72)';
        }

        if (b.flash > 0.1) {
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = fillColor;
        }
        ctx.shadowColor = b.type === 'armored' ? 'rgba(155, 195, 255, 0.35)' : fillColor;
        ctx.shadowBlur = b.type === 'nova' || b.type === 'prism' ? 14 : 8;
        ctx.fill();

        // Subtle Outer Specular Highlight Arc
        ctx.shadowBlur = 0;
        ctx.lineWidth = b.type === 'armored' || b.type === 'shield' ? 2.1 : 1.35;
        ctx.strokeStyle = strokeColor;
        ctx.stroke();

        // Inner Bevel Shine
        ctx.beginPath();
        ctx.arc(0, 0, r2 - 2.4, a0 + 0.015, a1 - 0.015, false);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Distinct Iconic Markings per Special Brick Type
        const cx = rMid * Math.cos(aMid);
        const cy = rMid * Math.sin(aMid);

        if (b.type === 'nova') {
          // Pulsing Hazard Diamond
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(aMid + Math.PI * 0.25);
          ctx.fillStyle = '#fff5b8';
          ctx.fillRect(-3.6, -3.6, 7.2, 7.2);
          ctx.restore();
        } else if (b.type === 'prism') {
          // Shimmering Star Glint
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(state.time * 2.5);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-5.5, 0);
          ctx.lineTo(5.5, 0);
          ctx.moveTo(0, -5.5);
          ctx.lineTo(0, 5.5);
          ctx.stroke();
          ctx.restore();
        } else if (b.type === 'armored') {
          if (b.hp === 1) {
            // Glowing Fracture Crack Lines at 1 HP!
            ctx.strokeStyle = '#ffd854';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(aMid) * 8, cy - Math.sin(aMid) * 8);
            ctx.lineTo(cx + Math.sin(aMid) * 4, cy - Math.cos(aMid) * 4);
            ctx.lineTo(cx + Math.cos(aMid) * 9, cy + Math.sin(aMid) * 9);
            ctx.stroke();
          } else {
            // Reinforced Center Bolt Rivet
            ctx.fillStyle = '#e8f3ff';
            ctx.beginPath();
            ctx.arc(cx, cy, 2.5, 0, TWO_PI);
            ctx.fill();
          }
        }

        ctx.restore();
      }
    }
  }

  function drawAimLaserPreview() {
    // Draw aiming laser when an orb is magnet-caught OR docked ready to launch
    const caughtOrb = state.orbs.find(function (o) { return o.caught; });
    const dockedOrb = !caughtOrb && state.orbs.find(function (o) { return o.docked; });
    if (!caughtOrb && !dockedOrb) return;

    const orb = caughtOrb || dockedOrb;
    const isSuperPreview = !!caughtOrb;
    const ux = -Math.cos(state.paddleAngle);
    const uy = -Math.sin(state.paddleAngle);
    const targetDist = Math.hypot(orb.x, orb.y) - state.stage.coreRadius;
    const endX = orb.x + ux * targetDist;
    const endY = orb.y + uy * targetDist;

    ctx.save();

    if (isSuperPreview) {
      // Blazing Cyan-Magenta Piercing Super-Shot Preview Beam!
      const beamGrad = ctx.createLinearGradient(orb.x, orb.y, endX, endY);
      beamGrad.addColorStop(0, 'rgba(56, 242, 255, 0.95)');
      beamGrad.addColorStop(0.55, 'rgba(255, 69, 184, 0.9)');
      beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');

      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 5;
      ctx.shadowColor = '#38f2ff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(orb.x, orb.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Animated dashed core beam
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -state.time * 95;
      ctx.beginPath();
      ctx.moveTo(orb.x, orb.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target Reticle at Core Impact Point
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(endX, endY, 9 + Math.sin(state.time * 16) * 2, 0, TWO_PI);
      ctx.stroke();

      // Charge Halo around Caught Orb
      ctx.strokeStyle = '#ff45b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, 15 + Math.sin(state.time * 20) * 2.5, 0, TWO_PI);
      ctx.stroke();
    } else {
      // Clean Launch Sightline while Docked
      ctx.strokeStyle = 'rgba(56, 242, 255, 0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 8]);
      ctx.lineDashOffset = -state.time * 45;
      ctx.beginPath();
      ctx.moveTo(orb.x, orb.y);
      ctx.lineTo(orb.x + ux * 115, orb.y + uy * 115);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle Launch Prompt near orb
      if (state.mode === 'playing') {
        ctx.fillStyle = 'rgba(230, 248, 255, 0.86)';
        ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CLICK OR SPACE TO LAUNCH', orb.x * 0.72, orb.y * 0.72);
      }
    }

    ctx.restore();
  }

  function drawCurvedPaddle() {
    const a0 = state.paddleAngle - state.paddleHalfArc;
    const a1 = state.paddleAngle + state.paddleHalfArc;
    const rIn = PADDLE_RADIUS - PADDLE_THICKNESS * 0.5;
    const rOut = PADDLE_RADIUS + PADDLE_THICKNESS * 0.5;
    const hasCaught = state.orbs.some(function (o) { return o.caught; });
    const magnetOn = state.chronoGlow > 0.08;

    ctx.save();

    // Chrono Magnet Energy Field Aura
    if (magnetOn) {
      const auraAlpha = 0.28 + 0.34 * state.chronoGlow;
      ctx.strokeStyle = hasCaught
        ? 'rgba(255, 69, 184, ' + auraAlpha.toFixed(2) + ')'
        : 'rgba(56, 242, 255, ' + auraAlpha.toFixed(2) + ')';
      ctx.lineWidth = 5;
      ctx.shadowColor = hasCaught ? '#ff45b8' : '#38f2ff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, rIn - 7, a0 - 0.06, a1 + 0.06);
      ctx.stroke();

      // Secondary inner arc ripple
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, rIn - 15 - Math.sin(state.time * 16) * 2.5, a0 - 0.03, a1 + 0.03);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Main Curved Arc Energy Paddle Geometry
    ctx.beginPath();
    ctx.arc(0, 0, rOut, a0, a1, false);
    ctx.arc(0, 0, rIn, a1, a0, true);
    ctx.closePath();

    const pColor = hasCaught
      ? '#ff45b8'
      : state.wideTimer > 0
        ? '#39ff9e'
        : '#38f2ff';

    ctx.fillStyle = pColor;
    ctx.shadowColor = pColor;
    ctx.shadowBlur = 16;
    ctx.fill();

    // Bright White-Hot Inner Edge Core
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, rIn + 2.2, a0 + 0.02, a1 - 0.02);
    ctx.stroke();

    // Paddle Emitter End-Caps
    const caps = [a0, a1];
    for (let i = 0; i < caps.length; i++) {
      const cx = Math.cos(caps[i]) * PADDLE_RADIUS;
      const cy = Math.sin(caps[i]) * PADDLE_RADIUS;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, PADDLE_THICKNESS * 0.52, 0, TWO_PI);
      ctx.fill();
    }

    // Subtle Center Aim Notch on Paddle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(
      Math.cos(state.paddleAngle) * (rIn - 1.5),
      Math.sin(state.paddleAngle) * (rIn - 1.5),
      2.6,
      0,
      TWO_PI
    );
    ctx.fill();

    // Mouse Angle Indicator Pip on Rim (when steering by mouse)
    if (state.controlMode === 'mouse' && state.mouseActive && state.mode !== 'title') {
      const mx = Math.cos(state.paddleTargetAngle) * (ARENA_RADIUS + 6);
      const my = Math.sin(state.paddleTargetAngle) * (ARENA_RADIUS + 6);
      ctx.fillStyle = 'rgba(56, 242, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(mx, my, 3.2, 0, TWO_PI);
      ctx.fill();
    }

    // Tutorial Step 3 Visual Callout near Paddle
    if (state.mode === 'tutorial' && state.tutorial.step === 3 && !hasCaught) {
      const labelR = rIn - 28;
      const lx = Math.cos(state.paddleAngle) * labelR;
      const ly = Math.sin(state.paddleAngle) * labelR;
      ctx.fillStyle = state.chronoHold ? '#ff45b8' : '#38f2ff';
      ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.chronoHold ? 'MAGNET ACTIVE!' : 'HOLD CLICK / SPACE', lx, ly);
    }

    ctx.restore();
  }

  function drawOrbs() {
    const isPulse = state.pulseTimer > 0;
    for (let i = 0; i < state.orbs.length; i++) {
      const orb = state.orbs[i];

      // Glowing Plasma Trail
      if (orb.trail.length > 1) {
        for (let t = 0; t < orb.trail.length; t++) {
          const pt = orb.trail[t];
          const frac = (t + 1) / orb.trail.length;
          const r = ORB_RADIUS * (0.28 + 0.72 * frac) * (pt.superShot ? 1.25 : 0.92);
          ctx.fillStyle = pt.superShot
            ? 'rgba(255, 69, 184, ' + (frac * 0.55).toFixed(3) + ')'
            : isPulse
              ? 'rgba(255, 69, 184, ' + (frac * 0.48).toFixed(3) + ')'
              : 'rgba(56, 242, 255, ' + (frac * 0.44).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, TWO_PI);
          ctx.fill();
        }
      }

      // Main Plasma Orb Core + Bloom
      ctx.save();
      const glowColor = orb.superShot ? '#ff45b8' : isPulse ? '#ff45b8' : '#38f2ff';
      const orbR = orb.superShot ? ORB_RADIUS * 1.2 : ORB_RADIUS;

      ctx.shadowColor = glowColor;
      ctx.shadowBlur = orb.superShot ? 24 : 16;

      const grad = ctx.createRadialGradient(orb.x - 2, orb.y - 2, 1, orb.x, orb.y, orbR * 1.15);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, orb.superShot ? '#fff0ff' : glowColor);
      grad.addColorStop(1, orb.superShot ? '#ff45b8' : '#256eff');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orbR, 0, TWO_PI);
      ctx.fill();

      // Super-Shot Outer Energy Halo
      if (orb.superShot) {
        ctx.strokeStyle = '#38f2ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orbR + 4, 0, TWO_PI);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPowerUps() {
    for (let i = 0; i < state.powerups.length; i++) {
      const p = state.powerups[i];
      const meta = POWERUP_META[p.type];
      ctx.save();
      ctx.translate(p.x, p.y);

      // Rotating Crystal Capsule
      ctx.save();
      ctx.rotate(p.rot);
      ctx.fillStyle = 'rgba(10, 16, 36, 0.9)';
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = meta.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * TWO_PI) / 6;
        const rx = Math.cos(a) * p.radius;
        const ry = Math.sin(a) * p.radius;
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Crisp Short Tag Inside
      ctx.fillStyle = meta.color;
      ctx.font = '800 8px "SF Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.type === 'SHIELD' ? 'SHLD' : p.type, 0, 0.5);

      ctx.restore();
    }
  }

  function drawBossBolts() {
    for (let i = 0; i < state.bolts.length; i++) {
      const b = state.bolts[i];
      const color = b.deflected ? '#39ff9e' : '#ff9c38';
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShockwaves() {
    for (let i = 0; i < state.shockwaves.length; i++) {
      const sw = state.shockwaves[i];
      const alpha = Math.max(0, 1 - sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth * (0.4 + 0.6 * alpha);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shard) {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.75, p.size * 0.7);
        ctx.lineTo(-p.size * 0.75, p.size * 0.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      }
      ctx.restore();
    }
  }

  function drawPopups() {
    for (let i = 0; i < state.popups.length; i++) {
      const pop = state.popups[i];
      const t = pop.life / pop.maxLife;
      const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = '800 ' + Math.round(13 * pop.scale) + 'px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  /* =========================================================================
   * 6. INPUT HANDLERS & UI BUTTONS
   * ========================================================================= */
  function updateMouseAngle(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const dx = mx - arenaCx;
    const dy = my - arenaCy;
    if (Math.hypot(dx, dy) > 8) {
      state.paddleTargetAngle = normalizeAngle(Math.atan2(dy, dx));
      state.controlMode = 'mouse';
      state.mouseActive = true;
    }
    state.mouseX = mx;
    state.mouseY = my;
  }

  canvas.addEventListener('pointermove', function (e) {
    updateMouseAngle(e.clientX, e.clientY);
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    sound.init();
    updateMouseAngle(e.clientX, e.clientY);

    if (state.mode !== 'playing' && state.mode !== 'tutorial') return;

    state.pointerDown = true;
    if (launchDockedOrbs()) {
      state.launchConsumed = true;
    } else {
      state.chronoHold = true;
      state.launchConsumed = false;
    }
  });

  window.addEventListener('pointerup', function () {
    state.pointerDown = false;
    state.launchConsumed = false;
    state.chronoHold = state.keys.space;
    if (!state.chronoHold) {
      releaseCaughtOrbs();
    }
  });

  window.addEventListener('keydown', function (e) {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') {
      state.keys.left = true;
      state.controlMode = 'keyboard';
      e.preventDefault();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      state.keys.right = true;
      state.controlMode = 'keyboard';
      e.preventDefault();
    } else if (code === 'Space') {
      e.preventDefault();
      sound.init();
      if (state.mode === 'gameover') {
        startNewRun();
        return;
      }
      if (state.mode !== 'playing' && state.mode !== 'tutorial') return;
      if (!state.keys.space) {
        state.keys.space = true;
        if (launchDockedOrbs()) {
          state.launchConsumed = true;
        } else {
          state.chronoHold = true;
          state.launchConsumed = false;
        }
      }
    } else if (code === 'KeyM') {
      sound.setMuted(!sound.muted);
      writeStorage(STORAGE_KEYS.muted, sound.muted ? '1' : '0');
      refreshMuteButton();
    } else if (code === 'KeyP' || code === 'Escape') {
      if (state.mode === 'playing' || state.mode === 'tutorial' || state.mode === 'paused') {
        togglePause();
      }
    } else if (code === 'Enter') {
      if (state.mode === 'gameover') {
        startNewRun();
      }
    }
  });

  window.addEventListener('keyup', function (e) {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') {
      state.keys.left = false;
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      state.keys.right = false;
    } else if (code === 'Space') {
      state.keys.space = false;
      state.launchConsumed = false;
      state.chronoHold = state.pointerDown;
      if (!state.chronoHold) {
        releaseCaughtOrbs();
      }
    }
  });

  window.addEventListener('blur', function () {
    state.keys.left = false;
    state.keys.right = false;
    state.keys.space = false;
    state.pointerDown = false;
    state.chronoHold = false;
    sound.stopMagnetHum();
  });

  window.addEventListener('resize', handleResize);

  // Wire UI Buttons
  ui.btnPlay.addEventListener('click', function () {
    sound.init();
    if (!tutorialDone) {
      startTutorial();
    } else {
      startNewRun();
    }
  });

  ui.btnTutorialTitle.addEventListener('click', startTutorial);
  ui.btnTutorialHud.addEventListener('click', startTutorial);
  ui.btnPauseTutorial.addEventListener('click', startTutorial);
  ui.btnGoTutorial.addEventListener('click', startTutorial);

  ui.btnSkipTutorial.addEventListener('click', function () {
    finishTutorialToStage1(false);
  });

  ui.btnMute.addEventListener('click', function () {
    sound.init();
    sound.setMuted(!sound.muted);
    writeStorage(STORAGE_KEYS.muted, sound.muted ? '1' : '0');
    refreshMuteButton();
  });

  ui.btnPause.addEventListener('click', togglePause);
  ui.btnResume.addEventListener('click', togglePause);

  ui.btnPauseRestart.addEventListener('click', startNewRun);
  ui.btnRetry.addEventListener('click', startNewRun);
  ui.btnVicRestart.addEventListener('click', startNewRun);

  ui.btnEndless.addEventListener('click', function () {
    sound.init();
    state.mode = 'playing';
    loadStage(HANDCRAFTED_STAGES.length + 1, true);
    syncOverlays();
  });

  function returnToTitle() {
    sound.stopMagnetHum();
    state.mode = 'title';
    state.stage = createStage(1);
    state.orbs = [];
    state.powerups = [];
    state.bolts = [];
    syncOverlays();
  }

  ui.btnPauseTitle.addEventListener('click', returnToTitle);
  ui.btnGoTitle.addEventListener('click', returnToTitle);

  /* =========================================================================
   * 7. MAIN ANIMATION LOOP & BOOT
   * ========================================================================= */
  let lastTs = performance.now();

  function frame(ts) {
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    updateSimulation(dt);
    render();

    hudTick++;
    if (hudTick % 3 === 0) {
      refreshHUD();
    }

    window.requestAnimationFrame(frame);
  }

  handleResize();
  syncOverlays();
  window.requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : window);
