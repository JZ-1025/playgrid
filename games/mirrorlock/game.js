/* MIRRORLOCK — First-Person 3D Time-Freeze Ricochet Glass Shooter
 * Zero dependencies, classic script. Exports MirrorlockCore for headless verification.
 */
(function (root) {
  'use strict';

  var INTERNAL_W = 480;
  var INTERNAL_H = 270;
  var MAX_BOUNCES = 3;
  var PLAYER_RADIUS = 0.28;
  var ENEMY_RADIUS = 0.36;
  var PARRY_RADIUS = 0.36;
  var ENEMY_SHIELD_COS = 0.47; // ~±62° front shield arc
  var PLAYER_BOLT_SPEED = 30.0;
  var ENEMY_BOLT_SPEED = 5.4;
  var SLOW_MO_SCALE = 0.08;
  var INV_SQRT2 = 0.7071067811865476;

  // Tile IDs
  var TILE_EMPTY = 0;
  var TILE_WALL = 1;       // White architectural gallery wall
  var TILE_PILLAR = 2;     // Obsidian monolith pillar
  var TILE_MIRROR = 3;     // Flat Cyan Mirror wall
  var TILE_DIAG_SLASH = 4; // 45° '/' mirror (u + v = 1)
  var TILE_DIAG_BACK = 5;  // 45° '\' mirror (u - v = 0)

  function isMirrorTile(t) {
    return t === TILE_MIRROR || t === TILE_DIAG_SLASH || t === TILE_DIAG_BACK;
  }

  function isDiagonalTile(t) {
    return t === TILE_DIAG_SLASH || t === TILE_DIAG_BACK;
  }

  function parseMap(rows) {
    var h = rows.length;
    var w = rows[0].length;
    var grid = new Array(h);
    for (var y = 0; y < h; y++) {
      var row = new Array(w);
      var str = rows[y];
      for (var x = 0; x < w; x++) {
        var ch = str.charAt(x);
        if (ch === '#') row[x] = TILE_WALL;
        else if (ch === 'X') row[x] = TILE_PILLAR;
        else if (ch === 'M') row[x] = TILE_MIRROR;
        else if (ch === '/') row[x] = TILE_DIAG_SLASH;
        else if (ch === '\\') row[x] = TILE_DIAG_BACK;
        else row[x] = TILE_EMPTY;
      }
      grid[y] = row;
    }
    return { w: w, h: h, grid: grid, raw: rows };
  }

  function bounceDamage(bounces) {
    if (bounces <= 0) return 1;
    if (bounces === 1) return 2;
    return 4;
  }

  function bounceTier(bounces) {
    if (bounces <= 0) return { label: '1× CYAN', short: '1×', color: '#00f0ff', glow: '#7df9ff', width: 2.2 };
    if (bounces === 1) return { label: '2× GOLD', short: '2×', color: '#ffd43b', glow: '#fff0a6', width: 3.0 };
    return { label: '4× WHITE-HOT', short: '4×', color: '#ffffff', glow: '#ffe066', width: 4.0 };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getTile(map, x, y) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return TILE_WALL;
    return map.grid[y][x];
  }

  function reflectVec(dx, dy, nx, ny) {
    var dot = dx * nx + dy * ny;
    return {
      dx: dx - 2 * dot * nx,
      dy: dy - 2 * dot * ny
    };
  }

  function isFrontShieldHit(boltDx, boltDy, guardAngle) {
    var blen = Math.hypot(boltDx, boltDy) || 1;
    var udx = boltDx / blen;
    var udy = boltDy / blen;
    var gx = Math.cos(guardAngle);
    var gy = Math.sin(guardAngle);
    // Vector pointing back toward where bolt came from dotted with guard forward
    var facingDot = (-udx) * gx + (-udy) * gy;
    return facingDot > ENEMY_SHIELD_COS;
  }

  // Exact ray-vs-diagonal-plane intersection inside cell (tx, ty)
  function intersectDiagonalInCell(ox, oy, dx, dy, tx, ty, tile, minT, maxT) {
    var denom, tPlane, hx, hy, nx, ny, dot, u;
    if (tile === TILE_DIAG_SLASH) {
      // Plane: (x - tx) + (y - ty) = 1
      denom = dx + dy;
      if (Math.abs(denom) < 1e-9) return null;
      tPlane = (tx + ty + 1 - ox - oy) / denom;
      if (tPlane <= minT || tPlane > maxT) return null;
      hx = ox + dx * tPlane;
      hy = oy + dy * tPlane;
      if (hx < tx - 1e-5 || hx > tx + 1 + 1e-5 || hy < ty - 1e-5 || hy > ty + 1 + 1e-5) return null;
      nx = INV_SQRT2;
      ny = INV_SQRT2;
      dot = dx * nx + dy * ny;
      if (dot > 0) { nx = -nx; ny = -ny; }
      u = clamp(hx - tx, 0, 1);
      return { dist: tPlane, hx: hx, hy: hy, nx: nx, ny: ny, texU: u, tile: tile, isMirror: true, mapX: tx, mapY: ty, side: 2 };
    } else if (tile === TILE_DIAG_BACK) {
      // Plane: (x - tx) - (y - ty) = 0
      denom = dx - dy;
      if (Math.abs(denom) < 1e-9) return null;
      tPlane = ((oy - ty) - (ox - tx)) / denom;
      if (tPlane <= minT || tPlane > maxT) return null;
      hx = ox + dx * tPlane;
      hy = oy + dy * tPlane;
      if (hx < tx - 1e-5 || hx > tx + 1 + 1e-5 || hy < ty - 1e-5 || hy > ty + 1 + 1e-5) return null;
      nx = INV_SQRT2;
      ny = -INV_SQRT2;
      dot = dx * nx + dy * ny;
      if (dot > 0) { nx = -nx; ny = -ny; }
      u = clamp(hx - tx, 0, 1);
      return { dist: tPlane, hx: hx, hy: hy, nx: nx, ny: ny, texU: u, tile: tile, isMirror: true, mapX: tx, mapY: ty, side: 3 };
    }
    return null;
  }

  // Exact DDA raycast supporting flat walls/mirrors AND 45° diagonal mirrors.
  // Returns t parameter along (dx, dy) — exact perpDist for camera plane rays!
  function castRay(map, ox, oy, dx, dy, maxDist) {
    if (maxDist === undefined) maxDist = 40;
    var mapX = Math.floor(ox);
    var mapY = Math.floor(oy);

    // Check starting cell if it contains a diagonal mirror
    var startTile = getTile(map, mapX, mapY);
    if (isDiagonalTile(startTile)) {
      var startHit = intersectDiagonalInCell(ox, oy, dx, dy, mapX, mapY, startTile, 1e-4, maxDist);
      if (startHit) return startHit;
    }

    var deltaDistX = Math.abs(dx) < 1e-12 ? 1e30 : Math.abs(1 / dx);
    var deltaDistY = Math.abs(dy) < 1e-12 ? 1e30 : Math.abs(1 / dy);
    var stepX, sideDistX;
    var stepY, sideDistY;

    if (dx < 0) {
      stepX = -1;
      sideDistX = (ox - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - ox) * deltaDistX;
    }
    if (dy < 0) {
      stepY = -1;
      sideDistY = (oy - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - oy) * deltaDistY;
    }

    var side = 0;
    var steps = 0;
    var maxSteps = map.w + map.h + 16;

    while (steps < maxSteps) {
      steps++;
      var tEnter;
      if (sideDistX < sideDistY) {
        tEnter = sideDistX;
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        tEnter = sideDistY;
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      if (tEnter > maxDist) break;

      var tile = getTile(map, mapX, mapY);
      if (tile === TILE_EMPTY) continue;

      if (isDiagonalTile(tile)) {
        var diagHit = intersectDiagonalInCell(ox, oy, dx, dy, mapX, mapY, tile, 1e-4, maxDist);
        if (diagHit) return diagHit;
        continue;
      }

      var hx = ox + dx * tEnter;
      var hy = oy + dy * tEnter;
      var nx = side === 0 ? -stepX : 0;
      var ny = side === 1 ? -stepY : 0;
      var texU = side === 0 ? (hy - Math.floor(hy)) : (hx - Math.floor(hx));
      if (side === 0 && dx > 0) texU = 1 - texU;
      if (side === 1 && dy < 0) texU = 1 - texU;

      return {
        dist: Math.max(tEnter, 1e-5),
        hx: hx,
        hy: hy,
        nx: nx,
        ny: ny,
        texU: texU,
        tile: tile,
        isMirror: tile === TILE_MIRROR,
        mapX: mapX,
        mapY: mapY,
        side: side
      };
    }

    return {
      dist: maxDist,
      hx: ox + dx * maxDist,
      hy: oy + dy * maxDist,
      nx: 0,
      ny: 0,
      texU: 0,
      tile: TILE_WALL,
      isMirror: false,
      mapX: mapX,
      mapY: mapY,
      side: side
    };
  }

  // Intersect unit ray (ox, oy) + t*(dx, dy) with circle (cx, cy, r)
  function rayCircleHit(ox, oy, dx, dy, maxDist, cx, cy, r) {
    var fx = ox - cx;
    var fy = oy - cy;
    var b = fx * dx + fy * dy;
    var c = fx * fx + fy * fy - r * r;
    if (c <= 0) return 0.001; // already inside
    var disc = b * b - c;
    if (disc < 0) return -1;
    var t = -b - Math.sqrt(disc);
    if (t >= 0 && t <= maxDist) return t;
    return -1;
  }

  // Exact multi-bounce ricochet tracer shared by live preview, mini-map, and tests
  function traceRicochetPath(map, ox, oy, angle, enemies, enemyBolts, opts) {
    var maxBounces = (opts && opts.maxBounces !== undefined) ? opts.maxBounces : MAX_BOUNCES;
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    var curX = ox;
    var curY = oy;
    var segments = [];
    var hitInfo = { type: 'wall', bounces: 0, damage: 1, enemyId: null, boltId: null, x: ox, y: oy, isShielded: false };
    var ignoreEnemyId = (opts && opts.ignoreEnemyId !== undefined) ? opts.ignoreEnemyId : -1;

    for (var b = 0; b <= maxBounces; b++) {
      var wallHit = castRay(map, curX, curY, dx, dy, 36);
      var bestDist = wallHit.dist;
      var bestType = 'wall';
      var bestEnemy = null;
      var bestBolt = null;

      if (enemies && enemies.length) {
        for (var i = 0; i < enemies.length; i++) {
          var e = enemies[i];
          if (!e.alive || (b === 0 && e.id === ignoreEnemyId)) continue;
          var te = rayCircleHit(curX, curY, dx, dy, bestDist, e.x, e.y, ENEMY_RADIUS);
          if (te >= 0 && te < bestDist) {
            bestDist = te;
            bestType = 'enemy';
            bestEnemy = e;
            bestBolt = null;
          }
        }
      }

      if (enemyBolts && enemyBolts.length) {
        for (var j = 0; j < enemyBolts.length; j++) {
          var eb = enemyBolts[j];
          if (!eb.alive || eb.deflected) continue;
          var tb = rayCircleHit(curX, curY, dx, dy, bestDist, eb.x, eb.y, PARRY_RADIUS);
          if (tb >= 0 && tb < bestDist) {
            bestDist = tb;
            bestType = 'bolt';
            bestBolt = eb;
            bestEnemy = null;
          }
        }
      }

      var ex = curX + dx * bestDist;
      var ey = curY + dy * bestDist;
      segments.push({
        x1: curX,
        y1: curY,
        x2: ex,
        y2: ey,
        dx: dx,
        dy: dy,
        dist: bestDist,
        bounce: b,
        hitType: bestType,
        nx: bestType === 'wall' ? wallHit.nx : -dx,
        ny: bestType === 'wall' ? wallHit.ny : -dy,
        isMirrorHit: bestType === 'wall' && wallHit.isMirror
      });

      if (bestType === 'bolt') {
        hitInfo = {
          type: 'bolt',
          bounces: b,
          damage: bounceDamage(b),
          enemyId: null,
          boltId: bestBolt.id,
          x: ex,
          y: ey,
          isShielded: false
        };
        break;
      }

      if (bestType === 'enemy') {
        var shielded = bestEnemy.type === 'aegis' && isFrontShieldHit(dx, dy, bestEnemy.angle);
        hitInfo = {
          type: shielded ? 'shield' : 'enemy',
          bounces: b,
          damage: shielded ? 0 : bounceDamage(b),
          enemyId: bestEnemy.id,
          boltId: null,
          x: ex,
          y: ey,
          isShielded: shielded
        };
        break;
      }

      hitInfo = {
        type: 'wall',
        bounces: b,
        damage: bounceDamage(b),
        enemyId: null,
        boltId: null,
        x: ex,
        y: ey,
        isShielded: false
      };

      if (wallHit.isMirror && b < maxBounces) {
        var ref = reflectVec(dx, dy, wallHit.nx, wallHit.ny);
        var rlen = Math.hypot(ref.dx, ref.dy) || 1;
        dx = ref.dx / rlen;
        dy = ref.dy / rlen;
        curX = wallHit.hx + wallHit.nx * 0.0025;
        curY = wallHit.hy + wallHit.ny * 0.0025;
      } else {
        break;
      }
    }

    return { segments: segments, hit: hitInfo };
  }

  // Distance from point (px, py) to segment (ax, ay)-(bx, by)
  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    var abx = bx - ax;
    var aby = by - ay;
    var lenSq = abx * abx + aby * aby;
    var t = lenSq < 1e-12 ? 0 : clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    var cx = ax + abx * t;
    var cy = ay + aby * t;
    return Math.hypot(px - cx, py - cy);
  }

  function isPositionBlocked(map, px, py, radius) {
    var minX = Math.floor(px - radius);
    var maxX = Math.floor(px + radius);
    var minY = Math.floor(py - radius);
    var maxY = Math.floor(py + radius);
    for (var ty = minY; ty <= maxY; ty++) {
      for (var tx = minX; tx <= maxX; tx++) {
        var tile = getTile(map, tx, ty);
        if (tile === TILE_EMPTY) continue;
        if (tile === TILE_DIAG_SLASH) {
          if (pointToSegmentDist(px, py, tx, ty + 1, tx + 1, ty) < radius + 0.07) return true;
        } else if (tile === TILE_DIAG_BACK) {
          if (pointToSegmentDist(px, py, tx, ty, tx + 1, ty + 1) < radius + 0.07) return true;
        } else {
          var cx = clamp(px, tx, tx + 1);
          var cy = clamp(py, ty, ty + 1);
          if (Math.hypot(px - cx, py - cy) < radius) return true;
        }
      }
    }
    return false;
  }

  // Smooth collision-resolved movement
  function moveWithCollision(map, x, y, dx, dy, radius) {
    var nx = x + dx;
    var ny = y;
    if (isPositionBlocked(map, nx, ny, radius)) nx = x;
    ny = y + dy;
    if (isPositionBlocked(map, nx, ny, radius)) ny = y;
    return { x: nx, y: ny };
  }

  // Line-of-sight helper (no enemy blocking, ignores diagonal mirrors only? No, walls+mirrors block)
  function hasClearLOS(map, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var d = Math.hypot(dx, dy);
    if (d < 1e-4) return true;
    var hit = castRay(map, x1, y1, dx / d, dy / d, d - 0.08);
    return hit.dist >= d - 0.09;
  }

  // Connectivity check via flood fill (treats diagonal mirrors as passable across halves only if not fully blocked)
  function checkConnectivity(map, sx, sy, targets) {
    var visited = {};
    var queue = [[Math.floor(sx), Math.floor(sy)]];
    visited[queue[0][0] + ',' + queue[0][1]] = true;
    while (queue.length > 0) {
      var cur = queue.shift();
      var cx = cur[0], cy = cur[1];
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = cx + dirs[i][0];
        var ny = cy + dirs[i][1];
        var key = nx + ',' + ny;
        if (visited[key]) continue;
        var t = getTile(map, nx, ny);
        if (t === TILE_EMPTY) {
          visited[key] = true;
          queue.push([nx, ny]);
        }
      }
    }
    var unreachable = [];
    for (var j = 0; j < targets.length; j++) {
      var tgt = targets[j];
      var k = Math.floor(tgt.x) + ',' + Math.floor(tgt.y);
      if (!visited[k]) unreachable.push(tgt);
    }
    return unreachable;
  }

  // ---------------------------------------------------------------------------
  // 8 HANDCRAFTED TACTICAL GLASS ROOMS + ROOM 0 ("GLASS RANGE")
  // ---------------------------------------------------------------------------
  var ROOMS = [
    {
      id: 0,
      code: 'TUT',
      name: 'GLASS RANGE',
      parS: 18, parA: 28, parB: 45,
      isTutorial: true,
      spawn: { x: 5.5, y: 7.8, angle: -Math.PI / 2 },
      map: parseMap([
        '##MMMMMMM##',
        '#M/.....\\M#',
        '#M.......M#',
        '#M.......M#',
        '#M...X...M#',
        '#.........#',
        '#.........#',
        '#.........#',
        '#.........#',
        '###########'
      ]),
      enemies: [] // Managed dynamically per tutorial step
    },
    {
      id: 1,
      code: 'R01',
      name: 'FIRST REFLECTION',
      parS: 5.5, parA: 9.0, parB: 16.0,
      spawn: { x: 5.5, y: 8.2, angle: -Math.PI / 2 },
      map: parseMap([
        '##MMMMMMM##',
        '#M/.....\\M#',
        '#M.......M#',
        '#M...X...M#',
        '#.........#',
        '#..X...X..#',
        '#.........#',
        '#.........#',
        '#.........#',
        '###########'
      ]),
      enemies: [
        { type: 'trooper', x: 3.5, y: 4.5 },
        { type: 'aegis', x: 5.5, y: 2.2 }
      ]
    },
    {
      id: 2,
      code: 'R02',
      name: 'BEVEL GALLERY',
      parS: 6.5, parA: 11.0, parB: 19.0,
      spawn: { x: 6.0, y: 8.6, angle: -Math.PI / 2 },
      map: parseMap([
        '###MMMMMM###',
        '#M/......\\M#',
        '#M........M#',
        '#M..X..X..M#',
        '#M........M#',
        '#..\\..../..#',
        '#..........#',
        '#...X..X...#',
        '#..........#',
        '############'
      ]),
      enemies: [
        { type: 'trooper', x: 2.5, y: 6.4 },
        { type: 'trooper', x: 9.5, y: 6.4 },
        { type: 'aegis', x: 6.0, y: 2.8 }
      ]
    },
    {
      id: 3,
      code: 'R03',
      name: 'CROSSFIRE ATRIUM',
      parS: 7.5, parA: 12.5, parB: 22.0,
      spawn: { x: 6.0, y: 9.2, angle: -Math.PI / 2 },
      map: parseMap([
        '##MMMMMMMM##',
        '#M/......\\M#',
        '#M........M#',
        '#M..M..M..M#',
        '#M........M#',
        '#...X..X...#',
        '#M........M#',
        '#M........M#',
        '#..........#',
        '#..........#',
        '############'
      ]),
      enemies: [
        { type: 'sniper', x: 2.5, y: 2.6 },
        { type: 'sniper', x: 9.5, y: 2.6 },
        { type: 'aegis', x: 6.0, y: 3.4 }
      ]
    },
    {
      id: 4,
      code: 'R04',
      name: 'TWIN PILLARS',
      parS: 8.0, parA: 13.0, parB: 23.0,
      spawn: { x: 6.5, y: 9.2, angle: -Math.PI / 2 },
      map: parseMap([
        '##MMMMMMMMM##',
        '#M/.......\\M#',
        '#M..X...X..M#',
        '#M.........M#',
        '#M....M....M#',
        '#M.........M#',
        '#...X...X...#',
        '#...........#',
        '#...........#',
        '#...........#',
        '#############'
      ]),
      enemies: [
        { type: 'aegis', x: 4.5, y: 3.5 },
        { type: 'aegis', x: 8.5, y: 3.5 },
        { type: 'trooper', x: 6.5, y: 6.5 }
      ]
    },
    {
      id: 5,
      code: 'R05',
      name: 'HALL OF MIRRORS',
      parS: 8.5, parA: 14.0, parB: 25.0,
      spawn: { x: 6.5, y: 10.2, angle: -Math.PI / 2 },
      map: parseMap([
        '##MMMMMMMMM##',
        '#M/.......\\M#',
        '#M..X...X..M#',
        '#M.........M#',
        '#M....X....M#',
        '#M..M...M..M#',
        '#M.........M#',
        '#M.........M#',
        '#...........#',
        '#...........#',
        '#...........#',
        '#############'
      ]),
      enemies: [
        { type: 'trooper', x: 3.5, y: 7.5 },
        { type: 'trooper', x: 9.5, y: 7.5 },
        { type: 'aegis', x: 6.5, y: 2.5 },
        { type: 'sniper', x: 6.5, y: 5.5 }
      ]
    },
    {
      id: 6,
      code: 'R06',
      name: 'PRISM VAULT',
      parS: 9.5, parA: 16.0, parB: 28.0,
      spawn: { x: 6.5, y: 10.2, angle: -Math.PI / 2 },
      map: parseMap([
        '###MMMMMMM###',
        '#M/.......\\M#',
        '#M.........M#',
        '#M..X...X..M#',
        '#M.........M#',
        '#M....X....M#',
        '#M.........M#',
        '#M..X...X..M#',
        '#M\\......./M#',
        '#...........#',
        '#...........#',
        '#############'
      ]),
      enemies: [
        { type: 'aegis', x: 3.5, y: 5.5 },
        { type: 'aegis', x: 9.5, y: 5.5 },
        { type: 'sniper', x: 3.2, y: 2.2 },
        { type: 'sniper', x: 9.8, y: 2.2 }
      ]
    },
    {
      id: 7,
      code: 'R07',
      name: 'ZERO-POINT CORRIDOR',
      parS: 10.5, parA: 18.0, parB: 32.0,
      spawn: { x: 7.0, y: 10.6, angle: -Math.PI / 2 },
      map: parseMap([
        '##MMMMMMMMMM##',
        '#M/........\\M#',
        '#M...X..X...M#',
        '#M..........M#',
        '#M.X..MM..X.M#',
        '#M..........M#',
        '#M..X....X..M#',
        '#M..........M#',
        '#M..........M#',
        '#............#',
        '#............#',
        '##############'
      ]),
      enemies: [
        { type: 'trooper', x: 4.5, y: 7.6 },
        { type: 'trooper', x: 9.5, y: 7.6 },
        { type: 'aegis', x: 4.0, y: 2.6 },
        { type: 'aegis', x: 10.0, y: 2.6 },
        { type: 'sniper', x: 7.0, y: 2.0 },
        { type: 'sniper', x: 7.0, y: 6.4 }
      ]
    },
    {
      id: 8,
      code: 'R08',
      name: 'OBSIDIAN BASILICA',
      parS: 12.5, parA: 21.0, parB: 38.0,
      spawn: { x: 7.5, y: 11.4, angle: -Math.PI / 2 },
      map: parseMap([
        '##MMMMMMMMMMM##',
        '#M/.........\\M#',
        '#M...........M#',
        '#M..X..X..X..M#',
        '#M...........M#',
        '#M..M..X..M..M#',
        '#M...........M#',
        '#M..X..X..X..M#',
        '#M...........M#',
        '#M\\........./M#',
        '#.............#',
        '#.............#',
        '###############'
      ]),
      enemies: [
        { type: 'trooper', x: 5.5, y: 8.5 },
        { type: 'trooper', x: 9.5, y: 8.5 },
        { type: 'aegis', x: 4.5, y: 4.5 },
        { type: 'aegis', x: 10.5, y: 4.5 },
        { type: 'sniper', x: 2.5, y: 2.4 },
        { type: 'sniper', x: 12.5, y: 2.4 },
        { type: 'sniper', x: 7.5, y: 1.9 }
      ]
    }
  ];

  // ---------------------------------------------------------------------------
  // PURE SIMULATION CORE (Headless / JSC testable)
  // ---------------------------------------------------------------------------
  function createRoomState(roomIndex, opts) {
    var roomDef = ROOMS[clamp(roomIndex, 0, ROOMS.length - 1)];
    var nextId = 1;
    var enemies = [];
    for (var i = 0; i < roomDef.enemies.length; i++) {
      var ed = roomDef.enemies[i];
      enemies.push({
        id: nextId++,
        type: ed.type,
        x: ed.x,
        y: ed.y,
        angle: Math.atan2(roomDef.spawn.y - ed.y, roomDef.spawn.x - ed.x),
        alive: true,
        hp: 1,
        fireCooldown: ed.type === 'sniper' ? 0.9 + i * 0.35 : 999,
        chargeAnim: 0,
        bobPhase: i * 1.3,
        flash: 0
      });
    }

    var state = {
      roomId: roomDef.id,
      roomDef: roomDef,
      map: roomDef.map,
      mode: (opts && opts.endless) ? 'endless' : (roomDef.isTutorial ? 'tutorial' : 'campaign'),
      wave: (opts && opts.wave) ? opts.wave : 1,
      player: {
        x: roomDef.spawn.x,
        y: roomDef.spawn.y,
        angle: roomDef.spawn.angle,
        vx: 0,
        vy: 0,
        hp: 1,
        alive: true,
        fireCooldown: 0,
        fireTimeBoost: 0,
        bobTime: 0,
        recoil: 0
      },
      timeScale: SLOW_MO_SCALE,
      targetTimeScale: SLOW_MO_SCALE,
      roomTime: 0,
      worldTime: 0,
      realTime: 0,
      hitstopTimer: 0,
      score: (opts && opts.carryScore) ? opts.carryScore : 0,
      bankKills: 0,
      novaKills: 0,
      parries: 0,
      deflects: 0,
      shotsFired: 0,
      nextId: nextId,
      enemies: enemies,
      playerBolts: [],
      enemyBolts: [],
      tracers: [],
      particles: [],
      callouts: [],
      events: [],
      tutorialStep: roomDef.isTutorial ? 1 : 0,
      tutorialDone: false,
      tutDodgeBoltId: -1,
      tutTransitionTimer: 0,
      screenShake: 0,
      flashAlpha: 0,
      flashColor: '#ffffff',
      hitmarkerTimer: 0,
      hitmarkerColor: '#00f0ff',
      hitmarkerLabel: '',
      status: 'playing', // 'playing' | 'cleared' | 'dead'
      preview: null
    };

    if (roomDef.isTutorial) {
      setupTutorialStep(state, 1);
    }

    state.preview = traceRicochetPath(state.map, state.player.x, state.player.y, state.player.angle, state.enemies, state.enemyBolts);
    return state;
  }

  function setupTutorialStep(state, step) {
    state.tutorialStep = step;
    state.enemies = [];
    state.enemyBolts = [];
    state.playerBolts = [];
    state.player.x = 5.5;
    state.player.y = 7.8;
    state.player.angle = -Math.PI / 2;
    state.tutDodgeBoltId = -1;

    if (step === 1) {
      state.enemies.push({
        id: state.nextId++,
        type: 'trooper',
        x: 5.5,
        y: 5.6,
        angle: Math.PI / 2,
        alive: true,
        hp: 1,
        fireCooldown: 999,
        chargeAnim: 0,
        bobPhase: 0,
        flash: 0
      });
    } else if (step === 2) {
      // Shielded Aegis Guard behind pillar (5,4), vulnerable to 1-bounce off / or \ bevel mirror!
      state.enemies.push({
        id: state.nextId++,
        type: 'aegis',
        x: 5.5,
        y: 2.8,
        angle: Math.PI / 2,
        alive: true,
        hp: 1,
        fireCooldown: 999,
        chargeAnim: 0,
        bobPhase: 0.7,
        flash: 0
      });
    } else if (step === 3) {
      // Spawn a slow crimson bolt approaching player in center-lane!
      var bId = state.nextId++;
      state.tutDodgeBoltId = bId;
      state.enemyBolts.push({
        id: bId,
        x: 5.5,
        y: 4.9,
        dx: 0,
        dy: 1,
        speed: 3.4,
        alive: true,
        deflected: false,
        ownerId: -1,
        life: 16,
        isTutorialBolt: true,
        bounces: 0
      });
    }
    state.events.push({ type: 'tutorial_step', step: step });
  }

  function createEndlessWave(wave, carryScore) {
    var arenaIds = [1, 2, 3, 4, 5, 6, 7, 8];
    var pick = arenaIds[(wave - 1) % arenaIds.length];
    var state = createRoomState(pick, { endless: true, wave: wave, carryScore: carryScore });
    // Augment enemies lightly as waves escalate
    var extra = Math.min(3, Math.floor((wave - 1) / 2));
    var candidates = [
      { x: 3.0, y: 3.0 }, { x: state.map.w - 3.0, y: 3.0 },
      { x: 2.5, y: 5.5 }, { x: state.map.w - 2.5, y: 5.5 },
      { x: state.map.w * 0.5, y: 2.1 }
    ];
    for (var i = 0; i < extra; i++) {
      var c = candidates[(wave + i) % candidates.length];
      if (!isPositionBlocked(state.map, c.x, c.y, ENEMY_RADIUS + 0.05)) {
        var tooClose = false;
        for (var j = 0; j < state.enemies.length; j++) {
          if (Math.hypot(state.enemies[j].x - c.x, state.enemies[j].y - c.y) < 1.1) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          var t = (i % 3 === 0) ? 'sniper' : ((i % 3 === 1) ? 'aegis' : 'trooper');
          state.enemies.push({
            id: state.nextId++,
            type: t,
            x: c.x,
            y: c.y,
            angle: Math.atan2(state.player.y - c.y, state.player.x - c.x),
            alive: true,
            hp: 1,
            fireCooldown: t === 'sniper' ? 1.1 + i * 0.4 : 999,
            chargeAnim: 0,
            bobPhase: i * 1.1,
            flash: 0
          });
        }
      }
    }
    return state;
  }

  function pushParticleBurst(state, x, y, z, count, color, speed, size, isShard) {
    if (!state.particles) return;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var elev = (Math.random() - 0.35) * 1.4;
      var sp = speed * (0.45 + Math.random() * 0.85);
      state.particles.push({
        x: x,
        y: y,
        z: z,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        vz: elev * sp * 0.85 + (isShard ? 1.1 : 0.4),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 11,
        life: 0,
        maxLife: isShard ? (0.85 + Math.random() * 0.9) : (0.25 + Math.random() * 0.25),
        size: size * (0.6 + Math.random() * 0.85),
        color: color,
        isShard: !!isShard
      });
    }
    if (state.particles.length > 260) {
      state.particles.splice(0, state.particles.length - 260);
    }
  }

  function pushCallout(state, x, y, z, text, color) {
    state.callouts.push({ x: x, y: y, z: z, text: text, color: color, life: 0, maxLife: 0.95 });
  }

  function firePlayerBolt(state) {
    if (state.status !== 'playing' || !state.player.alive) return false;
    if (state.player.fireCooldown > 0) return false;
    var p = state.player;
    var dx = Math.cos(p.angle);
    var dy = Math.sin(p.angle);
    var spawnX = p.x + dx * 0.32;
    var spawnY = p.y + dy * 0.32;
    if (isPositionBlocked(state.map, spawnX, spawnY, 0.05)) {
      spawnX = p.x;
      spawnY = p.y;
    }

    p.fireCooldown = 0.22;
    p.fireTimeBoost = 0.34;
    p.recoil = 1.0;
    state.shotsFired++;

    state.playerBolts.push({
      id: state.nextId++,
      x: spawnX,
      y: spawnY,
      dx: dx,
      dy: dy,
      speed: PLAYER_BOLT_SPEED,
      bounces: 0,
      alive: true,
      life: 3.5,
      ignoreEnemyId: -1,
      ignoreTimer: 0
    });

    state.events.push({ type: 'fire' });
    return true;
  }

  function damageEnemy(state, enemy, bounces, hitX, hitY, boltDirX, boltDirY, viaParry) {
    if (!enemy.alive) return;
    enemy.alive = false;
    var pts = viaParry ? 450 : (bounces >= 2 ? 600 : (bounces === 1 ? 300 : 120));
    if (enemy.type === 'aegis') pts += 150;
    if (enemy.type === 'sniper') pts += 100;
    state.score += pts;

    if (bounces >= 1) state.bankKills++;
    if (bounces >= 2) state.novaKills++;

    var shardColor = enemy.type === 'aegis' ? '#ff643b' : (enemy.type === 'sniper' ? '#ff2a6d' : '#ff3246');
    pushParticleBurst(state, enemy.x, enemy.y, 0.52, 26, shardColor, 3.6, 0.14, true);
    pushParticleBurst(state, enemy.x, enemy.y, 0.52, 10, '#f4f8ff', 4.2, 0.09, true);
    if (bounces >= 1) {
      pushParticleBurst(state, hitX, hitY, 0.52, 14, bounces >= 2 ? '#ffffff' : '#ffd43b', 4.8, 0.08, false);
    }

    var label = viaParry ? 'PARRY KILL!' : (bounces >= 2 ? 'NOVA 4×!' : (bounces === 1 ? 'BANK 2×!' : 'SHATTER'));
    var color = viaParry ? '#ffd43b' : (bounces >= 2 ? '#ffffff' : (bounces === 1 ? '#ffd43b' : '#00f0ff'));
    pushCallout(state, enemy.x, enemy.y, 0.85, label, color);

    state.hitstopTimer = Math.max(state.hitstopTimer, bounces >= 1 || viaParry ? 0.065 : 0.048);
    state.screenShake = Math.max(state.screenShake, bounces >= 2 ? 0.9 : (bounces === 1 ? 0.65 : 0.45));
    state.flashAlpha = bounces >= 2 ? 0.24 : 0.12;
    state.flashColor = color;
    state.hitmarkerTimer = 0.28;
    state.hitmarkerColor = color;
    state.hitmarkerLabel = label;

    state.events.push({ type: 'kill', enemyType: enemy.type, bounces: bounces, viaParry: !!viaParry });
  }

  function countAliveEnemies(state) {
    var c = 0;
    for (var i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].alive) c++;
    }
    return c;
  }

  function stepSimulation(state, input, rawDt) {
    rawDt = clamp(rawDt || 0.016, 0.0005, 0.05);
    state.realTime += rawDt;

    // Decay transient visual effects in real time
    state.screenShake = Math.max(0, state.screenShake - rawDt * 4.5);
    state.flashAlpha = Math.max(0, state.flashAlpha - rawDt * 2.2);
    state.hitmarkerTimer = Math.max(0, state.hitmarkerTimer - rawDt);
    state.player.recoil = Math.max(0, state.player.recoil - rawDt * 6.5);
    state.player.fireCooldown = Math.max(0, state.player.fireCooldown - rawDt);
    state.player.fireTimeBoost = Math.max(0, state.player.fireTimeBoost - rawDt);

    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - rawDt);
      return;
    }

    if (state.status !== 'playing') {
      // Allow shards to gently drift in slow-mo after clear
      stepParticles(state, rawDt * 0.28);
      return;
    }

    var p = state.player;
    // Turning
    if (input.turnDelta) {
      p.angle = normAngle(p.angle + input.turnDelta);
    }

    // Movement intent
    var fwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    var strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var moving = (fwd !== 0 || strafe !== 0);

    // Fire intent
    if (input.fire) {
      firePlayerBolt(state);
    }

    // SUPERHOT Dynamic Time-Freeze:
    // 0.08× when standing still and not firing, snapping smoothly to 1.0× when moving or firing!
    var prevTarget = state.targetTimeScale;
    state.targetTimeScale = (moving || p.fireTimeBoost > 0) ? 1.0 : SLOW_MO_SCALE;
    if (prevTarget !== state.targetTimeScale) {
      state.events.push({ type: 'time_shift', to: state.targetTimeScale });
    }
    var smoothRate = state.targetTimeScale > state.timeScale ? 18.0 : 12.0;
    state.timeScale += (state.targetTimeScale - state.timeScale) * (1 - Math.exp(-smoothRate * rawDt));

    var worldDt = rawDt * state.timeScale;
    state.worldTime += worldDt;
    if (moving || p.fireTimeBoost > 0 || state.tutorialStep === 0) {
      // Keep room timer ticking at world speed (so standing still freezes time AND score clock feels fair)
      state.roomTime += worldDt;
    }

    // Player movement runs in real-time feel when keys pressed
    var moveSpeed = 4.6;
    if (moving) {
      var len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;
      var cosA = Math.cos(p.angle);
      var sinA = Math.sin(p.angle);
      var vx = (cosA * fwd - sinA * strafe) * moveSpeed;
      var vy = (sinA * fwd + cosA * strafe) * moveSpeed;
      var moved = moveWithCollision(state.map, p.x, p.y, vx * rawDt, vy * rawDt, PLAYER_RADIUS);
      p.x = moved.x;
      p.y = moved.y;
      p.vx = vx;
      p.vy = vy;
      p.bobTime += rawDt * 11;
    } else {
      p.vx = 0;
      p.vy = 0;
      p.bobTime += rawDt * 0.8;
    }

    // Update enemies (in worldDt!)
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!e.alive) continue;
      e.bobPhase += worldDt * 3.0;
      e.flash = Math.max(0, e.flash - worldDt * 4);
      var toPlayerAng = Math.atan2(p.y - e.y, p.x - e.x);
      var diff = normAngle(toPlayerAng - e.angle);
      var turnSpeed = e.type === 'aegis' ? 3.2 : 4.2;
      e.angle = normAngle(e.angle + clamp(diff, -turnSpeed * worldDt, turnSpeed * worldDt));

      if (e.type === 'sniper') {
        var canSee = hasClearLOS(state.map, e.x, e.y, p.x, p.y);
        e.fireCooldown -= worldDt;
        if (canSee) {
          e.chargeAnim = clamp(1 - e.fireCooldown / 1.1, 0, 1);
        } else {
          e.chargeAnim = Math.max(0, e.chargeAnim - worldDt * 2);
        }
        if (e.fireCooldown <= 0 && canSee) {
          var sdx = Math.cos(toPlayerAng);
          var sdy = Math.sin(toPlayerAng);
          state.enemyBolts.push({
            id: state.nextId++,
            x: e.x + sdx * 0.36,
            y: e.y + sdy * 0.36,
            dx: sdx,
            dy: sdy,
            speed: ENEMY_BOLT_SPEED,
            alive: true,
            deflected: false,
            ownerId: e.id,
            life: 7.5,
            isTutorialBolt: false,
            bounces: 0
          });
          e.fireCooldown = 2.4;
          e.chargeAnim = 0;
          state.events.push({ type: 'enemy_fire' });
        }
      }
    }

    // Update player crystal bolts (continuous swept raycast!)
    // Bolts glide dramatically at min 0.26× time even in freeze so bank shots never stall awkwardly
    var boltDt = rawDt * Math.max(state.timeScale, 0.26);
    for (var pb = 0; pb < state.playerBolts.length; pb++) {
      var bolt = state.playerBolts[pb];
      if (!bolt.alive) continue;
      bolt.life -= boltDt;
      if (bolt.ignoreTimer > 0) {
        bolt.ignoreTimer -= boltDt;
        if (bolt.ignoreTimer <= 0) bolt.ignoreEnemyId = -1;
      }
      if (bolt.life <= 0) { bolt.alive = false; continue; }

      var remDist = bolt.speed * boltDt;
      var safety = 0;
      while (remDist > 1e-5 && bolt.alive && safety < 5) {
        safety++;
        var wallHit = castRay(state.map, bolt.x, bolt.y, bolt.dx, bolt.dy, remDist + 0.02);
        var segDist = Math.min(remDist, wallHit.dist);
        var hitEnemy = null;
        var hitEnemyT = segDist;
        var hitBolt = null;
        var hitBoltT = segDist;

        for (var ei = 0; ei < state.enemies.length; ei++) {
          var en = state.enemies[ei];
          if (!en.alive || en.id === bolt.ignoreEnemyId) continue;
          var te = rayCircleHit(bolt.x, bolt.y, bolt.dx, bolt.dy, hitEnemyT, en.x, en.y, ENEMY_RADIUS);
          if (te >= 0 && te < hitEnemyT) {
            hitEnemyT = te;
            hitEnemy = en;
          }
        }

        for (var bi = 0; bi < state.enemyBolts.length; bi++) {
          var eb = state.enemyBolts[bi];
          if (!eb.alive || eb.deflected) continue;
          var tb = rayCircleHit(bolt.x, bolt.y, bolt.dx, bolt.dy, hitBoltT, eb.x, eb.y, PARRY_RADIUS);
          if (tb >= 0 && tb < hitBoltT) {
            hitBoltT = tb;
            hitBolt = eb;
          }
        }

        if (hitBolt && hitBoltT <= hitEnemyT) {
          var px = bolt.x + bolt.dx * hitBoltT;
          var py = bolt.y + bolt.dy * hitBoltT;
          state.tracers.push({ x1: bolt.x, y1: bolt.y, x2: px, y2: py, bounces: bolt.bounces, life: 0, maxLife: 0.45 });
          // Deflect the crimson shard straight back at shooter or along player shot!
          hitBolt.deflected = true;
          hitBolt.speed = 14.5;
          var aimDx = bolt.dx;
          var aimDy = bolt.dy;
          var bestAim = null;
          var bestDot = 0.25;
          for (var k = 0; k < state.enemies.length; k++) {
            var cand = state.enemies[k];
            if (!cand.alive) continue;
            var cdx = cand.x - px;
            var cdy = cand.y - py;
            var cd = Math.hypot(cdx, cdy) || 1;
            var dotAim = (cdx / cd) * bolt.dx + (cdy / cd) * bolt.dy;
            if ((cand.id === hitBolt.ownerId || dotAim > bestDot) && hasClearLOS(state.map, px, py, cand.x, cand.y)) {
              if (cand.id === hitBolt.ownerId) {
                bestAim = { dx: cdx / cd, dy: cdy / cd };
                break;
              }
              bestDot = dotAim;
              bestAim = { dx: cdx / cd, dy: cdy / cd };
            }
          }
          if (bestAim) { aimDx = bestAim.dx; aimDy = bestAim.dy; }
          hitBolt.dx = aimDx;
          hitBolt.dy = aimDy;
          hitBolt.x = px + aimDx * 0.08;
          hitBolt.y = py + aimDy * 0.08;
          hitBolt.bounces = 1;
          state.parries++;
          state.score += 250;
          state.hitstopTimer = 0.055;
          state.screenShake = 0.7;
          state.flashAlpha = 0.2;
          state.flashColor = '#ffd43b';
          state.hitmarkerTimer = 0.3;
          state.hitmarkerColor = '#ffd43b';
          state.hitmarkerLabel = 'PARRY!';
          pushParticleBurst(state, px, py, 0.5, 18, '#ffd43b', 4.5, 0.09, false);
          pushParticleBurst(state, px, py, 0.5, 12, '#ff4d6d', 3.4, 0.08, true);
          pushCallout(state, px, py, 0.78, 'PARRY!', '#ffd43b');
          state.events.push({ type: 'parry' });

          if (state.tutorialStep === 3 && hitBolt.isTutorialBolt) {
            state.tutTransitionTimer = 0.55;
            hitBolt.alive = false;
          }
          bolt.alive = false;
          break;
        }

        if (hitEnemy) {
          var hx = bolt.x + bolt.dx * hitEnemyT;
          var hy = bolt.y + bolt.dy * hitEnemyT;
          state.tracers.push({ x1: bolt.x, y1: bolt.y, x2: hx, y2: hy, bounces: bolt.bounces, life: 0, maxLife: 0.55 });

          if (hitEnemy.type === 'aegis' && isFrontShieldHit(bolt.dx, bolt.dy, hitEnemy.angle)) {
            // Deflect off front shield!
            var snx = Math.cos(hitEnemy.angle);
            var sny = Math.sin(hitEnemy.angle);
            var dRef = reflectVec(bolt.dx, bolt.dy, snx, sny);
            var rLen = Math.hypot(dRef.dx, dRef.dy) || 1;
            bolt.dx = dRef.dx / rLen;
            bolt.dy = dRef.dy / rLen;
            bolt.x = hx + snx * 0.1;
            bolt.y = hy + sny * 0.1;
            bolt.ignoreEnemyId = hitEnemy.id;
            bolt.ignoreTimer = 0.16;
            state.deflects++;
            hitEnemy.flash = 1.0;
            pushParticleBurst(state, hx, hy, 0.54, 14, '#ffb74d', 4.2, 0.07, false);
            pushCallout(state, hx, hy, 0.85, 'DEFLECTED!', '#ffae52');
            state.hitmarkerTimer = 0.22;
            state.hitmarkerColor = '#ffae52';
            state.hitmarkerLabel = 'SHIELD!';
            state.events.push({ type: 'shield_deflect' });
            remDist -= hitEnemyT;
            continue;
          }

          damageEnemy(state, hitEnemy, bolt.bounces, hx, hy, bolt.dx, bolt.dy, false);
          bolt.alive = false;
          break;
        }

        if (wallHit.dist <= remDist + 1e-4) {
          state.tracers.push({ x1: bolt.x, y1: bolt.y, x2: wallHit.hx, y2: wallHit.hy, bounces: bolt.bounces, life: 0, maxLife: 0.52 });
          if (wallHit.isMirror && bolt.bounces < MAX_BOUNCES) {
            bolt.bounces++;
            var ref = reflectVec(bolt.dx, bolt.dy, wallHit.nx, wallHit.ny);
            var rl = Math.hypot(ref.dx, ref.dy) || 1;
            bolt.dx = ref.dx / rl;
            bolt.dy = ref.dy / rl;
            bolt.x = wallHit.hx + wallHit.nx * 0.004;
            bolt.y = wallHit.hy + wallHit.ny * 0.004;
            var tier = bounceTier(bolt.bounces);
            pushParticleBurst(state, wallHit.hx, wallHit.hy, 0.5, 10, tier.color, 3.2, 0.07, false);
            state.events.push({ type: 'bounce', bounce: bolt.bounces });
            remDist -= wallHit.dist;
            continue;
          } else {
            pushParticleBurst(state, wallHit.hx, wallHit.hy, 0.5, 8, bounceTier(bolt.bounces).color, 2.5, 0.06, false);
            state.events.push({ type: 'wall_hit' });
            bolt.alive = false;
            break;
          }
        } else {
          var nxPos = bolt.x + bolt.dx * remDist;
          var nyPos = bolt.y + bolt.dy * remDist;
          state.tracers.push({ x1: bolt.x, y1: bolt.y, x2: nxPos, y2: nyPos, bounces: bolt.bounces, life: 0, maxLife: 0.25 });
          bolt.x = nxPos;
          bolt.y = nyPos;
          remDist = 0;
        }
      }
    }

    // Update enemy crimson bolts (and deflected gold bolts!)
    for (var ebIdx = 0; ebIdx < state.enemyBolts.length; ebIdx++) {
      var eBolt = state.enemyBolts[ebIdx];
      if (!eBolt.alive) continue;
      eBolt.life -= worldDt;
      if (eBolt.life <= 0) { eBolt.alive = false; continue; }

      var moveD = eBolt.speed * worldDt;
      var wHit = castRay(state.map, eBolt.x, eBolt.y, eBolt.dx, eBolt.dy, moveD + 0.02);

      if (eBolt.deflected) {
        // Deflected crimson-gold shard damages any enemy!
        var dHit = false;
        for (var eci = 0; eci < state.enemies.length; eci++) {
          var targetE = state.enemies[eci];
          if (!targetE.alive) continue;
          var td = rayCircleHit(eBolt.x, eBolt.y, eBolt.dx, eBolt.dy, Math.min(moveD, wHit.dist), targetE.x, targetE.y, ENEMY_RADIUS + 0.05);
          if (td >= 0) {
            damageEnemy(state, targetE, 1, eBolt.x + eBolt.dx * td, eBolt.y + eBolt.dy * td, eBolt.dx, eBolt.dy, true);
            eBolt.alive = false;
            dHit = true;
            break;
          }
        }
        if (dHit) continue;
      } else {
        // Check player hit (generous dodge window in tutorial)
        var tp = rayCircleHit(eBolt.x, eBolt.y, eBolt.dx, eBolt.dy, Math.min(moveD, wHit.dist), p.x, p.y, PLAYER_RADIUS * 0.82);
        if (tp >= 0) {
          if (state.tutorialStep === 3) {
            // Reset step 3 bolt gently instead of punishing tutorial player!
            eBolt.alive = false;
            setupTutorialStep(state, 3);
            state.events.push({ type: 'tut_retry' });
            continue;
          }
          p.alive = false;
          state.status = 'dead';
          state.flashAlpha = 0.45;
          state.flashColor = '#ff2240';
          state.screenShake = 1.0;
          state.events.push({ type: 'player_hit' });
          eBolt.alive = false;
          break;
        }
      }

      if (wHit.dist <= moveD + 1e-3) {
        if (wHit.isMirror && eBolt.bounces < 2) {
          eBolt.bounces++;
          var eref = reflectVec(eBolt.dx, eBolt.dy, wHit.nx, wHit.ny);
          var elen = Math.hypot(eref.dx, eref.dy) || 1;
          eBolt.dx = eref.dx / elen;
          eBolt.dy = eref.dy / elen;
          eBolt.x = wHit.hx + wHit.nx * 0.01;
          eBolt.y = wHit.hy + wHit.ny * 0.01;
        } else {
          pushParticleBurst(state, wHit.hx, wHit.hy, 0.5, 6, eBolt.deflected ? '#ffd43b' : '#ff3246', 2.0, 0.06, false);
          eBolt.alive = false;
          if (state.tutorialStep === 3 && eBolt.isTutorialBolt) {
            state.tutTransitionTimer = 0.25;
          }
        }
      } else {
        eBolt.x += eBolt.dx * moveD;
        eBolt.y += eBolt.dy * moveD;
        // Tutorial Step 3: dodging past player depth completes step 3!
        if (state.tutorialStep === 3 && eBolt.isTutorialBolt && eBolt.y > p.y + 0.55) {
          state.tutTransitionTimer = 0.35;
          eBolt.alive = false;
        }
      }
    }

    // Prune dead bolts
    state.playerBolts = state.playerBolts.filter(function (b) { return b.alive; });
    state.enemyBolts = state.enemyBolts.filter(function (b) { return b.alive; });

    // Update tracers & callouts
    for (var ti = state.tracers.length - 1; ti >= 0; ti--) {
      state.tracers[ti].life += rawDt;
      if (state.tracers[ti].life >= state.tracers[ti].maxLife) state.tracers.splice(ti, 1);
    }
    for (var ci = state.callouts.length - 1; ci >= 0; ci--) {
      state.callouts[ci].life += rawDt;
      state.callouts[ci].z += rawDt * 0.28;
      if (state.callouts[ci].life >= state.callouts[ci].maxLife) state.callouts.splice(ci, 1);
    }

    stepParticles(state, worldDt);

    // Tutorial progression
    if (state.mode === 'tutorial') {
      if (state.tutorialStep === 1 && countAliveEnemies(state) === 0) {
        if (state.tutTransitionTimer <= 0) state.tutTransitionTimer = 0.55;
        else {
          state.tutTransitionTimer -= rawDt;
          if (state.tutTransitionTimer <= 0) setupTutorialStep(state, 2);
        }
      } else if (state.tutorialStep === 2 && countAliveEnemies(state) === 0) {
        if (state.tutTransitionTimer <= 0) state.tutTransitionTimer = 0.65;
        else {
          state.tutTransitionTimer -= rawDt;
          if (state.tutTransitionTimer <= 0) setupTutorialStep(state, 3);
        }
      } else if (state.tutorialStep === 3 && state.tutTransitionTimer > 0) {
        state.tutTransitionTimer -= rawDt;
        if (state.tutTransitionTimer <= 0) {
          state.tutorialDone = true;
          state.status = 'cleared';
          state.events.push({ type: 'tutorial_complete' });
        }
      }
    } else if (countAliveEnemies(state) === 0 && state.status === 'playing') {
      state.status = 'cleared';
      state.events.push({ type: 'room_clear' });
    }

    // Update live ricochet sightline preview
    state.preview = traceRicochetPath(state.map, p.x, p.y, p.angle, state.enemies, state.enemyBolts);
  }

  function stepParticles(state, worldDt) {
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var pt = state.particles[i];
      pt.life += worldDt;
      if (pt.life >= pt.maxLife) {
        state.particles.splice(i, 1);
        continue;
      }
      if (pt.isShard) pt.vz -= 6.5 * worldDt;
      pt.x += pt.vx * worldDt;
      pt.y += pt.vy * worldDt;
      pt.z += pt.vz * worldDt;
      pt.rot += pt.vrot * worldDt;
      if (pt.z < 0.03) {
        pt.z = 0.03;
        pt.vz *= -0.35;
        pt.vx *= 0.68;
        pt.vy *= 0.68;
      }
    }
  }

  function computeRoomRank(roomDef, timeSec, bankKills, parries) {
    var effective = Math.max(0.5, timeSec - bankKills * 0.45 - parries * 0.6);
    if (effective <= roomDef.parS) return { grade: 'S', stars: 3 };
    if (effective <= roomDef.parA) return { grade: 'A', stars: 2 };
    return { grade: 'B', stars: 1 };
  }

  var MirrorlockCore = {
    INTERNAL_W: INTERNAL_W,
    INTERNAL_H: INTERNAL_H,
    MAX_BOUNCES: MAX_BOUNCES,
    ENEMY_SHIELD_COS: ENEMY_SHIELD_COS,
    SLOW_MO_SCALE: SLOW_MO_SCALE,
    TILE_EMPTY: TILE_EMPTY,
    TILE_WALL: TILE_WALL,
    TILE_PILLAR: TILE_PILLAR,
    TILE_MIRROR: TILE_MIRROR,
    TILE_DIAG_SLASH: TILE_DIAG_SLASH,
    TILE_DIAG_BACK: TILE_DIAG_BACK,
    ROOMS: ROOMS,
    parseMap: parseMap,
    isMirrorTile: isMirrorTile,
    isDiagonalTile: isDiagonalTile,
    bounceDamage: bounceDamage,
    bounceTier: bounceTier,
    reflectVec: reflectVec,
    isFrontShieldHit: isFrontShieldHit,
    castRay: castRay,
    traceRicochetPath: traceRicochetPath,
    isPositionBlocked: isPositionBlocked,
    moveWithCollision: moveWithCollision,
    checkConnectivity: checkConnectivity,
    hasClearLOS: hasClearLOS,
    createRoomState: createRoomState,
    createEndlessWave: createEndlessWave,
    setupTutorialStep: setupTutorialStep,
    firePlayerBolt: firePlayerBolt,
    stepSimulation: stepSimulation,
    computeRoomRank: computeRoomRank
  };

  if (root) root.MirrorlockCore = MirrorlockCore;

  // Stop here in headless environments (JSC / tests)
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  // ===========================================================================
  // PROCEDURAL WEB AUDIO ENGINE (Safe & unguarded-error free)
  // ===========================================================================
  var AudioEngine = {
    ctx: null,
    muted: false,
    lastTimeShiftState: 0.08,
    lastShiftAt: 0,
    unlock: function () {
      if (this.muted) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended' && this.ctx.resume) {
          var p = this.ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        }
      } catch (e) {}
    },
    toggleMute: function () {
      this.muted = !this.muted;
      return this.muted;
    },
    _tone: function (freq, endFreq, dur, type, vol, delay) {
      if (this.muted || !this.ctx) return;
      try {
        var now = this.ctx.currentTime + (delay || 0);
        var osc = this.ctx.createOscillator();
        var gain = this.ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {}
    },
    _noise: function (dur, filterFreq, vol, delay) {
      if (this.muted || !this.ctx) return;
      try {
        var now = this.ctx.currentTime + (delay || 0);
        var len = Math.max(128, Math.floor(this.ctx.sampleRate * dur));
        var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        var src = this.ctx.createBufferSource();
        src.buffer = buf;
        var filt = this.ctx.createBiquadFilter();
        filt.type = 'highpass';
        filt.frequency.setValueAtTime(filterFreq, now);
        var gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(filt);
        filt.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
      } catch (e) {}
    },
    fire: function () {
      this.unlock();
      this._tone(420, 95, 0.14, 'triangle', 0.22);
      this._tone(1280, 620, 0.09, 'sine', 0.12);
      this._noise(0.06, 2200, 0.14);
    },
    bounce: function (count) {
      this.unlock();
      var notes = [1046.5, 1318.5, 1568.0, 2093.0];
      var f = notes[clamp(count, 0, notes.length - 1)];
      this._tone(f, f * 1.015, 0.22, 'sine', 0.16);
      this._tone(f * 2, f * 2.01, 0.12, 'triangle', 0.06);
    },
    shatter: function (bounces) {
      this.unlock();
      this._noise(0.24, 1800, 0.22);
      this._tone(160, 46, 0.18, 'triangle', 0.22);
      var base = bounces >= 2 ? 1760 : (bounces === 1 ? 1480 : 1175);
      this._tone(base, base * 0.85, 0.2, 'sine', 0.1, 0.01);
      this._tone(base * 1.33, base * 1.25, 0.18, 'sine', 0.08, 0.045);
      this._tone(base * 1.66, base * 1.5, 0.22, 'sine', 0.06, 0.09);
    },
    deflect: function () {
      this.unlock();
      this._tone(780, 320, 0.14, 'square', 0.09);
      this._tone(1920, 1180, 0.16, 'triangle', 0.09);
    },
    parry: function () {
      this.unlock();
      this._tone(880, 1760, 0.16, 'sine', 0.18);
      this._tone(1320, 2640, 0.24, 'triangle', 0.1, 0.02);
      this._noise(0.08, 3200, 0.12);
    },
    enemyFire: function () {
      this.unlock();
      this._tone(260, 120, 0.16, 'sawtooth', 0.07);
    },
    timeShift: function (to) {
      var now = performance.now ? performance.now() : Date.now();
      if (now - this.lastShiftAt < 180 || to === this.lastTimeShiftState) return;
      this.lastShiftAt = now;
      this.lastTimeShiftState = to;
      if (to < 0.5) {
        this._tone(165, 58, 0.22, 'sine', 0.14);
      } else {
        this._tone(64, 150, 0.16, 'sine', 0.12);
      }
    },
    clear: function () {
      this.unlock();
      this._tone(523.25, 523.25, 0.35, 'triangle', 0.12, 0.0);
      this._tone(659.25, 659.25, 0.38, 'triangle', 0.11, 0.07);
      this._tone(783.99, 783.99, 0.42, 'sine', 0.11, 0.14);
      this._tone(1046.5, 1046.5, 0.55, 'sine', 0.12, 0.22);
    },
    dead: function () {
      this.unlock();
      this._noise(0.32, 900, 0.24);
      this._tone(140, 42, 0.38, 'sawtooth', 0.15);
    }
  };

  // ===========================================================================
  // LOCAL STORAGE (Safely wrapped)
  // ===========================================================================
  var STORAGE_KEY = 'mirrorlock_save_v1';
  var saveData = { rooms: {}, tutorialDone: false, bestWave: 0, bestEndlessScore: 0 };

  function loadSave() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          saveData.rooms = parsed.rooms || {};
          saveData.tutorialDone = !!parsed.tutorialDone;
          saveData.bestWave = parsed.bestWave || 0;
          saveData.bestEndlessScore = parsed.bestEndlessScore || 0;
        }
      }
    } catch (e) {}
  }

  function persistSave() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (e) {}
  }

  loadSave();

  // ===========================================================================
  // CANVAS & RENDERER (480x270 Uint32Array Z-buffered DDA + 1-Bounce Mirror)
  // ===========================================================================
  var rayCanvas = document.getElementById('rayCanvas');
  var overlayCanvas = document.getElementById('overlayCanvas');
  var minimapCanvas = document.getElementById('minimapCanvas');
  var rayCtx = rayCanvas ? rayCanvas.getContext('2d') : null;
  var ovCtx = overlayCanvas ? overlayCanvas.getContext('2d') : null;
  var mmCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

  var rayImgData = rayCtx ? rayCtx.createImageData(INTERNAL_W, INTERNAL_H) : null;
  var rayBuf32 = rayImgData ? new Uint32Array(rayImgData.data.buffer) : null;
  var zBuffer = new Float32Array(INTERNAL_W);

  function packABGR(r, g, b) {
    return (0xFF000000 | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
  }

  // Fallback roundRect helper for older browsers
  function drawRoundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // Precomputed 64x64 architectural textures [r, g, b]
  var TEX_SIZE = 64;
  var texGallery = new Uint8Array(TEX_SIZE * TEX_SIZE * 3);
  var texObsidian = new Uint8Array(TEX_SIZE * TEX_SIZE * 3);

  function buildTextures() {
    for (var y = 0; y < TEX_SIZE; y++) {
      for (var x = 0; x < TEX_SIZE; x++) {
        var idx = (y * TEX_SIZE + x) * 3;
        var grain = (((x * 37 + y * 91) ^ (x * 13)) & 7) - 3;

        // 1. Minimalist sunlit white gallery wall + obsidian baseboard + subtle seam grid
        var wr = 236 + grain, wg = 241 + grain, wb = 246 + grain;
        if (y >= TEX_SIZE - 5) {
          // Obsidian architectural baseboard trim
          wr = 24; wg = 31; wb = 43;
        } else if (y === TEX_SIZE - 6) {
          wr = 175; wg = 190; wb = 206;
        } else if (y <= 3) {
          // Recessed skylight shadow cornice
          wr = 192; wg = 205; wb = 220;
        } else if (x === 0 || x === 63 || y === 32) {
          // Subtle architectural concrete panel seam
          wr = 208; wg = 217; wb = 227;
        } else if (x === 31 && y > 32 && y < TEX_SIZE - 6) {
          wr = 222; wg = 229; wb = 237;
        } else if (y === 14 && (x % 8 < 7)) {
          // Sleek minimalist accent hairline stripe
          wr = 222; wg = 232; wb = 242;
        }
        texGallery[idx] = clamp(wr, 0, 255);
        texGallery[idx + 1] = clamp(wg, 0, 255);
        texGallery[idx + 2] = clamp(wb, 0, 255);

        // 2. Obsidian structural monolith pillar with brushed vertical grain & silver chamfer
        var brush = (((x * 19) & 15) - 7) * 0.6;
        var or = 24 + brush, og = 31 + brush, ob = 42 + brush;
        if (x <= 1 || x >= 62) {
          // Chamfered crisp silver edge
          or = 104; og = 122; ob = 142;
        } else if (y === 2 || y === 61 || y === 31 || y === 32) {
          // Structural recess band
          or = 44; og = 58; ob = 76;
        } else if (y >= 6 && y <= 8 && x > 6 && x < 58) {
          or = 58; og = 78; ob = 98;
        }
        texObsidian[idx] = clamp(or, 0, 255);
        texObsidian[idx + 1] = clamp(og, 0, 255);
        texObsidian[idx + 2] = clamp(ob, 0, 255);
      }
    }
  }
  buildTextures();

  function sampleWallRGB(tile, u, v, side, dist, freezeT, fogR, fogG, fogB) {
    var tx = clamp(Math.floor(u * TEX_SIZE), 0, TEX_SIZE - 1);
    var ty = clamp(Math.floor(v * TEX_SIZE), 0, TEX_SIZE - 1);
    var idx = (ty * TEX_SIZE + tx) * 3;
    var r, g, b;
    if (tile === TILE_PILLAR) {
      r = texObsidian[idx];
      g = texObsidian[idx + 1];
      b = texObsidian[idx + 2];
    } else {
      r = texGallery[idx];
      g = texGallery[idx + 1];
      b = texGallery[idx + 2];
      // Directional gallery shading (gives instant 3D depth)
      var shade = side === 0 ? 0.90 : 1.0;
      r *= shade; g *= shade; b *= shade;
      // Subtle icy-cyan tint in time-freeze
      r = lerp(r, r * 0.86, freezeT);
      g = lerp(g, g * 0.98 + 8, freezeT);
      b = lerp(b, b * 1.04 + 22, freezeT);
    }
    var fog = clamp((dist - 1.5) / 17.5, 0, 0.72);
    return [lerp(r, fogR, fog), lerp(g, fogG, fog), lerp(b, fogB, fog)];
  }

  // Render full 480×270 raycasted gallery with REAL 1-BOUNCE MIRROR REFLECTIONS + enemy reflections!
  function renderRaycaster(state, camX, camY, camAngle, fovScale, realTime) {
    if (!rayBuf32 || !rayCtx || !rayImgData) return;
    var dirX = Math.cos(camAngle);
    var dirY = Math.sin(camAngle);
    // Camera plane perpendicular to dir (fovScale 0.66 ≈ ~67° horizontal)
    var planeX = -dirY * fovScale;
    var planeY = dirX * fovScale;

    var freezeT = clamp((0.65 - state.timeScale) / 0.57, 0, 1);
    var fogR = lerp(220, 184, freezeT);
    var fogG = lerp(230, 224, freezeT);
    var fogB = lerp(240, 245, freezeT);

    // Subtle vertical camera bounce from walking
    var bobOffset = Math.round(Math.sin(state.player.bobTime) * (state.player.vx !== 0 || state.player.vy !== 0 ? 2.5 : 0.6));
    var horizon = (INTERNAL_H >> 1) + bobOffset;

    // 1. Floor & Ceiling scanlines
    var rdx0 = dirX - planeX;
    var rdy0 = dirY - planeY;
    var rdx1 = dirX + planeX;
    var rdy1 = dirY + planeY;
    var posZ = INTERNAL_H * 0.5;

    for (var y = 0; y < INTERNAL_H; y++) {
      var pRow = y - horizon;
      var isFloor = pRow >= 0;
      var rowDist = pRow === 0 ? 200 : Math.abs(posZ / pRow);
      var fStepX = rowDist * (rdx1 - rdx0) / INTERNAL_W;
      var fStepY = rowDist * (rdy1 - rdy0) / INTERNAL_W;
      var fx = camX + rowDist * rdx0;
      var fy = camY + rowDist * rdy0;
      var fog = clamp((rowDist - 1.2) / 14.5, 0, 0.86);
      var rowOff = y * INTERNAL_W;

      for (var x = 0; x < INTERNAL_W; x++) {
        var fracX = fx - Math.floor(fx);
        var fracY = fy - Math.floor(fy);
        var cr, cg, cb;
        if (isFloor) {
          // Honed obsidian-slate museum floor with crisp architectural grid seams & specular light strip
          var tileAlt = ((Math.floor(fx) + Math.floor(fy)) & 1) === 0;
          var seam = (fracX < 0.032 || fracY < 0.032);
          var shaft = (fracX > 0.34 && fracX < 0.66) && (Math.floor(fy) % 2 === 0);
          cr = tileAlt ? 34 : 42;
          cg = tileAlt ? 42 : 51;
          cb = tileAlt ? 54 : 64;
          if (seam) { cr += 28; cg += 38; cb += 48; }
          if (shaft) { cr += 18; cg += 26; cb += 34; }
          if (freezeT > 0.05) {
            cb += 16 * freezeT;
            cg += 8 * freezeT;
          }
        } else {
          // Sunlit gallery ceiling with recessed daylight panels
          var inPanel = (fracX > 0.2 && fracX < 0.8 && fracY > 0.25 && fracY < 0.75);
          if (inPanel) {
            cr = lerp(254, 218, freezeT);
            cg = lerp(253, 245, freezeT);
            cb = lerp(248, 255, freezeT);
          } else {
            cr = lerp(206, 174, freezeT);
            cg = lerp(216, 208, freezeT);
            cb = lerp(228, 232, freezeT);
            if (fracX < 0.04 || fracY < 0.04) { cr -= 18; cg -= 16; cb -= 12; }
          }
        }
        rayBuf32[rowOff + x] = packABGR(
          lerp(cr, fogR, fog),
          lerp(cg, fogG, fog),
          lerp(cb, fogB, fog)
        );
        fx += fStepX;
        fy += fStepY;
      }
    }

    // 2. Column-by-column raycast with real 1-bounce reflections on flat & 45° mirrors
    var shimmerShift = realTime * 0.45;
    for (var col = 0; col < INTERNAL_W; col++) {
      var camXNorm = (2 * col) / INTERNAL_W - 1;
      var rayDX = dirX + planeX * camXNorm;
      var rayDY = dirY + planeY * camXNorm;
      var hit = castRay(state.map, camX, camY, rayDX, rayDY, 34);
      var perpDist = Math.max(0.05, hit.dist);
      zBuffer[col] = perpDist;

      var lineH = Math.floor(INTERNAL_H / perpDist);
      var drawStart = Math.max(0, horizon - (lineH >> 1));
      var drawEnd = Math.min(INTERNAL_H - 1, horizon + (lineH >> 1));
      var wallTop = horizon - (lineH >> 1);
      var invLineH = lineH > 0 ? 1 / lineH : 1;

      if (!hit.isMirror) {
        var tx = clamp(Math.floor(hit.texU * TEX_SIZE), 0, TEX_SIZE - 1);
        var fogW = clamp((perpDist - 1.5) / 17.5, 0, 0.72);
        var isPillar = hit.tile === TILE_PILLAR;
        var tex = isPillar ? texObsidian : texGallery;
        var shade = (isPillar ? 1.0 : (hit.side === 0 ? 0.89 : 1.0));
        for (var sy = drawStart; sy <= drawEnd; sy++) {
          var v = (sy - wallTop) * invLineH;
          var ty = clamp(Math.floor(v * TEX_SIZE), 0, TEX_SIZE - 1);
          var tIdx = (ty * TEX_SIZE + tx) * 3;
          var rr = tex[tIdx] * shade;
          var gg = tex[tIdx + 1] * shade;
          var bb = tex[tIdx + 2] * shade;
          if (!isPillar && freezeT > 0.02) {
            rr = lerp(rr, rr * 0.86, freezeT);
            gg = lerp(gg, gg * 0.98 + 8, freezeT);
            bb = lerp(bb, bb * 1.04 + 22, freezeT);
          }
          rayBuf32[sy * INTERNAL_W + col] = packABGR(
            lerp(rr, fogR, fogW),
            lerp(gg, fogG, fogW),
            lerp(bb, fogB, fogW)
          );
        }
      } else {
        // Real-time 1-bounce raytraced reflection inside the Cyan Mirror!
        var rLen0 = Math.hypot(rayDX, rayDY) || 1;
        var udx = rayDX / rLen0;
        var udy = rayDY / rLen0;
        var ref = reflectVec(udx, udy, hit.nx, hit.ny);
        var rStartX = hit.hx + hit.nx * 0.004;
        var rStartY = hit.hy + hit.ny * 0.004;
        var refHit = castRay(state.map, rStartX, rStartY, ref.dx, ref.dy, 24);
        var refTotalDist = perpDist + refHit.dist;

        // Check if an alive enemy prism is visible inside the reflected ray!
        var refEnemyDist = refHit.dist;
        var refEnemyType = null;
        for (var ei = 0; ei < state.enemies.length; ei++) {
          var en = state.enemies[ei];
          if (!en.alive) continue;
          var te = rayCircleHit(rStartX, rStartY, ref.dx, ref.dy, refEnemyDist, en.x, en.y, ENEMY_RADIUS * 0.92);
          if (te >= 0 && te < refEnemyDist) {
            refEnemyDist = te;
            refEnemyType = en.type;
          }
        }

        var edgeX = hit.texU < 0.065 || hit.texU > 0.935;
        var fogM = clamp((perpDist - 1.5) / 18.5, 0, 0.56);
        var isDiag = isDiagonalTile(hit.tile);
        var refH = Math.max(1, Math.floor(INTERNAL_H / Math.max(0.2, refTotalDist)));
        var refTop = horizon - (refH >> 1);
        var refBot = horizon + (refH >> 1);
        var enH = refEnemyType ? Math.max(1, Math.floor(INTERNAL_H * 0.72 / Math.max(0.2, perpDist + refEnemyDist))) : 0;
        var enTop = horizon - (enH >> 1);
        var enBot = horizon + (enH >> 1);

        // Pre-sample reflected wall color if needed
        var refWallRGB = null;
        if (!refHit.isMirror) {
          refWallRGB = sampleWallRGB(refHit.tile, refHit.texU, 0.5, refHit.side, refTotalDist, freezeT, fogR, fogG, fogB);
        }

        for (var my = drawStart; my <= drawEnd; my++) {
          var mv = (my - wallTop) * invLineH;
          var isFrame = edgeX || mv < 0.055 || mv > 0.945;
          if (isFrame) {
            // Sleek metallic chrome + bright cyan neon edge frame
            var rimGlow = (mv < 0.025 || mv > 0.975 || hit.texU < 0.025 || hit.texU > 0.975);
            var fr = rimGlow ? 120 : 28;
            var fg = rimGlow ? 248 : 98;
            var fb = rimGlow ? 255 : 132;
            rayBuf32[my * INTERNAL_W + col] = packABGR(
              lerp(fr, fogR, fogM * 0.7),
              lerp(fg, fogG, fogM * 0.7),
              lerp(fb, fogB, fogM * 0.7)
            );
            continue;
          }

          // Sample reflected environment (enemy prism, reflected wall, reflected ceiling, reflected floor)
          var rrM, ggM, bbM;
          if (refEnemyType && my >= enTop && my <= enBot) {
            // Crisp crimson/amber silhouette reflected inside the cyan mirror!
            rrM = refEnemyType === 'aegis' ? 255 : 255;
            ggM = refEnemyType === 'aegis' ? 128 : 52;
            bbM = refEnemyType === 'aegis' ? 68 : 78;
          } else if (my < refTop) {
            rrM = 205; ggM = 236; bbM = 250;
          } else if (my > refBot) {
            rrM = 28; ggM = 58; bbM = 78;
          } else if (refHit.isMirror) {
            // Deep infinity mirror shimmer!
            rrM = 40; ggM = 218; bbM = 246;
          } else {
            rrM = refWallRGB[0];
            ggM = refWallRGB[1];
            bbM = refWallRGB[2];
          }

          // Blend reflected scene with crisp cyan glass tint + diagonal animated shimmer band!
          var sheen = Math.sin((hit.texU * 6.0 + mv * 3.8 + shimmerShift) * Math.PI);
          var glint = sheen > 0.86 ? (sheen - 0.86) * 5.2 : 0;
          var tintR = isDiag ? 22 : 12;
          var tintG = isDiag ? 216 : 196;
          var tintB = isDiag ? 248 : 238;
          var glassR = rrM * 0.56 + tintR * 0.44 + glint * 145;
          var glassG = ggM * 0.56 + tintG * 0.44 + glint * 155;
          var glassB = bbM * 0.56 + tintB * 0.44 + glint * 165;

          // Subtle diagonal glass grid guide line for unmistakable readability
          if (Math.abs((hit.texU * 4) % 1 - 0.5) < 0.015 || Math.abs((mv * 4) % 1 - 0.5) < 0.015) {
            glassR += 18; glassG += 42; glassB += 48;
          }

          rayBuf32[my * INTERNAL_W + col] = packABGR(
            clamp(lerp(glassR, fogR, fogM), 0, 255),
            clamp(lerp(glassG, fogG, fogM), 0, 255),
            clamp(lerp(glassB, fogB, fogM), 0, 255)
          );
        }
      }
    }

    rayCtx.putImageData(rayImgData, 0, 0);
  }

  // Project a 3D world point (wx, wy, wz where floor=0, eye=0.5, ceiling=1.0) to overlay canvas coords
  function projectPoint(wx, wy, wz, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio) {
    var relX = wx - camX;
    var relY = wy - camY;
    var det = planeX * dirY - dirX * planeY;
    if (Math.abs(det) < 1e-8) return null;
    var invDet = 1.0 / det;
    var tx = invDet * (dirY * relX - dirX * relY);
    var ty = invDet * (-planeY * relX + planeX * relY); // forward depth
    if (ty <= 0.08) return null;
    var screenX = (W * 0.5) * (1 + tx / ty);
    var screenY = H * horizonRatio - ((wz - 0.5) * H) / ty;
    return { x: screenX, y: screenY, z: ty, sx: tx / ty };
  }

  // Build clipped horizontal path of visible Z-buffer strips for crisp wall occlusion!
  function clipVisibleSpan(ctx, col0, col1, dist, W, H) {
    var scaleX = W / INTERNAL_W;
    var c0 = clamp(Math.floor(col0), 0, INTERNAL_W - 1);
    var c1 = clamp(Math.ceil(col1), 0, INTERNAL_W - 1);
    var any = false;
    ctx.beginPath();
    var inRun = false;
    var runStart = c0;
    for (var c = c0; c <= c1; c++) {
      var vis = dist < zBuffer[c] + 0.06;
      if (vis && !inRun) {
        inRun = true;
        runStart = c;
      } else if (!vis && inRun) {
        ctx.rect(runStart * scaleX, 0, (c - runStart) * scaleX + 1, H);
        any = true;
        inRun = false;
      }
    }
    if (inRun) {
      ctx.rect(runStart * scaleX, 0, (c1 - runStart + 1) * scaleX + 1, H);
      any = true;
    }
    if (any) ctx.clip();
    return any;
  }

  // Draw Z-clipped 3D faceted low-poly enemy crystal figure!
  function drawEnemyVector(ctx, enemy, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, realTime) {
    var bob = Math.sin(enemy.bobPhase) * 0.03;
    var p = projectPoint(enemy.x, enemy.y, 0.5 + bob, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio);
    if (!p || p.z > 28) return;
    var scale = H / p.z;
    if (scale < 6) return;

    var halfW = scale * 0.34;
    var colCenter = (p.x / W) * INTERNAL_W;
    var colRad = (halfW / W) * INTERNAL_W * 1.15;

    ctx.save();
    if (!clipVisibleSpan(ctx, colCenter - colRad, colCenter + colRad, p.z, W, H)) {
      ctx.restore();
      return;
    }

    var cx = p.x;
    var cy = p.y;
    var pulse = 0.85 + 0.15 * Math.sin(realTime * 6 + enemy.id);
    var isFlashing = enemy.flash > 0.1;

    // Ground contact shadow ellipse
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + scale * 0.44, halfW * 0.72, scale * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    if (enemy.type === 'trooper') {
      // Faceted crimson glass humanoid crystal prism
      var topY = cy - scale * 0.38;
      var shY = cy - scale * 0.16;
      var waistY = cy + scale * 0.12;
      var botY = cy + scale * 0.41;

      // Body facets (left lit, right shaded)
      ctx.fillStyle = isFlashing ? '#ffffff' : '#ff2a43';
      ctx.beginPath();
      ctx.moveTo(cx, shY);
      ctx.lineTo(cx - halfW * 0.62, shY + scale * 0.08);
      ctx.lineTo(cx - halfW * 0.34, waistY);
      ctx.lineTo(cx, botY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isFlashing ? '#ffe8ec' : '#b80f28';
      ctx.beginPath();
      ctx.moveTo(cx, shY);
      ctx.lineTo(cx + halfW * 0.62, shY + scale * 0.08);
      ctx.lineTo(cx + halfW * 0.34, waistY);
      ctx.lineTo(cx, botY);
      ctx.closePath();
      ctx.fill();

      // Head octahedron
      ctx.fillStyle = '#ff4b5e';
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - halfW * 0.28, shY - scale * 0.08);
      ctx.lineTo(cx, shY + scale * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#990c20';
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx + halfW * 0.28, shY - scale * 0.08);
      ctx.lineTo(cx, shY + scale * 0.02);
      ctx.closePath();
      ctx.fill();

      // Crisp crystal edges
      ctx.strokeStyle = 'rgba(255, 220, 225, 0.85)';
      ctx.lineWidth = Math.max(1, scale * 0.015);
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx + halfW * 0.28, shY - scale * 0.08);
      ctx.lineTo(cx, shY + scale * 0.02);
      ctx.lineTo(cx - halfW * 0.28, shY - scale * 0.08);
      ctx.closePath();
      ctx.moveTo(cx - halfW * 0.62, shY + scale * 0.08);
      ctx.lineTo(cx, shY);
      ctx.lineTo(cx + halfW * 0.62, shY + scale * 0.08);
      ctx.lineTo(cx + halfW * 0.34, waistY);
      ctx.lineTo(cx, botY);
      ctx.lineTo(cx - halfW * 0.34, waistY);
      ctx.closePath();
      ctx.stroke();
    } else if (enemy.type === 'aegis') {
      // Heavy obsidian-crimson prism guard + bright glowing front energy shield!
      var gTop = cy - scale * 0.42;
      var gBot = cy + scale * 0.42;
      var angleToCam = Math.atan2(camY - enemy.y, camX - enemy.x);
      var facingDiff = Math.cos(normAngle(enemy.angle - angleToCam));
      var showingFront = facingDiff > 0.28;

      // Core dark armored crystal body
      ctx.fillStyle = '#251a22';
      ctx.beginPath();
      ctx.moveTo(cx, gTop);
      ctx.lineTo(cx - halfW * 0.72, cy - scale * 0.14);
      ctx.lineTo(cx - halfW * 0.56, gBot - scale * 0.1);
      ctx.lineTo(cx, gBot);
      ctx.lineTo(cx + halfW * 0.56, gBot - scale * 0.1);
      ctx.lineTo(cx + halfW * 0.72, cy - scale * 0.14);
      ctx.closePath();
      ctx.fill();

      // Crimson vulnerable inner crystal core
      ctx.fillStyle = '#ff384c';
      ctx.beginPath();
      ctx.moveTo(cx, cy - scale * 0.28);
      ctx.lineTo(cx - halfW * 0.36, cy);
      ctx.lineTo(cx, cy + scale * 0.28);
      ctx.lineTo(cx + halfW * 0.36, cy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 190, 196, 0.85)';
      ctx.lineWidth = Math.max(1.1, scale * 0.016);
      ctx.stroke();

      if (showingFront) {
        // Bright translucent energy-glass FRONT SHIELD (unmistakably says: BANK OFF A MIRROR!)
        ctx.save();
        ctx.fillStyle = isFlashing ? 'rgba(255, 220, 130, 0.78)' : 'rgba(255, 175, 70, 0.28)';
        ctx.strokeStyle = isFlashing ? '#ffffff' : 'rgba(255, 200, 96, 0.96)';
        ctx.lineWidth = Math.max(2, scale * 0.032);
        ctx.shadowColor = '#ffaa33';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(cx - halfW * 0.78, cy - scale * 0.28);
        ctx.lineTo(cx, cy - scale * 0.38);
        ctx.lineTo(cx + halfW * 0.78, cy - scale * 0.28);
        ctx.lineTo(cx + halfW * 0.68, cy + scale * 0.3);
        ctx.lineTo(cx, cy + scale * 0.4);
        ctx.lineTo(cx - halfW * 0.68, cy + scale * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Diagonal shield chevrons
        ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
        ctx.lineWidth = Math.max(1, scale * 0.014);
        ctx.beginPath();
        ctx.moveTo(cx - halfW * 0.42, cy - scale * 0.14);
        ctx.lineTo(cx, cy - scale * 0.24);
        ctx.lineTo(cx + halfW * 0.42, cy - scale * 0.14);
        ctx.moveTo(cx - halfW * 0.36, cy + scale * 0.08);
        ctx.lineTo(cx, cy + scale * 0.2);
        ctx.lineTo(cx + halfW * 0.36, cy + scale * 0.08);
        ctx.stroke();
        ctx.restore();
      }
    } else if (enemy.type === 'sniper') {
      // Hovering faceted diamond prism with rotating orbital ring + charge flare!
      var r = scale * 0.32;
      var spin = realTime * 2.2 + enemy.id;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(255, 64, 112, 0.85)';
      ctx.lineWidth = Math.max(1.2, scale * 0.02);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.15, r * 0.34, Math.sin(spin) * 0.45, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ff1e56';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(-r * 0.72, 0);
      ctx.lineTo(0, r * 1.25);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#8e0a2f';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(0, r * 1.25);
      ctx.closePath();
      ctx.fill();

      // Bright laser charge core
      var chargeR = r * (0.18 + enemy.chargeAnim * 0.42) * pulse;
      ctx.fillStyle = enemy.chargeAnim > 0.65 ? '#ffffff' : '#ff99b8';
      ctx.shadowColor = '#ff1e56';
      ctx.shadowBlur = 12 + enemy.chargeAnim * 18;
      ctx.beginPath();
      ctx.arc(0, 0, chargeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawBoltVector(ctx, bolt, isPlayer, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, realTime) {
    var p = projectPoint(bolt.x, bolt.y, 0.5, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio);
    if (!p || p.z > 28) return;
    var scale = H / p.z;
    var col = (p.x / W) * INTERNAL_W;
    if (p.z >= zBuffer[clamp(Math.floor(col), 0, INTERNAL_W - 1)] + 0.08) return;

    var color, core, rad;
    if (isPlayer) {
      var tier = bounceTier(bolt.bounces);
      color = tier.color;
      core = '#ffffff';
      rad = Math.max(4, scale * (0.095 + bolt.bounces * 0.025));
    } else if (bolt.deflected) {
      color = '#ffd43b';
      core = '#ffffff';
      rad = Math.max(5, scale * 0.14);
    } else {
      color = '#ff2244';
      core = '#ffe0e6';
      rad = Math.max(5, scale * 0.13);
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(realTime * (isPlayer ? 8 : 3.2) + bolt.id);
    ctx.shadowColor = color;
    ctx.shadowBlur = isPlayer ? (16 + bolt.bounces * 8) : 18;

    // Sharp faceted shard diamond
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -rad * 1.45);
    ctx.lineTo(rad * 0.72, 0);
    ctx.lineTo(0, rad * 1.45);
    ctx.lineTo(-rad * 0.72, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(0, -rad * 0.78);
    ctx.lineTo(rad * 0.36, 0);
    ctx.lineTo(0, rad * 0.78);
    ctx.lineTo(-rad * 0.36, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Draw a 3D line segment clipped smoothly against near plane & coarse Z-buffer
  function draw3DSegment(ctx, x1, y1, z1, x2, y2, z2, color, width, alpha, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, dashed) {
    var steps = 10;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([8, 7]);
    var started = false;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var wx = lerp(x1, x2, t);
      var wy = lerp(y1, y2, t);
      var wz = lerp(z1, z2, t);
      var pt = projectPoint(wx, wy, wz, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio);
      if (!pt) { started = false; continue; }
      var col = clamp(Math.floor((pt.x / W) * INTERNAL_W), 0, INTERNAL_W - 1);
      if (pt.z > zBuffer[col] + 0.14) { started = false; continue; }
      if (!started) {
        ctx.moveTo(pt.x, pt.y);
        started = true;
      } else {
        ctx.lineTo(pt.x, pt.y);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  // Render full DPR Vector Overlay (Enemies, Bolts, Sightlines, Shards, Gun Viewmodel, Reticle, Vignette)
  function renderOverlay(state, camX, camY, camAngle, fovScale, realTime, isTitle, aimFocus) {
    if (!ovCtx || !overlayCanvas) return;
    var W = overlayCanvas.width;
    var H = overlayCanvas.height;
    var ctx = ovCtx;
    ctx.clearRect(0, 0, W, H);

    var dirX = Math.cos(camAngle);
    var dirY = Math.sin(camAngle);
    var planeX = -dirY * fovScale;
    var planeY = dirX * fovScale;
    var bobOffset = Math.round(Math.sin(state.player.bobTime) * (state.player.vx !== 0 || state.player.vy !== 0 ? 2.5 : 0.6));
    var horizonRatio = 0.5 + bobOffset / INTERNAL_H;

    // 1. Subtle slow-mo glacial frost vignette + crisp radial lines
    var freezeT = clamp((0.65 - state.timeScale) / 0.57, 0, 1);
    if (freezeT > 0.02) {
      var vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.30, W * 0.5, H * 0.5, Math.max(W, H) * 0.66);
      vig.addColorStop(0, 'rgba(0, 229, 255, 0)');
      vig.addColorStop(1, 'rgba(0, 168, 224, ' + (0.26 * freezeT).toFixed(3) + ')');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Active decaying laser tracers (bank shot glory!)
    for (var ti = 0; ti < state.tracers.length; ti++) {
      var tr = state.tracers[ti];
      var a = clamp(1 - tr.life / tr.maxLife, 0, 1);
      var tier = bounceTier(tr.bounces);
      draw3DSegment(ctx, tr.x1, tr.y1, 0.5, tr.x2, tr.y2, 0.5, tier.color, tier.width * 2.1, a * 0.85, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, false);
      draw3DSegment(ctx, tr.x1, tr.y1, 0.5, tr.x2, tr.y2, 0.5, '#ffffff', Math.max(1, tier.width * 0.8), a * 0.95, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, false);
    }

    // 3. Live 3D Ricochet Aim Sightline & Lock Marker!
    if (!isTitle && state.preview && state.preview.segments.length > 0 && (state.timeScale < 0.65 || aimFocus || state.preview.hit.type === 'enemy' || state.preview.hit.type === 'bolt')) {
      var prev = state.preview;
      var sightAlpha = (state.timeScale < 0.55 || aimFocus) ? 0.78 : 0.36;
      for (var si = 0; si < prev.segments.length; si++) {
        var seg = prev.segments[si];
        var stier = bounceTier(seg.bounce);
        // On first leg, start subtly offset below/right like weapon muzzle so sightline never crowds crosshair
        var sx1 = si === 0 ? seg.x1 + Math.cos(camAngle) * 0.25 : seg.x1;
        var sy1 = si === 0 ? seg.y1 + Math.sin(camAngle) * 0.25 : seg.y1;
        var sz1 = si === 0 ? 0.43 : 0.5;
        draw3DSegment(ctx, sx1, sy1, sz1, seg.x2, seg.y2, 0.5, stier.color, si === 0 ? 2 : 3.2, sightAlpha * (si === 0 ? 0.52 : 0.9), camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, si === 0);

        // Glowing mirror bounce marker dot right on the 3D Mirror Wall!
        if (seg.isMirrorHit) {
          var mp = projectPoint(seg.x2, seg.y2, 0.5, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio);
          if (mp && mp.z > 0.25 && mp.z < 26) {
            var mCol = clamp(Math.floor((mp.x / W) * INTERNAL_W), 0, INTERNAL_W - 1);
            if (mp.z <= zBuffer[mCol] + 0.22) {
              var nextTier = bounceTier(seg.bounce + 1);
              var mr = clamp(180 / mp.z, 5, 20);
              ctx.save();
              ctx.strokeStyle = prev.hit.type === 'enemy' && prev.hit.bounces >= 1 ? '#ffd43b' : nextTier.color;
              ctx.fillStyle = '#ffffff';
              ctx.lineWidth = 2.2;
              ctx.shadowColor = ctx.strokeStyle;
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.arc(mp.x, mp.y, mr, 0, Math.PI * 2);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(mp.x, mp.y, mr * 0.28, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }
      }
    }

    // 4. Sort & draw enemies + bolts back-to-front
    var drawList = [];
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!e.alive) continue;
      drawList.push({ kind: 'enemy', obj: e, distSq: (e.x - camX) * (e.x - camX) + (e.y - camY) * (e.y - camY) });
    }
    for (var j = 0; j < state.playerBolts.length; j++) {
      var pb = state.playerBolts[j];
      drawList.push({ kind: 'pbolt', obj: pb, distSq: (pb.x - camX) * (pb.x - camX) + (pb.y - camY) * (pb.y - camY) });
    }
    for (var k = 0; k < state.enemyBolts.length; k++) {
      var eb = state.enemyBolts[k];
      drawList.push({ kind: 'ebolt', obj: eb, distSq: (eb.x - camX) * (eb.x - camX) + (eb.y - camY) * (eb.y - camY) });
    }
    drawList.sort(function (a, b) { return b.distSq - a.distSq; });

    for (var dl = 0; dl < drawList.length; dl++) {
      var item = drawList[dl];
      if (item.kind === 'enemy') drawEnemyVector(ctx, item.obj, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, realTime);
      else if (item.kind === 'pbolt') drawBoltVector(ctx, item.obj, true, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, realTime);
      else drawBoltVector(ctx, item.obj, false, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio, realTime);
    }

    // 5. Flying 3D Glass Shard Particles (freeze gracefully in slow-mo!)
    for (var pi = 0; pi < state.particles.length; pi++) {
      var pt = state.particles[pi];
      var pp = projectPoint(pt.x, pt.y, pt.z, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio);
      if (!pp || pp.z > 24) continue;
      var pCol = clamp(Math.floor((pp.x / W) * INTERNAL_W), 0, INTERNAL_W - 1);
      if (pp.z > zBuffer[pCol] + 0.1) continue;
      var pa = clamp(1 - pt.life / pt.maxLife, 0, 1);
      var ps = Math.max(2, (pt.size * H) / pp.z);
      ctx.save();
      ctx.globalAlpha = pa;
      ctx.translate(pp.x, pp.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.isShard) {
        ctx.beginPath();
        ctx.moveTo(0, -ps);
        ctx.lineTo(ps * 0.72, ps * 0.55);
        ctx.lineTo(-ps * 0.48, ps * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else {
        ctx.fillRect(-ps * 0.5, -ps * 0.5, ps, ps);
      }
      ctx.restore();
    }

    // 6. World callouts
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var ci = 0; ci < state.callouts.length; ci++) {
      var co = state.callouts[ci];
      var cp = projectPoint(co.x, co.y, co.z, camX, camY, dirX, dirY, planeX, planeY, W, H, horizonRatio);
      if (!cp) continue;
      var ca = clamp(1 - co.life / co.maxLife, 0, 1);
      ctx.globalAlpha = ca;
      ctx.font = '800 ' + Math.round(clamp(H * 0.028, 12, 22)) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(8,14,22,0.75)';
      ctx.fillText(co.text, cp.x + 1.5, cp.y + 1.5);
      ctx.fillStyle = co.color;
      ctx.fillText(co.text, cp.x, cp.y);
    }
    ctx.restore();

    if (isTitle) return;

    // 7. Crystalline Rail Pistol Viewmodel (full DPR crisp minimalist weapon!)
    drawWeaponViewmodel(ctx, state, W, H, realTime);

    // 8. Center Aim Reticle + Bank-Shot Lock Feedback + Hitmarker
    drawReticle(ctx, state, W, H, realTime);

    // 9. Hit/kill screen flash
    if (state.flashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawWeaponViewmodel(ctx, state, W, H, realTime) {
    var scale = Math.min(W, H) / 720;
    var bobX = Math.sin(state.player.bobTime * 0.5) * 6 * scale * (state.player.vx !== 0 || state.player.vy !== 0 ? 1.5 : 0.25);
    var bobY = Math.abs(Math.cos(state.player.bobTime * 0.5)) * 7 * scale * (state.player.vx !== 0 || state.player.vy !== 0 ? 1.4 : 0.25);
    var recoil = state.player.recoil;

    var lockHit = state.preview ? state.preview.hit : null;
    var crystalColor = '#00e5ff';
    if (lockHit && lockHit.type === 'enemy') {
      crystalColor = lockHit.bounces >= 2 ? '#ffffff' : (lockHit.bounces === 1 ? '#ffd43b' : '#00f0ff');
    } else if (lockHit && lockHit.type === 'bolt') {
      crystalColor = '#ffd43b';
    } else if (lockHit && lockHit.type === 'shield') {
      crystalColor = '#ff9c54';
    }

    ctx.save();
    ctx.translate(W * 0.67 + bobX + recoil * 14 * scale, H * 0.89 + bobY + recoil * 28 * scale);
    ctx.rotate(-0.14 - recoil * 0.14);

    // Outer obsidian rail frame
    ctx.fillStyle = '#151c28';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo(-42 * scale, 110 * scale);
    ctx.lineTo(-26 * scale, -140 * scale);
    ctx.lineTo(14 * scale, -172 * scale);
    ctx.lineTo(54 * scale, -138 * scale);
    ctx.lineTo(68 * scale, 110 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleek white ceramic architectural side shroud
    ctx.fillStyle = '#eef3f8';
    ctx.beginPath();
    ctx.moveTo(-28 * scale, 48 * scale);
    ctx.lineTo(-22 * scale, -112 * scale);
    ctx.lineTo(6 * scale, -136 * scale);
    ctx.lineTo(36 * scale, -110 * scale);
    ctx.lineTo(32 * scale, 48 * scale);
    ctx.closePath();
    ctx.fill();

    // Glowing floating crystal core inside rail channel!
    var floatY = Math.sin(realTime * 5) * 3.5 * scale;
    ctx.save();
    ctx.shadowColor = crystalColor;
    ctx.shadowBlur = 22 * scale;
    ctx.fillStyle = crystalColor;
    ctx.beginPath();
    ctx.moveTo(8 * scale, -158 * scale + floatY);
    ctx.lineTo(-6 * scale, -108 * scale + floatY);
    ctx.lineTo(8 * scale, -56 * scale + floatY);
    ctx.lineTo(22 * scale, -108 * scale + floatY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(8 * scale, -142 * scale + floatY);
    ctx.lineTo(2 * scale, -108 * scale + floatY);
    ctx.lineTo(8 * scale, -74 * scale + floatY);
    ctx.lineTo(14 * scale, -108 * scale + floatY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Rail muzzle flash on fire
    if (recoil > 0.45) {
      var mAlpha = (recoil - 0.45) / 0.55;
      ctx.save();
      ctx.globalAlpha = mAlpha;
      ctx.fillStyle = '#9cf8ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 30 * scale;
      ctx.beginPath();
      ctx.arc(10 * scale, -172 * scale, (26 + mAlpha * 28) * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawReticle(ctx, state, W, H, realTime) {
    var cx = W * 0.5;
    var cy = H * 0.5;
    var scale = Math.min(W, H) / 720;
    var hit = state.preview ? state.preview.hit : { type: 'wall', bounces: 0 };

    var color = 'rgba(255, 255, 255, 0.9)';
    var label = '';
    var locked = false;

    if (hit.type === 'enemy') {
      locked = true;
      if (hit.bounces >= 2) { color = '#ffffff'; label = '4× NOVA LOCK'; }
      else if (hit.bounces === 1) { color = '#ffd43b'; label = '2× BANK LOCK'; }
      else { color = '#00f0ff'; label = 'LOCK'; }
    } else if (hit.type === 'bolt') {
      locked = true;
      color = '#ffd43b';
      label = 'PARRY!';
    } else if (hit.type === 'shield') {
      color = '#ff9c54';
      label = '✕ SHIELD — BANK IT!';
    } else if (state.preview && state.preview.segments.length > 1) {
      color = '#00e5ff';
      label = (state.preview.segments.length - 1) + '× MIRROR';
    }

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = locked ? 2.4 * scale : 1.7 * scale;
    if (locked || color === '#00e5ff') {
      ctx.shadowColor = color === '#ffffff' ? '#ffd43b' : color;
      ctx.shadowBlur = locked ? 14 * scale : 8 * scale;
    }

    // Precision crosshair pips
    var gap = (locked ? 9 : 7) * scale;
    var arm = (locked ? 16 : 12) * scale;
    ctx.beginPath();
    ctx.moveTo(cx - gap - arm, cy); ctx.lineTo(cx - gap, cy);
    ctx.moveTo(cx + gap, cy); ctx.lineTo(cx + gap + arm, cy);
    ctx.moveTo(cx, cy - gap - arm); ctx.lineTo(cx, cy - gap);
    ctx.moveTo(cx, cy + gap); ctx.lineTo(cx, cy + gap + arm);
    ctx.stroke();

    // Rotating lock diamond when aimed cleanly on a bank shot or parry!
    if (locked) {
      var dr = (15 + Math.sin(realTime * 14) * 2.5) * scale;
      ctx.beginPath();
      ctx.moveTo(cx, cy - dr);
      ctx.lineTo(cx + dr, cy);
      ctx.lineTo(cx, cy + dr);
      ctx.lineTo(cx - dr, cy);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    if (label) {
      ctx.font = '800 ' + Math.round(clamp(12 * scale, 10, 15)) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(6,12,20,0.72)';
      ctx.fillText(label, cx + 1, cy + 24 * scale + 1);
      ctx.fillStyle = color;
      ctx.fillText(label, cx, cy + 24 * scale);
    }

    // Crisp X hitmarker on kill / deflect / parry
    if (state.hitmarkerTimer > 0) {
      var hmA = clamp(state.hitmarkerTimer / 0.28, 0, 1);
      ctx.globalAlpha = hmA;
      ctx.strokeStyle = state.hitmarkerColor;
      ctx.lineWidth = 3 * scale;
      var h0 = 7 * scale;
      var h1 = 19 * scale;
      ctx.beginPath();
      ctx.moveTo(cx - h1, cy - h1); ctx.lineTo(cx - h0, cy - h0);
      ctx.moveTo(cx + h1, cy - h1); ctx.lineTo(cx + h0, cy - h0);
      ctx.moveTo(cx - h1, cy + h1); ctx.lineTo(cx - h0, cy + h0);
      ctx.moveTo(cx + h1, cy + h1); ctx.lineTo(cx + h0, cy + h0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Render Top-Right Tactical Bounce Mini-Map!
  function renderMinimap(state) {
    if (!mmCtx || !minimapCanvas) return;
    var W = minimapCanvas.width;
    var H = minimapCanvas.height;
    var ctx = mmCtx;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0c121b';
    ctx.fillRect(0, 0, W, H);

    var map = state.map;
    var pad = 8;
    var cell = Math.min((W - pad * 2) / map.w, (H - pad * 2) / map.h);
    var ox = (W - map.w * cell) * 0.5;
    var oy = (H - map.h * cell) * 0.5;

    for (var y = 0; y < map.h; y++) {
      for (var x = 0; x < map.w; x++) {
        var t = map.grid[y][x];
        var px = ox + x * cell;
        var py = oy + y * cell;
        if (t === TILE_WALL) {
          ctx.fillStyle = '#334052';
          ctx.fillRect(px, py, cell - 0.5, cell - 0.5);
        } else if (t === TILE_PILLAR) {
          ctx.fillStyle = '#18212e';
          ctx.fillRect(px, py, cell - 0.5, cell - 0.5);
          ctx.strokeStyle = '#60748e';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, cell - 1.5, cell - 1.5);
        } else if (t === TILE_MIRROR) {
          ctx.fillStyle = '#00d9f5';
          ctx.fillRect(px, py, cell - 0.5, cell - 0.5);
        } else if (t === TILE_DIAG_SLASH) {
          ctx.strokeStyle = '#5ef4ff';
          ctx.lineWidth = Math.max(2.4, cell * 0.24);
          ctx.beginPath();
          ctx.moveTo(px + 1, py + cell - 1);
          ctx.lineTo(px + cell - 1, py + 1);
          ctx.stroke();
        } else if (t === TILE_DIAG_BACK) {
          ctx.strokeStyle = '#5ef4ff';
          ctx.lineWidth = Math.max(2.4, cell * 0.24);
          ctx.beginPath();
          ctx.moveTo(px + 1, py + 1);
          ctx.lineTo(px + cell - 1, py + cell - 1);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fillRect(px, py, cell - 0.5, cell - 0.5);
        }
      }
    }

    // Live multi-bounce laser sightline on mini-map!
    if (state.preview && state.preview.segments.length > 0) {
      for (var si = 0; si < state.preview.segments.length; si++) {
        var seg = state.preview.segments[si];
        var tier = bounceTier(seg.bounce);
        ctx.save();
        ctx.strokeStyle = tier.color;
        ctx.lineWidth = si === 0 ? 1.6 : 2.3;
        ctx.shadowColor = tier.color;
        ctx.shadowBlur = si === 0 ? 4 : 8;
        ctx.beginPath();
        ctx.moveTo(ox + seg.x1 * cell, oy + seg.y1 * cell);
        ctx.lineTo(ox + seg.x2 * cell, oy + seg.y2 * cell);
        ctx.stroke();
        if (seg.isMirrorHit) {
          ctx.fillStyle = bounceTier(seg.bounce + 1).color;
          ctx.beginPath();
          ctx.arc(ox + seg.x2 * cell, oy + seg.y2 * cell, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      var ph = state.preview.hit;
      if (ph.type === 'enemy' || ph.type === 'bolt') {
        ctx.save();
        ctx.strokeStyle = ph.bounces >= 2 ? '#ffffff' : '#ffd43b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox + ph.x * cell, oy + ph.y * cell, cell * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Active enemy crimson bolts
    for (var bi = 0; bi < state.enemyBolts.length; bi++) {
      var eb = state.enemyBolts[bi];
      ctx.fillStyle = eb.deflected ? '#ffd43b' : '#ff3355';
      ctx.beginPath();
      ctx.arc(ox + eb.x * cell, oy + eb.y * cell, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies + visible front shield arcs
    for (var ei = 0; ei < state.enemies.length; ei++) {
      var e = state.enemies[ei];
      if (!e.alive) continue;
      var ex = ox + e.x * cell;
      var ey = oy + e.y * cell;
      if (e.type === 'aegis') {
        ctx.strokeStyle = '#ffaa3b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ex, ey, cell * 0.48, e.angle - 1.08, e.angle + 1.08);
        ctx.stroke();
      }
      ctx.fillStyle = e.type === 'sniper' ? '#ff2a78' : '#ff3b4f';
      ctx.beginPath();
      ctx.arc(ex, ey, cell * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player arrow
    var p = state.player;
    var pxp = ox + p.x * cell;
    var pyp = oy + p.y * cell;
    ctx.save();
    ctx.translate(pxp, pyp);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cell * 0.44, 0);
    ctx.lineTo(-cell * 0.32, -cell * 0.28);
    ctx.lineTo(-cell * 0.16, 0);
    ctx.lineTo(-cell * 0.32, cell * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ===========================================================================
  // GAME CONTROLLER, DOM WIRING & ROCK-SOLID INPUT
  // ===========================================================================
  var dom = {
    hud: document.getElementById('hud'),
    hudRoomCode: document.getElementById('hudRoomCode'),
    hudRoomName: document.getElementById('hudRoomName'),
    hudTimer: document.getElementById('hudTimer'),
    hudEnemies: document.getElementById('hudEnemies'),
    hudScore: document.getElementById('hudScore'),
    timeChip: document.getElementById('timeChip'),
    timeChipText: document.getElementById('timeChipText'),
    lockBadge: document.getElementById('lockBadge'),
    tutorialBanner: document.getElementById('tutorialBanner'),
    tutStepLabel: document.getElementById('tutStepLabel'),
    tutStepText: document.getElementById('tutStepText'),
    announceBanner: document.getElementById('announceBanner'),
    pointerHint: document.getElementById('pointerHint'),
    titleOverlay: document.getElementById('titleOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    pauseRoomInfo: document.getElementById('pauseRoomInfo'),
    resultOverlay: document.getElementById('resultOverlay'),
    resultKicker: document.getElementById('resultKicker'),
    resultTitle: document.getElementById('resultTitle'),
    resultStars: document.getElementById('resultStars'),
    resTime: document.getElementById('resTime'),
    resBest: document.getElementById('resBest'),
    resBank: document.getElementById('resBank'),
    resScore: document.getElementById('resScore'),
    resultNote: document.getElementById('resultNote'),
    roomGrid: document.getElementById('roomGrid'),
    totalStarsLabel: document.getElementById('totalStarsLabel'),
    btnPlay: document.getElementById('btnPlay'),
    btnEndless: document.getElementById('btnEndless'),
    btnTutorialTitle: document.getElementById('btnTutorialTitle'),
    btnSkipTutorial: document.getElementById('btnSkipTutorial'),
    btnTutorialHud: document.getElementById('btnTutorialHud'),
    btnMuteHud: document.getElementById('btnMuteHud'),
    btnRetryHud: document.getElementById('btnRetryHud'),
    btnPauseHud: document.getElementById('btnPauseHud'),
    btnResume: document.getElementById('btnResume'),
    btnRestartPause: document.getElementById('btnRestartPause'),
    btnTutorialPause: document.getElementById('btnTutorialPause'),
    btnMutePause: document.getElementById('btnMutePause'),
    btnTitlePause: document.getElementById('btnTitlePause'),
    btnResultPrimary: document.getElementById('btnResultPrimary'),
    btnResultRetry: document.getElementById('btnResultRetry'),
    btnResultTitle: document.getElementById('btnResultTitle')
  };

  var screen = 'title'; // 'title' | 'playing' | 'paused' | 'result'
  var state = createRoomState(5); // Show Hall of Mirrors live behind Title!
  var currentRoomIndex = 1;
  var currentMode = 'campaign'; // 'campaign' | 'tutorial' | 'endless'
  var keys = {};
  var pendingTurn = 0;
  var pendingFire = false;
  var aimFocus = false;
  var announceTimer = 0;
  var lastFrameTs = 0;

  // Pointer lock + drag-look state
  var isPointerLocked = false;
  var triedPointerLock = false;
  var enteredPlayAt = 0;
  var isDragging = false;
  var dragStartX = 0;
  var dragStartY = 0;
  var dragLastX = 0;
  var dragMoved = 0;

  function resizeCanvases() {
    if (!overlayCanvas) return;
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;
    var dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    overlayCanvas.width = Math.max(1, Math.floor(w * dpr));
    overlayCanvas.height = Math.max(1, Math.floor(h * dpr));
  }
  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);

  function setVisible(el, vis) {
    if (!el) return;
    if (vis) el.classList.remove('hidden');
    else el.classList.add('hidden');
  }

  function showAnnounce(text, gold, duration) {
    if (!dom.announceBanner) return;
    dom.announceBanner.textContent = text;
    if (gold) dom.announceBanner.classList.add('gold');
    else dom.announceBanner.classList.remove('gold');
    setVisible(dom.announceBanner, true);
    announceTimer = duration || 2.0;
  }

  function updateMuteButtons() {
    if (dom.btnMuteHud) dom.btnMuteHud.textContent = AudioEngine.muted ? '🔇' : '🔊';
    if (dom.btnMutePause) dom.btnMutePause.textContent = AudioEngine.muted ? 'AUDIO: OFF' : 'AUDIO: ON';
  }

  function safeRequestPointerLock() {
    if (!overlayCanvas || !overlayCanvas.requestPointerLock) return;
    try {
      var p = overlayCanvas.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  function safeExitPointerLock() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch (e) {}
  }

  function buildRoomGrid() {
    if (!dom.roomGrid) return;
    dom.roomGrid.innerHTML = '';
    var totalStars = 0;
    for (var i = 1; i <= 8; i++) {
      var r = ROOMS[i];
      var rec = saveData.rooms[String(i)] || null;
      var stars = rec ? rec.stars : 0;
      totalStars += stars;
      var starStr = '';
      for (var s = 0; s < 3; s++) starStr += s < stars ? '★' : '☆';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room-tile';
      btn.innerHTML =
        '<div class="rnum mono"><span>' + r.code + '</span><span>' + (rec ? rec.grade : '—') + '</span></div>' +
        '<div class="rname">' + r.name + '</div>' +
        '<div class="rbest mono">' + starStr + (rec ? ' ' + rec.time.toFixed(1) + 's' : '') + '</div>';
      (function (roomIdx) {
        btn.addEventListener('click', function () {
          AudioEngine.unlock();
          startCampaignRoom(roomIdx);
        });
      })(i);
      dom.roomGrid.appendChild(btn);
    }
    if (dom.totalStarsLabel) dom.totalStarsLabel.textContent = totalStars + ' / 24 ★';
  }

  function enterPlayScreen() {
    screen = 'playing';
    pendingFire = false;
    pendingTurn = 0;
    isDragging = false;
    dragMoved = 0;
    triedPointerLock = false;
    enteredPlayAt = Date.now();
    setVisible(dom.titleOverlay, false);
    setVisible(dom.pauseOverlay, false);
    setVisible(dom.resultOverlay, false);
    setVisible(dom.hud, true);
    updateMuteButtons();
    syncHUD();
  }

  function startTutorial() {
    currentMode = 'tutorial';
    currentRoomIndex = 0;
    state = createRoomState(0);
    enterPlayScreen();
    showAnnounce('GLASS RANGE — TUTORIAL', false, 1.8);
  }

  function startCampaignRoom(idx) {
    currentMode = 'campaign';
    currentRoomIndex = clamp(idx, 1, 8);
    state = createRoomState(currentRoomIndex);
    enterPlayScreen();
    showAnnounce(state.roomDef.code + ' — ' + state.roomDef.name, false, 1.6);
  }

  function startEndless(wave, carryScore) {
    currentMode = 'endless';
    var w = wave || 1;
    state = createEndlessWave(w, carryScore || 0);
    enterPlayScreen();
    showAnnounce('ENDLESS WAVE ' + w, false, 1.6);
  }

  function restartCurrent() {
    if (currentMode === 'tutorial') startTutorial();
    else if (currentMode === 'endless') startEndless(1, 0);
    else startCampaignRoom(currentRoomIndex);
  }

  function goToTitle() {
    safeExitPointerLock();
    screen = 'title';
    state = createRoomState(5);
    setVisible(dom.hud, false);
    setVisible(dom.pauseOverlay, false);
    setVisible(dom.resultOverlay, false);
    setVisible(dom.titleOverlay, true);
    buildRoomGrid();
  }

  function pauseGame() {
    if (screen !== 'playing') return;
    screen = 'paused';
    keys = {};
    safeExitPointerLock();
    if (dom.pauseRoomInfo) {
      dom.pauseRoomInfo.textContent = currentMode === 'endless' ? ('ENDLESS WAVE ' + state.wave) : (state.roomDef.code + ' — ' + state.roomDef.name);
    }
    setVisible(dom.pauseOverlay, true);
  }

  function resumeGame() {
    if (screen !== 'paused') return;
    screen = 'playing';
    pendingFire = false;
    enteredPlayAt = Date.now();
    setVisible(dom.pauseOverlay, false);
  }

  function showResult(kind) {
    safeExitPointerLock();
    screen = 'result';
    setVisible(dom.resultOverlay, true);
    if (kind === 'dead') {
      dom.resultKicker.textContent = currentMode === 'endless' ? ('WAVE ' + state.wave + ' ENDED') : 'GLASS SHATTERED';
      dom.resultTitle.textContent = 'SHATTERED';
      dom.resultStars.textContent = '✕';
      dom.resTime.textContent = state.roomTime.toFixed(2) + 's';
      dom.resBest.textContent = currentMode === 'endless' ? ('W' + saveData.bestWave) : (saveData.rooms[String(currentRoomIndex)] ? saveData.rooms[String(currentRoomIndex)].time.toFixed(2) + 's' : '—');
      dom.resBank.textContent = String(state.bankKills);
      dom.resScore.textContent = String(state.score);
      dom.resultNote.textContent = 'Time moves only when you move — shoot or sidestep incoming crimson shards!';
      dom.btnResultPrimary.textContent = 'RETRY (R)';
      dom.btnResultPrimary.onclick = function () { restartCurrent(); };
    } else if (kind === 'endless_clear') {
      if (state.wave > saveData.bestWave) saveData.bestWave = state.wave;
      if (state.score > saveData.bestEndlessScore) saveData.bestEndlessScore = state.score;
      persistSave();
      dom.resultKicker.textContent = 'WAVE ' + state.wave + ' CLEARED';
      dom.resultTitle.textContent = 'NEXT ARENA';
      dom.resultStars.textContent = '★★★';
      dom.resTime.textContent = state.roomTime.toFixed(2) + 's';
      dom.resBest.textContent = 'W' + saveData.bestWave;
      dom.resBank.textContent = String(state.bankKills);
      dom.resScore.textContent = String(state.score);
      dom.resultNote.textContent = 'Endless Shatter best score: ' + saveData.bestEndlessScore;
      dom.btnResultPrimary.textContent = 'WAVE ' + (state.wave + 1);
      var nextW = state.wave + 1;
      var carry = state.score;
      dom.btnResultPrimary.onclick = function () { startEndless(nextW, carry); };
    } else {
      var rank = computeRoomRank(state.roomDef, state.roomTime, state.bankKills, state.parries);
      var key = String(currentRoomIndex);
      var prev = saveData.rooms[key];
      if (!prev || state.roomTime < prev.time || rank.stars > prev.stars) {
        saveData.rooms[key] = {
          time: prev ? Math.min(prev.time, state.roomTime) : state.roomTime,
          stars: prev ? Math.max(prev.stars, rank.stars) : rank.stars,
          grade: (prev && prev.stars > rank.stars) ? prev.grade : rank.grade
        };
        persistSave();
      }
      var sStr = '';
      for (var i = 0; i < 3; i++) sStr += i < rank.stars ? '★' : '☆';
      dom.resultKicker.textContent = currentRoomIndex === 8 ? 'BASILICA CONQUERED' : (state.roomDef.code + ' CLEARED · RANK ' + rank.grade);
      dom.resultTitle.textContent = currentRoomIndex === 8 ? 'VICTORY' : 'CLEAN SHATTER';
      dom.resultStars.textContent = sStr;
      dom.resTime.textContent = state.roomTime.toFixed(2) + 's';
      dom.resBest.textContent = saveData.rooms[key].time.toFixed(2) + 's';
      dom.resBank.textContent = String(state.bankKills);
      dom.resScore.textContent = String(state.score);
      dom.resultNote.textContent = state.parries > 0
        ? ('Style: ' + state.parries + ' mid-air parry' + (state.parries > 1 ? 's' : '') + ', ' + state.novaKills + ' nova 4×!')
        : ('S-Rank par: ' + state.roomDef.parS.toFixed(1) + 's (bank shots earn -0.45s bonus!)');
      if (currentRoomIndex < 8) {
        dom.btnResultPrimary.textContent = 'ROOM ' + (currentRoomIndex + 1);
        dom.btnResultPrimary.onclick = function () { startCampaignRoom(currentRoomIndex + 1); };
      } else {
        dom.btnResultPrimary.textContent = 'ENDLESS MODE';
        dom.btnResultPrimary.onclick = function () { startEndless(1, 0); };
      }
    }
  }

  function processEvents() {
    if (!state.events || !state.events.length) return;
    while (state.events.length > 0) {
      var ev = state.events.shift();
      if (ev.type === 'fire') AudioEngine.fire();
      else if (ev.type === 'bounce') AudioEngine.bounce(ev.bounce);
      else if (ev.type === 'kill') AudioEngine.shatter(ev.bounces);
      else if (ev.type === 'shield_deflect') AudioEngine.deflect();
      else if (ev.type === 'parry') AudioEngine.parry();
      else if (ev.type === 'enemy_fire') AudioEngine.enemyFire();
      else if (ev.type === 'time_shift') AudioEngine.timeShift(ev.to);
      else if (ev.type === 'player_hit') {
        AudioEngine.dead();
        showResult('dead');
      } else if (ev.type === 'room_clear') {
        AudioEngine.clear();
        if (currentMode === 'endless') showResult('endless_clear');
        else showResult('clear');
      } else if (ev.type === 'tutorial_complete') {
        AudioEngine.clear();
        saveData.tutorialDone = true;
        persistSave();
        startCampaignRoom(1);
        showAnnounce('GLASSLINE ARMED — ROOM 1', true, 2.5);
      } else if (ev.type === 'tutorial_step') {
        if (ev.step === 2) showAnnounce('BANK OFF THE CYAN MIRROR!', true, 1.8);
        if (ev.step === 3) showAnnounce('DODGE OR PARRY THE SHARD!', true, 1.8);
      } else if (ev.type === 'tut_retry') {
        showAnnounce('TRY AGAIN — A/D OR SHOOT IT!', false, 1.4);
      }
    }
  }

  function syncHUD() {
    if (dom.hudRoomCode) {
      dom.hudRoomCode.textContent = currentMode === 'endless' ? ('W' + state.wave) : state.roomDef.code;
    }
    if (dom.hudRoomName) {
      dom.hudRoomName.textContent = currentMode === 'endless' ? 'ENDLESS SHATTER' : state.roomDef.name;
    }
    if (dom.hudTimer) dom.hudTimer.textContent = state.roomTime.toFixed(2) + 's';
    if (dom.hudEnemies) dom.hudEnemies.textContent = String(countAliveEnemies(state));
    if (dom.hudScore) dom.hudScore.textContent = String(state.score);

    if (dom.timeChip && dom.timeChipText) {
      var frozen = state.timeScale < 0.45;
      if (frozen) {
        dom.timeChip.classList.add('frozen');
        dom.timeChip.classList.remove('live');
        dom.timeChipText.textContent = state.timeScale.toFixed(2) + '× FROZEN';
      } else {
        dom.timeChip.classList.remove('frozen');
        dom.timeChip.classList.add('live');
        dom.timeChipText.textContent = state.timeScale.toFixed(2) + '× LIVE';
      }
    }

    if (dom.lockBadge && state.preview) {
      var h = state.preview.hit;
      dom.lockBadge.className = 'lock-badge';
      if (h.type === 'enemy' && h.bounces >= 2) {
        dom.lockBadge.textContent = '4× NOVA';
        dom.lockBadge.classList.add('hot');
      } else if (h.type === 'enemy' && h.bounces === 1) {
        dom.lockBadge.textContent = '2× GOLD';
        dom.lockBadge.classList.add('gold');
      } else if (h.type === 'bolt') {
        dom.lockBadge.textContent = 'PARRY!';
        dom.lockBadge.classList.add('parry');
      } else if (h.type === 'shield') {
        dom.lockBadge.textContent = 'SHIELD';
        dom.lockBadge.classList.add('shield');
      } else {
        dom.lockBadge.textContent = state.preview.segments.length > 1 ? ((state.preview.segments.length - 1) + ' BOUNCE') : 'READY';
      }
    }

    if (dom.tutorialBanner) {
      if (state.mode === 'tutorial' && state.tutorialStep >= 1 && state.tutorialStep <= 3) {
        setVisible(dom.tutorialBanner, true);
        dom.tutStepLabel.textContent = 'STEP ' + state.tutorialStep + '/3';
        if (state.tutorialStep === 1) {
          dom.tutStepText.textContent = 'Notice: TIME FREEZES when you stop moving! Look around (Click to lock mouse, or drag / ←→) and fire (Left-Click / F) at the suspended target.';
        } else if (state.tutorialStep === 2) {
          dom.tutStepText.textContent = 'Shoot the glowing Cyan MIRROR WALL (angled bevel corners!) to bank your shot around the pillar and shatter the shielded guard! Mini-map & reticle glow GOLD when lined up.';
        } else {
          dom.tutStepText.textContent = 'A slow crimson bolt is frozen in front of you — move sideways (A/D) to dodge OR shoot it out of the air!';
        }
      } else {
        setVisible(dom.tutorialBanner, false);
      }
    }

    if (dom.pointerHint) {
      dom.pointerHint.style.opacity = isPointerLocked ? '0' : '0.85';
    }
  }

  // Event listeners
  window.addEventListener('keydown', function (e) {
    var code = e.code || e.key;
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'Space') {
      e.preventDefault();
    }
    if (code === 'KeyM') {
      AudioEngine.toggleMute();
      updateMuteButtons();
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (screen === 'playing') pauseGame();
      else if (screen === 'paused') resumeGame();
      return;
    }
    if (code === 'KeyR' && (screen === 'playing' || screen === 'paused' || screen === 'result')) {
      restartCurrent();
      return;
    }
    if (code === 'KeyF' && screen === 'playing' && !e.repeat) {
      AudioEngine.unlock();
      pendingFire = true;
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight') aimFocus = true;
    keys[code] = true;
  });

  window.addEventListener('keyup', function (e) {
    var code = e.code || e.key;
    keys[code] = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') aimFocus = false;
  });

  window.addEventListener('blur', function () {
    keys = {};
    aimFocus = false;
    isDragging = false;
  });

  document.addEventListener('pointerlockchange', function () {
    var wasLocked = isPointerLocked;
    isPointerLocked = document.pointerLockElement === overlayCanvas;
    if (wasLocked && !isPointerLocked && screen === 'playing') {
      // User pressed Esc to exit Pointer Lock -> pause cleanly
      pauseGame();
    }
  });

  if (overlayCanvas) {
    overlayCanvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    overlayCanvas.addEventListener('mousedown', function (e) {
      AudioEngine.unlock();
      if (screen !== 'playing') return;
      if (e.button === 2) {
        aimFocus = true;
        return;
      }
      if (e.button !== 0) return;

      // Never fire on an accidental click immediately after entering Play from UI
      if (Date.now() - enteredPlayAt < 140) return;

      if (isPointerLocked) {
        pendingFire = true;
        return;
      }

      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragLastX = e.clientX;
      dragMoved = 0;
    });

    window.addEventListener('mouseup', function (e) {
      if (e.button === 2) { aimFocus = false; return; }
      if (!isDragging) return;
      isDragging = false;
      if (screen !== 'playing') return;
      if (e.button !== 0) return;

      var wasQuickClick = dragMoved < 6;
      if (wasQuickClick && !isPointerLocked) {
        if (!triedPointerLock) {
          // First click attempts Pointer Lock WITHOUT accidentally firing a shot!
          triedPointerLock = true;
          safeRequestPointerLock();
        } else {
          // Pointer lock was unavailable (e.g. iframe) or previously attempted -> fire cleanly!
          pendingFire = true;
        }
      }
    });

    window.addEventListener('mousemove', function (e) {
      if (screen !== 'playing') return;
      if (isPointerLocked) {
        var mx = e.movementX || 0;
        pendingTurn += mx * 0.0028;
      } else if (isDragging) {
        var dx = e.clientX - dragLastX;
        dragLastX = e.clientX;
        dragMoved += Math.abs(e.clientX - dragStartX) + Math.abs(e.clientY - dragStartY);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        pendingTurn += dx * 0.0052;
      }
    });
  }

  // Button bindings
  if (dom.btnPlay) dom.btnPlay.addEventListener('click', function () {
    AudioEngine.unlock();
    if (!saveData.tutorialDone) startTutorial();
    else startCampaignRoom(1);
  });
  if (dom.btnEndless) dom.btnEndless.addEventListener('click', function () { AudioEngine.unlock(); startEndless(1, 0); });
  if (dom.btnTutorialTitle) dom.btnTutorialTitle.addEventListener('click', function () { AudioEngine.unlock(); startTutorial(); });
  if (dom.btnSkipTutorial) dom.btnSkipTutorial.addEventListener('click', function () {
    AudioEngine.unlock();
    saveData.tutorialDone = true;
    persistSave();
    startCampaignRoom(1);
    showAnnounce('GLASSLINE ARMED — ROOM 1', true, 2.2);
  });
  if (dom.btnTutorialHud) dom.btnTutorialHud.addEventListener('click', function () { AudioEngine.unlock(); startTutorial(); });
  if (dom.btnMuteHud) dom.btnMuteHud.addEventListener('click', function () { AudioEngine.toggleMute(); updateMuteButtons(); });
  if (dom.btnRetryHud) dom.btnRetryHud.addEventListener('click', function () { AudioEngine.unlock(); restartCurrent(); });
  if (dom.btnPauseHud) dom.btnPauseHud.addEventListener('click', function () { pauseGame(); });
  if (dom.btnResume) dom.btnResume.addEventListener('click', function () { AudioEngine.unlock(); resumeGame(); });
  if (dom.btnRestartPause) dom.btnRestartPause.addEventListener('click', function () { AudioEngine.unlock(); restartCurrent(); });
  if (dom.btnTutorialPause) dom.btnTutorialPause.addEventListener('click', function () { AudioEngine.unlock(); startTutorial(); });
  if (dom.btnMutePause) dom.btnMutePause.addEventListener('click', function () { AudioEngine.toggleMute(); updateMuteButtons(); });
  if (dom.btnTitlePause) dom.btnTitlePause.addEventListener('click', function () { goToTitle(); });
  if (dom.btnResultRetry) dom.btnResultRetry.addEventListener('click', function () { AudioEngine.unlock(); restartCurrent(); });
  if (dom.btnResultTitle) dom.btnResultTitle.addEventListener('click', function () { goToTitle(); });

  // Main animation loop (completely exception-safe!)
  function frame(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    var rawDt = clamp((ts - lastFrameTs) / 1000, 0.001, 0.05);
    lastFrameTs = ts;

    if (announceTimer > 0) {
      announceTimer -= rawDt;
      if (announceTimer <= 0) setVisible(dom.announceBanner, false);
    }

    if (screen === 'playing') {
      var arrowTurn = ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 2.35 * rawDt;
      var input = {
        forward: !!(keys.KeyW || keys.ArrowUp),
        backward: !!(keys.KeyS || keys.ArrowDown),
        left: !!keys.KeyA,
        right: !!keys.KeyD,
        turnDelta: pendingTurn + arrowTurn,
        fire: pendingFire
      };
      pendingTurn = 0;
      pendingFire = false;

      stepSimulation(state, input, rawDt);
      processEvents();
      syncHUD();

      var shakeX = state.screenShake > 0.01 ? Math.sin(ts * 0.09) * state.screenShake * 0.04 : 0;
      var shakeAng = state.screenShake > 0.01 ? Math.cos(ts * 0.11) * state.screenShake * 0.012 : 0;
      var fov = aimFocus ? 0.50 : 0.66;
      renderRaycaster(state, state.player.x + shakeX, state.player.y, state.player.angle + shakeAng, fov, state.realTime);
      renderOverlay(state, state.player.x + shakeX, state.player.y, state.player.angle + shakeAng, fov, state.realTime, false, aimFocus);
      renderMinimap(state);
    } else if (screen === 'title') {
      // Jaw-dropping live slow-drift gallery orbit behind Title Screen!
      var tSec = ts * 0.00035;
      var cx = 6.5 + Math.cos(tSec) * 1.4;
      var cy = 8.4 + Math.sin(tSec * 0.7) * 0.9;
      var cAng = Math.atan2(3.6 - cy, 6.5 - cx);
      state.timeScale = SLOW_MO_SCALE;
      state.realTime = ts * 0.001;
      renderRaycaster(state, cx, cy, cAng, 0.7, ts * 0.001);
      renderOverlay(state, cx, cy, cAng, 0.7, ts * 0.001, true, false);
    } else {
      // Paused or Result: hold crisp frame
      var fovHold = aimFocus ? 0.50 : 0.66;
      renderRaycaster(state, state.player.x, state.player.y, state.player.angle, fovHold, state.realTime);
      renderOverlay(state, state.player.x, state.player.y, state.player.angle, fovHold, state.realTime, false, aimFocus);
      renderMinimap(state);
    }

    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(frame);
    }
  }

  buildRoomGrid();
  updateMuteButtons();
  // Safe initial frame render + start loop
  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(frame);
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
