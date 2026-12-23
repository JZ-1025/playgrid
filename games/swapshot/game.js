/*
 * SWAPSHOT — First-Person 3D Position-Swap Arena Shooter
 * Pure simulation core exported as SwapshotCore (zero external deps, no ES modules).
 */
(function (root) {
  'use strict';

  // =========================================================================
  // CONSTANTS
  // =========================================================================
  var RENDER_W = 480;
  var RENDER_H = 270;
  var TEX_SIZE = 64;
  var MAP_W = 18;
  var MAP_H = 18;
  var BASE_PLANE = 0.66; // ~66 deg horizontal FOV

  var MAX_AMMO = 18;
  var RELOAD_TIME = 1.05;
  var PULSE_COOLDOWN = 0.145;
  var PULSE_DAMAGE = 18;
  var SWAP_COOLDOWN = 1.1;
  var SWAP_DART_SPEED = 30.0;
  var SWAP_COMBO_WINDOW = 2.5;
  var SWAP_STUN_TIME = 0.25;
  var SWAP_RANGE = 24.0;
  var SWAP_AIM_CONE = 0.145; // radians (~8.3 deg generous lock-on)
  var DASH_COOLDOWN = 1.35;
  var PLAYER_RADIUS = 0.30;
  var PLAYER_SPEED = 5.6;
  var SPRINT_MULT = 1.38;
  var REAR_CRIT_MULT = 3.0;
  var HEAVY_FRONT_MULT = 0.62;
  var HAZARD_ENEMY_DPS = 185.0;
  var HAZARD_PLAYER_DPS = 14.0;
  var ROCKET_SPEED = 5.3;
  var ROCKET_DAMAGE = 220;
  var ROCKET_SPLASH = 2.3;
  var BARREL_HP = 34;
  var BARREL_DAMAGE = 195;
  var BARREL_RADIUS = 3.45;
  var PHASE_KILL_SHIELD = 12;

  var STORAGE_KEY = 'swapshot_records_v1';

  // Wall IDs: 0 = empty, 1 = vault slate, 2 = chevron pillar, 3 = gold ledge, 4 = phase lab, 5 = core monolith
  var ARENA_WALLS = [
    [1,1,1,1,1,1,3,3,1,1,3,3,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,2,0,0,0,0,0,0,0,0,0,0,2,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [3,0,0,0,0,0,5,0,0,0,0,5,0,0,0,0,0,3],
    [3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3],
    [3,0,0,0,0,0,5,0,0,0,0,5,0,0,0,0,0,3],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,2,0,0,0,0,0,0,0,0,0,0,2,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,3,3,1,1,3,3,1,1,1,1,1,1]
  ];

  // Floor IDs: 0 = dark vault tile, 1 = Plasma Hazard Pit, 2 = gold center ring, 3 = beacon/spawn pad
  var ARENA_FLOORS = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,3,0,0,0,0,0,0,3,3,0,0,0,0,0,0,3,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,1,1,0,0,2,2,2,2,0,0,1,1,0,0,0],
    [0,3,0,1,1,0,2,2,3,3,2,2,0,1,1,0,3,0],
    [0,3,0,1,1,0,2,2,3,3,2,2,0,1,1,0,3,0],
    [0,0,0,1,1,0,0,2,2,2,2,0,0,1,1,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,3,0,0,0,0,0,0,3,3,0,0,0,0,0,0,3,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
  ];

  // Tutorial Phase Lab — wide, crisp calibration bay
  var TUTORIAL_WALLS = [
    [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,5,0,0,0,0,0,0,0,0,0,0,5,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,5,0,0,0,0,0,0,0,0,0,0,5,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
    [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4]
  ];

  var TUTORIAL_FLOORS = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,2,3,3,2,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0],
    [0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,2,3,3,2,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
  ];

  var ARENA_BEACONS = [
    { x: 2.0, y: 2.0 },
    { x: 16.0, y: 2.0 },
    { x: 2.0, y: 16.0 },
    { x: 16.0, y: 16.0 },
    { x: 9.0, y: 2.0 },
    { x: 9.0, y: 16.0 },
    { x: 2.0, y: 9.0 },
    { x: 16.0, y: 9.0 }
  ];

  var BARREL_SPAWN_PADS = [
    { x: 5.5, y: 4.5 },
    { x: 12.5, y: 4.5 },
    { x: 5.5, y: 13.5 },
    { x: 12.5, y: 13.5 },
    { x: 9.0, y: 6.2 },
    { x: 9.0, y: 11.8 }
  ];

  var ENEMY_SPAWN_PADS = [
    { x: 2.5, y: 5.0 },
    { x: 15.5, y: 5.0 },
    { x: 2.5, y: 13.0 },
    { x: 15.5, y: 13.0 },
    { x: 9.0, y: 2.4 },
    { x: 9.0, y: 15.6 },
    { x: 5.0, y: 2.2 },
    { x: 13.0, y: 2.2 },
    { x: 5.0, y: 15.8 },
    { x: 13.0, y: 15.8 }
  ];

  // =========================================================================
  // PURE MATH & MAP HELPERS
  // =========================================================================
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function dist2D(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function makeRng(seed) {
    var s = (seed >>> 0) || 0x9e3779b9;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function isWallAt(walls, x, y) {
    var gx = Math.floor(x);
    var gy = Math.floor(y);
    if (gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return true;
    return walls[gy][gx] !== 0;
  }

  function getFloorAt(floors, x, y) {
    var gx = Math.floor(x);
    var gy = Math.floor(y);
    if (gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return 0;
    return floors[gy][gx];
  }

  function checkMapConnectivity(walls) {
    var visited = [];
    var totalOpen = 0;
    var start = null;
    for (var y = 0; y < walls.length; y++) {
      visited[y] = [];
      for (var x = 0; x < walls[y].length; x++) {
        visited[y][x] = false;
        if (walls[y][x] === 0) {
          totalOpen++;
          if (!start) start = { x: x, y: y };
        }
      }
    }
    if (!start) return { connected: false, totalOpen: 0, reached: 0 };
    var queue = [start];
    visited[start.y][start.x] = true;
    var reached = 0;
    var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    while (queue.length > 0) {
      var cur = queue.shift();
      reached++;
      for (var i = 0; i < dirs.length; i++) {
        var nx = cur.x + dirs[i][0];
        var ny = cur.y + dirs[i][1];
        if (ny >= 0 && ny < walls.length && nx >= 0 && nx < walls[0].length &&
            !visited[ny][nx] && walls[ny][nx] === 0) {
          visited[ny][nx] = true;
          queue.push({ x: nx, y: ny });
        }
      }
    }
    return {
      connected: reached === totalOpen,
      totalOpen: totalOpen,
      reached: reached
    };
  }

  function findOpenPos(walls, x, y) {
    if (!isWallAt(walls, x, y)) return { x: x, y: y };
    var bx = clamp(Math.floor(x), 1, MAP_W - 2);
    var by = clamp(Math.floor(y), 1, MAP_H - 2);
    for (var r = 1; r <= 4; r++) {
      for (var dy = -r; dy <= r; dy++) {
        for (var dx = -r; dx <= r; dx++) {
          var gx = bx + dx;
          var gy = by + dy;
          if (gx > 0 && gy > 0 && gx < MAP_W - 1 && gy < MAP_H - 1 && walls[gy][gx] === 0) {
            return { x: gx + 0.5, y: gy + 0.5 };
          }
        }
      }
    }
    return { x: 9.0, y: 9.0 };
  }

  function moveWithCollision(walls, x, y, dx, dy, radius) {
    var nx = x + dx;
    var ny = y + dy;
    var r = radius;
    if (!isWallAt(walls, nx - r, y - r) && !isWallAt(walls, nx + r, y - r) &&
        !isWallAt(walls, nx - r, y + r) && !isWallAt(walls, nx + r, y + r)) {
      x = nx;
    }
    if (!isWallAt(walls, x - r, ny - r) && !isWallAt(walls, x + r, ny - r) &&
        !isWallAt(walls, x - r, ny + r) && !isWallAt(walls, x + r, ny + r)) {
      y = ny;
    }
    return { x: x, y: y };
  }

  // Exact DDA raycaster
  function castRayDDA(walls, ox, oy, dirX, dirY, maxDist) {
    var limit = maxDist || 32;
    var mapX = Math.floor(ox);
    var mapY = Math.floor(oy);
    var deltaDistX = Math.abs(dirX) < 1e-8 ? 1e30 : Math.abs(1 / dirX);
    var deltaDistY = Math.abs(dirY) < 1e-8 ? 1e30 : Math.abs(1 / dirY);
    var stepX, sideDistX;
    var stepY, sideDistY;

    if (dirX < 0) {
      stepX = -1;
      sideDistX = (ox - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - ox) * deltaDistX;
    }
    if (dirY < 0) {
      stepY = -1;
      sideDistY = (oy - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - oy) * deltaDistY;
    }

    var side = 0;
    var tile = 0;
    var dist = 0;
    for (var i = 0; i < 64; i++) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
        dist = sideDistX - deltaDistX;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
        dist = sideDistY - deltaDistY;
      }
      if (dist > limit) {
        return { hit: false, dist: limit, tile: 0, side: side, mapX: mapX, mapY: mapY, wallX: 0 };
      }
      if (mapX < 0 || mapY < 0 || mapX >= MAP_W || mapY >= MAP_H) {
        tile = 1;
        break;
      }
      tile = walls[mapY][mapX];
      if (tile !== 0) break;
    }

    var wallX = side === 0 ? oy + dist * dirY : ox + dist * dirX;
    wallX -= Math.floor(wallX);
    return {
      hit: tile !== 0,
      dist: dist < 0.001 ? 0.001 : dist,
      tile: tile,
      side: side,
      mapX: mapX,
      mapY: mapY,
      wallX: wallX
    };
  }

  function hasLineOfSight(walls, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.05) return true;
    var res = castRayDDA(walls, x1, y1, dx / d, dy / d, d);
    return !res.hit || res.dist >= d - 0.12;
  }

  // Rear weak-point crit check: returns true if attacker position is behind target facing
  function checkRearCrit(target, attackerX, attackerY) {
    var dx = attackerX - target.x;
    var dy = attackerY - target.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.001) return false;
    var fwdX = Math.cos(target.angle);
    var fwdY = Math.sin(target.angle);
    var dot = (dx * fwdX + dy * fwdY) / d;
    // Negative dot = attacker is behind target's facing direction
    var threshold = target.type === 'heavy' ? -0.22 : -0.35;
    return dot < threshold;
  }

  // =========================================================================
  // GAME STATE FACTORY & SIMULATION CORE
  // =========================================================================
  function createGameState(seed) {
    return {
      mode: 'title', // 'title' | 'tutorial' | 'playing' | 'paused' | 'gameover'
      walls: ARENA_WALLS,
      floors: ARENA_FLOORS,
      time: 0,
      rng: makeRng(seed || 20261223),
      nextId: 1,

      wave: 0,
      waveClearTimer: 0,
      waveBannerText: '',
      waveBannerTimer: 0,
      tutorialStep: 0,
      tutorialCompletedOnce: false,
      tutorialRocketTimer: 0.4,
      tutorialSwappedBeacon: false,
      tutorialOutplayDone: false,

      score: 0,
      outplays: 0,
      kills: 0,
      bestScore: 0,
      bestWave: 0,
      bestOutplays: 0,
      newRecord: false,

      player: {
        x: 9.0,
        y: 12.6,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        hp: 100,
        maxHp: 100,
        shield: 100,
        maxShield: 100,
        shieldDelay: 0,
        ammo: MAX_AMMO,
        maxAmmo: MAX_AMMO,
        reloadTimer: 0,
        pulseCd: 0,
        swapCd: 0,
        swapMaxCd: SWAP_COOLDOWN,
        dashCd: 0,
        bobPhase: 0,
        hopOffset: 0,
        hopVel: 0,
        gunRecoil: 0,
        swapRecoil: 0,
        muzzleFlash: 0,
        swapMuzzle: 0,
        swapInvuln: 0,
        swapHazardGrace: 0,
        hazardTick: 0,
        damageFlash: 0
      },

      // Game feel timers
      swapComboTimer: 0,
      swapFlash: 0,
      fovSnap: 0,
      shake: 0,
      hitstop: 0,
      hitmarkerTimer: 0,
      hitmarkerCrit: false,
      currentSwapTarget: null,
      aimingCrit: false,

      // World entities
      enemies: [],
      barrels: [],
      beacons: [],
      projectiles: [],
      particles: [],
      tethers: [],
      callouts: [],
      events: [],
      barrelRespawnTimers: [],

      // Audio cues pushed by core for renderer to play
      sounds: []
    };
  }

  function pushSound(state, name, gain) {
    state.sounds.push({ name: name, gain: gain === undefined ? 1 : gain });
  }

  function pushCallout(state, text, color, ttl) {
    state.callouts.unshift({ text: text, color: color || 'violet', timer: ttl || 1.65, maxTimer: ttl || 1.65 });
    if (state.callouts.length > 4) state.callouts.length = 4;
    state.events.push(text);
    if (state.events.length > 32) state.events.shift();
  }

  function spawnParticles(state, x, y, z, color, count, speed, life) {
    for (var i = 0; i < count; i++) {
      if (state.particles.length > 180) break;
      var ang = state.rng() * Math.PI * 2;
      var spd = speed * (0.35 + state.rng() * 0.9);
      state.particles.push({
        x: x,
        y: y,
        z: z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: (state.rng() - 0.25) * speed * 0.9,
        color: color,
        size: 0.08 + state.rng() * 0.14,
        life: life * (0.6 + state.rng() * 0.6),
        maxLife: life
      });
    }
  }

  function spawnEnemy(state, type, x, y, angle) {
    var hp = type === 'heavy' ? 150 : type === 'rocketeer' ? 110 : type === 'dummy' ? 75 : 60;
    var speed = type === 'trooper' ? 2.55 : type === 'heavy' ? 1.45 : type === 'rocketeer' ? 1.65 : 0.0;
    var radius = type === 'heavy' ? 0.39 : type === 'rocketeer' ? 0.35 : 0.31;
    var e = {
      id: state.nextId++,
      kind: 'enemy',
      type: type,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      angle: angle !== undefined ? angle : Math.atan2(state.player.y - y, state.player.x - x),
      hp: hp,
      maxHp: hp,
      speed: speed,
      radius: radius,
      fireCd: type === 'rocketeer' ? 1.5 + state.rng() * 1.1 : 0.8 + state.rng() * 1.1,
      strafeDir: state.rng() < 0.5 ? -1 : 1,
      strafeTimer: 1.0 + state.rng() * 1.6,
      stunTimer: 0,
      swappedTimer: 0,
      hitFlash: 0,
      chargeGlow: 0,
      hazardTick: 0,
      anim: state.rng() * 6.28,
      alive: true
    };
    state.enemies.push(e);
    return e;
  }

  function spawnBarrel(state, x, y, padIndex) {
    var b = {
      id: state.nextId++,
      kind: 'barrel',
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      radius: 0.33,
      hp: BARREL_HP,
      maxHp: BARREL_HP,
      fuseTimer: 0,
      hitFlash: 0,
      padIndex: padIndex === undefined ? -1 : padIndex,
      swappedTimer: 0,
      alive: true
    };
    state.barrels.push(b);
    return b;
  }

  function spawnBeacon(state, x, y) {
    var bc = {
      id: state.nextId++,
      kind: 'beacon',
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      radius: 0.35,
      phase: state.rng() * 6.28,
      alive: true
    };
    state.beacons.push(bc);
    return bc;
  }

  function resetPlayerForSpawn(state, x, y, angle) {
    var p = state.player;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.angle = angle;
    p.hp = p.maxHp;
    p.shield = p.maxShield;
    p.shieldDelay = 0;
    p.ammo = MAX_AMMO;
    p.reloadTimer = 0;
    p.pulseCd = 0;
    p.swapCd = 0;
    p.dashCd = 0;
    p.hopOffset = 0;
    p.hopVel = 0;
    p.gunRecoil = 0;
    p.swapRecoil = 0;
    p.muzzleFlash = 0;
    p.swapMuzzle = 0;
    p.swapInvuln = 0;
    p.swapHazardGrace = 0;
    p.hazardTick = 0;
    p.damageFlash = 0;
    state.swapComboTimer = 0;
    state.swapFlash = 0;
    state.fovSnap = 0;
    state.shake = 0;
    state.hitstop = 0;
    state.hitmarkerTimer = 0;
    state.currentSwapTarget = null;
    state.aimingCrit = false;
  }

  function setupTitleShowcase(state) {
    state.mode = 'title';
    state.walls = ARENA_WALLS;
    state.floors = ARENA_FLOORS;
    state.enemies = [];
    state.barrels = [];
    state.beacons = [];
    state.projectiles = [];
    state.particles = [];
    state.tethers = [];
    state.callouts = [];
    state.barrelRespawnTimers = [];
    for (var i = 0; i < ARENA_BEACONS.length; i++) {
      spawnBeacon(state, ARENA_BEACONS[i].x, ARENA_BEACONS[i].y);
    }
    for (var j = 0; j < BARREL_SPAWN_PADS.length; j++) {
      spawnBarrel(state, BARREL_SPAWN_PADS[j].x, BARREL_SPAWN_PADS[j].y, j);
    }
    spawnEnemy(state, 'heavy', 9.0, 5.5, Math.PI / 2);
    spawnEnemy(state, 'trooper', 5.2, 8.8, 0.2);
    spawnEnemy(state, 'rocketeer', 12.8, 8.8, Math.PI - 0.2);
    resetPlayerForSpawn(state, 9.0, 12.4, -Math.PI / 2);
  }

  function setupTutorialStep(state, step) {
    state.tutorialStep = step;
    state.enemies = [];
    state.barrels = [];
    state.beacons = [];
    state.projectiles = [];
    state.particles = [];
    if (step === 1) state.tethers = [];
    state.player.swapCd = 0;
    state.player.ammo = MAX_AMMO;
    state.player.reloadTimer = 0;
    state.player.hp = state.player.maxHp;
    state.player.shield = state.player.maxShield;
    state.swapComboTimer = 0;

    if (step === 1) {
      // Beacon swap across the glowing Plasma Pit
      state.player.x = 9.0;
      state.player.y = 14.2;
      state.player.angle = -Math.PI / 2;
      state.tutorialSwappedBeacon = false;
      spawnBeacon(state, 9.0, 8.0);
      spawnBeacon(state, 5.0, 6.0);
      spawnBeacon(state, 13.0, 6.0);
      spawnBarrel(state, 12.0, 12.0, -1);
      pushCallout(state, 'PHASE LAB 1/3', 'violet', 2.0);
    } else if (step === 2) {
      // Heavy facing player with Beacon behind its glowing back core
      state.player.x = 9.0;
      state.player.y = 12.2;
      state.player.angle = -Math.PI / 2;
      spawnEnemy(state, 'heavy', 9.0, 6.4, Math.PI / 2);
      spawnBeacon(state, 9.0, 3.3);
      spawnBeacon(state, 5.0, 5.8);
      spawnBeacon(state, 13.0, 5.8);
      pushCallout(state, 'PHASE LAB 2/3', 'gold', 2.0);
    } else if (step === 3) {
      // Rocketeer firing slow crimson rocket down center lane toward player;
      // Dummy sits safely off-lane at (10.4, 8.6) AND Explosive Barrel sits beside Dummy 2 at (8.1, 8.5)!
      state.player.x = 9.0;
      state.player.y = 12.8;
      state.player.angle = -Math.PI / 2;
      state.tutorialOutplayDone = false;
      state.tutorialRocketTimer = 0.25;
      var rk = spawnEnemy(state, 'rocketeer', 9.0, 3.8, Math.PI / 2);
      rk.fireCd = 999; // Tutorial loop fires controlled slow rockets
      spawnEnemy(state, 'dummy', 10.4, 8.6, Math.PI * 0.75);
      spawnEnemy(state, 'dummy', 7.5, 8.4, Math.PI * 0.25);
      spawnBarrel(state, 8.1, 8.5, -1);
      spawnBeacon(state, 13.5, 11.5);
      spawnBeacon(state, 4.5, 11.5);
      pushCallout(state, 'PHASE LAB 3/3', 'coral', 2.0);
    }
  }

  function startTutorial(state) {
    state.mode = 'tutorial';
    state.walls = TUTORIAL_WALLS;
    state.floors = TUTORIAL_FLOORS;
    state.wave = 0;
    state.score = 0;
    state.outplays = 0;
    state.kills = 0;
    state.newRecord = false;
    state.waveClearTimer = 0;
    state.waveBannerTimer = 0;
    state.callouts = [];
    state.events = [];
    state.barrelRespawnTimers = [];
    resetPlayerForSpawn(state, 9.0, 14.2, -Math.PI / 2);
    setupTutorialStep(state, 1);
  }

  function spawnWave(state, waveNum) {
    state.wave = waveNum;
    state.walls = ARENA_WALLS;
    state.floors = ARENA_FLOORS;
    state.projectiles = [];
    state.waveClearTimer = 0;
    state.waveBannerText = waveNum === 1 ? 'PHASE ONLINE — WAVE 1' : 'WAVE ' + waveNum;
    state.waveBannerTimer = 2.0;

    if (state.beacons.length === 0) {
      for (var bi = 0; bi < ARENA_BEACONS.length; bi++) {
        spawnBeacon(state, ARENA_BEACONS[bi].x, ARENA_BEACONS[bi].y);
      }
    }

    // Ensure barrels exist on spawn pads
    state.barrelRespawnTimers = [];
    for (var pi = 0; pi < BARREL_SPAWN_PADS.length; pi++) {
      var exists = false;
      for (var k = 0; k < state.barrels.length; k++) {
        if (state.barrels[k].alive && state.barrels[k].padIndex === pi) {
          exists = true;
          break;
        }
      }
      if (!exists) {
        var bp = BARREL_SPAWN_PADS[pi];
        if (dist2D(bp.x, bp.y, state.player.x, state.player.y) > 1.2) {
          spawnBarrel(state, bp.x, bp.y, pi);
        }
      }
    }

    // Compose escalating enemy roster
    var troopers = 2 + Math.min(6, Math.floor(waveNum * 0.9));
    var heavies = waveNum >= 1 ? Math.min(4, Math.floor((waveNum + 1) / 2)) : 0;
    var rocketeers = waveNum >= 1 ? Math.min(4, Math.floor((waveNum + 1) / 2)) : 0;

    var roster = [];
    for (var t = 0; t < troopers; t++) roster.push('trooper');
    for (var h = 0; h < heavies; h++) roster.push('heavy');
    for (var r = 0; r < rocketeers; r++) roster.push('rocketeer');

    // Pick spawn pads furthest from player first
    var pads = ENEMY_SPAWN_PADS.slice().sort(function (a, b) {
      return dist2D(b.x, b.y, state.player.x, state.player.y) -
             dist2D(a.x, a.y, state.player.x, state.player.y);
    });

    for (var i = 0; i < roster.length; i++) {
      var pad = pads[i % pads.length];
      var jx = (state.rng() - 0.5) * 0.9;
      var jy = (state.rng() - 0.5) * 0.9;
      var pos = findOpenPos(state.walls, pad.x + jx, pad.y + jy);
      spawnEnemy(state, roster[i], pos.x, pos.y);
    }

    pushSound(state, 'wave', 0.85);
    pushCallout(state, state.waveBannerText, 'gold', 1.8);
  }

  function startGame(state, fromTutorialSkip) {
    state.mode = 'playing';
    state.walls = ARENA_WALLS;
    state.floors = ARENA_FLOORS;
    state.score = 0;
    state.outplays = 0;
    state.kills = 0;
    state.newRecord = false;
    state.enemies = [];
    state.barrels = [];
    state.beacons = [];
    state.projectiles = [];
    state.particles = [];
    state.tethers = [];
    state.callouts = [];
    state.events = [];
    resetPlayerForSpawn(state, 9.0, 12.6, -Math.PI / 2);
    spawnWave(state, 1);
    if (fromTutorialSkip) {
      state.waveBannerText = 'PHASE ONLINE — WAVE 1';
      state.waveBannerTimer = 1.9;
    }
  }

  // =========================================================================
  // SWAP TARGETING & EXECUTION
  // =========================================================================
  function getSwapTarget(state) {
    var p = state.player;
    var best = null;
    var bestScore = Infinity;

    function consider(obj) {
      if (!obj || !obj.alive) return;
      var dx = obj.x - p.x;
      var dy = obj.y - p.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.7 || d > SWAP_RANGE) return;
      var targetAng = Math.atan2(dy, dx);
      var diff = Math.abs(normalizeAngle(targetAng - p.angle));
      // slightly more forgiving cone up close
      var cone = d < 4.5 ? SWAP_AIM_CONE * 1.45 : SWAP_AIM_CONE;
      if (diff > cone) return;
      if (!hasLineOfSight(state.walls, p.x, p.y, obj.x, obj.y)) return;
      var score = diff + d * 0.0025;
      if (score < bestScore) {
        bestScore = score;
        best = obj;
      }
    }

    for (var i = 0; i < state.enemies.length; i++) consider(state.enemies[i]);
    for (var j = 0; j < state.barrels.length; j++) consider(state.barrels[j]);
    for (var k = 0; k < state.beacons.length; k++) consider(state.beacons[k]);
    return best;
  }

  function executeSwap(state, target) {
    if (!target || !target.alive) return false;
    var p = state.player;
    var oldPx = p.x;
    var oldPy = p.y;
    var oldPvx = p.vx;
    var oldPvy = p.vy;
    var oldTx = target.x;
    var oldTy = target.y;
    var oldTvx = target.vx || 0;
    var oldTvy = target.vy || 0;

    var newPlayerPos = findOpenPos(state.walls, oldTx, oldTy);
    var newTargetPos = findOpenPos(state.walls, oldPx, oldPy);

    p.x = newPlayerPos.x;
    p.y = newPlayerPos.y;
    p.vx = oldTvx;
    p.vy = oldTvy;

    target.x = newTargetPos.x;
    target.y = newTargetPos.y;
    target.vx = oldPvx;
    target.vy = oldPvy;

    // Flip player view toward the swapped enemy/barrel for instant follow-up gratification!
    if (target.kind === 'enemy') {
      p.angle = Math.atan2(target.y - p.y, target.x - p.x);
      target.stunTimer = SWAP_STUN_TIME;
      target.swappedTimer = 3.2;
      target.hitFlash = 0.22;
      spawnParticles(state, target.x, target.y, 0.55, '#c084fc', 16, 4.2, 0.45);
    } else if (target.kind === 'barrel') {
      target.swappedTimer = 3.5;
      spawnParticles(state, target.x, target.y, 0.45, '#fbbf24', 12, 3.6, 0.4);
    } else if (target.kind === 'beacon') {
      spawnParticles(state, target.x, target.y, 0.65, '#a855f7', 12, 3.2, 0.42);
      if (state.mode === 'tutorial' && state.tutorialStep === 1) {
        state.tutorialSwappedBeacon = true;
      }
    }

    // Arrival & departure burst sparks
    spawnParticles(state, oldPx, oldPy, 0.5, '#d8b4fe', 10, 3.5, 0.35);
    spawnParticles(state, p.x, p.y, 0.5, '#22d3ee', 10, 3.5, 0.35);

    // 3D crackling swap tether beam
    state.tethers.push({
      x1: oldPx,
      y1: oldPy,
      x2: p.x,
      y2: p.y,
      timer: 0.58,
      maxTimer: 0.58,
      kind: target.kind
    });

    // Juice, protection & combo window
    state.swapComboTimer = SWAP_COMBO_WINDOW;
    state.swapFlash = 1.0;
    state.fovSnap = 0.19; // sharp FOV punch
    state.shake = Math.max(state.shake, 0.38);
    state.hitstop = 0.032;
    p.swapInvuln = 0.36;
    p.swapHazardGrace = 0.6;
    p.swapRecoil = 1.0;
    p.swapCd = p.swapMaxCd;

    pushSound(state, 'swap', 1.0);
    if (target.kind === 'enemy') {
      pushCallout(state, 'PHASE SWAP!', 'violet', 0.9);
    }

    // Tutorial Step 1 completes as soon as player swaps with a beacon
    if (state.mode === 'tutorial' && state.tutorialStep === 1 && target.kind === 'beacon') {
      setupTutorialStep(state, 2);
      pushCallout(state, 'NICE BLINK!', 'cyan', 1.3);
    }

    return true;
  }

  function fireSwapDart(state) {
    var p = state.player;
    if (state.mode !== 'playing' && state.mode !== 'tutorial') return false;
    if (p.swapCd > 0) {
      pushSound(state, 'dry', 0.5);
      return false;
    }

    var lock = getSwapTarget(state);
    var aimAngle = p.angle;
    if (lock) {
      aimAngle = Math.atan2(lock.y - p.y, lock.x - p.x);
    }
    var dx = Math.cos(aimAngle);
    var dy = Math.sin(aimAngle);

    state.projectiles.push({
      id: state.nextId++,
      kind: 'swapDart',
      owner: 'player',
      x: p.x + dx * 0.42,
      y: p.y + dy * 0.42,
      vx: dx * SWAP_DART_SPEED,
      vy: dy * SWAP_DART_SPEED,
      radius: 0.24,
      targetId: lock ? lock.id : null,
      life: 1.4,
      age: 0
    });

    p.swapCd = 0.42; // Short lock while dart is in flight; full CD triggers on swap hit
    p.swapRecoil = 0.7;
    p.swapMuzzle = 0.14;
    pushSound(state, 'swapFire', 0.9);
    return true;
  }

  // =========================================================================
  // COMBAT: PULSE CARBINE, CRIT, OUTPLAYS, BARRELS & ROCKETS
  // =========================================================================
  function grantScore(state, basePoints, isPhaseKill) {
    var mult = isPhaseKill ? 2 : 1;
    state.score += basePoints * mult;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      state.newRecord = true;
    }
  }

  function killEnemy(state, enemy, cause) {
    if (!enemy || !enemy.alive) return;
    enemy.alive = false;
    state.kills++;

    var isPhaseKill = state.swapComboTimer > 0;
    var isOutplay = false;

    if (cause === 'hijack') {
      isOutplay = true;
      state.outplays++;
      grantScore(state, 400, isPhaseKill);
      state.player.shield = Math.min(state.player.maxShield, state.player.shield + 15);
      state.player.swapCd *= 0.4;
      pushCallout(state, 'HIJACK! +400', 'gold', 1.9);
      pushSound(state, 'outplay', 1.0);
    } else if (cause === 'hazard' || cause === 'barrel') {
      isOutplay = true;
      state.outplays++;
      grantScore(state, 300, isPhaseKill);
      state.player.swapCd *= 0.5;
      pushCallout(state, cause === 'hazard' ? 'HAZARD OUTPLAY! +300' : 'OUTPLAY! +300', 'gold', 1.8);
      pushSound(state, 'outplay', 0.95);
    } else {
      var base = enemy.type === 'heavy' ? 180 : enemy.type === 'rocketeer' ? 150 : 100;
      grantScore(state, base, isPhaseKill);
    }

    if (isPhaseKill) {
      state.player.shield = Math.min(state.player.maxShield, state.player.shield + PHASE_KILL_SHIELD);
      pushCallout(state, 'PHASE KILL ×2  +12 SHLD', 'violet', 1.65);
      pushSound(state, 'phaseKill', 0.9);
    }

    if (state.outplays > state.bestOutplays) {
      state.bestOutplays = state.outplays;
      state.newRecord = true;
    }

    var burstColor = enemy.type === 'heavy' ? '#fbbf24' : enemy.type === 'rocketeer' ? '#fb923c' : '#ff4f79';
    spawnParticles(state, enemy.x, enemy.y, 0.55, burstColor, isOutplay ? 24 : 16, 5.4, 0.55);
    state.shake = Math.max(state.shake, isOutplay ? 0.45 : 0.2);
    pushSound(state, 'enemyKill', 0.8);

    // Tutorial progression checks
    if (state.mode === 'tutorial') {
      if (state.tutorialStep === 2 && enemy.type === 'heavy') {
        setupTutorialStep(state, 3);
        pushCallout(state, 'CORE SHATTERED!', 'gold', 1.4);
      } else if (state.tutorialStep === 3 && (enemy.type === 'dummy' || isOutplay)) {
        state.tutorialOutplayDone = true;
        state.tutorialCompletedOnce = true;
        startGame(state, true);
      }
    }
  }

  function damageEnemy(state, enemy, amount, cause, isCrit) {
    if (!enemy || !enemy.alive) return false;
    enemy.hp -= amount;
    enemy.hitFlash = 0.14;
    if (isCrit) {
      spawnParticles(state, enemy.x, enemy.y, 0.65, '#fbbf24', 10, 4.0, 0.35);
      pushCallout(state, 'CRIT ×3', 'gold', 0.7);
    } else {
      spawnParticles(state, enemy.x, enemy.y, 0.55, cause === 'hazard' ? '#f43f5e' : '#38bdf8', 5, 2.8, 0.25);
    }
    if (enemy.hp <= 0) {
      killEnemy(state, enemy, cause);
      return true;
    }
    return false;
  }

  function detonateBarrel(state, barrel, chainCause) {
    if (!barrel || !barrel.alive) return false;
    barrel.alive = false;
    barrel.fuseTimer = 0;

    if (barrel.padIndex >= 0 && state.mode === 'playing') {
      state.barrelRespawnTimers.push({ padIndex: barrel.padIndex, timer: 9.5 });
    }

    spawnParticles(state, barrel.x, barrel.y, 0.45, '#fb923c', 26, 6.8, 0.6);
    spawnParticles(state, barrel.x, barrel.y, 0.6, '#fef08a', 14, 4.8, 0.45);
    state.shake = Math.max(state.shake, 0.55);
    state.hitstop = Math.max(state.hitstop, 0.03);
    pushSound(state, 'explosion', 1.0);

    // Damage enemies in blast radius
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!e.alive) continue;
      var d = dist2D(barrel.x, barrel.y, e.x, e.y);
      if (d <= BARREL_RADIUS) {
        var falloff = 1 - (d / BARREL_RADIUS) * 0.45;
        damageEnemy(state, e, BARREL_DAMAGE * falloff, chainCause || 'barrel', false);
      }
    }

    // Chain-detonate neighboring barrels with juicy staggered fuse
    for (var j = 0; j < state.barrels.length; j++) {
      var other = state.barrels[j];
      if (!other.alive || other.id === barrel.id) continue;
      if (dist2D(barrel.x, barrel.y, other.x, other.y) <= BARREL_RADIUS * 1.15) {
        if (other.fuseTimer <= 0) {
          other.fuseTimer = 0.14;
        }
      }
    }

    // Light player splash if standing very close (reduced during swap invuln!)
    var dp = dist2D(barrel.x, barrel.y, state.player.x, state.player.y);
    if (dp <= BARREL_RADIUS * 0.72 && state.player.swapInvuln <= 0) {
      damagePlayer(state, 18 * (1 - dp / BARREL_RADIUS));
    }
    return true;
  }

  function damagePlayer(state, amount) {
    var p = state.player;
    if (p.swapInvuln > 0 || (state.mode !== 'playing' && state.mode !== 'tutorial')) return;
    p.shieldDelay = 3.2;
    p.damageFlash = clamp(p.damageFlash + 0.55, 0, 1);
    state.shake = Math.max(state.shake, 0.28);
    pushSound(state, 'playerHit', 0.85);

    var rem = amount;
    if (p.shield > 0) {
      var absorbed = Math.min(p.shield, rem);
      p.shield -= absorbed;
      rem -= absorbed;
    }
    if (rem > 0) {
      p.hp = Math.max(0, p.hp - rem);
    }

    // Tutorial never kills the player!
    if (state.mode === 'tutorial' && p.hp < 25) {
      p.hp = 60;
      p.shield = 60;
    }

    if (p.hp <= 0 && state.mode === 'playing') {
      state.mode = 'gameover';
      if (state.wave > state.bestWave) {
        state.bestWave = state.wave;
        state.newRecord = true;
      }
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        state.newRecord = true;
      }
      if (state.outplays > state.bestOutplays) {
        state.bestOutplays = state.outplays;
        state.newRecord = true;
      }
      pushSound(state, 'gameover', 1.0);
    }
  }

  function firePulse(state) {
    var p = state.player;
    if (state.mode !== 'playing' && state.mode !== 'tutorial') return false;
    if (p.pulseCd > 0 || p.reloadTimer > 0) return false;
    if (p.ammo <= 0) {
      startReload(state);
      return false;
    }

    p.ammo--;
    p.pulseCd = PULSE_COOLDOWN;
    p.gunRecoil = 1.0;
    p.muzzleFlash = 0.085;
    state.shake = Math.max(state.shake, 0.07);
    pushSound(state, 'pulse', 0.8);

    // Hitscan check with slight generous width against enemies and barrels
    var dirX = Math.cos(p.angle);
    var dirY = Math.sin(p.angle);
    var wallHit = castRayDDA(state.walls, p.x, p.y, dirX, dirY, 26);
    var maxDist = wallHit.hit ? wallHit.dist : 26;

    var bestTarget = null;
    var bestDist = maxDist;

    function testCircle(obj, pad) {
      if (!obj.alive) return;
      var rx = obj.x - p.x;
      var ry = obj.y - p.y;
      var proj = rx * dirX + ry * dirY;
      if (proj < 0.25 || proj > bestDist) return;
      var perp = Math.abs(rx * -dirY + ry * dirX);
      if (perp <= obj.radius + pad) {
        bestDist = proj;
        bestTarget = obj;
      }
    }

    for (var i = 0; i < state.enemies.length; i++) testCircle(state.enemies[i], 0.14);
    for (var j = 0; j < state.barrels.length; j++) testCircle(state.barrels[j], 0.15);

    // Visible kinetic tracer streak
    var endX = p.x + dirX * bestDist;
    var endY = p.y + dirY * bestDist;
    state.projectiles.push({
      id: state.nextId++,
      kind: 'tracer',
      owner: 'player',
      x: p.x + dirX * 0.45,
      y: p.y + dirY * 0.45,
      tx: endX,
      ty: endY,
      life: 0.09,
      maxLife: 0.09,
      age: 0
    });

    if (bestTarget) {
      if (bestTarget.kind === 'barrel') {
        bestTarget.hp -= PULSE_DAMAGE;
        bestTarget.hitFlash = 0.14;
        state.hitmarkerTimer = 0.14;
        state.hitmarkerCrit = false;
        spawnParticles(state, bestTarget.x, bestTarget.y, 0.5, '#fbbf24', 7, 3.8, 0.28);
        pushSound(state, 'hit', 0.8);
        if (bestTarget.hp <= 0) {
          detonateBarrel(state, bestTarget, 'barrel');
        }
      } else {
        var isRear = checkRearCrit(bestTarget, p.x, p.y);
        var dmg = PULSE_DAMAGE;
        if (isRear) {
          dmg *= REAR_CRIT_MULT;
        } else if (bestTarget.type === 'heavy') {
          dmg *= HEAVY_FRONT_MULT;
        }
        state.hitmarkerTimer = 0.18;
        state.hitmarkerCrit = isRear;
        pushSound(state, isRear ? 'crit' : 'hit', isRear ? 1.0 : 0.75);
        damageEnemy(state, bestTarget, dmg, isRear ? 'crit' : 'pulse', isRear);
      }
    } else if (wallHit.hit) {
      spawnParticles(state, endX - dirX * 0.06, endY - dirY * 0.06, 0.5, '#38bdf8', 5, 2.5, 0.22);
    }

    if (p.ammo === 0) startReload(state);
    return true;
  }

  function startReload(state) {
    var p = state.player;
    if (p.reloadTimer > 0 || p.ammo >= p.maxAmmo) return false;
    p.reloadTimer = RELOAD_TIME;
    pushSound(state, 'reload', 0.75);
    return true;
  }

  function triggerDash(state, input) {
    var p = state.player;
    if (p.dashCd > 0) return false;
    var f = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    var s = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (f === 0 && s === 0) f = 1;
    var dirX = Math.cos(p.angle);
    var dirY = Math.sin(p.angle);
    var mx = dirX * f - dirY * s;
    var my = dirY * f + dirX * s;
    var len = Math.sqrt(mx * mx + my * my) || 1;
    p.vx += (mx / len) * 9.5;
    p.vy += (my / len) * 9.5;
    p.hopVel = 0.55;
    p.dashCd = DASH_COOLDOWN;
    state.fovSnap = Math.max(state.fovSnap, 0.09);
    pushSound(state, 'dash', 0.7);
    return true;
  }

  function spawnRocket(state, owner, x, y, angle) {
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    state.projectiles.push({
      id: state.nextId++,
      kind: 'rocket',
      owner: owner,
      ownerId: owner && owner.id ? owner.id : null,
      x: x + dx * 0.45,
      y: y + dy * 0.45,
      vx: dx * ROCKET_SPEED,
      vy: dy * ROCKET_SPEED,
      angle: angle,
      radius: 0.28,
      life: 6.5,
      age: 0,
      trailTimer: 0
    });
    pushSound(state, 'rocket', 0.85);
  }

  // =========================================================================
  // UPDATE LOOP (Pure Simulation Step)
  // =========================================================================
  function updateProjectiles(state, dt) {
    for (var i = state.projectiles.length - 1; i >= 0; i--) {
      var pr = state.projectiles[i];
      pr.age += dt;
      pr.life -= dt;
      if (pr.life <= 0) {
        state.projectiles.splice(i, 1);
        continue;
      }

      if (pr.kind === 'tracer') continue;

      if (pr.kind === 'swapDart') {
        // Gentle magnetism toward locked target if still alive
        if (pr.targetId !== null) {
          var tgt = findSwappableById(state, pr.targetId);
          if (tgt) {
            var tx = tgt.x - pr.x;
            var ty = tgt.y - pr.y;
            var td = Math.sqrt(tx * tx + ty * ty) || 1;
            pr.vx = (tx / td) * SWAP_DART_SPEED;
            pr.vy = (ty / td) * SWAP_DART_SPEED;
          }
        }
        var nx = pr.x + pr.vx * dt;
        var ny = pr.y + pr.vy * dt;

        // Hit check against any swappable!
        var hit = findDartHit(state, pr.x, pr.y, nx, ny, 0.36);
        if (hit) {
          executeSwap(state, hit);
          state.projectiles.splice(i, 1);
          continue;
        }
        if (isWallAt(state.walls, nx, ny)) {
          spawnParticles(state, pr.x, pr.y, 0.5, '#a855f7', 10, 3.2, 0.3);
          state.player.swapCd = Math.min(state.player.swapCd, 0.32); // refund fast on wall miss
          state.projectiles.splice(i, 1);
          continue;
        }
        pr.x = nx;
        pr.y = ny;
        spawnParticles(state, pr.x, pr.y, 0.52, '#c084fc', 1, 0.8, 0.16);
      } else if (pr.kind === 'enemyBolt') {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (isWallAt(state.walls, pr.x, pr.y)) {
          spawnParticles(state, pr.x, pr.y, 0.5, '#ff4f79', 4, 2.2, 0.22);
          state.projectiles.splice(i, 1);
          continue;
        }
        if (dist2D(pr.x, pr.y, state.player.x, state.player.y) < PLAYER_RADIUS + pr.radius) {
          damagePlayer(state, 10);
          state.projectiles.splice(i, 1);
          continue;
        }
      } else if (pr.kind === 'rocket') {
        // Mild homing-ish turn toward player (unless tutorial straight lane rocket)
        if (state.mode === 'playing') {
          var wantAng = Math.atan2(state.player.y - pr.y, state.player.x - pr.x);
          var diff = normalizeAngle(wantAng - pr.angle);
          var maxTurn = 0.72 * dt;
          pr.angle += clamp(diff, -maxTurn, maxTurn);
          pr.vx = Math.cos(pr.angle) * ROCKET_SPEED;
          pr.vy = Math.sin(pr.angle) * ROCKET_SPEED;
        }
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        pr.trailTimer -= dt;
        if (pr.trailTimer <= 0) {
          pr.trailTimer = 0.045;
          spawnParticles(state, pr.x, pr.y, 0.5, '#fb923c', 1, 0.7, 0.28);
        }

        var explode = false;
        var directEnemy = null;

        if (isWallAt(state.walls, pr.x, pr.y)) {
          explode = true;
        }
        // Friendly-fire hijack check against ANY enemy (shooter protected briefly for 0.45s)
        if (!explode) {
          for (var ei = 0; ei < state.enemies.length; ei++) {
            var e = state.enemies[ei];
            if (!e.alive) continue;
            if (e.id === pr.ownerId && pr.age < 0.45) continue;
            if (dist2D(pr.x, pr.y, e.x, e.y) < e.radius + pr.radius + 0.14) {
              explode = true;
              directEnemy = e;
              break;
            }
          }
        }
        // Barrel collision!
        if (!explode) {
          for (var bi = 0; bi < state.barrels.length; bi++) {
            var b = state.barrels[bi];
            if (!b.alive) continue;
            if (dist2D(pr.x, pr.y, b.x, b.y) < b.radius + pr.radius + 0.1) {
              explode = true;
              detonateBarrel(state, b, 'hijack');
              break;
            }
          }
        }
        // Player collision
        if (!explode && dist2D(pr.x, pr.y, state.player.x, state.player.y) < PLAYER_RADIUS + pr.radius) {
          explode = true;
        }

        if (explode) {
          explodeRocket(state, pr, directEnemy);
          state.projectiles.splice(i, 1);
        }
      }
    }
  }

  function explodeRocket(state, pr, directEnemy) {
    spawnParticles(state, pr.x, pr.y, 0.5, '#fb923c', 22, 6.0, 0.52);
    spawnParticles(state, pr.x, pr.y, 0.6, '#ff4f79', 14, 4.4, 0.4);
    state.shake = Math.max(state.shake, 0.42);
    pushSound(state, 'explosion', 0.9);

    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!e.alive) continue;
      var d = dist2D(pr.x, pr.y, e.x, e.y);
      if (e === directEnemy || d <= ROCKET_SPLASH) {
        var scale = e === directEnemy ? 1.0 : 1 - (d / ROCKET_SPLASH) * 0.4;
        // Any enemy killed by an enemy rocket scores HIJACK!
        damageEnemy(state, e, ROCKET_DAMAGE * scale, 'hijack', false);
      }
    }
    for (var j = 0; j < state.barrels.length; j++) {
      var b = state.barrels[j];
      if (b.alive && dist2D(pr.x, pr.y, b.x, b.y) <= ROCKET_SPLASH) {
        if (b.fuseTimer <= 0) b.fuseTimer = 0.08;
      }
    }
    var dp = dist2D(pr.x, pr.y, state.player.x, state.player.y);
    if (dp <= ROCKET_SPLASH * 0.78) {
      damagePlayer(state, 28 * (1 - dp / ROCKET_SPLASH));
    }
  }

  function findSwappableById(state, id) {
    var i;
    for (i = 0; i < state.enemies.length; i++) if (state.enemies[i].id === id && state.enemies[i].alive) return state.enemies[i];
    for (i = 0; i < state.barrels.length; i++) if (state.barrels[i].id === id && state.barrels[i].alive) return state.barrels[i];
    for (i = 0; i < state.beacons.length; i++) if (state.beacons[i].id === id && state.beacons[i].alive) return state.beacons[i];
    return null;
  }

  function findDartHit(state, x1, y1, x2, y2, pad) {
    var sx = x2 - x1;
    var sy = y2 - y1;
    var segLenSq = sx * sx + sy * sy;
    var best = null;
    var bestT = 2;

    function test(obj) {
      if (!obj.alive) return;
      var t = 0;
      if (segLenSq > 1e-6) {
        t = clamp(((obj.x - x1) * sx + (obj.y - y1) * sy) / segLenSq, 0, 1);
      }
      var cx = x1 + sx * t;
      var cy = y1 + sy * t;
      if (dist2D(cx, cy, obj.x, obj.y) <= obj.radius + pad && t < bestT) {
        bestT = t;
        best = obj;
      }
    }

    var i;
    for (i = 0; i < state.enemies.length; i++) test(state.enemies[i]);
    for (i = 0; i < state.barrels.length; i++) test(state.barrels[i]);
    for (i = 0; i < state.beacons.length; i++) test(state.beacons[i]);
    return best;
  }

  function updateEnemies(state, dt) {
    var p = state.player;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!e.alive) continue;
      e.anim += dt * (e.type === 'trooper' ? 8 : 4.5);
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.swappedTimer > 0) e.swappedTimer = Math.max(0, e.swappedTimer - dt);
      if (e.chargeGlow > 0) e.chargeGlow = Math.max(0, e.chargeGlow - dt * 1.6);

      // Apply residual swapped velocity impulse
      if (Math.abs(e.vx) > 0.05 || Math.abs(e.vy) > 0.05) {
        var slid = moveWithCollision(state.walls, e.x, e.y, e.vx * dt, e.vy * dt, e.radius);
        e.x = slid.x;
        e.y = slid.y;
        var damp = Math.max(0, 1 - dt * 6.5);
        e.vx *= damp;
        e.vy *= damp;
      }

      // Check glowing Plasma Hazard Pit floor kill!
      if (getFloorAt(state.floors, e.x, e.y) === 1 && e.type !== 'dummy') {
        e.hazardTick -= dt;
        if (e.hazardTick <= 0) {
          e.hazardTick = 0.09;
          spawnParticles(state, e.x, e.y, 0.12, '#f43f5e', 5, 2.8, 0.3);
        }
        damageEnemy(state, e, HAZARD_ENEMY_DPS * dt, 'hazard', false);
        if (!e.alive) continue;
      } else if (e.type === 'dummy' && getFloorAt(state.floors, e.x, e.y) === 1) {
        // Dummies in hazard pit melt too!
        damageEnemy(state, e, HAZARD_ENEMY_DPS * dt, 'hazard', false);
        if (!e.alive) continue;
      }

      // Stunned after Swap — disoriented!
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        continue;
      }

      // Dummies & tutorial Heavy hold still so player can clearly read mechanics
      if (e.type === 'dummy') continue;
      if (state.mode === 'tutorial') {
        if (state.tutorialStep === 2 && e.type === 'heavy') {
          // Keep Heavy facing South initially; slow turn once swapped so back-core stays readable
          if (e.swappedTimer <= 0) {
            e.angle = Math.PI / 2;
          }
          continue;
        }
        if (state.tutorialStep === 3 && e.type === 'rocketeer') {
          e.angle = Math.PI / 2;
          continue;
        }
      }

      var dx = p.x - e.x;
      var dy = p.y - e.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var desiredAngle = Math.atan2(dy, dx);

      // Heavies turn slowly so flanking / swapping behind them stays gratifying!
      var turnRate = e.type === 'heavy' ? 1.15 : e.type === 'rocketeer' ? 1.85 : 3.2;
      var diff = normalizeAngle(desiredAngle - e.angle);
      e.angle += clamp(diff, -turnRate * dt, turnRate * dt);

      // Movement AI
      e.strafeTimer -= dt;
      if (e.strafeTimer <= 0) {
        e.strafeDir = -e.strafeDir;
        e.strafeTimer = 1.1 + state.rng() * 1.5;
      }
      var prefDist = e.type === 'trooper' ? 5.0 : e.type === 'heavy' ? 5.8 : 7.5;
      var moveFwd = d > prefDist + 1.0 ? 1 : d < prefDist - 1.2 ? -0.55 : 0;
      var moveStrafe = e.type === 'heavy' ? e.strafeDir * 0.25 : e.strafeDir * 0.72;
      var ux = dx / d;
      var uy = dy / d;
      var mx = ux * moveFwd - uy * moveStrafe;
      var my = uy * moveFwd + ux * moveStrafe;
      var ml = Math.sqrt(mx * mx + my * my);
      if (ml > 0.01) {
        var stepX = (mx / ml) * e.speed * dt;
        var stepY = (my / ml) * e.speed * dt;
        // Mild avoidance of stepping directly into hazard pits on their own (so player swaps feel clever!)
        if (getFloorAt(state.floors, e.x + stepX * 2.2, e.y + stepY * 2.2) === 1) {
          stepX = -stepX * 0.4;
          stepY = -stepY * 0.4;
          e.strafeDir = -e.strafeDir;
        }
        var moved = moveWithCollision(state.walls, e.x, e.y, stepX, stepY, e.radius);
        e.x = moved.x;
        e.y = moved.y;
      }

      // Firing AI
      e.fireCd -= dt;
      if (e.fireCd <= 0.45 && e.type === 'rocketeer') {
        e.chargeGlow = 1.0;
      }
      if (e.fireCd <= 0 && hasLineOfSight(state.walls, e.x, e.y, p.x, p.y) && Math.abs(diff) < 0.7) {
        if (e.type === 'rocketeer') {
          spawnRocket(state, e, e.x, e.y, desiredAngle);
          e.fireCd = 2.6 + state.rng() * 1.1;
        } else {
          var spd = e.type === 'heavy' ? 8.2 : 9.4;
          var spread = (state.rng() - 0.5) * 0.1;
          var ba = desiredAngle + spread;
          state.projectiles.push({
            id: state.nextId++,
            kind: 'enemyBolt',
            owner: 'enemy',
            x: e.x + Math.cos(ba) * 0.4,
            y: e.y + Math.sin(ba) * 0.4,
            vx: Math.cos(ba) * spd,
            vy: Math.sin(ba) * spd,
            radius: 0.16,
            life: 2.8,
            age: 0
          });
          e.fireCd = e.type === 'heavy' ? 1.35 + state.rng() * 0.5 : 1.15 + state.rng() * 0.7;
        }
      }
    }

    // Soft enemy-enemy separation
    for (var a = 0; a < state.enemies.length; a++) {
      var ea = state.enemies[a];
      if (!ea.alive) continue;
      for (var b = a + 1; b < state.enemies.length; b++) {
        var eb = state.enemies[b];
        if (!eb.alive) continue;
        var sx = eb.x - ea.x;
        var sy = eb.y - ea.y;
        var sd = Math.sqrt(sx * sx + sy * sy) || 0.001;
        var minD = ea.radius + eb.radius + 0.12;
        if (sd < minD) {
          var push = (minD - sd) * 0.5;
          var px = (sx / sd) * push;
          var py = (sy / sd) * push;
          var ma = moveWithCollision(state.walls, ea.x, ea.y, -px, -py, ea.radius);
          var mb = moveWithCollision(state.walls, eb.x, eb.y, px, py, eb.radius);
          ea.x = ma.x; ea.y = ma.y;
          eb.x = mb.x; eb.y = mb.y;
        }
      }
    }

    // Prune dead enemies
    state.enemies = state.enemies.filter(function (e) { return e.alive; });
  }

  function stepSimulation(state, dt, input) {
    var safeDt = clamp(dt || 0.016, 0, 0.05);
    input = input || {};
    state.time += safeDt;

    if (state.mode === 'paused' || state.mode === 'gameover') {
      return state;
    }

    if (state.mode === 'title') {
      // Gentle showcase orbit around arena center
      var orbit = state.time * 0.22;
      state.player.x = 9.0 + Math.cos(orbit) * 4.9;
      state.player.y = 9.0 + Math.sin(orbit) * 4.9;
      state.player.angle = Math.atan2(9.0 - state.player.y, 9.0 - state.player.x) + Math.sin(state.time * 0.4) * 0.12;
      for (var bi = 0; bi < state.beacons.length; bi++) {
        state.beacons[bi].phase += safeDt * 2.4;
      }
      return state;
    }

    // Micro hitstop for juicy swaps & explosions
    if (state.hitstop > 0) {
      state.hitstop = Math.max(0, state.hitstop - safeDt);
      safeDt *= 0.22;
    }

    var p = state.player;

    // Timers
    if (p.pulseCd > 0) p.pulseCd = Math.max(0, p.pulseCd - safeDt);
    if (p.swapCd > 0) p.swapCd = Math.max(0, p.swapCd - safeDt);
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - safeDt);
    if (p.muzzleFlash > 0) p.muzzleFlash = Math.max(0, p.muzzleFlash - safeDt);
    if (p.swapMuzzle > 0) p.swapMuzzle = Math.max(0, p.swapMuzzle - safeDt);
    if (p.swapInvuln > 0) p.swapInvuln = Math.max(0, p.swapInvuln - safeDt);
    if (p.swapHazardGrace > 0) p.swapHazardGrace = Math.max(0, p.swapHazardGrace - safeDt);
    if (p.damageFlash > 0) p.damageFlash = Math.max(0, p.damageFlash - safeDt * 2.2);
    if (p.gunRecoil > 0) p.gunRecoil = Math.max(0, p.gunRecoil - safeDt * 8.5);
    if (p.swapRecoil > 0) p.swapRecoil = Math.max(0, p.swapRecoil - safeDt * 5.2);
    if (state.swapComboTimer > 0) state.swapComboTimer = Math.max(0, state.swapComboTimer - safeDt);
    if (state.swapFlash > 0) state.swapFlash = Math.max(0, state.swapFlash - safeDt * 3.0);
    if (state.fovSnap > 0) state.fovSnap = Math.max(0, state.fovSnap - safeDt * 0.95);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - safeDt * 2.1);
    if (state.hitmarkerTimer > 0) state.hitmarkerTimer = Math.max(0, state.hitmarkerTimer - safeDt);
    if (state.waveBannerTimer > 0) state.waveBannerTimer = Math.max(0, state.waveBannerTimer - safeDt);

    // Shield regen
    if (p.shieldDelay > 0) {
      p.shieldDelay -= safeDt;
    } else if (p.shield < p.maxShield) {
      p.shield = Math.min(p.maxShield, p.shield + 14 * safeDt);
    }

    // Reload finish
    if (p.reloadTimer > 0) {
      p.reloadTimer -= safeDt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        p.ammo = p.maxAmmo;
      }
    }

    // Turning (mouse look delta + Arrow keys fallback)
    if (input.turnDelta) {
      p.angle = normalizeAngle(p.angle + input.turnDelta);
    }
    var keyTurn = (input.turnRight ? 1 : 0) - (input.turnLeft ? 1 : 0);
    if (keyTurn !== 0) {
      p.angle = normalizeAngle(p.angle + keyTurn * 2.45 * safeDt);
    }

    // Movement & Sprint / Dash burst
    if (input.dashPressed) {
      triggerDash(state, input);
    }
    var f = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    var s = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var dirX = Math.cos(p.angle);
    var dirY = Math.sin(p.angle);
    var spd = PLAYER_SPEED * (input.sprint ? SPRINT_MULT : 1.0);
    var wishX = dirX * f - dirY * s;
    var wishY = dirY * f + dirX * s;
    var wl = Math.sqrt(wishX * wishX + wishY * wishY);
    if (wl > 0.01) {
      wishX = (wishX / wl) * spd;
      wishY = (wishY / wl) * spd;
      p.bobPhase += safeDt * (input.sprint ? 12.5 : 9.2);
    } else {
      wishX = 0;
      wishY = 0;
    }
    // Smooth acceleration + snappy friction
    var accel = wl > 0.01 ? 13.0 : 10.5;
    p.vx += (wishX - p.vx) * clamp(accel * safeDt, 0, 1);
    p.vy += (wishY - p.vy) * clamp(accel * safeDt, 0, 1);

    var movedP = moveWithCollision(state.walls, p.x, p.y, p.vx * safeDt, p.vy * safeDt, PLAYER_RADIUS);
    p.x = movedP.x;
    p.y = movedP.y;

    // Hop arc from dash burst
    if (p.hopOffset > 0 || p.hopVel !== 0) {
      p.hopOffset += p.hopVel * safeDt;
      p.hopVel -= 3.2 * safeDt;
      if (p.hopOffset <= 0) {
        p.hopOffset = 0;
        p.hopVel = 0;
      }
    }

    // Hazard floor warning for player (generous grace after swapping!)
    if (getFloorAt(state.floors, p.x, p.y) === 1 && p.swapHazardGrace <= 0) {
      p.hazardTick -= safeDt;
      if (p.hazardTick <= 0) {
        p.hazardTick = 0.25;
        damagePlayer(state, HAZARD_PLAYER_DPS * 0.25);
      }
    }

    // Actions
    if (input.reloadPressed) startReload(state);
    if (input.fireHeld || input.firePressed) firePulse(state);
    if (input.swapPressed) fireSwapDart(state);

    // Tutorial Step 3: steady slow crimson rockets from Rocketeer
    if (state.mode === 'tutorial' && state.tutorialStep === 3) {
      state.tutorialRocketTimer -= safeDt;
      if (state.tutorialRocketTimer <= 0) {
        state.tutorialRocketTimer = 2.4;
        var rk = null;
        for (var ri = 0; ri < state.enemies.length; ri++) {
          if (state.enemies[ri].type === 'rocketeer' && state.enemies[ri].alive) {
            rk = state.enemies[ri];
            break;
          }
        }
        if (rk) {
          spawnRocket(state, rk, rk.x, rk.y, Math.PI / 2);
        }
      }
    }

    // Barrel fuses & residual velocity from swaps
    for (var bi = 0; bi < state.barrels.length; bi++) {
      var b = state.barrels[bi];
      if (!b.alive) continue;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - safeDt);
      if (b.swappedTimer > 0) b.swappedTimer = Math.max(0, b.swappedTimer - safeDt);
      if (Math.abs(b.vx) > 0.05 || Math.abs(b.vy) > 0.05) {
        var bm = moveWithCollision(state.walls, b.x, b.y, b.vx * safeDt, b.vy * safeDt, b.radius);
        b.x = bm.x;
        b.y = bm.y;
        b.vx *= Math.max(0, 1 - safeDt * 6);
        b.vy *= Math.max(0, 1 - safeDt * 6);
      }
      if (b.fuseTimer > 0) {
        b.fuseTimer -= safeDt;
        if (b.fuseTimer <= 0) {
          detonateBarrel(state, b, 'barrel');
        }
      }
    }
    state.barrels = state.barrels.filter(function (b) { return b.alive; });

    // Barrel respawns in main arena
    for (var br = state.barrelRespawnTimers.length - 1; br >= 0; br--) {
      state.barrelRespawnTimers[br].timer -= safeDt;
      if (state.barrelRespawnTimers[br].timer <= 0) {
        var padIdx = state.barrelRespawnTimers[br].padIndex;
        var pad = BARREL_SPAWN_PADS[padIdx];
        if (pad && dist2D(pad.x, pad.y, p.x, p.y) > 1.3) {
          spawnBarrel(state, pad.x, pad.y, padIdx);
          spawnParticles(state, pad.x, pad.y, 0.4, '#fbbf24', 10, 2.8, 0.35);
          state.barrelRespawnTimers.splice(br, 1);
        } else {
          state.barrelRespawnTimers[br].timer = 1.5;
        }
      }
    }

    // Beacons animate
    for (var bci = 0; bci < state.beacons.length; bci++) {
      state.beacons[bci].phase += safeDt * 2.6;
    }

    updateProjectiles(state, safeDt);
    updateEnemies(state, safeDt);

    // Particles
    for (var pi = state.particles.length - 1; pi >= 0; pi--) {
      var pt = state.particles[pi];
      pt.life -= safeDt;
      if (pt.life <= 0) {
        state.particles.splice(pi, 1);
        continue;
      }
      pt.x += pt.vx * safeDt;
      pt.y += pt.vy * safeDt;
      pt.z = clamp(pt.z + pt.vz * safeDt, 0.05, 1.3);
      pt.vz -= 4.8 * safeDt;
    }

    // Tethers
    for (var ti = state.tethers.length - 1; ti >= 0; ti--) {
      state.tethers[ti].timer -= safeDt;
      if (state.tethers[ti].timer <= 0) state.tethers.splice(ti, 1);
    }

    // Callouts
    for (var ci = state.callouts.length - 1; ci >= 0; ci--) {
      state.callouts[ci].timer -= safeDt;
      if (state.callouts[ci].timer <= 0) state.callouts.splice(ci, 1);
    }

    // Live swap & crit lock indicators for crosshair
    state.currentSwapTarget = getSwapTarget(state);
    state.aimingCrit = !!(state.currentSwapTarget && state.currentSwapTarget.kind === 'enemy' &&
      checkRearCrit(state.currentSwapTarget, p.x, p.y));

    // Wave progression
    if (state.mode === 'playing' && state.enemies.length === 0) {
      if (state.waveClearTimer <= 0) {
        state.waveClearTimer = 1.8;
        if (state.wave > state.bestWave) {
          state.bestWave = state.wave;
          state.newRecord = true;
        }
        pushCallout(state, 'WAVE ' + state.wave + ' CLEARED!', 'cyan', 1.6);
        p.shield = p.maxShield;
      } else {
        state.waveClearTimer -= safeDt;
        if (state.waveClearTimer <= 0) {
          spawnWave(state, state.wave + 1);
        }
      }
    }

    return state;
  }

  function buildMiniMapData(state) {
    return {
      width: MAP_W,
      height: MAP_H,
      walls: state.walls,
      floors: state.floors,
      player: { x: state.player.x, y: state.player.y, angle: state.player.angle },
      enemies: state.enemies.map(function (e) {
        return { x: e.x, y: e.y, angle: e.angle, type: e.type, stunned: e.stunTimer > 0 };
      }),
      barrels: state.barrels.map(function (b) { return { x: b.x, y: b.y }; }),
      beacons: state.beacons.map(function (b) { return { x: b.x, y: b.y }; }),
      rockets: state.projectiles.filter(function (pr) { return pr.kind === 'rocket'; })
        .map(function (pr) { return { x: pr.x, y: pr.y, angle: pr.angle }; })
    };
  }

  var SwapshotCore = {
    RENDER_W: RENDER_W,
    RENDER_H: RENDER_H,
    MAP_W: MAP_W,
    MAP_H: MAP_H,
    MAX_AMMO: MAX_AMMO,
    SWAP_COOLDOWN: SWAP_COOLDOWN,
    SWAP_STUN_TIME: SWAP_STUN_TIME,
    SWAP_COMBO_WINDOW: SWAP_COMBO_WINDOW,
    REAR_CRIT_MULT: REAR_CRIT_MULT,
    ARENA_WALLS: ARENA_WALLS,
    ARENA_FLOORS: ARENA_FLOORS,
    TUTORIAL_WALLS: TUTORIAL_WALLS,
    TUTORIAL_FLOORS: TUTORIAL_FLOORS,
    checkMapConnectivity: checkMapConnectivity,
    castRayDDA: castRayDDA,
    hasLineOfSight: hasLineOfSight,
    checkRearCrit: checkRearCrit,
    createGameState: createGameState,
    setupTitleShowcase: setupTitleShowcase,
    startTutorial: startTutorial,
    startGame: startGame,
    spawnWave: spawnWave,
    spawnEnemy: spawnEnemy,
    spawnBarrel: spawnBarrel,
    spawnBeacon: spawnBeacon,
    spawnRocket: spawnRocket,
    getSwapTarget: getSwapTarget,
    executeSwap: executeSwap,
    firePulse: firePulse,
    fireSwapDart: fireSwapDart,
    damageEnemy: damageEnemy,
    detonateBarrel: detonateBarrel,
    updateProjectiles: updateProjectiles,
    stepSimulation: stepSimulation,
    buildMiniMapData: buildMiniMapData
  };

  root.SwapshotCore = SwapshotCore;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SwapshotCore;
  }

  // =========================================================================
  // BROWSER CLIENT (Guarded so jsc/Node pure core tests stay clean!)
  // =========================================================================
  if (typeof document === 'undefined') {
    return;
  }

  // Endian-safe RGBA -> Uint32 pixel packing
  var isLittleEndian = (function () {
    var b = new ArrayBuffer(4);
    new Uint32Array(b)[0] = 0x0a0b0c0d;
    return new Uint8Array(b)[0] === 0x0d;
  })();

  function packRGBA(r, g, b, a) {
    r = r & 255; g = g & 255; b = b & 255; a = (a === undefined ? 255 : a) & 255;
    return isLittleEndian
      ? ((a << 24) | (b << 16) | (g << 8) | r) >>> 0
      : ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;
  }

  function shadePixel(col, factor, fogAmt) {
    var r, g, b;
    if (isLittleEndian) {
      r = col & 255; g = (col >> 8) & 255; b = (col >> 16) & 255;
    } else {
      r = (col >> 24) & 255; g = (col >> 16) & 255; b = (col >> 8) & 255;
    }
    var fr = 10, fg = 5, fb = 22; // deep cyber-vault indigo fog
    r = r * factor * (1 - fogAmt) + fr * fogAmt;
    g = g * factor * (1 - fogAmt) + fg * fogAmt;
    b = b * factor * (1 - fogAmt) + fb * fogAmt;
    return packRGBA(r > 255 ? 255 : r, g > 255 ? 255 : g, b > 255 ? 255 : b, 255);
  }

  // =========================================================================
  // PROCEDURAL TEXTURES (64x64 Uint32Array)
  // =========================================================================
  function buildTextures() {
    var tex = {};

    function mk(fn) {
      var arr = new Uint32Array(TEX_SIZE * TEX_SIZE);
      for (var y = 0; y < TEX_SIZE; y++) {
        for (var x = 0; x < TEX_SIZE; x++) {
          arr[y * TEX_SIZE + x] = fn(x, y);
        }
      }
      return arr;
    }

    // 1: Dark-violet & gold cyber-vault slate wall
    tex[1] = mk(function (x, y) {
      var border = x < 2 || y < 2 || x > 61 || y > 61;
      var grain = ((x * 13 ^ y * 29) & 7) - 3;
      var r = 34 + grain, g = 24 + grain, b = 58 + grain;
      if (y === 0 || y === 63 || y === 31) { r = 18; g = 12; b = 34; }
      if (y === 12 || y === 51) { r = 200; g = 148; b = 36; } // gold trim band
      if ((x === 16 || x === 48) && y > 13 && y < 50) { r = 112; g = 52; b = 195; } // violet circuit seam
      if (x % 32 === 0 && y > 14 && y < 49) { r = 20; g = 12; b = 36; }
      if (y === 31 && x > 18 && x < 46 && x % 4 < 2) { r = 162; g = 86; b = 245; }
      if (border) { r = 16; g = 10; b = 28; }
      return packRGBA(r, g, b);
    });

    // 2: Armored chevron pillar
    tex[2] = mk(function (x, y) {
      var r = 46, g = 40, b = 68;
      var rib = (x % 16 < 2);
      if (rib) { r = 24; g = 18; b = 40; }
      if (y >= 46 && y < 58) {
        // Gold/obsidian hazard chevrons
        var ch = ((x + y) >> 3) & 1;
        if (ch) { r = 235; g = 175; b = 38; } else { r = 20; g = 14; b = 26; }
      }
      if (y < 6 || y >= 59) { r = 92; g = 58; b = 148; }
      if (x > 26 && x < 38 && y > 14 && y < 38) {
        r = 34; g = 180; b = 225;
        if (x > 29 && x < 35 && y > 18 && y < 34) { r = 195; g = 245; b = 255; }
      }
      return packRGBA(r, g, b);
    });

    // 3: Gold-trimmed obsidian sniper ledge wall
    tex[3] = mk(function (x, y) {
      var r = 28, g = 18, b = 46;
      if (y % 16 === 0 || x % 32 === 0) { r = 14; g = 8; b = 24; }
      if (y >= 28 && y <= 34) { r = 222; g = 164; b = 42; }
      if (y === 27 || y === 35) { r = 102; g = 60; b = 16; }
      if ((y > 6 && y < 22 || y > 40 && y < 56) && x % 16 === 8) {
        r = 168; g = 85; b = 247;
      }
      return packRGBA(r, g, b);
    });

    // 4: Phase Lab calibration wall (tutorial)
    tex[4] = mk(function (x, y) {
      var r = 24, g = 34, b = 62;
      if (x % 16 === 0 || y % 16 === 0) { r = 46; g = 128; b = 165; }
      if (y === 32 || x === 32) { r = 168; g = 95; b = 245; }
      if (y < 4 || y > 59) { r = 232; g = 175; b = 46; }
      if (((x + y) % 32 === 0) && y > 8 && y < 56) { r = 52; g = 195; b = 225; }
      return packRGBA(r, g, b);
    });

    // 5: Inner violet core monolith
    tex[5] = mk(function (x, y) {
      var r = 30, g = 16, b = 52;
      var distC = Math.abs(x - 32);
      if (distC < 10 && y > 6 && y < 58) {
        var glow = 1 - distC / 10;
        r = 125 + glow * 115;
        g = 40 + glow * 130;
        b = 225 + glow * 30;
      }
      if (y < 5 || y > 58) { r = 215; g = 162; b = 40; }
      return packRGBA(r, g, b);
    });

    return tex;
  }

  // =========================================================================
  // WEB AUDIO SYNTH (Safely Wrapped)
  // =========================================================================
  function createAudio() {
    var ctx = null;
    var muted = false;

    function unlock() {
      if (muted) return null;
      try {
        if (!ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended' && ctx.resume) {
          ctx.resume().catch(function () {});
        }
        return ctx;
      } catch (e) {
        return null;
      }
    }

    function tone(type, f1, f2, dur, gainVal, delay) {
      if (muted) return;
      var c = unlock();
      if (!c) return;
      try {
        var now = c.currentTime + (delay || 0);
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, now);
        if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(gainVal, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {}
    }

    function noise(dur, gainVal, cutoff) {
      if (muted) return;
      var c = unlock();
      if (!c) return;
      try {
        var len = Math.floor(c.sampleRate * dur);
        var buf = c.createBuffer(1, len, c.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        var src = c.createBufferSource();
        src.buffer = buf;
        var flt = c.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = cutoff || 1400;
        var g = c.createGain();
        g.gain.value = gainVal;
        src.connect(flt);
        flt.connect(g);
        g.connect(c.destination);
        src.start();
      } catch (e) {}
    }

    function play(name, scale) {
      if (muted) return;
      var s = scale === undefined ? 1 : scale;
      if (name === 'pulse') {
        tone('triangle', 520, 140, 0.085, 0.14 * s);
        noise(0.045, 0.07 * s, 2600);
      } else if (name === 'hit') {
        tone('sine', 960, 620, 0.045, 0.08 * s);
      } else if (name === 'crit') {
        tone('sine', 1240, 1680, 0.11, 0.12 * s);
        tone('triangle', 880, 1320, 0.1, 0.08 * s, 0.02);
      } else if (name === 'swapFire') {
        tone('sawtooth', 360, 980, 0.11, 0.09 * s);
      } else if (name === 'swap') {
        // Signature dramatic bass drop + violet harmonic shimmer!
        tone('sine', 240, 54, 0.24, 0.22 * s);
        tone('triangle', 420, 1180, 0.22, 0.13 * s);
        tone('sine', 660, 990, 0.28, 0.09 * s, 0.03);
      } else if (name === 'outplay') {
        tone('triangle', 523, 523, 0.12, 0.12 * s, 0);
        tone('triangle', 659, 659, 0.12, 0.12 * s, 0.07);
        tone('triangle', 784, 1046, 0.24, 0.14 * s, 0.14);
      } else if (name === 'phaseKill') {
        tone('sine', 587, 880, 0.14, 0.11 * s, 0.04);
        tone('sine', 880, 1318, 0.18, 0.09 * s, 0.09);
      } else if (name === 'rocket') {
        tone('sawtooth', 140, 62, 0.26, 0.14 * s);
        noise(0.18, 0.09 * s, 720);
      } else if (name === 'explosion') {
        tone('sine', 120, 28, 0.36, 0.24 * s);
        noise(0.32, 0.18 * s, 950);
      } else if (name === 'enemyKill') {
        tone('square', 220, 92, 0.14, 0.09 * s);
      } else if (name === 'playerHit') {
        tone('sawtooth', 150, 58, 0.16, 0.14 * s);
      } else if (name === 'reload') {
        tone('square', 420, 280, 0.06, 0.06 * s, 0);
        tone('square', 320, 560, 0.08, 0.06 * s, 0.14);
      } else if (name === 'dash') {
        noise(0.12, 0.08 * s, 1900);
        tone('sine', 280, 520, 0.11, 0.07 * s);
      } else if (name === 'wave') {
        tone('triangle', 330, 440, 0.18, 0.11 * s, 0);
        tone('triangle', 440, 660, 0.24, 0.12 * s, 0.12);
      } else if (name === 'dry') {
        tone('square', 180, 140, 0.04, 0.05 * s);
      } else if (name === 'gameover') {
        tone('sawtooth', 260, 95, 0.45, 0.14 * s);
      }
    }

    return {
      unlock: unlock,
      play: play,
      toggleMute: function () { muted = !muted; return muted; },
      isMuted: function () { return muted; }
    };
  }

  // =========================================================================
  // LOCAL STORAGE RECORDS (Safely Wrapped)
  // =========================================================================
  function loadRecords() {
    var def = { bestScore: 0, bestWave: 0, bestOutplays: 0, tutorialDone: false };
    try {
      if (typeof localStorage === 'undefined') return def;
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestWave: Number(parsed.bestWave) || 0,
        bestOutplays: Number(parsed.bestOutplays) || 0,
        tutorialDone: !!parsed.tutorialDone
      };
    } catch (e) {
      return def;
    }
  }

  function saveRecords(rec) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch (e) {}
  }

  // =========================================================================
  // 3D SOFTWARE RENDERER (480x270 Uint32Array Z-Buffered DDA + Vector Gun)
  // =========================================================================
  function createRenderer(canvas, minimapCanvas) {
    var ctx = canvas.getContext('2d');
    var miniCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

    var bufCanvas = document.createElement('canvas');
    bufCanvas.width = RENDER_W;
    bufCanvas.height = RENDER_H;
    var bufCtx = bufCanvas.getContext('2d');
    var imgData = bufCtx.createImageData(RENDER_W, RENDER_H);
    var pixels = new Uint32Array(imgData.data.buffer);
    var zBuf = new Float32Array(RENDER_W);
    var textures = buildTextures();

    // Reusable draw list
    var spriteList = [];

    function plotPixel(x, y, col, z) {
      if (x < 0 || y < 0 || x >= RENDER_W || y >= RENDER_H) return;
      if (z !== undefined && z >= zBuf[x]) return;
      pixels[y * RENDER_W + x] = col;
    }

    function drawDisc(cx, cy, radius, col, z, alpha) {
      var x0 = Math.max(0, Math.floor(cx - radius));
      var x1 = Math.min(RENDER_W - 1, Math.ceil(cx + radius));
      var y0 = Math.max(0, Math.floor(cy - radius));
      var y1 = Math.min(RENDER_H - 1, Math.ceil(cy + radius));
      var r2 = radius * radius;
      for (var x = x0; x <= x1; x++) {
        if (z >= zBuf[x]) continue;
        var dx = x - cx;
        var dx2 = dx * dx;
        for (var y = y0; y <= y1; y++) {
          var dy = y - cy;
          if (dx2 + dy * dy <= r2) {
            if (alpha === undefined || alpha >= 0.99) {
              pixels[y * RENDER_W + x] = col;
            } else {
              blendPixel(x, y, col, alpha);
            }
          }
        }
      }
    }

    function blendPixel(x, y, col, alpha) {
      var idx = y * RENDER_W + x;
      var dst = pixels[idx];
      var sr, sg, sb, dr, dg, db;
      if (isLittleEndian) {
        sr = col & 255; sg = (col >> 8) & 255; sb = (col >> 16) & 255;
        dr = dst & 255; dg = (dst >> 8) & 255; db = (dst >> 16) & 255;
      } else {
        sr = (col >> 24) & 255; sg = (col >> 16) & 255; sb = (col >> 8) & 255;
        dr = (dst >> 24) & 255; dg = (dst >> 16) & 255; db = (dst >> 8) & 255;
      }
      var inv = 1 - alpha;
      pixels[idx] = packRGBA(sr * alpha + dr * inv, sg * alpha + dg * inv, sb * alpha + db * inv, 255);
    }

    function drawRect(x, y, w, h, col, z) {
      var x0 = Math.max(0, Math.floor(x));
      var x1 = Math.min(RENDER_W - 1, Math.floor(x + w));
      var y0 = Math.max(0, Math.floor(y));
      var y1 = Math.min(RENDER_H - 1, Math.floor(y + h));
      for (var px = x0; px <= x1; px++) {
        if (z >= zBuf[px]) continue;
        for (var py = y0; py <= y1; py++) {
          pixels[py * RENDER_W + px] = col;
        }
      }
    }

    function drawLine3D(x1, y1, z1, x2, y2, z2, col, state, dirX, dirY, planeX, planeY, invDet, horizon, thickness) {
      var steps = 18;
      var thick = thickness || 2;
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        var wx = x1 + (x2 - x1) * t;
        var wy = y1 + (y2 - y1) * t;
        var wz = z1 + (z2 - z1) * t + (s > 0 && s < steps ? Math.sin(state.time * 40 + s * 2.1) * 0.08 : 0);
        var rx = wx - state.player.x;
        var ry = wy - state.player.y;
        var ty = invDet * (-planeY * rx + planeX * ry);
        if (ty <= 0.15) continue;
        var tx = invDet * (dirY * rx - dirX * ry);
        var sx = (RENDER_W * 0.5) * (1 + tx / ty);
        var sy = horizon - (wz - 0.5) * (RENDER_H / ty);
        drawDisc(sx, sy, Math.max(1, thick / Math.max(0.6, ty * 0.45)), col, ty, 0.85);
      }
    }

    function renderFrame(state) {
      var p = state.player;
      var shakeX = state.shake > 0 ? Math.sin(state.time * 75) * state.shake * 0.04 : 0;
      var bob = Math.sin(p.bobPhase) * 2.5 * Math.min(1, Math.hypot(p.vx, p.vy) / 4.5);
      var horizon = Math.floor(RENDER_H * 0.5 + bob + p.hopOffset * 18);

      var planeLen = BASE_PLANE + state.fovSnap;
      var dirX = Math.cos(p.angle + shakeX);
      var dirY = Math.sin(p.angle + shakeX);
      var planeX = -dirY * planeLen;
      var planeY = dirX * planeLen;

      // 1) Floor & Ceiling Raycast (glowing Plasma Hazard Pits pop right on the floor!)
      var rayDirX0 = dirX - planeX;
      var rayDirY0 = dirY - planeY;
      var rayDirX1 = dirX + planeX;
      var rayDirY1 = dirY + planeY;
      var pulseWave = 0.5 + 0.5 * Math.sin(state.time * 5.2);

      for (var y = 0; y < RENDER_H; y++) {
        var isFloor = y >= horizon;
        var rowDistPos = isFloor ? (y - horizon) : (horizon - y);
        var rowDist = rowDistPos === 0 ? 100 : (0.5 * RENDER_H) / rowDistPos;
        var fogAmt = clamp((rowDist - 2.0) / 14.5, 0, 0.92);
        var invFog = 1 - fogAmt;
        var stepX = rowDist * (rayDirX1 - rayDirX0) / RENDER_W;
        var stepY = rowDist * (rayDirY1 - rayDirY0) / RENDER_W;
        var fx = p.x + rowDist * rayDirX0;
        var fy = p.y + rowDist * rayDirY0;
        var rowOffset = y * RENDER_W;

        if (!isFloor) {
          for (var cx = 0; cx < RENDER_W; cx++) {
            var cgx = Math.floor(fx) & 63;
            var cgy = Math.floor(fy) & 63;
            var cux = Math.floor((fx - Math.floor(fx)) * 16);
            var cuy = Math.floor((fy - Math.floor(fy)) * 16);
            var cr = 18, cg = 11, cb = 34;
            if (cux === 0 || cuy === 0) { cr = 34; cg = 22; cb = 62; }
            if ((cgx + cgy) % 3 === 0 && (cux === 8 || cuy === 8)) { cr = 110; cg = 55; cb = 195; }
            pixels[rowOffset + cx] = packRGBA(cr * invFog + 10 * fogAmt, cg * invFog + 5 * fogAmt, cb * invFog + 22 * fogAmt);
            fx += stepX;
            fy += stepY;
          }
        } else {
          for (var fxCol = 0; fxCol < RENDER_W; fxCol++) {
            var gx = Math.floor(fx);
            var gy = Math.floor(fy);
            var fTile = (gx >= 0 && gy >= 0 && gx < MAP_W && gy < MAP_H) ? state.floors[gy][gx] : 0;
            var ux = Math.floor((fx - gx) * 16);
            var uy = Math.floor((fy - gy) * 16);
            var r, g, b;

            if (fTile === 1) {
              // Glowing Plasma Hazard Pit / Laser Pool!
              var swirl = Math.sin(fx * 6 + state.time * 4.5) * Math.cos(fy * 6 - state.time * 3.8);
              r = 215 + swirl * 38;
              g = 24 + pulseWave * 45 + (swirl > 0.4 ? 50 : 0);
              b = 98 + pulseWave * 70;
              if (ux === 0 || uy === 0) { r = 255; g = 185; b = 80; }
            } else if (fTile === 2) {
              // Gold tactical trim
              r = 48; g = 34; b = 62;
              if (ux < 2 || uy < 2 || ux > 13 || uy > 13) { r = 195; g = 148; b = 38; }
            } else if (fTile === 3) {
              // Beacon / Spawn pad
              var dc = Math.abs(ux - 7.5) + Math.abs(uy - 7.5);
              r = 32; g = 24; b = 68;
              if (dc > 5 && dc < 8) { r = 148; g = 82; b = 245; }
              else if (dc <= 2.5) { r = 42; g = 185; b = 230; }
            } else {
              // Sleek dark obsidian cyber-vault tile
              var chk = (gx + gy) & 1;
              r = chk ? 24 : 20;
              g = chk ? 18 : 14;
              b = chk ? 44 : 36;
              if (ux === 0 || uy === 0) { r = 52; g = 36; b = 82; }
            }
            var rf = fTile === 1 ? Math.min(0.55, fogAmt * 0.65) : fogAmt;
            var rif = 1 - rf;
            pixels[rowOffset + fxCol] = packRGBA(r * rif + 10 * rf, g * rif + 5 * rf, b * rif + 22 * rf);
            fx += stepX;
            fy += stepY;
          }
        }
      }

      // 2) Z-Buffered DDA Walls
      for (var x = 0; x < RENDER_W; x++) {
        var camX = (2 * x) / RENDER_W - 1;
        var rdx = dirX + planeX * camX;
        var rdy = dirY + planeY * camX;
        var hit = castRayDDA(state.walls, p.x, p.y, rdx, rdy, 32);
        var perp = hit.dist < 0.08 ? 0.08 : hit.dist;
        zBuf[x] = perp;

        if (!hit.hit) continue;
        var lineH = Math.floor(RENDER_H / perp);
        var drawStart = Math.max(0, Math.floor(-lineH / 2 + horizon));
        var drawEnd = Math.min(RENDER_H - 1, Math.floor(lineH / 2 + horizon));

        var tex = textures[hit.tile] || textures[1];
        var texX = Math.floor(hit.wallX * TEX_SIZE);
        if (hit.side === 0 && rdx > 0) texX = TEX_SIZE - texX - 1;
        if (hit.side === 1 && rdy < 0) texX = TEX_SIZE - texX - 1;
        texX = clamp(texX, 0, TEX_SIZE - 1);

        var shade = hit.side === 1 ? 0.72 : 1.0;
        var wFog = clamp((perp - 2.6) / 14.0, 0, 0.9);
        var step = TEX_SIZE / Math.max(1, lineH);
        var texPos = (drawStart - horizon + lineH / 2) * step;

        for (var wy = drawStart; wy <= drawEnd; wy++) {
          var texY = Math.floor(texPos) & (TEX_SIZE - 1);
          texPos += step;
          pixels[wy * RENDER_W + x] = shadePixel(tex[texY * TEX_SIZE + texX], shade, wFog);
        }
      }

      // 3) Projected 3D Entities (back-to-front painter + per-column Z check)
      var invDet = 1.0 / (planeX * dirY - dirX * planeY);
      spriteList.length = 0;

      for (var i = 0; i < state.beacons.length; i++) {
        spriteList.push({ obj: state.beacons[i], dist: dist2D(p.x, p.y, state.beacons[i].x, state.beacons[i].y) });
      }
      for (var j = 0; j < state.barrels.length; j++) {
        spriteList.push({ obj: state.barrels[j], dist: dist2D(p.x, p.y, state.barrels[j].x, state.barrels[j].y) });
      }
      for (var k = 0; k < state.enemies.length; k++) {
        spriteList.push({ obj: state.enemies[k], dist: dist2D(p.x, p.y, state.enemies[k].x, state.enemies[k].y) });
      }
      for (var m = 0; m < state.projectiles.length; m++) {
        var pr = state.projectiles[m];
        if (pr.kind === 'tracer') continue;
        spriteList.push({ obj: pr, dist: dist2D(p.x, p.y, pr.x, pr.y) });
      }
      for (var q = 0; q < state.particles.length; q++) {
        var pt = state.particles[q];
        spriteList.push({ obj: pt, kind: 'particle', dist: dist2D(p.x, p.y, pt.x, pt.y) });
      }

      spriteList.sort(function (a, b) { return b.dist - a.dist; });

      var lockId = state.currentSwapTarget ? state.currentSwapTarget.id : null;

      for (var si = 0; si < spriteList.length; si++) {
        var item = spriteList[si];
        var obj = item.obj;
        var rx = obj.x - p.x;
        var ry = obj.y - p.y;
        var ty = invDet * (-planeY * rx + planeX * ry);
        if (ty <= 0.16) continue;
        var tx = invDet * (dirY * rx - dirX * ry);
        var screenX = (RENDER_W * 0.5) * (1 + tx / ty);
        var unitH = RENDER_H / ty;
        var isLocked = obj.id !== undefined && obj.id === lockId;

        if (item.kind === 'particle') {
          var psz = Math.max(1, obj.size * unitH * 0.6);
          var py = horizon - (obj.z - 0.5) * unitH;
          drawDisc(screenX, py, psz, hexToCol(obj.color), ty, clamp(obj.life / obj.maxLife, 0.2, 0.95));
        } else if (obj.kind === 'beacon') {
          drawBeaconSprite(screenX, horizon, unitH, ty, obj, state.time, isLocked);
        } else if (obj.kind === 'barrel') {
          drawBarrelSprite(screenX, horizon, unitH, ty, obj, state.time, isLocked);
        } else if (obj.kind === 'enemy') {
          drawEnemySprite(screenX, horizon, unitH, ty, obj, p, state.time, isLocked);
        } else if (obj.kind === 'rocket') {
          drawRocketSprite(screenX, horizon, unitH, ty, state.time);
        } else if (obj.kind === 'swapDart') {
          drawDisc(screenX, horizon, Math.max(3, unitH * 0.12), packRGBA(192, 132, 252), ty, 0.95);
          drawDisc(screenX, horizon, Math.max(1.5, unitH * 0.06), packRGBA(255, 255, 255), ty, 1.0);
        } else if (obj.kind === 'enemyBolt') {
          drawDisc(screenX, horizon, Math.max(2, unitH * 0.085), packRGBA(255, 79, 121), ty, 0.95);
          drawDisc(screenX, horizon, Math.max(1, unitH * 0.04), packRGBA(255, 228, 230), ty, 1.0);
        }
      }

      // 4) 3D Swap Tether Beams & Kinetic Pulse Tracers
      for (var ti = 0; ti < state.tethers.length; ti++) {
        var t = state.tethers[ti];
        var tCol = t.kind === 'barrel' ? packRGBA(251, 191, 36) : packRGBA(216, 180, 254);
        drawLine3D(t.x1, t.y1, 0.45, t.x2, t.y2, 0.45, tCol, state, dirX, dirY, planeX, planeY, invDet, horizon, 3.2);
      }
      for (var pri = 0; pri < state.projectiles.length; pri++) {
        var tr = state.projectiles[pri];
        if (tr.kind === 'tracer') {
          drawLine3D(tr.x, tr.y, 0.42, tr.tx, tr.ty, 0.48, packRGBA(125, 249, 255), state, dirX, dirY, planeX, planeY, invDet, horizon, 1.8);
        }
      }

      // Blit 480x270 buffer cleanly onto DPR canvas
      bufCtx.putImageData(imgData, 0, 0);
      var dw = canvas.width;
      var dh = canvas.height;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, dw, dh);
      ctx.drawImage(bufCanvas, 0, 0, dw, dh);

      // 5) Crisp Screen-Space Overlays: Violet Warp Tunnel, Damage Vignette, Muzzle Glow, Phase-Twin Carbine Viewmodel
      drawAtmosphereAndViewmodel(ctx, dw, dh, state);

      // 6) Crisp Top-Right Tactical Arena Mini-Map
      if (miniCtx) {
        drawMiniMap(miniCtx, minimapCanvas.width, minimapCanvas.height, state);
      }
    }

    function drawBeaconSprite(sx, horizon, unitH, z, obj, time, isLocked) {
      var bob = Math.sin(obj.phase) * 0.08 * unitH;
      var cy = horizon - unitH * 0.16 + bob;
      var r = Math.max(4, unitH * 0.24);

      // Outer pulsing violet ring
      if (isLocked) {
        drawDisc(sx, cy, r * 1.48, packRGBA(216, 180, 254), z, 0.35);
      }
      drawDisc(sx, cy, r * 1.08, packRGBA(168, 85, 247), z, 0.32);

      // Glowing golden-violet diamond crystal
      var h = r * 1.25;
      var w = r * (0.68 + Math.abs(Math.sin(time * 2.2 + obj.phase)) * 0.2);
      for (var y = -Math.ceil(h); y <= Math.ceil(h); y++) {
        var frac = 1 - Math.abs(y) / h;
        var span = w * frac;
        var py = Math.floor(cy + y);
        if (py < 0 || py >= RENDER_H) continue;
        var col = Math.abs(y) < h * 0.32 ? packRGBA(251, 191, 36) : packRGBA(192, 132, 252);
        var x0 = Math.max(0, Math.floor(sx - span));
        var x1 = Math.min(RENDER_W - 1, Math.floor(sx + span));
        for (var px = x0; px <= x1; px++) {
          if (z < zBuf[px]) pixels[py * RENDER_W + px] = col;
        }
      }
      // Vertical anchor tether below beacon
      drawRect(sx - Math.max(1, r * 0.08), cy + h, Math.max(1.5, r * 0.16), Math.max(4, unitH * 0.5), packRGBA(168, 85, 247), z);
    }

    function drawBarrelSprite(sx, horizon, unitH, z, obj, time, isLocked) {
      var w = Math.max(5, unitH * 0.36);
      var h = Math.max(7, unitH * 0.46);
      var top = horizon + unitH * 0.05;
      var pulse = 0.6 + 0.4 * Math.sin(time * 8 + obj.id);

      if (isLocked) {
        drawDisc(sx, top + h * 0.5, w * 0.85, packRGBA(216, 180, 254), z, 0.35);
      }
      var flash = obj.hitFlash > 0 || obj.fuseTimer > 0;
      var body = flash ? packRGBA(255, 255, 220) : packRGBA(185, 38, 42);
      var rim = packRGBA(64, 48, 72);
      var plasma = packRGBA(255, 165 + pulse * 65, 30);

      drawRect(sx - w * 0.5, top, w, h, body, z);
      drawRect(sx - w * 0.52, top, w * 1.04, Math.max(2, h * 0.14), rim, z);
      drawRect(sx - w * 0.52, top + h * 0.86, w * 1.04, Math.max(2, h * 0.14), rim, z);
      drawRect(sx - w * 0.36, top + h * 0.32, w * 0.72, h * 0.32, plasma, z);
    }

    function drawRocketSprite(sx, horizon, unitH, z, time) {
      var r = Math.max(4, unitH * 0.19);
      var pulse = 0.7 + 0.3 * Math.sin(time * 24);
      drawDisc(sx, horizon, r * 1.65 * pulse, packRGBA(251, 146, 60), z, 0.38);
      drawDisc(sx, horizon, r * 1.05, packRGBA(255, 58, 78), z, 0.92);
      drawDisc(sx, horizon, r * 0.48, packRGBA(255, 245, 180), z, 1.0);
    }

    function drawEnemySprite(sx, horizon, unitH, z, e, player, time, isLocked) {
      var showingBack = SwapshotCore.checkRearCrit(e, player.x, player.y);
      var w = Math.max(7, unitH * (e.type === 'heavy' ? 0.58 : e.type === 'rocketeer' ? 0.46 : 0.40));
      var h = Math.max(11, unitH * (e.type === 'heavy' ? 0.78 : e.type === 'rocketeer' ? 0.76 : 0.68));
      var top = horizon - h * 0.48 + (e.type === 'dummy' ? 0 : Math.sin(e.anim) * unitH * 0.025);

      if (isLocked) {
        drawDisc(sx, top + h * 0.45, w * 0.82, packRGBA(192, 132, 252), z, 0.34);
      }

      var white = packRGBA(255, 250, 255);
      var flash = e.hitFlash > 0;

      if (e.type === 'dummy') {
        var dCol = flash ? white : packRGBA(139, 92, 246);
        drawRect(sx - w * 0.35, top + h * 0.25, w * 0.7, h * 0.72, dCol, z);
        drawDisc(sx, top + h * 0.16, w * 0.22, packRGBA(216, 180, 254), z, 1.0);
        // Target bullseye rings
        drawDisc(sx, top + h * 0.54, w * 0.26, packRGBA(251, 191, 36), z, 1.0);
        drawDisc(sx, top + h * 0.54, w * 0.13, packRGBA(255, 79, 121), z, 1.0);
      } else if (e.type === 'trooper') {
        var body = flash ? white : packRGBA(232, 58, 98);
        var dark = flash ? white : packRGBA(52, 22, 48);
        // Legs
        drawRect(sx - w * 0.36, top + h * 0.66, w * 0.26, h * 0.34, dark, z);
        drawRect(sx + w * 0.10, top + h * 0.66, w * 0.26, h * 0.34, dark, z);
        // Torso & pauldrons
        drawRect(sx - w * 0.48, top + h * 0.22, w * 0.96, h * 0.46, body, z);
        // Helmet
        drawRect(sx - w * 0.28, top, w * 0.56, h * 0.24, dark, z);
        // Visor (front) vs battery dot (back)
        if (!showingBack) {
          drawRect(sx - w * 0.22, top + h * 0.08, w * 0.44, h * 0.08, packRGBA(255, 220, 120), z);
        } else {
          drawDisc(sx, top + h * 0.44, w * 0.2, packRGBA(52, 245, 212), z, 1.0);
        }
      } else if (e.type === 'heavy') {
        var hBody = flash ? white : packRGBA(58, 52, 82);
        var trim = flash ? white : packRGBA(224, 168, 42);
        // Massive armored frame
        drawRect(sx - w * 0.52, top + h * 0.16, w * 1.04, h * 0.66, hBody, z);
        drawRect(sx - w * 0.36, top + h * 0.78, w * 0.28, h * 0.22, hBody, z);
        drawRect(sx + w * 0.08, top + h * 0.78, w * 0.28, h * 0.22, hBody, z);
        drawRect(sx - w * 0.26, top, w * 0.52, h * 0.20, trim, z);

        if (showingBack) {
          // GIANT GLOWING WEAK-POINT BATTERY CORE ON ITS BACK! (3x CRIT!)
          var pulse = 0.75 + 0.25 * Math.sin(time * 12);
          drawDisc(sx, top + h * 0.48, w * 0.44 * pulse, packRGBA(34, 211, 238), z, 0.55);
          drawRect(sx - w * 0.28, top + h * 0.28, w * 0.56, h * 0.38, packRGBA(52, 211, 153), z);
          drawRect(sx - w * 0.18, top + h * 0.34, w * 0.36, h * 0.26, packRGBA(254, 240, 138), z);
        } else {
          // Armored front riot shield plate with gold chevron!
          drawRect(sx - w * 0.42, top + h * 0.24, w * 0.84, h * 0.50, packRGBA(38, 34, 58), z);
          drawRect(sx - w * 0.42, top + h * 0.24, w * 0.84, Math.max(2, h * 0.08), trim, z);
          drawRect(sx - w * 0.42, top + h * 0.64, w * 0.84, Math.max(2, h * 0.08), trim, z);
          drawRect(sx - w * 0.18, top + h * 0.08, w * 0.36, h * 0.06, packRGBA(255, 79, 121), z);
        }
      } else if (e.type === 'rocketeer') {
        var rBody = flash ? white : packRGBA(235, 134, 34);
        var rDark = flash ? white : packRGBA(64, 34, 18);
        drawRect(sx - w * 0.34, top + h * 0.68, w * 0.24, h * 0.32, rDark, z);
        drawRect(sx + w * 0.10, top + h * 0.68, w * 0.24, h * 0.32, rDark, z);
        drawRect(sx - w * 0.42, top + h * 0.22, w * 0.84, h * 0.48, rBody, z);
        drawRect(sx - w * 0.24, top, w * 0.48, h * 0.22, rDark, z);
        // Oversized shoulder plasma cannon!
        drawRect(sx + w * 0.22, top + h * 0.06, w * 0.34, h * 0.24, packRGBA(90, 62, 46), z);
        var eyeCol = e.chargeGlow > 0.2 ? packRGBA(255, 255, 160) : packRGBA(255, 65, 54);
        drawDisc(sx + w * 0.39, top + h * 0.18, Math.max(2, w * 0.14), eyeCol, z, 1.0);
        if (showingBack) {
          drawDisc(sx, top + h * 0.44, w * 0.22, packRGBA(251, 191, 36), z, 1.0);
        } else {
          drawRect(sx - w * 0.16, top + h * 0.09, w * 0.32, h * 0.06, eyeCol, z);
        }
      }

      // Stun halo when freshly swapped!
      if (e.stunTimer > 0) {
        for (var s = 0; s < 3; s++) {
          var a = time * 14 + s * 2.09;
          drawDisc(sx + Math.cos(a) * w * 0.42, top - 3 + Math.sin(a) * 2.5, Math.max(1.8, w * 0.09), packRGBA(216, 180, 254), z, 1.0);
        }
      }

      // Crisp micro HP bar above wounded enemies
      if (e.hp < e.maxHp && e.hp > 0) {
        var bw = Math.max(14, w * 0.9);
        var pct = clamp(e.hp / e.maxHp, 0, 1);
        drawRect(sx - bw * 0.5, top - 7, bw, 3, packRGBA(18, 10, 32), z);
        drawRect(sx - bw * 0.5, top - 7, bw * pct, 3, packRGBA(255, 92, 122), z);
      }
    }

    function drawAtmosphereAndViewmodel(ctx2d, dw, dh, state) {
      var p = state.player;

      // Dramatic Violet Warp Tunnel Flash on Swap!
      if (state.swapFlash > 0.01) {
        var a = state.swapFlash;
        var grad = ctx2d.createRadialGradient(dw * 0.5, dh * 0.5, dw * 0.08 * (1 - a * 0.6), dw * 0.5, dh * 0.5, dw * 0.65);
        grad.addColorStop(0, 'rgba(168, 85, 247, 0)');
        grad.addColorStop(0.55, 'rgba(168, 85, 247, ' + (a * 0.42).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(216, 180, 254, ' + (a * 0.78).toFixed(3) + ')');
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, dw, dh);

        // Speed tunnel rays
        ctx2d.save();
        ctx2d.strokeStyle = 'rgba(233, 213, 255, ' + (a * 0.55).toFixed(3) + ')';
        ctx2d.lineWidth = Math.max(1, dw * 0.0025);
        for (var r = 0; r < 14; r++) {
          var ang = (r / 14) * Math.PI * 2 + state.time * 4;
          var r0 = dw * (0.18 + (1 - a) * 0.1);
          var r1 = dw * 0.58;
          ctx2d.beginPath();
          ctx2d.moveTo(dw * 0.5 + Math.cos(ang) * r0, dh * 0.5 + Math.sin(ang) * r0);
          ctx2d.lineTo(dw * 0.5 + Math.cos(ang) * r1, dh * 0.5 + Math.sin(ang) * r1);
          ctx2d.stroke();
        }
        ctx2d.restore();
      }

      // Subtle violet rim when Phase Kill x2 combo window is active
      if (state.swapComboTimer > 0 && state.mode !== 'title') {
        var cg = ctx2d.createRadialGradient(dw * 0.5, dh * 0.5, dw * 0.34, dw * 0.5, dh * 0.5, dw * 0.62);
        cg.addColorStop(0, 'rgba(168,85,247,0)');
        cg.addColorStop(1, 'rgba(168,85,247,0.22)');
        ctx2d.fillStyle = cg;
        ctx2d.fillRect(0, 0, dw, dh);
      }

      // Red damage vignette
      if (p.damageFlash > 0.01) {
        var dg = ctx2d.createRadialGradient(dw * 0.5, dh * 0.5, dw * 0.25, dw * 0.5, dh * 0.5, dw * 0.62);
        dg.addColorStop(0, 'rgba(239,68,68,0)');
        dg.addColorStop(1, 'rgba(239,68,68,' + (p.damageFlash * 0.62).toFixed(3) + ')');
        ctx2d.fillStyle = dg;
        ctx2d.fillRect(0, 0, dw, dh);
      }

      // Hide gun viewmodel on title screen for cinematic framing
      if (state.mode === 'title') return;

      // Dual-Barrel PHASE-TWIN CARBINE Viewmodel
      var scale = dw / 960;
      var moveMag = Math.min(1, Math.hypot(p.vx, p.vy) / 5.0);
      var bobX = Math.cos(p.bobPhase * 0.5) * 10 * moveMag * scale;
      var bobY = Math.abs(Math.sin(p.bobPhase * 0.5)) * 8 * moveMag * scale;
      var reloadDip = p.reloadTimer > 0 ? Math.sin((p.reloadTimer / RELOAD_TIME) * Math.PI) * 90 * scale : 0;

      // LEFT/LOWER: VIOLET SWAP-CORE COIL (Shows exact Swap cooldown!)
      ctx2d.save();
      ctx2d.translate(dw * 0.26 + bobX * 0.7 - p.swapRecoil * 22 * scale, dh + bobY + reloadDip * 0.7 + p.swapRecoil * 26 * scale);
      ctx2d.rotate(-0.18 + p.swapRecoil * 0.14);

      var readyPct = 1 - clamp(p.swapCd / p.swapMaxCd, 0, 1);
      var locked = !!state.currentSwapTarget;

      // Swap chassis
      ctx2d.fillStyle = '#18102b';
      ctx2d.strokeStyle = locked ? '#e9d5ff' : '#6d28d9';
      ctx2d.lineWidth = 2.5 * scale;
      roundRect(ctx2d, -34 * scale, -135 * scale, 68 * scale, 160 * scale, 12 * scale);
      ctx2d.fill();
      ctx2d.stroke();

      // Glowing Swap Coil Ring (progress arc = exact cooldown!)
      var cx = 0;
      var cy = -94 * scale;
      var cr = 24 * scale;
      ctx2d.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx2d.lineWidth = 7 * scale;
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx2d.stroke();

      ctx2d.strokeStyle = readyPct >= 0.99 ? (locked ? '#fbbf24' : '#d8b4fe') : '#a855f7';
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, cr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * readyPct);
      ctx2d.stroke();

      // Inner crystal core
      ctx2d.fillStyle = readyPct >= 0.99 ? (locked ? '#fef08a' : '#c084fc') : '#4c1d95';
      ctx2d.beginPath();
      ctx2d.moveTo(cx, cy - 12 * scale);
      ctx2d.lineTo(cx + 10 * scale, cy);
      ctx2d.lineTo(cx, cy + 12 * scale);
      ctx2d.lineTo(cx - 10 * scale, cy);
      ctx2d.closePath();
      ctx2d.fill();

      if (p.swapMuzzle > 0) {
        ctx2d.fillStyle = 'rgba(216, 180, 254, 0.85)';
        ctx2d.beginPath();
        ctx2d.arc(0, -148 * scale, 34 * scale, 0, Math.PI * 2);
        ctx2d.fill();
      }
      ctx2d.restore();

      // RIGHT: KINETIC PULSE RAIL
      ctx2d.save();
      ctx2d.translate(dw * 0.72 + bobX + p.gunRecoil * 14 * scale, dh + bobY + reloadDip + p.gunRecoil * 30 * scale);
      ctx2d.rotate(0.14 - p.gunRecoil * 0.08);

      // Barrel shroud
      ctx2d.fillStyle = '#1b1d30';
      ctx2d.strokeStyle = '#38bdf8';
      ctx2d.lineWidth = 2.5 * scale;
      roundRect(ctx2d, -38 * scale, -172 * scale, 76 * scale, 210 * scale, 10 * scale);
      ctx2d.fill();
      ctx2d.stroke();

      // Twin rail vents
      ctx2d.fillStyle = '#0c0f1d';
      ctx2d.fillRect(-16 * scale, -162 * scale, 32 * scale, 96 * scale);
      ctx2d.fillStyle = p.muzzleFlash > 0 ? '#e0f2fe' : '#22d3ee';
      ctx2d.fillRect(-11 * scale, -156 * scale, 6 * scale, 82 * scale);
      ctx2d.fillRect(5 * scale, -156 * scale, 6 * scale, 82 * scale);

      // Gold accent band
      ctx2d.fillStyle = '#fbbf24';
      ctx2d.fillRect(-38 * scale, -64 * scale, 76 * scale, 10 * scale);

      // Muzzle flash burst
      if (p.muzzleFlash > 0) {
        ctx2d.fillStyle = 'rgba(34, 211, 238, 0.75)';
        ctx2d.beginPath();
        ctx2d.moveTo(0, -238 * scale);
        ctx2d.lineTo(18 * scale, -190 * scale);
        ctx2d.lineTo(44 * scale, -198 * scale);
        ctx2d.lineTo(20 * scale, -172 * scale);
        ctx2d.lineTo(-20 * scale, -172 * scale);
        ctx2d.lineTo(-44 * scale, -198 * scale);
        ctx2d.lineTo(-18 * scale, -190 * scale);
        ctx2d.closePath();
        ctx2d.fill();
        ctx2d.fillStyle = '#ffffff';
        ctx2d.beginPath();
        ctx2d.arc(0, -186 * scale, 16 * scale, 0, Math.PI * 2);
        ctx2d.fill();
      }
      ctx2d.restore();
    }

    function drawMiniMap(mctx, mw, mh, state) {
      var data = SwapshotCore.buildMiniMapData(state);
      var cellW = mw / data.width;
      var cellH = mh / data.height;
      mctx.fillStyle = '#090514';
      mctx.fillRect(0, 0, mw, mh);

      for (var y = 0; y < data.height; y++) {
        for (var x = 0; x < data.width; x++) {
          var w = data.walls[y][x];
          var fl = data.floors[y][x];
          if (w !== 0) {
            mctx.fillStyle = w === 5 ? '#6d28d9' : w === 3 ? '#7c5d26' : '#2f224f';
            mctx.fillRect(x * cellW, y * cellH, cellW + 0.5, cellH + 0.5);
          } else if (fl === 1) {
            mctx.fillStyle = 'rgba(244, 63, 94, 0.72)';
            mctx.fillRect(x * cellW, y * cellH, cellW + 0.5, cellH + 0.5);
          } else if (fl === 2) {
            mctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
            mctx.fillRect(x * cellW, y * cellH, cellW + 0.5, cellH + 0.5);
          }
        }
      }

      // Beacons (violet diamonds)
      mctx.fillStyle = '#d8b4fe';
      for (var bi = 0; bi < data.beacons.length; bi++) {
        var bc = data.beacons[bi];
        var bx = bc.x * cellW;
        var by = bc.y * cellH;
        mctx.beginPath();
        mctx.moveTo(bx, by - 3.6);
        mctx.lineTo(bx + 3.6, by);
        mctx.lineTo(bx, by + 3.6);
        mctx.lineTo(bx - 3.6, by);
        mctx.closePath();
        mctx.fill();
      }

      // Barrels (amber squares)
      mctx.fillStyle = '#fb923c';
      for (var br = 0; br < data.barrels.length; br++) {
        var ba = data.barrels[br];
        mctx.fillRect(ba.x * cellW - 2.4, ba.y * cellH - 2.4, 4.8, 4.8);
      }

      // Enemies (facing chevrons so you can spot Heavy backs!)
      for (var ei = 0; ei < data.enemies.length; ei++) {
        var e = data.enemies[ei];
        mctx.save();
        mctx.translate(e.x * cellW, e.y * cellH);
        mctx.rotate(e.angle);
        mctx.fillStyle = e.type === 'heavy' ? '#fbbf24' : e.type === 'rocketeer' ? '#fb923c' : e.type === 'dummy' ? '#c084fc' : '#ff4f79';
        mctx.beginPath();
        mctx.moveTo(4.5, 0);
        mctx.lineTo(-3.2, -3.0);
        mctx.lineTo(-3.2, 3.0);
        mctx.closePath();
        mctx.fill();
        mctx.restore();
      }

      // Incoming Rockets (bright pulsing crimson dots!)
      for (var ri = 0; ri < data.rockets.length; ri++) {
        var rk = data.rockets[ri];
        mctx.fillStyle = '#fef08a';
        mctx.beginPath();
        mctx.arc(rk.x * cellW, rk.y * cellH, 3.0, 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = '#ef4444';
        mctx.lineWidth = 1.5;
        mctx.stroke();
      }

      // Player vision cone + chevron
      var px = data.player.x * cellW;
      var py = data.player.y * cellH;
      mctx.save();
      mctx.translate(px, py);
      mctx.rotate(data.player.angle);
      mctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      mctx.beginPath();
      mctx.moveTo(0, 0);
      mctx.lineTo(18, -10);
      mctx.lineTo(18, 10);
      mctx.closePath();
      mctx.fill();
      mctx.fillStyle = '#22d3ee';
      mctx.beginPath();
      mctx.moveTo(5.2, 0);
      mctx.lineTo(-3.5, -3.2);
      mctx.lineTo(-1.8, 0);
      mctx.lineTo(-3.5, 3.2);
      mctx.closePath();
      mctx.fill();
      mctx.restore();
    }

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

    function hexToCol(hex) {
      if (!hex || hex[0] !== '#' || hex.length < 7) return packRGBA(255, 255, 255);
      return packRGBA(
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16)
      );
    }

    return { renderFrame: renderFrame };
  }

  // =========================================================================
  // BROWSER APP CONTROLLER (Also Callable From Mocked-DOM Smoke Tests!)
  // =========================================================================
  function initBrowserApp() {
    var $ = function (id) { return document.getElementById(id); };
    var canvas = $('gameCanvas');
    var minimapCanvas = $('minimapCanvas');
    if (!canvas) return null;

    var records = loadRecords();
    var state = createGameState(Date.now() & 0xfffffff);
    state.bestScore = records.bestScore;
    state.bestWave = records.bestWave;
    state.bestOutplays = records.bestOutplays;
    state.tutorialCompletedOnce = records.tutorialDone;
    setupTitleShowcase(state);

    var audio = createAudio();
    var renderer = createRenderer(canvas, minimapCanvas);

    // Build ammo pips cleanly
    var ammoPipsEl = $('ammoPips');
    var pipNodes = [];
    if (ammoPipsEl) {
      ammoPipsEl.innerHTML = '';
      for (var i = 0; i < MAX_AMMO; i++) {
        var pip = document.createElement('div');
        pip.className = 'ammo-pip';
        ammoPipsEl.appendChild(pip);
        pipNodes.push(pip);
      }
    }

    var keys = {};
    var inputState = {
      fireHeld: false,
      firePressed: false,
      swapPressed: false,
      dashPressed: false,
      reloadPressed: false,
      turnDelta: 0
    };
    var dragLookActive = false;
    var lastMouseX = 0;
    var rafId = null;
    var lastTs = 0;
    var lastCalloutKey = '';

    function isPointerLocked() {
      try {
        return document.pointerLockElement === canvas;
      } catch (e) {
        return false;
      }
    }

    function tryPointerLock() {
      try {
        if (canvas.requestPointerLock) {
          var res = canvas.requestPointerLock();
          if (res && typeof res.catch === 'function') {
            res.catch(function () {});
          }
        }
      } catch (e) {}
    }

    function tryExitPointerLock() {
      try {
        if (document.pointerLockElement && document.exitPointerLock) {
          document.exitPointerLock();
        }
      } catch (e) {}
    }

    function persistIfNeeded() {
      var dirty = false;
      if (state.bestScore > records.bestScore) { records.bestScore = state.bestScore; dirty = true; }
      if (state.bestWave > records.bestWave) { records.bestWave = state.bestWave; dirty = true; }
      if (state.bestOutplays > records.bestOutplays) { records.bestOutplays = state.bestOutplays; dirty = true; }
      if (state.tutorialCompletedOnce && !records.tutorialDone) { records.tutorialDone = true; dirty = true; }
      if (dirty) saveRecords(records);
    }

    function syncHUD() {
      var inGame = state.mode === 'playing' || state.mode === 'tutorial';
      var showHud = inGame || state.mode === 'paused';

      toggleClass($('titleOverlay'), 'hidden', state.mode !== 'title');
      toggleClass($('pauseOverlay'), 'hidden', state.mode !== 'paused');
      toggleClass($('gameOverOverlay'), 'hidden', state.mode !== 'gameover');
      toggleClass($('hud'), 'hidden', !showHud);
      toggleClass($('reticle'), 'hidden', !inGame);

      if (state.mode === 'title') {
        setText('bestScoreTitle', records.bestScore);
        setText('bestWaveTitle', records.bestWave);
        setText('bestOutplayTitle', records.bestOutplays);
        return;
      }
      if (state.mode === 'gameover') {
        persistIfNeeded();
        setText('finalScore', state.score);
        setText('finalWave', state.wave);
        setText('finalOutplays', state.outplays);
        setText('bestScoreEnd', records.bestScore);
        setText('bestWaveEnd', records.bestWave);
        setText('bestOutplayEnd', records.bestOutplays);
        toggleClass($('newRecordBadge'), 'hidden', !state.newRecord);
        return;
      }

      var p = state.player;
      setText('shieldText', Math.ceil(p.shield));
      setText('hpText', Math.ceil(p.hp));
      setWidth('shieldBar', (p.shield / p.maxShield) * 100);
      setWidth('hpBar', (p.hp / p.maxHp) * 100);
      setText('ammoText', p.ammo);
      toggleClass($('reloadTag'), 'hidden', p.reloadTimer <= 0);
      for (var i = 0; i < pipNodes.length; i++) {
        toggleClass(pipNodes[i], 'spent', i >= p.ammo);
      }

      setText('waveBadge', state.mode === 'tutorial' ? 'PHASE LAB' : 'WAVE ' + state.wave);
      setText('enemyCount', 'HOSTILES: ' + state.enemies.length);
      setText('scoreText', state.score);
      setText('outplayText', state.outplays);
      setText('bestScoreHud', Math.max(records.bestScore, state.bestScore));

      // Phase Kill x2 timer
      toggleClass($('phaseTimerWrap'), 'hidden', state.swapComboTimer <= 0);
      setWidth('phaseTimerBar', (state.swapComboTimer / SWAP_COMBO_WINDOW) * 100);

      // Swap charge box
      var readyPct = 1 - clamp(p.swapCd / p.swapMaxCd, 0, 1);
      toggleClass($('swapReadyBox'), 'ready', readyPct >= 0.99);
      setText('swapStatus', readyPct >= 0.99 ? 'SWAP READY' : 'CHARGING ' + Math.round(readyPct * 100) + '%');
      setWidth('swapBar', readyPct * 100);

      // Reticle dynamic states
      var ret = $('reticle');
      if (ret) {
        var lock = state.currentSwapTarget;
        toggleClass(ret, 'swap-lock', !!lock);
        toggleClass(ret, 'crit-lock', state.aimingCrit);
        toggleClass(ret, 'hit', state.hitmarkerTimer > 0);
        toggleClass(ret, 'hit-crit', state.hitmarkerTimer > 0 && state.hitmarkerCrit);
        var swapTag = $('swapTag');
        if (swapTag) {
          toggleClass(swapTag, 'hidden', !lock);
          if (lock) {
            swapTag.textContent = '[SWAP ' + lock.kind.toUpperCase() + ']';
          }
        }
        toggleClass($('critTag'), 'hidden', !state.aimingCrit);
      }

      // Tutorial Banner
      var showTut = state.mode === 'tutorial';
      toggleClass($('tutorialBanner'), 'hidden', !showTut);
      if (showTut) {
        setText('tutStepBadge', 'PHASE LAB ' + state.tutorialStep + '/3');
        if (state.tutorialStep === 1) {
          setText('tutText', 'Aim at the glowing VIOLET BEACON and press RIGHT-CLICK (or E) to FIRE A SWAP DART and teleport across the Plasma Pit!');
        } else if (state.tutorialStep === 2) {
          setText('tutText', 'Press RIGHT-CLICK (or E) on the Training Heavy to swap (or blink to the Beacon behind it) and blast its glowing BACK CORE (3× CRIT)!');
        } else {
          setText('tutText', 'A Rocketeer’s crimson rocket is incoming! Press E on the Dummy to HIJACK it (or shoot the Explosive Barrel!) for a stylish OUTPLAY!');
        }
      }

      // Wave banner
      var wb = $('waveBanner');
      if (wb) {
        toggleClass(wb, 'hidden', state.waveBannerTimer <= 0);
        if (state.waveBannerTimer > 0) wb.textContent = state.waveBannerText;
      }

      // Callout feed
      var cKey = state.callouts.map(function (c) { return c.text + ':' + Math.round(c.timer * 10); }).join('|');
      var feed = $('calloutFeed');
      if (feed && cKey !== lastCalloutKey) {
        lastCalloutKey = cKey;
        feed.innerHTML = '';
        for (var ci = 0; ci < state.callouts.length; ci++) {
          var item = state.callouts[ci];
          var div = document.createElement('div');
          div.className = 'callout-item callout-' + item.color;
          div.textContent = item.text;
          feed.appendChild(div);
        }
      }

      persistIfNeeded();
    }

    function setText(id, val) {
      var el = $(id);
      if (el) el.textContent = String(val);
    }

    function setWidth(id, pct) {
      var el = $(id);
      if (el && el.style) el.style.width = clamp(pct, 0, 100) + '%';
    }

    function toggleClass(el, cls, on) {
      if (!el || !el.classList) return;
      if (on) el.classList.add(cls);
      else el.classList.remove(cls);
    }

    function flushSounds() {
      while (state.sounds.length > 0) {
        var s = state.sounds.shift();
        audio.play(s.name, s.gain);
      }
    }

    function resizeCanvas() {
      var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 960, height: 540 };
      var dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1);
      var w = Math.max(320, Math.round((rect.width || 960) * dpr));
      var h = Math.max(180, Math.round((rect.height || 540) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    function startPlayFlow() {
      audio.unlock();
      if (!records.tutorialDone) {
        startTutorial(state);
      } else {
        startGame(state, false);
      }
      tryPointerLock();
      syncHUD();
    }

    function startTutFlow() {
      audio.unlock();
      startTutorial(state);
      tryPointerLock();
      syncHUD();
    }

    function togglePause() {
      if (state.mode === 'playing' || state.mode === 'tutorial') {
        state._prevMode = state.mode;
        state.mode = 'paused';
        inputState.fireHeld = false;
        tryExitPointerLock();
        syncHUD();
      } else if (state.mode === 'paused') {
        state.mode = state._prevMode || 'playing';
        tryPointerLock();
        syncHUD();
      }
    }

    function stepFrame(dt) {
      var mapped = {
        forward: !!(keys.KeyW || keys.ArrowUp),
        backward: !!(keys.KeyS || keys.ArrowDown),
        left: !!keys.KeyA,
        right: !!keys.KeyD,
        sprint: !!(keys.ShiftLeft || keys.ShiftRight),
        turnLeft: !!keys.ArrowLeft,
        turnRight: !!keys.ArrowRight,
        turnDelta: inputState.turnDelta,
        fireHeld: inputState.fireHeld || !!keys.KeyF,
        firePressed: inputState.firePressed,
        swapPressed: inputState.swapPressed,
        dashPressed: inputState.dashPressed,
        reloadPressed: inputState.reloadPressed
      };
      inputState.turnDelta = 0;
      inputState.firePressed = false;
      inputState.swapPressed = false;
      inputState.dashPressed = false;
      inputState.reloadPressed = false;

      stepSimulation(state, dt, mapped);
      flushSounds();
      renderer.renderFrame(state);
      syncHUD();
    }

    function loop(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      stepFrame(dt);
      rafId = window.requestAnimationFrame(loop);
    }

    // Bind Controls
    function bindBtn(id, fn) {
      var el = $(id);
      if (el) el.addEventListener('click', fn);
    }
    bindBtn('btnPlay', startPlayFlow);
    bindBtn('btnTutorial', startTutFlow);
    bindBtn('btnTutorialHud', startTutFlow);
    bindBtn('btnTutorialPause', startTutFlow);
    bindBtn('btnTutorialEnd', startTutFlow);
    bindBtn('btnSkipTut', function () {
      records.tutorialDone = true;
      state.tutorialCompletedOnce = true;
      saveRecords(records);
      startGame(state, true);
      tryPointerLock();
      syncHUD();
    });
    bindBtn('btnResume', togglePause);
    bindBtn('btnRestartPause', function () {
      startGame(state, false);
      tryPointerLock();
      syncHUD();
    });
    bindBtn('btnRetry', function () {
      startGame(state, false);
      tryPointerLock();
      syncHUD();
    });
    bindBtn('btnPause', togglePause);
    bindBtn('btnMute', function () {
      var m = audio.toggleMute();
      setText('btnMute', m ? 'OFF' : 'SND');
    });

    canvas.addEventListener('contextmenu', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      return false;
    });

    canvas.addEventListener('mousedown', function (e) {
      audio.unlock();
      if (e && e.preventDefault) e.preventDefault();
      if (state.mode !== 'playing' && state.mode !== 'tutorial') return;
      if (e.button === 2) {
        inputState.swapPressed = true;
      } else if (e.button === 0) {
        inputState.firePressed = true;
        inputState.fireHeld = true;
        if (!isPointerLocked()) {
          dragLookActive = true;
          lastMouseX = e.clientX || 0;
          tryPointerLock();
        }
      }
    });

    window.addEventListener('mouseup', function (e) {
      if (!e || e.button === 0) {
        inputState.fireHeld = false;
        dragLookActive = false;
      }
    });

    window.addEventListener('mousemove', function (e) {
      if (state.mode !== 'playing' && state.mode !== 'tutorial') return;
      if (isPointerLocked()) {
        inputState.turnDelta += (e.movementX || 0) * 0.0028;
      } else if (dragLookActive) {
        var dx = (e.clientX || 0) - lastMouseX;
        lastMouseX = e.clientX || 0;
        inputState.turnDelta += dx * 0.0052;
      }
    });

    window.addEventListener('keydown', function (e) {
      var code = e.code || '';
      if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space') {
        if (e.preventDefault) e.preventDefault();
      }
      var wasDown = !!keys[code];
      keys[code] = true;

      if (code === 'KeyM' && !wasDown) {
        var muted = audio.toggleMute();
        setText('btnMute', muted ? 'OFF' : 'SND');
        return;
      }
      if ((code === 'KeyP' || code === 'Escape') && !wasDown) {
        if (state.mode === 'playing' || state.mode === 'tutorial' || state.mode === 'paused') {
          togglePause();
        }
        return;
      }
      if (code === 'KeyR' && !wasDown) {
        if (state.mode === 'gameover') {
          startGame(state, false);
          tryPointerLock();
          syncHUD();
        } else if (state.mode === 'playing' || state.mode === 'tutorial') {
          inputState.reloadPressed = true;
        }
        return;
      }
      if ((code === 'KeyE' || code === 'KeyQ') && !wasDown) {
        inputState.swapPressed = true;
      }
      if (code === 'KeyF' && !wasDown) {
        inputState.firePressed = true;
      }
      if ((code === 'ShiftLeft' || code === 'ShiftRight') && !wasDown) {
        inputState.dashPressed = true;
      }
    });

    window.addEventListener('keyup', function (e) {
      keys[e.code || ''] = false;
    });

    window.addEventListener('blur', function () {
      keys = {};
      inputState.fireHeld = false;
      dragLookActive = false;
    });

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    syncHUD();

    if (window.requestAnimationFrame) {
      rafId = window.requestAnimationFrame(loop);
    }

    return {
      state: state,
      stepFrame: stepFrame,
      startPlayFlow: startPlayFlow,
      startTutFlow: startTutFlow,
      togglePause: togglePause,
      triggerSwapInput: function () { inputState.swapPressed = true; },
      triggerFireInput: function () { inputState.firePressed = true; },
      destroy: function () {
        if (rafId && window.cancelAnimationFrame) window.cancelAnimationFrame(rafId);
      }
    };
  }

  SwapshotCore.initBrowserApp = initBrowserApp;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBrowserApp);
    } else {
      initBrowserApp();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
