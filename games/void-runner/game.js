/* VOID RUNNER — Pure Canvas 2D Textured Raycast Arena FPS
 * Zero external dependencies, zero ES modules, zero fetch().
 * Exposes VoidRunnerCore for headless verification in JavaScriptCore / Node.
 */

var VoidRunnerCore = (function () {
  'use strict';

  var MAP_W = 21;
  var MAP_H = 21;
  var TEX_SIZE = 64;

  // Wall types:
  // 0 = open space
  // 1 = obsidian ribbed cathedral wall (cyan trim)
  // 2 = buttress pillar (magenta/gold stained-neon lancets)
  // 3 = conduit core pylon (amber/cyan energy tubes)
  // 4 = outer void-glass arch perimeter
  var MAP_ROWS = [
    '444443444434444344444',
    '400000000000000000004',
    '400000000000000000004',
    '400000002000200000004',
    '400010000000000010004',
    '300000000000000000003',
    '400000020000020000004',
    '400000000000000000004',
    '400000000000000000004',
    '400000000000000000004',
    '300300000000000003003',
    '400000000000000000004',
    '400000000000000000004',
    '400000000000000000004',
    '400000020000020000004',
    '300000000000000000003',
    '400010000000000010004',
    '400000000000000000004',
    '400000000000000000004',
    '400000000000000000004',
    '444443444434444344444'
  ];

  var MAP = [];
  for (var my = 0; my < MAP_H; my++) {
    var row = [];
    for (var mx = 0; mx < MAP_W; mx++) {
      row.push(parseInt(MAP_ROWS[my].charAt(mx), 10) || 0);
    }
    MAP.push(row);
  }

  // Decorative floating brazier pylons placed symmetrically (visual depth, small non-trapping clearance)
  var DECOR_PROPS = [
    { x: 5.5, y: 10.5, kind: 'brazier', color: 'cyan' },
    { x: 15.5, y: 10.5, kind: 'brazier', color: 'cyan' },
    { x: 8.5, y: 6.5, kind: 'brazier', color: 'magenta' },
    { x: 12.5, y: 6.5, kind: 'brazier', color: 'magenta' },
    { x: 8.5, y: 14.5, kind: 'brazier', color: 'magenta' },
    { x: 12.5, y: 14.5, kind: 'brazier', color: 'magenta' },
    { x: 2.5, y: 2.5, kind: 'brazier', color: 'amber' },
    { x: 18.5, y: 2.5, kind: 'brazier', color: 'amber' },
    { x: 2.5, y: 18.5, kind: 'brazier', color: 'amber' },
    { x: 18.5, y: 18.5, kind: 'brazier', color: 'amber' }
  ];

  var PLAYER_SPAWN = { x: 10.5, y: 16.5, angle: -Math.PI / 2, radius: 0.32 };

  // Curated open spawn points around the cathedral flanks & north nave
  var ENEMY_SPAWN_POINTS = [
    { x: 10.5, y: 2.5 },
    { x: 5.5, y: 2.5 },
    { x: 15.5, y: 2.5 },
    { x: 2.5, y: 6.5 },
    { x: 18.5, y: 6.5 },
    { x: 2.5, y: 14.5 },
    { x: 18.5, y: 14.5 },
    { x: 5.5, y: 18.5 },
    { x: 15.5, y: 18.5 },
    { x: 10.5, y: 10.5 },
    { x: 5.5, y: 7.5 },
    { x: 15.5, y: 7.5 },
    { x: 5.5, y: 13.5 },
    { x: 15.5, y: 13.5 }
  ];

  var PICKUP_SPAWN_POINTS = [
    { x: 10.5, y: 10.5 },
    { x: 2.5, y: 10.5 },
    { x: 18.5, y: 10.5 },
    { x: 10.5, y: 2.5 },
    { x: 6.5, y: 5.0 },
    { x: 14.5, y: 5.0 },
    { x: 6.5, y: 16.0 },
    { x: 14.5, y: 16.0 }
  ];

  var WEAPONS = [
    {
      id: 'rail',
      key: '1',
      name: 'RAIL REVOLVER',
      short: 'RAIL',
      mode: 'hitscan',
      fireRate: 0.36,
      damage: 48,
      critMult: 2.0,
      pellets: 1,
      spread: 0.004,
      magSize: 6,
      reloadTime: 1.05,
      range: 28,
      knockback: 2.6,
      recoil: 0.92,
      shake: 0.22,
      fovPunch: 0.025,
      auto: true,
      color: '#3df4ff',
      muzzleColor: '#b8fcff',
      tracerWidth: 3.4,
      critCoreRatio: 0.44
    },
    {
      id: 'shotgun',
      key: '2',
      name: 'PLASMA SHOTGUN',
      short: 'SHOT',
      mode: 'hitscan',
      fireRate: 0.72,
      damage: 17,
      critMult: 1.5,
      pellets: 7,
      spread: 0.13,
      magSize: 5,
      reloadTime: 1.45,
      range: 14,
      knockback: 1.8,
      recoil: 1.45,
      shake: 0.56,
      fovPunch: 0.055,
      auto: true,
      color: '#ff962e',
      muzzleColor: '#ffe18c',
      tracerWidth: 2.1,
      critCoreRatio: 0.34
    },
    {
      id: 'pulse',
      key: '3',
      name: 'PULSE RIFLE',
      short: 'PULSE',
      mode: 'projectile',
      fireRate: 0.115,
      damage: 19,
      critMult: 1.6,
      pellets: 1,
      spread: 0.024,
      magSize: 24,
      reloadTime: 1.25,
      range: 26,
      boltSpeed: 23.0,
      boltRadius: 0.18,
      knockback: 0.85,
      recoil: 0.42,
      shake: 0.11,
      fovPunch: 0.012,
      auto: true,
      color: '#9b7bff',
      muzzleColor: '#c9bcff',
      tracerWidth: 2.0,
      critCoreRatio: 0.38
    }
  ];

  var ENEMY_TYPES = {
    drone: {
      id: 'drone',
      name: 'Drone',
      hp: 50,
      speed: 3.05,
      radius: 0.36,
      heightScale: 0.58,
      hoverBase: 0.06,
      score: 100,
      fireCooldown: [2.0, 3.2],
      telegraph: 0.45,
      projSpeed: 7.4,
      projDamage: 8,
      projColor: 'magenta',
      preferredDist: 4.5,
      dropChance: 0.18,
      primaryColor: '#3df4ff',
      accentColor: '#ff3cac'
    },
    sentinel: {
      id: 'sentinel',
      name: 'Sentinel',
      hp: 112,
      speed: 1.65,
      radius: 0.42,
      heightScale: 0.78,
      hoverBase: 0.08,
      score: 200,
      fireCooldown: [1.7, 2.5],
      telegraph: 0.58,
      projSpeed: 8.8,
      projDamage: 14,
      projColor: 'amber',
      preferredDist: 7.5,
      dropChance: 0.34,
      primaryColor: '#ffb830',
      accentColor: '#ff6a00'
    },
    juggernaut: {
      id: 'juggernaut',
      name: 'Juggernaut',
      hp: 290,
      speed: 1.18,
      radius: 0.56,
      heightScale: 1.06,
      hoverBase: 0.02,
      score: 420,
      fireCooldown: [2.3, 3.1],
      telegraph: 0.72,
      projSpeed: 7.2,
      projDamage: 18,
      projColor: 'crimson',
      preferredDist: 5.8,
      dropChance: 0.85,
      primaryColor: '#ff3b5c',
      accentColor: '#ff96b2'
    },
    training_target: {
      id: 'training_target',
      name: 'Cyan Target',
      hp: 9999,
      speed: 0,
      radius: 0.52,
      heightScale: 0.78,
      hoverBase: 0.05,
      score: 0,
      passive: true,
      primaryColor: '#3df4ff',
      accentColor: '#e0ffff'
    },
    training_drone: {
      id: 'training_drone',
      name: 'Training Drone',
      hp: 40,
      speed: 0.9,
      radius: 0.42,
      heightScale: 0.62,
      hoverBase: 0.06,
      score: 50,
      passive: true,
      primaryColor: '#3df4ff',
      accentColor: '#ff66cc'
    }
  };

  var PICKUP_TYPES = {
    med: { id: 'med', label: '+35 HULL', color: '#38f29e', amount: 35 },
    shield: { id: 'shield', label: '+40 SHIELD', color: '#3df4ff', amount: 40 },
    overcharge: { id: 'overcharge', label: 'OVERCHARGE', color: '#ffe066', duration: 7.0 }
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function getCell(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return 4;
    return MAP[gy][gx];
  }

  function isWall(x, y) {
    return getCell(Math.floor(x), Math.floor(y)) > 0;
  }

  function hasClearance(x, y, radius) {
    var r = radius === undefined ? 0.35 : radius;
    var minX = Math.floor(x - r);
    var maxX = Math.floor(x + r);
    var minY = Math.floor(y - r);
    var maxY = Math.floor(y + r);
    for (var gy = minY; gy <= maxY; gy++) {
      for (var gx = minX; gx <= maxX; gx++) {
        if (getCell(gx, gy) > 0) {
          var cx = clamp(x, gx, gx + 1);
          var cy = clamp(y, gy, gy + 1);
          var dx = x - cx;
          var dy = y - cy;
          if (dx * dx + dy * dy < r * r) return false;
        }
      }
    }
    return true;
  }

  function resolveCircleCollision(x, y, radius) {
    var rx = clamp(x, 1 + radius, MAP_W - 1 - radius);
    var ry = clamp(y, 1 + radius, MAP_H - 1 - radius);
    for (var iter = 0; iter < 2; iter++) {
      var minX = Math.floor(rx - radius - 0.01);
      var maxX = Math.floor(rx + radius + 0.01);
      var minY = Math.floor(ry - radius - 0.01);
      var maxY = Math.floor(ry + radius + 0.01);
      for (var gy = minY; gy <= maxY; gy++) {
        for (var gx = minX; gx <= maxX; gx++) {
          if (getCell(gx, gy) <= 0) continue;
          var cx = clamp(rx, gx, gx + 1);
          var cy = clamp(ry, gy, gy + 1);
          var dx = rx - cx;
          var dy = ry - cy;
          var distSq = dx * dx + dy * dy;
          if (distSq < radius * radius) {
            if (distSq > 1e-8) {
              var dist = Math.sqrt(distSq);
              var push = radius - dist;
              rx += (dx / dist) * push;
              ry += (dy / dist) * push;
            } else {
              // Inside cell center: push to nearest edge
              var dl = rx - gx;
              var dr = gx + 1 - rx;
              var dt = ry - gy;
              var db = gy + 1 - ry;
              var m = Math.min(dl, dr, dt, db);
              if (m === dl) rx = gx - radius;
              else if (m === dr) rx = gx + 1 + radius;
              else if (m === dt) ry = gy - radius;
              else ry = gy + 1 + radius;
            }
          }
        }
      }
    }
    rx = clamp(rx, 1 + radius, MAP_W - 1 - radius);
    ry = clamp(ry, 1 + radius, MAP_H - 1 - radius);
    return { x: rx, y: ry };
  }

  // Exact DDA Raycaster (works both with unnormalized camera rays for fisheye-free perpDist
  // and unit direction vectors for exact Euclidean hitscan distances).
  function castRay(ox, oy, dx, dy, maxDist) {
    var limit = maxDist === undefined ? 40 : maxDist;
    var mapX = Math.floor(ox);
    var mapY = Math.floor(oy);

    var deltaDistX = dx === 0 ? 1e30 : Math.abs(1 / dx);
    var deltaDistY = dy === 0 ? 1e30 : Math.abs(1 / dy);

    var stepX, sideDistX;
    if (dx < 0) {
      stepX = -1;
      sideDistX = (ox - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - ox) * deltaDistX;
    }

    var stepY, sideDistY;
    if (dy < 0) {
      stepY = -1;
      sideDistY = (oy - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - oy) * deltaDistY;
    }

    var hit = false;
    var side = 0;
    var wallType = 0;
    var perpDist = limit;
    var steps = 0;
    var maxSteps = MAP_W + MAP_H + 16;

    while (!hit && steps < maxSteps) {
      steps++;
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      perpDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
      if (perpDist > limit) {
        perpDist = limit;
        break;
      }

      if (mapX < 0 || mapY < 0 || mapX >= MAP_W || mapY >= MAP_H) {
        hit = true;
        wallType = 4;
        break;
      }

      var cell = MAP[mapY][mapX];
      if (cell > 0) {
        hit = true;
        wallType = cell;
      }
    }

    if (perpDist < 0.0001) perpDist = 0.0001;
    var hitX = ox + dx * perpDist;
    var hitY = oy + dy * perpDist;
    var dist = Math.hypot(hitX - ox, hitY - oy);
    var wallX = side === 0 ? hitY : hitX;
    wallX -= Math.floor(wallX);

    return {
      hit: hit,
      wallType: wallType,
      mapX: mapX,
      mapY: mapY,
      side: side,
      perpDist: perpDist,
      dist: dist,
      wallX: wallX,
      hitX: hitX,
      hitY: hitY,
      stepX: stepX,
      stepY: stepY
    };
  }

  function hasLineOfSight(ax, ay, bx, by) {
    var vx = bx - ax;
    var vy = by - ay;
    var d = Math.hypot(vx, vy);
    if (d < 0.001) return true;
    var ray = castRay(ax, ay, vx / d, vy / d, d);
    return !ray.hit || ray.dist >= d - 0.06;
  }

  function segmentCircleDist(x1, y1, x2, y2, cx, cy) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-9) return Math.hypot(cx - x1, cy - y1);
    var t = clamp(((cx - x1) * dx + (cy - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(cx - (x1 + t * dx), cy - (y1 + t * dy));
  }

  // Computes camera vectors for raycasting and 3D->2D projection
  function buildCamera(x, y, angle, fovScale) {
    var fs = fovScale === undefined ? 0.66 : fovScale;
    var dirX = Math.cos(angle);
    var dirY = Math.sin(angle);
    var planeX = -dirY * fs;
    var planeY = dirX * fs;
    return {
      x: x,
      y: y,
      angle: angle,
      fovScale: fs,
      dirX: dirX,
      dirY: dirY,
      planeX: planeX,
      planeY: planeY
    };
  }

  // Project a world point (px, py, zOffset) onto screen coordinates
  // zOffset = 0 is eye level; positive is upward.
  function projectPoint(px, py, zOffset, cam, width, height, horizonOffset) {
    var sx = px - cam.x;
    var sy = py - cam.y;
    var det = cam.planeX * cam.dirY - cam.dirX * cam.planeY;
    if (Math.abs(det) < 1e-9) return null;
    var invDet = 1.0 / det;
    var transformX = invDet * (cam.dirY * sx - cam.dirX * sy);
    var transformY = invDet * (-cam.planeY * sx + cam.planeX * sy);
    if (transformY <= 0.08) return null;
    var screenX = (width * 0.5) * (1 + transformX / transformY);
    var screenY = (height * 0.5 + (horizonOffset || 0)) - (zOffset * height) / transformY;
    return {
      x: screenX,
      y: screenY,
      depth: transformY,
      transformX: transformX
    };
  }

  function checkAimOnTarget(cam, target, maxAngleRad) {
    var dx = target.x - cam.x;
    var dy = target.y - cam.y;
    var dist = Math.hypot(dx, dy);
    if (dist < 0.001) return { aligned: true, delta: 0, dist: 0 };
    var targetAngle = Math.atan2(dy, dx);
    var delta = normalizeAngle(targetAngle - cam.angle);
    var threshold = maxAngleRad === undefined ? 0.14 : maxAngleRad;
    return {
      aligned: Math.abs(delta) <= threshold && hasLineOfSight(cam.x, cam.y, target.x, target.y),
      delta: delta,
      dist: dist
    };
  }

  function computeHitscanShot(origin, angle, weapon, enemies, spreadOffset) {
    var shotAngle = angle + (spreadOffset || 0);
    var dx = Math.cos(shotAngle);
    var dy = Math.sin(shotAngle);
    var wallRay = castRay(origin.x, origin.y, dx, dy, weapon.range);
    var bestDist = wallRay.hit ? Math.min(wallRay.dist, weapon.range) : weapon.range;
    var hitEnemy = null;
    var hitCrit = false;

    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead || e.hp <= 0 || e.kind === 'training_target') continue;
      var ex = e.x - origin.x;
      var ey = e.y - origin.y;
      var proj = ex * dx + ey * dy;
      if (proj <= 0.12 || proj >= bestDist) continue;
      var perp = Math.abs(ex * (-dy) + ey * dx);
      var hitRadius = e.radius * 1.16;
      if (perp <= hitRadius) {
        bestDist = proj;
        hitEnemy = e;
        hitCrit = perp <= e.radius * (weapon.critCoreRatio || 0.4);
      }
    }

    var endX = origin.x + dx * bestDist;
    var endY = origin.y + dy * bestDist;

    if (hitEnemy) {
      var dmg = Math.round(weapon.damage * (hitCrit ? weapon.critMult : 1));
      return {
        type: hitCrit ? 'crit' : 'body',
        enemy: hitEnemy,
        damage: dmg,
        crit: hitCrit,
        dist: bestDist,
        hitX: endX,
        hitY: endY,
        dirX: dx,
        dirY: dy,
        angle: shotAngle
      };
    }

    return {
      type: wallRay.hit ? 'wall' : 'none',
      enemy: null,
      damage: 0,
      crit: false,
      dist: bestDist,
      hitX: endX,
      hitY: endY,
      dirX: dx,
      dirY: dy,
      wallSide: wallRay.side,
      angle: shotAngle
    };
  }

  function computeWaveComposition(wave) {
    if (wave <= 0) return [];
    var queue = [];
    var drones = 3 + wave;
    var sentinels = wave >= 1 ? Math.floor(0.8 + wave * 0.65) : 0;
    var juggernauts = wave >= 3 ? Math.floor((wave - 1) / 2) : 0;

    // Cap extreme late-wave spikes gracefully while scaling forever
    drones = Math.min(drones, 14);
    sentinels = Math.min(sentinels, 8);
    juggernauts = Math.min(juggernauts, 4);

    // Interleave enemies for exciting wave pacing
    var maxLen = Math.max(drones, sentinels, juggernauts);
    for (var i = 0; i < maxLen; i++) {
      if (i < drones) queue.push('drone');
      if (i < sentinels) queue.push('sentinel');
      if (i < juggernauts) queue.push('juggernaut');
    }
    return queue;
  }

  function validateMapBounds() {
    var issues = [];
    if (MAP.length !== MAP_H) issues.push('MAP height mismatch');
    for (var y = 0; y < MAP_H; y++) {
      if (MAP[y].length !== MAP_W) issues.push('Row ' + y + ' width mismatch');
      for (var x = 0; x < MAP_W; x++) {
        var isEdge = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
        if (isEdge && MAP[y][x] <= 0) {
          issues.push('Unsealed perimeter at ' + x + ',' + y);
        }
      }
    }

    if (!hasClearance(PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.radius)) {
      issues.push('Player spawn lacks clearance');
    }

    for (var i = 0; i < ENEMY_SPAWN_POINTS.length; i++) {
      var sp = ENEMY_SPAWN_POINTS[i];
      if (!hasClearance(sp.x, sp.y, 0.56)) {
        issues.push('Enemy spawn ' + i + ' lacks clearance at ' + sp.x + ',' + sp.y);
      }
    }

    for (var j = 0; j < PICKUP_SPAWN_POINTS.length; j++) {
      var pp = PICKUP_SPAWN_POINTS[j];
      if (!hasClearance(pp.x, pp.y, 0.35)) {
        issues.push('Pickup spawn ' + j + ' lacks clearance at ' + pp.x + ',' + pp.y);
      }
    }

    // BFS reachability from player spawn
    var startX = Math.floor(PLAYER_SPAWN.x);
    var startY = Math.floor(PLAYER_SPAWN.y);
    var visited = {};
    var q = [[startX, startY]];
    visited[startX + ',' + startY] = true;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (q.length > 0) {
      var cur = q.shift();
      for (var d = 0; d < 4; d++) {
        var nx = cur[0] + dirs[d][0];
        var ny = cur[1] + dirs[d][1];
        var key = nx + ',' + ny;
        if (nx >= 0 && ny >= 0 && nx < MAP_W && ny < MAP_H && !visited[key] && MAP[ny][nx] === 0) {
          visited[key] = true;
          q.push([nx, ny]);
        }
      }
    }

    var openCells = 0;
    var unreachable = 0;
    for (var ry = 0; ry < MAP_H; ry++) {
      for (var rx = 0; rx < MAP_W; rx++) {
        if (MAP[ry][rx] === 0) {
          openCells++;
          if (!visited[rx + ',' + ry]) unreachable++;
        }
      }
    }
    if (unreachable > 0) issues.push('Unreachable floor cells: ' + unreachable);

    return {
      ok: issues.length === 0,
      issues: issues,
      openCells: openCells,
      reachableCells: Object.keys(visited).length
    };
  }

  return {
    MAP_W: MAP_W,
    MAP_H: MAP_H,
    TEX_SIZE: TEX_SIZE,
    MAP: MAP,
    DECOR_PROPS: DECOR_PROPS,
    PLAYER_SPAWN: PLAYER_SPAWN,
    ENEMY_SPAWN_POINTS: ENEMY_SPAWN_POINTS,
    PICKUP_SPAWN_POINTS: PICKUP_SPAWN_POINTS,
    WEAPONS: WEAPONS,
    ENEMY_TYPES: ENEMY_TYPES,
    PICKUP_TYPES: PICKUP_TYPES,
    clamp: clamp,
    normalizeAngle: normalizeAngle,
    getCell: getCell,
    isWall: isWall,
    hasClearance: hasClearance,
    resolveCircleCollision: resolveCircleCollision,
    castRay: castRay,
    hasLineOfSight: hasLineOfSight,
    segmentCircleDist: segmentCircleDist,
    buildCamera: buildCamera,
    projectPoint: projectPoint,
    checkAimOnTarget: checkAimOnTarget,
    computeHitscanShot: computeHitscanShot,
    computeWaveComposition: computeWaveComposition,
    validateMapBounds: validateMapBounds
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VoidRunnerCore;
}

/* ============================================================================
 * BROWSER RUNTIME (Skipped cleanly when loaded in JSC / headless environments)
 * ============================================================================ */
if (typeof document !== 'undefined') (function () {
  'use strict';

  var Core = VoidRunnerCore;
  var RW = 480;
  var RH = 270;
  var TEX = Core.TEX_SIZE; // 64
  var TEX_MASK = TEX - 1;
  var STORAGE_BEST_SCORE = 'void_runner_best_score_v1';
  var STORAGE_BEST_WAVE = 'void_runner_best_wave_v1';
  var STORAGE_TUT_DONE = 'void_runner_tutorial_done_v1';
  var STORAGE_MUTED = 'void_runner_muted_v1';

  // Endian-safe Uint32 ABGR packing for ImageData
  var IS_LE = new Uint8Array(new Uint32Array([0x11223344]).buffer)[0] === 0x44;
  function packColor(r, g, b, a) {
    var rr = r & 255, gg = g & 255, bb = b & 255, aa = (a === undefined ? 255 : a) & 255;
    if (IS_LE) return (aa << 24) | (bb << 16) | (gg << 8) | rr;
    return (rr << 24) | (gg << 16) | (bb << 8) | aa;
  }

  function safeStorageGet(k, fallback) {
    try {
      var v = window.localStorage.getItem(k);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function safeStorageSet(k, v) {
    try {
      window.localStorage.setItem(k, String(v));
    } catch (e) {
      // Ignore sandboxed storage errors
    }
  }

  /* ------------------------------------------------------------------------
   * PROCEDURAL TEXTURES (Walls 1..4, Floor, Ceiling) with Emissive Channels
   * ------------------------------------------------------------------------ */
  function hash2(x, y, seed) {
    var n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function createTexBuffer() {
    return {
      r: new Uint8Array(TEX * TEX),
      g: new Uint8Array(TEX * TEX),
      b: new Uint8Array(TEX * TEX),
      e: new Uint8Array(TEX * TEX) // Emissive glow 0..255
    };
  }

  function setTex(t, x, y, r, g, b, e) {
    var i = (y << 6) | x;
    t.r[i] = Core.clamp(Math.round(r), 0, 255);
    t.g[i] = Core.clamp(Math.round(g), 0, 255);
    t.b[i] = Core.clamp(Math.round(b), 0, 255);
    t.e[i] = Core.clamp(Math.round(e || 0), 0, 255);
  }

  function buildTextures() {
    var walls = [null]; // index 1..4

    // Wall 1: Obsidian ribbed cyber-cathedral wall with cyan pulsing trim bands
    var w1 = createTexBuffer();
    for (var y = 0; y < TEX; y++) {
      for (var x = 0; x < TEX; x++) {
        var n = (hash2(x, y, 1) - 0.5) * 9;
        var baseR = 24 + n * 0.4;
        var baseG = 26 + n * 0.5;
        var baseB = 42 + n * 0.7;
        var em = 0;

        // Vertical stone ribs
        var rib = x % 16;
        if (rib === 0 || rib === 15) {
          baseR -= 10; baseG -= 10; baseB -= 12;
        } else if (rib === 1 || rib === 14) {
          baseR += 11; baseG += 13; baseB += 20;
        }

        // Brick courses
        var brickOffset = ((y >> 4) & 1) * 16;
        if ((y % 16) === 0 || ((x + brickOffset) % 32) === 0) {
          baseR *= 0.52; baseG *= 0.52; baseB *= 0.62;
        }

        // Gothic pointed cyan arch trace in recessed bay
        var ax = Math.abs(x - 31.5);
        var archY = 12 + ax * ax * 0.036;
        if (y >= archY && y <= 50 && Math.abs(y - archY) < 1.35) {
          baseR = 44; baseG = 232; baseB = 255; em = 205;
        } else if (y > archY + 1.5 && y < 48 && ax < 18 && (x % 8 === 0 || y % 8 === 0)) {
          baseR = 20; baseG = 86; baseB = 112; em = 70;
        }

        // Top & bottom neon trim bands
        if (y === 4 || y === 5 || y === 58 || y === 59) {
          baseR = 52; baseG = 244; baseB = 255; em = 245;
        } else if (y === 3 || y === 6 || y === 57 || y === 60) {
          baseR = 22; baseG = 115; baseB = 148; em = 110;
        }

        // Heavy obsidian plinth base
        if (y >= 61 || y <= 2) {
          baseR = 14; baseG = 15; baseB = 24; em = 0;
        }
        setTex(w1, x, y, baseR, baseG, baseB, em);
      }
    }
    walls.push(w1);

    // Wall 2: Cathedral buttress pillar with magenta/gold stained-neon lancets
    var w2 = createTexBuffer();
    for (var y = 0; y < TEX; y++) {
      for (var x = 0; x < TEX; x++) {
        var n = (hash2(x, y, 2) - 0.5) * 10;
        var baseR = 30 + n * 0.5;
        var baseG = 24 + n * 0.4;
        var baseB = 46 + n * 0.6;
        var em = 0;

        // Chamfered outer stone edges
        if (x < 6 || x > 57) {
          baseR = 44 + n * 0.4; baseG = 38 + n * 0.3; baseB = 58 + n * 0.5;
          if (x === 5 || x === 58) { baseR = 18; baseG = 14; baseB = 28; }
        }

        // Gold bronze collars
        if (y === 10 || y === 11 || y === 52 || y === 53) {
          baseR = 212; baseG = 166; baseB = 72; em = 120;
        }

        // Central stained-neon lancet slits
        var dx1 = Math.abs(x - 21);
        var dx2 = Math.abs(x - 42);
        if (y >= 14 && y <= 49) {
          if (dx1 <= 3 || dx2 <= 3) {
            var grad = 1 - Math.abs(y - 31) / 22;
            var bright = 1 - Math.min(dx1, dx2) / 4;
            baseR = 255 * (0.75 + 0.25 * bright);
            baseG = 62 + grad * 135 * bright;
            baseB = 180 + grad * 60;
            em = 225;
          } else if (dx1 === 4 || dx2 === 4) {
            baseR = 155; baseG = 40; baseB = 120; em = 95;
          }
        }
        // Center diamond emblem
        var md = Math.abs(x - 31.5) + Math.abs(y - 31.5);
        if (md < 6.5) {
          baseR = 255; baseG = 215; baseB = 96; em = 240;
        } else if (md < 8.5) {
          baseR = 195; baseG = 128; baseB = 34; em = 130;
        }

        // Trim at top/bottom
        if (y === 2 || y === 3 || y === 60 || y === 61) {
          baseR = 255; baseG = 66; baseB = 178; em = 230;
        }
        setTex(w2, x, y, baseR, baseG, baseB, em);
      }
    }
    walls.push(w2);

    // Wall 3: Energy Conduit Core Wall (amber/cyan plasma tubes + industrial bevels)
    var w3 = createTexBuffer();
    for (var y = 0; y < TEX; y++) {
      for (var x = 0; x < TEX; x++) {
        var n = (hash2(x, y, 3) - 0.5) * 9;
        var baseR = 28 + n * 0.4;
        var baseG = 30 + n * 0.4;
        var baseB = 42 + n * 0.5;
        var em = 0;

        // Horizontal armored ribs
        if (y % 8 === 0) {
          baseR = 16; baseG = 17; baseB = 26;
        } else if (y % 8 === 1) {
          baseR = 52; baseG = 56; baseB = 74;
        }

        // Twin glowing vertical amber conduit cylinders
        var c1 = Math.abs(x - 16);
        var c2 = Math.abs(x - 47);
        var cd = Math.min(c1, c2);
        if (cd < 5 && y > 6 && y < 57) {
          var core = 1 - cd / 5;
          var ring = (y % 6 === 0) ? 0.35 : 1.0;
          baseR = (255 * core + 80) * ring;
          baseG = (182 * core + 40) * ring;
          baseB = (50 * core) * ring;
          em = Math.round(235 * ring);
        }

        // Central cyan energy reactor line
        var mid = Math.abs(x - 31.5);
        if (mid < 2.2 && y > 4 && y < 59) {
          baseR = 72; baseG = 246; baseB = 255; em = 250;
        } else if (mid < 4.5 && y > 4 && y < 59) {
          baseR = 18; baseG = 95; baseB = 122; em = 100;
        }

        // Subtle chevron band near bottom
        if (y >= 54 && y <= 59) {
          if (((x + y) >> 2) & 1) {
            baseR = 212; baseG = 148; baseB = 28; em = 110;
          } else {
            baseR = 20; baseG = 18; baseB = 24; em = 0;
          }
        }
        setTex(w3, x, y, baseR, baseG, baseB, em);
      }
    }
    walls.push(w3);

    // Wall 4: Perimeter Void-Glass Arch Wall (towering rose-window neon cathedral grid)
    var w4 = createTexBuffer();
    for (var y = 0; y < TEX; y++) {
      for (var x = 0; x < TEX; x++) {
        var n = (hash2(x, y, 4) - 0.5) * 8;
        var baseR = 19 + n * 0.4;
        var baseG = 18 + n * 0.4;
        var baseB = 34 + n * 0.6;
        var em = 0;

        // Rose window halo centered upper half
        var rx = x - 31.5;
        var ry = y - 28;
        var rDist = Math.hypot(rx, ry);
        var ang = Math.atan2(ry, rx);

        if (rDist < 22) {
          // Deep indigo stained void glass
          baseR = 16; baseG = 14; baseB = 46; em = 35;
          // Radial tracery spokes
          var spoke = Math.abs(Math.sin(ang * 4));
          if (Math.abs(rDist - 20.5) < 1.3 || Math.abs(rDist - 12.5) < 1.1) {
            baseR = 68; baseG = 210; baseB = 255; em = 185;
          } else if (spoke < 0.14 && rDist > 5) {
            baseR = 175; baseG = 66; baseB = 215; em = 150;
          } else if (rDist < 5.5) {
            baseR = 255; baseG = 72; baseB = 188; em = 235;
          }
        }

        // Flanking stone pilasters
        if (x < 6 || x > 57) {
          baseR = 34 + n * 0.4; baseG = 32 + n * 0.4; baseB = 50 + n * 0.5; em = 0;
          if (x === 5 || x === 58) {
            baseR = 48; baseG = 185; baseB = 235; em = 145;
          }
        }

        // Grounding lower wall grid
        if (y >= 52) {
          baseR = 20 + n * 0.3; baseG = 20 + n * 0.3; baseB = 32 + n * 0.4; em = 0;
          if (y === 52 || y === 53) { baseR = 52; baseG = 228; baseB = 255; em = 205; }
          if (y === 60 || y === 61) { baseR = 225; baseG = 54; baseB = 162; em = 185; }
        }
        if (y <= 3) {
          baseR = 48; baseG = 216; baseB = 255; em = 190;
        }
        setTex(w4, x, y, baseR, baseG, baseB, em);
      }
    }
    walls.push(w4);

    // Floor: Gleaming obsidian geometric cathedral tile with crisp cyan/violet circuit lines
    var floor = createTexBuffer();
    for (var y = 0; y < TEX; y++) {
      for (var x = 0; x < TEX; x++) {
        var n = (hash2(x, y, 11) - 0.5) * 6;
        var baseR = 14 + n * 0.35;
        var baseG = 15 + n * 0.35;
        var baseB = 28 + n * 0.55;
        var em = 0;

        // Subtle checkerboard slate sheen
        var tile = ((x >> 5) ^ (y >> 5)) & 1;
        if (tile) { baseR += 5; baseG += 5; baseB += 9; }

        // Outer neon circuit grid seams
        if (x === 0 || y === 0 || x === 63 || y === 63) {
          baseR = 32; baseG = 128; baseB = 168; em = 115;
        } else if (x === 31 || y === 31) {
          baseR = 30; baseG = 56; baseB = 88; em = 52;
        }

        // Corner diamond nodes
        var mdCorner = Math.min(x, 63 - x) + Math.min(y, 63 - y);
        if (mdCorner <= 4) {
          baseR = 70; baseG = 228; baseB = 255; em = 195;
        } else if (Math.abs(x - 31.5) + Math.abs(y - 31.5) <= 3.5) {
          baseR = 192; baseG = 62; baseB = 168; em = 140;
        }
        setTex(floor, x, y, baseR, baseG, baseB, em);
      }
    }

    // Ceiling: Vaulted obsidian coffered arches with faint indigo-magenta skylight ribs
    var ceil = createTexBuffer();
    for (var y = 0; y < TEX; y++) {
      for (var x = 0; x < TEX; x++) {
        var n = (hash2(x, y, 17) - 0.5) * 5;
        var baseR = 10 + n * 0.25;
        var baseG = 9 + n * 0.25;
        var baseB = 22 + n * 0.45;
        var em = 0;

        var dx = Math.abs(x - 31.5);
        var dy = Math.abs(y - 31.5);
        if (x < 4 || x > 59 || y < 4 || y > 59) {
          baseR = 22; baseG = 20; baseB = 40;
          if (x === 4 || x === 59 || y === 4 || y === 59) {
            baseR = 110; baseG = 56; baseB = 175; em = 90;
          }
        } else if (dx < 26 && dy < 26 && Math.abs(dx - dy) < 1.8) {
          baseR = 54; baseG = 40; baseB = 112; em = 70;
        } else if (dx < 6 && dy < 6) {
          baseR = 128; baseG = 52; baseB = 196; em = 145;
        }
        setTex(ceil, x, y, baseR, baseG, baseB, em);
      }
    }

    return { walls: walls, floor: floor, ceil: ceil };
  }

  /* ------------------------------------------------------------------------
   * PROCEDURAL 64x64 BILLBOARD SPRITES (Enemies, Pickups, Props, Orbs)
   * ------------------------------------------------------------------------ */
  function createSpriteCanvas() {
    var c = document.createElement('canvas');
    c.width = TEX;
    c.height = TEX;
    return c;
  }

  function extractSpriteData(canvas) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, TEX, TEX).data;
    var r = new Uint8Array(TEX * TEX);
    var g = new Uint8Array(TEX * TEX);
    var b = new Uint8Array(TEX * TEX);
    var a = new Uint8Array(TEX * TEX);
    for (var i = 0; i < TEX * TEX; i++) {
      r[i] = img[i * 4];
      g[i] = img[i * 4 + 1];
      b[i] = img[i * 4 + 2];
      a[i] = img[i * 4 + 3];
    }
    return { r: r, g: g, b: b, a: a };
  }

  function makeGlowOrb(innerCol, midCol, outerCol, radius) {
    var c = createSpriteCanvas();
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(32, 32, 1, 32, 32, radius);
    g.addColorStop(0, innerCol);
    g.addColorStop(0.35, midCol);
    g.addColorStop(0.7, outerCol);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return extractSpriteData(c);
  }

  function drawDroneSprite(frame, training) {
    var c = createSpriteCanvas();
    var ctx = c.getContext('2d');
    var wingLift = frame === 0 ? 0 : 4;
    var accent = training ? '#3df4ff' : '#ff3cac';
    var coreCol = training ? '#e6ffff' : '#ff8ae0';

    // Outer ambient aura
    var aura = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
    aura.addColorStop(0, training ? 'rgba(61,244,255,0.45)' : 'rgba(255,60,172,0.42)');
    aura.addColorStop(0.6, 'rgba(61,244,255,0.12)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 64, 64);

    // Swept cyber wings
    ctx.fillStyle = '#15192e';
    ctx.strokeStyle = '#3df4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 28);
    ctx.lineTo(5, 19 + wingLift);
    ctx.lineTo(10, 36 + wingLift * 0.5);
    ctx.lineTo(22, 38);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(42, 28);
    ctx.lineTo(59, 19 + wingLift);
    ctx.lineTo(54, 36 + wingLift * 0.5);
    ctx.lineTo(42, 38);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Glowing wing thruster vents
    ctx.fillStyle = accent;
    ctx.fillRect(10, 26 + wingLift * 0.6, 5, 5);
    ctx.fillRect(49, 26 + wingLift * 0.6, 5, 5);

    // Main obsidian diamond chassis
    ctx.fillStyle = '#1d2136';
    ctx.strokeStyle = training ? '#78faff' : '#ff5ec4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 11);
    ctx.lineTo(48, 32);
    ctx.lineTo(32, 53);
    ctx.lineTo(16, 32);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Inner armored bevel
    ctx.strokeStyle = '#3df4ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(32, 17);
    ctx.lineTo(42, 32);
    ctx.lineTo(32, 47);
    ctx.lineTo(22, 32);
    ctx.closePath();
    ctx.stroke();

    // Bright Crit Core / Eye
    var coreG = ctx.createRadialGradient(32, 32, 1, 32, 32, 9);
    coreG.addColorStop(0, '#ffffff');
    coreG.addColorStop(0.45, coreCol);
    coreG.addColorStop(1, 'rgba(61,244,255,0)');
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(32, 32, 9, 0, Math.PI * 2);
    ctx.fill();

    // Training bullseye ring
    if (training) {
      ctx.strokeStyle = '#3df4ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(32, 32, 13, 0, Math.PI * 2);
      ctx.stroke();
    }

    return extractSpriteData(c);
  }

  function drawSentinelSprite(telegraph) {
    var c = createSpriteCanvas();
    var ctx = c.getContext('2d');
    var haloCol = telegraph ? '#fff3b0' : '#ffb830';
    var glowAlpha = telegraph ? 0.85 : 0.45;

    var aura = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
    aura.addColorStop(0, 'rgba(255,190,60,' + glowAlpha + ')');
    aura.addColorStop(0.6, 'rgba(255,100,20,0.18)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 64, 64);

    // Floating golden cathedral halo ring
    ctx.strokeStyle = haloCol;
    ctx.lineWidth = telegraph ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.ellipse(32, 32, 25, 11, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(32, 32, 25, 11, 0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Top & bottom spire blades
    ctx.fillStyle = '#261c18';
    ctx.strokeStyle = '#ffb830';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 4); ctx.lineTo(42, 22); ctx.lineTo(22, 22); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, 60); ctx.lineTo(42, 42); ctx.lineTo(22, 42); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Central armored hexagon
    ctx.fillStyle = '#1b161f';
    ctx.strokeStyle = telegraph ? '#fff7d1' : '#ff9f1c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(32, 16); ctx.lineTo(48, 25); ctx.lineTo(48, 39);
    ctx.lineTo(32, 48); ctx.lineTo(16, 39); ctx.lineTo(16, 25);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Glowing eye lens (crit core)
    var eye = ctx.createRadialGradient(32, 32, 1, 32, 32, telegraph ? 15 : 10);
    eye.addColorStop(0, '#ffffff');
    eye.addColorStop(0.4, telegraph ? '#ffe873' : '#ffb830');
    eye.addColorStop(0.8, 'rgba(255,90,0,0.4)');
    eye.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(32, 32, telegraph ? 15 : 10, 0, Math.PI * 2);
    ctx.fill();

    // Vertical slit pupil
    ctx.fillStyle = telegraph ? '#ffffff' : '#fff0a8';
    ctx.fillRect(30, 25, 4, 14);

    return extractSpriteData(c);
  }

  function drawJuggernautSprite(telegraph) {
    var c = createSpriteCanvas();
    var ctx = c.getContext('2d');
    var trim = telegraph ? '#ffd6e2' : '#ff3b5c';

    // Crimson dread aura
    var aura = ctx.createRadialGradient(32, 33, 6, 32, 33, 31);
    aura.addColorStop(0, telegraph ? 'rgba(255,140,180,0.75)' : 'rgba(255,40,80,0.4)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 64, 64);

    // Shoulder cannon pods
    ctx.fillStyle = '#20131e';
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    ctx.fillRect(4, 17, 13, 20);
    ctx.strokeRect(4, 17, 13, 20);
    ctx.fillRect(47, 17, 13, 20);
    ctx.strokeRect(47, 17, 13, 20);
    ctx.fillStyle = telegraph ? '#ffffff' : '#ff4d6d';
    ctx.fillRect(7, 23, 7, 7);
    ctx.fillRect(50, 23, 7, 7);

    // Broad armored torso & lower skirt plates
    ctx.fillStyle = '#18101c';
    ctx.strokeStyle = '#ff3b5c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(15, 16);
    ctx.lineTo(49, 16);
    ctx.lineTo(52, 42);
    ctx.lineTo(41, 59);
    ctx.lineTo(23, 59);
    ctx.lineTo(12, 42);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Glowing armor fissure ribs
    ctx.strokeStyle = '#ff5474';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(17, 27); ctx.lineTo(24, 34);
    ctx.moveTo(47, 27); ctx.lineTo(40, 34);
    ctx.moveTo(20, 44); ctx.lineTo(27, 48);
    ctx.moveTo(44, 44); ctx.lineTo(37, 48);
    ctx.stroke();

    // Horned seraph crown helm
    ctx.fillStyle = '#241428';
    ctx.strokeStyle = trim;
    ctx.beginPath();
    ctx.moveTo(20, 16); ctx.lineTo(16, 4); ctx.lineTo(27, 13);
    ctx.lineTo(32, 7); ctx.lineTo(37, 13); ctx.lineTo(48, 4);
    ctx.lineTo(44, 16); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Visor slit
    ctx.fillStyle = '#ff9cb3';
    ctx.fillRect(24, 17, 16, 3.5);

    // Exposed glowing chest reactor (CRIT CORE)
    var core = ctx.createRadialGradient(32, 36, 1, 32, 36, telegraph ? 13 : 10);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.35, telegraph ? '#ffe6f0' : '#ff3b5c');
    core.addColorStop(0.75, 'rgba(255,30,90,0.45)');
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(32, 36, telegraph ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffcfdc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(32, 36, 6.5, 0, Math.PI * 2);
    ctx.stroke();

    return extractSpriteData(c);
  }

  function drawTrainingTargetSprite() {
    var c = createSpriteCanvas();
    var ctx = c.getContext('2d');
    var aura = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
    aura.addColorStop(0, 'rgba(61,244,255,0.65)');
    aura.addColorStop(0.55, 'rgba(61,244,255,0.22)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 64, 64);

    // Concentric bullseye rings
    ctx.strokeStyle = '#3df4ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(32, 32, 23, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(32, 32, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3df4ff';
    ctx.beginPath(); ctx.arc(32, 32, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(32, 32, 2.8, 0, Math.PI * 2); ctx.fill();

    // Corner brackets
    ctx.strokeStyle = '#b8fcff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(6, 16); ctx.lineTo(6, 6); ctx.lineTo(16, 6);
    ctx.moveTo(48, 6); ctx.lineTo(58, 6); ctx.lineTo(58, 16);
    ctx.moveTo(6, 48); ctx.lineTo(6, 58); ctx.lineTo(16, 58);
    ctx.moveTo(48, 58); ctx.lineTo(58, 58); ctx.lineTo(58, 48);
    ctx.stroke();

    return extractSpriteData(c);
  }

  function drawBrazierProp(colorName) {
    var c = createSpriteCanvas();
    var ctx = c.getContext('2d');
    var main = colorName === 'magenta' ? '#ff3cac' : (colorName === 'amber' ? '#ffb830' : '#3df4ff');
    var soft = colorName === 'magenta' ? 'rgba(255,60,172,0.5)' : (colorName === 'amber' ? 'rgba(255,184,48,0.5)' : 'rgba(61,244,255,0.5)');

    // Crystal flame glow at top
    var aura = ctx.createRadialGradient(32, 22, 1, 32, 22, 18);
    aura.addColorStop(0, '#ffffff');
    aura.addColorStop(0.3, main);
    aura.addColorStop(0.7, soft);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 64, 48);

    // Tall slender obsidian pylon base
    ctx.fillStyle = '#181a2c';
    ctx.strokeStyle = main;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(27, 32); ctx.lineTo(37, 32);
    ctx.lineTo(40, 62); ctx.lineTo(24, 62);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Bowl rim
    ctx.fillStyle = '#2b2438';
    ctx.fillRect(23, 28, 18, 5);
    ctx.strokeRect(23, 28, 18, 5);

    // Floating crystal diamond
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(32, 11); ctx.lineTo(38, 20); ctx.lineTo(32, 27); ctx.lineTo(26, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(32, 14); ctx.lineTo(35, 20); ctx.lineTo(32, 24); ctx.lineTo(29, 20);
    ctx.closePath();
    ctx.fill();

    return extractSpriteData(c);
  }

  function drawPickupSprite(kind) {
    var c = createSpriteCanvas();
    var ctx = c.getContext('2d');
    var col = kind === 'med' ? '#38f29e' : (kind === 'shield' ? '#3df4ff' : '#ffe066');
    var aura = ctx.createRadialGradient(32, 32, 3, 32, 32, 27);
    aura.addColorStop(0, '#ffffff');
    aura.addColorStop(0.35, col);
    aura.addColorStop(0.75, kind === 'med' ? 'rgba(56,242,158,0.2)' : (kind === 'shield' ? 'rgba(61,244,255,0.2)' : 'rgba(255,224,102,0.25)'));
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 64, 64);

    // Outer orbiting ring
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(32, 32, 18, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#0c1220';
    ctx.beginPath(); ctx.arc(32, 32, 14, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = col;
    if (kind === 'med') {
      ctx.fillRect(28, 22, 8, 20);
      ctx.fillRect(22, 28, 20, 8);
    } else if (kind === 'shield') {
      ctx.beginPath();
      ctx.moveTo(32, 20); ctx.lineTo(43, 25); ctx.lineTo(40, 38);
      ctx.lineTo(32, 44); ctx.lineTo(24, 38); ctx.lineTo(21, 25);
      ctx.closePath();
      ctx.fill();
    } else {
      // Lightning bolt
      ctx.beginPath();
      ctx.moveTo(35, 18); ctx.lineTo(24, 33); ctx.lineTo(32, 33);
      ctx.lineTo(29, 46); ctx.lineTo(40, 30); ctx.lineTo(32, 30);
      ctx.closePath();
      ctx.fill();
    }
    return extractSpriteData(c);
  }

  function buildSprites() {
    return {
      drone0: drawDroneSprite(0, false),
      drone1: drawDroneSprite(1, false),
      training_drone0: drawDroneSprite(0, true),
      training_drone1: drawDroneSprite(1, true),
      training_target: drawTrainingTargetSprite(),
      sentinel: drawSentinelSprite(false),
      sentinel_tel: drawSentinelSprite(true),
      juggernaut: drawJuggernautSprite(false),
      juggernaut_tel: drawJuggernautSprite(true),
      brazier_cyan: drawBrazierProp('cyan'),
      brazier_magenta: drawBrazierProp('magenta'),
      brazier_amber: drawBrazierProp('amber'),
      pickup_med: drawPickupSprite('med'),
      pickup_shield: drawPickupSprite('shield'),
      pickup_overcharge: drawPickupSprite('overcharge'),
      proj_pulse: makeGlowOrb('#ffffff', '#b39dff', 'rgba(92,120,255,0.45)', 22),
      proj_magenta: makeGlowOrb('#ffffff', '#ff4dbf', 'rgba(255,30,140,0.45)', 24),
      proj_amber: makeGlowOrb('#ffffff', '#ffc13b', 'rgba(255,100,0,0.5)', 26),
      proj_crimson: makeGlowOrb('#ffffff', '#ff3b5c', 'rgba(255,20,60,0.6)', 30)
    };
  }

  /* ------------------------------------------------------------------------
   * PROCEDURAL WEB AUDIO ENGINE (Layered Retro-Modern Synth + Spatial Feel)
   * ------------------------------------------------------------------------ */
  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = safeStorageGet(STORAGE_MUTED, '0') === '1';
  }

  SoundEngine.prototype.unlock = function () {
    try {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        var comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 6;
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);

        // Reusable 1s white noise buffer
        var sr = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, sr, sr);
        var data = this.noiseBuf.getChannelData(0);
        for (var i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    } catch (e) {
      // Audio unavailable
    }
  };

  SoundEngine.prototype.setMuted = function (m) {
    this.muted = !!m;
    safeStorageSet(STORAGE_MUTED, this.muted ? '1' : '0');
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  };

  SoundEngine.prototype._connect = function (node, pan) {
    if (!this.ctx || !this.master) return;
    if (pan !== undefined && typeof this.ctx.createStereoPanner === 'function') {
      var p = this.ctx.createStereoPanner();
      p.pan.value = Core.clamp(pan, -0.85, 0.85);
      node.connect(p);
      p.connect(this.master);
    } else {
      node.connect(this.master);
    }
  };

  SoundEngine.prototype._osc = function (type, f0, f1, dur, vol, delay, pan) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var t = this.ctx.currentTime + (delay || 0);
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, f0), t);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    }
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    this._connect(g, pan);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  SoundEngine.prototype._noise = function (dur, vol, filterType, freq0, freq1, delay, pan) {
    if (this.muted || !this.ctx || !this.noiseBuf || this.ctx.state !== 'running') return;
    var t = this.ctx.currentTime + (delay || 0);
    var src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    var flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq0, t);
    if (freq1 && freq1 !== freq0) {
      flt.frequency.exponentialRampToValueAtTime(freq1, t + dur);
    }
    flt.Q.value = 1.4;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    this._connect(g, pan);
    src.start(t);
    src.stop(t + dur + 0.02);
  };

  SoundEngine.prototype.playRailShot = function () {
    this._osc('sawtooth', 190, 48, 0.19, 0.44);
    this._osc('triangle', 1240, 290, 0.16, 0.24);
    this._osc('sine', 2100, 920, 0.12, 0.16);
    this._noise(0.11, 0.36, 'highpass', 1100, 340);
  };

  SoundEngine.prototype.playShotgun = function () {
    this._osc('sawtooth', 140, 34, 0.28, 0.52);
    this._osc('square', 95, 28, 0.24, 0.26);
    this._noise(0.24, 0.55, 'lowpass', 1650, 220);
    // Mechanical pump clack
    this._noise(0.055, 0.2, 'bandpass', 1800, 900, 0.22);
    this._osc('triangle', 420, 210, 0.05, 0.14, 0.24);
  };

  SoundEngine.prototype.playPulseShot = function () {
    var jitter = 0.94 + Math.random() * 0.12;
    this._osc('sawtooth', 620 * jitter, 145 * jitter, 0.095, 0.24);
    this._osc('sine', 210 * jitter, 72, 0.08, 0.2);
    this._noise(0.045, 0.16, 'bandpass', 2200, 800);
  };

  SoundEngine.prototype.playReload = function () {
    this._osc('square', 520, 740, 0.05, 0.12, 0.0);
    this._noise(0.04, 0.12, 'highpass', 2400, 1800, 0.08);
    this._osc('triangle', 680, 1020, 0.07, 0.16, 0.18);
  };

  SoundEngine.prototype.playWeaponSwap = function () {
    this._osc('triangle', 360, 620, 0.06, 0.15);
    this._noise(0.03, 0.1, 'bandpass', 2000, 1400, 0.02);
  };

  SoundEngine.prototype.playDryFire = function () {
    this._osc('square', 220, 160, 0.04, 0.14);
  };

  SoundEngine.prototype.playDash = function () {
    this._noise(0.22, 0.36, 'bandpass', 500, 2400);
    this._osc('sine', 160, 58, 0.2, 0.26);
  };

  SoundEngine.prototype.playHit = function (crit) {
    if (crit) {
      this._osc('sine', 1480, 1760, 0.14, 0.24);
      this._osc('triangle', 2220, 2640, 0.18, 0.18, 0.02);
    } else {
      this._osc('triangle', 1050, 640, 0.055, 0.16);
    }
  };

  SoundEngine.prototype.playKill = function (pan, distScale) {
    var v = Core.clamp(distScale === undefined ? 1 : distScale, 0.35, 1.0);
    this._osc('sawtooth', 160, 36, 0.26, 0.38 * v, 0, pan);
    this._noise(0.28, 0.42 * v, 'bandpass', 1400, 240, 0, pan);
    this._osc('sine', 880, 420, 0.16, 0.22 * v, 0.04, pan);
  };

  SoundEngine.prototype.playEnemyTelegraph = function (pan, distScale) {
    var v = Core.clamp(distScale === undefined ? 0.5 : distScale, 0.12, 0.75);
    this._osc('sine', 340, 820, 0.26, 0.15 * v, 0, pan);
  };

  SoundEngine.prototype.playEnemyShot = function (pan, distScale) {
    var v = Core.clamp(distScale === undefined ? 0.6 : distScale, 0.14, 0.85);
    this._osc('sawtooth', 390, 120, 0.16, 0.22 * v, 0, pan);
  };

  SoundEngine.prototype.playPlayerDamage = function (shieldOnly) {
    if (shieldOnly) {
      this._osc('triangle', 480, 180, 0.14, 0.32);
      this._noise(0.11, 0.25, 'highpass', 1400, 500);
    } else {
      this._osc('sawtooth', 120, 36, 0.26, 0.48);
      this._noise(0.18, 0.38, 'lowpass', 700, 180);
    }
  };

  SoundEngine.prototype.playPickup = function (kind) {
    var notes = kind === 'overcharge' ? [523, 659, 784, 1046] : (kind === 'shield' ? [440, 587, 880] : [392, 523, 659]);
    for (var i = 0; i < notes.length; i++) {
      this._osc('triangle', notes[i], notes[i] * 1.03, 0.16, 0.2, i * 0.055);
    }
  };

  SoundEngine.prototype.playWaveHorn = function () {
    this._osc('sawtooth', 110, 110, 0.9, 0.2);
    this._osc('sawtooth', 165, 165, 0.9, 0.18, 0.04);
    this._osc('triangle', 220, 218, 0.95, 0.16, 0.08);
    this._noise(0.75, 0.12, 'lowpass', 650, 220, 0.05);
  };

  SoundEngine.prototype.playTutorialStep = function () {
    this._osc('triangle', 587, 587, 0.12, 0.2, 0);
    this._osc('triangle', 880, 900, 0.22, 0.24, 0.08);
  };

  /* ------------------------------------------------------------------------
   * GAME STATE & DOM REFERENCES
   * ------------------------------------------------------------------------ */
  var canvas = document.getElementById('game-canvas');
  var ctx = canvas.getContext('2d');
  var radarCanvas = document.getElementById('radar-canvas');
  var radarCtx = radarCanvas.getContext('2d');

  // Offscreen crisp 480x270 raycast buffer
  var bufCanvas = document.createElement('canvas');
  bufCanvas.width = RW;
  bufCanvas.height = RH;
  var bufCtx = bufCanvas.getContext('2d');
  var imgData = bufCtx.createImageData(RW, RH);
  var pixels32 = new Uint32Array(imgData.data.buffer);
  var zBuffer = new Float32Array(RW);

  var textures = buildTextures();
  var sprites = buildSprites();
  var sound = new SoundEngine();

  var dom = {
    vignette: document.getElementById('screen-vignette'),
    hud: document.getElementById('hud'),
    score: document.getElementById('hud-score'),
    wave: document.getElementById('hud-wave'),
    enemies: document.getElementById('hud-enemies'),
    comboWrap: document.getElementById('hud-combo-wrap'),
    combo: document.getElementById('hud-combo'),
    comboBar: document.getElementById('hud-combo-bar'),
    tutBanner: document.getElementById('tutorial-banner'),
    tutText: document.getElementById('tut-text'),
    tutProgress: document.getElementById('tut-progress'),
    tutPips: document.querySelectorAll('.tut-pip'),
    centerBanner: document.getElementById('center-banner'),
    bannerKicker: document.getElementById('banner-kicker'),
    bannerTitle: document.getElementById('banner-title'),
    barShield: document.getElementById('bar-shield-fill'),
    valShield: document.getElementById('val-shield'),
    barHp: document.getElementById('bar-hp-fill'),
    valHp: document.getElementById('val-hp'),
    barDash: document.getElementById('bar-dash-fill'),
    valDash: document.getElementById('val-dash'),
    overchargeBadge: document.getElementById('overcharge-badge'),
    overchargeTimer: document.getElementById('overcharge-timer'),
    lockHint: document.getElementById('lock-hint'),
    weaponName: document.getElementById('weapon-name'),
    ammoCur: document.getElementById('ammo-cur'),
    ammoMax: document.getElementById('ammo-max'),
    reloadHint: document.getElementById('reload-hint'),
    weaponSlots: document.querySelectorAll('.w-slot'),
    titleOverlay: document.getElementById('title-overlay'),
    pauseOverlay: document.getElementById('pause-overlay'),
    goOverlay: document.getElementById('gameover-overlay'),
    titleBestScore: document.getElementById('title-best-score'),
    titleBestWave: document.getElementById('title-best-wave'),
    goScore: document.getElementById('go-score'),
    goWave: document.getElementById('go-wave'),
    goKills: document.getElementById('go-kills'),
    goBest: document.getElementById('go-best'),
    goNewBest: document.getElementById('go-new-best'),
    btnPlay: document.getElementById('btn-play'),
    btnTitleTut: document.getElementById('btn-title-tutorial'),
    btnHudTut: document.getElementById('btn-hud-tutorial'),
    btnHudMute: document.getElementById('btn-hud-mute'),
    btnHudPause: document.getElementById('btn-hud-pause'),
    btnSkipTut: document.getElementById('btn-skip-tutorial'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseTut: document.getElementById('btn-pause-tutorial'),
    btnPauseMute: document.getElementById('btn-pause-mute'),
    btnRetry: document.getElementById('btn-retry'),
    btnGoTut: document.getElementById('btn-go-tutorial')
  };

  var state = {
    mode: 'title', // title | playing | paused | gameover
    time: 0,
    score: 0,
    kills: 0,
    bestScore: parseInt(safeStorageGet(STORAGE_BEST_SCORE, '0'), 10) || 0,
    bestWave: parseInt(safeStorageGet(STORAGE_BEST_WAVE, '0'), 10) || 0,
    tutorialDone: safeStorageGet(STORAGE_TUT_DONE, '0') === '1',

    wave: 0, // 0 = tutorial training range
    waveQueue: [],
    waveSpawnTimer: 0,
    waveClearTimer: 0,
    waveTransitionPending: false,
    waveTransitionSilent: false,

    combo: 1,
    comboTimer: 0,

    // Tutorial state
    tutStep: 0, // 0 = inactive, 1..3 = active step
    tutTurned: 0,
    tutKills: 0,
    tutSwitched: false,
    tutDashed: false,
    tutFinishTimer: 0,

    // Banner popup
    bannerTimer: 0,

    // Player
    player: {
      x: Core.PLAYER_SPAWN.x,
      y: Core.PLAYER_SPAWN.y,
      vx: 0,
      vy: 0,
      angle: Core.PLAYER_SPAWN.angle,
      radius: Core.PLAYER_SPAWN.radius,
      hp: 100,
      maxHp: 100,
      shield: 50,
      maxShield: 50,
      timeSinceHit: 99,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 0,
      dashDirY: 0,
      invulnTimer: 0,
      bobPhase: 0,
      bobAmount: 0,
      strafeRoll: 0,
      overchargeTimer: 0,
      fovKick: 0,
      shake: 0,
      turnVel: 0,
      weaponIdx: 0,
      ammo: [6, 5, 24],
      fireCooldown: 0,
      reloadTimer: 0,
      reloadDuration: 1.0,
      recoilKick: 0,
      swapDip: 0,
      muzzleTimer: 0,
      muzzleColor: '#3df4ff',
      muzzleWeapon: 0,
      pumpAnim: 0
    },

    // Feedback
    hitmarkerTimer: 0,
    hitmarkerKind: 'hit', // hit | crit | kill
    damageArcs: [], // { angle, timer, maxTimer, shield }
    damageFlash: 0,
    killFlash: 0,

    // Entities
    enemies: [],
    projectiles: [],
    pickups: [],
    particles: [], // 3D billboard gibs & sparks
    tracers: [], // Crisp vector hitscan rail/shotgun lines
    popups: [], // 3D-projected floating dmg/crit/pickup text
    nextEnemyId: 1
  };

  // Input tracking
  var keys = {};
  var mouseDown = false;
  var dragLooking = false;
  var lastMouseX = 0;
  var isPointerLocked = false;
  var pointerLockBlocked = false;
  var viewportRect = { x: 0, y: 0, w: 1280, h: 720, cw: 1280, ch: 720, dpr: 1 };

  function updateTitleBestUI() {
    dom.titleBestScore.textContent = state.bestScore.toLocaleString();
    dom.titleBestWave.textContent = state.bestWave;
  }

  function updateMuteUI() {
    dom.btnHudMute.textContent = sound.muted ? 'SFX OFF' : 'SFX ON';
    dom.btnPauseMute.textContent = sound.muted ? 'Audio: OFF' : 'Audio: ON';
  }

  function showBanner(kicker, title, duration) {
    dom.bannerKicker.textContent = kicker;
    dom.bannerTitle.textContent = title;
    dom.centerBanner.classList.remove('hidden');
    // Restart animation cleanly
    dom.centerBanner.style.animation = 'none';
    void dom.centerBanner.offsetWidth;
    dom.centerBanner.style.animation = '';
    state.bannerTimer = duration || 2.0;
  }

  function tryRequestPointerLock() {
    if (pointerLockBlocked || isPointerLocked) return;
    if (!canvas.requestPointerLock) {
      pointerLockBlocked = true;
      return;
    }
    try {
      var res = canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(function () {
          pointerLockBlocked = true;
        });
      }
    } catch (e) {
      pointerLockBlocked = true;
    }
  }

  function releasePointerLock() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch (e) {}
  }

  /* ------------------------------------------------------------------------
   * GAME LIFECYCLE & TUTORIAL FLOW
   * ------------------------------------------------------------------------ */
  function resetPlayerAndWorld() {
    var p = state.player;
    p.x = Core.PLAYER_SPAWN.x;
    p.y = Core.PLAYER_SPAWN.y;
    p.vx = 0; p.vy = 0;
    p.angle = Core.PLAYER_SPAWN.angle;
    p.hp = p.maxHp;
    p.shield = p.maxShield;
    p.timeSinceHit = 99;
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.invulnTimer = 0;
    p.bobPhase = 0;
    p.bobAmount = 0;
    p.strafeRoll = 0;
    p.overchargeTimer = 0;
    p.fovKick = 0;
    p.shake = 0;
    p.turnVel = 0;
    p.weaponIdx = 0;
    p.ammo = [Core.WEAPONS[0].magSize, Core.WEAPONS[1].magSize, Core.WEAPONS[2].magSize];
    p.fireCooldown = 0;
    p.reloadTimer = 0;
    p.recoilKick = 0;
    p.swapDip = 0.25;
    p.muzzleTimer = 0;
    p.pumpAnim = 0;

    state.score = 0;
    state.kills = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.enemies = [];
    state.projectiles = [];
    state.pickups = [];
    state.particles = [];
    state.tracers = [];
    state.popups = [];
    state.damageArcs = [];
    state.damageFlash = 0;
    state.killFlash = 0;
    state.hitmarkerTimer = 0;
    state.waveQueue = [];
    state.waveSpawnTimer = 0;
    state.waveClearTimer = 0;
    state.waveTransitionPending = false;
    state.tutFinishTimer = 0;
  }

  function startTutorial() {
    sound.unlock();
    resetPlayerAndWorld();
    state.mode = 'playing';
    state.wave = 0;
    state.tutStep = 1;
    state.tutTurned = 0;
    state.tutKills = 0;
    state.tutSwitched = false;
    state.tutDashed = false;
    state.tutFinishTimer = 0;

    // Spawn the glowing Cyan Training Target slightly right of north so looking finds it naturally
    spawnEnemy('training_target', 12.6, 12.2);

    updateTutorialUI();
    showOverlays('playing');
    showBanner('WAVE 0', 'TRAINING RANGE', 1.6);
    tryRequestPointerLock();
  }

  function startArenaWave1() {
    sound.unlock();
    resetPlayerAndWorld();
    state.mode = 'playing';
    state.tutStep = 0;
    dom.tutBanner.classList.add('hidden');
    showOverlays('playing');
    beginWave(1, true);
    tryRequestPointerLock();
  }

  function transitionTutorialToWave1() {
    state.tutorialDone = true;
    safeStorageSet(STORAGE_TUT_DONE, '1');
    state.tutStep = 0;
    state.tutFinishTimer = 0;
    dom.tutBanner.classList.add('hidden');
    // Heal player & refill ammo cleanly
    var p = state.player;
    p.hp = p.maxHp;
    p.shield = p.maxShield;
    p.ammo = [Core.WEAPONS[0].magSize, Core.WEAPONS[1].magSize, Core.WEAPONS[2].magSize];
    p.reloadTimer = 0;
    state.enemies = [];
    state.projectiles = [];
    state.waveTransitionPending = true;
    state.waveClearTimer = 1.65;
    state.waveTransitionSilent = true;
    showBanner('WEAPONS HOT', 'WAVE 1 INCOMING', 1.75);
    sound.playWaveHorn();
  }

  function skipTutorial() {
    if (state.tutStep === 0 && state.wave > 0) return;
    sound.unlock();
    transitionTutorialToWave1();
    tryRequestPointerLock();
  }

  function beginWave(waveNum, announceWeaponsHot, silent) {
    state.wave = waveNum;
    state.waveQueue = Core.computeWaveComposition(waveNum);
    state.waveSpawnTimer = 0.25;
    state.waveClearTimer = 0;
    state.waveTransitionPending = false;
    state.waveTransitionSilent = false;

    // Bonus heal on wave advance (after Wave 1)
    if (waveNum > 1) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 15);
      state.player.shield = Math.min(state.player.maxShield, state.player.shield + 15);
    }

    // Spawn 2 tactical arena pickups far from player
    if (state.pickups.length < 3) {
      spawnArenaPickup(waveNum % 2 === 0 ? 'overcharge' : 'shield');
      spawnArenaPickup('med');
    }

    // Immediately drop opening enemies for punchy start
    var burst = Math.min(3, state.waveQueue.length);
    for (var i = 0; i < burst; i++) {
      spawnFromWaveQueue();
    }

    if (!silent) {
      if (announceWeaponsHot) {
        showBanner('WEAPONS HOT', 'WAVE ' + waveNum + ' INCOMING', 2.0);
      } else {
        showBanner('CATACOMBS STIR', 'WAVE ' + waveNum, 1.9);
      }
      sound.playWaveHorn();
    }
  }

  function showOverlays(mode) {
    dom.titleOverlay.classList.toggle('hidden', mode !== 'title');
    dom.pauseOverlay.classList.toggle('hidden', mode !== 'paused');
    dom.goOverlay.classList.toggle('hidden', mode !== 'gameover');
    dom.hud.classList.toggle('hidden', mode === 'title');
    dom.tutBanner.classList.toggle('hidden', !(mode === 'playing' && state.tutStep > 0));
  }

  function pauseGame() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    keys = {};
    mouseDown = false;
    dragLooking = false;
    releasePointerLock();
    showOverlays('paused');
  }

  function resumeGame() {
    if (state.mode !== 'paused') return;
    sound.unlock();
    state.mode = 'playing';
    showOverlays('playing');
    tryRequestPointerLock();
  }

  function triggerGameOver() {
    state.mode = 'gameover';
    keys = {};
    mouseDown = false;
    dragLooking = false;
    releasePointerLock();

    var newBest = false;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      safeStorageSet(STORAGE_BEST_SCORE, state.bestScore);
      newBest = true;
    }
    if (state.wave > state.bestWave) {
      state.bestWave = state.wave;
      safeStorageSet(STORAGE_BEST_WAVE, state.bestWave);
    }
    updateTitleBestUI();

    dom.goScore.textContent = state.score.toLocaleString();
    dom.goWave.textContent = state.wave;
    dom.goKills.textContent = state.kills;
    dom.goBest.textContent = state.bestScore.toLocaleString();
    dom.goNewBest.classList.toggle('hidden', !newBest);
    showOverlays('gameover');
  }

  function updateTutorialUI() {
    if (state.tutStep <= 0) {
      dom.tutBanner.classList.add('hidden');
      return;
    }
    dom.tutBanner.classList.remove('hidden');
    for (var i = 0; i < dom.tutPips.length; i++) {
      var pip = dom.tutPips[i];
      var s = i + 1;
      pip.classList.toggle('active', s === state.tutStep);
      pip.classList.toggle('done', s < state.tutStep);
    }

    if (state.tutStep === 1) {
      dom.tutText.textContent = 'Click to lock mouse (or use ←/→) and look at the glowing Cyan Target.';
      dom.tutProgress.textContent = 'AIM AT THE GLOWING RING';
    } else if (state.tutStep === 2) {
      dom.tutText.textContent = 'Press LEFT-CLICK (or F) to shatter 3 Training Drones!';
      dom.tutProgress.textContent = 'DRONES SHATTERED: ' + state.tutKills + ' / 3';
    } else if (state.tutStep === 3) {
      dom.tutText.textContent = 'Press 2 (Plasma Shotgun) or 3 (Pulse Rifle) and hit SHIFT to Dash!';
      dom.tutProgress.textContent =
        (state.tutSwitched ? '☑ WEAPON SWITCHED' : '☐ SWITCH (2 OR 3)') +
        '   ' +
        (state.tutDashed ? '☑ DASHED' : '☐ DASH (SHIFT)');
    }
  }

  /* ------------------------------------------------------------------------
   * ENTITY SPAWNING
   * ------------------------------------------------------------------------ */
  function spawnEnemy(kind, x, y) {
    var def = Core.ENEMY_TYPES[kind];
    var waveScale = state.wave > 1 ? 1 + (state.wave - 1) * 0.08 : 1;
    var e = {
      id: state.nextEnemyId++,
      kind: kind,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      hp: def.passive ? def.hp : Math.round(def.hp * waveScale),
      maxHp: def.passive ? def.hp : Math.round(def.hp * waveScale),
      radius: def.radius,
      speed: def.speed,
      hitFlash: 0,
      spawnGlow: 0.75,
      bobSeed: Math.random() * Math.PI * 2,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.5 + Math.random() * 2.0,
      fireCooldown: def.passive ? 999 : (def.fireCooldown[0] + Math.random() * (def.fireCooldown[1] - def.fireCooldown[0])),
      telegraphTimer: 0,
      dead: false
    };
    state.enemies.push(e);
    spawnBurstParticles(x, y, 0, def.primaryColor, 8, 2.2);
    return e;
  }

  function pickBestSpawnPoint() {
    var pts = Core.ENEMY_SPAWN_POINTS;
    var best = pts[Math.floor(Math.random() * pts.length)];
    var bestScore = -1;
    for (var i = 0; i < 6; i++) {
      var sp = pts[Math.floor(Math.random() * pts.length)];
      var dPlayer = Math.hypot(sp.x - state.player.x, sp.y - state.player.y);
      var minEnemy = 99;
      for (var j = 0; j < state.enemies.length; j++) {
        var de = Math.hypot(sp.x - state.enemies[j].x, sp.y - state.enemies[j].y);
        if (de < minEnemy) minEnemy = de;
      }
      var score = Math.min(dPlayer, 11) + Math.min(minEnemy, 4) * 2 + Math.random() * 1.5;
      if (dPlayer < 4.5) score -= 12;
      if (score > bestScore) {
        bestScore = score;
        best = sp;
      }
    }
    return best;
  }

  function spawnFromWaveQueue() {
    if (state.waveQueue.length === 0) return;
    var kind = state.waveQueue.shift();
    var sp = pickBestSpawnPoint();
    spawnEnemy(kind, sp.x + (Math.random() - 0.5) * 0.4, sp.y + (Math.random() - 0.5) * 0.4);
  }

  function spawnPickup(kind, x, y) {
    state.pickups.push({
      kind: kind,
      x: x,
      y: y,
      life: 24.0,
      seed: Math.random() * Math.PI * 2
    });
  }

  function spawnArenaPickup(kind) {
    var pts = Core.PICKUP_SPAWN_POINTS;
    var best = pts[Math.floor(Math.random() * pts.length)];
    var bestDist = -1;
    for (var i = 0; i < 4; i++) {
      var sp = pts[Math.floor(Math.random() * pts.length)];
      var d = Math.hypot(sp.x - state.player.x, sp.y - state.player.y);
      if (d > bestDist) {
        bestDist = d;
        best = sp;
      }
    }
    spawnPickup(kind, best.x, best.y);
  }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    return {
      r: parseInt(h.substring(0, 2), 16) || 255,
      g: parseInt(h.substring(2, 4), 16) || 255,
      b: parseInt(h.substring(4, 6), 16) || 255
    };
  }

  function spawnBurstParticles(x, y, z, hexColor, count, speed) {
    var rgb = hexToRgb(hexColor);
    for (var i = 0; i < count; i++) {
      if (state.particles.length > 180) state.particles.shift();
      var ang = Math.random() * Math.PI * 2;
      var sp = (0.4 + Math.random() * 0.9) * speed;
      state.particles.push({
        x: x,
        y: y,
        z: z + (Math.random() - 0.5) * 0.25,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        vz: (Math.random() - 0.1) * 1.9,
        size: 0.06 + Math.random() * 0.09,
        r: rgb.r, g: rgb.g, b: rgb.b,
        life: 0.28 + Math.random() * 0.42,
        maxLife: 0.7
      });
    }
  }

  function addPopup(x, y, z, text, color) {
    if (state.popups.length > 24) state.popups.shift();
    state.popups.push({
      x: x,
      y: y,
      z: z,
      text: text,
      color: color,
      life: 0.72,
      maxLife: 0.72
    });
  }

  /* ------------------------------------------------------------------------
   * COMBAT, WEAPONS & DAMAGE
   * ------------------------------------------------------------------------ */
  function selectWeapon(idx) {
    var target = Core.clamp(idx, 0, Core.WEAPONS.length - 1);
    var p = state.player;
    if (target === p.weaponIdx) return;
    p.weaponIdx = target;
    p.reloadTimer = 0;
    p.swapDip = 0.85;
    p.fireCooldown = Math.max(p.fireCooldown, 0.16);
    sound.playWeaponSwap();
    if (state.tutStep === 3 && (target === 1 || target === 2)) {
      state.tutSwitched = true;
      updateTutorialUI();
      checkTutStep3Complete();
    }
  }

  function triggerReload() {
    var p = state.player;
    var w = Core.WEAPONS[p.weaponIdx];
    if (p.overchargeTimer > 0) return;
    if (p.reloadTimer > 0) return;
    if (p.ammo[p.weaponIdx] >= w.magSize) return;
    p.reloadTimer = w.reloadTime;
    p.reloadDuration = w.reloadTime;
    sound.playReload();
  }

  function triggerDash() {
    var p = state.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;
    var fwdX = Math.cos(p.angle);
    var fwdY = Math.sin(p.angle);
    var rightX = -fwdY;
    var rightY = fwdX;
    var mx = 0, my = 0;
    if (keys.KeyW || keys.ArrowUp) { mx += fwdX; my += fwdY; }
    if (keys.KeyS || keys.ArrowDown) { mx -= fwdX; my -= fwdY; }
    if (keys.KeyD) { mx += rightX; my += rightY; }
    if (keys.KeyA) { mx -= rightX; my -= rightY; }
    var mag = Math.hypot(mx, my);
    if (mag < 0.01) { mx = fwdX; my = fwdY; } else { mx /= mag; my /= mag; }

    p.dashDirX = mx;
    p.dashDirY = my;
    p.dashTimer = 0.17;
    p.dashCooldown = 1.3;
    p.invulnTimer = 0.2;
    p.fovKick = Math.max(p.fovKick, 0.145);
    sound.playDash();

    if (state.tutStep === 3) {
      state.tutDashed = true;
      updateTutorialUI();
      checkTutStep3Complete();
    }
  }

  function checkTutStep3Complete() {
    if (state.tutStep === 3 && state.tutSwitched && state.tutDashed && state.tutFinishTimer === 0) {
      sound.playTutorialStep();
      state.tutFinishTimer = 0.45;
    }
  }

  function triggerFire() {
    var p = state.player;
    var w = Core.WEAPONS[p.weaponIdx];
    if (p.fireCooldown > 0 || p.reloadTimer > 0) return;

    var overcharged = p.overchargeTimer > 0;
    if (!overcharged && p.ammo[p.weaponIdx] <= 0) {
      triggerReload();
      sound.playDryFire();
      return;
    }

    if (!overcharged) p.ammo[p.weaponIdx]--;
    var rateMult = overcharged ? 0.68 : 1.0;
    p.fireCooldown = w.fireRate * rateMult;
    p.recoilKick = Math.min(1.8, p.recoilKick + w.recoil);
    p.shake = Math.min(0.85, p.shake + w.shake);
    p.fovKick = Math.min(0.2, p.fovKick + w.fovPunch);
    p.muzzleTimer = w.id === 'shotgun' ? 0.11 : (w.id === 'rail' ? 0.085 : 0.06);
    p.muzzleColor = overcharged ? '#ffe066' : w.color;
    p.muzzleWeapon = p.weaponIdx;
    if (w.id === 'shotgun') p.pumpAnim = 1.0;

    if (w.id === 'rail') sound.playRailShot();
    else if (w.id === 'shotgun') sound.playShotgun();
    else sound.playPulseShot();

    // Small movement recoil kickback
    var backX = -Math.cos(p.angle);
    var backY = -Math.sin(p.angle);
    if (w.id === 'shotgun') {
      p.vx += backX * 2.1;
      p.vy += backY * 2.1;
    }

    if (w.mode === 'hitscan') {
      var anyCrit = false;
      var anyKill = false;
      var anyHit = false;
      var hitTallies = {};

      for (var i = 0; i < w.pellets; i++) {
        var spread = (Math.random() - 0.5) * w.spread;
        if (w.pellets > 1) {
          // Balanced shotgun fan + jitter
          spread = ((i / (w.pellets - 1)) - 0.5) * w.spread * 1.1 + (Math.random() - 0.5) * 0.04;
        }
        var res = Core.computeHitscanShot(p, p.angle, w, state.enemies, spread);
        // Push crisp 3D tracer line mapped from muzzle to hit point
        state.tracers.push({
          x1: p.x + Math.cos(p.angle) * 0.4,
          y1: p.y + Math.sin(p.angle) * 0.4,
          x2: res.hitX,
          y2: res.hitY,
          z2: (Math.random() - 0.5) * (w.id === 'shotgun' ? 0.14 : 0.02),
          color: overcharged ? '#ffe066' : w.color,
          core: '#ffffff',
          width: w.tracerWidth,
          life: w.id === 'rail' ? 0.17 : 0.11,
          maxLife: w.id === 'rail' ? 0.17 : 0.11
        });

        if (res.enemy) {
          anyHit = true;
          if (res.crit) anyCrit = true;
          if (!hitTallies[res.enemy.id]) {
            hitTallies[res.enemy.id] = { enemy: res.enemy, total: 0, crit: false, dirX: res.dirX, dirY: res.dirY };
          }
          hitTallies[res.enemy.id].total += res.damage;
          if (res.crit) hitTallies[res.enemy.id].crit = true;
          spawnBurstParticles(res.hitX, res.hitY, 0.02, res.crit ? '#ffe066' : w.color, res.crit ? 6 : 3, 2.8);
        } else if (res.type === 'wall') {
          spawnBurstParticles(res.hitX, res.hitY, 0, overcharged ? '#ffe066' : w.color, w.id === 'rail' ? 7 : 3, 2.2);
        }
      }

      // Apply aggregated hitscan damage (clean floating popup for Shotgun!)
      for (var eid in hitTallies) {
        if (!Object.prototype.hasOwnProperty.call(hitTallies, eid)) continue;
        var t = hitTallies[eid];
        var killed = applyEnemyDamage(t.enemy, t.total, t.crit, t.dirX * w.knockback, t.dirY * w.knockback);
        if (killed) anyKill = true;
      }

      if (anyHit) {
        sound.playHit(anyCrit);
        setHitmarker(anyKill ? 'kill' : (anyCrit ? 'crit' : 'hit'));
      }
    } else {
      // Fast glowing neon Pulse Rifle bolt
      var spreadAngle = (Math.random() - 0.5) * w.spread;
      var ba = p.angle + spreadAngle;
      var bx = Math.cos(ba);
      var by = Math.sin(ba);
      state.projectiles.push({
        fromPlayer: true,
        kind: 'pulse',
        x: p.x + bx * 0.45,
        y: p.y + by * 0.45,
        vx: bx * w.boltSpeed,
        vy: by * w.boltSpeed,
        radius: w.boltRadius,
        damage: w.damage,
        critMult: w.critMult,
        knockback: w.knockback,
        life: 1.4,
        color: overcharged ? '#ffe066' : '#a88bff'
      });
    }

    // Auto-reload cleanly if mag emptied
    if (!overcharged && p.ammo[p.weaponIdx] <= 0) {
      p.reloadTimer = w.reloadTime;
      p.reloadDuration = w.reloadTime;
    }
  }

  function setHitmarker(kind) {
    state.hitmarkerKind = kind;
    state.hitmarkerTimer = kind === 'kill' ? 0.24 : 0.14;
  }

  function spatialAudioFor(wx, wy) {
    var dx = wx - state.player.x;
    var dy = wy - state.player.y;
    var dist = Math.hypot(dx, dy);
    if (dist < 0.01) return { pan: 0, atten: 1 };
    var rx = -Math.sin(state.player.angle);
    var ry = Math.cos(state.player.angle);
    var pan = (dx * rx + dy * ry) / dist;
    var atten = Core.clamp(1.15 - dist / 18, 0.12, 1.0);
    return { pan: pan, atten: atten };
  }

  function applyEnemyDamage(enemy, dmg, isCrit, kx, ky) {
    if (!enemy || enemy.dead) return false;
    var def = Core.ENEMY_TYPES[enemy.kind];
    if (enemy.kind === 'training_target') {
      spawnBurstParticles(enemy.x, enemy.y, 0.05, '#3df4ff', 6, 2.5);
      return false;
    }
    enemy.hp -= dmg;
    enemy.hitFlash = 0.085;
    enemy.vx += kx;
    enemy.vy += ky;

    addPopup(
      enemy.x + (Math.random() - 0.5) * 0.25,
      enemy.y + (Math.random() - 0.5) * 0.25,
      0.34,
      isCrit ? 'CRIT ' + dmg + '!' : String(dmg),
      isCrit ? '#ffe066' : '#ffffff'
    );

    if (enemy.hp <= 0) {
      enemy.dead = true;
      var sp = spatialAudioFor(enemy.x, enemy.y);
      sound.playKill(sp.pan, sp.atten);
      spawnBurstParticles(enemy.x, enemy.y, 0.05, def.primaryColor, 18, 4.4);
      spawnBurstParticles(enemy.x, enemy.y, 0.08, def.accentColor, 12, 3.6);
      state.killFlash = Math.min(0.45, state.killFlash + (enemy.kind === 'juggernaut' ? 0.34 : 0.18));
      state.player.shake = Math.min(0.8, state.player.shake + (enemy.kind === 'juggernaut' ? 0.36 : 0.12));

      // Combo & Score
      if (state.wave > 0) {
        state.kills++;
        state.combo = Math.min(6, state.comboTimer > 0 ? state.combo + 1 : 1);
        state.comboTimer = 4.2;
        var overBonus = state.player.overchargeTimer > 0 ? 1.25 : 1.0;
        var pts = Math.round(def.score * state.combo * overBonus);
        state.score += pts;
        addPopup(enemy.x, enemy.y, 0.52, '+' + pts, '#3df4ff');

        // Drops
        if (Math.random() < (def.dropChance || 0.2)) {
          var r = Math.random();
          var pk = enemy.kind === 'juggernaut'
            ? (r < 0.45 ? 'overcharge' : (r < 0.78 ? 'med' : 'shield'))
            : (r < 0.42 ? 'med' : (r < 0.82 ? 'shield' : 'overcharge'));
          spawnPickup(pk, enemy.x, enemy.y);
        }
      } else if (state.tutStep === 2 && enemy.kind === 'training_drone') {
        state.score += 50;
        state.tutKills++;
        updateTutorialUI();
        if (state.tutKills >= 3) {
          sound.playTutorialStep();
          state.tutStep = 3;
          updateTutorialUI();
        }
      }
      return true;
    }
    return false;
  }

  function applyPlayerDamage(dmg, srcX, srcY) {
    var p = state.player;
    if (p.invulnTimer > 0 || state.mode !== 'playing' || state.wave === 0) return;

    p.timeSinceHit = 0;
    var shieldBefore = p.shield;
    var absorbed = Math.min(p.shield, dmg);
    p.shield -= absorbed;
    var rem = dmg - absorbed;
    p.hp = Math.max(0, p.hp - rem);

    var shieldOnly = rem <= 0 && shieldBefore > 0;
    sound.playPlayerDamage(shieldOnly);
    p.shake = Math.min(0.85, p.shake + (shieldOnly ? 0.28 : 0.55));
    state.damageFlash = Math.min(0.75, state.damageFlash + (shieldOnly ? 0.25 : 0.52));

    // Directional damage arc relative to player facing
    var ang = Math.atan2(srcY - p.y, srcX - p.x);
    var rel = Core.normalizeAngle(ang - p.angle);
    state.damageArcs.push({
      relAngle: rel,
      timer: 0.7,
      maxTimer: 0.7,
      shield: shieldOnly
    });

    if (p.hp <= 0) {
      triggerGameOver();
    }
  }

  /* ------------------------------------------------------------------------
   * MAIN SIMULATION UPDATE
   * ------------------------------------------------------------------------ */
  function update(dt) {
    state.time += dt;

    if (state.mode === 'title') {
      // Gentle scenic cathedral orbit preview inside the open central sanctum
      var p = state.player;
      var t = state.time * 0.24;
      p.x = 10.5 + Math.cos(t) * 3.55;
      p.y = 10.5 + Math.sin(t) * 3.55;
      p.angle = Math.atan2(10.5 - p.y, 10.5 - p.x) + Math.sin(t * 1.4) * 0.24;
      p.bobAmount = 0.08;
      p.bobPhase = state.time * 2.2;
      if (state.enemies.length === 0) {
        spawnEnemy('juggernaut', 10.5, 10.5);
        spawnEnemy('sentinel', 9.0, 9.0);
        spawnEnemy('drone', 12.1, 9.3);
        spawnEnemy('drone', 9.4, 11.9);
      }
      for (var ti = 0; ti < state.enemies.length; ti++) {
        if (state.enemies[ti].spawnGlow > 0) state.enemies[ti].spawnGlow = Math.max(0, state.enemies[ti].spawnGlow - dt);
      }
      return;
    }

    if (state.mode !== 'playing') return;

    var p = state.player;

    // Banner timer
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) dom.centerBanner.classList.add('hidden');
    }

    // Combo decay
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    // Keyboard turn (smooth responsive fallback if Pointer Lock is unavailable/declined)
    var turnInput = 0;
    if (keys.ArrowLeft) turnInput -= 1;
    if (keys.ArrowRight) turnInput += 1;
    var targetTurnVel = turnInput * 2.45;
    p.turnVel += (targetTurnVel - p.turnVel) * Math.min(1, dt * 16);
    if (Math.abs(p.turnVel) > 0.001) {
      var dAng = p.turnVel * dt;
      p.angle = Core.normalizeAngle(p.angle + dAng);
      state.tutTurned += Math.abs(dAng);
    }

    // Movement vectors
    var fwdX = Math.cos(p.angle);
    var fwdY = Math.sin(p.angle);
    var rightX = -fwdY;
    var rightY = fwdX;
    var moveX = 0, moveY = 0;
    var strafeAxis = 0;
    if (keys.KeyW || keys.ArrowUp) { moveX += fwdX; moveY += fwdY; }
    if (keys.KeyS || keys.ArrowDown) { moveX -= fwdX; moveY -= fwdY; }
    if (keys.KeyD) { moveX += rightX; moveY += rightY; strafeAxis += 1; }
    if (keys.KeyA) { moveX -= rightX; moveY -= rightY; strafeAxis -= 1; }
    var mLen = Math.hypot(moveX, moveY);
    if (mLen > 0.001) { moveX /= mLen; moveY /= mLen; }

    var moveSpeed = p.overchargeTimer > 0 ? 7.0 : 6.1;
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * 17.5;
      p.vy = p.dashDirY * 17.5;
    } else {
      var accel = 15.0;
      p.vx += (moveX * moveSpeed - p.vx) * Math.min(1, accel * dt);
      p.vy += (moveY * moveSpeed - p.vy) * Math.min(1, accel * dt);
    }

    var resolved = Core.resolveCircleCollision(p.x + p.vx * dt, p.y + p.vy * dt, p.radius);
    p.x = resolved.x;
    p.y = resolved.y;

    var curSpeed = Math.hypot(p.vx, p.vy);
    p.bobAmount += (Core.clamp(curSpeed / 6.2, 0, 1) - p.bobAmount) * Math.min(1, dt * 10);
    if (p.bobAmount > 0.04 && p.dashTimer <= 0) {
      p.bobPhase += dt * (6.2 + curSpeed * 0.9);
    }
    p.strafeRoll += (strafeAxis * 0.045 - p.strafeRoll) * Math.min(1, dt * 10);

    // Cooldowns & timers
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.overchargeTimer > 0) p.overchargeTimer = Math.max(0, p.overchargeTimer - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (p.recoilKick > 0) p.recoilKick = Math.max(0, p.recoilKick - dt * 5.2);
    if (p.swapDip > 0) p.swapDip = Math.max(0, p.swapDip - dt * 3.8);
    if (p.muzzleTimer > 0) p.muzzleTimer = Math.max(0, p.muzzleTimer - dt);
    if (p.pumpAnim > 0) p.pumpAnim = Math.max(0, p.pumpAnim - dt * 2.4);
    if (p.fovKick > 0) p.fovKick = Math.max(0, p.fovKick - dt * 0.62);
    if (p.shake > 0) p.shake = Math.max(0, p.shake - dt * 2.8);
    if (state.hitmarkerTimer > 0) state.hitmarkerTimer = Math.max(0, state.hitmarkerTimer - dt);
    if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt * 1.9);
    if (state.killFlash > 0) state.killFlash = Math.max(0, state.killFlash - dt * 1.6);

    // Passive shield regen after 4.5s out of combat
    p.timeSinceHit += dt;
    if (p.timeSinceHit > 4.5 && p.shield < p.maxShield) {
      p.shield = Math.min(p.maxShield, p.shield + dt * 11);
    }

    // Reload timer
    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        p.ammo[p.weaponIdx] = Core.WEAPONS[p.weaponIdx].magSize;
      }
    }

    // Firing input
    if (mouseDown || keys.KeyF) {
      triggerFire();
    }

    // Tutorial logic
    updateTutorialLogic(dt);

    // Wave progression logic
    if (state.tutStep === 0) {
      if (state.waveTransitionPending) {
        state.waveClearTimer -= dt;
        if (state.waveClearTimer <= 0) {
          beginWave(state.wave + 1, false, !!state.waveTransitionSilent);
        }
      } else {
        if (state.waveQueue.length > 0 && state.enemies.length < 11) {
          state.waveSpawnTimer -= dt;
          if (state.waveSpawnTimer <= 0) {
            spawnFromWaveQueue();
            state.waveSpawnTimer = Math.max(0.75, 1.55 - state.wave * 0.08);
          }
        } else if (state.waveQueue.length === 0 && state.enemies.length === 0 && state.wave > 0) {
          state.waveTransitionPending = true;
          state.waveClearTimer = 2.2;
          showBanner('SANCTUM CLEARED', 'WAVE ' + (state.wave + 1) + ' INCOMING', 2.0);
        }
      }
    }

    updateEnemies(dt);
    updateProjectiles(dt);
    updatePickups(dt);
    updateParticlesAndFX(dt);
    updateHUD();
  }

  function updateTutorialLogic(dt) {
    if (state.tutStep === 1) {
      var target = null;
      for (var i = 0; i < state.enemies.length; i++) {
        if (state.enemies[i].kind === 'training_target') { target = state.enemies[i]; break; }
      }
      if (target) {
        var check = Core.checkAimOnTarget(state.player, target, 0.145);
        if (check.aligned && (state.tutTurned > 0.06 || isPointerLocked || dragLooking)) {
          sound.playTutorialStep();
          spawnBurstParticles(target.x, target.y, 0.05, '#3df4ff', 22, 4.0);
          state.enemies = [];
          state.tutStep = 2;
          state.tutKills = 0;
          // Spawn 3 inviting Training Drones in an arc down the central nave
          spawnEnemy('training_drone', 8.0, 11.2);
          spawnEnemy('training_drone', 10.5, 9.6);
          spawnEnemy('training_drone', 13.0, 11.2);
          updateTutorialUI();
        }
      }
    } else if (state.tutStep === 3 && state.tutFinishTimer > 0) {
      state.tutFinishTimer -= dt;
      if (state.tutFinishTimer <= 0) {
        transitionTutorialToWave1();
      }
    }
  }

  function updateEnemies(dt) {
    var p = state.player;
    var alive = [];

    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e.dead) continue;
      var def = Core.ENEMY_TYPES[e.kind];

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.spawnGlow > 0) e.spawnGlow = Math.max(0, e.spawnGlow - dt);

      // Gentle damping on knockback velocity
      e.vx *= Math.pow(0.06, dt);
      e.vy *= Math.pow(0.06, dt);

      if (e.kind === 'training_target') {
        alive.push(e);
        continue;
      }

      if (e.kind === 'training_drone') {
        // Gentle lateral sway, never attacks
        var sway = Math.sin(state.time * 1.4 + e.bobSeed) * 0.9;
        var nx = e.x + (sway * 0.35 + e.vx) * dt;
        var ny = e.y + e.vy * dt;
        var resT = Core.resolveCircleCollision(nx, ny, e.radius);
        e.x = resT.x; e.y = resT.y;
        alive.push(e);
        continue;
      }

      var dx = p.x - e.x;
      var dy = p.y - e.y;
      var dist = Math.hypot(dx, dy) || 0.001;
      var dirX = dx / dist;
      var dirY = dy / dist;
      var hasLOS = Core.hasLineOfSight(e.x, e.y, p.x, p.y);

      e.strafeTimer -= dt;
      if (e.strafeTimer <= 0) {
        e.strafeDir *= -1;
        e.strafeTimer = 1.4 + Math.random() * 1.8;
      }

      // Desire movement: approach if far, back off slightly if very close, strafe!
      var moveFwd = 0;
      if (dist > def.preferredDist + 1.2 || !hasLOS) moveFwd = 1;
      else if (dist < def.preferredDist - 1.6) moveFwd = -0.65;

      var strafeX = -dirY * e.strafeDir;
      var strafeY = dirX * e.strafeDir;
      var strafeAmt = e.kind === 'drone' ? 0.92 : (e.kind === 'sentinel' ? 0.58 : 0.3);

      var desiredVx = (dirX * moveFwd + strafeX * strafeAmt) * e.speed;
      var desiredVy = (dirY * moveFwd + strafeY * strafeAmt) * e.speed;

      // Soft separation between enemies so they never stack
      for (var j = 0; j < state.enemies.length; j++) {
        if (i === j) continue;
        var o = state.enemies[j];
        if (o.dead) continue;
        var ox = e.x - o.x;
        var oy = e.y - o.y;
        var od = Math.hypot(ox, oy);
        var minSep = e.radius + o.radius + 0.55;
        if (od > 0.001 && od < minSep) {
          var push = (minSep - od) * 3.4;
          desiredVx += (ox / od) * push;
          desiredVy += (oy / od) * push;
        }
      }

      var res = Core.resolveCircleCollision(
        e.x + (desiredVx + e.vx) * dt,
        e.y + (desiredVy + e.vy) * dt,
        e.radius
      );
      e.x = res.x;
      e.y = res.y;

      // Contact bump damage for aggressive Drones / Juggernauts
      if (dist < p.radius + e.radius + 0.14) {
        applyPlayerDamage(e.kind === 'juggernaut' ? 16 : 9, e.x, e.y);
        e.vx -= dirX * 4.5;
        e.vy -= dirY * 4.5;
      }

      // Telegraph & ranged attacks
      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          fireEnemyProjectile(e, dirX, dirY, def);
          e.fireCooldown = def.fireCooldown[0] + Math.random() * (def.fireCooldown[1] - def.fireCooldown[0]);
        }
      } else {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && hasLOS && dist < 17) {
          e.telegraphTimer = def.telegraph;
          var spTel = spatialAudioFor(e.x, e.y);
          sound.playEnemyTelegraph(spTel.pan, spTel.atten);
        }
      }

      alive.push(e);
    }

    state.enemies = alive;
  }

  function fireEnemyProjectile(e, dirX, dirY, def) {
    var baseAng = Math.atan2(dirY, dirX);
    var sp = spatialAudioFor(e.x, e.y);
    sound.playEnemyShot(sp.pan, sp.atten);

    if (e.kind === 'juggernaut') {
      // Triple crimson fan spread
      for (var k = -1; k <= 1; k++) {
        var a = baseAng + k * 0.2;
        state.projectiles.push({
          fromPlayer: false,
          kind: 'crimson',
          x: e.x + Math.cos(a) * 0.55,
          y: e.y + Math.sin(a) * 0.55,
          vx: Math.cos(a) * def.projSpeed,
          vy: Math.sin(a) * def.projSpeed,
          radius: 0.26,
          damage: def.projDamage,
          life: 3.2
        });
      }
    } else {
      state.projectiles.push({
        fromPlayer: false,
        kind: def.projColor,
        x: e.x + dirX * 0.45,
        y: e.y + dirY * 0.45,
        vx: dirX * def.projSpeed,
        vy: dirY * def.projSpeed,
        radius: e.kind === 'sentinel' ? 0.22 : 0.17,
        damage: def.projDamage,
        life: 3.2
      });
    }
  }

  function updateProjectiles(dt) {
    var p = state.player;
    var keep = [];

    for (var i = 0; i < state.projectiles.length; i++) {
      var pr = state.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) continue;

      var ox = pr.x, oy = pr.y;
      var nx = ox + pr.vx * dt;
      var ny = oy + pr.vy * dt;

      if (Core.isWall(nx, ny)) {
        spawnBurstParticles(ox, oy, 0, pr.fromPlayer ? '#9b7bff' : '#ffb830', 5, 2.2);
        continue;
      }

      if (pr.fromPlayer) {
        var hit = false;
        var hitCrit = false;
        var hitKilled = false;
        for (var j = 0; j < state.enemies.length; j++) {
          var e = state.enemies[j];
          if (e.dead || e.kind === 'training_target') continue;
          var sd = Core.segmentCircleDist(ox, oy, nx, ny, e.x, e.y);
          if (sd <= e.radius + pr.radius + 0.08) {
            hit = true;
            hitCrit = sd <= e.radius * 0.42;
            var dmg = Math.round(pr.damage * (hitCrit ? pr.critMult : 1));
            var mag = Math.hypot(pr.vx, pr.vy) || 1;
            hitKilled = applyEnemyDamage(e, dmg, hitCrit, (pr.vx / mag) * pr.knockback, (pr.vy / mag) * pr.knockback);
            spawnBurstParticles(nx, ny, 0, hitCrit ? '#ffe066' : pr.color, 6, 2.8);
            break;
          }
        }
        if (hit) {
          sound.playHit(hitCrit);
          setHitmarker(hitKilled ? 'kill' : (hitCrit ? 'crit' : 'hit'));
          continue;
        }
      } else {
        var pd = Core.segmentCircleDist(ox, oy, nx, ny, p.x, p.y);
        if (pd <= p.radius + pr.radius) {
          applyPlayerDamage(pr.damage, pr.x, pr.y);
          spawnBurstParticles(nx, ny, -0.05, pr.kind === 'crimson' ? '#ff3b5c' : '#ffb830', 7, 2.5);
          continue;
        }
      }

      pr.x = nx;
      pr.y = ny;
      keep.push(pr);
    }

    state.projectiles = keep;
  }

  function updatePickups(dt) {
    var p = state.player;
    var keep = [];
    for (var i = 0; i < state.pickups.length; i++) {
      var pk = state.pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) continue;
      var d = Math.hypot(pk.x - p.x, pk.y - p.y);
      if (d < 0.78) {
        var def = Core.PICKUP_TYPES[pk.kind];
        sound.playPickup(pk.kind);
        if (pk.kind === 'med') {
          p.hp = Math.min(p.maxHp, p.hp + def.amount);
        } else if (pk.kind === 'shield') {
          p.shield = Math.min(p.maxShield, p.shield + def.amount);
        } else {
          p.overchargeTimer = def.duration;
          p.reloadTimer = 0;
          showBanner('SUPERCHARGED', 'INFINITE AMMO • RAPID FIRE', 1.5);
        }
        addPopup(pk.x, pk.y, 0.3, def.label, def.color);
        spawnBurstParticles(pk.x, pk.y, 0, def.color, 10, 2.8);
        continue;
      }
      keep.push(pk);
    }
    state.pickups = keep;
  }

  function updateParticlesAndFX(dt) {
    var keepP = [];
    for (var i = 0; i < state.particles.length; i++) {
      var pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) continue;
      pt.vz -= 6.5 * dt;
      var nx = pt.x + pt.vx * dt;
      var ny = pt.y + pt.vy * dt;
      if (Core.isWall(nx, pt.y)) pt.vx *= -0.5; else pt.x = nx;
      if (Core.isWall(pt.x, ny)) pt.vy *= -0.5; else pt.y = ny;
      pt.z += pt.vz * dt;
      if (pt.z < -0.45) {
        pt.z = -0.45;
        pt.vz *= -0.42;
        pt.vx *= 0.72;
        pt.vy *= 0.72;
      }
      keepP.push(pt);
    }
    state.particles = keepP;

    var keepT = [];
    for (var t = 0; t < state.tracers.length; t++) {
      var tr = state.tracers[t];
      tr.life -= dt;
      if (tr.life > 0) keepT.push(tr);
    }
    state.tracers = keepT;

    var keepPop = [];
    for (var u = 0; u < state.popups.length; u++) {
      var pop = state.popups[u];
      pop.life -= dt;
      pop.z += dt * 0.45;
      if (pop.life > 0) keepPop.push(pop);
    }
    state.popups = keepPop;

    var keepArc = [];
    for (var a = 0; a < state.damageArcs.length; a++) {
      var arc = state.damageArcs[a];
      arc.timer -= dt;
      if (arc.timer > 0) keepArc.push(arc);
    }
    state.damageArcs = keepArc;
  }

  function updateHUD() {
    var p = state.player;
    var w = Core.WEAPONS[p.weaponIdx];

    dom.score.textContent = state.score.toLocaleString();
    dom.wave.textContent = state.wave === 0 ? 'TRG' : String(state.wave);
    dom.enemies.textContent = String(state.enemies.length + state.waveQueue.length);

    if (state.combo > 1 && state.comboTimer > 0) {
      dom.comboWrap.classList.remove('hidden');
      dom.combo.textContent = '×' + state.combo;
      dom.comboBar.style.width = (Core.clamp(state.comboTimer / 4.2, 0, 1) * 100) + '%';
    } else {
      dom.comboWrap.classList.add('hidden');
    }

    var sh = Math.round(p.shield);
    var hp = Math.round(p.hp);
    dom.barShield.style.width = (sh / p.maxShield * 100) + '%';
    dom.valShield.textContent = sh;
    dom.barHp.style.width = (hp / p.maxHp * 100) + '%';
    dom.valHp.textContent = hp;
    dom.barHp.classList.toggle('low', hp <= 30);

    var dashReady = 1 - Core.clamp(p.dashCooldown / 1.3, 0, 1);
    dom.barDash.style.width = (dashReady * 100) + '%';
    dom.valDash.textContent = dashReady >= 0.99 ? 'READY' : (p.dashCooldown.toFixed(1) + 's');

    if (p.overchargeTimer > 0) {
      dom.overchargeBadge.classList.remove('hidden');
      dom.overchargeTimer.textContent = p.overchargeTimer.toFixed(1) + 's';
    } else {
      dom.overchargeBadge.classList.add('hidden');
    }

    dom.lockHint.classList.toggle('hidden', isPointerLocked || state.mode !== 'playing');

    dom.weaponName.textContent = w.name;
    dom.weaponName.style.color = p.overchargeTimer > 0 ? '#ffe066' : w.color;
    var curAmmo = p.overchargeTimer > 0 ? '∞' : String(p.ammo[p.weaponIdx]);
    dom.ammoCur.textContent = curAmmo;
    dom.ammoCur.classList.toggle('empty', p.overchargeTimer <= 0 && p.ammo[p.weaponIdx] === 0);
    dom.ammoMax.textContent = String(w.magSize);
    dom.reloadHint.classList.toggle('hidden', p.reloadTimer <= 0);

    for (var i = 0; i < dom.weaponSlots.length; i++) {
      dom.weaponSlots[i].classList.toggle('active', i === p.weaponIdx);
    }

    // Subtle edge damage / kill vignette tint
    if (state.damageFlash > 0.02) {
      dom.vignette.style.boxShadow = 'inset 0 0 120px rgba(255,40,75,' + (state.damageFlash * 0.72).toFixed(3) + ')';
    } else if (state.killFlash > 0.02) {
      dom.vignette.style.boxShadow = 'inset 0 0 90px rgba(61,244,255,' + (state.killFlash * 0.42).toFixed(3) + ')';
    } else {
      dom.vignette.style.boxShadow = 'none';
    }
  }

  /* ------------------------------------------------------------------------
   * 3D RAYCAST BUFFER RENDERING (Textured Floor/Ceil/Walls + Z-Buffered Sprites)
   * ------------------------------------------------------------------------ */
  function render3DBuffer(cam, horizonOffset) {
    var pulse = 0.78 + Math.sin(state.time * 3.1) * 0.22;
    var halfH = RH >> 1;
    var horizon = Core.clamp(halfH + horizonOffset, 10, RH - 10);

    // Background fog color (#070612)
    var fogR = 7, fogG = 6, fogB = 18;

    // 1. Textured perspective floor & ceiling scanlines
    var rayDirX0 = cam.dirX - cam.planeX;
    var rayDirY0 = cam.dirY - cam.planeY;
    var rayDirX1 = cam.dirX + cam.planeX;
    var rayDirY1 = cam.dirY + cam.planeY;
    var posZ = 0.5 * RH;
    var floorTex = textures.floor;
    var ceilTex = textures.ceil;

    for (var y = 0; y < RH; y++) {
      var isFloor = y >= horizon;
      var pRow = isFloor ? (y - horizon) : (horizon - y);
      var rowOff = y * RW;

      if (pRow === 0) {
        var fogCol = packColor(fogR, fogG, fogB, 255);
        for (var x0 = 0; x0 < RW; x0++) pixels32[rowOff + x0] = fogCol;
        continue;
      }

      var rowDist = posZ / pRow;
      var fog = Math.exp(-rowDist * 0.145);
      if (fog < 0.015) {
        var deepCol = packColor(fogR, fogG, fogB, 255);
        for (var xf = 0; xf < RW; xf++) pixels32[rowOff + xf] = deepCol;
        continue;
      }

      var stepX = rowDist * (rayDirX1 - rayDirX0) / RW;
      var stepY = rowDist * (rayDirY1 - rayDirY0) / RW;
      var fx = cam.x + rowDist * rayDirX0;
      var fy = cam.y + rowDist * rayDirY0;
      var tex = isFloor ? floorTex : ceilTex;
      var eFog = Math.exp(-rowDist * 0.075) * pulse;
      var invFog = 1 - fog;
      var baseFR = fogR * invFog;
      var baseFG = fogG * invFog;
      var baseFB = fogB * invFog;

      for (var x = 0; x < RW; x++) {
        var tx = (Math.floor(fx * TEX)) & TEX_MASK;
        var ty = (Math.floor(fy * TEX)) & TEX_MASK;
        var ti = (ty << 6) | tx;
        var em = tex.e[ti] * 0.003921568; // /255
        var light = fog * (1 - em) + eFog * em;
        var rr = baseFR + tex.r[ti] * light;
        var gg = baseFG + tex.g[ti] * light;
        var bb = baseFB + tex.b[ti] * light;
        pixels32[rowOff + x] = packColor(
          rr > 255 ? 255 : rr,
          gg > 255 ? 255 : gg,
          bb > 255 ? 255 : bb,
          255
        );
        fx += stepX;
        fy += stepY;
      }
    }

    // 2. Textured DDA cathedral walls with emissive pulsing neon & Z-buffer
    for (var col = 0; col < RW; col++) {
      var cameraX = (2 * col / RW) - 1;
      var rdx = cam.dirX + cam.planeX * cameraX;
      var rdy = cam.dirY + cam.planeY * cameraX;
      var ray = Core.castRay(cam.x, cam.y, rdx, rdy, 32);
      var perpDist = ray.perpDist;
      zBuffer[col] = perpDist;

      var wallH = Math.floor(RH / perpDist);
      var drawStart = Math.floor(-wallH * 0.5 + horizon);
      var drawEnd = Math.floor(wallH * 0.5 + horizon);
      var startY = drawStart < 0 ? 0 : drawStart;
      var endY = drawEnd >= RH ? RH - 1 : drawEnd;

      var wTex = textures.walls[ray.wallType] || textures.walls[1];
      var texX = Math.floor(ray.wallX * TEX) & TEX_MASK;
      if ((ray.side === 0 && rdx > 0) || (ray.side === 1 && rdy < 0)) {
        texX = TEX_MASK - texX;
      }

      var sideShade = ray.side === 1 ? 0.78 : 1.0;
      var wallFog = Math.exp(-perpDist * 0.095);
      var emissiveFog = Math.exp(-perpDist * 0.032) * pulse;
      var invWallFog = 1 - wallFog;
      var wfR = fogR * invWallFog;
      var wfG = fogG * invWallFog;
      var wfB = fogB * invWallFog;

      var texStep = TEX / wallH;
      var texPos = (startY - drawStart) * texStep;

      for (var wy = startY; wy <= endY; wy++) {
        var ty = (Math.floor(texPos)) & TEX_MASK;
        texPos += texStep;
        var ti = (ty << 6) | texX;
        var em = wTex.e[ti] * 0.003921568;
        var shade = wallFog * sideShade * (1 - em) + emissiveFog * em;
        var r = wfR + wTex.r[ti] * shade;
        var g = wfG + wTex.g[ti] * shade;
        var b = wfB + wTex.b[ti] * shade;
        pixels32[wy * RW + col] = packColor(
          r > 255 ? 255 : r,
          g > 255 ? 255 : g,
          b > 255 ? 255 : b,
          255
        );
      }
    }

    // 3. Collect Z-sorted sprites (props, pickups, enemies, projectiles)
    var drawList = [];

    for (var pi = 0; pi < Core.DECOR_PROPS.length; pi++) {
      var prp = Core.DECOR_PROPS[pi];
      var distP = (prp.x - cam.x) * (prp.x - cam.x) + (prp.y - cam.y) * (prp.y - cam.y);
      drawList.push({
        x: prp.x, y: prp.y, z: -0.05,
        distSq: distP,
        scale: 0.92,
        sprite: sprites['brazier_' + prp.color],
        emissive: true,
        flash: false
      });
    }

    for (var ki = 0; ki < state.pickups.length; ki++) {
      var pk = state.pickups[ki];
      var bob = Math.sin(state.time * 3.8 + pk.seed) * 0.09;
      drawList.push({
        x: pk.x, y: pk.y, z: -0.1 + bob,
        distSq: (pk.x - cam.x) * (pk.x - cam.x) + (pk.y - cam.y) * (pk.y - cam.y),
        scale: 0.48,
        sprite: sprites['pickup_' + pk.kind],
        emissive: true,
        flash: false
      });
    }

    for (var ei = 0; ei < state.enemies.length; ei++) {
      var en = state.enemies[ei];
      var def = Core.ENEMY_TYPES[en.kind];
      var eBob = Math.sin(state.time * 3.2 + en.bobSeed) * 0.055;
      var spr;
      if (en.kind === 'training_target') spr = sprites.training_target;
      else if (en.kind === 'training_drone') spr = (Math.floor(state.time * 6) & 1) ? sprites.training_drone1 : sprites.training_drone0;
      else if (en.kind === 'drone') spr = (Math.floor(state.time * 8 + en.bobSeed) & 1) ? sprites.drone1 : sprites.drone0;
      else if (en.kind === 'sentinel') spr = en.telegraphTimer > 0 ? sprites.sentinel_tel : sprites.sentinel;
      else spr = en.telegraphTimer > 0 ? sprites.juggernaut_tel : sprites.juggernaut;

      drawList.push({
        x: en.x, y: en.y, z: (def.hoverBase || 0) + eBob,
        distSq: (en.x - cam.x) * (en.x - cam.x) + (en.y - cam.y) * (en.y - cam.y),
        scale: def.heightScale * (1 + en.spawnGlow * 0.25),
        sprite: spr,
        emissive: true,
        flash: en.hitFlash > 0,
        telegraph: en.telegraphTimer > 0
      });
    }

    for (var qi = 0; qi < state.projectiles.length; qi++) {
      var pr = state.projectiles[qi];
      var spKey = pr.fromPlayer ? 'proj_pulse' : ('proj_' + pr.kind);
      drawList.push({
        x: pr.x, y: pr.y, z: 0,
        distSq: (pr.x - cam.x) * (pr.x - cam.x) + (pr.y - cam.y) * (pr.y - cam.y),
        scale: pr.kind === 'crimson' ? 0.56 : (pr.fromPlayer ? 0.34 : 0.44),
        sprite: sprites[spKey] || sprites.proj_amber,
        additive: true
      });
    }

    drawList.sort(function (a, b) { return b.distSq - a.distSq; });

    var invDet = 1.0 / (cam.planeX * cam.dirY - cam.dirX * cam.planeY);

    for (var si = 0; si < drawList.length; si++) {
      var item = drawList[si];
      var sx = item.x - cam.x;
      var sy = item.y - cam.y;
      var transformX = invDet * (cam.dirY * sx - cam.dirX * sy);
      var transformY = invDet * (-cam.planeY * sx + cam.planeX * sy);
      if (transformY <= 0.14) continue;

      var screenX = Math.floor((RW * 0.5) * (1 + transformX / transformY));
      var sprSize = Math.abs(Math.floor((RH / transformY) * item.scale));
      if (sprSize <= 1 || sprSize > RH * 3) continue;

      var vOffset = Math.floor((item.z * RH) / transformY);
      var drawStartY = Math.floor(-sprSize * 0.5 + horizon - vOffset);
      var drawEndY = Math.floor(sprSize * 0.5 + horizon - vOffset);
      var drawStartX = Math.floor(-sprSize * 0.5 + screenX);
      var drawEndX = Math.floor(sprSize * 0.5 + screenX);

      var sy0 = drawStartY < 0 ? 0 : drawStartY;
      var sy1 = drawEndY >= RH ? RH - 1 : drawEndY;
      var sx0 = drawStartX < 0 ? 0 : drawStartX;
      var sx1 = drawEndX >= RW ? RW - 1 : drawEndX;

      var sData = item.sprite;
      var sprFog = item.additive ? 1.0 : Core.clamp(Math.exp(-transformY * 0.045), 0.25, 1.0);

      for (var stripe = sx0; stripe <= sx1; stripe++) {
        if (transformY >= zBuffer[stripe]) continue;
        var sTexX = Math.floor(((stripe - drawStartX) * TEX) / sprSize) & TEX_MASK;

        for (var spY = sy0; spY <= sy1; spY++) {
          var sTexY = Math.floor(((spY - drawStartY) * TEX) / sprSize) & TEX_MASK;
          var sti = (sTexY << 6) | sTexX;
          var al = sData.a[sti];
          if (al < 24) continue;

          var pi32 = spY * RW + stripe;
          if (item.flash) {
            pixels32[pi32] = packColor(255, 255, 255, 255);
          } else if (item.additive) {
            var cur = pixels32[pi32];
            var cr = IS_LE ? (cur & 255) : ((cur >>> 24) & 255);
            var cg = IS_LE ? ((cur >>> 8) & 255) : ((cur >>> 16) & 255);
            var cb = IS_LE ? ((cur >>> 16) & 255) : ((cur >>> 8) & 255);
            var af = al * 0.003921568;
            var nr = cr + sData.r[sti] * af;
            var ng = cg + sData.g[sti] * af;
            var nb = cb + sData.b[sti] * af;
            pixels32[pi32] = packColor(nr > 255 ? 255 : nr, ng > 255 ? 255 : ng, nb > 255 ? 255 : nb, 255);
          } else if (al >= 230) {
            pixels32[pi32] = packColor(sData.r[sti] * sprFog, sData.g[sti] * sprFog, sData.b[sti] * sprFog, 255);
          } else {
            var dst = pixels32[pi32];
            var dr = IS_LE ? (dst & 255) : ((dst >>> 24) & 255);
            var dg = IS_LE ? ((dst >>> 8) & 255) : ((dst >>> 16) & 255);
            var db = IS_LE ? ((dst >>> 16) & 255) : ((dst >>> 8) & 255);
            var aNorm = al * 0.003921568;
            var invA = 1 - aNorm;
            pixels32[pi32] = packColor(
              dr * invA + sData.r[sti] * sprFog * aNorm,
              dg * invA + sData.g[sti] * sprFog * aNorm,
              db * invA + sData.b[sti] * sprFog * aNorm,
              255
            );
          }
        }
      }
    }

    // 4. 3D Z-buffered shatter particles & sparks
    for (var gi = 0; gi < state.particles.length; gi++) {
      var pt = state.particles[gi];
      var gx = pt.x - cam.x;
      var gy = pt.y - cam.y;
      var txp = invDet * (cam.dirY * gx - cam.dirX * gy);
      var typ = invDet * (-cam.planeY * gx + cam.planeX * gy);
      if (typ <= 0.16) continue;
      var px = Math.floor((RW * 0.5) * (1 + txp / typ));
      var py = Math.floor(horizon - (pt.z * RH) / typ);
      var psz = Math.max(1, Math.min(8, Math.floor((pt.size * RH) / typ)));
      var fade = Core.clamp(pt.life / pt.maxLife * 1.4, 0, 1);
      var colP = packColor(pt.r * fade, pt.g * fade, pt.b * fade, 255);

      for (var dxp = -psz; dxp <= psz; dxp++) {
        var cxp = px + dxp;
        if (cxp < 0 || cxp >= RW || typ >= zBuffer[cxp]) continue;
        for (var dyp = -psz; dyp <= psz; dyp++) {
          var cyp = py + dyp;
          if (cyp >= 0 && cyp < RH) {
            pixels32[cyp * RW + cxp] = colP;
          }
        }
      }
    }

    bufCtx.putImageData(imgData, 0, 0);
  }

  /* ------------------------------------------------------------------------
   * FULL-RES VECTOR LAYER (Tracers, Popups, Crosshair, Weapon Viewmodel, Radar)
   * ------------------------------------------------------------------------ */
  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = window.innerWidth;
    var ch = window.innerHeight;
    canvas.width = Math.max(1, Math.round(cw * dpr));
    canvas.height = Math.max(1, Math.round(ch * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Cover scaling keeping 16:9 arena centered with zero stretch
    var bufAspect = RW / RH;
    var viewAspect = cw / ch;
    var vw, vh, vx, vy;
    if (viewAspect > bufAspect) {
      vw = cw; vh = cw / bufAspect;
      vx = 0; vy = (ch - vh) * 0.5;
    } else {
      vh = ch; vw = ch * bufAspect;
      vx = (cw - vw) * 0.5; vy = 0;
    }
    viewportRect = { x: vx, y: vy, w: vw, h: vh, cw: cw, ch: ch, dpr: dpr };
  }

  function renderWeaponViewmodel(cw, ch, scale) {
    var p = state.player;
    var w = Core.WEAPONS[p.weaponIdx];
    var overcharged = p.overchargeTimer > 0;
    var accent = overcharged ? '#ffe066' : w.color;

    var bobX = Math.sin(p.bobPhase * 0.5) * 14 * p.bobAmount * scale;
    var bobY = Math.abs(Math.cos(p.bobPhase * 0.5)) * 12 * p.bobAmount * scale;
    var kick = p.recoilKick * 34 * scale;
    var swapOffset = p.swapDip * 190 * scale;
    var reloadOffset = 0;
    var reloadTilt = 0;
    if (p.reloadTimer > 0) {
      var rp = 1 - p.reloadTimer / Math.max(0.1, p.reloadDuration);
      reloadOffset = Math.sin(rp * Math.PI) * 125 * scale;
      reloadTilt = Math.sin(rp * Math.PI) * -0.34;
    }
    var dashCant = p.dashTimer > 0 ? 0.14 : 0;

    var anchorX = cw * 0.72 + bobX + kick * 0.35;
    var anchorY = ch + 28 * scale + bobY + swapOffset + reloadOffset + kick * 0.75;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.rotate(p.strafeRoll * 1.4 - p.recoilKick * 0.08 + reloadTilt + dashCant);

    // Muzzle flash behind gun tip
    if (p.muzzleTimer > 0) {
      var mf = p.muzzleTimer / 0.11;
      var mx = p.weaponIdx === 1 ? -115 * scale : -132 * scale;
      var my = p.weaponIdx === 1 ? -206 * scale : (p.weaponIdx === 2 ? -194 * scale : -224 * scale);
      var flashR = (p.weaponIdx === 1 ? 105 : 74) * scale * (0.7 + mf * 0.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var fg = ctx.createRadialGradient(mx, my, 4 * scale, mx, my, flashR);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.28, p.muzzleColor);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(mx, my, flashR, 0, Math.PI * 2); ctx.fill();

      // Starburst spikes
      ctx.fillStyle = '#ffffff';
      var spikes = p.weaponIdx === 1 ? 9 : 6;
      ctx.beginPath();
      for (var si = 0; si < spikes * 2; si++) {
        var sr = (si % 2 === 0 ? flashR * 1.15 : flashR * 0.28);
        var sa = (si / (spikes * 2)) * Math.PI * 2 + state.time * 4;
        var sx = mx + Math.cos(sa) * sr;
        var sy = my + Math.sin(sa) * sr;
        if (si === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (p.weaponIdx === 0) {
      // === RAIL REVOLVER ===
      // Grip & underframe
      ctx.fillStyle = '#151828';
      ctx.strokeStyle = '#384666';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(28 * scale, -18 * scale);
      ctx.lineTo(-42 * scale, -142 * scale);
      ctx.lineTo(14 * scale, -148 * scale);
      ctx.lineTo(88 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Dual electromagnetic rail barrels
      ctx.fillStyle = '#1d2236';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(-48 * scale, -140 * scale);
      ctx.lineTo(-142 * scale, -238 * scale);
      ctx.lineTo(-104 * scale, -258 * scale);
      ctx.lineTo(-2 * scale, -158 * scale);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Glowing inner rail channel
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5 * scale;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14 * scale;
      ctx.beginPath();
      ctx.moveTo(-120 * scale, -240 * scale);
      ctx.lineTo(-16 * scale, -140 * scale);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8 * scale;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Cylinder chamber with live glowing ammo notches
      ctx.fillStyle = '#121526';
      ctx.strokeStyle = '#4e6388';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.ellipse(-18 * scale, -138 * scale, 26 * scale, 18 * scale, -0.78, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      var rem = overcharged ? 6 : p.ammo[0];
      for (var n = 0; n < 6; n++) {
        var na = (n / 6) * Math.PI * 2;
        ctx.fillStyle = n < rem ? accent : '#242c42';
        ctx.beginPath();
        ctx.arc((-18 + Math.cos(na) * 13) * scale, (-138 + Math.sin(na) * 9) * scale, 3.3 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.weaponIdx === 1) {
      // === PLASMA SHOTGUN ===
      var pumpSlide = Math.sin(p.pumpAnim * Math.PI) * 26 * scale;
      // Wide stock/body
      ctx.fillStyle = '#1d161b';
      ctx.strokeStyle = '#5c3c36';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(95 * scale, -12 * scale);
      ctx.lineTo(-18 * scale, -145 * scale);
      ctx.lineTo(44 * scale, -152 * scale);
      ctx.lineTo(138 * scale, -10 * scale);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Twin heavy barrel shroud
      ctx.fillStyle = '#241a20';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(-42 * scale, -130 * scale);
      ctx.lineTo(-142 * scale, -220 * scale);
      ctx.lineTo(-74 * scale, -242 * scale);
      ctx.lineTo(36 * scale, -148 * scale);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Blazing heat-sink louvers
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4 * scale;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14 * scale;
      for (var lv = 0; lv < 4; lv++) {
        var lx = (-98 + lv * 22) * scale;
        var ly = (-218 + lv * 18) * scale;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 24 * scale, ly - 10 * scale);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Pump grip
      ctx.fillStyle = '#2d2430';
      ctx.strokeStyle = '#a66b46';
      ctx.lineWidth = 2 * scale;
      ctx.save();
      ctx.translate(pumpSlide * 0.7, pumpSlide * 0.7);
      ctx.beginPath();
      ctx.moveTo(-66 * scale, -120 * scale);
      ctx.lineTo(-110 * scale, -162 * scale);
      ctx.lineTo(-88 * scale, -175 * scale);
      ctx.lineTo(-42 * scale, -132 * scale);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // 5 glowing orange shell pips on side
      var shells = overcharged ? 5 : p.ammo[1];
      for (var sh = 0; sh < 5; sh++) {
        ctx.fillStyle = sh < shells ? accent : '#30242c';
        ctx.fillRect((-2 + sh * 11) * scale, (-144 + sh * 8) * scale, 7 * scale, 11 * scale);
      }
    } else {
      // === PULSE RIFLE ===
      ctx.fillStyle = '#18182e';
      ctx.strokeStyle = '#4f4e82';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(106 * scale, -6 * scale);
      ctx.lineTo(-32 * scale, -148 * scale);
      ctx.lineTo(28 * scale, -158 * scale);
      ctx.lineTo(148 * scale, -12 * scale);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Sleek forward rail housing
      ctx.fillStyle = '#1e1d3b';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -142 * scale);
      ctx.lineTo(-148 * scale, -210 * scale);
      ctx.lineTo(-116 * scale, -226 * scale);
      ctx.lineTo(16 * scale, -158 * scale);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Twin energy strips
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4 * scale;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 13 * scale;
      ctx.beginPath();
      ctx.moveTo(-128 * scale, -212 * scale);
      ctx.lineTo(6 * scale, -138 * scale);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Holographic ammo gauge strip
      var frac = overcharged ? 1 : (p.ammo[2] / Core.WEAPONS[2].magSize);
      ctx.fillStyle = '#0d0d1d';
      ctx.fillRect(-16 * scale, -132 * scale, 58 * scale, 10 * scale);
      ctx.fillStyle = accent;
      ctx.fillRect(-14 * scale, -130 * scale, 54 * scale * frac, 6 * scale);
    }

    // Overcharge crackling golden arcs
    if (overcharged) {
      ctx.strokeStyle = '#fff59c';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(-10 * scale, -130 * scale);
      for (var o = 1; o <= 4; o++) {
        ctx.lineTo((-10 - o * 26 + (Math.random() - 0.5) * 18) * scale, (-130 - o * 24 + (Math.random() - 0.5) * 18) * scale);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderCrosshairAndFX(cw, ch, scale, cam, horizonOffset) {
    var p = state.player;
    var w = Core.WEAPONS[p.weaponIdx];
    var cx = cw * 0.5;
    var cy = ch * 0.5;

    // Dash radial speed lines
    if (p.dashTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(61,244,255,0.42)';
      ctx.lineWidth = 2 * scale;
      for (var s = 0; s < 16; s++) {
        var sa = (s / 16) * Math.PI * 2 + state.time * 2;
        var r0 = Math.min(cw, ch) * (0.28 + (s % 3) * 0.05);
        var r1 = Math.max(cw, ch) * 0.65;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(sa) * r0, cy + Math.sin(sa) * r0);
        ctx.lineTo(cx + Math.cos(sa) * r1, cy + Math.sin(sa) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Directional Damage Arcs
    for (var i = 0; i < state.damageArcs.length; i++) {
      var arc = state.damageArcs[i];
      var alpha = Core.clamp(arc.timer / arc.maxTimer, 0, 1);
      // Map player-relative angle: 0 = forward (top -PI/2), +PI/2 = right (0)
      var drawAng = arc.relAngle - Math.PI * 0.5;
      ctx.save();
      ctx.strokeStyle = arc.shield
        ? 'rgba(61,244,255,' + (alpha * 0.85).toFixed(3) + ')'
        : 'rgba(255,48,78,' + (alpha * 0.92).toFixed(3) + ')';
      ctx.lineWidth = 6 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, 88 * scale, drawAng - 0.36, drawAng + 0.36);
      ctx.stroke();
      ctx.restore();
    }

    // Tutorial Step 1 directional target chevron / reticle lock
    if (state.tutStep === 1) {
      for (var te = 0; te < state.enemies.length; te++) {
        var tgt = state.enemies[te];
        if (tgt.kind !== 'training_target') continue;
        var projT = Core.projectPoint(tgt.x, tgt.y, 0.05, cam, viewportRect.w, viewportRect.h, horizonOffset * (viewportRect.h / RH));
        var dAng = Core.normalizeAngle(Math.atan2(tgt.y - p.y, tgt.x - p.x) - p.angle);
        if (!projT || projT.x < viewportRect.x + 60 || projT.x > viewportRect.x + viewportRect.w - 60) {
          var dirSign = dAng >= 0 ? 1 : -1;
          var ax = cx + dirSign * Math.min(cw * 0.36, 260 * scale);
          ctx.save();
          ctx.fillStyle = '#3df4ff';
          ctx.shadowColor = '#3df4ff';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(ax + dirSign * 18 * scale, cy);
          ctx.lineTo(ax - dirSign * 8 * scale, cy - 16 * scale);
          ctx.lineTo(ax - dirSign * 8 * scale, cy + 16 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          var tx = viewportRect.x + projT.x;
          var ty = viewportRect.y + projT.y;
          ctx.save();
          ctx.strokeStyle = '#3df4ff';
          ctx.lineWidth = 2.2 * scale;
          var rBox = (36 + Math.sin(state.time * 6) * 5) * scale;
          ctx.beginPath(); ctx.arc(tx, ty, rBox, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Dynamic Weapon Crosshair
    var gap = ((p.weaponIdx === 1 ? 16 : (p.weaponIdx === 2 ? 9 : 6)) + p.recoilKick * 12 + p.bobAmount * 3) * scale;
    var arm = (p.weaponIdx === 1 ? 11 : 8) * scale;
    var xColor = p.overchargeTimer > 0 ? '#ffe066' : w.color;

    ctx.save();
    ctx.strokeStyle = xColor;
    ctx.lineWidth = 2 * scale;
    ctx.shadowColor = xColor;
    ctx.shadowBlur = 6;
    if (p.weaponIdx === 1) {
      // Wide shotgun bracket arcs
      ctx.beginPath(); ctx.arc(cx, cy, gap + 4 * scale, Math.PI * 0.78, Math.PI * 1.22); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, gap + 4 * scale, -Math.PI * 0.22, Math.PI * 0.22); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - gap - arm, cy); ctx.lineTo(cx - gap, cy);
      ctx.moveTo(cx + gap, cy); ctx.lineTo(cx + gap + arm, cy);
      ctx.moveTo(cx, cy - gap - arm); ctx.lineTo(cx, cy - gap);
      ctx.moveTo(cx, cy + gap); ctx.lineTo(cx, cy + gap + arm);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, 2.2 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Subtle Dash cooldown arc beneath crosshair
    if (p.dashCooldown > 0) {
      var readyFrac = 1 - p.dashCooldown / 1.3;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,184,48,0.8)';
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, 28 * scale, Math.PI * 0.65, Math.PI * 0.65 + readyFrac * Math.PI * 0.7);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp Hitmarker (white hit / gold crit / red kill X)
    if (state.hitmarkerTimer > 0) {
      var hmKind = state.hitmarkerKind;
      var hmMax = hmKind === 'kill' ? 0.24 : 0.14;
      var hmA = Core.clamp(state.hitmarkerTimer / hmMax, 0, 1);
      var hmCol = hmKind === 'kill' ? '#ff3b5c' : (hmKind === 'crit' ? '#ffe066' : '#ffffff');
      var rIn = (hmKind === 'kill' ? 6 : 5) * scale;
      var rOut = (hmKind === 'kill' ? 18 : (hmKind === 'crit' ? 15 : 12)) * scale + (1 - hmA) * 5 * scale;
      ctx.save();
      ctx.globalAlpha = hmA;
      ctx.strokeStyle = hmCol;
      ctx.lineWidth = (hmKind === 'hit' ? 2.2 : 3.2) * scale;
      ctx.beginPath();
      ctx.moveTo(cx - rOut, cy - rOut); ctx.lineTo(cx - rIn, cy - rIn);
      ctx.moveTo(cx + rOut, cy - rOut); ctx.lineTo(cx + rIn, cy - rIn);
      ctx.moveTo(cx - rOut, cy + rOut); ctx.lineTo(cx - rIn, cy + rIn);
      ctx.moveTo(cx + rOut, cy + rOut); ctx.lineTo(cx + rIn, cy + rIn);
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderTracersAndPopups(cam, horizonOffset, scale) {
    var vx = viewportRect.x, vy = viewportRect.y, vw = viewportRect.w, vh = viewportRect.h;
    var hOff = horizonOffset * (vh / RH);

    // Hitscan tracers
    for (var i = 0; i < state.tracers.length; i++) {
      var tr = state.tracers[i];
      var alpha = Core.clamp(tr.life / tr.maxLife, 0, 1);
      var p2 = Core.projectPoint(tr.x2, tr.y2, tr.z2, cam, vw, vh, hOff);
      if (!p2) continue;
      var startX = viewportRect.cw * 0.63;
      var startY = viewportRect.ch * 0.72;
      var endX = vx + p2.x;
      var endY = vy + p2.y;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = tr.width * 2.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(endX, endY); ctx.stroke();
      ctx.strokeStyle = tr.core;
      ctx.lineWidth = tr.width * 0.8 * scale;
      ctx.stroke();
      ctx.restore();
    }

    // Floating crisp damage / crit / pickup numbers
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var j = 0; j < state.popups.length; j++) {
      var pop = state.popups[j];
      var pp = Core.projectPoint(pop.x, pop.y, pop.z, cam, vw, vh, hOff);
      if (!pp) continue;
      var a = Core.clamp(pop.life / pop.maxLife * 1.3, 0, 1);
      var fs = Core.clamp((18 / Math.max(1.2, pp.depth * 0.25)) * scale, 11 * scale, 22 * scale);
      ctx.globalAlpha = a;
      ctx.font = '800 ' + Math.round(fs) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#070812';
      ctx.fillText(pop.text, vx + pp.x + 1.5, vy + pp.y + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, vx + pp.x, vy + pp.y);
    }
    ctx.restore();
  }

  function renderRadar() {
    var rc = radarCtx;
    var W = radarCanvas.width;
    var H = radarCanvas.height;
    var cx = W * 0.5;
    var cy = H * 0.5;
    var range = 9.5; // world units visible radius
    var pxPerUnit = (W * 0.48) / range;

    rc.clearRect(0, 0, W, H);
    rc.save();

    // Soft background grid
    rc.fillStyle = 'rgba(5, 8, 19, 0.92)';
    rc.fillRect(0, 0, W, H);
    rc.strokeStyle = 'rgba(61,244,255,0.14)';
    rc.lineWidth = 1;
    rc.beginPath(); rc.arc(cx, cy, W * 0.24, 0, Math.PI * 2); rc.stroke();
    rc.beginPath(); rc.arc(cx, cy, W * 0.44, 0, Math.PI * 2); rc.stroke();

    // Rotate player-up: player facing angle maps to -PI/2 (up)
    var p = state.player;
    var rot = -Math.PI * 0.5 - p.angle;
    rc.translate(cx, cy);
    rc.rotate(rot);

    // Draw cathedral walls around player
    var gx0 = Math.max(0, Math.floor(p.x - range - 1));
    var gx1 = Math.min(Core.MAP_W - 1, Math.ceil(p.x + range + 1));
    var gy0 = Math.max(0, Math.floor(p.y - range - 1));
    var gy1 = Math.min(Core.MAP_H - 1, Math.ceil(p.y + range + 1));

    for (var gy = gy0; gy <= gy1; gy++) {
      for (var gx = gx0; gx <= gx1; gx++) {
        var c = Core.MAP[gy][gx];
        if (c === 0) continue;
        var wx = (gx - p.x) * pxPerUnit;
        var wy = (gy - p.y) * pxPerUnit;
        rc.fillStyle = c === 2 ? 'rgba(255,60,172,0.52)' : (c === 3 ? 'rgba(255,184,48,0.52)' : 'rgba(61,244,255,0.38)');
        rc.fillRect(wx, wy, pxPerUnit + 0.5, pxPerUnit + 0.5);
      }
    }

    // Pickups
    for (var k = 0; k < state.pickups.length; k++) {
      var pk = state.pickups[k];
      rc.fillStyle = Core.PICKUP_TYPES[pk.kind].color;
      rc.fillRect((pk.x - p.x) * pxPerUnit - 2.5, (pk.y - p.y) * pxPerUnit - 2.5, 5, 5);
    }

    // Enemies
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      var ex = (e.x - p.x) * pxPerUnit;
      var ey = (e.y - p.y) * pxPerUnit;
      rc.fillStyle = Core.ENEMY_TYPES[e.kind].primaryColor;
      rc.beginPath();
      rc.arc(ex, ey, e.kind === 'juggernaut' ? 4.5 : (e.kind === 'training_target' ? 5 : 3.2), 0, Math.PI * 2);
      rc.fill();
    }

    rc.restore();

    // Player FOV cone & arrow (always pointing straight up)
    rc.save();
    rc.fillStyle = 'rgba(61,244,255,0.12)';
    rc.beginPath();
    rc.moveTo(cx, cy);
    rc.arc(cx, cy, W * 0.44, -Math.PI * 0.5 - 0.56, -Math.PI * 0.5 + 0.56);
    rc.closePath();
    rc.fill();

    rc.fillStyle = '#ffffff';
    rc.beginPath();
    rc.moveTo(cx, cy - 5);
    rc.lineTo(cx + 4, cy + 4);
    rc.lineTo(cx - 4, cy + 4);
    rc.closePath();
    rc.fill();
    rc.restore();
  }

  function renderFrame() {
    var p = state.player;
    var cam = Core.buildCamera(p.x, p.y, p.angle, 0.66 + p.fovKick);
    var shakeY = p.shake > 0 ? (Math.random() - 0.5) * p.shake * 8 : 0;
    var bobY = Math.sin(p.bobPhase) * 4.5 * p.bobAmount;
    var horizonOffset = Math.round(bobY + shakeY);

    render3DBuffer(cam, horizonOffset);

    var cw = viewportRect.cw, ch = viewportRect.ch;
    ctx.fillStyle = '#06050c';
    ctx.fillRect(0, 0, cw, ch);

    // Crisp retro-modern upscale of 480x270 3D buffer
    ctx.imageSmoothingEnabled = false;
    var shakeX = p.shake > 0 ? (Math.random() - 0.5) * p.shake * 10 : 0;
    ctx.drawImage(bufCanvas, viewportRect.x + shakeX, viewportRect.y, viewportRect.w, viewportRect.h);

    var scale = Math.min(cw / 1280, ch / 720);
    scale = Core.clamp(scale, 0.58, 1.35);

    if (state.mode !== 'title') {
      renderTracersAndPopups(cam, horizonOffset, scale);
      renderWeaponViewmodel(cw, ch, scale);
      renderCrosshairAndFX(cw, ch, scale, cam, horizonOffset);
      renderRadar();
    }
  }

  /* ------------------------------------------------------------------------
   * INPUT & EVENTS
   * ------------------------------------------------------------------------ */
  function bindEvents() {
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('blur', function () {
      keys = {};
      mouseDown = false;
      dragLooking = false;
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        keys = {};
        mouseDown = false;
        dragLooking = false;
      }
    });

    document.addEventListener('pointerlockchange', function () {
      var locked = document.pointerLockElement === canvas;
      if (isPointerLocked && !locked && state.mode === 'playing') {
        // User pressed Esc to exit Pointer Lock -> cleanly pause
        isPointerLocked = false;
        pauseGame();
        return;
      }
      isPointerLocked = locked;
    });

    document.addEventListener('pointerlockerror', function () {
      pointerLockBlocked = true;
      isPointerLocked = false;
    });

    window.addEventListener('keydown', function (e) {
      sound.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) !== -1) {
        e.preventDefault();
      }

      if (e.code === 'KeyM') {
        sound.setMuted(!sound.muted);
        updateMuteUI();
        return;
      }

      if (state.mode === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          if (!state.tutorialDone) startTutorial();
          else startArenaWave1();
        }
        return;
      }

      if (state.mode === 'gameover') {
        if (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space') {
          startArenaWave1();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (state.mode === 'playing') pauseGame();
        else if (state.mode === 'paused') resumeGame();
        return;
      }

      if (state.mode !== 'playing') return;

      keys[e.code] = true;

      if (e.code === 'Digit1') selectWeapon(0);
      else if (e.code === 'Digit2') selectWeapon(1);
      else if (e.code === 'Digit3') selectWeapon(2);
      else if (e.code === 'KeyR') triggerReload();
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDash();
    });

    window.addEventListener('keyup', function (e) {
      keys[e.code] = false;
    });

    canvas.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || state.mode !== 'playing') return;
      sound.unlock();
      mouseDown = true;
      dragLooking = !isPointerLocked;
      lastMouseX = e.clientX;
      tryRequestPointerLock();
    });

    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) {
        mouseDown = false;
        dragLooking = false;
      }
    });

    window.addEventListener('mousemove', function (e) {
      if (state.mode !== 'playing') return;
      if (isPointerLocked) {
        var sens = 0.0024;
        var dx = e.movementX || 0;
        state.player.angle = Core.normalizeAngle(state.player.angle + dx * sens);
        state.tutTurned += Math.abs(dx * sens);
      } else if (dragLooking) {
        var ddx = e.clientX - lastMouseX;
        lastMouseX = e.clientX;
        state.player.angle = Core.normalizeAngle(state.player.angle + ddx * 0.0045);
        state.tutTurned += Math.abs(ddx * 0.0045);
      }
    });

    window.addEventListener('wheel', function (e) {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      var delta = e.deltaY > 0 ? 1 : -1;
      var next = (state.player.weaponIdx + delta + Core.WEAPONS.length) % Core.WEAPONS.length;
      selectWeapon(next);
    }, { passive: false });

    // UI Buttons
    dom.btnPlay.addEventListener('click', function () {
      if (!state.tutorialDone) startTutorial();
      else startArenaWave1();
    });
    dom.btnTitleTut.addEventListener('click', startTutorial);
    dom.btnHudTut.addEventListener('click', startTutorial);
    dom.btnPauseTut.addEventListener('click', startTutorial);
    dom.btnGoTut.addEventListener('click', startTutorial);
    dom.btnSkipTut.addEventListener('click', skipTutorial);
    dom.btnHudMute.addEventListener('click', function () {
      sound.unlock(); sound.setMuted(!sound.muted); updateMuteUI();
    });
    dom.btnPauseMute.addEventListener('click', function () {
      sound.unlock(); sound.setMuted(!sound.muted); updateMuteUI();
    });
    dom.btnHudPause.addEventListener('click', pauseGame);
    dom.btnResume.addEventListener('click', resumeGame);
    dom.btnPauseRestart.addEventListener('click', startArenaWave1);
    dom.btnRetry.addEventListener('click', startArenaWave1);

    for (var i = 0; i < dom.weaponSlots.length; i++) {
      (function (slotIdx) {
        dom.weaponSlots[slotIdx].addEventListener('click', function () {
          if (state.mode === 'playing') selectWeapon(slotIdx);
        });
      })(i);
    }
  }

  /* ------------------------------------------------------------------------
   * BOOTSTRAP & MAIN LOOP
   * ------------------------------------------------------------------------ */
  var lastTime = performance.now();
  function loop(now) {
    var dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    if (dt > 0) update(dt);
    renderFrame();
    requestAnimationFrame(loop);
  }

  resizeCanvas();
  updateTitleBestUI();
  updateMuteUI();
  showOverlays('title');
  bindEvents();
  requestAnimationFrame(loop);
})();
