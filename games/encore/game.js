/* ENCORE — "Keep the song alive."
   A rhythm dungeon where the music is your health bar.
   ---------------------------------------------------------------------------
   EncoreCore : pure, DOM-free game logic (timing, health, RNG, floors, AI).
   The DOM / audio / render layer below is guarded by `typeof document`.     */

var EncoreCore = (function () {
  'use strict';

  var W = 15, H = 11;
  var MAX_LAYERS = 5, START_LAYERS = 3, RESTORE_STREAK = 16, TUTORIAL_RESTORE = 6;
  var LAYER_NAMES = ['Kick', 'Bass', 'Hats', 'Chords', 'Lead'];
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  var WINDOW_NORMAL = 0.13, WINDOW_RELAXED = 0.2;
  var PERFECT_NORMAL = 0.05, PERFECT_RELAXED = 0.075;

  // ---------------------------------------------------------------- RNG
  function RNG(seed) {
    var a = (seed >>> 0) || 0x9E3779B9;
    function next() {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      int: function (n) { return Math.floor(next() * n); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      chance: function (p) { return next() < p; },
      shuffle: function (arr) {
        for (var i = arr.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
        return arr;
      }
    };
  }
  function hash(a, b) {
    var h = Math.imul((a | 0) ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul((b | 0) + 1, 0x165667b1);
    h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
    return h >>> 0;
  }

  // ---------------------------------------------------------------- timing
  function windowFor(spb, relaxed) {
    return Math.min(relaxed ? WINDOW_RELAXED : WINDOW_NORMAL, spb * 0.45);
  }
  /* t: input time (AudioContext clock, seconds). t0: time of beat 0. spb: seconds per beat.
     offsetMs: latency compensation (positive = player/audio is late; subtracted from input). */
  function judge(t, t0, spb, offsetMs, relaxed) {
    var adj = t - (offsetMs || 0) / 1000;
    var n = Math.round((adj - t0) / spb);
    var delta = adj - (t0 + n * spb);
    var w = windowFor(spb, relaxed);
    var pw = Math.min(relaxed ? PERFECT_RELAXED : PERFECT_NORMAL, w);
    var ad = Math.abs(delta);
    var grade = ad <= pw ? 'perfect' : (ad <= w ? 'good' : 'miss');
    return { beat: n, delta: delta, grade: grade, early: delta < 0 };
  }

  // ---------------------------------------------------------------- run / health / streak
  function createRun(opts) {
    opts = opts || {};
    return {
      layers: opts.layers == null ? START_LAYERS : opts.layers,
      streak: 0, progress: 0, threshold: opts.threshold || RESTORE_STREAK,
      score: 0, bestStreak: 0, onBeat: 0, perfect: 0, stumbles: 0, hits: 0, kills: 0, floors: 0
    };
  }
  function applyDamage(run, amount) {
    var lost = [];
    amount = Math.max(0, amount | 0);
    for (var i = 0; i < amount && run.layers > 0; i++) { run.layers--; lost.push(run.layers); }
    if (amount > 0) { run.streak = 0; run.progress = 0; run.hits++; }
    return { lost: lost, dead: run.layers <= 0 };
  }
  function restoreLayer(run) {
    if (run.layers <= 0 || run.layers >= MAX_LAYERS) return -1;
    run.layers++;
    return run.layers - 1;
  }
  function addProgress(run, n) {
    run.progress += n;
    if (run.progress >= run.threshold) {
      if (run.layers > 0 && run.layers < MAX_LAYERS) { run.progress = 0; return restoreLayer(run); }
      run.progress = run.threshold;
    }
    return -1;
  }
  // returns index of restored layer, or -1
  function registerOnBeat(run, grade, bonus) {
    run.streak++; run.onBeat++;
    if (grade === 'perfect') run.perfect++;
    if (run.streak > run.bestStreak) run.bestStreak = run.streak;
    return addProgress(run, 1 + (bonus || 0));
  }
  function registerStumble(run) { run.streak = 0; run.progress = 0; run.stumbles++; }
  function multiplier(streak) { return 1 + Math.min(3, Math.floor(streak / 8)); }
  var SCORE = { move: 10, perfect: 5, kill: 100, note: 50, crystal: 150, key: 100, floor: 500, boss: 5000 };
  function scoreFor(kind, streak, bpm, extra) {
    var base = SCORE[kind] || 0;
    if (kind === 'move' && extra === 'perfect') base += SCORE.perfect;
    if (kind === 'floor') base *= (extra || 1);
    return Math.round(base * multiplier(streak) * (bpm || 104) / 104);
  }

  // ---------------------------------------------------------------- data
  var ENEMY = {
    thump:    { hp: 1, period: 2, dmg: 1, name: 'Thump' },
    flutter:  { hp: 1, period: 1, dmg: 1, name: 'Flutter' },
    strummer: { hp: 2, period: 1, dmg: 1, name: 'Strummer' },
    archer:   { hp: 1, period: 3, dmg: 1, name: 'Echo Archer' },
    muter:    { hp: 2, period: 2, dmg: 2, name: 'Muter' },
    boss:     { hp: 12, period: 1, dmg: 1, name: 'The Silence' }
  };
  var TYPE_ORDER = ['thump', 'flutter', 'strummer', 'archer', 'muter'];
  var FLOORS = [
    { name: 'Basement Tapes',   bpm: 104, song: 1, notes: 4, mix: { thump: 3, flutter: 1 } },
    { name: 'Reverb Halls',     bpm: 110, song: 2, notes: 4, mix: { thump: 2, flutter: 2, strummer: 1 } },
    { name: 'Crypt of Chords',  bpm: 116, song: 3, notes: 5, mix: { thump: 2, strummer: 1, archer: 2 } },
    { name: 'Feedback Forge',   bpm: 122, song: 4, notes: 5, mix: { flutter: 2, strummer: 2, archer: 1, muter: 1 } },
    { name: 'Overdrive Depths', bpm: 128, song: 5, notes: 5, mix: { thump: 2, strummer: 2, archer: 2, flutter: 1, muter: 1 } },
    { name: 'Crescendo Stair',  bpm: 136, song: 6, notes: 6, mix: { thump: 2, strummer: 2, archer: 2, flutter: 2, muter: 1 } },
    { name: 'The Silence',      bpm: 132, song: 7, notes: 4, boss: true }
  ];
  var BOSS_FLOOR = 6;
  var MODS = [
    { id: 'echo',    name: 'Encore Echo',   desc: 'Every kill also counts +1 toward your streak.' },
    { id: 'fuse',    name: 'Long Fuse',     desc: 'Echo Archers telegraph for 2 beats instead of 1.' },
    { id: 'opening', name: 'Opening Act',   desc: 'Start the next floor with Chords (at least 4 layers).', once: true },
    { id: 'wind',    name: 'Second Wind',   desc: 'Restore a layer every 12 on-beat moves instead of 16.' },
    { id: 'crystal', name: 'Crystal Sense', desc: 'An Encore Crystal appears on every floor.' },
    { id: 'soft',    name: 'Soft Landing',  desc: 'The first hit you take on each floor is absorbed.' }
  ];
  function offerMods(rng, owned) {
    owned = owned || {};
    var pool = MODS.filter(function (m) { return m.once || !owned[m.id]; });
    rng.shuffle(pool);
    return pool.slice(0, 2);
  }

  function floorDef(fi, seed) {
    if (fi < FLOORS.length) return FLOORS[fi];
    var k = fi - FLOORS.length + 1;
    var rng = RNG(hash(seed || 1, fi * 977));
    var count = Math.min(10, 6 + Math.floor(k / 2)), mix = {}, muters = 0;
    var bag = ['thump', 'thump', 'flutter', 'strummer', 'strummer', 'archer', 'archer', 'muter'];
    for (var i = 0; i < count; i++) {
      var t = rng.pick(bag);
      if (t === 'muter') { if (muters >= 1 + Math.floor(k / 4)) t = 'strummer'; else muters++; }
      mix[t] = (mix[t] || 0) + 1;
    }
    return { name: 'Endless ' + k, bpm: Math.min(150, 136 + 2 * k), song: ((k - 1) % 6) + 1, notes: 5, mix: mix, endless: true };
  }

  // ---------------------------------------------------------------- grid helpers
  function inB(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  function ix(x, y) { return y * W + x; }
  function cheb(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }
  function sign(v) { return v > 0 ? 1 : (v < 0 ? -1 : 0); }
  function bfsDist(tiles, sx, sy, blocked) {
    var dist = [], i;
    for (i = 0; i < W * H; i++) dist.push(-1);
    if (!inB(sx, sy) || tiles[ix(sx, sy)] === 1) return dist;
    var q = [ix(sx, sy)], head = 0;
    dist[q[0]] = 0;
    while (head < q.length) {
      var c = q[head++], cx = c % W, cy = (c / W) | 0;
      for (i = 0; i < 4; i++) {
        var nx = cx + DIRS[i][0], ny = cy + DIRS[i][1];
        if (!inB(nx, ny)) continue;
        var ni = ix(nx, ny);
        if (tiles[ni] === 1 || dist[ni] >= 0) continue;
        if (blocked && blocked(nx, ny)) continue;
        dist[ni] = dist[c] + 1;
        q.push(ni);
      }
    }
    return dist;
  }
  function borderTiles() {
    var t = [];
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) t.push((x === 0 || y === 0 || x === W - 1 || y === H - 1) ? 1 : 0);
    return t;
  }

  // ---------------------------------------------------------------- floor generation
  var SHAPES = [
    [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [0, 1]],
    [[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 1]]
  ];
  function generateFloor(fi, seed, opts) {
    opts = opts || {};
    var def = floorDef(fi, seed);
    if (def.boss) return bossLayout(opts);
    var rng = RNG(hash(seed, fi));
    for (var attempt = 0; attempt < 400; attempt++) {
      var L = tryLayout(rng, def, opts, attempt >= 300);
      if (L) return L;
    }
    return tryLayout(RNG(1), def, opts, true);
  }
  function tryLayout(rng, def, opts, open) {
    var tiles = borderTiles(), i, k;
    var sx = 1 + rng.int(2), sy = 2 + rng.int(H - 4);
    function place(px, py) {
      if (px < 1 || py < 1 || px > W - 2 || py > H - 2) return;
      if (cheb(px, py, sx, sy) <= 1) return;
      tiles[ix(px, py)] = 1;
    }
    if (!open) {
      var n = 7 + rng.int(6), mirror = rng.chance(0.55);
      for (i = 0; i < n; i++) {
        var sh = rng.pick(SHAPES), ox = 2 + rng.int(W - 4), oy = 1 + rng.int(H - 2);
        for (k = 0; k < sh.length; k++) {
          place(ox + sh[k][0], oy + sh[k][1]);
          if (mirror) place(W - 1 - (ox + sh[k][0]), oy + sh[k][1]);
        }
      }
    }
    var dist = bfsDist(tiles, sx, sy), reach = 0, maxD = 0;
    for (i = 0; i < W * H; i++) {
      if (tiles[i] !== 0) continue;
      if (dist[i] < 0) tiles[i] = 1; // seal unreachable pockets -> everything left is reachable
      else { reach++; if (dist[i] > maxD) maxD = dist[i]; }
    }
    if (reach < 70 || maxD < 9) return null;
    var occ = {};
    occ[ix(sx, sy)] = 'spawn';
    function cand(fn) {
      var out = [];
      for (var j = 0; j < W * H; j++) if (tiles[j] === 0 && !occ[j] && fn(j % W, (j / W) | 0, j)) out.push(j);
      return out;
    }
    var far = cand(function (x, y, j) { return dist[j] >= maxD - 2; });
    if (!far.length) return null;
    var st = rng.pick(far); occ[st] = 'stairs';
    var stx = st % W, sty = (st / W) | 0;
    var enemies = [], pickups = [];
    for (var ti = 0; ti < TYPE_ORDER.length; ti++) {
      var type = TYPE_ORDER[ti], count = (def.mix && def.mix[type]) || 0;
      for (var c = 0; c < count; c++) {
        var cs = cand(function (x, y) { return cheb(x, y, sx, sy) >= 4; });
        if (!cs.length) return null;
        var j = rng.pick(cs); occ[j] = type;
        enemies.push({ type: type, x: j % W, y: (j / W) | 0 });
      }
    }
    var kc = cand(function (x, y, j) { return dist[j] >= 6 && cheb(x, y, stx, sty) >= 3; });
    if (!kc.length) kc = cand(function (x, y, j) { return dist[j] >= 3; });
    if (!kc.length) return null;
    var kj = rng.pick(kc); occ[kj] = 'key';
    pickups.push({ type: 'key', x: kj % W, y: (kj / W) | 0 });
    var nn = def.notes || 4;
    for (i = 0; i < nn; i++) {
      var nc = cand(function (x, y, j) { return dist[j] >= 2; });
      if (!nc.length) break;
      var nj = rng.pick(nc); occ[nj] = 'note';
      pickups.push({ type: 'note', x: nj % W, y: (nj / W) | 0 });
    }
    if (opts.crystal || rng.chance(0.3)) {
      var cc = cand(function (x, y, j) { return dist[j] >= 4; });
      if (cc.length) { var cj = rng.pick(cc); occ[cj] = 'crystal'; pickups.push({ type: 'crystal', x: cj % W, y: (cj / W) | 0 }); }
    }
    return { tiles: tiles, spawn: { x: sx, y: sy }, stairs: { x: stx, y: sty }, enemies: enemies, pickups: pickups };
  }
  function bossLayout(opts) {
    var tiles = borderTiles();
    [[3, 3], [11, 3], [3, 7], [11, 7]].forEach(function (p) { tiles[ix(p[0], p[1])] = 1; });
    var pickups = [{ type: 'note', x: 1, y: 1 }, { type: 'note', x: 13, y: 1 }, { type: 'note', x: 1, y: 9 }, { type: 'note', x: 13, y: 9 }];
    if (opts && opts.crystal) pickups.push({ type: 'crystal', x: 7, y: 7 });
    return { tiles: tiles, spawn: { x: 7, y: 9 }, stairs: null, enemies: [{ type: 'boss', x: 6, y: 2 }], pickups: pickups, boss: true };
  }
  function validateLayout(L) {
    var errs = [], used = {};
    var dist = bfsDist(L.tiles, L.spawn.x, L.spawn.y);
    function chk(name, x, y) {
      if (!inB(x, y)) errs.push(name + ' out of bounds');
      else if (L.tiles[ix(x, y)] === 1) errs.push(name + ' in wall');
      else if (dist[ix(x, y)] < 0) errs.push(name + ' unreachable');
    }
    function claim(name, x, y) {
      var k = ix(x, y);
      if (used[k]) errs.push(name + ' overlaps ' + used[k]);
      used[k] = name;
    }
    chk('spawn', L.spawn.x, L.spawn.y); claim('spawn', L.spawn.x, L.spawn.y);
    if (L.stairs) { chk('stairs', L.stairs.x, L.stairs.y); claim('stairs', L.stairs.x, L.stairs.y); }
    L.enemies.forEach(function (e) {
      var s = e.type === 'boss' ? 2 : 1, minD = 99;
      for (var dy = 0; dy < s; dy++) for (var dx = 0; dx < s; dx++) {
        chk(e.type, e.x + dx, e.y + dy); claim(e.type, e.x + dx, e.y + dy);
        minD = Math.min(minD, cheb(e.x + dx, e.y + dy, L.spawn.x, L.spawn.y));
      }
      if (minD <= 3) errs.push(e.type + ' within 3 tiles of spawn');
    });
    L.pickups.forEach(function (p) { chk(p.type, p.x, p.y); claim(p.type, p.x, p.y); });
    return errs;
  }

  // ---------------------------------------------------------------- world
  function createWorld(fi, seed, opts) {
    opts = opts || {};
    var L = opts.layout || generateFloor(fi, seed, opts);
    var def = opts.def || floorDef(fi, seed);
    var w = {
      fi: fi, def: def, bpm: def.bpm, tiles: L.tiles.slice(),
      player: { x: L.spawn.x, y: L.spawn.y, face: 1 },
      spawn: { x: L.spawn.x, y: L.spawn.y },
      enemies: [], pickups: L.pickups.map(function (p) { return { type: p.type, x: p.x, y: p.y }; }),
      stairs: L.stairs ? { x: L.stairs.x, y: L.stairs.y } : null, stairsOpen: false,
      beat: 0, grace: opts.grace == null ? 4 : opts.grace,
      rng: RNG(hash(seed * 7 + 3, fi * 13 + 1)), nextId: 1,
      archerFuse: opts.archerFuse || 1, dmgScale: opts.dmgScale == null ? 1 : opts.dmgScale,
      boss: null, kills: 0
    };
    L.enemies.forEach(function (e) { spawnEnemy(w, e.type, e.x, e.y); });
    planAll(w);
    return w;
  }
  function spawnEnemy(w, type, x, y) {
    var d = ENEMY[type];
    var e = { id: w.nextId++, type: type, x: x, y: y, hp: d.hp, maxHp: d.hp,
      t: d.period > 1 ? w.rng.int(d.period) : 0, plan: null, stun: 0, cool: 0,
      size: type === 'boss' ? 2 : 1, dead: false };
    if (type === 'boss') { e.phase = 1; e.hits = 0; e.attack = null; e.tp = null; e.rest = 3; e.cycle = 0; w.boss = e; }
    w.enemies.push(e);
    return e;
  }
  function wallAt(w, x, y) { return !inB(x, y) || w.tiles[ix(x, y)] === 1; }
  function enemyAt(w, x, y, except) {
    for (var i = 0; i < w.enemies.length; i++) {
      var e = w.enemies[i];
      if (e.dead || e === except) continue;
      if (x >= e.x && x < e.x + e.size && y >= e.y && y < e.y + e.size) return e;
    }
    return null;
  }
  function pickupAt(w, x, y) {
    for (var i = 0; i < w.pickups.length; i++) if (w.pickups[i].x === x && w.pickups[i].y === y) return w.pickups[i];
    return null;
  }
  function freeFor(w, x, y, except) {
    return !wallAt(w, x, y) && !enemyAt(w, x, y, except) && !(w.player.x === x && w.player.y === y);
  }
  function aliveCount(w, excludeBoss) {
    var n = 0;
    w.enemies.forEach(function (e) { if (!e.dead && !(excludeBoss && e.type === 'boss')) n++; });
    return n;
  }

  function chaseDir(w, e) {
    var p = w.player;
    var dist = bfsDist(w.tiles, p.x, p.y, function (x, y) { return !!enemyAt(w, x, y, e); });
    var cur = dist[ix(e.x, e.y)], best = null, bd = 1e9, bAxis = -1;
    for (var i = 0; i < 4; i++) {
      var d = DIRS[i], nx = e.x + d[0], ny = e.y + d[1];
      if (!inB(nx, ny)) continue;
      var v = dist[ix(nx, ny)];
      if (v < 0) continue;
      var axis = d[0] !== 0 ? Math.abs(p.x - e.x) : Math.abs(p.y - e.y);
      if (v < bd || (v === bd && axis > bAxis)) { bd = v; best = d; bAxis = axis; }
    }
    if (best && cur >= 0 && bd < cur) return best;
    var dx = p.x - e.x, dy = p.y - e.y;
    var opts = Math.abs(dx) >= Math.abs(dy) ? [[sign(dx), 0], [0, sign(dy)]] : [[0, sign(dy)], [sign(dx), 0]];
    for (var k = 0; k < 2; k++) {
      var o = opts[k];
      if ((o[0] || o[1]) && !wallAt(w, e.x + o[0], e.y + o[1])) return o;
    }
    return null;
  }
  function flutterDir(w, e) {
    if (w.rng.chance(0.3)) { var c = chaseDir(w, e); if (c) return c; }
    var opts = [];
    for (var i = 0; i < 4; i++) {
      var nx = e.x + DIRS[i][0], ny = e.y + DIRS[i][1];
      if (!wallAt(w, nx, ny) && !enemyAt(w, nx, ny, e)) opts.push(DIRS[i]);
    }
    return opts.length ? w.rng.pick(opts) : null;
  }
  function archerLine(w, e) {
    var p = w.player, dir = null;
    if (p.x === e.x && p.y !== e.y) dir = [0, sign(p.y - e.y)];
    else if (p.y === e.y && p.x !== e.x) dir = [sign(p.x - e.x), 0];
    if (!dir) return null;
    var tiles = [], x = e.x + dir[0], y = e.y + dir[1], seen = false;
    while (!wallAt(w, x, y)) {
      tiles.push([x, y]);
      if (x === p.x && y === p.y) seen = true;
      x += dir[0]; y += dir[1];
    }
    if (!seen || cheb(p.x, p.y, e.x, e.y) > 9) return null;
    return { dir: dir, tiles: tiles };
  }
  function archerStep(w, e) {
    var p = w.player, dx = p.x - e.x, dy = p.y - e.y;
    var opts = Math.abs(dx) <= Math.abs(dy) ? [[sign(dx), 0], [0, sign(dy)]] : [[0, sign(dy)], [sign(dx), 0]];
    for (var k = 0; k < 2; k++) {
      var o = opts[k];
      if ((o[0] || o[1]) && freeFor(w, e.x + o[0], e.y + o[1], e)) return o;
    }
    return null;
  }
  function planFor(w, e) {
    var d = ENEMY[e.type];
    if (e.type === 'boss') { planBoss(w, e); return; }
    if (e.type === 'archer') {
      if (e.plan && e.plan.kind === 'aim' && e.plan.fuse > 0) return;
      if (e.cool > 0) { e.plan = null; return; }
      var line = archerLine(w, e);
      if (line) { e.plan = { kind: 'aim', dir: line.dir, tiles: line.tiles, fuse: w.archerFuse, fresh: true }; return; }
      var md = archerStep(w, e);
      e.plan = md ? { kind: 'move', dx: md[0], dy: md[1], active: e.t + 1 >= d.period } : null;
      return;
    }
    var dir = e.type === 'flutter' ? flutterDir(w, e) : chaseDir(w, e);
    e.plan = dir ? { kind: 'move', dx: dir[0], dy: dir[1], active: e.t + 1 >= d.period } : null;
  }
  function planAll(w) {
    for (var i = 0; i < w.enemies.length; i++) if (!w.enemies[i].dead) planFor(w, w.enemies[i]);
  }
  function execEnemy(w, e, ev) {
    if (e.type === 'boss') return execBoss(w, e, ev);
    var p = w.player, pl = e.plan, d = ENEMY[e.type];
    if (e.cool > 0) e.cool--;
    if (!pl) { e.t++; return 0; }
    if (pl.kind === 'aim') {
      pl.fuse--; pl.fresh = false;
      if (pl.fuse > 0) return 0;
      var hit = false;
      pl.tiles.forEach(function (t) { if (t[0] === p.x && t[1] === p.y) hit = true; });
      ev.push({ type: 'archerFire', enemy: e, tiles: pl.tiles, hit: hit });
      e.plan = null; e.cool = 2; e.t = 0;
      return hit ? d.dmg : 0;
    }
    if (!pl.active) { e.t++; return 0; }
    e.t = 0;
    var tx = e.x + pl.dx, ty = e.y + pl.dy;
    if (tx === p.x && ty === p.y) { ev.push({ type: 'enemyAttack', enemy: e, dx: pl.dx, dy: pl.dy, dmg: d.dmg }); return d.dmg; }
    if (!wallAt(w, tx, ty) && !enemyAt(w, tx, ty, e)) {
      var fx = e.x, fy = e.y; e.x = tx; e.y = ty;
      ev.push({ type: 'enemyMove', enemy: e, fx: fx, fy: fy });
    } else ev.push({ type: 'enemyBump', enemy: e, dx: pl.dx, dy: pl.dy });
    return 0;
  }

  // ---- boss: The Silence
  function bossCells(e, x, y) {
    x = x == null ? e.x : x; y = y == null ? e.y : y;
    return [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
  }
  function canPlaceBoss(w, e, x, y) {
    var p = w.player;
    return bossCells(e, x, y).every(function (c) {
      return !wallAt(w, c[0], c[1]) && !enemyAt(w, c[0], c[1], e) && !(c[0] === p.x && c[1] === p.y);
    });
  }
  function bossSpot(w, e) {
    var p = w.player, out = [];
    for (var y = 1; y < H - 2; y++) for (var x = 1; x < W - 2; x++) {
      if (x === e.x && y === e.y) continue;
      if (!canPlaceBoss(w, e, x, y)) continue;
      var md = 99;
      bossCells(e, x, y).forEach(function (c) { md = Math.min(md, cheb(c[0], c[1], p.x, p.y)); });
      if (md >= 3) out.push([x, y]);
    }
    return out.length ? w.rng.pick(out) : null;
  }
  function dropSpot(w, minFromPlayer) {
    var out = [], p = w.player;
    for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) {
      if (!freeFor(w, x, y) || pickupAt(w, x, y)) continue;
      if (cheb(x, y, p.x, p.y) < (minFromPlayer || 2)) continue;
      out.push([x, y]);
    }
    return out.length ? w.rng.pick(out) : null;
  }
  function bossPattern(w, e) {
    var p = w.player, rng = w.rng, ph = e.phase, i;
    e.cycle++;
    var minions = aliveCount(w, true);
    var kind;
    if (ph === 1) kind = (e.cycle % 2 === 0 && minions < 3) ? 'summon' : 'lines';
    else if (ph === 2) kind = (e.cycle % 3 === 0 && minions < 3) ? 'summon' : rng.pick(['cross', 'lines']);
    else kind = (e.cycle % 3 === 0 && minions < 4) ? 'summon' : rng.pick(['rain', 'cross', 'lines']);
    if (kind === 'summon') {
      var types;
      if (ph === 1) types = ['thump', 'flutter'];
      else if (ph === 2) { types = e.mutered ? ['strummer', 'flutter'] : ['muter', 'flutter']; e.mutered = true; }
      else types = ['strummer', 'archer', 'flutter'];
      var cands = [];
      for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++)
        if (freeFor(w, x, y) && cheb(x, y, p.x, p.y) >= 3) cands.push([x, y]);
      rng.shuffle(cands);
      var spots = [];
      for (i = 0; i < types.length && i < cands.length; i++) spots.push([cands[i][0], cands[i][1], types[i]]);
      return { kind: 'summon', spots: spots, fuse: 2 };
    }
    var tiles = [], set = {};
    function add(x, y) {
      if (wallAt(w, x, y) || set[x + ',' + y]) return;
      if (x >= e.x && x < e.x + 2 && y >= e.y && y < e.y + 2) return;
      set[x + ',' + y] = 1; tiles.push([x, y]);
    }
    function row(y) { for (var x = 1; x < W - 1; x++) add(x, y); }
    function col(x) { for (var y = 1; y < H - 1; y++) add(x, y); }
    if (kind === 'lines') {
      var n = ph === 1 ? 2 : 3;
      if (rng.chance(0.5)) row(p.y); else col(p.x);
      for (i = 1; i < n; i++) { if (rng.chance(0.5)) row(1 + rng.int(H - 2)); else col(1 + rng.int(W - 2)); }
    } else if (kind === 'cross') { row(p.y); col(p.x); }
    else {
      add(p.x, p.y); add(p.x + 1, p.y); add(p.x - 1, p.y); add(p.x, p.y + 1); add(p.x, p.y - 1);
      for (i = 0; i < 14; i++) add(1 + rng.int(W - 2), 1 + rng.int(H - 2));
    }
    return { kind: 'blast', tiles: tiles, fuse: 2, pattern: kind };
  }
  function planBoss(w, e) {
    if (e.hits >= 2 && !e.tp) { var s = bossSpot(w, e); if (s) e.tp = { x: s[0], y: s[1] }; else e.hits = 0; }
    if (!e.attack && e.rest <= 0) { e.attack = bossPattern(w, e); e.rest = e.phase === 1 ? 3 : 2; }
  }
  function execBoss(w, e, ev) {
    var dmg = 0, p = w.player;
    if (e.tp) {
      var t = e.tp; e.tp = null; e.hits = 0;
      if (canPlaceBoss(w, e, t.x, t.y)) {
        var fx = e.x, fy = e.y; e.x = t.x; e.y = t.y;
        ev.push({ type: 'bossTeleport', enemy: e, fx: fx, fy: fy });
        if (e.attack && e.attack.kind === 'blast') e.attack.tiles = e.attack.tiles.filter(function (c) {
          return !(c[0] >= e.x && c[0] < e.x + 2 && c[1] >= e.y && c[1] < e.y + 2);
        });
      }
    }
    if (e.attack) {
      var a = e.attack;
      a.fuse--;
      if (a.fuse <= 0) {
        e.attack = null;
        if (a.kind === 'blast') {
          var hit = a.tiles.some(function (c) { return c[0] === p.x && c[1] === p.y; });
          ev.push({ type: 'bossBlast', tiles: a.tiles, hit: hit, pattern: a.pattern });
          if (hit) dmg = ENEMY.boss.dmg;
        } else {
          var spawned = [];
          a.spots.forEach(function (s) {
            if (freeFor(w, s[0], s[1])) { var m = spawnEnemy(w, s[2], s[0], s[1]); m.t = 0; spawned.push(m); }
          });
          ev.push({ type: 'summon', enemies: spawned });
        }
      }
    } else e.rest--;
    return dmg;
  }
  function bossHit(w, e, ev) {
    e.hits++;
    if (e.hp <= 0) {
      e.dead = true;
      w.enemies.forEach(function (o) {
        if (!o.dead && o !== e) { o.dead = true; ev.push({ type: 'kill', enemy: o, x: o.x, y: o.y, etype: o.type, silent: true }); }
      });
      ev.push({ type: 'bossDefeated', enemy: e });
      return;
    }
    var np = e.hp <= 4 ? 3 : (e.hp <= 8 ? 2 : 1);
    if (np !== e.phase) {
      e.phase = np; e.hits = 2; e.attack = null; e.rest = 2;
      ev.push({ type: 'bossPhase', phase: np });
      var c = dropSpot(w, 2);
      if (c) { w.pickups.push({ type: 'crystal', x: c[0], y: c[1] }); ev.push({ type: 'drop', kind: 'crystal', x: c[0], y: c[1] }); }
    }
  }

  // ---- turns
  function damageEnemy(w, e, dx, dy, ev) {
    e.hp--; e.flash = 1;
    ev.push({ type: 'attack', enemy: e, x: e.x, y: e.y, dx: dx, dy: dy });
    if (e.type === 'boss') { bossHit(w, e, ev); return; }
    if (e.hp <= 0) { killEnemy(w, e, ev); return; }
    var bx = e.x + dx, by = e.y + dy;
    if (!wallAt(w, bx, by) && !enemyAt(w, bx, by, e)) {
      var fx = e.x, fy = e.y; e.x = bx; e.y = by;
      ev.push({ type: 'knockback', enemy: e, fx: fx, fy: fy });
    }
    e.stun = 1; e.plan = null; e.t = 0;
  }
  function killEnemy(w, e, ev) {
    e.dead = true; e.hp = 0; w.kills++;
    ev.push({ type: 'kill', enemy: e, x: e.x, y: e.y, etype: e.type });
    if (!w.boss && w.stairs && !w.stairsOpen && aliveCount(w) === 0) {
      w.stairsOpen = true; ev.push({ type: 'stairsOpen', reason: 'clear' });
    }
  }
  function playerTurn(w, dx, dy) {
    var ev = [], p = w.player;
    if (dx) p.face = dx;
    var nx = p.x + dx, ny = p.y + dy;
    var e = enemyAt(w, nx, ny);
    if (e) { damageEnemy(w, e, dx, dy, ev); return ev; }
    if (wallAt(w, nx, ny)) { ev.push({ type: 'bump', dx: dx, dy: dy }); return ev; }
    var fx = p.x, fy = p.y; p.x = nx; p.y = ny;
    ev.push({ type: 'move', fx: fx, fy: fy, dx: dx, dy: dy });
    var pk = pickupAt(w, nx, ny);
    if (pk) {
      w.pickups.splice(w.pickups.indexOf(pk), 1);
      ev.push({ type: 'pickup', kind: pk.type, x: nx, y: ny });
      if (pk.type === 'key' && w.stairs && !w.stairsOpen) { w.stairsOpen = true; ev.push({ type: 'stairsOpen', reason: 'key' }); }
    }
    if (w.stairs && w.stairsOpen && p.x === w.stairs.x && p.y === w.stairs.y) ev.push({ type: 'exit' });
    return ev;
  }
  function enemyTurn(w) {
    var ev = [];
    w.beat++;
    if (w.beat <= w.grace) { planAll(w); return ev; }
    var dmg = 0, list = w.enemies.slice();
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.dead) continue;
      if (e.stun > 0) { e.stun--; continue; }
      var d = execEnemy(w, e, ev);
      if (d > dmg) dmg = d;
    }
    w.enemies = w.enemies.filter(function (e) { return !e.dead; });
    planAll(w);
    if (dmg > 0) ev.push({ type: 'damage', amount: Math.round(dmg * w.dmgScale), raw: dmg });
    return ev;
  }
  function telegraphs(w) {
    var out = [];
    w.enemies.forEach(function (e) {
      if (e.dead) return;
      if (e.type === 'boss') {
        if (e.attack) {
          var a = e.attack;
          if (a.kind === 'blast') a.tiles.forEach(function (t) { out.push({ x: t[0], y: t[1], kind: 'blast', urgent: a.fuse <= 1 }); });
          else a.spots.forEach(function (s) { out.push({ x: s[0], y: s[1], kind: 'summon', urgent: a.fuse <= 1 }); });
        }
        if (e.tp) out.push({ x: e.tp.x, y: e.tp.y, kind: 'teleport', urgent: true });
        return;
      }
      var pl = e.plan;
      if (!pl || e.stun > 0) return;
      if (pl.kind === 'aim') pl.tiles.forEach(function (t) { out.push({ x: t[0], y: t[1], kind: 'aim', urgent: pl.fuse <= 1, id: e.id }); });
      else if (pl.active) out.push({ x: e.x + pl.dx, y: e.y + pl.dy, kind: 'move', urgent: true, id: e.id, dmg: ENEMY[e.type].dmg });
    });
    return out;
  }

  // ---------------------------------------------------------------- tutorial ("Soundcheck")
  var TUTORIAL_TEXT = [
    null,
    { title: 'Move on the beat', body: 'Watch the markers slide into the center. Press an arrow / WASD as they meet — on the kick.' },
    { title: 'Moving into an enemy attacks it', body: 'The bass joins in. Step into the Thump to strike it. The arrow shows where it will hop next.' },
    { title: 'Read the warning', body: 'Echo Archers draw a line one beat before they fire. Step out of the red line!' },
    { title: 'The song is your life', body: 'Getting hit silences your top layer. Lose the Kick and the song ends.' },
    { title: 'Soundcheck complete', body: 'Keep the song alive. Good luck down there.' }
  ];
  function createTutorial() { return { step: 1, count: 0, sub: 0, fails: 0, done: false }; }
  function tutorialEvent(ts, type) {
    var adv = false;
    switch (ts.step) {
      case 1: if (type === 'onbeat') { ts.count++; if (ts.count >= 4) adv = true; } break;
      case 2: if (type === 'kill') adv = true; break;
      case 3: if (type === 'dodge') adv = true; else if (type === 'hit') ts.fails++; break;
      case 4:
        if (type === 'hit') { ts.sub = 1; ts.count = 0; }
        else if (ts.sub === 1 && type === 'onbeat') ts.count++;
        else if (ts.sub === 1 && type === 'stumble') ts.count = 0;
        else if (ts.sub === 1 && type === 'restore') adv = true;
        break;
      case 5: if (type === 'finish') ts.done = true; break;
    }
    if (adv) { ts.step++; ts.count = 0; ts.sub = 0; }
    return adv;
  }
  function tutorialWorld() {
    var tiles = borderTiles();
    [[3, 2], [11, 2], [3, 8], [11, 8]].forEach(function (p) { tiles[ix(p[0], p[1])] = 1; });
    var L = { tiles: tiles, spawn: { x: 4, y: 5 }, stairs: null, enemies: [], pickups: [] };
    var w = createWorld(0, 12345, { layout: L, grace: 0, dmgScale: 0, archerFuse: 2,
      def: { name: 'Soundcheck', bpm: 100, song: 1, tutorial: true } });
    w.tutorial = true;
    return w;
  }
  function clearLine(w, x0, y0, x1, y1) {
    var dx = sign(x1 - x0), dy = sign(y1 - y0), x = x0 + dx, y = y0 + dy;
    while (x !== x1 || y !== y1) { if (wallAt(w, x, y)) return false; x += dx; y += dy; }
    return true;
  }
  function tutorialSpawn(w, step) {
    var p = w.player, ds, s, d, x, y, e;
    if (step === 2) {
      ds = [4, 5, 3, 6];
      for (d = 0; d < ds.length; d++) for (s = 1; s >= -1; s -= 2) {
        x = p.x + s * ds[d]; y = p.y;
        if (freeFor(w, x, y) && clearLine(w, p.x, p.y, x, y)) { e = spawnEnemy(w, 'thump', x, y); e.t = 0; planAll(w); return e; }
      }
      var c = dropSpot(w, 3); if (c) { e = spawnEnemy(w, 'thump', c[0], c[1]); e.t = 0; planAll(w); return e; }
    }
    if (step === 3) {
      ds = [5, 6, 4, 7, 3, 8];
      for (var axis = 0; axis < 2; axis++) for (d = 0; d < ds.length; d++) for (s = 1; s >= -1; s -= 2) {
        x = axis === 0 ? p.x + s * ds[d] : p.x; y = axis === 0 ? p.y : p.y + s * ds[d];
        if (freeFor(w, x, y) && clearLine(w, x, y, p.x, p.y)) { e = spawnEnemy(w, 'archer', x, y); e.cool = 0; planAll(w); return e; }
      }
    }
    return null;
  }

  return {
    W: W, H: H, MAX_LAYERS: MAX_LAYERS, START_LAYERS: START_LAYERS, RESTORE_STREAK: RESTORE_STREAK,
    TUTORIAL_RESTORE: TUTORIAL_RESTORE, LAYER_NAMES: LAYER_NAMES, DIRS: DIRS, ENEMY: ENEMY, FLOORS: FLOORS,
    BOSS_FLOOR: BOSS_FLOOR, MODS: MODS, SCORE: SCORE, TUTORIAL_TEXT: TUTORIAL_TEXT,
    RNG: RNG, hash: hash, windowFor: windowFor, judge: judge,
    createRun: createRun, applyDamage: applyDamage, restoreLayer: restoreLayer, addProgress: addProgress,
    registerOnBeat: registerOnBeat, registerStumble: registerStumble, multiplier: multiplier, scoreFor: scoreFor,
    floorDef: floorDef, offerMods: offerMods, generateFloor: generateFloor, validateLayout: validateLayout,
    bfsDist: bfsDist, cheb: cheb, ix: ix, inB: inB,
    createWorld: createWorld, spawnEnemy: spawnEnemy, wallAt: wallAt, enemyAt: enemyAt, freeFor: freeFor,
    aliveCount: aliveCount, planAll: planAll, playerTurn: playerTurn, enemyTurn: enemyTurn, telegraphs: telegraphs,
    archerLine: archerLine, chaseDir: chaseDir, bossCells: bossCells,
    createTutorial: createTutorial, tutorialEvent: tutorialEvent, tutorialWorld: tutorialWorld, tutorialSpawn: tutorialSpawn
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = EncoreCore;


// ===========================================================================
// BROWSER RUNTIME (Web Audio Lookahead Engine + Retina Renderer + Controller)
// ===========================================================================
if (typeof document !== 'undefined') (function () {
  'use strict';

  var C = EncoreCore;
  var LAYER_COLORS = ['#ff3b6b', '#a855f7', '#22d3ee', '#fbbf24', '#a3e635'];
  var STORAGE_KEY = 'encore_save_v1';

  // ---- 7 Procedural Dungeon Songs (MIDI note palettes, 4-bar progressions)
  var SONGS = {
    1: { // A minor — Basement Tapes / Soundcheck
      chords: [[45, 57, 60, 64], [41, 53, 57, 60], [48, 60, 64, 67], [43, 55, 59, 62]],
      bass: [0, -1, 0, -1, 12, -1, 0, 7, 0, -1, 0, -1, 12, 7, 0, -1],
      arp:  [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 3, 2, 1, 2, 3, 1]
    },
    2: { // D Dorian — Reverb Halls
      chords: [[50, 62, 65, 69], [43, 55, 59, 62], [41, 53, 57, 60], [45, 57, 60, 64]],
      bass: [0, -1, 12, 0, -1, 0, 7, -1, 0, -1, 12, -1, 7, 5, 0, -1],
      arp:  [0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 0]
    },
    3: { // F# minor — Crypt of Chords
      chords: [[42, 54, 57, 61], [38, 50, 54, 57], [45, 57, 61, 64], [40, 52, 56, 59]],
      bass: [0, 0, -1, 12, 0, -1, 7, -1, 0, 0, 12, -1, 7, -1, 10, 7],
      arp:  [3, 2, 1, 0, 1, 2, 3, 2, 3, 1, 2, 0, 2, 3, 1, 2]
    },
    4: { // C minor — Feedback Forge
      chords: [[48, 60, 63, 67], [44, 56, 60, 63], [39, 51, 55, 58], [46, 58, 62, 65]],
      bass: [0, -1, 0, 12, -1, 0, 0, 7, 0, -1, 12, 0, 7, -1, 5, -1],
      arp:  [0, 3, 1, 2, 0, 2, 3, 1, 2, 3, 1, 0, 3, 2, 1, 3]
    },
    5: { // E minor — Overdrive Depths
      chords: [[40, 52, 55, 59], [41, 53, 57, 60], [43, 55, 59, 62], [47, 59, 62, 66]],
      bass: [0, 12, 0, -1, 0, 12, 7, -1, 0, 12, 0, 7, 12, 7, 5, 0],
      arp:  [0, 1, 2, 3, 3, 2, 1, 0, 1, 3, 2, 3, 2, 1, 3, 2]
    },
    6: { // G minor — Crescendo Stair
      chords: [[43, 55, 58, 62], [39, 51, 55, 58], [48, 60, 63, 67], [50, 62, 66, 69]],
      bass: [0, 0, 12, -1, 0, 7, 12, -1, 0, 0, 12, 7, 10, 7, 5, 3],
      arp:  [0, 2, 3, 1, 2, 3, 0, 2, 3, 2, 1, 3, 2, 0, 3, 1]
    },
    7: { // B minor — The Silence (Boss)
      chords: [[47, 59, 62, 66], [43, 55, 59, 62], [40, 52, 55, 59], [42, 54, 58, 61]],
      bass: [0, -1, 0, 0, 12, -1, 7, 0, 0, 12, -1, 7, 0, 10, 7, -1],
      arp:  [3, 0, 2, 1, 3, 2, 0, 3, 2, 1, 3, 0, 1, 2, 3, 2]
    }
  };

  function midiToHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function loadSave() {
    var def = {
      bestScore: 0, bestFloor: 1, endlessUnlocked: false, tutorialDone: false,
      volume: 80, muted: false, relaxed: false, offsetMs: 0,
      reducedMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    };
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        for (var k in p) if (p.hasOwnProperty(k)) def[k] = p[k];
      }
    } catch (_) {}
    return def;
  }
  function writeSave(s) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (_) {} }

  // =========================================================================
  // PROCEDURAL WEB AUDIO LOOKAHEAD ENGINE
  // =========================================================================
  function MusicEngine() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuf = null;
    this.layerGain = [];
    this.layerFilter = [];

    this.volume = 0.8;
    this.muted = false;
    this.activeLayers = 3;
    this.playing = false;
    this.songId = 1;
    this.bpm = 104;
    this.spb = 60 / 104;
    this.t0 = 0;
    this.nextStep = 0;
    this.timer = null;
    this.currentBar = 0;
    this.layerPulse = [0, 0, 0, 0, 0];
    this.onBeatScheduled = null;
  }

  MusicEngine.prototype.init = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.knee.value = 18;
      this.comp.ratio.value = 6;
      this.comp.attack.value = 0.004;
      this.comp.release.value = 0.16;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.88;
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.92;

      this.musicGain.connect(this.comp);
      this.sfxGain.connect(this.comp);
      this.comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      // White noise buffer for hats / clap / stumble
      var len = this.ctx.sampleRate * 1;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

      this.layerGain = [];
      this.layerFilter = [];
      for (var l = 0; l < 5; l++) {
        var flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 18000;
        var g = this.ctx.createGain();
        g.gain.value = l < this.activeLayers ? 1 : 0.0001;
        flt.connect(g);
        g.connect(this.musicGain);
        this.layerFilter.push(flt);
        this.layerGain.push(g);
      }
      return true;
    } catch (_) {
      return false;
    }
  };

  MusicEngine.prototype.now = function () {
    return this.ctx ? this.ctx.currentTime : performance.now() / 1000;
  };

  MusicEngine.prototype.setVolume = function (v, muted) {
    this.volume = v;
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : v, this.ctx.currentTime, 0.025);
    }
  };

  MusicEngine.prototype.setLayersImmediate = function (count) {
    this.activeLayers = count;
    if (!this.ctx) return;
    var t = this.ctx.currentTime;
    for (var l = 0; l < 5; l++) {
      var on = l < count;
      this.layerGain[l].gain.cancelScheduledValues(t);
      this.layerGain[l].gain.setTargetAtTime(on ? 1 : 0.0001, t, 0.03);
      this.layerFilter[l].frequency.cancelScheduledValues(t);
      this.layerFilter[l].frequency.setTargetAtTime(on ? 18000 : 220, t, 0.03);
    }
  };

  MusicEngine.prototype.silenceLayer = function (idx) {
    if (!this.ctx || idx < 0 || idx >= 5) return;
    var t = this.ctx.currentTime;
    var flt = this.layerFilter[idx].frequency;
    var g = this.layerGain[idx].gain;
    flt.cancelScheduledValues(t);
    flt.setValueAtTime(Math.max(300, flt.value), t);
    flt.exponentialRampToValueAtTime(140, t + 0.22);
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.max(0.01, g.value), t);
    g.exponentialRampToValueAtTime(0.0001, t + 0.24);
  };

  MusicEngine.prototype.restoreLayerAudio = function (idx) {
    if (!this.ctx || idx < 0 || idx >= 5) return;
    var t = this.ctx.currentTime;
    // Align bloom smoothly toward next beat
    var nextBeat = Math.ceil((t - this.t0) / this.spb);
    var onset = Math.max(t, this.t0 + nextBeat * this.spb);
    var dur = Math.max(0.18, onset - t + 0.22);
    var flt = this.layerFilter[idx].frequency;
    var g = this.layerGain[idx].gain;
    flt.cancelScheduledValues(t);
    flt.setValueAtTime(260, t);
    flt.exponentialRampToValueAtTime(18000, t + dur);
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.001, t);
    g.linearRampToValueAtTime(1.0, t + dur * 0.85);
  };

  MusicEngine.prototype.start = function (bpm, songId, layers, leadInSec) {
    this.init();
    this.stop();
    this.bpm = bpm;
    this.spb = 60 / bpm;
    this.songId = songId || 1;
    this.activeLayers = layers;
    var now = this.now();
    this.t0 = now + (leadInSec == null ? 0.28 : leadInSec);
    this.nextStep = 0;
    this.currentBar = 0;
    this.playing = true;
    if (this.ctx) {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(0.88, now);
      this.setLayersImmediate(layers);
    }
    var self = this;
    this._tick();
    this.timer = setInterval(function () { self._tick(); }, 25);
  };

  MusicEngine.prototype.stop = function () {
    this.playing = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  };

  MusicEngine.prototype.stopToSilence = function () {
    this.stop();
    if (!this.ctx) return;
    var t = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(0.0001, t, 0.03);
    // Lonely trailing piano-like tonic note after a beat of silence
    var song = SONGS[this.songId] || SONGS[1];
    var freq = midiToHz(song.chords[0][1]);
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t + 0.55);
    g.gain.setValueAtTime(0.0001, t + 0.55);
    g.gain.linearRampToValueAtTime(0.16, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t + 0.55);
    osc.stop(t + 2.45);
  };

  MusicEngine.prototype.beatFloat = function (offsetMs) {
    return (this.now() - (offsetMs || 0) / 1000 - this.t0) / this.spb;
  };

  MusicEngine.prototype.currentChord = function () {
    var song = SONGS[this.songId] || SONGS[1];
    return song.chords[this.currentBar % 4];
  };

  MusicEngine.prototype._tick = function () {
    if (!this.playing || !this.ctx) return;
    var ahead = this.ctx.currentTime + 0.13;
    var stepDur = this.spb / 4;
    while (this.t0 + this.nextStep * stepDur < ahead) {
      var st = this.nextStep;
      var t = this.t0 + st * stepDur;
      // Subtle 16th-note swing on odd steps for hats/arp
      var swing = (st % 2 === 1) ? stepDur * 0.08 : 0;
      this._scheduleStep(st, t, swing, stepDur);
      this.nextStep++;
    }
  };

  MusicEngine.prototype._scheduleStep = function (step, t, swing, stepDur) {
    var song = SONGS[this.songId] || SONGS[1];
    var bar = Math.floor(step / 16) % 4;
    var s16 = step % 16;
    this.currentBar = bar;
    var chord = song.chords[bar];

    // Layer 0: Kick on every quarter note (0, 4, 8, 12) + occasional pickup on step 14 in bars 2/4
    if (s16 % 4 === 0) {
      this._kick(t, 1.0);
      if (this.onBeatScheduled) this.onBeatScheduled(Math.floor(step / 4), t);
    } else if (s16 === 14 && (bar === 1 || bar === 3) && this.songId >= 4) {
      this._kick(t + swing, 0.55);
    }

    // Layer 1: Bass line
    var bOff = song.bass[s16];
    if (bOff >= 0) {
      this._bass(t + swing * 0.5, midiToHz(chord[0] + bOff), stepDur * 1.65);
    }

    // Layer 2: Crisp hi-hats + backbeat snare/clap on beats 2 & 4 (steps 4 & 12)
    if (s16 % 2 === 0) {
      var open = (s16 === 2 || s16 === 10);
      this._hat(t, open ? 0.11 : 0.045, open ? 0.18 : 0.11);
    } else if (s16 === 7 || s16 === 15) {
      this._hat(t + swing, 0.035, 0.07);
    }
    if (s16 === 4 || s16 === 12) {
      this._clap(t);
    }

    // Layer 3: Warm sidechained chord pads on downbeat + half-bar pulse
    if (s16 === 0) {
      this._padChord(t, chord, this.spb * 3.85);
    } else if (s16 === 8 && (this.songId === 5 || this.songId === 7)) {
      this._padChord(t, chord, this.spb * 1.85);
    }

    // Layer 4: Sparkling Lead Arpeggio (8th notes + syncopated accents)
    if (s16 % 2 === 0) {
      var idx = song.arp[s16];
      var oct = (bar === 3 && s16 >= 8) ? 24 : 12;
      var note = chord[idx % chord.length] + oct;
      this._lead(t + swing * 0.4, midiToHz(note), stepDur * 1.8);
    } else if (s16 === 11 || s16 === 15) {
      var idx2 = song.arp[s16];
      this._lead(t + swing, midiToHz(chord[idx2 % chord.length] + 12), stepDur * 1.1);
    }
  };

  MusicEngine.prototype._kick = function (t, vel) {
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.095);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.62 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(this.layerFilter[0]);
    osc.start(t);
    osc.stop(t + 0.26);

    // Subtle punch click
    var click = this.ctx.createOscillator();
    var cg = this.ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(920, t);
    click.frequency.exponentialRampToValueAtTime(160, t + 0.02);
    cg.gain.setValueAtTime(0.16 * vel, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
    click.connect(cg);
    cg.connect(this.layerFilter[0]);
    click.start(t);
    click.stop(t + 0.025);
  };

  MusicEngine.prototype._bass = function (t, freq, dur) {
    var osc = this.ctx.createOscillator();
    var sub = this.ctx.createOscillator();
    var flt = this.ctx.createBiquadFilter();
    var g = this.ctx.createGain();
    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    sub.frequency.setValueAtTime(freq * 0.5, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(620, t);
    flt.frequency.exponentialRampToValueAtTime(190, t + dur);
    flt.Q.value = 3.2;

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(flt);
    sub.connect(flt);
    flt.connect(g);
    g.connect(this.layerFilter[1]);
    osc.start(t); sub.start(t);
    osc.stop(t + dur + 0.02); sub.stop(t + dur + 0.02);
  };

  MusicEngine.prototype._hat = function (t, dur, vol) {
    var src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    var hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7800;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.layerFilter[2]);
    src.start(t);
    src.stop(t + dur + 0.015);
  };

  MusicEngine.prototype._clap = function (t) {
    var src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 1.4;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.layerFilter[2]);
    src.start(t);
    src.stop(t + 0.14);
  };

  MusicEngine.prototype._padChord = function (t, chord, dur) {
    var flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1150, t);
    flt.frequency.linearRampToValueAtTime(1750, t + dur * 0.45);
    flt.frequency.linearRampToValueAtTime(900, t + dur);

    var g = this.ctx.createGain();
    // Subtle sidechain ducking on quarter-note beats!
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.14);
    for (var b = 1; b < 4; b++) {
      var bt = t + b * this.spb;
      if (bt < t + dur - 0.1) {
        g.gain.setValueAtTime(0.045, bt);
        g.gain.linearRampToValueAtTime(0.14, bt + 0.12);
      }
    }
    g.gain.linearRampToValueAtTime(0.001, t + dur);
    flt.connect(g);
    g.connect(this.layerFilter[3]);

    for (var i = 1; i < chord.length; i++) {
      var osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(chord[i]), t);
      osc.detune.setValueAtTime((i - 2) * 7, t);
      osc.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
  };

  MusicEngine.prototype._lead = function (t, freq, dur) {
    var osc = this.ctx.createOscillator();
    var flt = this.ctx.createBiquadFilter();
    var g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(3400, t);
    flt.frequency.exponentialRampToValueAtTime(1100, t + dur);
    flt.Q.value = 2.0;

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.095, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.layerFilter[4]);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  // ---- Musical In-Key SFX
  MusicEngine.prototype._sfxTone = function (freq, dur, type, vol, delay, slideTo) {
    if (!this.ctx || this.muted) return;
    var s = this.ctx.currentTime + (delay || 0);
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, s);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, s + dur);
    g.gain.setValueAtTime(0.001, s);
    g.gain.linearRampToValueAtTime(vol, s + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, s + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(s);
    osc.stop(s + dur + 0.02);
  };

  MusicEngine.prototype.sfxStep = function (perfect) {
    var chord = this.currentChord();
    this._sfxTone(midiToHz(chord[perfect ? 3 : 1] + 12), 0.075, 'sine', perfect ? 0.09 : 0.055);
  };
  MusicEngine.prototype.sfxAttack = function () {
    var chord = this.currentChord();
    this._sfxTone(midiToHz(chord[2] + 12), 0.11, 'triangle', 0.14, 0, midiToHz(chord[1] + 12));
  };
  MusicEngine.prototype.sfxKill = function (streak) {
    // Plays an ascending note from the current chord so kills sing with the track!
    var chord = this.currentChord();
    var note = chord[(streak || 0) % chord.length] + 24;
    this._sfxTone(midiToHz(note), 0.28, 'triangle', 0.17, 0);
    this._sfxTone(midiToHz(note + 7), 0.26, 'sine', 0.1, 0.04);
  };
  MusicEngine.prototype.sfxStumble = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    var src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(240, t + 0.11);
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    src.connect(bp); bp.connect(g); g.connect(this.sfxGain);
    src.start(t); src.stop(t + 0.13);
  };
  MusicEngine.prototype.sfxLayerLost = function () {
    this._sfxTone(260, 0.28, 'sawtooth', 0.16, 0, 72);
    this.sfxStumble();
  };
  MusicEngine.prototype.sfxEncore = function () {
    var chord = this.currentChord();
    for (var i = 0; i < chord.length; i++) {
      this._sfxTone(midiToHz(chord[i] + 12), 0.45, 'triangle', 0.12, i * 0.045);
    }
    this._sfxTone(midiToHz(chord[1] + 24), 0.6, 'sine', 0.11, 0.16);
  };
  MusicEngine.prototype.sfxPickup = function (kind) {
    var chord = this.currentChord();
    if (kind === 'crystal') { this.sfxEncore(); return; }
    if (kind === 'key') {
      this._sfxTone(midiToHz(chord[1] + 12), 0.24, 'triangle', 0.15, 0);
      this._sfxTone(midiToHz(chord[3] + 12), 0.32, 'sine', 0.15, 0.07);
      return;
    }
    this._sfxTone(midiToHz(chord[2] + 24), 0.2, 'sine', 0.12, 0);
  };
  MusicEngine.prototype.sfxStairsOpen = function () {
    var chord = this.currentChord();
    this._sfxTone(midiToHz(chord[0] + 12), 0.35, 'triangle', 0.14, 0);
    this._sfxTone(midiToHz(chord[2] + 12), 0.4, 'triangle', 0.14, 0.08);
    this._sfxTone(midiToHz(chord[1] + 24), 0.5, 'sine', 0.13, 0.16);
  };
  MusicEngine.prototype.sfxArcherFire = function () {
    this._sfxTone(780, 0.18, 'sawtooth', 0.13, 0, 210);
  };
  MusicEngine.prototype.sfxBossBlast = function () {
    this._sfxTone(180, 0.32, 'sawtooth', 0.18, 0, 46);
  };
  MusicEngine.prototype.sfxVictory = function () {
    var notes = [60, 64, 67, 71, 72, 76, 79];
    for (var i = 0; i < notes.length; i++) {
      this._sfxTone(midiToHz(notes[i]), 0.85, i % 2 ? 'sine' : 'triangle', 0.11, i * 0.075);
    }
  };
  MusicEngine.prototype.sfxCalTick = function (t) {
    if (!this.ctx) return;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.08);
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.17);
  };

  // =========================================================================
  // GAME CONTROLLER & RETINA CANVAS RENDERER
  // =========================================================================
  function EncoreGame() {
    this.save = loadSave();
    this.music = new MusicEngine();
    this.music.volume = this.save.volume / 100;
    this.music.muted = !!this.save.muted;

    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.vw = 1280;
    this.vh = 720;
    this.dpr = 1;

    // Mode: 'title' | 'tutorial' | 'play' | 'mod' | 'pause' | 'gameover' | 'victory'
    this.mode = 'title';
    this.prevModeForSettings = 'title';
    this.endlessRun = false;
    this.runSeed = 1;
    this.run = C.createRun();
    this.world = null;
    this.mods = {};
    this.floorShield = false;
    this.tut = null;
    this.tutStep4Timer = 0;
    this.tutFinishTimer = 0;

    // Beat turn sync
    this.lastPlayerBeat = -999;
    this.lastEnemyBeat = -1;
    this.lastStumbleTime = -999;

    // Animation & visual juice
    this.time = 0;
    this.lastFrame = performance.now();
    this.shake = 0;
    this.hitStop = 0;
    this.floorFlash = 0;
    this.damageFlash = 0;
    this.encoreFlash = 0;
    this.judgeLabel = null; // { text, color, t, early }
    this.playerAnim = { fx: 0, fy: 0, t: 1, bumpX: 0, bumpY: 0 };
    this.enemyAnims = {}; // id -> { fx, fy, t, bumpX, bumpY }
    this.particles = [];
    this.beams = [];      // { tiles, color, t }
    this.ringBursts = []; // { x, y, r, maxR, color, t }
    this.floatTexts = []; // { x, y, text, color, t }
    this.announceTimer = 0;
    this.titleGrooveStarted = false;

    // Auto-calibration state
    this.cal = { active: false, t0: 0, spb: 60 / 108, nextBeat: 0, timer: null, deltas: [] };

    this._cacheDom();
    this._bindEvents();
    this._syncSettingsUI();
    this._updateTitleRecords();
    this._resize();
    this._loop(performance.now());
  }

  EncoreGame.prototype._cacheDom = function () {
    var g = function (id) { return document.getElementById(id); };
    this.el = {
      hud: g('hud'),
      floorNum: g('hud-floor-num'),
      floorName: g('hud-floor-name'),
      bpm: g('hud-bpm'),
      layers: g('hud-layers'),
      bossBar: g('hud-boss-bar'),
      bossFill: g('hud-boss-fill'),
      bossHp: g('hud-boss-hp'),
      mods: g('hud-mods'),
      streak: g('hud-streak'),
      mult: g('hud-mult'),
      restoreFill: g('hud-restore-fill'),
      score: g('hud-score'),
      btnHudTut: g('btn-hud-tutorial'),
      btnHudSet: g('btn-hud-settings'),
      btnHudMute: g('btn-hud-mute'),
      btnHudPause: g('btn-hud-pause'),
      tutBanner: g('tut-banner'),
      tutTag: g('tut-step-tag'),
      tutTitle: g('tut-title'),
      tutBody: g('tut-body'),
      tutProg: g('tut-progress'),
      btnTutSkip: g('btn-tut-skip'),
      announce: g('announce'),
      scrTitle: g('screen-title'),
      btnPlay: g('btn-play'),
      btnTut: g('btn-tutorial'),
      btnEndless: g('btn-endless'),
      btnSet: g('btn-settings'),
      recRow: g('title-records'),
      recBest: g('rec-best'),
      recFloor: g('rec-floor'),
      scrMod: g('screen-mod'),
      modEye: g('mod-eyebrow'),
      modSub: g('mod-sub'),
      modCards: g('mod-cards'),
      scrPause: g('screen-pause'),
      btnResume: g('btn-resume'),
      btnPauseSet: g('btn-pause-settings'),
      btnPauseTut: g('btn-pause-tutorial'),
      btnPauseRestart: g('btn-pause-restart'),
      btnPauseTitle: g('btn-pause-title'),
      scrSet: g('screen-settings'),
      btnSetClose: g('btn-settings-close'),
      btnSetDone: g('btn-settings-done'),
      valVol: g('val-volume'),
      inpVol: g('inp-volume'),
      inpRelaxed: g('inp-relaxed'),
      inpReduced: g('inp-reduced'),
      valOffset: g('val-offset'),
      inpOffset: g('inp-offset'),
      btnCalReset: g('btn-cal-reset'),
      calStatus: g('cal-status'),
      btnCalStart: g('btn-cal-start'),
      btnCalTap: g('btn-cal-tap'),
      calDots: g('cal-dots'),
      scrGo: g('screen-gameover'),
      goSub: g('go-sub'),
      goStats: g('go-stats'),
      btnGoRetry: g('btn-go-retry'),
      btnGoTitle: g('btn-go-title'),
      scrVic: g('screen-victory'),
      vicStats: g('vic-stats'),
      btnVicEndless: g('btn-vic-endless'),
      btnVicReplay: g('btn-vic-replay'),
      btnVicTitle: g('btn-vic-title')
    };
  };

  EncoreGame.prototype._bindEvents = function () {
    var self = this;
    window.addEventListener('resize', function () { self._resize(); });

    // Start subtle demo groove on title screen after first click anywhere
    document.addEventListener('pointerdown', function () {
      if (self.mode === 'title' && !self.titleGrooveStarted) {
        self.titleGrooveStarted = true;
        self.music.start(104, 1, 3, 0.12);
      }
    });

    window.addEventListener('keydown', function (e) {
      var k = e.key;
      var low = k.toLowerCase();

      if (self.cal.active) {
        if (k === ' ' || k === 'Enter') { e.preventDefault(); self._calTap(); }
        else if (k === 'Escape') { e.preventDefault(); self._calStop(); }
        return;
      }

      if (low === 'm' && self.el.scrSet.classList.contains('hidden')) {
        self._toggleMute();
        return;
      }

      if (k === 'Escape' || low === 'p') {
        if (!self.el.scrSet.classList.contains('hidden')) {
          self._closeSettings();
        } else if (self.mode === 'play' || self.mode === 'tutorial') {
          self._pauseGame();
        } else if (self.mode === 'pause') {
          self._resumeGame();
        }
        return;
      }

      if (self.mode !== 'play' && self.mode !== 'tutorial') return;

      var dx = 0, dy = 0;
      if (low === 'w' || k === 'ArrowUp') dy = -1;
      else if (low === 's' || k === 'ArrowDown') dy = 1;
      else if (low === 'a' || k === 'ArrowLeft') dx = -1;
      else if (low === 'd' || k === 'ArrowRight') dx = 1;

      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        if (!e.repeat) self._onMoveInput(dx, dy);
      }
    });

    // Title buttons
    this.el.btnPlay.addEventListener('click', function () {
      self.music.init();
      if (!self.save.tutorialDone) self.startTutorial();
      else self.startNewRun(false);
    });
    this.el.btnTut.addEventListener('click', function () { self.music.init(); self.startTutorial(); });
    this.el.btnEndless.addEventListener('click', function () { self.music.init(); self.startNewRun(true); });
    this.el.btnSet.addEventListener('click', function () { self.music.init(); self._openSettings(); });

    // HUD buttons
    this.el.btnHudTut.addEventListener('click', function () { self.startTutorial(); });
    this.el.btnHudSet.addEventListener('click', function () { self._openSettings(); });
    this.el.btnHudMute.addEventListener('click', function () { self._toggleMute(); });
    this.el.btnHudPause.addEventListener('click', function () { self._pauseGame(); });
    this.el.btnTutSkip.addEventListener('click', function () {
      self.save.tutorialDone = true;
      writeSave(self.save);
      self.startNewRun(false);
    });

    // Pause buttons
    this.el.btnResume.addEventListener('click', function () { self._resumeGame(); });
    this.el.btnPauseSet.addEventListener('click', function () { self._openSettings(); });
    this.el.btnPauseTut.addEventListener('click', function () { self.startTutorial(); });
    this.el.btnPauseRestart.addEventListener('click', function () { self.startNewRun(self.endlessRun); });
    this.el.btnPauseTitle.addEventListener('click', function () { self.goTitle(); });

    // Settings buttons
    this.el.btnSetClose.addEventListener('click', function () { self._closeSettings(); });
    this.el.btnSetDone.addEventListener('click', function () { self._closeSettings(); });
    this.el.inpVol.addEventListener('input', function () {
      self.save.volume = parseInt(self.el.inpVol.value, 10);
      self.el.valVol.textContent = self.save.volume + '%';
      self.music.setVolume(self.save.volume / 100, self.save.muted);
      writeSave(self.save);
    });
    this.el.inpRelaxed.addEventListener('change', function () {
      self.save.relaxed = self.el.inpRelaxed.checked;
      writeSave(self.save);
    });
    this.el.inpReduced.addEventListener('change', function () {
      self.save.reducedMotion = self.el.inpReduced.checked;
      writeSave(self.save);
    });
    this.el.inpOffset.addEventListener('input', function () {
      self.save.offsetMs = parseInt(self.el.inpOffset.value, 10);
      self.el.valOffset.textContent = (self.save.offsetMs > 0 ? '+' : '') + self.save.offsetMs + ' ms';
      writeSave(self.save);
    });
    this.el.btnCalReset.addEventListener('click', function () {
      self.save.offsetMs = 0;
      self._syncSettingsUI();
      writeSave(self.save);
    });
    this.el.btnCalStart.addEventListener('click', function () {
      if (self.cal.active) self._calStop();
      else self._calStart();
    });
    this.el.btnCalTap.addEventListener('click', function () { self._calTap(); });

    // Game Over & Victory buttons
    this.el.btnGoRetry.addEventListener('click', function () { self.startNewRun(self.endlessRun); });
    this.el.btnGoTitle.addEventListener('click', function () { self.goTitle(); });
    this.el.btnVicEndless.addEventListener('click', function () { self._enterEndlessFromVictory(); });
    this.el.btnVicReplay.addEventListener('click', function () { self.startNewRun(false); });
    this.el.btnVicTitle.addEventListener('click', function () { self.goTitle(); });
  };

  EncoreGame.prototype._resize = function () {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    this.canvas.width = Math.round(this.vw * this.dpr);
    this.canvas.height = Math.round(this.vh * this.dpr);
  };

  EncoreGame.prototype._syncSettingsUI = function () {
    this.el.inpVol.value = this.save.volume;
    this.el.valVol.textContent = this.save.volume + '%';
    this.el.inpRelaxed.checked = !!this.save.relaxed;
    this.el.inpReduced.checked = !!this.save.reducedMotion;
    this.el.inpOffset.value = this.save.offsetMs;
    this.el.valOffset.textContent = (this.save.offsetMs > 0 ? '+' : '') + this.save.offsetMs + ' ms';
    this.el.btnHudMute.classList.toggle('muted', !!this.save.muted);
    this.el.btnHudMute.textContent = this.save.muted ? '✕' : '♪';
  };

  EncoreGame.prototype._toggleMute = function () {
    this.save.muted = !this.save.muted;
    this.music.setVolume(this.save.volume / 100, this.save.muted);
    this._syncSettingsUI();
    writeSave(this.save);
  };

  EncoreGame.prototype._hideAllScreens = function () {
    this.el.scrTitle.classList.add('hidden');
    this.el.scrMod.classList.add('hidden');
    this.el.scrPause.classList.add('hidden');
    this.el.scrSet.classList.add('hidden');
    this.el.scrGo.classList.add('hidden');
    this.el.scrVic.classList.add('hidden');
  };

  EncoreGame.prototype._updateTitleRecords = function () {
    this.el.btnEndless.classList.toggle('hidden', !this.save.endlessUnlocked);
    if (this.save.bestScore > 0) {
      this.el.recRow.classList.remove('hidden');
      this.el.recBest.textContent = String(this.save.bestScore);
      this.el.recFloor.textContent = this.save.bestFloor > C.FLOORS.length
        ? 'Endless ' + (this.save.bestFloor - C.FLOORS.length)
        : (this.save.bestFloor === C.FLOORS.length ? 'The Silence' : 'Floor ' + this.save.bestFloor);
    }
  };

  // =========================================================================
  // CALIBRATION TOOL (8-BEAT TAP)
  // =========================================================================
  EncoreGame.prototype._calStart = function () {
    this._calStop();
    this.music.init();
    if (this.music.playing) this.music.stop();
    var c = this.cal;
    c.active = true;
    c.spb = 60 / 108;
    c.t0 = this.music.now() + 0.45;
    c.nextBeat = 0;
    c.deltas = [];
    this.el.btnCalStart.textContent = 'Stop';
    this.el.btnCalTap.classList.remove('hidden');
    this.el.calDots.classList.remove('hidden');
    this.el.calStatus.textContent = 'Listen for 2 kicks, then tap Space or TAP on each kick (0/8)';
    var dots = this.el.calDots.children;
    for (var i = 0; i < dots.length; i++) dots[i].classList.remove('done');

    var self = this;
    c.timer = setInterval(function () {
      if (!c.active || !self.music.ctx) return;
      var ahead = self.music.now() + 0.14;
      while (c.t0 + c.nextBeat * c.spb < ahead) {
        self.music.sfxCalTick(c.t0 + c.nextBeat * c.spb);
        c.nextBeat++;
      }
    }, 25);
  };

  EncoreGame.prototype._calTap = function () {
    var c = this.cal;
    if (!c.active) return;
    var now = this.music.now();
    var n = Math.round((now - c.t0) / c.spb);
    if (n < 0) return;
    var deltaMs = (now - (c.t0 + n * c.spb)) * 1000;
    if (Math.abs(deltaMs) > 260) return;
    c.deltas.push(deltaMs);
    var dots = this.el.calDots.children;
    for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('done', i < c.deltas.length);
    this.el.calStatus.textContent = 'Captured ' + c.deltas.length + ' / 8 beats (' + Math.round(deltaMs) + 'ms)';
    if (c.deltas.length >= 8) {
      c.deltas.sort(function (a, b) { return a - b; });
      // Trimmed mean (drop 1 lowest & 1 highest)
      var sum = 0;
      for (var k = 1; k < 7; k++) sum += c.deltas[k];
      var avg = Math.round((sum / 6) / 5) * 5;
      avg = Math.max(-150, Math.min(150, avg));
      this.save.offsetMs = avg;
      writeSave(this.save);
      this._syncSettingsUI();
      this.el.calStatus.textContent = 'Calibrated! Offset set to ' + (avg > 0 ? '+' : '') + avg + ' ms.';
      this._calStop(true);
    }
  };

  EncoreGame.prototype._calStop = function (keepMsg) {
    if (this.cal.timer) { clearInterval(this.cal.timer); this.cal.timer = null; }
    this.cal.active = false;
    this.el.btnCalStart.textContent = 'Start Metronome';
    this.el.btnCalTap.classList.add('hidden');
    if (!keepMsg) {
      this.el.calDots.classList.add('hidden');
      this.el.calStatus.textContent = 'Press Start, then tap Space or click Tap on every kick.';
    }
  };

  // =========================================================================
  // GAME FLOW: TITLE, TUTORIAL, FLOORS, MODS, PAUSE, ENDINGS
  // =========================================================================
  EncoreGame.prototype.goTitle = function () {
    this._calStop();
    this._hideAllScreens();
    this.el.hud.classList.add('hidden');
    this.el.tutBanner.classList.add('hidden');
    this.el.scrTitle.classList.remove('hidden');
    this.mode = 'title';
    this._updateTitleRecords();
    if (this.titleGrooveStarted) this.music.start(104, 1, 3, 0.15);
    else this.music.stop();
  };

  EncoreGame.prototype._openSettings = function () {
    if (this.mode === 'play' || this.mode === 'tutorial') {
      this.prevModeForSettings = this.mode;
      this.music.stop();
      this.mode = 'pause';
    } else if (this.mode !== 'pause') {
      this.prevModeForSettings = this.mode;
    }
    this._hideAllScreens();
    this.el.scrSet.classList.remove('hidden');
  };

  EncoreGame.prototype._closeSettings = function () {
    this._calStop();
    this.el.scrSet.classList.add('hidden');
    if (this.prevModeForSettings === 'title') {
      this.goTitle();
    } else if (this.prevModeForSettings === 'play' || this.prevModeForSettings === 'tutorial') {
      this._resumeGame();
    } else {
      this.el.scrPause.classList.remove('hidden');
    }
  };

  EncoreGame.prototype._pauseGame = function () {
    if (this.mode !== 'play' && this.mode !== 'tutorial') return;
    this.prevModeForSettings = this.mode;
    this.mode = 'pause';
    this.music.stop();
    this._hideAllScreens();
    this.el.scrPause.classList.remove('hidden');
  };

  EncoreGame.prototype._resumeGame = function () {
    var target = this.prevModeForSettings === 'tutorial' ? 'tutorial' : 'play';
    this._hideAllScreens();
    this.mode = target;
    this.lastPlayerBeat = -999;
    this.lastEnemyBeat = -1;
    this.music.start(this.world.bpm, this.world.def.song || 1, this.run.layers, 0.35);
    this.canvas.focus();
  };

  EncoreGame.prototype.startTutorial = function () {
    this._calStop();
    this._hideAllScreens();
    this.mode = 'tutorial';
    this.endlessRun = false;
    this.mods = {};
    this.floorShield = false;
    this.tut = C.createTutorial();
    this.tutStep4Timer = 0;
    this.tutFinishTimer = 0;
    this.run = C.createRun({ layers: 1, threshold: C.TUTORIAL_RESTORE });
    this.world = C.tutorialWorld();
    this._resetVisualsForFloor();
    this.el.hud.classList.remove('hidden');
    this.el.tutBanner.classList.remove('hidden');
    this._updateTutBanner();
    this._updateHud();
    this.music.start(this.world.bpm, 1, 1, 0.35);
    this.canvas.focus();
  };

  EncoreGame.prototype.startNewRun = function (endlessStart) {
    this._calStop();
    this._hideAllScreens();
    this.el.tutBanner.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    this.mode = 'play';
    this.endlessRun = !!endlessStart;
    this.runSeed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    this.mods = {};
    this.run = C.createRun({ layers: C.START_LAYERS, threshold: C.RESTORE_STREAK });
    var startFi = this.endlessRun ? C.FLOORS.length : 0;
    this._loadFloor(startFi);
  };

  EncoreGame.prototype._enterEndlessFromVictory = function () {
    this._hideAllScreens();
    this.el.hud.classList.remove('hidden');
    this.mode = 'play';
    this.endlessRun = true;
    this._loadFloor(C.FLOORS.length);
  };

  EncoreGame.prototype._loadFloor = function (fi) {
    var opts = {
      archerFuse: this.mods.fuse ? 2 : 1,
      crystal: !!this.mods.crystal
    };
    if (this.mods.opening) {
      this.run.layers = Math.max(this.run.layers, 4);
      delete this.mods.opening;
    }
    this.run.threshold = this.mods.wind ? 12 : C.RESTORE_STREAK;
    this.floorShield = !!this.mods.soft;

    this.world = C.createWorld(fi, this.runSeed, opts);
    this._resetVisualsForFloor();
    this._updateHud();
    this._showAnnounce((this.world.def.boss ? 'BOSS · ' : 'FLOOR ' + (fi + 1) + ' · ') + this.world.def.name);
    this.music.start(this.world.bpm, this.world.def.song || 1, this.run.layers, 0.42);
    this.canvas.focus();
  };

  EncoreGame.prototype._resetVisualsForFloor = function () {
    this.lastPlayerBeat = -999;
    this.lastEnemyBeat = -1;
    this.particles = [];
    this.beams = [];
    this.ringBursts = [];
    this.floatTexts = [];
    this.enemyAnims = {};
    this.playerAnim = { fx: this.world.player.x, fy: this.world.player.y, t: 1, bumpX: 0, bumpY: 0 };
    this.judgeLabel = null;
  };

  EncoreGame.prototype._showModChoice = function (nextFi) {
    this.mode = 'mod';
    this.music.stop();
    this._hideAllScreens();
    var offers = C.offerMods(C.RNG(C.hash(this.runSeed, nextFi * 31)), this.mods);
    this.el.modEye.textContent = 'FLOOR ' + nextFi + ' CLEARED';
    var nextDef = C.floorDef(nextFi, this.runSeed);
    this.el.modSub.textContent = 'Next: ' + nextDef.name + ' (' + nextDef.bpm + ' BPM). Pick one arrangement:';
    this.el.modCards.innerHTML = '';
    var self = this;
    offers.forEach(function (m) {
      var btn = document.createElement('button');
      btn.className = 'mod-choice';
      btn.innerHTML = '<strong>' + m.name + '</strong><p>' + m.desc + '</p>';
      btn.addEventListener('click', function () {
        self.mods[m.id] = true;
        self._hideAllScreens();
        self.mode = 'play';
        self._loadFloor(nextFi);
      });
      self.el.modCards.appendChild(btn);
    });
    this.el.scrMod.classList.remove('hidden');
  };

  EncoreGame.prototype._triggerGameOver = function () {
    this.mode = 'gameover';
    this.music.stopToSilence();
    this._persistRecords();
    this._hideAllScreens();
    this.el.tutBanner.classList.add('hidden');
    var fname = this.world ? this.world.def.name : 'Floor 1';
    this.el.goSub.textContent = 'Silenced in ' + fname + ' (' + (this.world ? this.world.bpm : 104) + ' BPM).';
    this._fillStats(this.el.goStats);
    this.el.scrGo.classList.remove('hidden');
  };

  EncoreGame.prototype._triggerVictory = function () {
    this.mode = 'victory';
    this.run.score += C.scoreFor('boss', this.run.streak, this.world.bpm);
    this.run.floors++;
    this.save.endlessUnlocked = true;
    this._persistRecords();
    // Bring all 5 layers triumphantly back!
    this.run.layers = C.MAX_LAYERS;
    this.music.setLayersImmediate(C.MAX_LAYERS);
    this.music.sfxVictory();
    this._hideAllScreens();
    this._fillStats(this.el.vicStats);
    this.el.scrVic.classList.remove('hidden');
  };

  EncoreGame.prototype._persistRecords = function () {
    if (this.mode === 'tutorial') return;
    if (this.run.score > this.save.bestScore) this.save.bestScore = this.run.score;
    var reached = (this.world ? this.world.fi + 1 : 1);
    if (reached > this.save.bestFloor) this.save.bestFloor = reached;
    writeSave(this.save);
  };

  EncoreGame.prototype._fillStats = function (container) {
    var total = this.run.onBeat + this.run.stumbles;
    var acc = total > 0 ? Math.round((this.run.onBeat / total) * 100) : 100;
    var items = [
      [this.run.score, 'Score'],
      [acc + '%', 'On-Beat'],
      [this.run.bestStreak, 'Best Streak'],
      [this.run.kills, 'Defeated'],
      [this.run.perfect, 'Perfects'],
      [this.save.bestScore, 'All-Time Best']
    ];
    container.innerHTML = items.map(function (it) {
      return '<div class="stat-cell"><strong>' + it[0] + '</strong><span>' + it[1] + '</span></div>';
    }).join('');
  };

  EncoreGame.prototype._showAnnounce = function (text) {
    this.el.announce.textContent = text;
    this.el.announce.classList.remove('hidden');
    this.announceTimer = 1.65;
  };

  EncoreGame.prototype._updateHud = function () {
    if (!this.world) return;
    var w = this.world;
    this.el.floorNum.textContent = w.tutorial ? 'SC' : (w.def.boss ? 'BOSS' : 'F' + (w.fi + 1));
    this.el.floorName.textContent = w.def.name;
    this.el.bpm.textContent = w.bpm + ' BPM';

    // Layer equalizer bars
    var bars = this.el.layers.children;
    for (var i = 0; i < bars.length; i++) {
      bars[i].classList.toggle('on', i < this.run.layers);
    }

    // Boss bar vs modifiers
    if (w.boss && !w.boss.dead) {
      this.el.bossBar.classList.remove('hidden');
      this.el.bossFill.style.width = Math.max(0, (w.boss.hp / w.boss.maxHp) * 100) + '%';
      this.el.bossHp.textContent = w.boss.hp + '/' + w.boss.maxHp;
    } else {
      this.el.bossBar.classList.add('hidden');
    }

    var modKeys = Object.keys(this.mods);
    this.el.mods.innerHTML = modKeys.map(function (id) {
      var m = C.MODS.find(function (x) { return x.id === id; });
      return m ? '<span class="mod-tag">' + m.name + '</span>' : '';
    }).join('');

    this.el.streak.textContent = String(this.run.streak);
    this.el.mult.textContent = '×' + C.multiplier(this.run.streak);
    var pct = this.run.layers >= C.MAX_LAYERS ? 100 : Math.min(100, (this.run.progress / this.run.threshold) * 100);
    this.el.restoreFill.style.width = pct + '%';
    this.el.score.textContent = String(this.run.score);
  };

  EncoreGame.prototype._updateTutBanner = function () {
    if (!this.tut) return;
    var step = this.tut.step;
    var info = C.TUTORIAL_TEXT[step] || C.TUTORIAL_TEXT[5];
    this.el.tutTag.textContent = 'SOUNDCHECK ' + Math.min(step, 5) + ' / 5';
    this.el.tutTitle.textContent = info.title;
    if (step === 4 && this.tut.sub === 1) {
      this.el.tutBody.textContent = 'Hats cut out! Chain 6 on-beat moves in a row to restore it → ENCORE!';
    } else {
      this.el.tutBody.textContent = info.body;
    }
    var prog = '';
    if (step === 1) prog = this.tut.count + ' / 4';
    else if (step === 2) prog = '0 / 1';
    else if (step === 3) prog = 'DODGE';
    else if (step === 4) prog = this.tut.sub === 1 ? (this.run.progress + ' / ' + this.run.threshold) : 'HOLD…';
    else prog = '✓';
    this.el.tutProg.textContent = prog;
  };

  // =========================================================================
  // BEAT-SYNCHRONIZED PLAYER & ENEMY RESOLUTION
  // =========================================================================
  EncoreGame.prototype._onMoveInput = function (dx, dy) {
    if (!this.world || !this.music.playing) return;
    var now = this.music.now();
    var j = C.judge(now, this.music.t0, this.music.spb, this.save.offsetMs, this.save.relaxed);
    if (j.beat < 0) return;

    if (j.grade === 'miss') {
      if (now - this.lastStumbleTime < 0.16) return;
      this.lastStumbleTime = now;
      C.registerStumble(this.run);
      this.music.sfxStumble();
      this.judgeLabel = { text: 'STUMBLE', color: '#ff3b6b', t: 0.45, early: j.early };
      this.playerAnim.bumpX = dx * 0.2;
      this.playerAnim.bumpY = dy * 0.2;
      if (this.mode === 'tutorial') {
        C.tutorialEvent(this.tut, 'stumble');
        this._updateTutBanner();
      }
      this._updateHud();
      return;
    }

    // One action per beat
    if (j.beat <= this.lastPlayerBeat) return;
    this.lastPlayerBeat = j.beat;

    var ev = C.playerTurn(this.world, dx, dy);
    var killed = false;
    var exited = false;
    var bossWon = false;

    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.type === 'move') {
        this.playerAnim = { fx: e.fx, fy: e.fy, t: 0, bumpX: 0, bumpY: 0 };
        this.music.sfxStep(j.grade === 'perfect');
        if (this.mode === 'play') this.run.score += C.scoreFor('move', this.run.streak, this.world.bpm, j.grade);
      } else if (e.type === 'bump') {
        this.playerAnim.bumpX = e.dx * 0.28;
        this.playerAnim.bumpY = e.dy * 0.28;
        this.music.sfxStep(false);
      } else if (e.type === 'attack') {
        this.playerAnim.bumpX = e.dx * 0.36;
        this.playerAnim.bumpY = e.dy * 0.36;
        this.music.sfxAttack();
        this._spawnSparks(e.x, e.y, '#fbbf24', 10);
        this.hitStop = this.save.reducedMotion ? 0 : 0.032;
      } else if (e.type === 'knockback') {
        this.enemyAnims[e.enemy.id] = { fx: e.fx, fy: e.fy, t: 0 };
      } else if (e.type === 'kill') {
        killed = true;
        this.run.kills++;
        if (!e.silent) {
          this.music.sfxKill(this.run.streak);
          this._spawnSparks(e.x, e.y, '#a3e635', 18);
          this._spawnRing(e.x, e.y, 1.3, '#a3e635');
          if (this.mode === 'play') {
            var pts = C.scoreFor('kill', this.run.streak, this.world.bpm);
            this.run.score += pts;
            this._floatText(e.x, e.y, '+' + pts, '#a3e635');
          }
        }
      } else if (e.type === 'pickup') {
        this.music.sfxPickup(e.kind);
        if (e.kind === 'crystal') {
          var rest = C.restoreLayer(this.run);
          if (rest >= 0) this._onLayerRestored(rest);
          this._floatText(e.x, e.y, '+LAYER', '#22d3ee');
        } else if (e.kind === 'key') {
          this._floatText(e.x, e.y, 'KEY', '#fbbf24');
        } else {
          var np = C.scoreFor('note', this.run.streak, this.world.bpm);
          this.run.score += np;
          this._floatText(e.x, e.y, '+' + np, '#22d3ee');
        }
        this._spawnSparks(e.x, e.y, '#22d3ee', 12);
      } else if (e.type === 'stairsOpen') {
        this.music.sfxStairsOpen();
        this._showAnnounce('STAIRS OPEN');
        if (this.world.stairs) this._spawnRing(this.world.stairs.x, this.world.stairs.y, 2.2, '#22d3ee');
      } else if (e.type === 'bossPhase') {
        this._showAnnounce('THE SILENCE · PHASE ' + e.phase);
        this.shake = this.save.reducedMotion ? 0 : 10;
      } else if (e.type === 'bossDefeated') {
        bossWon = true;
      } else if (e.type === 'exit') {
        exited = true;
      }
    }

    // Streak & layer restoration
    var bonus = (killed && this.mods.echo) ? 1 : 0;
    var restored = C.registerOnBeat(this.run, j.grade, bonus);
    this.judgeLabel = {
      text: j.grade === 'perfect' ? 'PERFECT' : 'GOOD',
      color: j.grade === 'perfect' ? '#a3e635' : '#22d3ee',
      t: 0.42,
      early: j.early
    };

    if (restored >= 0) {
      this._onLayerRestored(restored);
      if (this.mode === 'tutorial') this._advanceTutorial('restore');
    }

    if (this.mode === 'tutorial') {
      this._advanceTutorial('onbeat');
      if (killed) {
        if (this.tut.step === 3) this._advanceTutorial('dodge');
        else this._advanceTutorial('kill');
      }
    }

    if (bossWon) { this._updateHud(); this._triggerVictory(); return; }

    if (exited) {
      this.run.floors++;
      this.run.score += C.scoreFor('floor', this.run.streak, this.world.bpm, this.world.fi + 1);
      this._persistRecords();
      this._updateHud();
      this._showModChoice(this.world.fi + 1);
      return;
    }

    // Execute enemy beat right after player acts on beat j.beat
    if (j.beat > this.lastEnemyBeat) {
      this._runEnemyBeat(j.beat);
    }

    this._updateHud();
  };

  EncoreGame.prototype._onLayerRestored = function (idx) {
    this.music.restoreLayerAudio(idx);
    this.music.sfxEncore();
    this.encoreFlash = 1.0;
    var name = C.LAYER_NAMES[idx] || 'LAYER';
    this._showAnnounce('ENCORE! +' + name.toUpperCase());
    this._spawnRing(this.world.player.x, this.world.player.y, 2.8, LAYER_COLORS[idx]);
    this._spawnSparks(this.world.player.x, this.world.player.y, LAYER_COLORS[idx], 22);
  };

  EncoreGame.prototype._runEnemyBeat = function (beatIndex) {
    this.lastEnemyBeat = beatIndex;
    if (!this.world) return;
    var ev = C.enemyTurn(this.world);

    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.type === 'enemyMove') {
        this.enemyAnims[e.enemy.id] = { fx: e.fx, fy: e.fy, t: 0 };
      } else if (e.type === 'enemyAttack' || e.type === 'enemyBump') {
        this.enemyAnims[e.enemy.id] = { fx: e.enemy.x, fy: e.enemy.y, t: 1, bumpX: e.dx * 0.35, bumpY: e.dy * 0.35 };
      } else if (e.type === 'archerFire') {
        this.music.sfxArcherFire();
        this.beams.push({ tiles: e.tiles, color: '#ff3b6b', t: 0.32 });
        if (this.mode === 'tutorial' && this.tut.step === 3) {
          if (!e.hit) {
            // Clear tutorial archer and advance!
            e.enemy.dead = true;
            this.world.enemies = [];
            this._spawnSparks(e.enemy.x, e.enemy.y, '#22d3ee', 16);
            this._advanceTutorial('dodge');
          } else {
            this._floatText(this.world.player.x, this.world.player.y, 'STEP OUT!', '#ff3b6b');
            this._advanceTutorial('hit');
          }
        }
      } else if (e.type === 'bossBlast') {
        this.music.sfxBossBlast();
        this.beams.push({ tiles: e.tiles, color: '#ff3b6b', t: 0.38 });
        this.shake = this.save.reducedMotion ? 0 : Math.max(this.shake, 7);
      } else if (e.type === 'bossTeleport') {
        this._spawnRing(e.enemy.x + 0.5, e.enemy.y + 0.5, 2.0, '#a855f7');
      } else if (e.type === 'summon') {
        var self = this;
        e.enemies.forEach(function (m) { self._spawnRing(m.x, m.y, 1.2, '#ff3b6b'); });
      } else if (e.type === 'damage' && e.amount > 0) {
        this._applyPlayerHit(e.amount);
      }
    }

    // Tutorial Step 4 scripted silence pulse
    if (this.mode === 'tutorial' && this.tut.step === 4 && this.tut.sub === 0) {
      this.tutStep4Timer++;
      if (this.tutStep4Timer >= 2) {
        this._applyPlayerHit(1, true);
        this._advanceTutorial('hit');
      }
    }
  };

  EncoreGame.prototype._applyPlayerHit = function (amount, isTutorialScripted) {
    if (!isTutorialScripted && this.floorShield) {
      this.floorShield = false;
      this._floatText(this.world.player.x, this.world.player.y, 'SHIELDED', '#a855f7');
      this._spawnRing(this.world.player.x, this.world.player.y, 1.8, '#a855f7');
      this.music.sfxAttack();
      return;
    }
    var res = C.applyDamage(this.run, amount);
    this.damageFlash = 1.0;
    this.shake = this.save.reducedMotion ? 0 : 12;
    this.hitStop = this.save.reducedMotion ? 0 : 0.05;
    this.music.sfxLayerLost();

    for (var i = 0; i < res.lost.length; i++) {
      var idx = res.lost[i];
      this.music.silenceLayer(idx);
      this._spawnSparks(this.world.player.x, this.world.player.y, LAYER_COLORS[idx], 26);
      this._floatText(this.world.player.x, this.world.player.y, '-' + C.LAYER_NAMES[idx].toUpperCase(), LAYER_COLORS[idx]);
    }
    this._updateHud();
    if (res.dead && !isTutorialScripted) {
      this._triggerGameOver();
    }
  };

  EncoreGame.prototype._advanceTutorial = function (type) {
    var advanced = C.tutorialEvent(this.tut, type);
    if (advanced) {
      var s = this.tut.step;
      if (s === 2) {
        this.run.layers = 2;
        this.music.restoreLayerAudio(1);
        this.music.sfxEncore();
        C.tutorialSpawn(this.world, 2);
      } else if (s === 3) {
        this.run.layers = 3;
        this.music.restoreLayerAudio(2);
        this.music.sfxEncore();
        C.tutorialSpawn(this.world, 3);
      } else if (s === 4) {
        this.run.layers = 3;
        this.run.progress = 0;
        this.run.threshold = C.TUTORIAL_RESTORE;
        this.tutStep4Timer = 0;
      } else if (s === 5) {
        this.run.layers = 5;
        this.music.restoreLayerAudio(3);
        this.music.restoreLayerAudio(4);
        this._showAnnounce('SOUNDCHECK COMPLETE!');
        this.tutFinishTimer = 2.0;
        this.save.tutorialDone = true;
        writeSave(this.save);
      }
    }
    this._updateTutBanner();
    this._updateHud();
  };

  // =========================================================================
  // PARTICLE & VISUAL HELPERS
  // =========================================================================
  EncoreGame.prototype._spawnSparks = function (gx, gy, color, n) {
    var count = this.save.reducedMotion ? Math.ceil(n * 0.35) : n;
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 1.6 + Math.random() * 4.5;
      this.particles.push({ x: gx + 0.5, y: gy + 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2 + Math.random() * 3, color: color, life: 0.45 + Math.random() * 0.35, max: 0.8 });
    }
  };
  EncoreGame.prototype._spawnRing = function (gx, gy, maxR, color) {
    this.ringBursts.push({ x: gx + 0.5, y: gy + 0.5, r: 0.25, maxR: maxR, color: color, t: 0.48, max: 0.48 });
  };
  EncoreGame.prototype._floatText = function (gx, gy, text, color) {
    this.floatTexts.push({ x: gx + 0.5, y: gy + 0.1, text: text, color: color, t: 0.85, max: 0.85 });
  };

  // =========================================================================
  // UPDATE & RENDER LOOP
  // =========================================================================
  EncoreGame.prototype._update = function (dt) {
    this.time += dt;
    if (this.hitStop > 0) { this.hitStop = Math.max(0, this.hitStop - dt); return; }

    this.shake *= Math.pow(0.0008, dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.8);
    this.encoreFlash = Math.max(0, this.encoreFlash - dt * 1.9);

    if (this.announceTimer > 0) {
      this.announceTimer -= dt;
      if (this.announceTimer <= 0) this.el.announce.classList.add('hidden');
    }
    if (this.judgeLabel) {
      this.judgeLabel.t -= dt;
      if (this.judgeLabel.t <= 0) this.judgeLabel = null;
    }

    // Smooth hop interpolations
    if (this.playerAnim.t < 1) this.playerAnim.t = Math.min(1, this.playerAnim.t + dt * 8.5);
    this.playerAnim.bumpX *= Math.pow(0.001, dt);
    this.playerAnim.bumpY *= Math.pow(0.001, dt);
    for (var id in this.enemyAnims) {
      var a = this.enemyAnims[id];
      if (a.t < 1) a.t = Math.min(1, a.t + dt * 8.0);
      if (a.bumpX) a.bumpX *= Math.pow(0.001, dt);
      if (a.bumpY) a.bumpY *= Math.pow(0.001, dt);
    }

    // Particles / beams / rings / floaters
    var i;
    for (i = this.particles.length - 1; i >= 0; i--) {
      var pt = this.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.18, dt); pt.vy *= Math.pow(0.18, dt);
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].t -= dt;
      if (this.beams[i].t <= 0) this.beams.splice(i, 1);
    }
    for (i = this.ringBursts.length - 1; i >= 0; i--) {
      var rb = this.ringBursts[i];
      rb.t -= dt;
      rb.r = rb.maxR * (1 - Math.max(0, rb.t / rb.max));
      if (rb.t <= 0) this.ringBursts.splice(i, 1);
    }
    for (i = this.floatTexts.length - 1; i >= 0; i--) {
      var ft = this.floatTexts[i];
      ft.y -= dt * 0.9; ft.t -= dt;
      if (ft.t <= 0) this.floatTexts.splice(i, 1);
    }

    // Advance beat-driven enemies when the grace window closes
    if ((this.mode === 'play' || this.mode === 'tutorial') && this.music.playing && this.world) {
      var adjNow = this.music.now() - this.save.offsetMs / 1000;
      var win = C.windowFor(this.music.spb, this.save.relaxed);
      while (adjNow >= this.music.t0 + (this.lastEnemyBeat + 1) * this.music.spb + win) {
        this._runEnemyBeat(this.lastEnemyBeat + 1);
        if (this.mode !== 'play' && this.mode !== 'tutorial') break;
      }

      // Tutorial finish transition
      if (this.mode === 'tutorial' && this.tut && this.tut.step >= 5 && this.tutFinishTimer > 0) {
        this.tutFinishTimer -= dt;
        if (this.tutFinishTimer <= 0) {
          C.tutorialEvent(this.tut, 'finish');
          this.startNewRun(false);
        }
      }
    }
  };

  EncoreGame.prototype._render = function () {
    var ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Beat pulse energy derived from exact AudioContext beat clock
    var bf = this.music.playing ? this.music.beatFloat(this.save.offsetMs) : this.time * 1.7;
    var frac = ((bf % 1) + 1) % 1;
    var kickPulse = Math.exp(-frac * 6.0);
    var hatPulse = Math.exp(-(((bf * 2) % 1 + 1) % 1) * 9.0);
    var barIdx = Math.floor(Math.max(0, bf) / 4) % 4;

    // Background chord hue shift
    var hues = [245, 270, 215, 310];
    var hue = hues[barIdx];
    var bg = ctx.createRadialGradient(this.vw * 0.5, this.vh * 0.45, 40, this.vw * 0.5, this.vh * 0.5, Math.max(this.vw, this.vh) * 0.72);
    var bgBoost = this.save.reducedMotion ? 0 : kickPulse * 4;
    bg.addColorStop(0, 'hsl(' + hue + ', 42%, ' + (11 + bgBoost) + '%)');
    bg.addColorStop(1, '#060711');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.vw, this.vh);

    if (this.mode === 'title' || !this.world) {
      this._renderTitleVisualizer(ctx, bf, kickPulse, hatPulse);
      ctx.restore();
      return;
    }

    if (this.shake > 0.25 && !this.save.reducedMotion) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // Compute centered dungeon viewport leaving clean space for top HUD & bottom beat bar
    var topPad = this.mode === 'tutorial' ? 116 : 62;
    var botPad = 78;
    var availW = Math.max(200, this.vw - 36);
    var availH = Math.max(160, this.vh - topPad - botPad);
    var tile = Math.floor(Math.min(availW / C.W, availH / C.H));
    var boardW = tile * C.W;
    var boardH = tile * C.H;
    var ox = Math.floor((this.vw - boardW) * 0.5);
    var oy = Math.floor(topPad + (availH - boardH) * 0.5);

    this._renderBoard(ctx, ox, oy, tile, bf, kickPulse, hatPulse);
    this._renderBeatBar(ctx, bf, kickPulse);

    // Damage / Encore screen vignette flashes
    if (this.damageFlash > 0.01 && !this.save.reducedMotion) {
      ctx.strokeStyle = 'rgba(255, 59, 107, ' + (this.damageFlash * 0.75) + ')';
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, this.vw, this.vh);
    }
    if (this.encoreFlash > 0.01 && !this.save.reducedMotion) {
      ctx.strokeStyle = 'rgba(163, 230, 53, ' + (this.encoreFlash * 0.65) + ')';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, this.vw, this.vh);
    }

    // Pulse active HUD equalizer bar gently
    if (kickPulse > 0.72) {
      var bars = this.el.layers.children;
      for (var b = 0; b < bars.length; b++) bars[b].classList.toggle('pulse', b < this.run.layers);
    } else if (kickPulse < 0.3) {
      var bars2 = this.el.layers.children;
      for (var b2 = 0; b2 < bars2.length; b2++) bars2[b2].classList.remove('pulse');
    }

    ctx.restore();
  };

  EncoreGame.prototype._renderTitleVisualizer = function (ctx, bf, kickPulse, hatPulse) {
    var cx = this.vw * 0.5, cy = this.vh * 0.5;
    var baseR = Math.min(this.vw, this.vh) * 0.16;
    ctx.save();
    // Subtle perspective grid lines
    ctx.strokeStyle = 'rgba(34, 211, 238, ' + (0.04 + hatPulse * 0.04) + ')';
    ctx.lineWidth = 1;
    var step = 46;
    for (var x = 0; x < this.vw; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.vh); ctx.stroke();
    }
    for (var y = 0; y < this.vh; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.vw, y); ctx.stroke();
    }

    // 5 concentric orbiting instrument rings
    for (var l = 0; l < 5; l++) {
      var r = baseR + l * 46 + (l === 0 ? kickPulse * 14 : Math.sin(bf * (1 + l * 0.5) + l) * 6);
      ctx.strokeStyle = LAYER_COLORS[l];
      ctx.globalAlpha = 0.28 + (l === 0 ? kickPulse * 0.3 : 0.12);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting beat node
      var ang = bf * (0.45 + l * 0.14) * (l % 2 ? -1 : 1) + l * 1.2;
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = LAYER_COLORS[l];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  EncoreGame.prototype._renderBoard = function (ctx, ox, oy, tile, bf, kickPulse, hatPulse) {
    var w = this.world;
    var parity = Math.floor(Math.max(0, bf)) % 2;
    var layerCount = this.run.layers;
    var pulseAmt = this.save.reducedMotion ? 0 : kickPulse;

    // 1. Floor & Walls
    for (var y = 0; y < C.H; y++) {
      for (var x = 0; x < C.W; x++) {
        var px = ox + x * tile, py = oy + y * tile;
        if (w.tiles[C.ix(x, y)] === 1) {
          // Raised neon-trimmed dungeon wall
          ctx.fillStyle = '#14182e';
          ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
          ctx.fillStyle = '#1d2342';
          ctx.fillRect(px + 3, py + 3, tile - 6, tile * 0.72);
          ctx.strokeStyle = 'rgba(120, 150, 230, ' + (0.16 + (layerCount >= 3 ? hatPulse * 0.18 : 0)) + ')';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 2.5, py + 2.5, tile - 5, tile - 5);
        } else {
          // Breathing disco-dungeon checkerboard tiles
          var lit = ((x + y) % 2) === parity;
          var base = lit ? (13 + pulseAmt * (layerCount >= 4 ? 7 : 4)) : 9;
          var sat = layerCount >= 4 ? 38 : 26;
          ctx.fillStyle = 'hsl(238, ' + sat + '%, ' + base + '%)';
          ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
        }
      }
    }

    // 2. Telegraphs (enemy next-beat moves, archer laser warnings, boss blasts)
    var tels = C.telegraphs(w);
    for (var ti = 0; ti < tels.length; ti++) {
      var tl = tels[ti];
      var tx = ox + tl.x * tile, ty = oy + tl.y * tile;
      ctx.save();
      if (tl.kind === 'aim' || tl.kind === 'blast') {
        var alpha = tl.urgent ? (0.32 + kickPulse * 0.25) : 0.16;
        ctx.fillStyle = 'rgba(255, 59, 107, ' + alpha + ')';
        ctx.fillRect(tx + 2, ty + 2, tile - 4, tile - 4);
        ctx.strokeStyle = 'rgba(255, 59, 107, ' + (tl.urgent ? 0.9 : 0.45) + ')';
        ctx.lineWidth = tl.urgent ? 2 : 1;
        ctx.strokeRect(tx + 3, ty + 3, tile - 6, tile - 6);
      } else if (tl.kind === 'summon') {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tx + tile * 0.5, ty + tile * 0.5, tile * 0.32, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tl.kind === 'teleport') {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.75)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 3, ty + 3, tile * 2 - 6, tile * 2 - 6);
      } else if (tl.kind === 'move') {
        ctx.fillStyle = tl.dmg >= 2 ? 'rgba(255, 59, 107, 0.26)' : 'rgba(251, 191, 36, 0.16)';
        ctx.fillRect(tx + 4, ty + 4, tile - 8, tile - 8);
        ctx.strokeStyle = tl.dmg >= 2 ? '#ff3b6b' : 'rgba(251, 191, 36, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(tx + 4, ty + 4, tile - 8, tile - 8);
      }
      ctx.restore();
    }

    // 3. Stairs
    if (w.stairs) {
      var sx = ox + w.stairs.x * tile, sy = oy + w.stairs.y * tile;
      ctx.save();
      ctx.fillStyle = w.stairsOpen ? 'rgba(34, 211, 238, 0.2)' : 'rgba(100, 110, 145, 0.14)';
      ctx.fillRect(sx + 3, sy + 3, tile - 6, tile - 6);
      ctx.strokeStyle = w.stairsOpen ? '#22d3ee' : '#556080';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 4, sy + 4, tile - 8, tile - 8);
      // Descending stair steps
      for (var st = 0; st < 4; st++) {
        var inset = 8 + st * (tile * 0.12);
        ctx.strokeStyle = w.stairsOpen ? '#a3e635' : '#4a5270';
        ctx.beginPath();
        ctx.moveTo(sx + inset, sy + tile - 8 - st * 4);
        ctx.lineTo(sx + tile - 8, sy + tile - 8 - st * 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Pickups (Notes, Key, Encore Crystal)
    for (var pi = 0; pi < w.pickups.length; pi++) {
      var pk = w.pickups[pi];
      var pcx = ox + (pk.x + 0.5) * tile;
      var pcy = oy + (pk.y + 0.5) * tile + Math.sin(this.time * 4 + pi) * 3;
      ctx.save();
      if (pk.type === 'key') {
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(pcx - 4, pcy, tile * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(pcx, pcy - 2, tile * 0.25, 4);
        ctx.fillRect(pcx + tile * 0.16, pcy + 2, 3, 5);
      } else if (pk.type === 'crystal') {
        var ccol = LAYER_COLORS[Math.min(4, this.run.layers)];
        ctx.fillStyle = ccol;
        ctx.shadowColor = ccol;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(pcx, pcy - tile * 0.28);
        ctx.lineTo(pcx + tile * 0.2, pcy);
        ctx.lineTo(pcx, pcy + tile * 0.28);
        ctx.lineTo(pcx - tile * 0.2, pcy);
        ctx.closePath();
        ctx.fill();
      } else {
        // Glowing eighth note
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 10;
        ctx.font = '700 ' + Math.round(tile * 0.48) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('♪', pcx, pcy);
      }
      ctx.restore();
    }

    // 5. Active laser beams / blasts
    for (var bi = 0; bi < this.beams.length; bi++) {
      var bm = this.beams[bi];
      var ba = Math.max(0, bm.t / 0.35);
      ctx.fillStyle = 'rgba(255, 59, 107, ' + (ba * 0.85) + ')';
      for (var bt = 0; bt < bm.tiles.length; bt++) {
        ctx.fillRect(ox + bm.tiles[bt][0] * tile + 4, oy + bm.tiles[bt][1] * tile + 4, tile - 8, tile - 8);
      }
    }

    // 6. Enemies (bouncing on beat, crisp silhouettes + HP pips + directional arrow)
    for (var ei = 0; ei < w.enemies.length; ei++) {
      var en = w.enemies[ei];
      if (en.dead) continue;
      this._renderEnemy(ctx, en, ox, oy, tile, kickPulse);
    }

    // 7. Player + Concentric Instrument-Layer Health Rings!
    this._renderPlayer(ctx, ox, oy, tile, bf, kickPulse, hatPulse);

    // 8. Ring Bursts, Particles & Floating Score/Status Text
    for (var ri = 0; ri < this.ringBursts.length; ri++) {
      var rb = this.ringBursts[ri];
      ctx.save();
      ctx.globalAlpha = Math.max(0, rb.t / rb.max);
      ctx.strokeStyle = rb.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox + rb.x * tile, oy + rb.y * tile, rb.r * tile, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (var k = 0; k < this.particles.length; k++) {
      var pt = this.particles[k];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(ox + pt.x * tile, oy + pt.y * tile, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (var fi = 0; fi < this.floatTexts.length; fi++) {
      var ft = this.floatTexts[fi];
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.t / ft.max);
      ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ox + ft.x * tile, oy + ft.y * tile);
      ctx.restore();
    }
  };

  EncoreGame.prototype._renderEnemy = function (ctx, en, ox, oy, tile, kickPulse) {
    var anim = this.enemyAnims[en.id];
    var ex = en.x, ey = en.y, hop = 0;
    if (anim) {
      var u = anim.t;
      ex = anim.fx + (en.x - anim.fx) * u + (anim.bumpX || 0);
      ey = anim.fy + (en.y - anim.fy) * u + (anim.bumpY || 0);
      hop = Math.sin(u * Math.PI) * tile * 0.2;
    }
    var sz = en.size * tile;
    var cx = ox + ex * tile + sz * 0.5;
    var cy = oy + ey * tile + sz * 0.5 - hop - kickPulse * 3;
    var r = sz * 0.34;

    ctx.save();
    if (en.type === 'boss') {
      // The Silence: massive 2x2 void monolith with cracked speaker rings
      ctx.fillStyle = '#11071a';
      ctx.strokeStyle = en.phase === 3 ? '#ff3b6b' : (en.phase === 2 ? '#fbbf24' : '#a855f7');
      ctx.lineWidth = 3.5;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.12 + kickPulse * 4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Inner mute slash emblem
      ctx.strokeStyle = '#ff3b6b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy + r * 0.4); ctx.lineTo(cx + r * 0.4, cy - r * 0.4); ctx.stroke();
    } else if (en.type === 'thump') {
      // Heavy crimson octagon
      ctx.fillStyle = '#ff3b6b';
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var a = (i * Math.PI) / 4 + Math.PI / 8;
        var px = cx + Math.cos(a) * (r + kickPulse * 2);
        var py = cy + Math.sin(a) * (r + kickPulse * 2);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#090a14';
      ctx.fillRect(cx - 5, cy - 3, 3, 4); ctx.fillRect(cx + 2, cy - 3, 3, 4);
    } else if (en.type === 'flutter') {
      // Nimble cyan butterfly diamond
      ctx.fillStyle = '#22d3ee';
      var wing = Math.sin(this.time * 16 + en.id) * 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r + wing, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r - wing, cy);
      ctx.closePath(); ctx.fill();
    } else if (en.type === 'strummer') {
      // Armored violet twin-bar sentinel (2 HP)
      ctx.fillStyle = en.flash ? '#ffffff' : '#a855f7';
      ctx.fillRect(cx - r, cy - r * 0.85, r * 2, r * 1.7);
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - r, cy - r * 0.85, r * 2, r * 1.7);
      en.flash = 0;
    } else if (en.type === 'archer') {
      // Sharp amber prism
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.1);
      ctx.lineTo(cx + r, cy + r * 0.85);
      ctx.lineTo(cx - r, cy + r * 0.85);
      ctx.closePath(); ctx.fill();
    } else if (en.type === 'muter') {
      // Menacing dark-red null circle (silences 2 layers!)
      ctx.fillStyle = '#290714';
      ctx.strokeStyle = '#ff3b6b';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ff3b6b';
      ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.02, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.65, cy + r * 0.65); ctx.lineTo(cx + r * 0.65, cy - r * 0.65); ctx.stroke();
    }

    // HP pips for multi-HP enemies
    if (en.maxHp > 1 && en.type !== 'boss') {
      for (var h = 0; h < en.maxHp; h++) {
        ctx.fillStyle = h < en.hp ? '#ffffff' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(cx - (en.maxHp - 1) * 4 + h * 8, cy - r - 6, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle directional arrow on the enemy showing next active move
    if (en.plan && en.plan.kind === 'move' && en.plan.active && en.stun <= 0) {
      var ax = cx + en.plan.dx * (r + 7);
      var ay = cy + en.plan.dy * (r + 7);
      ctx.fillStyle = en.type === 'muter' ? '#ff3b6b' : '#fbbf24';
      ctx.beginPath(); ctx.arc(ax, ay, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  EncoreGame.prototype._renderPlayer = function (ctx, ox, oy, tile, bf, kickPulse, hatPulse) {
    var p = this.world.player;
    var u = this.playerAnim.t;
    var gx = this.playerAnim.fx + (p.x - this.playerAnim.fx) * u + this.playerAnim.bumpX;
    var gy = this.playerAnim.fy + (p.y - this.playerAnim.fy) * u + this.playerAnim.bumpY;
    var hop = Math.sin(u * Math.PI) * tile * 0.24;
    var cx = ox + (gx + 0.5) * tile;
    var cy = oy + (gy + 0.5) * tile - hop;

    ctx.save();
    // Concentric glowing instrument rings — ONE RING PER ACTIVE LAYER (Health = Song!)
    for (var l = 0; l < this.run.layers; l++) {
      var pulse = l === 0 ? kickPulse * 3.5 : (l === 2 ? hatPulse * 2.5 : Math.sin(bf * (1 + l * 0.5)) * 1.8);
      var rad = tile * (0.28 + l * 0.085) + pulse;
      ctx.strokeStyle = LAYER_COLORS[l];
      ctx.lineWidth = l === this.run.layers - 1 ? 2.4 : 1.6;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft Landing shield aura if active
    if (this.floorShield) {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.75)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, tile * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Player body (crisp squash & stretch diamond maestro)
    ctx.globalAlpha = 1;
    var sx = 1 + (1 - u) * 0.16 - kickPulse * 0.05;
    var sy = 1 - (1 - u) * 0.14 + kickPulse * 0.08;
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    var pr = tile * 0.26;
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = LAYER_COLORS[Math.max(0, this.run.layers - 1)];
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -pr);
    ctx.lineTo(pr * 0.88, 0);
    ctx.lineTo(0, pr);
    ctx.lineTo(-pr * 0.88, 0);
    ctx.closePath();
    ctx.fill();

    // Expressive eyes facing movement direction
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#090b16';
    var eyeShift = p.face * 2.5;
    ctx.fillRect(eyeShift - 4, -2.5, 2.6, 4.2);
    ctx.fillRect(eyeShift + 1.5, -2.5, 2.6, 4.2);
    ctx.restore();
  };

  EncoreGame.prototype._renderBeatBar = function (ctx, bf, kickPulse) {
    var cx = this.vw * 0.5;
    var cy = this.vh - 36;
    var span = Math.min(260, this.vw * 0.36);

    ctx.save();
    // Subtle dark backing rail
    ctx.fillStyle = 'rgba(10, 12, 26, 0.78)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx - span - 14, cy - 18, (span + 14) * 2, 36, 18);
    ctx.fill(); ctx.stroke();

    // Sliding beat markers from both sides converging at center!
    var baseBeat = Math.floor(bf);
    for (var k = baseBeat; k <= baseBeat + 3; k++) {
      var dist = k - bf; // 0 = exact beat, 3 = far edge
      if (dist < -0.15 || dist > 3.0) continue;
      var px = (dist / 3.0) * span;
      var alpha = dist < 0 ? Math.max(0, 1 + dist * 6) : Math.min(1, (3.0 - dist) * 0.7);
      var col = (k % 4 === 0) ? '#ff3b6b' : '#22d3ee';
      ctx.fillStyle = col;
      ctx.globalAlpha = alpha * 0.92;
      // Left & right converging bars
      ctx.fillRect(cx - px - 2.5, cy - 11, 5, 22);
      ctx.fillRect(cx + px - 2.5, cy - 11, 5, 22);
    }

    // Center pulsing target diamond
    ctx.globalAlpha = 1;
    var dr = 11 + kickPulse * 4.5;
    ctx.fillStyle = this.run.layers > 0 ? LAYER_COLORS[Math.min(4, this.run.layers - 1)] : '#64748b';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy - dr);
    ctx.lineTo(cx + dr, cy);
    ctx.lineTo(cx, cy + dr);
    ctx.lineTo(cx - dr, cy);
    ctx.closePath();
    ctx.fill();

    // Judgment text right above center target
    if (this.judgeLabel) {
      ctx.shadowBlur = 0;
      ctx.globalAlpha = Math.min(1, this.judgeLabel.t * 3);
      ctx.font = '900 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = this.judgeLabel.color;
      ctx.fillText(this.judgeLabel.text, cx, cy - 26);
    }
    ctx.restore();
  };

  EncoreGame.prototype._loop = function (now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this._update(dt);
    this._render();
    var self = this;
    requestAnimationFrame(function (t) { self._loop(t); });
  };

  window.addEventListener('DOMContentLoaded', function () {
    window.encoreGame = new EncoreGame();
  });
})();
