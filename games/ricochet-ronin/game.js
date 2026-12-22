/* ==========================================================================
   RICOCHET RONIN — Bullet-Time Katana Ricochet Slasher
   Zero external dependencies, zero ES modules, works via file:// & 16:9 iframe
   ========================================================================== */
(function (root) {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. CONSTANTS & ARENA DIMENSIONS
  // --------------------------------------------------------------------------
  const WORLD_W = 1280;
  const WORLD_H = 720;
  const ARENA = { left: 56, right: 1224, top: 76, bottom: 676 };

  const PLAYER_RADIUS = 14;
  const PLAYER_SPEED = 175;
  const MIRROR_HALF_THICK = 7;
  const DASH_BASE_RANGE = 900;
  const DASH_BOUNCE_BONUS = 220;
  const MAX_BOUNCES = 4;
  const BULLET_TIME_SCALE = 0.15;
  const SHIELD_BLOCK_COS = Math.cos((72 * Math.PI) / 180); // ~0.309 (144° frontal arc)
  const SAVE_KEY = 'ricochet_ronin_save_v1';

  const ENEMY_SPECS = {
    dummy:    { radius: 18, color: '#e6be7a', accent: '#ff4f72', label: 'Straw Dummy' },
    sentinel: { radius: 17, color: '#d93855', accent: '#ffd166', label: 'Sentinel' },
    archer:   { radius: 16, color: '#ff4f72', accent: '#ff9ebb', label: 'Aiming Archer' },
    shield:   { radius: 20, color: '#f59e0b', accent: '#ffd166', label: 'Shielded Oni' },
    assassin: { radius: 16, color: '#b36bff', accent: '#ff4f72', label: 'Dash Assassin' }
  };

  const KANJI_NUMS = ['零', '壱', '弐', '参', '肆', '伍', '陸', '漆', '捌', '玖', '拾'];

  // --------------------------------------------------------------------------
  // 2. PURE GEOMETRY & RAYCAST ENGINE (Shared by gameplay & jsc verifier)
  // --------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hypot2(dx, dy) {
    return Math.sqrt(dx * dx + dy * dy);
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function mirrorFrame(m) {
    const dx = m.x2 - m.x1;
    const dy = m.y2 - m.y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    return {
      cx: (m.x1 + m.x2) * 0.5,
      cy: (m.y1 + m.y2) * 0.5,
      len: len,
      hl: len * 0.5,
      ux: ux,
      uy: uy,
      nx: -uy,
      ny: ux
    };
  }

  function pointInsideExpandedRect(px, py, r, pad) {
    return (
      px > r.x - pad &&
      px < r.x + r.w + pad &&
      py > r.y - pad &&
      py < r.y + r.h + pad
    );
  }

  function pointInsideExpandedMirror(px, py, m, pad) {
    const f = mirrorFrame(m);
    const rx = px - f.cx;
    const ry = py - f.cy;
    const lx = rx * f.ux + ry * f.uy;
    const ly = rx * f.nx + ry * f.ny;
    const hx = f.hl + pad * 0.65;
    const hy = MIRROR_HALF_THICK + pad;
    return Math.abs(lx) < hx && Math.abs(ly) < hy;
  }

  function isPointBlocked(px, py, walls, mirrors, pad) {
    if (
      px < ARENA.left + pad ||
      px > ARENA.right - pad ||
      py < ARENA.top + pad ||
      py > ARENA.bottom - pad
    ) {
      return true;
    }
    for (let i = 0; i < walls.length; i++) {
      if (pointInsideExpandedRect(px, py, walls[i], pad)) return true;
    }
    for (let i = 0; i < mirrors.length; i++) {
      if (pointInsideExpandedMirror(px, py, mirrors[i], pad)) return true;
    }
    return false;
  }

  function resolvePointCollisions(pos, walls, mirrors, pad) {
    for (let iter = 0; iter < 3; iter++) {
      pos.x = clamp(pos.x, ARENA.left + pad, ARENA.right - pad);
      pos.y = clamp(pos.y, ARENA.top + pad, ARENA.bottom - pad);

      for (let i = 0; i < walls.length; i++) {
        const r = walls[i];
        const minX = r.x - pad;
        const maxX = r.x + r.w + pad;
        const minY = r.y - pad;
        const maxY = r.y + r.h + pad;
        if (pos.x > minX && pos.x < maxX && pos.y > minY && pos.y < maxY) {
          const dLeft = pos.x - minX;
          const dRight = maxX - pos.x;
          const dTop = pos.y - minY;
          const dBottom = maxY - pos.y;
          const minD = Math.min(dLeft, dRight, dTop, dBottom);
          if (minD === dLeft) pos.x = minX;
          else if (minD === dRight) pos.x = maxX;
          else if (minD === dTop) pos.y = minY;
          else pos.y = maxY;
        }
      }

      for (let i = 0; i < mirrors.length; i++) {
        const f = mirrorFrame(mirrors[i]);
        const rx = pos.x - f.cx;
        const ry = pos.y - f.cy;
        const lx = rx * f.ux + ry * f.uy;
        const ly = rx * f.nx + ry * f.ny;
        const hx = f.hl + pad * 0.65;
        const hy = MIRROR_HALF_THICK + pad;
        if (Math.abs(lx) < hx && Math.abs(ly) < hy) {
          const pxPush = hx - Math.abs(lx);
          const pyPush = hy - Math.abs(ly);
          if (pyPush <= pxPush) {
            const sign = ly >= 0 ? 1 : -1;
            const nly = sign * hy;
            pos.x = f.cx + lx * f.ux + nly * f.nx;
            pos.y = f.cy + lx * f.uy + nly * f.ny;
          } else {
            const sign = lx >= 0 ? 1 : -1;
            const nlx = sign * hx;
            pos.x = f.cx + nlx * f.ux + ly * f.nx;
            pos.y = f.cy + nlx * f.uy + ly * f.ny;
          }
        }
      }
    }
    return pos;
  }

  function raycastAABB(ox, oy, dx, dy, minX, minY, maxX, maxY, minT, maxT) {
    let tmin = -Infinity;
    let tmax = maxT;
    let hitNx = 0;
    let hitNy = 0;

    if (Math.abs(dx) < 1e-9) {
      if (ox < minX || ox > maxX) return null;
    } else {
      const invX = 1 / dx;
      let t1 = (minX - ox) * invX;
      let t2 = (maxX - ox) * invX;
      let nx = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        nx = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        hitNx = nx;
        hitNy = 0;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }

    if (Math.abs(dy) < 1e-9) {
      if (oy < minY || oy > maxY) return null;
    } else {
      const invY = 1 / dy;
      let t1 = (minY - oy) * invY;
      let t2 = (maxY - oy) * invY;
      let ny = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        ny = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        hitNx = 0;
        hitNy = ny;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }

    if (tmin < minT || tmin > maxT) return null;
    return { t: tmin, nx: hitNx, ny: hitNy };
  }

  function raycastArenaInterior(ox, oy, dx, dy, pad, maxT) {
    const minX = ARENA.left + pad;
    const maxX = ARENA.right - pad;
    const minY = ARENA.top + pad;
    const maxY = ARENA.bottom - pad;
    let bestT = maxT;
    let nx = 0;
    let ny = 0;
    let hit = false;

    if (dx < -1e-9) {
      const t = (minX - ox) / dx;
      if (t >= 0 && t < bestT) { bestT = t; nx = 1; ny = 0; hit = true; }
    } else if (dx > 1e-9) {
      const t = (maxX - ox) / dx;
      if (t >= 0 && t < bestT) { bestT = t; nx = -1; ny = 0; hit = true; }
    }
    if (dy < -1e-9) {
      const t = (minY - oy) / dy;
      if (t >= 0 && t < bestT) { bestT = t; nx = 0; ny = 1; hit = true; }
    } else if (dy > 1e-9) {
      const t = (maxY - oy) / dy;
      if (t >= 0 && t < bestT) { bestT = t; nx = 0; ny = -1; hit = true; }
    }

    return hit ? { t: bestT, nx: nx, ny: ny, kind: 'solid' } : null;
  }

  function raycastMirrorOBB(ox, oy, dx, dy, m, pad, maxT) {
    const f = mirrorFrame(m);
    const rx = ox - f.cx;
    const ry = oy - f.cy;
    const lox = rx * f.ux + ry * f.uy;
    const loy = rx * f.nx + ry * f.ny;
    const ldx = dx * f.ux + dy * f.uy;
    const ldy = dx * f.nx + dy * f.ny;

    const hx = f.hl + Math.min(4, pad * 0.4);
    const hy = MIRROR_HALF_THICK + pad;
    const hit = raycastAABB(lox, loy, ldx, ldy, -hx, -hy, hx, hy, 0.001, maxT);
    if (!hit) return null;

    if (hit.ny !== 0) {
      // Reflective cyan face
      return {
        t: hit.t,
        nx: f.nx * hit.ny,
        ny: f.ny * hit.ny,
        kind: 'mirror',
        mirror: m
      };
    }
    // End-cap anchor post
    return {
      t: hit.t,
      nx: f.ux * hit.nx,
      ny: f.uy * hit.nx,
      kind: 'solid'
    };
  }

  function raycastWorld(ox, oy, dx, dy, walls, mirrors, pad, maxT) {
    let best = raycastArenaInterior(ox, oy, dx, dy, pad, maxT);
    let bestT = best ? best.t : maxT;

    for (let i = 0; i < walls.length; i++) {
      const r = walls[i];
      const h = raycastAABB(
        ox, oy, dx, dy,
        r.x - pad, r.y - pad, r.x + r.w + pad, r.y + r.h + pad,
        0.001, bestT
      );
      if (h && h.t < bestT) {
        bestT = h.t;
        best = { t: h.t, nx: h.nx, ny: h.ny, kind: 'solid' };
      }
    }

    for (let i = 0; i < mirrors.length; i++) {
      const h = raycastMirrorOBB(ox, oy, dx, dy, mirrors[i], pad, bestT);
      if (h && h.t < bestT) {
        bestT = h.t;
        best = h;
      }
    }

    return best;
  }

  function segmentCircleEntryT(ax, ay, bx, by, cx, cy, radius) {
    const vx = bx - ax;
    const vy = by - ay;
    const fx = ax - cx;
    const fy = ay - cy;
    const a = vx * vx + vy * vy;
    if (a < 1e-8) {
      return fx * fx + fy * fy <= radius * radius ? 0 : null;
    }
    const b = 2 * (fx * vx + fy * vy);
    const c = fx * fx + fy * fy - radius * radius;
    if (c <= 0) return 0; // Already inside circle
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const sq = Math.sqrt(disc);
    const t1 = (-b - sq) / (2 * a);
    const t2 = (-b + sq) / (2 * a);
    if (t1 >= 0 && t1 <= 1) return t1;
    if (t2 >= 0 && t2 <= 1) return 0;
    return null;
  }

  function hasLineOfSight(ax, ay, bx, by, walls, mirrors) {
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1e-4) return true;
    const ux = dx / dist;
    const uy = dy / dist;
    const hit = raycastWorld(ax, ay, ux, uy, walls, mirrors, 2, dist - 2);
    return !hit;
  }

  function isShieldBlockingAttack(dirX, dirY, enemyFacing) {
    // Attack approaches from -dir; block if -dir falls within front ±72° of shield
    const fx = Math.cos(enemyFacing);
    const fy = Math.sin(enemyFacing);
    const dot = -dirX * fx + -dirY * fy;
    return dot > SHIELD_BLOCK_COS;
  }

  function computeDashTrace(startX, startY, angle, walls, mirrors, enemies, projectiles) {
    let ox = startX;
    let oy = startY;
    let dx = Math.cos(angle);
    let dy = Math.sin(angle);
    let remaining = DASH_BASE_RANGE;
    let bounces = 0;

    const segments = [];
    const bouncePoints = [];
    const hitEnemies = [];
    const hitEnemySet = new Set();
    const deflectedProjectiles = [];
    const deflectedSet = new Set();
    let blockedBy = null;
    let blockPoint = null;
    let totalLength = 0;

    for (let step = 0; step <= MAX_BOUNCES; step++) {
      if (remaining <= 4) break;
      const wallHit = raycastWorld(ox, oy, dx, dy, walls, mirrors, PLAYER_RADIUS, remaining);
      let segLen = wallHit ? wallHit.t : remaining;
      let ex = ox + dx * segLen;
      let ey = oy + dy * segLen;
      let stopNow = !wallHit || wallHit.kind !== 'mirror' || bounces >= MAX_BOUNCES;

      // Evaluate enemy intersections along this segment in order
      const segHits = [];
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || hitEnemySet.has(e)) continue;
        const rad = (e.radius || ENEMY_SPECS[e.type].radius) + PLAYER_RADIUS + 4;
        const t = segmentCircleEntryT(ox, oy, ex, ey, e.x, e.y, rad);
        if (t !== null) {
          segHits.push({ enemy: e, t: t });
        }
      }
      segHits.sort(function (a, b) { return a.t - b.t; });

      for (let i = 0; i < segHits.length; i++) {
        const e = segHits[i].enemy;
        const t = segHits[i].t;
        if (e.type === 'shield' && isShieldBlockingAttack(dx, dy, e.facing)) {
          // Blocked by Aegis Shield! Stop safely just in front of shield
          const stopDist = Math.max(0, t * segLen - 14);
          ex = ox + dx * stopDist;
          ey = oy + dy * stopDist;
          segLen = stopDist;
          blockedBy = e;
          blockPoint = {
            x: ox + dx * (t * (wallHit ? wallHit.t : remaining)),
            y: oy + dy * (t * (wallHit ? wallHit.t : remaining))
          };
          stopNow = true;
          break;
        }
        hitEnemySet.add(e);
        hitEnemies.push({
          enemy: e,
          segIndex: segments.length,
          dirX: dx,
          dirY: dy,
          afterBounce: bounces > 0,
          backstab: e.type === 'shield',
          hitX: e.x,
          hitY: e.y
        });
      }

      // Evaluate hostile projectiles along the final clipped segment
      if (projectiles && projectiles.length) {
        for (let i = 0; i < projectiles.length; i++) {
          const p = projectiles[i];
          if (!p.alive || p.friendly || deflectedSet.has(p)) continue;
          const t = segmentCircleEntryT(ox, oy, ex, ey, p.x, p.y, (p.radius || 6) + PLAYER_RADIUS + 14);
          if (t !== null) {
            deflectedSet.add(p);
            deflectedProjectiles.push({
              proj: p,
              segIndex: segments.length,
              dirX: dx,
              dirY: dy
            });
          }
        }
      }

      segments.push({
        x1: ox,
        y1: oy,
        x2: ex,
        y2: ey,
        dx: dx,
        dy: dy,
        len: segLen,
        bounceIndex: bounces
      });
      totalLength += segLen;

      if (stopNow) break;

      // Reflect off Neon Mirror Wall
      const dot = dx * wallHit.nx + dy * wallHit.ny;
      const rx = dx - 2 * dot * wallHit.nx;
      const ry = dy - 2 * dot * wallHit.ny;
      const rLen = hypot2(rx, ry) || 1;
      dx = rx / rLen;
      dy = ry / rLen;

      bouncePoints.push({
        x: ex,
        y: ey,
        nx: wallHit.nx,
        ny: wallHit.ny,
        mirror: wallHit.mirror,
        bounceIndex: bounces
      });

      bounces++;
      remaining = remaining - segLen + DASH_BOUNCE_BONUS;
      ox = ex + wallHit.nx * 0.65;
      oy = ey + wallHit.ny * 0.65;
    }

    const lastSeg = segments.length ? segments[segments.length - 1] : null;
    const endPos = lastSeg ? { x: lastSeg.x2, y: lastSeg.y2 } : { x: startX, y: startY };
    resolvePointCollisions(endPos, walls, mirrors, PLAYER_RADIUS);

    return {
      segments: segments,
      bouncePoints: bouncePoints,
      hitEnemies: hitEnemies,
      deflectedProjectiles: deflectedProjectiles,
      blockedBy: blockedBy,
      blockPoint: blockPoint,
      endX: endPos.x,
      endY: endPos.y,
      totalLength: totalLength,
      bounces: bounces
    };
  }

  // Helper to compute exact ideal bounce point on a mirror from player to target
  function computeMirrorBounceHint(px, py, tx, ty, m) {
    const f = mirrorFrame(m);
    // Offset mirror surface line slightly toward the player side by MIRROR_HALF_THICK + PLAYER_RADIUS
    const sideSign = ((px - f.cx) * f.nx + (py - f.cy) * f.ny) >= 0 ? 1 : -1;
    const offset = MIRROR_HALF_THICK + PLAYER_RADIUS;
    const scx = f.cx + f.nx * sideSign * offset;
    const scy = f.cy + f.ny * sideSign * offset;
    // Reflect target across surface line through (scx, scy) with normal (f.nx, f.ny)
    const dTarget = (tx - scx) * f.nx + (ty - scy) * f.ny;
    const rtx = tx - 2 * dTarget * f.nx;
    const rty = ty - 2 * dTarget * f.ny;
    // Intersect segment (px, py) -> (rtx, rty) with line
    const dPlayer = (px - scx) * f.nx + (py - scy) * f.ny;
    const denom = dPlayer - ((rtx - scx) * f.nx + (rty - scy) * f.ny);
    if (Math.abs(denom) < 1e-4) return { x: f.cx, y: f.cy };
    const t = dPlayer / denom;
    const ix = px + (rtx - px) * t;
    const iy = py + (rty - py) * t;
    // Project onto mirror line and clamp safely within mirror span
    const proj = clamp((ix - f.cx) * f.ux + (iy - f.cy) * f.uy, -f.hl + 24, f.hl - 24);
    return {
      x: f.cx + proj * f.ux,
      y: f.cy + proj * f.uy,
      aimX: scx + proj * f.ux,
      aimY: scy + proj * f.uy
    };
  }

  // --------------------------------------------------------------------------
  // 3. HANDCRAFTED STAGES (Stage 0 Tutorial Steps + 10 Dojo Stages + Endless Arenas)
  // --------------------------------------------------------------------------
  const TUTORIAL_CONFIGS = {
    step12: {
      id: 0,
      name: 'Dojo Trial — Basic Slash',
      kanji: '練',
      player: { x: 280, y: 376 },
      walls: [],
      mirrors: [],
      enemies: [
        { type: 'dummy', x: 840, y: 376, facing: Math.PI, tutorialPassive: true }
      ]
    },
    step3: {
      id: 0,
      name: 'Dojo Trial — Mirror Ricochet',
      kanji: '鏡',
      player: { x: 340, y: 220 },
      walls: [
        { x: 180, y: 360, w: 420, h: 36 }
      ],
      mirrors: [
        { x1: 900, y1: 155, x2: 900, y2: 595 }
      ],
      enemies: [
        { type: 'shield', x: 510, y: 520, facing: Math.PI, tutorialPassive: true }
      ]
    },
    step4: {
      id: 0,
      name: 'Dojo Trial — Ink-Chain Combo',
      kanji: '連',
      player: { x: 240, y: 410 },
      walls: [],
      mirrors: [
        { x1: 300, y1: 145, x2: 980, y2: 145 }
      ],
      enemies: [
        { type: 'dummy', x: 560, y: 350, facing: Math.PI, tutorialPassive: true },
        { type: 'dummy', x: 840, y: 298, facing: Math.PI, tutorialPassive: true }
      ]
    }
  };

  const STAGES = [
    {
      id: 1,
      name: 'Crimson Courtyard',
      subtitle: 'First blood on sacred tatami',
      kanji: KANJI_NUMS[1],
      parDashes: 2,
      parTime: 10,
      player: { x: 180, y: 380 },
      walls: [
        { x: 540, y: 470, w: 200, h: 36 }
      ],
      mirrors: [
        { x1: 320, y1: 120, x2: 960, y2: 120 }
      ],
      enemies: [
        { type: 'sentinel', x: 530, y: 320, facing: Math.PI },
        { type: 'sentinel', x: 860, y: 270, facing: Math.PI },
        { type: 'sentinel', x: 960, y: 540, facing: Math.PI }
      ]
    },
    {
      id: 2,
      name: 'Mirror Hall',
      subtitle: 'Bend steel around the Aegis Oni',
      kanji: KANJI_NUMS[2],
      parDashes: 2,
      parTime: 14,
      player: { x: 180, y: 220 },
      walls: [
        { x: 160, y: 350, w: 460, h: 38 },
        { x: 760, y: 220, w: 40, h: 160 }
      ],
      mirrors: [
        { x1: 1090, y1: 140, x2: 1090, y2: 610 },
        { x1: 320, y1: 115, x2: 940, y2: 115 }
      ],
      enemies: [
        { type: 'sentinel', x: 520, y: 215, facing: Math.PI },
        { type: 'shield', x: 460, y: 530, facing: Math.PI },
        { type: 'sentinel', x: 820, y: 530, facing: Math.PI },
        { type: 'sentinel', x: 960, y: 220, facing: Math.PI }
      ]
    },
    {
      id: 3,
      name: "The Archer's Gallery",
      subtitle: 'Slice through crimson laser sights — or deflect arrows back',
      kanji: KANJI_NUMS[3],
      parDashes: 3,
      parTime: 16,
      player: { x: 160, y: 376 },
      walls: [
        { x: 420, y: 180, w: 48, h: 140 },
        { x: 420, y: 440, w: 48, h: 140 },
        { x: 760, y: 300, w: 48, h: 160 }
      ],
      mirrors: [
        { x1: 240, y1: 106, x2: 1040, y2: 106 },
        { x1: 240, y1: 646, x2: 1040, y2: 646 }
      ],
      enemies: [
        { type: 'archer', x: 1040, y: 210, facing: Math.PI },
        { type: 'archer', x: 1040, y: 540, facing: Math.PI },
        { type: 'sentinel', x: 610, y: 240, facing: Math.PI },
        { type: 'sentinel', x: 610, y: 515, facing: Math.PI }
      ]
    },
    {
      id: 4,
      name: 'Aegis Bastion',
      subtitle: 'Angled prisms expose the demon guard',
      kanji: KANJI_NUMS[4],
      parDashes: 3,
      parTime: 18,
      player: { x: 170, y: 380 },
      walls: [
        { x: 450, y: 270, w: 44, h: 220 },
        { x: 830, y: 150, w: 44, h: 140 },
        { x: 830, y: 470, w: 44, h: 140 }
      ],
      mirrors: [
        { x1: 310, y1: 112, x2: 690, y2: 112 },
        { x1: 310, y1: 642, x2: 690, y2: 642 },
        { x1: 1030, y1: 130, x2: 1170, y2: 270 },
        { x1: 1170, y1: 490, x2: 1030, y2: 630 }
      ],
      enemies: [
        { type: 'shield', x: 640, y: 240, facing: Math.PI },
        { type: 'shield', x: 640, y: 520, facing: Math.PI },
        { type: 'archer', x: 1040, y: 380, facing: Math.PI },
        { type: 'sentinel', x: 960, y: 230, facing: Math.PI },
        { type: 'sentinel', x: 960, y: 530, facing: Math.PI }
      ]
    },
    {
      id: 5,
      name: 'Shadow Ambush',
      subtitle: 'Cut down lunging Dash Assassins mid-stalk',
      kanji: KANJI_NUMS[5],
      parDashes: 3,
      parTime: 18,
      player: { x: 640, y: 580 },
      walls: [
        { x: 400, y: 240, w: 56, h: 56 },
        { x: 824, y: 240, w: 56, h: 56 },
        { x: 400, y: 460, w: 56, h: 56 },
        { x: 824, y: 460, w: 56, h: 56 }
      ],
      mirrors: [
        { x1: 110, y1: 230, x2: 240, y2: 110 },
        { x1: 1040, y1: 110, x2: 1170, y2: 230 },
        { x1: 110, y1: 520, x2: 240, y2: 640 },
        { x1: 1040, y1: 640, x2: 1170, y2: 520 }
      ],
      enemies: [
        { type: 'assassin', x: 250, y: 280, facing: 0.4 },
        { type: 'assassin', x: 1030, y: 280, facing: 2.7 },
        { type: 'archer', x: 640, y: 155, facing: Math.PI * 0.5 },
        { type: 'sentinel', x: 540, y: 360, facing: Math.PI * 0.5 },
        { type: 'sentinel', x: 740, y: 360, facing: Math.PI * 0.5 }
      ]
    },
    {
      id: 6,
      name: 'Prism Crossfire',
      subtitle: 'Chain multi-bounces around the obsidian monolith',
      kanji: KANJI_NUMS[6],
      parDashes: 3,
      parTime: 20,
      player: { x: 160, y: 376 },
      walls: [
        { x: 590, y: 326, w: 100, h: 100 }
      ],
      mirrors: [
        { x1: 360, y1: 110, x2: 920, y2: 110 },
        { x1: 360, y1: 644, x2: 920, y2: 644 },
        { x1: 1140, y1: 180, x2: 1140, y2: 572 },
        { x1: 130, y1: 190, x2: 240, y2: 112 },
        { x1: 130, y1: 562, x2: 240, y2: 640 }
      ],
      enemies: [
        { type: 'archer', x: 640, y: 185, facing: Math.PI },
        { type: 'archer', x: 640, y: 565, facing: Math.PI },
        { type: 'archer', x: 1010, y: 376, facing: Math.PI },
        { type: 'shield', x: 420, y: 240, facing: Math.PI },
        { type: 'shield', x: 420, y: 512, facing: Math.PI },
        { type: 'sentinel', x: 880, y: 250, facing: Math.PI }
      ]
    },
    {
      id: 7,
      name: 'Bamboo Labyrinth',
      subtitle: 'Weave lightning through mirrored corridors',
      kanji: KANJI_NUMS[7],
      parDashes: 4,
      parTime: 22,
      player: { x: 150, y: 570 },
      walls: [
        { x: 320, y: 250, w: 44, h: 426 },
        { x: 620, y: 76, w: 44, h: 400 },
        { x: 920, y: 250, w: 44, h: 426 }
      ],
      mirrors: [
        { x1: 130, y1: 115, x2: 490, y2: 115 },
        { x1: 420, y1: 638, x2: 840, y2: 638 },
        { x1: 750, y1: 115, x2: 1140, y2: 115 },
        { x1: 1155, y1: 200, x2: 1155, y2: 590 }
      ],
      enemies: [
        { type: 'sentinel', x: 200, y: 220, facing: Math.PI * 0.5 },
        { type: 'shield', x: 480, y: 450, facing: -Math.PI * 0.5 },
        { type: 'assassin', x: 480, y: 230, facing: Math.PI * 0.5 },
        { type: 'archer', x: 780, y: 220, facing: Math.PI * 0.5 },
        { type: 'shield', x: 780, y: 490, facing: Math.PI },
        { type: 'assassin', x: 1055, y: 460, facing: -Math.PI * 0.5 }
      ]
    },
    {
      id: 8,
      name: 'Hall of Reflections',
      subtitle: 'Six mirrors — infinite angles of death',
      kanji: KANJI_NUMS[8],
      parDashes: 4,
      parTime: 24,
      player: { x: 640, y: 376 },
      walls: [
        { x: 380, y: 356, w: 120, h: 40 },
        { x: 780, y: 356, w: 120, h: 40 }
      ],
      mirrors: [
        { x1: 210, y1: 110, x2: 1070, y2: 110 },
        { x1: 210, y1: 642, x2: 1070, y2: 642 },
        { x1: 100, y1: 190, x2: 100, y2: 562 },
        { x1: 1180, y1: 190, x2: 1180, y2: 562 },
        { x1: 265, y1: 300, x2: 265, y2: 452 },
        { x1: 1015, y1: 300, x2: 1015, y2: 452 }
      ],
      enemies: [
        { type: 'shield', x: 240, y: 215, facing: 0.4 },
        { type: 'shield', x: 1040, y: 215, facing: Math.PI - 0.4 },
        { type: 'shield', x: 640, y: 525, facing: -Math.PI * 0.5 },
        { type: 'archer', x: 240, y: 535, facing: -0.4 },
        { type: 'archer', x: 1040, y: 535, facing: -Math.PI + 0.4 },
        { type: 'assassin', x: 450, y: 180, facing: Math.PI * 0.5 },
        { type: 'assassin', x: 830, y: 180, facing: Math.PI * 0.5 }
      ]
    },
    {
      id: 9,
      name: 'Oni Gauntlet',
      subtitle: 'Breach the twin bastions under heavy fire',
      kanji: KANJI_NUMS[9],
      parDashes: 4,
      parTime: 26,
      player: { x: 145, y: 376 },
      walls: [
        { x: 340, y: 190, w: 46, h: 150 },
        { x: 340, y: 420, w: 46, h: 150 },
        { x: 630, y: 280, w: 46, h: 200 },
        { x: 920, y: 150, w: 46, h: 160 },
        { x: 920, y: 440, w: 46, h: 160 }
      ],
      mirrors: [
        { x1: 200, y1: 108, x2: 860, y2: 108 },
        { x1: 200, y1: 644, x2: 860, y2: 644 },
        { x1: 1150, y1: 150, x2: 1150, y2: 602 },
        { x1: 500, y1: 190, x2: 580, y2: 270 },
        { x1: 500, y1: 562, x2: 580, y2: 482 }
      ],
      enemies: [
        { type: 'sentinel', x: 470, y: 376, facing: Math.PI },
        { type: 'assassin', x: 480, y: 155, facing: Math.PI },
        { type: 'assassin', x: 480, y: 595, facing: Math.PI },
        { type: 'shield', x: 780, y: 240, facing: Math.PI },
        { type: 'shield', x: 780, y: 512, facing: Math.PI },
        { type: 'archer', x: 1045, y: 200, facing: Math.PI },
        { type: 'archer', x: 1045, y: 376, facing: Math.PI },
        { type: 'archer', x: 1045, y: 552, facing: Math.PI },
        { type: 'assassin', x: 790, y: 376, facing: Math.PI },
        { type: 'sentinel', x: 245, y: 170, facing: Math.PI * 0.5 }
      ]
    },
    {
      id: 10,
      name: "Shogun's Sanctum",
      subtitle: 'Master of the Neon Blade — final trial',
      kanji: KANJI_NUMS[10],
      parDashes: 5,
      parTime: 30,
      player: { x: 150, y: 376 },
      walls: [
        { x: 370, y: 215, w: 54, h: 90 },
        { x: 370, y: 447, w: 54, h: 90 },
        { x: 790, y: 215, w: 54, h: 90 },
        { x: 790, y: 447, w: 54, h: 90 },
        { x: 585, y: 346, w: 60, h: 60 }
      ],
      mirrors: [
        { x1: 290, y1: 108, x2: 990, y2: 108 },
        { x1: 290, y1: 644, x2: 990, y2: 644 },
        { x1: 112, y1: 220, x2: 225, y2: 112 },
        { x1: 112, y1: 532, x2: 225, y2: 640 },
        { x1: 1055, y1: 112, x2: 1168, y2: 220 },
        { x1: 1055, y1: 640, x2: 1168, y2: 532 }
      ],
      enemies: [
        { type: 'sentinel', x: 490, y: 255, facing: Math.PI },
        { type: 'sentinel', x: 490, y: 497, facing: Math.PI },
        { type: 'shield', x: 710, y: 255, facing: Math.PI },
        { type: 'shield', x: 710, y: 497, facing: Math.PI },
        { type: 'shield', x: 960, y: 376, facing: Math.PI },
        { type: 'archer', x: 1075, y: 270, facing: Math.PI },
        { type: 'archer', x: 1075, y: 482, facing: Math.PI },
        { type: 'archer', x: 615, y: 165, facing: Math.PI },
        { type: 'assassin', x: 615, y: 585, facing: Math.PI },
        { type: 'assassin', x: 905, y: 185, facing: Math.PI },
        { type: 'assassin', x: 905, y: 567, facing: Math.PI }
      ]
    }
  ];

  const ENDLESS_ARENAS = [
    {
      name: 'Sanctum Courtyard',
      walls: [
        { x: 390, y: 230, w: 54, h: 54 },
        { x: 836, y: 230, w: 54, h: 54 },
        { x: 390, y: 468, w: 54, h: 54 },
        { x: 836, y: 468, w: 54, h: 54 }
      ],
      mirrors: [
        { x1: 280, y1: 110, x2: 1000, y2: 110 },
        { x1: 280, y1: 642, x2: 1000, y2: 642 },
        { x1: 112, y1: 220, x2: 220, y2: 114 },
        { x1: 1060, y1: 114, x2: 1168, y2: 220 },
        { x1: 112, y1: 532, x2: 220, y2: 638 },
        { x1: 1060, y1: 638, x2: 1168, y2: 532 }
      ]
    },
    {
      name: 'Twin Monoliths',
      walls: [
        { x: 430, y: 280, w: 46, h: 192 },
        { x: 804, y: 280, w: 46, h: 192 }
      ],
      mirrors: [
        { x1: 200, y1: 110, x2: 1080, y2: 110 },
        { x1: 200, y1: 642, x2: 1080, y2: 642 },
        { x1: 104, y1: 200, x2: 104, y2: 552 },
        { x1: 1176, y1: 200, x2: 1176, y2: 552 }
      ]
    },
    {
      name: 'Prism Altar',
      walls: [
        { x: 585, y: 326, w: 110, h: 100 }
      ],
      mirrors: [
        { x1: 310, y1: 112, x2: 970, y2: 112 },
        { x1: 310, y1: 640, x2: 970, y2: 640 },
        { x1: 130, y1: 250, x2: 250, y2: 130 },
        { x1: 1030, y1: 130, x2: 1150, y2: 250 },
        { x1: 130, y1: 502, x2: 250, y2: 622 },
        { x1: 1030, y1: 622, x2: 1150, y2: 502 }
      ]
    }
  ];

  // Export core data & math for headless jsc verification before DOM bootstrap
  const EXPORT_API = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    ARENA: ARENA,
    PLAYER_RADIUS: PLAYER_RADIUS,
    MIRROR_HALF_THICK: MIRROR_HALF_THICK,
    DASH_BASE_RANGE: DASH_BASE_RANGE,
    DASH_BOUNCE_BONUS: DASH_BOUNCE_BONUS,
    MAX_BOUNCES: MAX_BOUNCES,
    ENEMY_SPECS: ENEMY_SPECS,
    TUTORIAL_CONFIGS: TUTORIAL_CONFIGS,
    STAGES: STAGES,
    ENDLESS_ARENAS: ENDLESS_ARENAS,
    mirrorFrame: mirrorFrame,
    isPointBlocked: isPointBlocked,
    resolvePointCollisions: resolvePointCollisions,
    raycastWorld: raycastWorld,
    hasLineOfSight: hasLineOfSight,
    isShieldBlockingAttack: isShieldBlockingAttack,
    computeDashTrace: computeDashTrace,
    computeMirrorBounceHint: computeMirrorBounceHint
  };

  if (typeof root !== 'undefined') {
    root.RICOCHET_RONIN_CORE = EXPORT_API;
  }

  // Stop here when loaded inside headless JavaScriptCore (no DOM)
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  // --------------------------------------------------------------------------
  // 4. PROCEDURAL WEB AUDIO ENGINE
  // --------------------------------------------------------------------------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.btNodes = null;
      this.btHeartbeatTimer = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.65;
        this.master.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer(1.0);
      } catch (e) {
        this.ctx = null;
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.65, this.ctx.currentTime, 0.02);
      }
    }

    _createNoiseBuffer(seconds) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = this.ctx.createBuffer(1, len, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    startBulletTime() {
      this.init();
      if (!this.ctx || this.btNodes) return;
      const now = this.ctx.currentTime;

      // Lowpass downward whoosh
      const whooshSrc = this.ctx.createBufferSource();
      whooshSrc.buffer = this.noiseBuffer;
      const whooshFilter = this.ctx.createBiquadFilter();
      whooshFilter.type = 'lowpass';
      whooshFilter.frequency.setValueAtTime(1600, now);
      whooshFilter.frequency.exponentialRampToValueAtTime(160, now + 0.24);
      whooshFilter.Q.value = 2.4;
      const whooshGain = this.ctx.createGain();
      whooshGain.gain.setValueAtTime(0.001, now);
      whooshGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      whooshSrc.connect(whooshFilter);
      whooshFilter.connect(whooshGain);
      whooshGain.connect(this.master);
      whooshSrc.start(now);
      whooshSrc.stop(now + 0.3);

      // Deep focus hum drone
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(58, now);
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(116, now);
      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.setValueAtTime(180, now);
      const humGain = this.ctx.createGain();
      humGain.gain.setValueAtTime(0.001, now);
      humGain.gain.linearRampToValueAtTime(0.11, now + 0.14);

      osc.connect(humFilter);
      osc2.connect(humFilter);
      humFilter.connect(humGain);
      humGain.connect(this.master);
      osc.start(now);
      osc2.start(now);

      this.btNodes = { osc: osc, osc2: osc2, humGain: humGain };
      this.btHeartbeatTimer = 0.08;
    }

    updateBulletTime(realDt, active) {
      if (!active) {
        if (this.btNodes) this.stopBulletTime();
        return;
      }
      if (!this.ctx || !this.btNodes) return;
      this.btHeartbeatTimer -= realDt;
      if (this.btHeartbeatTimer <= 0) {
        this.btHeartbeatTimer = 0.68;
        this._playHeartbeatPulse();
      }
    }

    _playHeartbeatPulse() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const beats = [0, 0.14];
      for (let i = 0; i < beats.length; i++) {
        const t = now + beats[i];
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 74 : 62, t);
        osc.frequency.exponentialRampToValueAtTime(34, t + 0.11);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.18 : 0.11, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.15);
      }
    }

    stopBulletTime() {
      if (!this.btNodes || !this.ctx) {
        this.btNodes = null;
        return;
      }
      const now = this.ctx.currentTime;
      const nodes = this.btNodes;
      this.btNodes = null;
      try {
        nodes.humGain.gain.cancelScheduledValues(now);
        nodes.humGain.gain.setValueAtTime(Math.max(0.001, nodes.humGain.gain.value), now);
        nodes.humGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        nodes.osc.stop(now + 0.1);
        nodes.osc2.stop(now + 0.1);
      } catch (e) {}
    }

    playSlash(bounceCount) {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // High-passed razor steel burst
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3600 + bounceCount * 350, now);
      hp.frequency.exponentialRampToValueAtTime(900, now + 0.14);
      hp.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.32, now + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(this.master);
      src.start(now);
      src.stop(now + 0.18);

      // Blade whip tone
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.12);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2800, now);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.14, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(lp);
      lp.connect(og);
      og.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    playRicochet(bounceIndex, delaySec) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime + (delaySec || 0);
      const scale = [1046.5, 1318.5, 1567.98, 2093.0, 2349.3];
      const base = scale[Math.min(bounceIndex || 0, scale.length - 1)];

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(base, t);
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(base * 2.756, t); // crystalline metallic partial

      const g1 = this.ctx.createGain();
      g1.gain.setValueAtTime(0.001, t);
      g1.gain.linearRampToValueAtTime(0.24, t + 0.006);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.001, t);
      g2.gain.linearRampToValueAtTime(0.11, t + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc1.connect(g1);
      osc2.connect(g2);
      g1.connect(this.master);
      g2.connect(this.master);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.34);
      osc2.stop(t + 0.18);
    }

    playKill(comboIndex, delaySec) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime + (delaySec || 0);

      // Taiko punch
      const sub = this.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145, t);
      sub.frequency.exponentialRampToValueAtTime(42, t + 0.15);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.32, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      sub.connect(sg);
      sg.connect(this.master);
      sub.start(t);
      sub.stop(t + 0.18);

      // Cyber shatter noise burst
      const ns = this.ctx.createBufferSource();
      ns.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200 + comboIndex * 320, t);
      bp.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.22, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      ns.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      ns.start(t);
      ns.stop(t + 0.14);

      // Ascending Hirajoshi chime
      const notes = [587.33, 659.25, 783.99, 880.0, 1174.66, 1318.51];
      const freq = notes[Math.min(comboIndex || 0, notes.length - 1)];
      const chime = this.ctx.createOscillator();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(freq, t);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.001, t);
      cg.gain.linearRampToValueAtTime(0.18, t + 0.008);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      chime.connect(cg);
      cg.connect(this.master);
      chime.start(t);
      chime.stop(t + 0.3);
    }

    playComboFlourish(count) {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + 0.05;
      const chord = count >= 3 ? [587.33, 880, 1174.66, 1567.98] : [587.33, 880, 1174.66];
      for (let i = 0; i < chord.length; i++) {
        const t = now + i * 0.04;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chord[i], t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.45);
      }
    }

    playShieldBlock() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [240, 385, 575];
      for (let i = 0; i < freqs.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freqs[i], now);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.86, now + 0.22);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1100, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    }

    playDeflect() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [1760, 2637];
      for (let i = 0; i < freqs.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i], now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.22, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.36);
      }
    }

    playArcherFire() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.11);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playAssassinDash() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.exponentialRampToValueAtTime(280, now + 0.18);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.22);
    }

    playPlayerHit() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.28);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(750, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.32);
    }

    playVictory() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Resonant Japanese temple bell (D4 + metallic partials)
      const bellPartials = [293.66, 587.33, 811.0];
      for (let i = 0; i < bellPartials.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bellPartials[i], now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.08, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.45 - i * 0.25);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 1.5);
      }

      // Yo / Pentatonic koto pluck arpeggio (D4, E4, G4, A4, D5, E5, A5)
      const koto = [293.66, 329.63, 392.0, 440.0, 587.33, 659.25, 880.0];
      for (let i = 0; i < koto.length; i++) {
        const t = now + 0.09 + i * 0.075;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(koto[i], t);
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(3200, t);
        f.frequency.exponentialRampToValueAtTime(520, t + 0.55);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.007);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
        osc.connect(f);
        f.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.7);
      }
    }

    playUI() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  }

  // --------------------------------------------------------------------------
  // 5. PERSISTENCE (Safe localStorage wrapper)
  // --------------------------------------------------------------------------
  function loadSaveData() {
    const fallback = {
      tutorialCompleted: false,
      stages: {},
      endlessBestWave: 0,
      endlessBestScore: 0,
      muted: false
    };
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        tutorialCompleted: !!parsed.tutorialCompleted,
        stages: parsed.stages && typeof parsed.stages === 'object' ? parsed.stages : {},
        endlessBestWave: Number(parsed.endlessBestWave) || 0,
        endlessBestScore: Number(parsed.endlessBestScore) || 0,
        muted: !!parsed.muted
      };
    } catch (e) {
      return fallback;
    }
  }

  function writeSaveData(data) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  // --------------------------------------------------------------------------
  // 6. MAIN GAME CONTROLLER
  // --------------------------------------------------------------------------
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM References
  const dom = {
    hud: document.getElementById('hud'),
    hudStageBadge: document.getElementById('hud-stage-badge'),
    hudStageName: document.getElementById('hud-stage-name'),
    hudHearts: document.getElementById('hud-hearts'),
    hudFocusFill: document.getElementById('hud-focus-fill'),
    hudEnemies: document.getElementById('hud-enemies'),
    hudDashes: document.getElementById('hud-dashes'),
    hudScore: document.getElementById('hud-score'),
    btnHudTutorial: document.getElementById('btn-hud-tutorial'),
    btnHudStages: document.getElementById('btn-hud-stages'),
    btnHudRestart: document.getElementById('btn-hud-restart'),
    btnHudMute: document.getElementById('btn-hud-mute'),

    tutorialBar: document.getElementById('tutorial-bar'),
    tutorialDots: document.getElementById('tutorial-dots'),
    tutorialStepLabel: document.getElementById('tutorial-step-label'),
    tutorialText: document.getElementById('tutorial-text'),
    tutorialSubhint: document.getElementById('tutorial-subhint'),
    btnTutorialSkip: document.getElementById('btn-tutorial-skip'),

    screenTitle: document.getElementById('screen-title'),
    btnPlay: document.getElementById('btn-play'),
    btnPlayLabel: document.getElementById('btn-play-label'),
    btnOpenStages: document.getElementById('btn-open-stages'),
    btnEndless: document.getElementById('btn-endless'),
    btnTitleTutorial: document.getElementById('btn-title-tutorial'),
    titleProgress: document.getElementById('title-progress-summary'),

    screenClear: document.getElementById('screen-clear'),
    clearKicker: document.getElementById('clear-kicker'),
    clearTitle: document.getElementById('clear-title'),
    clearRankRow: document.getElementById('clear-rank-row'),
    clearRankBadge: document.getElementById('clear-rank-badge'),
    clearStars: document.getElementById('clear-stars'),
    clearRankSub: document.getElementById('clear-rank-sub'),
    clearStats: document.getElementById('clear-stats'),
    statScore: document.getElementById('stat-score'),
    statTime: document.getElementById('stat-time'),
    statDashes: document.getElementById('stat-dashes'),
    statChain: document.getElementById('stat-chain'),
    btnNextStage: document.getElementById('btn-next-stage'),
    btnClearReplay: document.getElementById('btn-clear-replay'),
    btnClearStages: document.getElementById('btn-clear-stages'),

    screenDefeat: document.getElementById('screen-defeat'),
    defeatTitle: document.getElementById('defeat-title'),
    defeatSub: document.getElementById('defeat-sub'),
    defeatEndlessStats: document.getElementById('defeat-endless-stats'),
    defeatWave: document.getElementById('defeat-wave'),
    defeatScore: document.getElementById('defeat-score'),
    defeatBestWave: document.getElementById('defeat-best-wave'),
    defeatBestScore: document.getElementById('defeat-best-score'),
    btnDefeatRetry: document.getElementById('btn-defeat-retry'),
    btnDefeatStages: document.getElementById('btn-defeat-stages'),
    btnDefeatTitle: document.getElementById('btn-defeat-title'),

    stageDrawer: document.getElementById('stage-drawer'),
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    btnCloseDrawer: document.getElementById('btn-close-drawer'),
    btnDrawerTutorial: document.getElementById('btn-drawer-tutorial'),
    drawerTutorialStatus: document.getElementById('drawer-tutorial-status'),
    btnDrawerEndless: document.getElementById('btn-drawer-endless'),
    drawerEndlessBest: document.getElementById('drawer-endless-best'),
    stageGrid: document.getElementById('stage-grid')
  };

  const sound = new SoundEngine();
  const save = loadSaveData();
  sound.setMuted(save.muted);

  // Viewport transform state
  const view = {
    cssW: WORLD_W,
    cssH: WORLD_H,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0
  };

  // Global game state
  const state = {
    screen: 'title', // 'title' | 'playing' | 'clear' | 'defeat'
    mode: 'campaign', // 'tutorial' | 'campaign' | 'endless'
    drawerOpen: false,

    stageIndex: 0, // 0..9 for campaign
    stageId: 1,
    stageName: '',
    stageKanji: '斬',
    parDashes: 2,
    parTime: 12,

    // Tutorial tracking
    tutorialStep: 1, // 1, 2, 3, 4
    tutorialHoldLockedTime: 0,
    tutorialTransitionTimer: 0,
    tutorialPassedBannerTimer: 0,

    // Endless tracking
    endlessWave: 1,
    endlessArenaIdx: 0,
    endlessWaveTransition: 0,

    // Active world geometry & entities
    walls: [],
    mirrors: [],
    enemies: [],
    projectiles: [],

    // Player
    player: {
      x: 240,
      y: 380,
      angle: 0,
      hearts: 3,
      maxHearts: 3,
      focus: 100,
      dashCooldown: 0,
      invulnTimer: 0,
      hurtFlash: 0,
      scarf: []
    },

    // Input & Bullet Time
    mouseX: 640,
    mouseY: 360,
    keys: Object.create(null),
    aiming: false,
    aimSource: null, // 'mouse' | 'space'
    timeScale: 1,
    bulletTimeBlend: 0, // 0..1 smooth visual blend

    // Run Metrics
    score: 0,
    dashes: 0,
    maxCombo: 1,
    ricochetKills: 0,
    deflectKills: 0,
    stageTime: 0,
    clearInputLock: 0,

    // Visual Juice
    hitStopTimer: 0,
    shakeTime: 0,
    shakeMag: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    clock: 0,
    petals: [],
    particles: [],
    slashRibbons: [],
    afterimages: [],
    splitCorpses: [],
    mirrorFlashes: [],
    floatingTexts: [],
    currentTrace: null
  };

  // --------------------------------------------------------------------------
  // 7. AMBIENT CHERRY BLOSSOMS & VISUAL EFFECTS HELPERS
  // --------------------------------------------------------------------------
  function initPetals() {
    state.petals = [];
    for (let i = 0; i < 32; i++) {
      state.petals.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: -18 - Math.random() * 24,
        vy: 14 + Math.random() * 22,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.2,
        size: 3.2 + Math.random() * 4.2,
        alpha: 0.25 + Math.random() * 0.45,
        hue: Math.random() < 0.75 ? '#ff7aa2' : '#ffb8cc'
      });
    }
  }

  function initPlayerScarf(px, py) {
    state.player.scarf = [];
    for (let i = 0; i < 7; i++) {
      state.player.scarf.push({ x: px - i * 5, y: py });
    }
  }

  function spawnSakuraBurst(x, y, count, goldBoost) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 230;
      const isGold = goldBoost && Math.random() < 0.28;
      state.particles.push({
        kind: 'petal',
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        size: 3.5 + Math.random() * 4.5,
        life: 0.55 + Math.random() * 0.55,
        maxLife: 1.1,
        color: isGold ? '#ffd166' : (Math.random() < 0.5 ? '#ff4f72' : '#ffa6c1')
      });
    }
  }

  function spawnInkSplatter(x, y, dirX, dirY, count) {
    const baseAngle = Math.atan2(dirY, dirX);
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.4;
      const a = baseAngle + spread;
      const spd = 90 + Math.random() * 340;
      state.particles.push({
        kind: 'ink',
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 6.5,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        color: Math.random() < 0.45 ? '#ff4f72' : '#090b12'
      });
    }
  }

  function spawnSparks(x, y, nx, ny, color, count) {
    const base = Math.atan2(ny, nx);
    for (let i = 0; i < count; i++) {
      const a = base + (Math.random() - 0.5) * 1.9;
      const spd = 110 + Math.random() * 280;
      state.particles.push({
        kind: 'spark',
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2 + Math.random() * 2.5,
        life: 0.22 + Math.random() * 0.28,
        maxLife: 0.5,
        color: color
      });
    }
  }

  function addFloatingText(x, y, text, color, scale) {
    state.floatingTexts.push({
      x: clamp(x, ARENA.left + 80, ARENA.right - 80),
      y: clamp(y, ARENA.top + 36, ARENA.bottom - 36),
      text: text,
      color: color || '#ffd166',
      scale: scale || 1,
      life: 1.05,
      maxLife: 1.05
    });
  }

  function triggerShake(mag, dur) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTime = Math.max(state.shakeTime, dur);
  }

  // --------------------------------------------------------------------------
  // 8. STAGE LOADING, TUTORIAL FLOW, & ENDLESS WAVE GENERATION
  // --------------------------------------------------------------------------
  function makeEnemyEntity(spec, index) {
    const info = ENEMY_SPECS[spec.type] || ENEMY_SPECS.sentinel;
    return {
      id: index,
      type: spec.type,
      x: spec.x,
      y: spec.y,
      radius: info.radius,
      facing: typeof spec.facing === 'number' ? spec.facing : Math.PI,
      alive: true,
      tutorialPassive: !!spec.tutorialPassive,
      spawnDelay: 0.65 + (index % 3) * 0.14,
      aiState: 'idle',
      aiTimer: 0.9 + (index % 4) * 0.28,
      aimAngle: typeof spec.facing === 'number' ? spec.facing : Math.PI,
      lockX: spec.x,
      lockY: spec.y,
      dashTargetX: spec.x,
      dashTargetY: spec.y,
      dashSpeed: 740,
      pulsePhase: Math.random() * Math.PI * 2
    };
  }

  function clearTransientEffects() {
    state.projectiles = [];
    state.particles = [];
    state.slashRibbons = [];
    state.afterimages = [];
    state.splitCorpses = [];
    state.mirrorFlashes = [];
    state.floatingTexts = [];
    state.hitStopTimer = 0;
    state.shakeTime = 0;
    state.shakeMag = 0;
    state.flashAlpha = 0;
    state.aiming = false;
    state.aimSource = null;
    state.timeScale = 1;
    state.bulletTimeBlend = 0;
    state.currentTrace = null;
    sound.stopBulletTime();
  }

  function loadLayout(cfg, resetHearts) {
    clearTransientEffects();
    state.walls = cfg.walls.map(function (w) { return { x: w.x, y: w.y, w: w.w, h: w.h }; });
    state.mirrors = cfg.mirrors.map(function (m) {
      return { x1: m.x1, y1: m.y1, x2: m.x2, y2: m.y2, flash: 0 };
    });
    state.enemies = cfg.enemies.map(function (e, idx) { return makeEnemyEntity(e, idx); });

    state.player.x = cfg.player.x;
    state.player.y = cfg.player.y;
    resolvePointCollisions(state.player, state.walls, state.mirrors, PLAYER_RADIUS);
    initPlayerScarf(state.player.x, state.player.y);

    if (resetHearts) {
      state.player.hearts = state.player.maxHearts;
    }
    state.player.focus = 100;
    state.player.dashCooldown = 0;
    state.player.invulnTimer = 0.6;
    state.player.hurtFlash = 0;
    state.player.angle = 0;
  }

  function startCampaignStage(stageIdx) {
    const idx = clamp(stageIdx, 0, STAGES.length - 1);
    const st = STAGES[idx];
    state.mode = 'campaign';
    state.screen = 'playing';
    state.stageIndex = idx;
    state.stageId = st.id;
    state.stageName = st.name;
    state.stageKanji = st.kanji;
    state.parDashes = st.parDashes;
    state.parTime = st.parTime;

    state.score = 0;
    state.dashes = 0;
    state.maxCombo = 1;
    state.ricochetKills = 0;
    state.deflectKills = 0;
    state.stageTime = 0;

    loadLayout(st, true);
    hideAllOverlays();
    dom.hud.classList.remove('hidden');
    dom.tutorialBar.classList.add('hidden');
    updateHUD();
  }

  function startTutorial(step) {
    state.mode = 'tutorial';
    state.screen = 'playing';
    state.tutorialStep = step || 1;
    state.tutorialHoldLockedTime = 0;
    state.tutorialTransitionTimer = 0;
    state.tutorialPassedBannerTimer = 0;
    state.stageId = 0;
    state.score = 0;
    state.dashes = 0;
    state.maxCombo = 1;
    state.stageTime = 0;

    setupTutorialStep(state.tutorialStep);
    hideAllOverlays();
    dom.hud.classList.remove('hidden');
    dom.tutorialBar.classList.remove('hidden');
    updateHUD();
  }

  function setupTutorialStep(step) {
    state.tutorialStep = step;
    state.tutorialHoldLockedTime = 0;
    state.tutorialTransitionTimer = 0;

    let cfg = TUTORIAL_CONFIGS.step12;
    if (step === 3) cfg = TUTORIAL_CONFIGS.step3;
    else if (step === 4) cfg = TUTORIAL_CONFIGS.step4;

    state.stageName = cfg.name;
    state.stageKanji = cfg.kanji;
    if (step !== 2) {
      loadLayout(cfg, true);
    }
    renderTutorialPrompt();
  }

  function renderTutorialPrompt() {
    const step = state.tutorialStep;
    const dots = dom.tutorialDots.children;
    for (let i = 0; i < dots.length; i++) {
      dots[i].className = 't-dot' + (i + 1 < step ? ' done' : (i + 1 === step ? ' active' : ''));
    }
    dom.tutorialStepLabel.textContent = 'STEP ' + step + ' / 4';

    if (step === 1) {
      dom.tutorialText.innerHTML =
        '<strong>HOLD Left Mouse</strong> to slow time and aim your katana line at the <span class="hl-crimson">Straw Dummy</span>.';
      dom.tutorialSubhint.textContent = 'Tip: You can also hold SPACE + aim with your mouse.';
    } else if (step === 2) {
      dom.tutorialText.innerHTML =
        '<strong>RELEASE</strong> to dash-slash straight through it!';
      dom.tutorialSubhint.textContent = 'Let go of Left Mouse (or Space) while locked onto the target!';
    } else if (step === 3) {
      dom.tutorialText.innerHTML =
        'Now aim at the glowing <span class="hl-cyan">Cyan Mirror Wall</span> to <strong>RICOCHET</strong> around the barrier and slice the Guard from behind!';
      dom.tutorialSubhint.textContent = 'Aim at the pulsing cyan beacon on the mirror — front shields block direct attacks!';
    } else if (step === 4) {
      dom.tutorialText.innerHTML =
        'Line up <strong>2 targets in ONE slash</strong> to score a <span class="hl-crimson">Multi-Kill Combo</span>!';
      dom.tutorialSubhint.textContent = 'Ink-Chain Combos (×2+) refill Focus and dash cooldown instantly!';
    }
  }

  function startEndlessMode() {
    state.mode = 'endless';
    state.screen = 'playing';
    state.endlessWave = 1;
    state.endlessArenaIdx = 0;
    state.endlessWaveTransition = 0;
    state.score = 0;
    state.dashes = 0;
    state.maxCombo = 1;
    state.ricochetKills = 0;
    state.deflectKills = 0;
    state.stageTime = 0;
    state.player.hearts = state.player.maxHearts;

    spawnEndlessWave(1, true);
    hideAllOverlays();
    dom.hud.classList.remove('hidden');
    dom.tutorialBar.classList.add('hidden');
    updateHUD();
  }

  function spawnEndlessWave(wave, resetPlayerPos) {
    state.endlessWave = wave;
    const arenaIdx = (wave - 1) % ENDLESS_ARENAS.length;
    const arena = ENDLESS_ARENAS[arenaIdx];
    state.endlessArenaIdx = arenaIdx;
    state.stageName = arena.name;
    state.stageKanji = '無';

    // Heal +1 heart every 3 waves cleared
    if (wave > 1 && (wave - 1) % 3 === 0 && state.player.hearts < state.player.maxHearts) {
      state.player.hearts++;
      addFloatingText(state.player.x, state.player.y - 34, '+1 HEART RESTORED', '#ff4f72', 1.15);
    }

    const px = resetPlayerPos ? 220 : state.player.x;
    const py = resetPlayerPos ? 376 : state.player.y;
    const enemies = [];
    const totalCount = Math.min(12, 3 + wave);

    // Choose enemy mix scaling with wave
    const pool = ['sentinel'];
    if (wave >= 1) pool.push('archer');
    if (wave >= 2) pool.push('shield');
    if (wave >= 3) pool.push('assassin');

    for (let i = 0; i < totalCount; i++) {
      let type = pool[Math.floor(Math.random() * pool.length)];
      if (wave === 1 && i < 2) type = 'sentinel';
      const radius = ENEMY_SPECS[type].radius;

      let placed = null;
      for (let attempt = 0; attempt < 90; attempt++) {
        const cx = ARENA.left + 64 + Math.random() * (ARENA.right - ARENA.left - 128);
        const cy = ARENA.top + 64 + Math.random() * (ARENA.bottom - ARENA.top - 128);
        if (hypot2(cx - px, cy - py) < 200) continue;
        if (isPointBlocked(cx, cy, arena.walls, arena.mirrors, radius + 16)) continue;
        let tooClose = false;
        for (let j = 0; j < enemies.length; j++) {
          if (hypot2(cx - enemies[j].x, cy - enemies[j].y) < 72) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          placed = { x: cx, y: cy };
          break;
        }
      }
      if (placed) {
        enemies.push({
          type: type,
          x: placed.x,
          y: placed.y,
          facing: Math.atan2(py - placed.y, px - placed.x)
        });
      }
    }

    loadLayout({
      player: { x: px, y: py },
      walls: arena.walls,
      mirrors: arena.mirrors,
      enemies: enemies
    }, resetPlayerPos);

    addFloatingText(WORLD_W * 0.5, 160, 'WAVE ' + wave + ' — ' + arena.name.toUpperCase(), '#38e8ff', 1.35);
    updateHUD();
  }

  function retryCurrent() {
    if (state.mode === 'tutorial') {
      startTutorial(state.tutorialStep);
    } else if (state.mode === 'endless') {
      startEndlessMode();
    } else {
      startCampaignStage(state.stageIndex);
    }
  }

  // --------------------------------------------------------------------------
  // 9. COMBAT: DASH-SLASH EXECUTION, COMBOS, DEFLECTIONS, & DAMAGE
  // --------------------------------------------------------------------------
  function executeDash() {
    if (state.screen !== 'playing' || state.player.dashCooldown > 0) return;

    const dx = state.mouseX - state.player.x;
    const dy = state.mouseY - state.player.y;
    const angle = hypot2(dx, dy) > 4 ? Math.atan2(dy, dx) : state.player.angle;
    state.player.angle = angle;

    const trace = computeDashTrace(
      state.player.x,
      state.player.y,
      angle,
      state.walls,
      state.mirrors,
      state.enemies,
      state.projectiles
    );

    if (trace.totalLength < 14 && !trace.blockedBy) return;

    state.dashes++;
    sound.playSlash(trace.bounces);

    // Spawn afterimages along path
    for (let s = 0; s < trace.segments.length; s++) {
      const seg = trace.segments[s];
      const steps = Math.max(1, Math.min(5, Math.floor(seg.len / 85)));
      for (let k = 0; k < steps; k++) {
        const frac = k / steps;
        state.afterimages.push({
          x: seg.x1 + (seg.x2 - seg.x1) * frac,
          y: seg.y1 + (seg.y2 - seg.y1) * frac,
          angle: Math.atan2(seg.dy, seg.dx),
          life: 0.28 + s * 0.04,
          maxLife: 0.34,
          cyan: s > 0
        });
      }
    }

    // Spawn ricochet sparks, mirror glow flashes & staggered metallic pings
    for (let b = 0; b < trace.bouncePoints.length; b++) {
      const bp = trace.bouncePoints[b];
      if (bp.mirror) bp.mirror.flash = 1.0;
      state.mirrorFlashes.push({
        x: bp.x,
        y: bp.y,
        life: 0.38,
        maxLife: 0.38
      });
      spawnSparks(bp.x, bp.y, bp.nx, bp.ny, '#38e8ff', 14);
      sound.playRicochet(b, b * 0.045);
    }

    // Move player to dash endpoint & grant brief landing invulnerability
    const prevX = state.player.x;
    const prevY = state.player.y;
    state.player.x = trace.endX;
    state.player.y = trace.endY;
    state.player.invulnTimer = Math.max(state.player.invulnTimer, 0.28);

    // Update scarf to whip from previous origin toward landing point
    for (let i = 0; i < state.player.scarf.length; i++) {
      const frac = i / state.player.scarf.length;
      state.player.scarf[i].x = state.player.x + (prevX - state.player.x) * frac * 0.45;
      state.player.scarf[i].y = state.player.y + (prevY - state.player.y) * frac * 0.45;
    }

    // Handle Deflected Enemy Projectiles!
    let deflectedCount = 0;
    for (let i = 0; i < trace.deflectedProjectiles.length; i++) {
      const dp = trace.deflectedProjectiles[i];
      const p = dp.proj;
      if (!p.alive || p.friendly) continue;
      deflectedCount++;
      p.friendly = true;
      p.bouncesLeft = 2;
      p.life = 2.6;
      // Aim back directly toward shooter if still alive, else nearest enemy, else reverse
      let target = (p.owner && p.owner.alive) ? p.owner : null;
      if (!target) {
        let bestDist = Infinity;
        for (let eIdx = 0; eIdx < state.enemies.length; eIdx++) {
          const e = state.enemies[eIdx];
          if (!e.alive) continue;
          const d = hypot2(e.x - p.x, e.y - p.y);
          if (d < bestDist) { bestDist = d; target = e; }
        }
      }
      if (target) {
        const a = Math.atan2(target.y - p.y, target.x - p.x);
        p.vx = Math.cos(a) * 860;
        p.vy = Math.sin(a) * 860;
      } else {
        p.vx = -p.vx * 1.45;
        p.vy = -p.vy * 1.45;
      }
      spawnSparks(p.x, p.y, p.vx, p.vy, '#ffd166', 14);
      addFloatingText(p.x, p.y - 18, 'DEFLECT! +150', '#38e8ff', 1.05);
      state.score += 150;
      sound.playDeflect();
    }

    // Handle Kills along the dash path
    const kills = trace.hitEnemies;
    const killCount = kills.length;
    const isCombo = killCount >= 2;

    // Ink-brush slash ribbons along every segment
    state.slashRibbons.push({
      segments: trace.segments.slice(),
      combo: killCount,
      hasBounce: trace.bounces > 0,
      life: isCombo ? 0.56 : 0.36,
      maxLife: isCombo ? 0.56 : 0.36
    });

    for (let i = 0; i < killCount; i++) {
      const hk = kills[i];
      killEnemy(hk.enemy, hk.dirX, hk.dirY, i, hk.afterBounce, hk.backstab, false);
    }

    // Handle Shield Block feedback
    if (trace.blockedBy && trace.blockPoint) {
      sound.playShieldBlock();
      spawnSparks(trace.blockPoint.x, trace.blockPoint.y, -Math.cos(angle), -Math.sin(angle), '#ffd166', 18);
      triggerShake(7, 0.16);
      addFloatingText(
        trace.blockedBy.x,
        trace.blockedBy.y - 32,
        'BLOCKED! STRIKE FROM BEHIND',
        '#ffd166',
        0.95
      );
    }

    // Combo rewards, Focus refill & Hit-Stop!
    if (isCombo) {
      state.maxCombo = Math.max(state.maxCombo, killCount);
      const comboBonus = killCount * killCount * 150 + trace.bounces * 100;
      state.score += comboBonus;
      state.player.focus = 100;
      state.player.dashCooldown = 0; // Instant refill!
      state.hitStopTimer = 0.055; // Crisp 55ms hit-stop impact frame!
      state.flashAlpha = 0.24;
      state.flashColor = '#ffd166';
      triggerShake(11, 0.24);
      sound.playComboFlourish(killCount);

      const kanjiCombo = ['', '', '二連斬', '三連斬', '四連斬', '五連斬'][Math.min(killCount, 5)] || '連斬';
      const label = kanjiCombo + ' INK CHAIN ×' + killCount + '!';
      const midKill = kills[Math.floor(killCount / 2)].enemy;
      addFloatingText(midKill.x, midKill.y - 44, label, '#ffd166', 1.32);
      addFloatingText(state.player.x, state.player.y - 26, 'FOCUS REFILLED', '#38e8ff', 0.85);
    } else if (killCount === 1) {
      state.player.focus = Math.min(100, state.player.focus + 45);
      state.player.dashCooldown = 0.12;
      state.hitStopTimer = 0.038;
      state.flashAlpha = 0.12;
      state.flashColor = '#ff4f72';
      triggerShake(6.5, 0.15);
    } else if (deflectedCount > 0) {
      state.player.focus = Math.min(100, state.player.focus + 55);
      state.player.dashCooldown = 0.08;
      state.hitStopTimer = 0.04;
      triggerShake(5, 0.12);
    } else {
      state.player.dashCooldown = 0.30;
      triggerShake(2.5, 0.08);
    }

    // Tutorial progression checks
    if (state.mode === 'tutorial') {
      handleTutorialAfterDash(killCount, trace.bounces);
    } else {
      checkStageCleared();
    }

    updateHUD();
  }

  function killEnemy(e, dirX, dirY, comboIdx, afterBounce, backstab, viaDeflect) {
    if (!e.alive) return;
    e.alive = false;

    const slashAngle = Math.atan2(dirY, dirX);
    const info = ENEMY_SPECS[e.type] || ENEMY_SPECS.sentinel;

    // Split enemy into two sliding cyber-ink halves
    state.splitCorpses.push({
      x: e.x,
      y: e.y,
      radius: e.radius,
      color: info.color,
      accent: info.accent,
      slashAngle: slashAngle,
      life: 0.72,
      maxLife: 0.72
    });

    spawnSakuraBurst(e.x, e.y, comboIdx >= 1 ? 26 : 16, afterBounce || comboIdx >= 1);
    spawnInkSplatter(e.x, e.y, dirX, dirY, 14);
    sound.playKill(comboIdx, comboIdx * 0.04);

    let pts = 100;
    if (afterBounce) {
      pts += 120;
      state.ricochetKills++;
    }
    if (backstab) pts += 100;
    if (viaDeflect) {
      pts += 200;
      state.deflectKills++;
    }
    state.score += pts;

    if (viaDeflect) {
      addFloatingText(e.x, e.y - 26, 'PARRY KILL! +' + pts, '#38e8ff', 1.15);
    } else if (afterBounce && backstab) {
      addFloatingText(e.x, e.y - 26, 'RICOCHET BACKSTAB! +' + pts, '#38e8ff', 1.1);
    } else if (afterBounce) {
      addFloatingText(e.x, e.y - 24, 'RICOCHET! +' + pts, '#38e8ff', 1.0);
    } else if (backstab) {
      addFloatingText(e.x, e.y - 24, 'BACKSTAB! +' + pts, '#ffd166', 1.0);
    }
  }

  function handleTutorialAfterDash(killCount, bounces) {
    const aliveCount = countAliveEnemies();

    if (state.tutorialStep === 1 || state.tutorialStep === 2) {
      if (aliveCount === 0) {
        addFloatingText(WORLD_W * 0.5, 240, 'CLEAN SLASH!', '#ffd166', 1.3);
        state.tutorialTransitionTimer = 0.85;
      } else if (state.tutorialStep === 2) {
        addFloatingText(state.player.x, state.player.y - 30, 'AIM THROUGH THE DUMMY!', '#ff7391', 0.95);
      }
    } else if (state.tutorialStep === 3) {
      if (aliveCount === 0) {
        addFloatingText(WORLD_W * 0.5, 220, bounces > 0 ? 'PERFECT MIRROR RICOCHET!' : 'GUARD SLICED!', '#38e8ff', 1.3);
        state.tutorialTransitionTimer = 0.95;
      }
    } else if (state.tutorialStep === 4) {
      if (killCount >= 2) {
        // Tutorial Completed! Celebratory DOJO TRIAL PASSED!
        save.tutorialCompleted = true;
        writeSaveData(save);
        sound.playVictory();
        spawnSakuraBurst(WORLD_W * 0.5, WORLD_H * 0.45, 55, true);
        state.tutorialPassedBannerTimer = 2.25;
      } else if (killCount === 1 && aliveCount > 0) {
        addFloatingText(WORLD_W * 0.5, 240, 'SLICE BOTH IN ONE DASH! RESETTING...', '#ffd166', 1.05);
        state.tutorialTransitionTimer = 0.95; // Will reset Step 4 cleanly
      }
    }
  }

  function damagePlayer(sourceX, sourceY) {
    if (state.screen !== 'playing' || state.player.invulnTimer > 0) return;
    if (state.mode === 'tutorial') return; // Never die in tutorial

    state.player.hearts = Math.max(0, state.player.hearts - 1);
    state.player.invulnTimer = 1.15;
    state.player.hurtFlash = 0.45;
    state.flashAlpha = 0.34;
    state.flashColor = '#ff2a55';
    triggerShake(12, 0.25);
    sound.playPlayerHit();
    spawnSparks(state.player.x, state.player.y, state.player.x - sourceX, state.player.y - sourceY, '#ff4f72', 18);
    addFloatingText(state.player.x, state.player.y - 30, '-1 HEART', '#ff4f72', 1.1);

    updateHUD();

    if (state.player.hearts <= 0) {
      triggerDefeat();
    }
  }

  function countAliveEnemies() {
    let n = 0;
    for (let i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].alive) n++;
    }
    return n;
  }

  function checkStageCleared() {
    if (state.screen !== 'playing' || countAliveEnemies() > 0) return;

    if (state.mode === 'endless') {
      if (state.endlessWaveTransition <= 0) {
        sound.playVictory();
        spawnSakuraBurst(state.player.x, state.player.y, 38, true);
        state.score += 300 + state.endlessWave * 100;
        if (state.endlessWave > save.endlessBestWave) save.endlessBestWave = state.endlessWave;
        if (state.score > save.endlessBestScore) save.endlessBestScore = state.score;
        writeSaveData(save);
        addFloatingText(WORLD_W * 0.5, 240, 'WAVE ' + state.endlessWave + ' CLEARED!', '#ffd166', 1.4);
        state.endlessWaveTransition = 1.35;
      }
      return;
    }

    // Campaign Stage Clear!
    sound.stopBulletTime();
    sound.playVictory();
    state.aiming = false;
    state.screen = 'clear';
    state.clearInputLock = 0.38;

    // Score bonuses for untouched hearts & speed
    const heartBonus = state.player.hearts * 250;
    const dashBonus = Math.max(0, (state.parDashes + 2 - state.dashes) * 150);
    state.score += heartBonus + dashBonus;

    // Compute Rank (S / A / B) and Stars (3 / 2 / 1)
    let rank = 'B';
    let stars = 1;
    let rankSub = 'DOJO SURVIVOR';
    if (
      state.player.hearts === state.player.maxHearts &&
      (state.dashes <= state.parDashes || (state.maxCombo >= 2 && state.stageTime <= state.parTime * 1.4))
    ) {
      rank = 'S';
      stars = 3;
      rankSub = 'SHADOW MASTER';
    } else if (state.player.hearts >= 2 || state.dashes <= state.parDashes + 2) {
      rank = 'A';
      stars = 2;
      rankSub = 'KEEN BLADE';
    }

    // Save best stage record
    const key = String(state.stageId);
    const prev = save.stages[key];
    const rankOrder = { S: 3, A: 2, B: 1 };
    if (!prev || rankOrder[rank] > (rankOrder[prev.rank] || 0) || state.score > (prev.score || 0)) {
      save.stages[key] = {
        rank: !prev || rankOrder[rank] > (rankOrder[prev.rank] || 0) ? rank : prev.rank,
        stars: Math.max(stars, prev ? prev.stars || 0 : 0),
        score: Math.max(state.score, prev ? prev.score || 0 : 0),
        time: prev ? Math.min(state.stageTime, prev.time || 999) : state.stageTime
      };
      writeSaveData(save);
    }

    // Populate Clear Overlay
    const isFinalStage = state.stageIndex === STAGES.length - 1;
    dom.clearKicker.textContent = isFinalStage ? 'GRAND MASTER ASCENDED' : ('DOJO ' + state.stageId + ' CLEARED');
    dom.clearTitle.textContent = isFinalStage ? "SHOGUN'S SANCTUM CONQUERED" : state.stageName.toUpperCase();
    dom.clearRankBadge.textContent = rank;
    dom.clearRankBadge.className = 'rank-badge rank-' + rank.toLowerCase();
    dom.clearStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    dom.clearRankSub.textContent = rankSub;
    dom.statScore.textContent = String(state.score);
    dom.statTime.textContent = state.stageTime.toFixed(1) + 's';
    dom.statDashes.textContent = state.dashes + ' / ' + state.parDashes;
    dom.statChain.textContent = '×' + state.maxCombo;

    if (isFinalStage) {
      dom.btnNextStage.innerHTML = 'ENDLESS RONIN <kbd>SPACE</kbd>';
    } else {
      dom.btnNextStage.innerHTML = 'NEXT DOJO <kbd>SPACE</kbd>';
    }

    dom.screenClear.classList.remove('hidden');
  }

  function triggerDefeat() {
    sound.stopBulletTime();
    state.aiming = false;
    state.screen = 'defeat';

    if (state.mode === 'endless') {
      if (state.endlessWave > save.endlessBestWave) save.endlessBestWave = state.endlessWave;
      if (state.score > save.endlessBestScore) save.endlessBestScore = state.score;
      writeSaveData(save);

      dom.defeatTitle.textContent = 'ENDLESS RUN ENDED';
      dom.defeatSub.textContent = 'Your steel carved a legend through ' + state.endlessWave + ' wave' + (state.endlessWave === 1 ? '' : 's') + '.';
      dom.defeatEndlessStats.classList.remove('hidden');
      dom.defeatWave.textContent = String(state.endlessWave);
      dom.defeatScore.textContent = String(state.score);
      dom.defeatBestWave.textContent = String(save.endlessBestWave);
      dom.defeatBestScore.textContent = String(save.endlessBestScore);
    } else {
      dom.defeatTitle.textContent = 'RONIN FALLEN';
      dom.defeatSub.textContent = 'Press R to rise immediately and strike again.';
      dom.defeatEndlessStats.classList.add('hidden');
    }

    dom.screenDefeat.classList.remove('hidden');
  }

  // --------------------------------------------------------------------------
  // 10. SIMULATION UPDATE LOOP (AI, Projectiles, Bullet-Time, Tutorial)
  // --------------------------------------------------------------------------
  function updateSimulation(realDt) {
    state.clock += realDt;

    if (state.clearInputLock > 0) {
      state.clearInputLock = Math.max(0, state.clearInputLock - realDt);
    }

    // Update ambient screen shake & flash in real time
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - realDt);
      if (state.shakeTime === 0) state.shakeMag = 0;
    }
    if (state.flashAlpha > 0) {
      state.flashAlpha = Math.max(0, state.flashAlpha - realDt * 1.8);
    }

    // Smooth bullet-time transitions
    const wantsBulletTime =
      state.screen === 'playing' &&
      !state.drawerOpen &&
      state.aiming &&
      (state.mode === 'tutorial' || state.player.focus > 0.5);

    const targetScale = wantsBulletTime ? BULLET_TIME_SCALE : 1.0;
    state.timeScale += (targetScale - state.timeScale) * Math.min(1, realDt * 18);
    state.bulletTimeBlend += ((wantsBulletTime ? 1 : 0) - state.bulletTimeBlend) * Math.min(1, realDt * 14);
    sound.updateBulletTime(realDt, wantsBulletTime);

    // Update cherry-blossom petals even on title screen!
    const petalDt = realDt * (state.screen === 'playing' ? state.timeScale : 1);
    for (let i = 0; i < state.petals.length; i++) {
      const p = state.petals[i];
      p.x += p.vx * petalDt + Math.sin(state.clock * 1.4 + i) * 8 * petalDt;
      p.y += p.vy * petalDt;
      p.rot += p.vrot * petalDt;
      if (p.x < -20) p.x = WORLD_W + 20;
      if (p.y > WORLD_H + 20) {
        p.y = -15;
        p.x = Math.random() * WORLD_W;
      }
    }

    // Always animate visual trails & particles (slightly slowed during hit-stop)
    const fxDt = state.hitStopTimer > 0 ? realDt * 0.15 : realDt;
    updateEffects(fxDt);

    if (state.screen !== 'playing' || state.drawerOpen) {
      return;
    }

    // Hit-stop impact freeze frame!
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - realDt);
      return;
    }

    // Tutorial "DOJO TRIAL PASSED" celebration timer
    if (state.mode === 'tutorial' && state.tutorialPassedBannerTimer > 0) {
      state.tutorialPassedBannerTimer -= realDt;
      if (state.tutorialPassedBannerTimer <= 0) {
        startCampaignStage(0); // Seamlessly enter Stage 1!
      }
      return;
    }

    // Tutorial step transition timer
    if (state.mode === 'tutorial' && state.tutorialTransitionTimer > 0) {
      state.tutorialTransitionTimer -= realDt;
      if (state.tutorialTransitionTimer <= 0) {
        if (state.tutorialStep === 1 || state.tutorialStep === 2) {
          setupTutorialStep(3);
        } else if (state.tutorialStep === 3) {
          setupTutorialStep(4);
        } else if (state.tutorialStep === 4) {
          setupTutorialStep(4); // Reset 2 dummies for another clean attempt
        }
      }
    }

    // Endless wave transition timer
    if (state.mode === 'endless' && state.endlessWaveTransition > 0) {
      state.endlessWaveTransition -= realDt;
      if (state.endlessWaveTransition <= 0) {
        spawnEndlessWave(state.endlessWave + 1, false);
      }
    }

    const dt = realDt * state.timeScale;
    state.stageTime += realDt;

    // Player Focus drain / regeneration (infinite focus during Tutorial!)
    if (state.mode === 'tutorial') {
      state.player.focus = 100;
    } else if (state.aiming) {
      state.player.focus = Math.max(0, state.player.focus - 21 * realDt);
    } else {
      state.player.focus = Math.min(100, state.player.focus + 44 * realDt);
    }

    if (state.player.dashCooldown > 0) {
      state.player.dashCooldown = Math.max(0, state.player.dashCooldown - realDt);
    }
    if (state.player.invulnTimer > 0) {
      state.player.invulnTimer = Math.max(0, state.player.invulnTimer - realDt);
    }
    if (state.player.hurtFlash > 0) {
      state.player.hurtFlash = Math.max(0, state.player.hurtFlash - realDt);
    }

    // Optional WASD / Arrow tactical sidestep
    let mx = 0;
    let my = 0;
    if (state.keys['KeyW'] || state.keys['ArrowUp']) my -= 1;
    if (state.keys['KeyS'] || state.keys['ArrowDown']) my += 1;
    if (state.keys['KeyA'] || state.keys['ArrowLeft']) mx -= 1;
    if (state.keys['KeyD'] || state.keys['ArrowRight']) mx += 1;
    if (mx !== 0 || my !== 0) {
      const mlen = hypot2(mx, my);
      state.player.x += (mx / mlen) * PLAYER_SPEED * dt;
      state.player.y += (my / mlen) * PLAYER_SPEED * dt;
      resolvePointCollisions(state.player, state.walls, state.mirrors, PLAYER_RADIUS);
    }

    // Update Ronin aim angle & flowing crimson scarf
    const aimDx = state.mouseX - state.player.x;
    const aimDy = state.mouseY - state.player.y;
    if (hypot2(aimDx, aimDy) > 4) {
      state.player.angle = Math.atan2(aimDy, aimDx);
    }
    updateScarf(dt);

    // Compute live aim raycast trace whenever aiming
    if (state.aiming) {
      state.currentTrace = computeDashTrace(
        state.player.x,
        state.player.y,
        state.player.angle,
        state.walls,
        state.mirrors,
        state.enemies,
        state.projectiles
      );
      // Tutorial Step 1 -> Step 2 automatic lock-on progression!
      if (state.mode === 'tutorial' && state.tutorialStep === 1) {
        if (state.currentTrace.hitEnemies.length > 0) {
          state.tutorialHoldLockedTime += realDt;
          if (state.tutorialHoldLockedTime >= 0.14) {
            state.tutorialStep = 2;
            renderTutorialPrompt();
            sound.playUI();
          }
        }
      }
    } else {
      state.currentTrace = null;
    }

    // Update Enemies & Projectiles
    updateEnemies(dt);
    updateProjectiles(dt);

    // Sync Focus HUD smoothly
    dom.hudFocusFill.style.width = Math.round(state.player.focus) + '%';
  }

  function updateScarf(dt) {
    const scarf = state.player.scarf;
    if (!scarf.length) return;
    const backX = state.player.x - Math.cos(state.player.angle) * 7;
    const backY = state.player.y - Math.sin(state.player.angle) * 7;
    scarf[0].x = backX;
    scarf[0].y = backY;

    const windX = -Math.cos(state.player.angle) * 28 + Math.sin(state.clock * 4.5) * 14;
    const windY = -Math.sin(state.player.angle) * 28 + Math.cos(state.clock * 3.8) * 14;

    for (let i = 1; i < scarf.length; i++) {
      const prev = scarf[i - 1];
      const cur = scarf[i];
      cur.x += windX * dt * 0.45;
      cur.y += windY * dt * 0.45;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = hypot2(dx, dy) || 0.001;
      const segLen = 5.4;
      if (dist > segLen) {
        cur.x = prev.x + (dx / dist) * segLen;
        cur.y = prev.y + (dy / dist) * segLen;
      }
    }
  }

  function updateEnemies(dt) {
    const px = state.player.x;
    const py = state.player.y;

    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.alive) continue;
      e.pulsePhase += dt * 4.2;

      if (e.tutorialPassive || e.type === 'dummy') continue;
      if (e.spawnDelay > 0) {
        e.spawnDelay -= dt;
        continue;
      }

      const toPlayerAngle = Math.atan2(py - e.y, px - e.x);
      const distToPlayer = hypot2(px - e.x, py - e.y);
      const los = hasLineOfSight(e.x, e.y, px, py, state.walls, state.mirrors);

      if (e.type === 'sentinel') {
        if (los) {
          e.facing += normalizeAngle(toPlayerAngle - e.facing) * Math.min(1, dt * 3.2);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiTimer = 2.65;
            spawnEnemyProjectile(e, e.facing, 340, '#ff6b8b', 6);
          }
        } else {
          e.aiTimer = Math.max(0.7, e.aiTimer);
        }
        // Close melee hazard if player walks directly into sentinel
        if (distToPlayer < e.radius + PLAYER_RADIUS + 4) {
          damagePlayer(e.x, e.y);
        }
      } else if (e.type === 'archer') {
        if (e.aiState === 'idle') {
          if (los) {
            e.aiState = 'aiming';
            e.aiTimer = 1.25;
            e.aimAngle = toPlayerAngle;
            e.facing = toPlayerAngle;
          }
        } else if (e.aiState === 'aiming') {
          if (!los) {
            e.aiState = 'idle';
          } else {
            e.aimAngle += normalizeAngle(toPlayerAngle - e.aimAngle) * Math.min(1, dt * 6.5);
            e.facing = e.aimAngle;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'locked';
              e.aiTimer = 0.36; // Brief locked crimson flash before firing
            }
          }
        } else if (e.aiState === 'locked') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            spawnEnemyProjectile(e, e.aimAngle, 560, '#ff355e', 5.5);
            sound.playArcherFire();
            e.aiState = 'cooldown';
            e.aiTimer = 1.45;
          }
        } else if (e.aiState === 'cooldown') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) e.aiState = 'idle';
        }
      } else if (e.type === 'shield') {
        // Shielded Oni turns slowly ONLY when it sees the player directly, leaving back exposed to mirror ricochets!
        if (los) {
          const diff = normalizeAngle(toPlayerAngle - e.facing);
          const maxTurn = 0.82 * dt;
          e.facing += clamp(diff, -maxTurn, maxTurn);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && distToPlayer < 460) {
            e.aiTimer = 3.1;
            spawnEnemyProjectile(e, e.facing, 310, '#ffd166', 6.5);
          }
        }
        if (distToPlayer < e.radius + PLAYER_RADIUS + 5) {
          damagePlayer(e.x, e.y);
        }
      } else if (e.type === 'assassin') {
        if (e.aiState === 'idle') {
          if (los) {
            e.facing = toPlayerAngle;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'windup';
              e.aiTimer = 0.92;
              e.aimAngle = toPlayerAngle;
              // Compute clamped lunge endpoint along ray
              const dx = Math.cos(e.aimAngle);
              const dy = Math.sin(e.aimAngle);
              const lungeLen = Math.min(360, distToPlayer + 95);
              const hit = raycastWorld(e.x, e.y, dx, dy, state.walls, state.mirrors, e.radius + 2, lungeLen);
              const d = hit ? Math.max(20, hit.t - 4) : lungeLen;
              e.dashTargetX = e.x + dx * d;
              e.dashTargetY = e.y + dy * d;
            }
          }
        } else if (e.aiState === 'windup') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'dashing';
            sound.playAssassinDash();
          }
        } else if (e.aiState === 'dashing') {
          const dx = e.dashTargetX - e.x;
          const dy = e.dashTargetY - e.y;
          const dist = hypot2(dx, dy);
          const step = e.dashSpeed * dt;
          if (dist <= step + 2) {
            e.x = e.dashTargetX;
            e.y = e.dashTargetY;
            e.aiState = 'recover';
            e.aiTimer = 0.95;
          } else {
            e.x += (dx / dist) * step;
            e.y += (dy / dist) * step;
          }
          resolvePointCollisions(e, state.walls, state.mirrors, e.radius);
          if (hypot2(px - e.x, py - e.y) < e.radius + PLAYER_RADIUS + 2) {
            damagePlayer(e.x, e.y);
          }
        } else if (e.aiState === 'recover') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'idle';
            e.aiTimer = 0.85;
          }
        }
      }
    }
  }

  function spawnEnemyProjectile(owner, angle, speed, color, radius) {
    state.projectiles.push({
      owner: owner,
      x: owner.x + Math.cos(angle) * (owner.radius + 8),
      y: owner.y + Math.sin(angle) * (owner.radius + 8),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: radius || 5.5,
      color: color || '#ff4f72',
      friendly: false,
      bouncesLeft: 1,
      alive: true,
      life: 3.4,
      trail: []
    });
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (!p.alive) {
        state.projectiles.splice(i, 1);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        state.projectiles.splice(i, 1);
        continue;
      }

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 7) p.trail.shift();

      const spd = hypot2(p.vx, p.vy) || 1;
      const dx = p.vx / spd;
      const dy = p.vy / spd;
      const step = spd * dt;

      const hit = raycastWorld(p.x, p.y, dx, dy, state.walls, state.mirrors, p.radius, step);
      if (hit) {
        const hx = p.x + dx * hit.t;
        const hy = p.y + dy * hit.t;
        if (hit.kind === 'mirror' && p.bouncesLeft > 0) {
          p.bouncesLeft--;
          const dot = dx * hit.nx + dy * hit.ny;
          const rx = dx - 2 * dot * hit.nx;
          const ry = dy - 2 * dot * hit.ny;
          p.vx = rx * spd;
          p.vy = ry * spd;
          p.x = hx + hit.nx * 1.2;
          p.y = hy + hit.ny * 1.2;
          if (hit.mirror) hit.mirror.flash = 0.7;
          spawnSparks(hx, hy, hit.nx, hit.ny, '#38e8ff', 8);
          sound.playRicochet(0, 0);
        } else {
          spawnSparks(hx, hy, hit.nx, hit.ny, p.friendly ? '#38e8ff' : p.color, 7);
          p.alive = false;
          continue;
        }
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      if (p.friendly) {
        // Deflected arrow obliterates any enemy!
        for (let eIdx = 0; eIdx < state.enemies.length; eIdx++) {
          const e = state.enemies[eIdx];
          if (!e.alive) continue;
          if (hypot2(e.x - p.x, e.y - p.y) <= e.radius + p.radius + 5) {
            killEnemy(e, dx, dy, 1, false, false, true);
            p.alive = false;
            state.hitStopTimer = 0.04;
            triggerShake(7, 0.14);
            checkStageCleared();
            updateHUD();
            break;
          }
        }
      } else {
        // Check hit on player
        if (hypot2(state.player.x - p.x, state.player.y - p.y) <= PLAYER_RADIUS + p.radius - 1) {
          p.alive = false;
          damagePlayer(p.x, p.y);
        }
      }
    }
  }

  function updateEffects(dt) {
    for (let i = state.mirrors.length - 1; i >= 0; i--) {
      if (state.mirrors[i].flash > 0) {
        state.mirrors[i].flash = Math.max(0, state.mirrors[i].flash - dt * 2.8);
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const drag = pt.kind === 'petal' ? 0.94 : 0.91;
      pt.vx *= Math.pow(drag, dt * 60);
      pt.vy *= Math.pow(drag, dt * 60);
      if (pt.kind === 'petal') {
        pt.vy += 24 * dt;
        pt.rot += pt.vrot * dt;
      }
    }
    for (let i = state.slashRibbons.length - 1; i >= 0; i--) {
      state.slashRibbons[i].life -= dt;
      if (state.slashRibbons[i].life <= 0) state.slashRibbons.splice(i, 1);
    }
    for (let i = state.afterimages.length - 1; i >= 0; i--) {
      state.afterimages[i].life -= dt;
      if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1);
    }
    for (let i = state.splitCorpses.length - 1; i >= 0; i--) {
      state.splitCorpses[i].life -= dt;
      if (state.splitCorpses[i].life <= 0) state.splitCorpses.splice(i, 1);
    }
    for (let i = state.mirrorFlashes.length - 1; i >= 0; i--) {
      state.mirrorFlashes[i].life -= dt;
      if (state.mirrorFlashes[i].life <= 0) state.mirrorFlashes.splice(i, 1);
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  // --------------------------------------------------------------------------
  // 11. RETINA CANVAS RENDERER (Ukiyo-e Cyber-Samurai Dojo)
  // --------------------------------------------------------------------------
  function render() {
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);

    // Outer obsidian ink backdrop
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, view.cssW, view.cssH);

    // World space transform + subtle bullet-time breath zoom + screen shake
    const zoom = 1 + state.bulletTimeBlend * 0.012;
    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTime > 0) {
      shakeX = (Math.random() - 0.5) * 2 * state.shakeMag;
      shakeY = (Math.random() - 0.5) * 2 * state.shakeMag;
    }

    ctx.translate(view.offsetX + (WORLD_W * view.scale) * 0.5 + shakeX, view.offsetY + (WORLD_H * view.scale) * 0.5 + shakeY);
    ctx.scale(view.scale * zoom, view.scale * zoom);
    ctx.translate(-WORLD_W * 0.5, -WORLD_H * 0.5);

    drawDojoFloor();

    if (state.screen === 'title') {
      drawTitleDemoScene();
    } else {
      drawWalls();
      drawMirrors();
      drawTutorialGuides();
      drawSplitCorpses();
      drawSlashRibbons();
      drawAfterimages();
      drawEnemyTelegraphs();
      drawAimPreview();
      drawEnemies();
      drawProjectiles();
      drawPlayer();
      drawMirrorFlashes();
      drawParticles();
      drawFloatingTexts();
      if (state.mode === 'tutorial' && state.tutorialPassedBannerTimer > 0) {
        drawTutorialPassedBanner();
      }
    }

    drawAmbientPetals();
    drawBulletTimeVignette();

    if (state.flashAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawDojoFloor() {
    // Deep obsidian floor fill
    const grad = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 60, WORLD_W * 0.5, WORLD_H * 0.5, 760);
    grad.addColorStop(0, '#131826');
    grad.addColorStop(0.65, '#0c101a');
    grad.addColorStop(1, '#070910');
    ctx.fillStyle = grad;
    ctx.fillRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);

    // Woven Tatami mat grid inside arena
    ctx.save();
    ctx.beginPath();
    ctx.rect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
    ctx.clip();

    const tileW = 116.8;
    const tileH = 75;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.055)';
    ctx.lineWidth = 1;
    for (let x = ARENA.left; x <= ARENA.right; x += tileW) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA.top);
      ctx.lineTo(x, ARENA.bottom);
      ctx.stroke();
    }
    for (let y = ARENA.top; y <= ARENA.bottom; y += tileH) {
      ctx.beginPath();
      ctx.moveTo(ARENA.left, y);
      ctx.lineTo(ARENA.right, y);
      ctx.stroke();
    }

    // Alternating subtle tatami weave sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.012)';
    for (let gx = 0; gx < 10; gx++) {
      for (let gy = 0; gy < 8; gy++) {
        if ((gx + gy) % 2 === 0) {
          ctx.fillRect(ARENA.left + gx * tileW + 2, ARENA.top + gy * tileH + 2, tileW - 4, tileH - 4);
        }
      }
    }

    // Soft warm lantern light pools at dojo corners
    const corners = [
      [ARENA.left + 20, ARENA.top + 20, 'rgba(255, 79, 114, 0.09)'],
      [ARENA.right - 20, ARENA.top + 20, 'rgba(56, 232, 255, 0.08)'],
      [ARENA.left + 20, ARENA.bottom - 20, 'rgba(255, 209, 102, 0.07)'],
      [ARENA.right - 20, ARENA.bottom - 20, 'rgba(255, 79, 114, 0.08)']
    ];
    for (let i = 0; i < corners.length; i++) {
      const c = corners[i];
      const lg = ctx.createRadialGradient(c[0], c[1], 8, c[0], c[1], 240);
      lg.addColorStop(0, c[2]);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
    }

    // Center sacred dojo circle & faint Kanji watermark
    const cx = (ARENA.left + ARENA.right) * 0.5;
    const cy = (ARENA.top + ARENA.bottom) * 0.5;
    ctx.strokeStyle = 'rgba(255, 79, 114, 0.09)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 128, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 209, 102, 0.045)';
    ctx.font = '900 175px "Hiragino Mincho ProN", "Yu Mincho", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.stageKanji || '斬', cx, cy + 8);
    ctx.restore();

    // Lacquered Crimson-Gold Arena Frame
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.36)';
    ctx.lineWidth = 3;
    ctx.strokeRect(ARENA.left - 1.5, ARENA.top - 1.5, ARENA.right - ARENA.left + 3, ARENA.bottom - ARENA.top + 3);
    ctx.strokeStyle = 'rgba(255, 79, 114, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ARENA.left - 6, ARENA.top - 6, ARENA.right - ARENA.left + 12, ARENA.bottom - ARENA.top + 12);
  }

  function drawTitleDemoScene() {
    // Atmospheric background mirrors & animated katana shimmer behind title screen
    const demoMirrors = [
      { x1: 140, y1: 145, x2: 420, y2: 145, flash: 0.2 + 0.15 * Math.sin(state.clock * 2) },
      { x1: 860, y1: 145, x2: 1140, y2: 145, flash: 0.2 + 0.15 * Math.cos(state.clock * 2) },
      { x1: 140, y1: 605, x2: 420, y2: 605, flash: 0.2 },
      { x1: 860, y1: 605, x2: 1140, y2: 605, flash: 0.2 }
    ];
    for (let i = 0; i < demoMirrors.length; i++) {
      drawSingleMirror(demoMirrors[i]);
    }
    // Decorative ricochet energy lines
    ctx.save();
    ctx.globalAlpha = 0.24 + 0.1 * Math.sin(state.clock * 1.8);
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -state.clock * 60;
    ctx.beginPath();
    ctx.moveTo(140, 390);
    ctx.lineTo(310, 152);
    ctx.lineTo(640, 598);
    ctx.lineTo(990, 152);
    ctx.lineTo(1160, 410);
    ctx.stroke();
    ctx.restore();
  }

  function drawWalls() {
    for (let i = 0; i < state.walls.length; i++) {
      const w = state.walls[i];
      // Cast shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);

      // Obsidian stone core
      const wg = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
      wg.addColorStop(0, '#1e2538');
      wg.addColorStop(1, '#111622');
      ctx.fillStyle = wg;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Inner bevel & crimson-gold hairline trim
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);

      ctx.strokeStyle = 'rgba(255, 79, 114, 0.28)';
      ctx.lineWidth = 1;
      if (w.w > 16 && w.h > 16) {
        ctx.strokeRect(w.x + 6, w.y + 6, w.w - 12, w.h - 12);
      }
    }
  }

  function drawMirrors() {
    for (let i = 0; i < state.mirrors.length; i++) {
      drawSingleMirror(state.mirrors[i]);
    }
  }

  function drawSingleMirror(m) {
    const f = mirrorFrame(m);
    const glow = m.flash || 0;
    ctx.save();
    ctx.translate(f.cx, f.cy);
    ctx.rotate(Math.atan2(f.uy, f.ux));

    // Outer neon cyan aura
    ctx.shadowColor = '#38e8ff';
    ctx.shadowBlur = 16 + glow * 20;
    ctx.fillStyle = glow > 0.05 ? 'rgba(180, 250, 255, 0.92)' : 'rgba(56, 232, 255, 0.28)';
    ctx.fillRect(-f.hl, -MIRROR_HALF_THICK - 1.5, f.len, (MIRROR_HALF_THICK + 1.5) * 2);

    // Prism mirror body
    ctx.shadowBlur = 0;
    const mg = ctx.createLinearGradient(0, -MIRROR_HALF_THICK, 0, MIRROR_HALF_THICK);
    mg.addColorStop(0, '#72f2ff');
    mg.addColorStop(0.5, glow > 0.1 ? '#ffffff' : '#123e54');
    mg.addColorStop(1, '#72f2ff');
    ctx.fillStyle = mg;
    ctx.fillRect(-f.hl, -MIRROR_HALF_THICK, f.len, MIRROR_HALF_THICK * 2);

    // Bright crystalline core line
    ctx.fillStyle = '#e8fdff';
    ctx.fillRect(-f.hl + 4, -2, f.len - 8, 4);

    // Animated diagonal light shimmer travelling along mirror
    const shimPos = ((state.clock * 110) % (f.len + 120)) - f.hl - 60;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-f.hl, -MIRROR_HALF_THICK, f.len, MIRROR_HALF_THICK * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(shimPos, -10);
    ctx.lineTo(shimPos + 22, -10);
    ctx.lineTo(shimPos + 8, 10);
    ctx.lineTo(shimPos - 14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Heavy obsidian-gold anchor end-cap posts
    const caps = [-f.hl, f.hl];
    for (let i = 0; i < caps.length; i++) {
      ctx.fillStyle = '#141a28';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(caps[i], 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTutorialGuides() {
    if (state.mode !== 'tutorial' || state.tutorialPassedBannerTimer > 0) return;
    const pulse = 0.5 + 0.5 * Math.sin(state.clock * 5.2);

    if ((state.tutorialStep === 1 || state.tutorialStep === 2) && state.enemies[0] && state.enemies[0].alive) {
      const dummy = state.enemies[0];
      // Pulsing target ring on straw dummy
      ctx.save();
      ctx.strokeStyle = state.tutorialStep === 2 ? '#ffd166' : '#ff4f72';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(dummy.x, dummy.y, 28 + pulse * 10, 0, Math.PI * 2);
      ctx.stroke();

      if (state.tutorialStep === 1 && !state.aiming) {
        // Subtle dashed helper line from player to dummy
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.32)';
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -state.clock * 35;
        ctx.beginPath();
        ctx.moveTo(state.player.x, state.player.y);
        ctx.lineTo(dummy.x, dummy.y);
        ctx.stroke();
      }
      ctx.restore();
    } else if (state.tutorialStep === 3 && state.enemies[0] && state.enemies[0].alive && state.mirrors[0]) {
      // Dynamically calculate ideal mirror bounce beacon from player's current position!
      const guard = state.enemies[0];
      const mirror = state.mirrors[0];
      const hint = computeMirrorBounceHint(state.player.x, state.player.y, guard.x, guard.y, mirror);

      ctx.save();
      // Pulsing cyan target beacon right on the Mirror Wall!
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(hint.x, hint.y, 16 + pulse * 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(56, 232, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(hint.x, hint.y, 12, 0, Math.PI * 2);
      ctx.fill();

      // Callout label "AIM HERE" next to mirror target
      ctx.font = '800 12px ui-monospace, SF Mono, Menlo, monospace';
      ctx.fillStyle = '#38e8ff';
      ctx.textAlign = 'left';
      ctx.fillText('◀ AIM MIRROR HERE', hint.x + 22, hint.y + 4);

      // Subtle dashed ghost reflection hint if player hasn't started aiming yet
      if (!state.aiming) {
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -state.clock * 40;
        ctx.beginPath();
        ctx.moveTo(state.player.x, state.player.y);
        ctx.lineTo(hint.aimX, hint.aimY);
        ctx.lineTo(guard.x, guard.y);
        ctx.stroke();
      }

      // Label Guard's exposed back
      ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('EXPOSED BACK', guard.x + 56, guard.y - 26);
      ctx.restore();
    } else if (state.tutorialStep === 4) {
      const alive = state.enemies.filter(function (e) { return e.alive; });
      if (alive.length === 2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.36)';
        ctx.lineWidth = 2;
        ctx.setLineDash([9, 7]);
        ctx.lineDashOffset = -state.clock * 40;
        ctx.beginPath();
        ctx.moveTo(state.player.x, state.player.y);
        ctx.lineTo(alive[0].x, alive[0].y);
        ctx.lineTo(alive[1].x, alive[1].y);
        ctx.stroke();

        for (let i = 0; i < alive.length; i++) {
          ctx.setLineDash([]);
          ctx.strokeStyle = '#ffd166';
          ctx.beginPath();
          ctx.arc(alive[i].x, alive[i].y, 26 + pulse * 7, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function drawAimPreview() {
    if (!state.aiming || !state.currentTrace) return;
    const tr = state.currentTrace;
    const isCombo = tr.hitEnemies.length >= 2;

    ctx.save();

    // Draw each glowing katana aim segment
    for (let i = 0; i < tr.segments.length; i++) {
      const seg = tr.segments[i];
      const isBounced = i > 0;
      const outerColor = isCombo
        ? 'rgba(255, 209, 102, 0.52)'
        : (isBounced ? 'rgba(56, 232, 255, 0.50)' : 'rgba(255, 79, 114, 0.48)');
      const coreColor = isCombo ? '#fff8d6' : (isBounced ? '#d8fbff' : '#ffe3ea');

      // Outer luminous bloom
      ctx.strokeStyle = outerColor;
      ctx.lineWidth = isCombo ? 9 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Inner razor core
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Animated directional energy chevrons sliding along the blade line
      const stepDist = 64;
      const phase = (state.clock * 160) % stepDist;
      const ang = Math.atan2(seg.dy, seg.dx);
      ctx.strokeStyle = isBounced ? '#38e8ff' : '#ffd166';
      ctx.lineWidth = 2;
      for (let d = phase; d < seg.len - 18; d += stepDist) {
        const cx = seg.x1 + seg.dx * d;
        const cy = seg.y1 + seg.dy * d;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-6, -5);
        ctx.lineTo(2, 0);
        ctx.lineTo(-6, 5);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Cyan starburst diamond at every Mirror Wall ricochet vertex
    for (let i = 0; i < tr.bouncePoints.length; i++) {
      const bp = tr.bouncePoints[i];
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.rotate(state.clock * 3.5);
      ctx.fillStyle = '#e6fdff';
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Target lock reticles on every enemy in path!
    for (let i = 0; i < tr.hitEnemies.length; i++) {
      const h = tr.hitEnemies[i];
      const e = h.enemy;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.strokeStyle = h.afterBounce ? '#38e8ff' : '#ff4f72';
      ctx.lineWidth = 2.6;
      const r = e.radius + 9 + Math.sin(state.clock * 14) * 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Diagonal crimson katana cross-slash mark
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, -r * 0.75);
      ctx.lineTo(r * 0.75, r * 0.75);
      ctx.stroke();

      if (h.backstab) {
        ctx.font = '800 11px ui-monospace, SF Mono, Menlo, monospace';
        ctx.fillStyle = '#38e8ff';
        ctx.textAlign = 'center';
        ctx.fillText('BACKSTAB!', 0, -r - 8);
      }
      ctx.restore();
    }

    // Deflect preview rings on hostile projectiles in path!
    for (let i = 0; i < tr.deflectedProjectiles.length; i++) {
      const p = tr.deflectedProjectiles[i].proj;
      ctx.save();
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '800 10px ui-monospace, SF Mono, Menlo, monospace';
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'center';
      ctx.fillText('DEFLECT', p.x, p.y - 20);
      ctx.restore();
    }

    // Shield block amber warning if preview hits a Shielded Oni's front!
    if (tr.blockedBy && tr.blockPoint) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tr.blockPoint.x, tr.blockPoint.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 11px ui-monospace, SF Mono, Menlo, monospace';
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'center';
      ctx.fillText('SHIELD BLOCKED', tr.blockPoint.x, tr.blockPoint.y - 20);
      ctx.restore();
    }

    // Landing phantom silhouette circle
    ctx.save();
    ctx.strokeStyle = isCombo ? '#ffd166' : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(tr.endX, tr.endY, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Predicted combo badge near landing point!
    if (isCombo) {
      ctx.setLineDash([]);
      ctx.font = '900 15px ui-monospace, SF Mono, Menlo, monospace';
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'center';
      ctx.fillText('INK CHAIN ×' + tr.hitEnemies.length + '!', tr.endX, tr.endY - 24);
    }
    ctx.restore();

    ctx.restore();
  }

  function drawSlashRibbons() {
    for (let i = 0; i < state.slashRibbons.length; i++) {
      const rb = state.slashRibbons[i];
      const t = clamp(rb.life / rb.maxLife, 0, 1);
      const isCombo = rb.combo >= 2;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Wide sumi-e ink brush edge
      ctx.globalAlpha = t * (isCombo ? 0.82 : 0.55);
      ctx.strokeStyle = '#090b12';
      ctx.lineWidth = (isCombo ? 26 : 15) * t;
      ctx.beginPath();
      for (let s = 0; s < rb.segments.length; s++) {
        const seg = rb.segments[s];
        if (s === 0) ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      }
      ctx.stroke();

      // Crimson / Gold / Cyan neon slash stroke
      ctx.globalAlpha = t;
      ctx.strokeStyle = isCombo ? '#ffd166' : (rb.hasBounce ? '#38e8ff' : '#ff4f72');
      ctx.lineWidth = (isCombo ? 14 : 8) * t;
      ctx.beginPath();
      for (let s = 0; s < rb.segments.length; s++) {
        const seg = rb.segments[s];
        if (s === 0) ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      }
      ctx.stroke();

      // White-hot katana core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (isCombo ? 5 : 3) * t;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawAfterimages() {
    for (let i = 0; i < state.afterimages.length; i++) {
      const g = state.afterimages[i];
      const a = clamp(g.life / g.maxLife, 0, 1) * 0.42;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.globalAlpha = a;
      ctx.fillStyle = g.cyan ? '#38e8ff' : '#ff4f72';
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEnemyTelegraphs() {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.alive) continue;

      // Aiming Archer Red Laser Sight
      if (e.type === 'archer' && (e.aiState === 'aiming' || e.aiState === 'locked')) {
        const dx = Math.cos(e.aimAngle);
        const dy = Math.sin(e.aimAngle);
        const hit = raycastWorld(e.x, e.y, dx, dy, state.walls, state.mirrors, 3, 1200);
        const dist = hit ? hit.t : 1200;
        const locked = e.aiState === 'locked';

        ctx.save();
        ctx.strokeStyle = locked ? 'rgba(255, 220, 230, 0.92)' : 'rgba(255, 45, 85, 0.58)';
        ctx.lineWidth = locked ? 3.2 : 1.8;
        if (!locked) ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + dx * dist, e.y + dy * dist);
        ctx.stroke();

        // If laser hits a mirror, preview the 1st laser bounce too!
        if (hit && hit.kind === 'mirror') {
          const hx = e.x + dx * dist;
          const hy = e.y + dy * dist;
          const dot = dx * hit.nx + dy * hit.ny;
          const rx = dx - 2 * dot * hit.nx;
          const ry = dy - 2 * dot * hit.ny;
          const hit2 = raycastWorld(hx + hit.nx, hy + hit.ny, rx, ry, state.walls, state.mirrors, 3, 700);
          const d2 = hit2 ? hit2.t : 700;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx + rx * d2, hy + ry * d2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Dash Assassin Violet Lunge Telegraph
      if (e.type === 'assassin' && e.aiState === 'windup') {
        const flash = 0.55 + 0.45 * Math.sin(state.clock * 22);
        ctx.save();
        ctx.strokeStyle = 'rgba(179, 107, 255, ' + (0.45 + flash * 0.4) + ')';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -state.clock * 80;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.dashTargetX, e.dashTargetY);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawEnemies() {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.alive) continue;

      ctx.save();
      ctx.translate(e.x, e.y);

      // Subtle floor shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(2, 5, e.radius * 0.95, e.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(e.facing);

      if (e.type === 'dummy') {
        // Traditional bamboo & straw tameshigiri target
        ctx.fillStyle = '#c89b54';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Woven straw rings & crimson headband tie
        ctx.strokeStyle = '#8b5e27';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.58, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ff4f72';
        ctx.fillRect(-5, -e.radius, 10, e.radius * 2);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'sentinel') {
        // Armored cyber-ashigaru with glowing naginata
        ctx.strokeStyle = '#ff6b8b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-6, 12);
        ctx.lineTo(24, 12);
        ctx.stroke();

        ctx.fillStyle = '#1d1424';
        ctx.strokeStyle = '#ff4f72';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Amber oni visor & twin kabuto crest
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(5, -7, 6, 14);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(2, -13);
        ctx.lineTo(10, -18);
        ctx.moveTo(2, 13);
        ctx.lineTo(10, 18);
        ctx.stroke();
      } else if (e.type === 'archer') {
        // Cyber-kyudo archer with glowing energy bow
        ctx.strokeStyle = e.aiState === 'locked' ? '#ffffff' : '#ff4f72';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(8, 0, 18, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();

        ctx.fillStyle = '#1a1226';
        ctx.strokeStyle = '#ff7391';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-12, -14);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-12, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing archer eye
        ctx.fillStyle = '#ff355e';
        ctx.beginPath();
        ctx.arc(5, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'shield') {
        // Heavy Shielded Oni + huge curved Aegis plasma shield in front + glowing weak back core!
        // Exposed back weakpoint glow
        ctx.fillStyle = 'rgba(56, 232, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(-e.radius + 2, 0, 10 + Math.sin(e.pulsePhase) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38e8ff';
        ctx.beginPath();
        ctx.arc(-e.radius + 3, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Heavy armored oni body
        ctx.fillStyle = '#24151e';
        ctx.strokeStyle = '#ff4f72';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Gold oni mask
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(5, 0, 7, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.fill();

        // Massive Curved Frontal Aegis Shield (±72°)
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 9, -1.24, 1.24);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 9, -1.16, 1.16);
        ctx.stroke();
      } else if (e.type === 'assassin') {
        // Sleek violet shadow-oni with twin tanto blades
        ctx.strokeStyle = '#d4a3ff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(4, -10);
        ctx.lineTo(22, -15);
        ctx.moveTo(4, 10);
        ctx.lineTo(22, 15);
        ctx.stroke();

        ctx.fillStyle = '#1b102b';
        ctx.strokeStyle = '#b36bff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-10, -14);
        ctx.lineTo(-14, 0);
        ctx.lineTo(-10, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = e.aiState === 'windup' ? '#ffffff' : '#ff4f72';
        ctx.beginPath();
        ctx.arc(4, -4, 2.6, 0, Math.PI * 2);
        ctx.arc(4, 4, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function drawSplitCorpses() {
    for (let i = 0; i < state.splitCorpses.length; i++) {
      const c = state.splitCorpses[i];
      const prog = 1 - clamp(c.life / c.maxLife, 0, 1);
      const alpha = clamp(c.life / c.maxLife, 0, 1);
      const sep = prog * 28;
      const nx = -Math.sin(c.slashAngle);
      const ny = Math.cos(c.slashAngle);

      ctx.save();
      ctx.globalAlpha = alpha;
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(c.x + nx * sep * side, c.y + ny * sep * side);
        ctx.rotate(c.slashAngle + side * prog * 0.35);
        ctx.fillStyle = c.color;
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, c.radius, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Bright slash cut flash right across split center during first 30%
      if (prog < 0.35) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (1 - prog / 0.35) * 4;
        ctx.beginPath();
        ctx.moveTo(c.x - Math.cos(c.slashAngle) * 34, c.y - Math.sin(c.slashAngle) * 34);
        ctx.lineTo(c.x + Math.cos(c.slashAngle) * 34, c.y + Math.sin(c.slashAngle) * 34);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawProjectiles() {
    for (let i = 0; i < state.projectiles.length; i++) {
      const p = state.projectiles[i];
      if (!p.alive) continue;
      const ang = Math.atan2(p.vy, p.vx);

      // Glowing trail
      if (p.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = p.friendly ? 'rgba(56, 232, 255, 0.7)' : 'rgba(255, 79, 114, 0.55)';
        ctx.lineWidth = p.friendly ? 4.5 : 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let t = 0; t < p.trail.length; t++) {
          if (t === 0) ctx.moveTo(p.trail[t].x, p.trail[t].y);
          else ctx.lineTo(p.trail[t].x, p.trail[t].y);
        }
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
      }

      // Energy arrow head
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.shadowColor = p.friendly ? '#38e8ff' : p.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = p.friendly ? '#e6fdff' : '#fff0f3';
      ctx.strokeStyle = p.friendly ? '#38e8ff' : p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -5.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlayer() {
    const pl = state.player;
    const blink = pl.invulnTimer > 0.28 && Math.floor(state.clock * 18) % 2 === 0;

    // Flowing crimson samurai scarf ribbon
    if (pl.scarf.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < pl.scarf.length - 1; i++) {
        const w = 7 - i * 0.85;
        ctx.strokeStyle = i < 2 ? '#ff4f72' : '#c9184a';
        ctx.lineWidth = Math.max(1.5, w);
        ctx.beginPath();
        ctx.moveTo(pl.scarf[i].x, pl.scarf[i].y);
        ctx.lineTo(pl.scarf[i + 1].x, pl.scarf[i + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(pl.x, pl.y);

    // Bullet-time focus aura ring around Ronin
    if (state.bulletTimeBlend > 0.04) {
      ctx.save();
      ctx.globalAlpha = state.bulletTimeBlend * 0.72;
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS + 12 + Math.sin(state.clock * 9) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Dash ready gold rim indicator
    if (pl.dashCooldown > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS + 6, 0, Math.PI * 2 * (1 - pl.dashCooldown / 0.30));
      ctx.stroke();
    }

    ctx.rotate(pl.angle);
    if (blink) ctx.globalAlpha = 0.55;

    // Gleaming cyber-katana drawn along aim line
    ctx.save();
    ctx.shadowColor = state.aiming ? '#ffd166' : '#38e8ff';
    ctx.shadowBlur = state.aiming ? 16 : 8;
    ctx.strokeStyle = state.aiming ? '#fff8d6' : '#d6f8ff';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 9);
    ctx.lineTo(31, 4);
    ctx.stroke();
    // Gold tsuba guard
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(5, 5);
    ctx.lineTo(7, 13);
    ctx.stroke();
    ctx.restore();

    // Ronin conical kasa hat silhouette with crimson-gold cyber trim
    ctx.fillStyle = pl.hurtFlash > 0 ? '#ff4f72' : '#0f1420';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Radial kasa bamboo ribs & crimson top knot
    ctx.strokeStyle = 'rgba(255, 79, 114, 0.55)';
    ctx.lineWidth = 1.3;
    for (let r = 0; r < 6; r++) {
      const a = (r * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (PLAYER_RADIUS - 2), Math.sin(a) * (PLAYER_RADIUS - 2));
      ctx.stroke();
    }

    ctx.fillStyle = '#ff4f72';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMirrorFlashes() {
    for (let i = 0; i < state.mirrorFlashes.length; i++) {
      const mf = state.mirrorFlashes[i];
      const prog = 1 - clamp(mf.life / mf.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - prog;
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 3 * (1 - prog);
      ctx.beginPath();
      ctx.arc(mf.x, mf.y, 10 + prog * 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      if (p.kind === 'petal') {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ink') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size * 1.5, p.size * 0.8);
      }
      ctx.restore();
    }
  }

  function drawAmbientPetals() {
    for (let i = 0; i < state.petals.length; i++) {
      const p = state.petals[i];
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.hue;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFloatingTexts() {
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      const a = clamp(ft.life / (ft.maxLife * 0.65), 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '900 ' + Math.round(16 * ft.scale) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7, 9, 14, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function drawTutorialPassedBanner() {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 9, 14, 0.72)';
    ctx.fillRect(0, WORLD_H * 0.32, WORLD_W, WORLD_H * 0.34);

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(220, WORLD_H * 0.32);
    ctx.lineTo(WORLD_W - 220, WORLD_H * 0.32);
    ctx.moveTo(220, WORLD_H * 0.66);
    ctx.lineTo(WORLD_W - 220, WORLD_H * 0.66);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38e8ff';
    ctx.font = '800 16px ui-monospace, SF Mono, Menlo, monospace';
    ctx.fillText('修業完了 • MULTI-KILL MASTERED', WORLD_W * 0.5, WORLD_H * 0.42);

    ctx.fillStyle = '#ffd166';
    ctx.font = '900 50px "Hiragino Mincho ProN", "Yu Mincho", Georgia, serif';
    ctx.fillText('DOJO TRIAL PASSED', WORLD_W * 0.5, WORLD_H * 0.50);

    ctx.fillStyle = '#f3f5fa';
    ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('Entering Stage 1 — Crimson Courtyard...', WORLD_W * 0.5, WORLD_H * 0.58);
    ctx.restore();
  }

  function drawBulletTimeVignette() {
    const b = state.bulletTimeBlend;
    if (b < 0.01) return;

    ctx.save();
    // Deep ink radial vignette
    const vg = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 220, WORLD_W * 0.5, WORLD_H * 0.5, 760);
    vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vg.addColorStop(0.7, 'rgba(6, 12, 24, ' + (0.25 * b) + ')');
    vg.addColorStop(1, 'rgba(4, 6, 14, ' + (0.68 * b) + ')');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Subtle chromatic aberration rim (offset cyan & crimson frame lines)
    ctx.globalAlpha = 0.48 * b;
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(ARENA.left - 4, ARENA.top - 2, ARENA.right - ARENA.left + 4, ARENA.bottom - ARENA.top + 4);
    ctx.strokeStyle = '#ff4f72';
    ctx.strokeRect(ARENA.left + 1, ARENA.top - 2, ARENA.right - ARENA.left + 4, ARENA.bottom - ARENA.top + 4);
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 12. HUD, STAGE DRAWER, & UI WIRING
  // --------------------------------------------------------------------------
  function hideAllOverlays() {
    dom.screenTitle.classList.add('hidden');
    dom.screenClear.classList.add('hidden');
    dom.screenDefeat.classList.add('hidden');
    closeStageDrawer();
  }

  function showTitleScreen() {
    sound.stopBulletTime();
    state.screen = 'title';
    state.aiming = false;
    state.stageKanji = '斬';
    hideAllOverlays();
    dom.hud.classList.add('hidden');
    dom.tutorialBar.classList.add('hidden');
    dom.screenTitle.classList.remove('hidden');

    // Update Play CTA & progress summary
    const clearedIds = Object.keys(save.stages).length;
    if (!save.tutorialCompleted) {
      dom.btnPlayLabel.textContent = 'START DOJO TRIAL';
    } else if (clearedIds > 0 && clearedIds < STAGES.length) {
      dom.btnPlayLabel.textContent = 'CONTINUE — STAGE ' + (clearedIds + 1);
    } else {
      dom.btnPlayLabel.textContent = 'ENTER DOJO';
    }

    let totalStars = 0;
    for (const k in save.stages) {
      totalStars += save.stages[k].stars || 0;
    }
    if (clearedIds > 0 || save.endlessBestWave > 0) {
      dom.titleProgress.classList.remove('hidden');
      dom.titleProgress.textContent =
        'DOJOS CLEARED: ' + clearedIds + '/10  •  STARS: ' + totalStars + '/30 ★' +
        (save.endlessBestWave > 0 ? '  •  ENDLESS BEST: WAVE ' + save.endlessBestWave : '');
    } else {
      dom.titleProgress.classList.add('hidden');
    }
  }

  function updateHUD() {
    if (state.mode === 'tutorial') {
      dom.hudStageBadge.textContent = 'TRIAL ' + state.tutorialStep + '/4';
      dom.hudStageName.textContent = state.stageName;
    } else if (state.mode === 'endless') {
      dom.hudStageBadge.textContent = 'WAVE ' + state.endlessWave;
      dom.hudStageName.textContent = 'Endless — ' + state.stageName;
    } else {
      dom.hudStageBadge.textContent = 'DOJO ' + state.stageId + '/10';
      dom.hudStageName.textContent = state.stageName;
    }

    // Render 3 Hearts
    let heartsHtml = '';
    for (let i = 0; i < state.player.maxHearts; i++) {
      heartsHtml += '<span class="heart-pip' + (i >= state.player.hearts ? ' lost' : '') + '">♥</span>';
    }
    dom.hudHearts.innerHTML = heartsHtml;
    dom.hudFocusFill.style.width = Math.round(state.player.focus) + '%';
    dom.hudEnemies.textContent = String(countAliveEnemies());
    dom.hudDashes.textContent = String(state.dashes);
    dom.hudScore.textContent = String(state.score);

    dom.btnHudMute.textContent = sound.muted ? '🔇' : '🔊';
    dom.btnHudMute.classList.toggle('muted', sound.muted);
  }

  function openStageDrawer() {
    state.drawerOpen = true;
    state.aiming = false;
    sound.stopBulletTime();
    buildStageDrawer();
    dom.stageDrawer.classList.remove('hidden');
  }

  function closeStageDrawer() {
    state.drawerOpen = false;
    dom.stageDrawer.classList.add('hidden');
  }

  function buildStageDrawer() {
    dom.drawerTutorialStatus.textContent = save.tutorialCompleted ? 'PASSED ✓' : 'PLAY';
    dom.drawerEndlessBest.textContent = save.endlessBestWave > 0
      ? ('BEST W' + save.endlessBestWave)
      : 'SURVIVE';

    dom.stageGrid.innerHTML = '';
    for (let i = 0; i < STAGES.length; i++) {
      const st = STAGES[i];
      const rec = save.stages[String(st.id)];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-tile' +
        (state.mode === 'campaign' && state.screen === 'playing' && state.stageIndex === i ? ' active-stage' : '');

      const rank = rec ? rec.rank : '—';
      const stars = rec ? ('★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars)) : '☆☆☆';
      const rankClass = rec ? (' ' + rec.rank) : '';

      btn.innerHTML =
        '<div class="tile-top">' +
          '<span class="tile-num">DOJO ' + st.id + ' • ' + st.kanji + '</span>' +
          '<span class="tile-rank' + rankClass + '">' + rank + '</span>' +
        '</div>' +
        '<div class="tile-name">' + st.name + '</div>' +
        '<div class="tile-bottom">' +
          '<span>' + st.enemies.length + ' Oni • Par ' + st.parDashes + '</span>' +
          '<span class="tile-stars">' + stars + '</span>' +
        '</div>';

      btn.addEventListener('click', (function (idx) {
        return function () {
          btn.blur();
          sound.playUI();
          startCampaignStage(idx);
        };
      })(i));

      dom.stageGrid.appendChild(btn);
    }
  }

  function toggleMute() {
    sound.setMuted(!sound.muted);
    save.muted = sound.muted;
    writeSaveData(save);
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 13. INPUT & RESIZE HANDLERS
  // --------------------------------------------------------------------------
  function resizeCanvas() {
    const shell = document.getElementById('game-shell');
    const w = shell.clientWidth || window.innerWidth;
    const h = shell.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    view.cssW = w;
    view.cssH = h;
    view.dpr = dpr;
    view.scale = Math.min(w / WORLD_W, h / WORLD_H);
    view.offsetX = (w - WORLD_W * view.scale) * 0.5;
    view.offsetY = (h - WORLD_H * view.scale) * 0.5;

    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
  }

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = (clientX - rect.left - view.offsetX) / view.scale;
    const ly = (clientY - rect.top - view.offsetY) / view.scale;
    return {
      x: clamp(lx, 0, WORLD_W),
      y: clamp(ly, 0, WORLD_H)
    };
  }

  function beginAim(source) {
    if (state.screen !== 'playing' || state.drawerOpen) return;
    if (state.mode === 'tutorial' && state.tutorialPassedBannerTimer > 0) return;
    if (state.aiming) return;
    state.aiming = true;
    state.aimSource = source;
    sound.startBulletTime();
  }

  function releaseAim(source) {
    if (!state.aiming || state.aimSource !== source) return;
    state.aiming = false;
    state.aimSource = null;
    sound.stopBulletTime();
    executeDash();
  }

  function cancelAim() {
    if (!state.aiming) return;
    state.aiming = false;
    state.aimSource = null;
    state.currentTrace = null;
    sound.stopBulletTime();
  }

  canvas.addEventListener('pointerdown', function (e) {
    sound.init();
    const pt = clientToWorld(e.clientX, e.clientY);
    state.mouseX = pt.x;
    state.mouseY = pt.y;

    if (e.button === 2) {
      cancelAim();
      return;
    }
    if (e.button === 0) {
      beginAim('mouse');
    }
  });

  window.addEventListener('pointermove', function (e) {
    const pt = clientToWorld(e.clientX, e.clientY);
    state.mouseX = pt.x;
    state.mouseY = pt.y;
  });

  window.addEventListener('pointerup', function (e) {
    if (e.button === 0) {
      const pt = clientToWorld(e.clientX, e.clientY);
      state.mouseX = pt.x;
      state.mouseY = pt.y;
      releaseAim('mouse');
    }
  });

  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    cancelAim();
  });

  window.addEventListener('keydown', function (e) {
    state.keys[e.code] = true;

    if (e.code === 'KeyM') {
      toggleMute();
      return;
    }

    if (e.code === 'Escape') {
      if (state.drawerOpen) {
        closeStageDrawer();
      } else if (state.aiming) {
        cancelAim();
      }
      return;
    }

    if (e.code === 'KeyR') {
      if (!state.drawerOpen && (state.screen === 'playing' || state.screen === 'clear' || state.screen === 'defeat')) {
        sound.playUI();
        retryCurrent();
      }
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      if (state.screen === 'playing' && !state.drawerOpen) {
        if (!e.repeat) beginAim('space');
      } else if (state.screen === 'clear' && state.clearInputLock <= 0) {
        advanceFromClear();
      }
      return;
    }

    if (e.code === 'Enter' && state.screen === 'clear' && state.clearInputLock <= 0) {
      e.preventDefault();
      advanceFromClear();
    }
  });

  window.addEventListener('keyup', function (e) {
    state.keys[e.code] = false;
    if (e.code === 'Space') {
      releaseAim('space');
    }
  });

  window.addEventListener('blur', function () {
    state.keys = Object.create(null);
    cancelAim();
  });

  window.addEventListener('resize', resizeCanvas);

  // Button bindings
  function advanceFromClear() {
    sound.playUI();
    if (state.stageIndex < STAGES.length - 1) {
      startCampaignStage(state.stageIndex + 1);
    } else {
      startEndlessMode();
    }
  }

  dom.btnPlay.addEventListener('click', function () {
    dom.btnPlay.blur();
    sound.playUI();
    if (!save.tutorialCompleted) {
      startTutorial(1);
    } else {
      // Find first uncompleted stage, or Stage 1
      let nextIdx = 0;
      for (let i = 0; i < STAGES.length; i++) {
        if (!save.stages[String(STAGES[i].id)]) {
          nextIdx = i;
          break;
        }
      }
      startCampaignStage(nextIdx);
    }
  });

  dom.btnOpenStages.addEventListener('click', function () {
    dom.btnOpenStages.blur();
    sound.playUI();
    openStageDrawer();
  });

  dom.btnEndless.addEventListener('click', function () {
    dom.btnEndless.blur();
    sound.playUI();
    startEndlessMode();
  });

  dom.btnTitleTutorial.addEventListener('click', function () {
    dom.btnTitleTutorial.blur();
    sound.playUI();
    startTutorial(1);
  });

  dom.btnHudTutorial.addEventListener('click', function () {
    dom.btnHudTutorial.blur();
    sound.playUI();
    startTutorial(1);
  });

  dom.btnHudStages.addEventListener('click', function () {
    dom.btnHudStages.blur();
    sound.playUI();
    openStageDrawer();
  });

  dom.btnHudRestart.addEventListener('click', function () {
    dom.btnHudRestart.blur();
    sound.playUI();
    retryCurrent();
  });

  dom.btnHudMute.addEventListener('click', function () {
    dom.btnHudMute.blur();
    toggleMute();
  });

  dom.btnTutorialSkip.addEventListener('click', function () {
    dom.btnTutorialSkip.blur();
    sound.playUI();
    save.tutorialCompleted = true;
    writeSaveData(save);
    startCampaignStage(0);
  });

  dom.btnNextStage.addEventListener('click', function () {
    dom.btnNextStage.blur();
    advanceFromClear();
  });

  dom.btnClearReplay.addEventListener('click', function () {
    dom.btnClearReplay.blur();
    sound.playUI();
    retryCurrent();
  });

  dom.btnClearStages.addEventListener('click', function () {
    dom.btnClearStages.blur();
    sound.playUI();
    openStageDrawer();
  });

  dom.btnDefeatRetry.addEventListener('click', function () {
    dom.btnDefeatRetry.blur();
    sound.playUI();
    retryCurrent();
  });

  dom.btnDefeatStages.addEventListener('click', function () {
    dom.btnDefeatStages.blur();
    sound.playUI();
    openStageDrawer();
  });

  dom.btnDefeatTitle.addEventListener('click', function () {
    dom.btnDefeatTitle.blur();
    sound.playUI();
    showTitleScreen();
  });

  dom.btnCloseDrawer.addEventListener('click', function () {
    dom.btnCloseDrawer.blur();
    sound.playUI();
    closeStageDrawer();
  });

  dom.drawerBackdrop.addEventListener('click', function () {
    closeStageDrawer();
  });

  dom.btnDrawerTutorial.addEventListener('click', function () {
    dom.btnDrawerTutorial.blur();
    sound.playUI();
    startTutorial(1);
  });

  dom.btnDrawerEndless.addEventListener('click', function () {
    dom.btnDrawerEndless.blur();
    sound.playUI();
    startEndlessMode();
  });

  // --------------------------------------------------------------------------
  // 14. MAIN ANIMATION LOOP BOOTSTRAP
  // --------------------------------------------------------------------------
  initPetals();
  resizeCanvas();
  showTitleScreen();

  let lastFrameTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    updateSimulation(dt);
    render();
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : this);
