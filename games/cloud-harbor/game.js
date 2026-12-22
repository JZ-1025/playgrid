/* ============================================================================
 * CLOUD HARBOR — Cozy Sky-Island Airship Routing & Delivery Flow
 * Zero external dependencies · Classic script · Retina 16:9 Canvas + Web Audio
 * ============================================================================ */

(function (global) {
  'use strict';

  /* ==================== CONSTANTS & PALETTES ==================== */
  var WORLD_W = 1280;
  var WORLD_H = 720;

  var SHAPES = {
    star: {
      id: 'star',
      label: 'Star',
      glyph: '★',
      color: '#ffe28a',
      accent: '#f5b841',
      glow: 'rgba(255, 226, 138, 0.6)'
    },
    circle: {
      id: 'circle',
      label: 'Circle',
      glyph: '●',
      color: '#ff9eb5',
      accent: '#eb6c8f',
      glow: 'rgba(255, 158, 181, 0.6)'
    },
    triangle: {
      id: 'triangle',
      label: 'Triangle',
      glyph: '▲',
      color: '#8ce6ff',
      accent: '#42c4eb',
      glow: 'rgba(140, 230, 255, 0.6)'
    },
    diamond: {
      id: 'diamond',
      label: 'Diamond',
      glyph: '◆',
      color: '#d2b2ff',
      accent: '#9f70f5',
      glow: 'rgba(210, 178, 255, 0.6)'
    }
  };

  var SHAPE_ORDER = ['star', 'circle', 'triangle', 'diamond'];

  var ROUTE_DEFS = [
    {
      id: 0,
      name: 'Peach',
      color: '#ffb088',
      core: '#ffe8da',
      glow: 'rgba(255, 176, 136, 0.65)',
      dark: '#c96d49',
      initiallyUnlocked: true
    },
    {
      id: 1,
      name: 'Sky Cyan',
      color: '#7ce8ff',
      core: '#e0faff',
      glow: 'rgba(124, 232, 255, 0.65)',
      dark: '#2f9ab8',
      initiallyUnlocked: true
    },
    {
      id: 2,
      name: 'Lavender',
      color: '#cba3ff',
      core: '#f2e6ff',
      glow: 'rgba(203, 163, 255, 0.65)',
      dark: '#7c53ba',
      initiallyUnlocked: false
    },
    {
      id: 3,
      name: 'Mint',
      color: '#82f5c5',
      core: '#e0fff2',
      glow: 'rgba(130, 245, 197, 0.65)',
      dark: '#2ea878',
      initiallyUnlocked: false
    }
  ];

  var STORAGE_KEYS = {
    bestScore: 'cloudHarbor_bestScore',
    bestDays: 'cloudHarbor_bestDays',
    tutorialSeen: 'cloudHarbor_tutorialSeen',
    muted: 'cloudHarbor_muted'
  };

  /* ==================== SAFE STORAGE HELPERS ==================== */
  function readStorage(key, fallback) {
    try {
      if (typeof localStorage === 'undefined') return fallback;
      var val = localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, String(val));
    } catch (e) {
      // Ignore sandboxed storage restrictions
    }
  }

  /* ==================== MATH & GEOMETRY HELPERS ==================== */
  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function easeOutBack(t) {
    var c1 = 1.70158;
    var c3 = c1 + 1;
    var p = clamp(t, 0, 1) - 1;
    return 1 + c3 * p * p * p + c1 * p * p;
  }

  function easeInOutSine(t) {
    return -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
  }

  function evalQuadBezier(ax, ay, cx, cy, bx, by, t) {
    var u = 1 - t;
    var x = u * u * ax + 2 * u * t * cx + t * t * bx;
    var y = u * u * ay + 2 * u * t * cy + t * t * by;
    var tx = 2 * u * (cx - ax) + 2 * t * (bx - cx);
    var ty = 2 * u * (cy - ay) + 2 * t * (by - cy);
    return {
      x: x,
      y: y,
      angle: Math.atan2(ty, tx)
    };
  }

  function approxQuadBezierLength(ax, ay, cx, cy, bx, by) {
    var steps = 10;
    var total = 0;
    var prevX = ax;
    var prevY = ay;
    for (var i = 1; i <= steps; i++) {
      var pt = evalQuadBezier(ax, ay, cx, cy, bx, by, i / steps);
      total += dist(prevX, prevY, pt.x, pt.y);
      prevX = pt.x;
      prevY = pt.y;
    }
    return Math.max(1, total);
  }

  /* ==================== PROCEDURAL WEB AUDIO ENGINE ==================== */
  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.muted = readStorage(STORAGE_KEYS.muted, '0') === '1';
    this.lastWarningTime = -10;
    this.noiseBuffer = null;
    // Dreamy D-major twilight pentatonic scale across 2.5 octaves
    this.scale = [
      293.66, 329.63, 369.99, 440.00, 493.88,
      587.33, 659.25, 739.99, 880.00, 987.77,
      1174.66, 1318.51, 1479.98
    ];
  }

  SoundEngine.prototype.ensure = function () {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.42;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      try {
        this.ctx.resume();
      } catch (e) {
        // Ignore resume failure
      }
    }
    return this.ctx;
  };

  SoundEngine.prototype.setMuted = function (mute) {
    this.muted = !!mute;
    writeStorage(STORAGE_KEYS.muted, this.muted ? '1' : '0');
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
    }
  };

  SoundEngine.prototype.toggleMute = function () {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.ensure();
      this.playPluck(587.33, 0.14, 0.25);
    }
    return this.muted;
  };

  SoundEngine.prototype.getNoiseBuffer = function (ctx) {
    if (this.noiseBuffer) return this.noiseBuffer;
    var length = Math.floor(ctx.sampleRate * 0.45);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.12) * 0.55;
    }
    this.noiseBuffer = buffer;
    return buffer;
  };

  SoundEngine.prototype.playPluck = function (freq, volume, decay, delaySec, type) {
    var ctx = this.ensure();
    if (!ctx) return;

    var now = ctx.currentTime + (delaySec || 0);
    var osc = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 4.2), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.4), now + decay);

    var gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.16, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + decay * 0.55);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);

    osc.connect(filter);
    osc2.connect(gain2);
    gain2.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + decay + 0.04);
    osc2.stop(now + decay + 0.04);
  };

  SoundEngine.prototype.playPickup = function (routeId) {
    var baseIdx = (routeId || 0) % 5;
    var freq = this.scale[baseIdx + 2];
    this.playPluck(freq, 0.14, 0.24, 0, 'sine');
  };

  SoundEngine.prototype.playDelivery = function (combo) {
    var idx = Math.min(this.scale.length - 2, 3 + ((Math.max(1, combo) - 1) % 8));
    var freq = this.scale[idx];
    var shimmer = this.scale[Math.min(this.scale.length - 1, idx + 2)];
    this.playPluck(freq, 0.22, 0.65, 0, 'sine');
    this.playPluck(shimmer, 0.13, 0.55, 0.055, 'triangle');
    if (combo >= 4) {
      this.playPluck(freq * 2, 0.07, 0.5, 0.11, 'sine');
    }
  };

  SoundEngine.prototype.playTransfer = function () {
    this.playPluck(this.scale[4], 0.08, 0.18, 0, 'sine');
    this.playPluck(this.scale[6], 0.07, 0.2, 0.045, 'sine');
  };

  SoundEngine.prototype.playWeave = function (isSnap) {
    var ctx = this.ensure();
    if (!ctx) return;
    var now = ctx.currentTime;

    // Airy sail whoosh
    var src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.6;
    bp.frequency.setValueAtTime(360, now);
    bp.frequency.exponentialRampToValueAtTime(1250, now + 0.12);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.28);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.32);

    if (isSnap !== false) {
      this.playPluck(this.scale[5], 0.16, 0.35, 0.02, 'sine');
      this.playPluck(this.scale[7], 0.1, 0.32, 0.07, 'triangle');
    }
  };

  SoundEngine.prototype.playSnip = function () {
    var ctx = this.ensure();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  };

  SoundEngine.prototype.playIslandEmerge = function () {
    this.playPluck(293.66, 0.12, 0.9, 0, 'sine');
    this.playPluck(440.00, 0.11, 0.85, 0.08, 'sine');
    this.playPluck(587.33, 0.10, 0.95, 0.16, 'triangle');
  };

  SoundEngine.prototype.playMilestone = function () {
    var notes = [587.33, 739.99, 880.00, 1174.66, 1318.51];
    for (var i = 0; i < notes.length; i++) {
      this.playPluck(notes[i], 0.15, 0.85, i * 0.075, i % 2 === 0 ? 'sine' : 'triangle');
    }
  };

  SoundEngine.prototype.playWarningBell = function () {
    var ctx = this.ensure();
    if (!ctx) return;
    if (ctx.currentTime - this.lastWarningTime < 2.8) return;
    this.lastWarningTime = ctx.currentTime;
    // Soft warm bronze bell, never jarring
    this.playPluck(220.0, 0.14, 1.1, 0, 'sine');
    this.playPluck(440.0, 0.07, 0.7, 0.01, 'triangle');
    this.playPluck(659.25, 0.04, 0.5, 0.02, 'sine');
  };

  SoundEngine.prototype.playZenChime = function () {
    var i = Math.floor(Math.random() * 6) + 4;
    this.playPluck(this.scale[i], 0.065, 1.4, 0, 'sine');
    if (Math.random() < 0.5) {
      this.playPluck(this.scale[Math.min(this.scale.length - 1, i + 2)], 0.04, 1.2, 0.22, 'sine');
    }
  };

  SoundEngine.prototype.playGameOver = function () {
    this.playPluck(440.00, 0.16, 1.0, 0, 'sine');
    this.playPluck(369.99, 0.15, 1.1, 0.18, 'sine');
    this.playPluck(293.66, 0.18, 1.4, 0.36, 'sine');
  };

  /* ==================== CORE SIMULATION ENGINE ==================== */
  function CloudHarborSim(options) {
    options = options || {};
    this.onEvent = options.onEvent || function () {};
    this.nextIslandId = 0;
    this.nextLanternId = 1;
    this.nextShipId = 1;

    this.mode = 'rush'; // 'rush' | 'zen'
    this.phase = 'title'; // 'title' | 'playing' | 'upgrade' | 'gameover'
    this.paused = false;
    this.speedMult = 1;

    this.time = 0;
    this.visualTime = 0;
    this.day = 1;
    this.week = 1;
    this.daySeconds = 7.5;
    this.daysPerWeek = 7;
    this.dayTimer = 0;
    this.firstUpgradeDone = false;

    this.deliveries = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;

    this.reserveShips = 2;
    this.shipSpeedMult = 1.0;
    this.shipCapacity = 5;
    this.baseIslandCapacity = 6;
    this.hubBoostLevel = 0;
    this.fasterSailsLevel = 0;

    this.selectedRouteId = 0;
    this.islands = [];
    this.routes = [];
    this.pendingUpgradeChoices = [];
    this.overflowIslandId = null;

    this.lanternSpawnTimer = 2.0;
    this.islandSpawnTimer = 11.0;
    this.zenChimeTimer = 6.5;

    this.tutorial = {
      active: false,
      step: 0,
      completed: false
    };

    this.bestScore = parseInt(readStorage(STORAGE_KEYS.bestScore, '0'), 10) || 0;
    this.bestDays = parseInt(readStorage(STORAGE_KEYS.bestDays, '0'), 10) || 0;

    this.initBackdropDemo();
  }

  CloudHarborSim.prototype.createFreshRoutes = function () {
    var list = [];
    for (var i = 0; i < ROUTE_DEFS.length; i++) {
      var def = ROUTE_DEFS[i];
      list.push({
        id: def.id,
        name: def.name,
        color: def.color,
        core: def.core,
        glow: def.glow,
        dark: def.dark,
        unlocked: !!def.initiallyUnlocked,
        nodes: [],
        isLoop: false,
        ships: []
      });
    }
    return list;
  };

  CloudHarborSim.prototype.resetCommon = function (mode) {
    this.mode = mode === 'zen' ? 'zen' : 'rush';
    this.phase = 'playing';
    this.paused = false;
    this.speedMult = 1;
    this.time = 0;
    this.day = 1;
    this.week = 1;
    this.dayTimer = 0;
    this.firstUpgradeDone = false;
    this.deliveries = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.reserveShips = 2;
    this.shipSpeedMult = 1.0;
    this.shipCapacity = 5;
    this.baseIslandCapacity = 6;
    this.hubBoostLevel = 0;
    this.fasterSailsLevel = 0;
    this.selectedRouteId = 0;
    this.islands = [];
    this.routes = this.createFreshRoutes();
    this.pendingUpgradeChoices = [];
    this.overflowIslandId = null;
    this.nextIslandId = 0;
    this.nextLanternId = 1;
    this.nextShipId = 1;
    this.lanternSpawnTimer = 2.4;
    this.islandSpawnTimer = 10.5;
    this.zenChimeTimer = 6.5;
  };

  /* Scenic live archipelago shown softly behind Title Screen */
  CloudHarborSim.prototype.initBackdropDemo = function () {
    this.resetCommon('zen');
    this.phase = 'title';
    this.tutorial.active = false;
    this.tutorial.step = 0;

    var a = this.addIsland(255, 290, 'star', true);
    var b = this.addIsland(535, 195, 'circle', true);
    var c = this.addIsland(995, 245, 'triangle', true);
    var d = this.addIsland(1035, 505, 'diamond', true);
    var e = this.addIsland(280, 520, 'circle', true);

    this.routes[2].unlocked = true;
    this.routes[0].nodes = [a.id, b.id, c.id];
    this.routes[1].nodes = [e.id, b.id, d.id];
    this.routes[2].nodes = [c.id, d.id];

    this.spawnShipOnRoute(0, 0, 0.25);
    this.spawnShipOnRoute(1, 0, 0.65);
    this.spawnShipOnRoute(2, 0, 0.45);
  };

  /* Start Live Session — with optional Interactive 3-Step Guided Start */
  CloudHarborSim.prototype.startGame = function (mode, runTutorial) {
    this.resetCommon(mode);

    if (runTutorial) {
      this.tutorial.active = true;
      this.tutorial.step = 1;
      this.tutorial.completed = false;

      // Clean uncluttered 2-island starter layout centered below the tutorial banner
      var star = this.addIsland(410, 335, 'star', true);
      var circle = this.addIsland(870, 335, 'circle', true);

      // Guaranteed waiting lanterns ready to be carried immediately!
      this.addLanternToIsland(star, 'circle');
      this.addLanternToIsland(star, 'circle');
      this.addLanternToIsland(circle, 'star');

      this.onEvent('tutorialAdvance', { step: 1 });
    } else {
      this.tutorial.active = false;
      this.tutorial.step = 0;
      this.tutorial.completed = true;

      var s = this.addIsland(410, 330, 'star', true);
      var c = this.addIsland(870, 330, 'circle', true);
      var t = this.addIsland(640, 490, 'triangle', true);

      this.addLanternToIsland(s, 'circle');
      this.addLanternToIsland(c, 'triangle');
      this.addLanternToIsland(t, 'star');
    }

    this.onEvent('fleetChanged', {});
  };

  CloudHarborSim.prototype.skipTutorial = function () {
    if (!this.tutorial.active) return;

    // Ensure Triangle island exists so the player smoothly enters live play
    if (this.islands.length < 3) {
      var tri = this.addIsland(640, 490, 'triangle', false);
      this.addLanternToIsland(tri, 'star');
      this.onEvent('islandEmerge', { island: tri });
    }

    this.tutorial.active = false;
    this.tutorial.step = 0;
    this.tutorial.completed = true;
    writeStorage(STORAGE_KEYS.tutorialSeen, '1');
    this.onEvent('tutorialComplete', { skipped: true });
  };

  CloudHarborSim.prototype.addIsland = function (x, y, shape, instant) {
    var island = {
      id: this.nextIslandId++,
      x: x,
      y: y,
      shape: shape,
      radius: 32,
      phase: (this.nextIslandId * 1.73) % (Math.PI * 2),
      emerge: instant ? 1 : 0,
      waiting: [],
      overflow: 0,
      lastWarnLevel: 0,
      deliverFlash: 0,
      variant: this.nextIslandId % 4
    };
    this.islands.push(island);
    return island;
  };

  CloudHarborSim.prototype.getIsland = function (id) {
    for (var i = 0; i < this.islands.length; i++) {
      if (this.islands[i].id === id) return this.islands[i];
    }
    return null;
  };

  CloudHarborSim.prototype.getIslandBobY = function (island) {
    return island.y + Math.sin(this.visualTime * 1.15 + island.phase) * 3.4;
  };

  CloudHarborSim.prototype.addLanternToIsland = function (island, targetShape) {
    if (!island) return null;
    var lantern = {
      id: this.nextLanternId++,
      targetShape: targetShape,
      spawnTime: this.time,
      pop: 0
    };
    island.waiting.push(lantern);
    return lantern;
  };

  CloudHarborSim.prototype.getConnectedRouteCount = function (islandId) {
    var count = 0;
    for (var i = 0; i < this.routes.length; i++) {
      var r = this.routes[i];
      if (r.nodes.length >= 2 && r.nodes.indexOf(islandId) !== -1) {
        count++;
      }
    }
    return count;
  };

  CloudHarborSim.prototype.getIslandCapacity = function (islandId) {
    var routeCount = this.getConnectedRouteCount(islandId);
    var isHub = routeCount >= 2;
    return this.baseIslandCapacity + (isHub ? 1 + this.hubBoostLevel : 0);
  };

  /* ==================== CURVED BEZIER ROUTE GEOMETRY ==================== */
  CloudHarborSim.prototype.getSegmentCount = function (route) {
    if (route.nodes.length < 2) return 0;
    return route.isLoop ? route.nodes.length : route.nodes.length - 1;
  };

  CloudHarborSim.prototype.getSegmentEndpoints = function (route, segIdx) {
    var n = route.nodes.length;
    if (n < 2) return null;
    var aId = route.nodes[segIdx];
    var bId = route.nodes[(segIdx + 1) % n];
    return { aId: aId, bId: bId };
  };

  CloudHarborSim.prototype.getSegmentBezier = function (routeId, segIdx, useBob) {
    var route = this.routes[routeId];
    if (!route) return null;
    var ep = this.getSegmentEndpoints(route, segIdx);
    if (!ep) return null;

    var islA = this.getIsland(ep.aId);
    var islB = this.getIsland(ep.bId);
    if (!islA || !islB) return null;

    var ax = islA.x;
    var ay = useBob ? this.getIslandBobY(islA) : islA.y;
    var bx = islB.x;
    var by = useBob ? this.getIslandBobY(islB) : islB.y;

    // Count parallel routes sharing this exact corridor (undirected pair)
    var minId = Math.min(ep.aId, ep.bId);
    var maxId = Math.max(ep.aId, ep.bId);
    var sharing = [];
    for (var rIdx = 0; rIdx < this.routes.length; rIdx++) {
      var r = this.routes[rIdx];
      var sc = this.getSegmentCount(r);
      for (var s = 0; s < sc; s++) {
        var rEp = this.getSegmentEndpoints(r, s);
        if (Math.min(rEp.aId, rEp.bId) === minId && Math.max(rEp.aId, rEp.bId) === maxId) {
          if (sharing.indexOf(r.id) === -1) sharing.push(r.id);
        }
      }
    }

    var laneIdx = sharing.indexOf(routeId);
    var laneCount = Math.max(1, sharing.length);
    var laneOffset = (laneIdx - (laneCount - 1) / 2) * 11;

    // Canonical direction (minId -> maxId) so parallel lanes & bends stay aligned
    var cA = ep.aId === minId ? { x: ax, y: ay } : { x: bx, y: by };
    var cB = ep.aId === minId ? { x: bx, y: by } : { x: ax, y: ay };
    var cdx = cB.x - cA.x;
    var cdy = cB.y - cA.y;
    var clen = Math.max(1, Math.sqrt(cdx * cdx + cdy * cdy));
    var nx = -cdy / clen;
    var ny = cdx / clen;

    // Gentle deterministic wind-current arc
    var bendSign = ((minId * 7 + maxId * 13) % 2 === 0) ? 1 : -1;
    var bendMag = Math.min(30, clen * 0.085) * bendSign;

    var ox = nx * laneOffset;
    var oy = ny * laneOffset;

    var sax = ax + ox;
    var say = ay + oy;
    var sbx = bx + ox;
    var sby = by + oy;
    var cx = (sax + sbx) * 0.5 + nx * bendMag;
    var cy = (say + sby) * 0.5 + ny * bendMag;

    return {
      aId: ep.aId,
      bId: ep.bId,
      ax: sax,
      ay: say,
      cx: cx,
      cy: cy,
      bx: sbx,
      by: sby,
      length: approxQuadBezierLength(sax, say, cx, cy, sbx, sby)
    };
  };

  CloudHarborSim.prototype.hitTestIsland = function (wx, wy, extraPad) {
    var pad = extraPad || 10;
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < this.islands.length; i++) {
      var isl = this.islands[i];
      var d = dist(wx, wy, isl.x, this.getIslandBobY(isl));
      if (d <= isl.radius + pad && d < bestD) {
        best = isl;
        bestD = d;
      }
    }
    return best;
  };

  CloudHarborSim.prototype.hitTestSegment = function (wx, wy, maxDist) {
    var threshold = maxDist || 16;
    var best = null;
    var bestD = threshold;

    for (var rIdx = 0; rIdx < this.routes.length; rIdx++) {
      var route = this.routes[rIdx];
      var sc = this.getSegmentCount(route);
      for (var s = 0; s < sc; s++) {
        var bez = this.getSegmentBezier(route.id, s, true);
        if (!bez) continue;
        var samples = 14;
        for (var k = 1; k < samples; k++) {
          var pt = evalQuadBezier(bez.ax, bez.ay, bez.cx, bez.cy, bez.bx, bez.by, k / samples);
          var d = dist(wx, wy, pt.x, pt.y);
          if (d < bestD) {
            bestD = d;
            best = { routeId: route.id, segIdx: s, x: pt.x, y: pt.y, dist: d };
          }
        }
      }
    }
    return best;
  };

  /* ==================== ROUTE GRAPH & HUB TRANSFER BFS ==================== */
  CloudHarborSim.prototype.computeMinRouteHops = function (targetShape) {
    var distMap = {};
    var queue = [];

    for (var i = 0; i < this.islands.length; i++) {
      var isl = this.islands[i];
      if (isl.shape === targetShape) {
        distMap[isl.id] = 0;
        queue.push(isl.id);
      } else {
        distMap[isl.id] = Infinity;
      }
    }

    var head = 0;
    while (head < queue.length) {
      var vId = queue[head++];
      var d = distMap[vId];

      for (var rIdx = 0; rIdx < this.routes.length; rIdx++) {
        var r = this.routes[rIdx];
        if (r.nodes.length < 2) continue;
        if (r.nodes.indexOf(vId) === -1) continue;

        for (var nIdx = 0; nIdx < r.nodes.length; nIdx++) {
          var uId = r.nodes[nIdx];
          if (distMap[uId] > d + 1) {
            distMap[uId] = d + 1;
            queue.push(uId);
          }
        }
      }
    }

    return distMap;
  };

  CloudHarborSim.prototype.getRouteBestDist = function (route, distMap) {
    var best = Infinity;
    for (var i = 0; i < route.nodes.length; i++) {
      var d = distMap[route.nodes[i]];
      if (d < best) best = d;
    }
    return best;
  };

  CloudHarborSim.prototype.evaluateDisembark = function (route, islandId, targetShape) {
    var isl = this.getIsland(islandId);
    if (!isl) return 'stay';
    if (isl.shape === targetShape) return 'deliver';
    if (route.nodes.length < 2) return 'transfer';

    var distMap = this.computeMinRouteHops(targetShape);
    var rBest = this.getRouteBestDist(route, distMap);

    // If this route already directly serves targetShape, stay onboard until delivery!
    if (rBest === 0) return 'stay';

    // Check if another route touching this hub island strictly improves transfer hops
    for (var rIdx = 0; rIdx < this.routes.length; rIdx++) {
      var other = this.routes[rIdx];
      if (other.id === route.id || other.nodes.length < 2) continue;
      if (other.nodes.indexOf(islandId) === -1) continue;
      var oBest = this.getRouteBestDist(other, distMap);
      if (oBest < rBest) {
        return 'transfer';
      }
    }

    // Safety: if current route can no longer reach targetShape at all, get off if island can
    if (rBest === Infinity && distMap[islandId] < Infinity) {
      return 'transfer';
    }

    return 'stay';
  };

  CloudHarborSim.prototype.shouldBoardShip = function (route, currentNodeIdx, shipDir, targetShape) {
    if (route.nodes.length < 2) return false;
    var currentId = route.nodes[currentNodeIdx];
    var distMap = this.computeMinRouteHops(targetShape);
    var myDist = distMap[currentId];
    if (myDist === 0 || myDist === Infinity) return false;

    var rBest = this.getRouteBestDist(route, distMap);
    // Only board if this route strictly lowers transfer hops toward targetShape
    if (!(rBest < myDist)) return false;

    // On a closed loop, all stops on the loop are continuously ahead
    if (route.isLoop) return true;

    // On an open line, board only if a qualifying stop (dist === rBest) lies ahead in shipDir
    for (var i = 0; i < route.nodes.length; i++) {
      if (i === currentNodeIdx) continue;
      if (distMap[route.nodes[i]] === rBest) {
        if (shipDir > 0 && i > currentNodeIdx) return true;
        if (shipDir < 0 && i < currentNodeIdx) return true;
      }
    }
    return false;
  };

  /* ==================== ROUTE BUILDING & EDITING ==================== */
  CloudHarborSim.prototype.selectRoute = function (routeId) {
    var r = this.routes[routeId];
    if (!r || !r.unlocked) return false;
    this.selectedRouteId = routeId;
    this.onEvent('routeSelected', { routeId: routeId });
    return true;
  };

  CloudHarborSim.prototype.chooseDragRoute = function (startIslandId) {
    var sel = this.routes[this.selectedRouteId];
    // 1. If selected route is unlocked and empty, start drawing it
    if (sel && sel.unlocked && sel.nodes.length === 0) {
      return sel.id;
    }
    // 2. If startIslandId is an endpoint of selected open route, extend it
    if (sel && sel.unlocked && sel.nodes.length >= 2 && !sel.isLoop) {
      if (sel.nodes[0] === startIslandId || sel.nodes[sel.nodes.length - 1] === startIslandId) {
        return sel.id;
      }
    }
    // 3. If startIslandId is an endpoint of ANY other open route, switch & extend that route smoothly
    for (var i = 0; i < this.routes.length; i++) {
      var r = this.routes[i];
      if (!r.unlocked || r.nodes.length < 2 || r.isLoop) continue;
      if (r.nodes[0] === startIslandId || r.nodes[r.nodes.length - 1] === startIslandId) {
        this.selectedRouteId = r.id;
        return r.id;
      }
    }
    // 4. Otherwise keep selectedRouteId (allows bidirectional drag from unlinked island -> endpoint!)
    return this.selectedRouteId;
  };

  CloudHarborSim.prototype.connectIslands = function (routeId, fromId, toId) {
    var route = this.routes[routeId];
    if (!route || !route.unlocked) return { ok: false, reason: 'locked' };
    if (fromId === toId) return { ok: false, reason: 'same' };
    if (!this.getIsland(fromId) || !this.getIsland(toId)) return { ok: false, reason: 'missing' };

    var nodes = route.nodes;
    var action = null;

    if (nodes.length === 0) {
      route.nodes = [fromId, toId];
      route.isLoop = false;
      action = 'create';
      if (route.ships.length === 0 && this.reserveShips > 0) {
        this.reserveShips--;
        this.spawnShipOnRoute(route.id, 0, 0.05);
      }
    } else if (!route.isLoop && nodes.length >= 2) {
      var head = nodes[0];
      var tail = nodes[nodes.length - 1];
      var fromIn = nodes.indexOf(fromId) !== -1;
      var toIn = nodes.indexOf(toId) !== -1;

      // Retract tail by dragging back onto second-to-last node
      if (fromId === tail && toId === nodes[nodes.length - 2]) {
        return this.removeSegment(routeId, nodes.length - 2);
      }
      // Retract head by dragging back onto second node
      if (fromId === head && toId === nodes[1]) {
        return this.removeSegment(routeId, 0);
      }
      // Close into a loop (tail -> head or head -> tail with >= 3 islands)
      if (nodes.length >= 3 && ((fromId === tail && toId === head) || (fromId === head && toId === tail))) {
        route.isLoop = true;
        action = 'loop';
      } else if (fromId === tail && !toIn) {
        // Extend tail
        nodes.push(toId);
        action = 'extend';
      } else if (fromId === head && !toIn) {
        // Extend head (shift ship segIdx +1)
        nodes.unshift(toId);
        for (var s1 = 0; s1 < route.ships.length; s1++) {
          route.ships[s1].segIdx += 1;
        }
        action = 'extend';
      } else if (!fromIn && toId === tail) {
        // Bidirectional extend: dragged from new island onto tail!
        nodes.push(fromId);
        action = 'extend';
      } else if (!fromIn && toId === head) {
        // Bidirectional extend: dragged from new island onto head!
        nodes.unshift(fromId);
        for (var s2 = 0; s2 < route.ships.length; s2++) {
          route.ships[s2].segIdx += 1;
        }
        action = 'extend';
      }
    }

    if (!action) {
      // Smart convenience: if dragging from an island that is NOT an endpoint of the active route
      // (or from a closed loop), automatically start an unused unlocked route color if available!
      var fromIsOpenEndpoint =
        !route.isLoop &&
        nodes.length >= 2 &&
        (fromId === nodes[0] || fromId === nodes[nodes.length - 1]);
      if (nodes.length >= 2 && !fromIsOpenEndpoint) {
        for (var alt = 0; alt < this.routes.length; alt++) {
          var altR = this.routes[alt];
          if (altR.unlocked && altR.nodes.length === 0) {
            return this.connectIslands(altR.id, fromId, toId);
          }
        }
      }
      return { ok: false, reason: 'invalid_topology' };
    }

    this.selectedRouteId = route.id;
    this.onEvent('weave', { routeId: route.id, action: action, fromId: fromId, toId: toId });
    this.onEvent('fleetChanged', {});
    this.checkTutorialProgress();
    return { ok: true, action: action, routeId: route.id };
  };

  CloudHarborSim.prototype.insertIslandIntoSegment = function (routeId, segIdx, newIslandId) {
    var route = this.routes[routeId];
    if (!route || !route.unlocked || route.nodes.length < 2) return { ok: false };
    if (route.nodes.indexOf(newIslandId) !== -1) return { ok: false };
    var sc = this.getSegmentCount(route);
    if (segIdx < 0 || segIdx >= sc) return { ok: false };

    if (route.isLoop && segIdx === route.nodes.length - 1) {
      route.nodes.push(newIslandId);
    } else {
      route.nodes.splice(segIdx + 1, 0, newIslandId);
    }

    for (var i = 0; i < route.ships.length; i++) {
      var sh = route.ships[i];
      if (sh.segIdx > segIdx) {
        sh.segIdx += 1;
      } else if (sh.segIdx === segIdx && sh.t > 0.5) {
        sh.segIdx = segIdx + 1;
        sh.t = (sh.t - 0.5) * 2;
      } else if (sh.segIdx === segIdx) {
        sh.t = sh.t * 2;
      }
    }

    this.onEvent('weave', { routeId: route.id, action: 'insert', toId: newIslandId });
    this.checkTutorialProgress();
    return { ok: true, action: 'insert', routeId: route.id };
  };

  CloudHarborSim.prototype.rescueShipPassengers = function (ship) {
    if (!ship.passengers || ship.passengers.length === 0) return;
    var nearest = null;
    var bestD = Infinity;
    for (var i = 0; i < this.islands.length; i++) {
      var isl = this.islands[i];
      var d = dist(ship.x || isl.x, ship.y || isl.y, isl.x, isl.y);
      if (d < bestD) {
        bestD = d;
        nearest = isl;
      }
    }
    if (nearest) {
      for (var p = 0; p < ship.passengers.length; p++) {
        var pass = ship.passengers[p];
        if (pass.targetShape !== nearest.shape) {
          nearest.waiting.push(pass);
        }
      }
    }
    ship.passengers = [];
  };

  CloudHarborSim.prototype.clearRoute = function (routeId) {
    var route = this.routes[routeId];
    if (!route || route.nodes.length === 0) return { ok: false };

    for (var i = 0; i < route.ships.length; i++) {
      this.rescueShipPassengers(route.ships[i]);
      this.reserveShips++;
    }
    route.ships = [];
    route.nodes = [];
    route.isLoop = false;

    this.onEvent('snip', { routeId: routeId, cleared: true });
    this.onEvent('fleetChanged', {});
    return { ok: true, action: 'clear', routeId: routeId };
  };

  CloudHarborSim.prototype.removeSegment = function (routeId, segIdx) {
    var route = this.routes[routeId];
    if (!route || route.nodes.length < 2) return { ok: false };
    var sc = this.getSegmentCount(route);
    if (segIdx < 0 || segIdx >= sc) return { ok: false };

    if (route.isLoop) {
      // Break loop at segIdx: new open line starts at (segIdx + 1) % n and ends at segIdx
      var n = route.nodes.length;
      var rotated = [];
      for (var k = 0; k < n; k++) {
        rotated.push(route.nodes[(segIdx + 1 + k) % n]);
      }
      route.nodes = rotated;
      route.isLoop = false;

      for (var s = 0; s < route.ships.length; s++) {
        var sh = route.ships[s];
        if (sh.segIdx === segIdx) {
          // Ship was on the removed loop closing edge — place safely on start/end
          if (sh.t < 0.5) {
            sh.segIdx = n - 2;
            sh.t = 1;
            sh.dir = -1;
          } else {
            sh.segIdx = 0;
            sh.t = 0;
            sh.dir = 1;
          }
        } else {
          sh.segIdx = (sh.segIdx - segIdx - 1 + n) % n;
          if (sh.segIdx >= n - 1) sh.segIdx = n - 2;
        }
        sh.trail = [];
      }

      this.onEvent('snip', { routeId: routeId, segIdx: segIdx, brokenLoop: true });
      return { ok: true, action: 'break_loop', routeId: routeId };
    }

    // Open line
    var len = route.nodes.length;
    if (len <= 2) {
      return this.clearRoute(routeId);
    }

    if (segIdx === 0) {
      route.nodes.shift();
      for (var i = 0; i < route.ships.length; i++) {
        var sh0 = route.ships[i];
        if (sh0.segIdx === 0) {
          sh0.segIdx = 0;
          sh0.t = 0;
          sh0.dir = 1;
          sh0.trail = [];
        } else {
          sh0.segIdx -= 1;
        }
      }
    } else if (segIdx === len - 2) {
      route.nodes.pop();
      var maxSeg = route.nodes.length - 2;
      for (var j = 0; j < route.ships.length; j++) {
        var sh1 = route.ships[j];
        if (sh1.segIdx > maxSeg) {
          sh1.segIdx = maxSeg;
          sh1.t = 1;
          sh1.dir = -1;
          sh1.trail = [];
        }
      }
    } else {
      // Interior segment: keep whichever side has more islands
      var leftCount = segIdx + 1;
      var rightCount = len - (segIdx + 1);
      if (leftCount >= rightCount) {
        route.nodes = route.nodes.slice(0, segIdx + 1);
        var newMax = route.nodes.length - 2;
        for (var a = 0; a < route.ships.length; a++) {
          var sha = route.ships[a];
          if (sha.segIdx > newMax) {
            sha.segIdx = newMax;
            sha.t = 1;
            sha.dir = -1;
            sha.trail = [];
          }
        }
      } else {
        var cut = segIdx + 1;
        route.nodes = route.nodes.slice(cut);
        for (var b = 0; b < route.ships.length; b++) {
          var shb = route.ships[b];
          if (shb.segIdx < cut) {
            shb.segIdx = 0;
            shb.t = 0;
            shb.dir = 1;
            shb.trail = [];
          } else {
            shb.segIdx -= cut;
          }
        }
      }
    }

    this.onEvent('snip', { routeId: routeId, segIdx: segIdx });
    return { ok: true, action: 'trim', routeId: routeId };
  };

  /* ==================== AIRSHIP FLEET MANAGEMENT ==================== */
  CloudHarborSim.prototype.spawnShipOnRoute = function (routeId, segIdx, initialT) {
    var route = this.routes[routeId];
    if (!route || route.nodes.length < 2) return null;
    var sc = this.getSegmentCount(route);
    var sIdx = clamp(segIdx || 0, 0, Math.max(0, sc - 1));
    var t = clamp(initialT !== undefined ? initialT : 0.05, 0, 1);
    var bez = this.getSegmentBezier(routeId, sIdx, false);
    var pt = bez ? evalQuadBezier(bez.ax, bez.ay, bez.cx, bez.cy, bez.bx, bez.by, t) : { x: 640, y: 360, angle: 0 };

    var ship = {
      id: this.nextShipId++,
      routeId: routeId,
      segIdx: sIdx,
      t: t,
      dir: 1,
      dockTimer: 0,
      passengers: [],
      x: pt.x,
      y: pt.y,
      angle: pt.angle,
      trail: [],
      lastDockedNode: -1
    };
    route.ships.push(ship);
    return ship;
  };

  CloudHarborSim.prototype.addShipToRoute = function (routeId) {
    var route = this.routes[routeId];
    if (!route || !route.unlocked || route.nodes.length < 2) return false;
    if (this.reserveShips <= 0) return false;
    this.reserveShips--;
    var sc = this.getSegmentCount(route);
    var offsetSeg = route.ships.length % sc;
    var ship = this.spawnShipOnRoute(routeId, offsetSeg, route.ships.length % 2 === 0 ? 0.1 : 0.85);
    if (ship && route.ships.length % 2 === 1) ship.dir = -1;
    this.onEvent('fleetChanged', {});
    this.onEvent('weave', { routeId: routeId, action: 'add_ship' });
    return true;
  };

  CloudHarborSim.prototype.removeShipFromRoute = function (routeId) {
    var route = this.routes[routeId];
    if (!route || route.ships.length <= 1) return false;
    var removed = route.ships.pop();
    this.rescueShipPassengers(removed);
    this.reserveShips++;
    this.onEvent('fleetChanged', {});
    this.onEvent('snip', { routeId: routeId, removedShip: true });
    return true;
  };

  /* ==================== TUTORIAL PROGRESSION ==================== */
  CloudHarborSim.prototype.checkTutorialProgress = function () {
    if (!this.tutorial.active) return;

    if (this.tutorial.step === 1) {
      // Completed as soon as Star (0) and Circle (1) are connected by any route!
      for (var i = 0; i < this.routes.length; i++) {
        var r = this.routes[i];
        if (r.nodes.length >= 2 && r.nodes.indexOf(0) !== -1 && r.nodes.indexOf(1) !== -1) {
          this.tutorial.step = 2;
          // Position the freshly launched ship right near Star Island to pick up & sail smoothly!
          if (r.ships.length > 0) {
            var sh = r.ships[0];
            var starIdx = r.nodes.indexOf(0);
            sh.segIdx = 0;
            sh.t = starIdx === 0 ? 0.02 : 0.98;
            sh.dir = starIdx === 0 ? 1 : -1;
            this.handleShipArrival(r, sh, starIdx);
          }
          this.onEvent('tutorialAdvance', { step: 2 });
          return;
        }
      }
    } else if (this.tutorial.step === 2) {
      // Completed automatically on first lantern delivery!
      if (this.deliveries >= 1) {
        this.tutorial.step = 3;
        var tri = this.addIsland(640, 490, 'triangle', false);
        this.addLanternToIsland(tri, 'star');
        var starIsl = this.getIsland(0);
        if (starIsl) this.addLanternToIsland(starIsl, 'triangle');
        var circleIsl = this.getIsland(1);
        if (circleIsl) this.addLanternToIsland(circleIsl, 'triangle');
        this.onEvent('islandEmerge', { island: tri });
        this.onEvent('tutorialAdvance', { step: 3 });
        return;
      }
    } else if (this.tutorial.step === 3) {
      // Completed as soon as Triangle (2) is connected to the sky-current network!
      for (var j = 0; j < this.routes.length; j++) {
        var rt = this.routes[j];
        if (rt.nodes.length >= 2 && rt.nodes.indexOf(2) !== -1) {
          this.tutorial.active = false;
          this.tutorial.step = 0;
          this.tutorial.completed = true;
          writeStorage(STORAGE_KEYS.tutorialSeen, '1');
          this.onEvent('tutorialComplete', { skipped: false });
          return;
        }
      }
    }
  };

  /* ==================== UPGRADES ==================== */
  CloudHarborSim.prototype.getNextLockedRoute = function () {
    for (var i = 0; i < this.routes.length; i++) {
      if (!this.routes[i].unlocked) return this.routes[i];
    }
    return null;
  };

  CloudHarborSim.prototype.buildUpgradeChoices = function () {
    var pool = [];
    var lockedRoute = this.getNextLockedRoute();

    if (lockedRoute) {
      pool.push({
        id: 'new_route',
        title: 'New Route: ' + lockedRoute.name,
        tag: '+1 Color & +1 Airship',
        accent: lockedRoute.color,
        desc: 'Unlock the ' + lockedRoute.name + ' Sky-Current and receive a fresh Paper-Wing Airship.'
      });
    }

    pool.push({
      id: 'new_airship',
      title: 'New Paper-Wing Airship',
      tag: '+1 Fleet Airship',
      accent: '#ffe28a',
      desc: 'Add an extra Airship to glide across your busiest Sky-Current route.'
    });

    pool.push({
      id: 'faster_sails',
      title: 'Faster Sky-Sails',
      tag: '+22% Sail Speed',
      accent: '#7ce8ff',
      desc: 'Catch stronger twilight tailwinds so every airship sails and docks noticeably faster.'
    });

    pool.push({
      id: 'hub_capacity',
      title: 'Hub Capacity Boost',
      tag: '+2 Dock Capacity',
      accent: '#82f5c5',
      desc: 'Expand lantern docks on all islands (+3 on multi-route hubs) and calm busy rings.'
    });

    // Pick 2 distinct upgrades (favor offering New Route early when available)
    var chosen = [];
    if (lockedRoute && (this.week <= 3 || Math.random() < 0.65)) {
      chosen.push(pool.shift());
    }
    while (chosen.length < 2 && pool.length > 0) {
      var pickIdx = Math.floor(Math.random() * pool.length);
      chosen.push(pool.splice(pickIdx, 1)[0]);
    }
    return chosen;
  };

  CloudHarborSim.prototype.triggerUpgradeModal = function () {
    this.pendingUpgradeChoices = this.buildUpgradeChoices();
    this.phase = 'upgrade';
    this.onEvent('upgradeReady', { week: this.week, choices: this.pendingUpgradeChoices });
  };

  CloudHarborSim.prototype.applyUpgrade = function (upgradeId) {
    if (upgradeId === 'new_route') {
      var locked = this.getNextLockedRoute();
      if (locked) {
        locked.unlocked = true;
        this.selectedRouteId = locked.id;
      }
      this.reserveShips += 1;
    } else if (upgradeId === 'new_airship') {
      // Auto-deploy onto the busiest active route if all unlocked routes already have ships, else reserve
      var busiest = null;
      var maxLoad = -1;
      var hasEmptyUnlocked = false;
      for (var i = 0; i < this.routes.length; i++) {
        var r = this.routes[i];
        if (r.unlocked && r.nodes.length === 0) hasEmptyUnlocked = true;
        if (r.nodes.length >= 2) {
          var load = 0;
          for (var n = 0; n < r.nodes.length; n++) {
            var isl = this.getIsland(r.nodes[n]);
            if (isl) load += isl.waiting.length;
          }
          var score = load / Math.max(1, r.ships.length);
          if (score > maxLoad) {
            maxLoad = score;
            busiest = r;
          }
        }
      }
      this.reserveShips += 1;
      if (busiest && !hasEmptyUnlocked) {
        this.addShipToRoute(busiest.id);
      }
    } else if (upgradeId === 'faster_sails') {
      this.fasterSailsLevel += 1;
      this.shipSpeedMult = +(1.0 + this.fasterSailsLevel * 0.22).toFixed(2);
    } else if (upgradeId === 'hub_capacity') {
      this.hubBoostLevel += 1;
      this.baseIslandCapacity += 2;
      // Gentle calming wave across all islands
      for (var k = 0; k < this.islands.length; k++) {
        this.islands[k].overflow = Math.max(0, this.islands[k].overflow * 0.45);
      }
    }

    this.pendingUpgradeChoices = [];
    this.phase = 'playing';
    this.onEvent('upgradeApplied', { upgradeId: upgradeId });
    this.onEvent('fleetChanged', {});
  };

  /* ==================== ISLAND & LANTERN SPAWNING ==================== */
  CloudHarborSim.prototype.pickNewIslandShape = function () {
    // Guarantee Diamond appears as the 4th island so all 4 shapes enter early!
    var counts = { star: 0, circle: 0, triangle: 0, diamond: 0 };
    for (var i = 0; i < this.islands.length; i++) {
      counts[this.islands[i].shape]++;
    }
    if (counts.diamond === 0) return 'diamond';

    // Weighted balance favoring scarce shapes while keeping outer circles/triangles lively
    var weights = [
      { shape: 'circle', w: 3.0 / (counts.circle + 0.7) },
      { shape: 'triangle', w: 2.8 / (counts.triangle + 0.7) },
      { shape: 'star', w: 2.0 / (counts.star + 0.8) },
      { shape: 'diamond', w: 1.8 / (counts.diamond + 0.8) }
    ];
    var total = 0;
    for (var j = 0; j < weights.length; j++) total += weights[j].w;
    var r = Math.random() * total;
    for (var k = 0; k < weights.length; k++) {
      r -= weights[k].w;
      if (r <= 0) return weights[k].shape;
    }
    return 'circle';
  };

  CloudHarborSim.prototype.spawnNewIsland = function () {
    if (this.islands.length >= 13) return null;

    var minDist = this.islands.length < 9 ? 168 : 136;
    var bestX = 640;
    var bestY = 340;
    var bestClearance = -1;

    // Sample candidate points in safe sky bounds (avoiding top HUD & bottom dock)
    for (var attempt = 0; attempt < 48; attempt++) {
      var cx = 145 + Math.random() * (WORLD_W - 290);
      var cy = 148 + Math.random() * (WORLD_H - 298);
      var nearest = Infinity;
      for (var i = 0; i < this.islands.length; i++) {
        var d = dist(cx, cy, this.islands[i].x, this.islands[i].y);
        if (d < nearest) nearest = d;
      }
      if (nearest >= minDist) {
        bestX = cx;
        bestY = cy;
        bestClearance = nearest;
        break;
      }
      if (nearest > bestClearance) {
        bestClearance = nearest;
        bestX = cx;
        bestY = cy;
      }
    }

    if (bestClearance < 105) return null;

    var shape = this.pickNewIslandShape();
    var island = this.addIsland(Math.round(bestX), Math.round(bestY), shape, false);

    // Give the newly risen island 1 welcoming lantern right away
    var otherShapes = this.getAvailableShapesExcept(shape);
    if (otherShapes.length > 0) {
      this.addLanternToIsland(island, otherShapes[Math.floor(Math.random() * otherShapes.length)]);
    }

    this.onEvent('islandEmerge', { island: island });
    return island;
  };

  CloudHarborSim.prototype.getAvailableShapesExcept = function (excludeShape) {
    var set = [];
    for (var i = 0; i < this.islands.length; i++) {
      var sh = this.islands[i].shape;
      if (sh !== excludeShape && set.indexOf(sh) === -1) {
        set.push(sh);
      }
    }
    return set;
  };

  CloudHarborSim.prototype.spawnRandomLantern = function () {
    if (this.islands.length < 2) return null;

    // Choose a source island (in Zen Breeze, prefer islands below capacity so docks stay serene)
    var candidates = [];
    for (var i = 0; i < this.islands.length; i++) {
      var isl = this.islands[i];
      var cap = this.getIslandCapacity(isl.id);
      if (this.mode === 'zen' && isl.waiting.length >= cap) continue;
      if (this.mode === 'rush' && isl.waiting.length >= cap + 5) continue;
      candidates.push(isl);
    }
    if (candidates.length === 0) return null;

    var source = candidates[Math.floor(Math.random() * candidates.length)];
    var targets = this.getAvailableShapesExcept(source.shape);
    if (targets.length === 0) return null;

    var targetShape = targets[Math.floor(Math.random() * targets.length)];
    var lantern = this.addLanternToIsland(source, targetShape);
    this.onEvent('lanternSpawn', { island: source, lantern: lantern });
    return lantern;
  };

  /* ==================== AIRSHIP ARRIVAL & SIMULATION STEP ==================== */
  CloudHarborSim.prototype.handleShipArrival = function (route, ship, nodeIdx) {
    var islandId = route.nodes[nodeIdx];
    var island = this.getIsland(islandId);
    if (!island) return;

    // 1. Flip direction BEFORE boarding if at an open-line terminal
    if (!route.isLoop) {
      if (nodeIdx === 0) ship.dir = 1;
      else if (nodeIdx === route.nodes.length - 1) ship.dir = -1;
    }

    var activity = false;

    // 2. Disembark (Deliver or Hub Transfer)
    var remainingPassengers = [];
    for (var p = 0; p < ship.passengers.length; p++) {
      var pass = ship.passengers[p];
      var decision = this.evaluateDisembark(route, islandId, pass.targetShape);
      if (decision === 'deliver') {
        activity = true;
        this.deliveries += 1;
        if (this.comboTimer > 0) {
          this.combo += 1;
        } else {
          this.combo = 1;
        }
        this.comboTimer = 3.8;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;

        island.deliverFlash = 1;

        if (this.mode === 'rush' && this.deliveries > this.bestScore) {
          this.bestScore = this.deliveries;
          writeStorage(STORAGE_KEYS.bestScore, this.bestScore);
        }

        this.onEvent('delivery', {
          island: island,
          ship: ship,
          route: route,
          shape: pass.targetShape,
          combo: this.combo,
          deliveries: this.deliveries
        });

        this.checkTutorialProgress();
      } else if (decision === 'transfer') {
        activity = true;
        pass.pop = 0;
        island.waiting.push(pass);
        this.onEvent('transfer', {
          island: island,
          ship: ship,
          route: route,
          shape: pass.targetShape
        });
      } else {
        remainingPassengers.push(pass);
      }
    }
    ship.passengers = remainingPassengers;

    // 3. Board matching lanterns waiting at this island
    if (ship.passengers.length < this.shipCapacity && island.waiting.length > 0) {
      var stillWaiting = [];
      for (var w = 0; w < island.waiting.length; w++) {
        var lantern = island.waiting[w];
        if (
          ship.passengers.length < this.shipCapacity &&
          this.shouldBoardShip(route, nodeIdx, ship.dir, lantern.targetShape)
        ) {
          ship.passengers.push(lantern);
          activity = true;
          this.onEvent('pickup', {
            island: island,
            ship: ship,
            route: route,
            shape: lantern.targetShape
          });
        } else {
          stillWaiting.push(lantern);
        }
      }
      island.waiting = stillWaiting;
    }

    ship.dockTimer = (activity ? 0.22 : 0.05) / this.shipSpeedMult;
  };

  CloudHarborSim.prototype.stepShips = function (dt) {
    var baseSpeed = 168 * this.shipSpeedMult;

    for (var rIdx = 0; rIdx < this.routes.length; rIdx++) {
      var route = this.routes[rIdx];
      var sc = this.getSegmentCount(route);
      if (sc <= 0) continue;

      for (var sIdx = 0; sIdx < route.ships.length; sIdx++) {
        var ship = route.ships[sIdx];

        if (ship.segIdx >= sc) {
          ship.segIdx = sc - 1;
          ship.t = 1;
        }
        if (ship.segIdx < 0) {
          ship.segIdx = 0;
          ship.t = 0;
        }

        if (ship.dockTimer > 0) {
          ship.dockTimer -= dt;
        } else {
          var bez = this.getSegmentBezier(route.id, ship.segIdx, false);
          if (!bez) continue;

          // Gentle station ease-in/out while maintaining smooth cruising speed
          var edgeEase = 0.65 + 0.55 * Math.sin(clamp(ship.t, 0, 1) * Math.PI);
          var dtNorm = (baseSpeed * edgeEase * dt) / Math.max(45, bez.length);
          ship.t += ship.dir * dtNorm;

          // Handle reaching end of segment
          if (ship.t >= 1) {
            var arrivedNodeIdx = (ship.segIdx + 1) % route.nodes.length;
            ship.t = 1;
            this.handleShipArrival(route, ship, arrivedNodeIdx);

            if (route.isLoop) {
              ship.segIdx = arrivedNodeIdx;
              ship.t = 0;
            } else if (arrivedNodeIdx < route.nodes.length - 1) {
              ship.segIdx = arrivedNodeIdx;
              ship.t = 0;
            } else {
              // Bounced at tail terminal; handleShipArrival already set ship.dir = -1
              ship.t = 1;
            }
          } else if (ship.t <= 0) {
            var arrivedStartIdx = ship.segIdx;
            ship.t = 0;
            this.handleShipArrival(route, ship, arrivedStartIdx);

            if (route.isLoop) {
              ship.segIdx = (arrivedStartIdx - 1 + route.nodes.length) % route.nodes.length;
              ship.t = 1;
            } else if (arrivedStartIdx > 0) {
              ship.segIdx = arrivedStartIdx - 1;
              ship.t = 1;
            } else {
              // Bounced at head terminal; handleShipArrival already set ship.dir = +1
              ship.t = 0;
            }
          }
        }

        // Update world coordinates + smooth tangent heading
        var curBez = this.getSegmentBezier(route.id, ship.segIdx, true);
        if (curBez) {
          var pos = evalQuadBezier(curBez.ax, curBez.ay, curBez.cx, curBez.cy, curBez.bx, curBez.by, clamp(ship.t, 0, 1));
          ship.x = pos.x;
          ship.y = pos.y;
          ship.angle = ship.dir > 0 ? pos.angle : pos.angle + Math.PI;

          // Record silky ribbon wake
          if (ship.trail.length === 0 || dist(ship.x, ship.y, ship.trail[ship.trail.length - 1].x, ship.trail[ship.trail.length - 1].y) > 5) {
            ship.trail.push({ x: ship.x, y: ship.y });
            if (ship.trail.length > 16) ship.trail.shift();
          }
        }
      }
    }
  };

  CloudHarborSim.prototype.step = function (rawDt) {
    var clampedRaw = Math.min(0.05, Math.max(0, rawDt));
    this.visualTime += clampedRaw;

    // Keep island animations flowing gently even on title/pause
    for (var i = 0; i < this.islands.length; i++) {
      var isl = this.islands[i];
      if (isl.emerge < 1) isl.emerge = Math.min(1, isl.emerge + clampedRaw * 1.9);
      if (isl.deliverFlash > 0) isl.deliverFlash = Math.max(0, isl.deliverFlash - clampedRaw * 2.4);
      for (var w = 0; w < isl.waiting.length; w++) {
        if (isl.waiting[w].pop < 1) {
          isl.waiting[w].pop = Math.min(1, isl.waiting[w].pop + clampedRaw * 3.8);
        }
      }
    }

    // Scenic backdrop motion on title screen
    if (this.phase === 'title') {
      this.stepShips(clampedRaw * 0.65);
      return;
    }

    if (this.phase !== 'playing' || this.paused) {
      return;
    }

    var dt = clampedRaw * this.speedMult;
    this.time += dt;

    // Combo decay timer
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboTimer = 0;
        this.combo = 0;
      }
    }

    // Move paper-wing airships
    this.stepShips(dt);

    // During interactive tutorial, hold day timer & overflow so player learns peacefully
    if (this.tutorial.active) {
      // Gentle lantern replenishment during Step 3 so routes immediately feel alive
      if (this.tutorial.step === 3) {
        this.lanternSpawnTimer -= dt;
        if (this.lanternSpawnTimer <= 0) {
          this.lanternSpawnTimer = 4.2;
          var totalWait = 0;
          for (var ti = 0; ti < this.islands.length; ti++) totalWait += this.islands[ti].waiting.length;
          if (totalWait < 6) this.spawnRandomLantern();
        }
      }
      return;
    }

    // Day & Week progression
    this.dayTimer += dt;
    while (this.dayTimer >= this.daySeconds) {
      this.dayTimer -= this.daySeconds;
      this.day += 1;
      if (this.mode === 'rush' && this.day > this.bestDays) {
        this.bestDays = this.day;
        writeStorage(STORAGE_KEYS.bestDays, this.bestDays);
      }

      var newWeek = Math.floor((this.day - 1) / this.daysPerWeek) + 1;
      if (newWeek > this.week) {
        this.week = newWeek;
        this.firstUpgradeDone = true;
        this.triggerUpgradeModal();
        return;
      }
    }

    // Early Week 1 reward if player reaches 14 deliveries briskly
    if (!this.firstUpgradeDone && this.deliveries >= 14) {
      this.firstUpgradeDone = true;
      this.triggerUpgradeModal();
      return;
    }

    // Lantern spawning cadence
    this.lanternSpawnTimer -= dt;
    if (this.lanternSpawnTimer <= 0) {
      this.spawnRandomLantern();
      if (this.mode === 'rush') {
        var rushInterval = Math.max(1.08, 2.95 - (this.day - 1) * 0.085);
        this.lanternSpawnTimer = rushInterval * (0.85 + Math.random() * 0.3);
      } else {
        var zenInterval = Math.max(1.85, 2.75 - (this.day - 1) * 0.03);
        this.lanternSpawnTimer = zenInterval * (0.85 + Math.random() * 0.3);
      }
    }

    // New Sky Island emergence cadence
    this.islandSpawnTimer -= dt;
    if (this.islandSpawnTimer <= 0) {
      this.spawnNewIsland();
      this.islandSpawnTimer = this.mode === 'rush' ? 21.0 : 25.0;
    }

    // Zen Breeze soothing ambient wind-chime
    if (this.mode === 'zen') {
      this.zenChimeTimer -= dt;
      if (this.zenChimeTimer <= 0) {
        this.zenChimeTimer = 7.5 + Math.random() * 5.0;
        this.onEvent('zenChime', {});
      }
    }

    // Harbor Rush overflow ring dynamics (Zen Breeze has ZERO overflow / game over!)
    if (this.mode === 'rush') {
      for (var k = 0; k < this.islands.length; k++) {
        var island = this.islands[k];
        var cap = this.getIslandCapacity(island.id);
        var excess = island.waiting.length - cap;

        if (excess > 0) {
          var fillRate = (1 + (excess - 1) * 0.22) / 16.5;
          island.overflow = Math.min(1, island.overflow + dt * fillRate);

          if (island.overflow >= 0.78 && island.lastWarnLevel < 2) {
            island.lastWarnLevel = 2;
            this.onEvent('warning', { island: island, severe: true });
          } else if (island.overflow >= 0.45 && island.lastWarnLevel < 1) {
            island.lastWarnLevel = 1;
            this.onEvent('warning', { island: island, severe: false });
          }

          if (island.overflow >= 1) {
            this.phase = 'gameover';
            this.overflowIslandId = island.id;
            var isNewBest = this.deliveries >= this.bestScore && this.deliveries > 0;
            if (this.deliveries > this.bestScore) {
              this.bestScore = this.deliveries;
              writeStorage(STORAGE_KEYS.bestScore, this.bestScore);
            }
            this.onEvent('gameover', {
              island: island,
              deliveries: this.deliveries,
              days: this.day,
              bestScore: this.bestScore,
              isNewBest: isNewBest
            });
            return;
          }
        } else {
          island.overflow = Math.max(0, island.overflow - dt / 5.2);
          if (island.overflow < 0.25) island.lastWarnLevel = 0;
        }
      }
    }
  };

  /* ==================== VISUAL PARTICLES & SKY RENDERER ==================== */
  function CloudHarborRenderer(canvas, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = sim;

    this.dpr = 1;
    this.viewW = WORLD_W;
    this.viewH = WORLD_H;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.particles = [];
    this.rings = [];
    this.floaters = [];

    this.stars = this.generateStars(72);
    this.clouds = this.generateClouds();

    // Pointer interaction state rendered on canvas
    this.dragState = null; // { mode: 'island'|'segment', routeId, fromIslandId, segIdx, wx, wy, hoverIslandId }
    this.hoverIslandId = null;
    this.hoverSegment = null;
    this.snipMode = false;

    this.resize();
  }

  CloudHarborRenderer.prototype.generateStars = function (count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      list.push({
        x: Math.random(),
        y: Math.random() * 0.72,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.9 + Math.random() * 1.8,
        twinkle: Math.random() < 0.24
      });
    }
    return list;
  };

  CloudHarborRenderer.prototype.generateClouds = function () {
    var layers = [
      { count: 6, speed: 6, yMin: 0.14, yMax: 0.56, scale: 1.25, color: 'rgba(67, 46, 108, 0.34)' },
      { count: 7, speed: 11, yMin: 0.26, yMax: 0.78, scale: 1.0, color: 'rgba(104, 68, 128, 0.24)' },
      { count: 6, speed: 17, yMin: 0.58, yMax: 0.94, scale: 1.35, color: 'rgba(255, 176, 152, 0.11)' }
    ];
    var list = [];
    for (var l = 0; l < layers.length; l++) {
      var cfg = layers[l];
      for (var i = 0; i < cfg.count; i++) {
        list.push({
          x: (i / cfg.count) * (WORLD_W + 460) - 200 + Math.random() * 120,
          y: (cfg.yMin + Math.random() * (cfg.yMax - cfg.yMin)) * WORLD_H,
          speed: cfg.speed * (0.8 + Math.random() * 0.4),
          scale: cfg.scale * (0.78 + Math.random() * 0.48),
          color: cfg.color,
          puffs: [
            { ox: -44, oy: 8, rx: 46, ry: 22 },
            { ox: -8, oy: -6, rx: 58, ry: 28 },
            { ox: 36, oy: 4, rx: 48, ry: 22 },
            { ox: 6, oy: 12, rx: 66, ry: 20 }
          ]
        });
      }
    }
    return list;
  };

  CloudHarborRenderer.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    this.viewW = Math.max(320, rect.width || window.innerWidth || WORLD_W);
    this.viewH = Math.max(200, rect.height || window.innerHeight || WORLD_H);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);

    this.scale = Math.min(this.viewW / WORLD_W, this.viewH / WORLD_H);
    this.offsetX = (this.viewW - WORLD_W * this.scale) * 0.5;
    this.offsetY = (this.viewH - WORLD_H * this.scale) * 0.5;
  };

  CloudHarborRenderer.prototype.screenToWorld = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    var sx = clientX - rect.left;
    var sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale
    };
  };

  CloudHarborRenderer.prototype.spawnSparkles = function (x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      var spd = 34 + Math.random() * 78;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.4,
        r: 2 + Math.random() * 2.6,
        color: color
      });
    }
  };

  CloudHarborRenderer.prototype.spawnRing = function (x, y, color, maxRadius) {
    this.rings.push({
      x: x,
      y: y,
      color: color,
      life: 0,
      maxLife: 0.72,
      maxR: maxRadius || 62
    });
  };

  CloudHarborRenderer.prototype.spawnFloater = function (x, y, text, color) {
    this.floaters.push({
      x: x,
      y: y,
      text: text,
      color: color || '#ffe28a',
      life: 0,
      maxLife: 1.05
    });
  };

  CloudHarborRenderer.prototype.updateEffects = function (dt) {
    var i;
    for (i = 0; i < this.clouds.length; i++) {
      var cl = this.clouds[i];
      cl.x += cl.speed * dt;
      if (cl.x > WORLD_W + 240) {
        cl.x = -240;
      }
    }

    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.95;
        p.vy *= 0.95;
      }
    }

    for (i = this.rings.length - 1; i >= 0; i--) {
      var rg = this.rings[i];
      rg.life += dt;
      if (rg.life >= rg.maxLife) this.rings.splice(i, 1);
    }

    for (i = this.floaters.length - 1; i >= 0; i--) {
      var fl = this.floaters[i];
      fl.life += dt;
      fl.y -= 26 * dt;
      if (fl.life >= fl.maxLife) this.floaters.splice(i, 1);
    }
  };

  CloudHarborRenderer.prototype.traceRoundedRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  /* Draw crisp vector geometric icon for Star, Circle, Triangle, Diamond */
  CloudHarborRenderer.prototype.drawShapeSymbol = function (ctx, shapeId, x, y, size, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();

    if (shapeId === 'star') {
      var spikes = 5;
      var outer = size;
      var inner = size * 0.46;
      for (var i = 0; i < spikes * 2; i++) {
        var r = i % 2 === 0 ? outer : inner;
        var a = -Math.PI / 2 + (i * Math.PI) / spikes;
        var px = Math.cos(a) * r;
        var py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shapeId === 'circle') {
      ctx.arc(0, 0, size * 0.82, 0, Math.PI * 2);
    } else if (shapeId === 'triangle') {
      var h = size * 0.95;
      ctx.moveTo(0, -h);
      ctx.lineTo(size * 0.92, h * 0.78);
      ctx.lineTo(-size * 0.92, h * 0.78);
      ctx.closePath();
    } else if (shapeId === 'diamond') {
      ctx.moveTo(0, -size * 1.02);
      ctx.lineTo(size * 0.84, 0);
      ctx.lineTo(0, size * 1.02);
      ctx.lineTo(-size * 0.84, 0);
      ctx.closePath();
    }

    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(1, size * 0.14);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  };

  CloudHarborRenderer.prototype.drawBackdrop = function (ctx) {
    var w = this.viewW;
    var h = this.viewH;
    var t = this.sim.visualTime;

    // Twilight-lavender to warm dusk-plum sky gradient
    var skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#141229');
    skyGrad.addColorStop(0.52, '#21193b');
    skyGrad.addColorStop(0.84, '#2a1e44');
    skyGrad.addColorStop(1, '#3b2448');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Warm sunset-peach atmospheric horizon bloom
    var sunGrad = ctx.createRadialGradient(w * 0.5, h * 1.08, 10, w * 0.5, h * 0.98, Math.max(w, h) * 0.68);
    sunGrad.addColorStop(0, 'rgba(255, 174, 138, 0.24)');
    sunGrad.addColorStop(0.45, 'rgba(218, 138, 168, 0.10)');
    sunGrad.addColorStop(1, 'rgba(42, 30, 68, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    // Soft distant pastel crescent moon (top-right atmosphere)
    var moonX = w * 0.84;
    var moonY = h * 0.18;
    ctx.save();
    var moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 64);
    moonGlow.addColorStop(0, 'rgba(255, 232, 198, 0.22)');
    moonGlow.addColorStop(1, 'rgba(255, 232, 198, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 214, 0.65)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#191431';
    ctx.beginPath();
    ctx.arc(moonX + 6, moonY - 4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Twinkling twilight stars
    ctx.save();
    for (var i = 0; i < this.stars.length; i++) {
      var st = this.stars[i];
      var alpha = 0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
      var sx = st.x * w;
      var sy = st.y * h;
      ctx.fillStyle = 'rgba(255, 244, 230, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();

      if (st.twinkle && alpha > 0.56) {
        ctx.strokeStyle = 'rgba(255, 232, 196, ' + (alpha * 0.45).toFixed(3) + ')';
        ctx.lineWidth = 0.9;
        var arm = st.r * 3.4;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  CloudHarborRenderer.prototype.drawClouds = function (ctx) {
    ctx.save();
    for (var i = 0; i < this.clouds.length; i++) {
      var cl = this.clouds[i];
      ctx.fillStyle = cl.color;
      ctx.beginPath();
      for (var p = 0; p < cl.puffs.length; p++) {
        var pf = cl.puffs[p];
        ctx.moveTo(cl.x + pf.ox * cl.scale + pf.rx * cl.scale, cl.y + pf.oy * cl.scale);
        ctx.ellipse(
          cl.x + pf.ox * cl.scale,
          cl.y + pf.oy * cl.scale,
          pf.rx * cl.scale,
          pf.ry * cl.scale,
          0,
          0,
          Math.PI * 2
        );
      }
      ctx.fill();
    }
    ctx.restore();
  };

  CloudHarborRenderer.prototype.drawRoutes = function (ctx) {
    var t = this.sim.visualTime;

    for (var rIdx = 0; rIdx < this.sim.routes.length; rIdx++) {
      var route = this.sim.routes[rIdx];
      var sc = this.sim.getSegmentCount(route);
      if (sc <= 0) continue;

      var isSelected = route.id === this.sim.selectedRouteId;

      for (var s = 0; s < sc; s++) {
        var bez = this.sim.getSegmentBezier(route.id, s, true);
        if (!bez) continue;

        var isHoveredSnip =
          this.hoverSegment &&
          this.hoverSegment.routeId === route.id &&
          this.hoverSegment.segIdx === s &&
          (this.snipMode || !this.dragState);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Soft outer pastel-neon sky glow
        ctx.beginPath();
        ctx.moveTo(bez.ax, bez.ay);
        ctx.quadraticCurveTo(bez.cx, bez.cy, bez.bx, bez.by);
        ctx.strokeStyle = isHoveredSnip && this.snipMode ? 'rgba(255, 130, 160, 0.55)' : route.glow;
        ctx.lineWidth = isSelected ? 17 : 13;
        ctx.globalAlpha = isSelected ? 0.34 : 0.22;
        ctx.stroke();

        // Main pastel-neon ribbon
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = isHoveredSnip && this.snipMode ? '#ff8ca8' : route.color;
        ctx.lineWidth = isSelected ? 7.2 : 5.8;
        ctx.stroke();

        // Flowing wind-current dashed shimmer filament
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = route.core;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([8, 16]);
        ctx.lineDashOffset = -t * 36;
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.restore();
      }

      // Draw gentle glowing endpoint rings on open-line terminals so players know they can drag to extend!
      if (!route.isLoop && route.nodes.length >= 2) {
        var ends = [route.nodes[0], route.nodes[route.nodes.length - 1]];
        for (var e = 0; e < ends.length; e++) {
          var endIsl = this.sim.getIsland(ends[e]);
          if (!endIsl) continue;
          var ey = this.sim.getIslandBobY(endIsl);
          var pulse = 0.5 + 0.5 * Math.sin(t * 2.8 + route.id + e);
          ctx.save();
          ctx.beginPath();
          ctx.arc(endIsl.x, ey, endIsl.radius + 7 + (isSelected ? pulse * 2.5 : 0), 0, Math.PI * 2);
          ctx.strokeStyle = route.color;
          ctx.lineWidth = isSelected ? 2.4 : 1.5;
          ctx.globalAlpha = isSelected ? 0.65 : 0.3;
          ctx.setLineDash([5, 6]);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  };

  CloudHarborRenderer.prototype.drawDragPreview = function (ctx) {
    if (!this.dragState) return;
    var route = this.sim.routes[this.dragState.routeId];
    if (!route) return;

    var targetX = this.dragState.wx;
    var targetY = this.dragState.wy;
    var snapIsl = this.dragState.hoverIslandId !== null ? this.sim.getIsland(this.dragState.hoverIslandId) : null;
    if (snapIsl) {
      targetX = snapIsl.x;
      targetY = this.sim.getIslandBobY(snapIsl);
    }

    ctx.save();
    ctx.lineCap = 'round';

    if (this.dragState.mode === 'island') {
      var fromIsl = this.sim.getIsland(this.dragState.fromIslandId);
      if (!fromIsl) {
        ctx.restore();
        return;
      }
      var fx = fromIsl.x;
      var fy = this.sim.getIslandBobY(fromIsl);
      var mx = (fx + targetX) * 0.5;
      var my = (fy + targetY) * 0.5 - Math.min(24, dist(fx, fy, targetX, targetY) * 0.08);

      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(mx, my, targetX, targetY);
      ctx.strokeStyle = route.glow;
      ctx.lineWidth = 18;
      ctx.globalAlpha = 0.35;
      ctx.stroke();

      ctx.strokeStyle = route.color;
      ctx.lineWidth = 6.5;
      ctx.globalAlpha = 0.92;
      ctx.setLineDash(snapIsl ? [] : [10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (this.dragState.mode === 'segment') {
      // Bending an existing segment toward a new island!
      var ep = this.sim.getSegmentEndpoints(route, this.dragState.segIdx);
      if (ep) {
        var iA = this.sim.getIsland(ep.aId);
        var iB = this.sim.getIsland(ep.bId);
        if (iA && iB) {
          ctx.beginPath();
          ctx.moveTo(iA.x, this.sim.getIslandBobY(iA));
          ctx.lineTo(targetX, targetY);
          ctx.lineTo(iB.x, this.sim.getIslandBobY(iB));
          ctx.strokeStyle = route.color;
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.85;
          ctx.setLineDash(snapIsl ? [] : [8, 8]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    if (snapIsl) {
      ctx.beginPath();
      ctx.arc(targetX, targetY, snapIsl.radius + 11, 0, Math.PI * 2);
      ctx.strokeStyle = route.core;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.92;
      ctx.stroke();
    }

    ctx.restore();
  };

  CloudHarborRenderer.prototype.drawTutorialGuides = function (ctx) {
    if (!this.sim.tutorial.active) return;
    var t = this.sim.visualTime;
    var step = this.sim.tutorial.step;

    if (step === 1) {
      var star = this.sim.getIsland(0);
      var circle = this.sim.getIsland(1);
      if (!star || !circle) return;

      var sx = star.x;
      var sy = this.sim.getIslandBobY(star);
      var cx = circle.x;
      var cy = this.sim.getIslandBobY(circle);
      var midX = (sx + cx) * 0.5;
      var midY = (sy + cy) * 0.5 - 42;

      // Pulsing halo rings on Star & Circle islands
      var pulse = (t * 0.85) % 1;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 138, ' + ((1 - pulse) * 0.78).toFixed(3) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, star.radius + 10 + pulse * 26, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 176, 136, ' + ((1 - ((pulse + 0.5) % 1)) * 0.72).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(cx, cy, circle.radius + 10 + ((pulse + 0.5) % 1) * 24, 0, Math.PI * 2);
      ctx.stroke();

      // Animated luminous dotted arrow arc from Star -> Circle
      ctx.beginPath();
      ctx.moveTo(sx + 38, sy - 6);
      ctx.quadraticCurveTo(midX, midY, cx - 38, cy - 6);
      ctx.strokeStyle = 'rgba(255, 212, 168, 0.55)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -t * 42;
      ctx.stroke();
      ctx.setLineDash([]);

      // Gliding sparkle guide comet + arrowhead along curve
      var travel = easeInOutSine((t * 0.58) % 1);
      var pt = evalQuadBezier(sx + 38, sy - 6, midX, midY, cx - 38, cy - 6, travel);

      var g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, 18);
      g.addColorStop(0, 'rgba(255, 245, 214, 0.95)');
      g.addColorStop(0.5, 'rgba(255, 176, 136, 0.55)');
      g.addColorStop(1, 'rgba(255, 176, 136, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
      ctx.fill();

      // Crisp arrow chevron at comet head
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.fillStyle = '#fff7e8';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (step === 2) {
      // Gentle spotlight halo around the active airship
      var r0 = this.sim.routes[0];
      var ship = r0 && r0.ships[0] ? r0.ships[0] : null;
      if (!ship) {
        for (var ri = 0; ri < this.sim.routes.length; ri++) {
          if (this.sim.routes[ri].ships.length > 0) {
            ship = this.sim.routes[ri].ships[0];
            break;
          }
        }
      }
      if (ship) {
        var p2 = (t * 1.1) % 1;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 226, 138, ' + ((1 - p2) * 0.65).toFixed(3) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ship.x, ship.y, 18 + p2 * 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (step === 3) {
      var tri = this.sim.getIsland(2);
      var cIsl = this.sim.getIsland(1);
      if (!tri) return;

      var tx = tri.x;
      var ty = this.sim.getIslandBobY(tri);
      var p3 = (t * 0.9) % 1;

      ctx.save();
      ctx.strokeStyle = 'rgba(140, 230, 255, ' + ((1 - p3) * 0.85).toFixed(3) + ')';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(tx, ty, tri.radius + 10 + p3 * 28, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle guide arc from Circle -> Triangle
      if (cIsl) {
        var bx = cIsl.x;
        var by = this.sim.getIslandBobY(cIsl);
        var mx3 = (bx + tx) * 0.5 + 24;
        var my3 = (by + ty) * 0.5 + 18;
        ctx.beginPath();
        ctx.moveTo(bx - 22, by + 26);
        ctx.quadraticCurveTo(mx3, my3, tx + 28, ty - 22);
        ctx.strokeStyle = 'rgba(124, 232, 255, 0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 9]);
        ctx.lineDashOffset = -t * 36;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  };

  CloudHarborRenderer.prototype.drawIslands = function (ctx) {
    var t = this.sim.visualTime;

    for (var i = 0; i < this.sim.islands.length; i++) {
      var isl = this.sim.islands[i];
      var scale = easeOutBack(isl.emerge);
      var y = this.sim.getIslandBobY(isl);
      var x = isl.x;
      var r = isl.radius;
      var shapeDef = SHAPES[isl.shape];
      var isHub = this.sim.getConnectedRouteCount(isl.id) >= 2;
      var isHovered = this.hoverIslandId === isl.id;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Soft floating cloud cushion shadow beneath island
      ctx.fillStyle = 'rgba(13, 8, 30, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, r + 24, r * 0.95, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hub golden filigree aura when serving 2+ routes
      if (isHub) {
        ctx.strokeStyle = 'rgba(255, 226, 138, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Hover glow
      if (isHovered) {
        var hg = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r + 20);
        hg.addColorStop(0, 'rgba(255, 240, 220, 0.25)');
        hg.addColorStop(1, 'rgba(255, 240, 220, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, r + 20, 0, Math.PI * 2);
        ctx.fill();
      }

      // Monument Valley faceted floating monolith underside
      // Left dark facet
      ctx.fillStyle = '#332356';
      ctx.beginPath();
      ctx.moveTo(-r * 0.94, 4);
      ctx.lineTo(-r * 0.2, 12);
      ctx.lineTo(-2, r + 18);
      ctx.closePath();
      ctx.fill();

      // Center warm plum facet
      ctx.fillStyle = '#4e3578';
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, 12);
      ctx.lineTo(r * 0.48, 10);
      ctx.lineTo(-2, r + 18);
      ctx.closePath();
      ctx.fill();

      // Right pastel lavender highlight facet
      ctx.fillStyle = '#6c4d99';
      ctx.beginPath();
      ctx.moveTo(r * 0.48, 10);
      ctx.lineTo(r * 0.94, 4);
      ctx.lineTo(-2, r + 18);
      ctx.closePath();
      ctx.fill();

      // Delicate architectural spire / lantern tower silhouette behind island rim
      ctx.fillStyle = '#d9c5eb';
      if (isl.variant === 0) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.62, -r * 0.55);
        ctx.lineTo(-r * 0.52, -r * 1.05);
        ctx.lineTo(-r * 0.42, -r * 0.55);
        ctx.closePath();
        ctx.fill();
      } else if (isl.variant === 1) {
        ctx.fillRect(-r * 0.64, -r * 0.88, 6, 14);
        ctx.beginPath();
        ctx.arc(-r * 0.61, -r * 0.9, 4, Math.PI, 0);
        ctx.fill();
      } else if (isl.variant === 2) {
        ctx.beginPath();
        ctx.arc(-r * 0.55, -r * 0.68, 7, Math.PI, 0);
        ctx.lineTo(-r * 0.55 + 7, -r * 0.52);
        ctx.lineTo(-r * 0.55 - 7, -r * 0.52);
        ctx.closePath();
        ctx.fill();
      }

      // Sunlit warm cream terrace plateau
      var deckGrad = ctx.createLinearGradient(-r, -r, r, r);
      deckGrad.addColorStop(0, '#fff7ed');
      deckGrad.addColorStop(1, '#e8d7f5');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Delivery celebration flash rim
      if (isl.deliverFlash > 0) {
        ctx.strokeStyle = 'rgba(255, 226, 138, ' + (isl.deliverFlash * 0.95).toFixed(3) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp inner twilight medallion so geometric symbol pops cleanly
      ctx.fillStyle = '#21183d';
      ctx.beginPath();
      ctx.arc(0, 0, r - 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Subtle inner glow behind symbol
      var symGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, r - 6);
      symGlow.addColorStop(0, shapeDef.glow);
      symGlow.addColorStop(1, 'rgba(33, 24, 61, 0)');
      ctx.fillStyle = symGlow;
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Geometric Symbol Shape
      this.drawShapeSymbol(ctx, isl.shape, 0, 0, 15.5, shapeDef.color, '#fffaf2');

      // Overflow Warning Ring (Harbor Rush only!)
      if (this.sim.mode === 'rush' && isl.overflow > 0.01) {
        var warnAngle = isl.overflow * Math.PI * 2;
        var severe = isl.overflow > 0.72;
        var pulseAlpha = severe ? 0.72 + 0.28 * Math.sin(t * 9) : 0.85;

        // Track ring
        ctx.beginPath();
        ctx.arc(0, 0, r + 11.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 150, 150, 0.2)';
        ctx.lineWidth = 4.2;
        ctx.stroke();

        // Fill arc
        ctx.beginPath();
        ctx.arc(0, 0, r + 11.5, -Math.PI / 2, -Math.PI / 2 + warnAngle);
        ctx.strokeStyle = severe ? 'rgba(255, 108, 138, ' + pulseAlpha.toFixed(3) + ')' : '#ffb088';
        ctx.lineWidth = 4.8;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.restore();

      // Waiting Cargo Lanterns neatly docked beside the island!
      this.drawWaitingLanterns(ctx, isl, x, y);
    }
  };

  CloudHarborRenderer.prototype.drawWaitingLanterns = function (ctx, isl, ix, iy) {
    var count = isl.waiting.length;
    if (count === 0) return;

    var t = this.sim.visualTime;
    var cap = this.sim.getIslandCapacity(isl.id);
    var isCrowded = this.sim.mode === 'rush' && count > cap;

    // Place lantern dock on right side unless island is near right edge
    var side = ix > WORLD_W - 210 ? -1 : 1;
    var perRow = 4;

    for (var i = 0; i < count; i++) {
      var lantern = isl.waiting[i];
      var row = Math.floor(i / perRow);
      var col = i % perRow;

      var lx = ix + side * (isl.radius + 17 + col * 18);
      var ly = iy - 16 + row * 21 + Math.sin(t * 2.4 + lantern.id * 0.9) * 2.2;
      var s = easeOutBack(lantern.pop);
      var shapeDef = SHAPES[lantern.targetShape];

      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(s, s);

      // Warm floating paper lantern halo
      var lg = ctx.createRadialGradient(0, 0, 1, 0, 0, 13);
      lg.addColorStop(0, isCrowded ? 'rgba(255, 132, 152, 0.55)' : 'rgba(255, 224, 174, 0.42)');
      lg.addColorStop(1, 'rgba(255, 224, 174, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();

      // Tiny paper lantern shell (universal rounded-rect path)
      ctx.fillStyle = isCrowded ? '#3a1a38' : '#261c46';
      ctx.strokeStyle = isCrowded ? '#ff8da8' : 'rgba(255, 232, 200, 0.72)';
      ctx.lineWidth = 1.4;
      this.traceRoundedRect(ctx, -7.5, -8.5, 15, 17, 5);
      ctx.fill();
      ctx.stroke();

      // Crisp destination shape inside lantern
      this.drawShapeSymbol(ctx, lantern.targetShape, 0, 0, 5.4, shapeDef.color, null);

      ctx.restore();
    }
  };

  CloudHarborRenderer.prototype.drawAirships = function (ctx) {
    var t = this.sim.visualTime;

    for (var rIdx = 0; rIdx < this.sim.routes.length; rIdx++) {
      var route = this.sim.routes[rIdx];
      for (var sIdx = 0; sIdx < route.ships.length; sIdx++) {
        var ship = route.ships[sIdx];

        // Luminous curved wake ribbon
        if (ship.trail.length > 2) {
          ctx.save();
          ctx.lineCap = 'round';
          for (var k = 1; k < ship.trail.length; k++) {
            var frac = k / ship.trail.length;
            ctx.beginPath();
            ctx.moveTo(ship.trail[k - 1].x, ship.trail[k - 1].y);
            ctx.lineTo(ship.trail[k].x, ship.trail[k].y);
            ctx.strokeStyle = route.core;
            ctx.globalAlpha = frac * 0.32;
            ctx.lineWidth = frac * 4.5;
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);

        // Soft floating shadow beneath airship
        ctx.fillStyle = 'rgba(11, 7, 26, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Delicate swept paper wings
        var wingFlap = Math.sin(t * 7 + ship.id) * 0.9;
        ctx.fillStyle = route.color;
        ctx.beginPath();
        ctx.moveTo(-3, -4);
        ctx.lineTo(6, -15 - wingFlap);
        ctx.lineTo(2, -3);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-3, 4);
        ctx.lineTo(6, 15 + wingFlap);
        ctx.lineTo(2, 3);
        ctx.closePath();
        ctx.fill();

        // Faster Sails upgrade golden trim accent
        if (this.sim.fasterSailsLevel > 0) {
          ctx.strokeStyle = '#ffe28a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-1, -4);
          ctx.lineTo(6, -15 - wingFlap);
          ctx.moveTo(-1, 4);
          ctx.lineTo(6, 15 + wingFlap);
          ctx.stroke();
        }

        // Tail fin
        ctx.fillStyle = route.core;
        ctx.beginPath();
        ctx.moveTo(-19, -5.5);
        ctx.lineTo(-12, 0);
        ctx.lineTo(-19, 5.5);
        ctx.closePath();
        ctx.fill();

        // Sleek cream Paper-Wing Airship hull
        var hullGrad = ctx.createLinearGradient(-15, -7, 17, 7);
        hullGrad.addColorStop(0, '#f5e7f7');
        hullGrad.addColorStop(0.5, '#fff9f2');
        hullGrad.addColorStop(1, '#ffe6d4');
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = route.dark;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.bezierCurveTo(-11, -8.5, 4, -8.5, 17, 0);
        ctx.bezierCurveTo(4, 8.5, -11, 8.5, -15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Prow lantern glow
        ctx.fillStyle = '#ffe28a';
        ctx.beginPath();
        ctx.arc(13.5, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Onboard cargo lantern pips neatly lined along deck!
        var pCount = ship.passengers.length;
        if (pCount > 0) {
          var spacing = 5.6;
          var startX = -((pCount - 1) * spacing) * 0.5 - 1.5;
          for (var p = 0; p < pCount; p++) {
            var pShape = SHAPES[ship.passengers[p].targetShape];
            this.drawShapeSymbol(ctx, ship.passengers[p].targetShape, startX + p * spacing, 0, 3.0, pShape.color, '#241840');
          }
        }

        ctx.restore();
      }
    }
  };

  CloudHarborRenderer.prototype.drawEffects = function (ctx) {
    var i;
    // Concentric chime rings
    ctx.save();
    for (i = 0; i < this.rings.length; i++) {
      var rg = this.rings[i];
      var p = rg.life / rg.maxLife;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, 16 + p * rg.maxR, 0, Math.PI * 2);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(0.8, 3.2 * (1 - p));
      ctx.globalAlpha = (1 - p) * 0.72;
      ctx.stroke();
    }

    // Delivery sparkles
    for (i = 0; i < this.particles.length; i++) {
      var pt = this.particles[i];
      var a = 1 - pt.life / pt.maxLife;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * a, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating score / combo text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 15px "Avenir Next", "Nunito", system-ui, sans-serif';
    for (i = 0; i < this.floaters.length; i++) {
      var fl = this.floaters[i];
      var fa = 1 - Math.pow(fl.life / fl.maxLife, 1.4);
      ctx.globalAlpha = fa;
      ctx.fillStyle = 'rgba(18, 12, 36, 0.75)';
      ctx.fillText(fl.text, fl.x + 1, fl.y + 1.5);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.restore();
  };

  CloudHarborRenderer.prototype.render = function () {
    var ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Full-bleed twilight sky & stars
    this.drawBackdrop(ctx);

    // 2. Centered 16:9 logical sky-archipelago transform
    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    this.drawClouds(ctx);
    this.drawTutorialGuides(ctx);
    this.drawRoutes(ctx);
    this.drawDragPreview(ctx);
    this.drawIslands(ctx);
    this.drawAirships(ctx);
    this.drawEffects(ctx);

    ctx.restore();
    ctx.restore();
  };

  /* ==================== BROWSER APP CONTROLLER ==================== */
  function CloudHarborApp() {
    var self = this;
    this.canvas = document.getElementById('game-canvas');
    this.sound = new SoundEngine();

    this.sim = new CloudHarborSim({
      onEvent: function (type, payload) {
        self.handleSimEvent(type, payload);
      }
    });
    this.renderer = new CloudHarborRenderer(this.canvas, this.sim);

    this.ui = {
      hudTop: document.getElementById('hud-top'),
      routeDock: document.getElementById('route-dock'),
      modeLabel: document.getElementById('hud-mode-label'),
      modeDot: document.getElementById('hud-mode-dot'),
      deliveries: document.getElementById('hud-deliveries'),
      day: document.getElementById('hud-day'),
      week: document.getElementById('hud-week'),
      weekArc: document.getElementById('hud-week-arc'),
      bestPill: document.getElementById('hud-best-pill'),
      best: document.getElementById('hud-best'),
      comboPill: document.getElementById('hud-combo-pill'),
      comboText: document.getElementById('hud-combo-text'),
      btnSpeed: document.getElementById('btn-speed'),
      btnPause: document.getElementById('btn-pause'),
      iconPause: document.getElementById('icon-pause'),
      iconPlay: document.getElementById('icon-play'),
      btnMute: document.getElementById('btn-mute'),
      iconSoundOn: document.getElementById('icon-sound-on'),
      iconSoundOff: document.getElementById('icon-sound-off'),
      btnTutorial: document.getElementById('btn-tutorial'),
      btnMenu: document.getElementById('btn-menu'),
      tutorialBanner: document.getElementById('tutorial-banner'),
      tutorialStepLabel: document.getElementById('tutorial-step-label'),
      tutorialText: document.getElementById('tutorial-text'),
      btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
      skyBanner: document.getElementById('sky-banner'),
      skyBannerTitle: document.getElementById('sky-banner-title'),
      skyBannerSub: document.getElementById('sky-banner-sub'),
      pauseIndicator: document.getElementById('pause-indicator'),
      btnResumePill: document.getElementById('btn-resume-pill'),
      routeButtons: document.getElementById('route-buttons'),
      fleetPill: document.getElementById('fleet-reserve-pill'),
      reserveShips: document.getElementById('hud-reserve-ships'),
      btnSnip: document.getElementById('btn-snip-mode'),
      dockHint: document.getElementById('dock-hint'),
      titleOverlay: document.getElementById('title-overlay'),
      titleBestRush: document.getElementById('title-best-rush'),
      btnStartRush: document.getElementById('btn-start-rush'),
      btnStartZen: document.getElementById('btn-start-zen'),
      btnTitleTutorial: document.getElementById('btn-title-tutorial'),
      upgradeModal: document.getElementById('upgrade-modal'),
      upgradeKicker: document.getElementById('upgrade-kicker'),
      upgradeChoices: document.getElementById('upgrade-choices'),
      gameoverModal: document.getElementById('gameover-modal'),
      goDeliveries: document.getElementById('go-deliveries'),
      goDays: document.getElementById('go-days'),
      goBest: document.getElementById('go-best'),
      goNewBest: document.getElementById('go-new-best'),
      btnGoRetry: document.getElementById('btn-go-retry'),
      btnGoZen: document.getElementById('btn-go-zen'),
      btnGoMenu: document.getElementById('btn-go-menu')
    };

    this.skyBannerTimeout = null;
    this.lastFrameTime = 0;

    this.bindEvents();
    this.updateSoundIcons();
    this.updateTitleBest();
    this.rebuildRouteDock();

    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  CloudHarborApp.prototype.updateTitleBest = function () {
    if (this.sim.bestScore > 0) {
      this.ui.titleBestRush.textContent = 'Best: ' + this.sim.bestScore + ' ★';
    } else {
      this.ui.titleBestRush.textContent = 'New Voyage';
    }
  };

  CloudHarborApp.prototype.updateSoundIcons = function () {
    this.ui.iconSoundOn.classList.toggle('hidden', this.sound.muted);
    this.ui.iconSoundOff.classList.toggle('hidden', !this.sound.muted);
  };

  CloudHarborApp.prototype.showSkyBanner = function (title, subtitle, durationMs) {
    var self = this;
    this.ui.skyBannerTitle.textContent = title;
    this.ui.skyBannerSub.textContent = subtitle || '';
    this.ui.skyBanner.classList.remove('hidden');
    if (this.skyBannerTimeout) clearTimeout(this.skyBannerTimeout);
    this.skyBannerTimeout = setTimeout(function () {
      self.ui.skyBanner.classList.add('hidden');
    }, durationMs || 2600);
  };

  CloudHarborApp.prototype.launchMode = function (mode, forceTutorial) {
    this.sound.ensure();
    this.ui.titleOverlay.classList.add('hidden');
    this.ui.gameoverModal.classList.add('hidden');
    this.ui.upgradeModal.classList.add('hidden');
    this.ui.hudTop.classList.remove('hud-hidden');
    this.ui.routeDock.classList.remove('hud-hidden');

    var seenTutorial = readStorage(STORAGE_KEYS.tutorialSeen, '0') === '1';
    var shouldRunTutorial = forceTutorial === true || (forceTutorial !== false && !seenTutorial);

    this.renderer.particles = [];
    this.renderer.rings = [];
    this.renderer.floaters = [];
    this.renderer.dragState = null;
    this.setSnipMode(false);

    this.sim.startGame(mode, shouldRunTutorial);
    this.syncHUD();
    this.rebuildRouteDock();
    this.sound.playIslandEmerge();
  };

  CloudHarborApp.prototype.openTitleScreen = function () {
    this.ui.titleOverlay.classList.remove('hidden');
    this.ui.gameoverModal.classList.add('hidden');
    this.ui.upgradeModal.classList.add('hidden');
    this.ui.tutorialBanner.classList.add('hidden');
    this.ui.pauseIndicator.classList.add('hidden');
    this.ui.hudTop.classList.add('hud-hidden');
    this.ui.routeDock.classList.add('hud-hidden');
    this.setSnipMode(false);
    this.sim.initBackdropDemo();
    this.updateTitleBest();
  };

  CloudHarborApp.prototype.setSnipMode = function (enabled) {
    this.renderer.snipMode = !!enabled;
    this.ui.btnSnip.classList.toggle('active', this.renderer.snipMode);
    this.canvas.classList.toggle('snip-cursor', this.renderer.snipMode);
  };

  CloudHarborApp.prototype.togglePause = function () {
    if (this.sim.phase !== 'playing') return;
    this.sim.paused = !this.sim.paused;
    this.ui.iconPause.classList.toggle('hidden', this.sim.paused);
    this.ui.iconPlay.classList.toggle('hidden', !this.sim.paused);
    this.ui.btnPause.classList.toggle('active', this.sim.paused);
    this.ui.pauseIndicator.classList.toggle('hidden', !this.sim.paused);
  };

  CloudHarborApp.prototype.toggleSpeed = function () {
    if (this.sim.phase !== 'playing') return;
    this.sim.speedMult = this.sim.speedMult === 1 ? 2 : 1;
    this.ui.btnSpeed.textContent = this.sim.speedMult + '×';
    this.ui.btnSpeed.classList.toggle('active', this.sim.speedMult === 2);
  };

  CloudHarborApp.prototype.updateTutorialBanner = function (step) {
    if (!this.sim.tutorial.active || step <= 0) {
      this.ui.tutorialBanner.classList.add('hidden');
      return;
    }

    this.ui.tutorialBanner.classList.remove('hidden');
    this.ui.tutorialStepLabel.textContent = 'STEP ' + step + ' OF 3';

    var dots = this.ui.tutorialBanner.querySelectorAll('.step-dot');
    for (var i = 0; i < dots.length; i++) {
      var dotStep = parseInt(dots[i].getAttribute('data-step'), 10);
      dots[i].classList.toggle('done', dotStep < step);
      dots[i].classList.toggle('current', dotStep === step);
    }

    if (step === 1) {
      this.ui.tutorialText.innerHTML =
        'Click &amp; <strong>DRAG</strong> from the pulsing <strong>Star Island ★</strong> to the <strong>Circle Island ●</strong> to weave your first Sky-Current!';
    } else if (step === 2) {
      this.ui.tutorialText.innerHTML =
        'Watch your <strong>Paper-Wing Airship</strong> glide across and deliver its first matching Lantern!';
    } else if (step === 3) {
      this.ui.tutorialText.innerHTML =
        'A new <strong>Triangle Island ▲</strong> appeared! Drag from either end of your route (or pick a new <strong>Route color</strong> at bottom) to connect it!';
    }

    this.rebuildRouteDock();
  };

  CloudHarborApp.prototype.getUpgradeIconSVG = function (id, accent) {
    if (id === 'new_route') {
      return '<svg viewBox="0 0 40 40" width="34" height="34"><path d="M6 28 Q20 8 34 22" fill="none" stroke="' + accent + '" stroke-width="5" stroke-linecap="round"/><circle cx="6" cy="28" r="4" fill="#fff"/><circle cx="34" cy="22" r="4" fill="#fff"/></svg>';
    }
    if (id === 'new_airship') {
      return '<svg viewBox="0 0 40 28" width="38" height="26"><path d="M5 14 C9 6 21 5 32 10 C35 11.5 37 13 37 14 C37 15 35 16.5 32 18 C21 23 9 22 5 14 Z" fill="#fff6eb"/><path d="M16 10 L25 3 L22 11 Z" fill="#ffb088"/><path d="M16 18 L25 25 L22 17 Z" fill="#ffb088"/><path d="M2 10 L7 14 L2 18 Z" fill="#7ce8ff"/></svg>';
    }
    if (id === 'faster_sails') {
      return '<svg viewBox="0 0 40 40" width="34" height="34"><path d="M6 15 H28 C32 15 33 10 29 9" fill="none" stroke="#7ce8ff" stroke-width="3.2" stroke-linecap="round"/><path d="M4 22 H34" fill="none" stroke="#ffe28a" stroke-width="3.2" stroke-linecap="round"/><path d="M10 29 H26 C30 29 31 34 27 35" fill="none" stroke="#cba3ff" stroke-width="3.2" stroke-linecap="round"/></svg>';
    }
    return '<svg viewBox="0 0 40 40" width="34" height="34"><circle cx="20" cy="20" r="14" fill="none" stroke="#82f5c5" stroke-width="2.6" stroke-dasharray="5 4"/><polygon points="20,9 23.2,16 30.8,16.8 25,21.8 26.6,29.2 20,25.4 13.4,29.2 15,21.8 9.2,16.8 16.8,16" fill="#ffe28a"/></svg>';
  };

  CloudHarborApp.prototype.showUpgradeModal = function (week, choices) {
    var self = this;
    this.ui.upgradeKicker.textContent = 'WEEK ' + Math.max(1, week - 1) + ' MILESTONE';
    this.ui.upgradeChoices.innerHTML = '';

    for (var i = 0; i < choices.length; i++) {
      (function (choice) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'upgrade-option';
        btn.style.setProperty('--upgrade-accent', choice.accent || '#ffb088');
        btn.innerHTML =
          '<div class="upgrade-icon-wrap">' + self.getUpgradeIconSVG(choice.id, choice.accent) + '</div>' +
          '<div class="upgrade-tag">' + choice.tag + '</div>' +
          '<div class="upgrade-title">' + choice.title + '</div>' +
          '<div class="upgrade-desc">' + choice.desc + '</div>';
        btn.addEventListener('click', function () {
          self.sound.playMilestone();
          self.sim.applyUpgrade(choice.id);
          self.ui.upgradeModal.classList.add('hidden');
          self.rebuildRouteDock();
          self.syncHUD();
        });
        self.ui.upgradeChoices.appendChild(btn);
      })(choices[i]);
    }

    this.ui.upgradeModal.classList.remove('hidden');
    this.sound.playMilestone();
  };

  CloudHarborApp.prototype.rebuildRouteDock = function () {
    var self = this;
    var container = this.ui.routeButtons;
    container.innerHTML = '';

    for (var i = 0; i < this.sim.routes.length; i++) {
      (function (route) {
        var pill = document.createElement('div');
        pill.className = 'route-pill';
        if (route.id === self.sim.selectedRouteId && route.unlocked) pill.classList.add('selected');
        if (!route.unlocked) pill.classList.add('locked');
        if (self.sim.tutorial.active && self.sim.tutorial.step === 3 && route.id === 1 && route.nodes.length === 0) {
          pill.classList.add('tutorial-pulse');
        }
        pill.style.setProperty('--route-color', route.color);
        pill.style.setProperty('--route-glow', route.glow);
        pill.setAttribute('role', 'button');
        pill.setAttribute('tabindex', route.unlocked ? '0' : '-1');
        pill.title = route.unlocked
          ? route.name + ' Sky-Current' + (route.nodes.length ? ' (' + route.ships.length + ' airships)' : ' (click & drag to draw)')
          : route.name + ' (unlock via Weekly Upgrade)';

        var swatch = document.createElement('span');
        swatch.className = 'route-swatch';
        pill.appendChild(swatch);

        var label = document.createElement('span');
        label.className = 'route-name';
        label.textContent = route.unlocked ? route.name : '🔒 ' + route.name;
        pill.appendChild(label);

        if (route.unlocked && route.nodes.length >= 2) {
          var badge = document.createElement('span');
          badge.className = 'route-ships-badge';
          badge.textContent = '✈ ' + route.ships.length;
          pill.appendChild(badge);

          if (self.sim.reserveShips > 0) {
            var addBtn = document.createElement('button');
            addBtn.type = 'button';
            addBtn.className = 'route-ship-btn';
            addBtn.textContent = '+';
            addBtn.title = 'Deploy spare Airship to ' + route.name;
            addBtn.addEventListener('click', function (e) {
              e.stopPropagation();
              self.sound.ensure();
              self.sim.addShipToRoute(route.id);
            });
            pill.appendChild(addBtn);
          }

          if (route.ships.length > 1) {
            var subBtn = document.createElement('button');
            subBtn.type = 'button';
            subBtn.className = 'route-ship-btn';
            subBtn.textContent = '−';
            subBtn.title = 'Recall 1 Airship to Fleet Reserve';
            subBtn.addEventListener('click', function (e) {
              e.stopPropagation();
              self.sound.ensure();
              self.sim.removeShipFromRoute(route.id);
            });
            pill.appendChild(subBtn);
          }

          var clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'route-clear-btn';
          clearBtn.textContent = '×';
          clearBtn.title = 'Clear entire ' + route.name + ' route';
          clearBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            self.sound.ensure();
            self.sim.clearRoute(route.id);
          });
          pill.appendChild(clearBtn);
        }

        pill.addEventListener('click', function () {
          if (!route.unlocked) return;
          self.sound.ensure();
          self.setSnipMode(false);
          self.sim.selectRoute(route.id);
          self.rebuildRouteDock();
        });

        container.appendChild(pill);
      })(this.sim.routes[i]);
    }

    this.ui.reserveShips.textContent = String(this.sim.reserveShips);
    this.ui.fleetPill.classList.toggle('has-spare', this.sim.reserveShips > 0);
  };

  CloudHarborApp.prototype.syncHUD = function () {
    var sim = this.sim;
    this.ui.modeLabel.textContent = sim.mode === 'zen' ? 'Zen Breeze' : 'Harbor Rush';
    this.ui.modeDot.classList.toggle('zen', sim.mode === 'zen');
    this.ui.deliveries.textContent = String(sim.deliveries);
    this.ui.day.textContent = 'Day ' + sim.day;
    this.ui.week.textContent = 'Week ' + sim.week;

    // Weekly radial arc progress
    var dayInWeek = (sim.day - 1) % sim.daysPerWeek;
    var weekFrac = clamp((dayInWeek + sim.dayTimer / sim.daySeconds) / sim.daysPerWeek, 0, 1);
    var circumference = 66;
    this.ui.weekArc.style.strokeDashoffset = (circumference * (1 - weekFrac)).toFixed(1);

    // Best score (Harbor Rush)
    this.ui.bestPill.classList.toggle('hidden', sim.mode === 'zen');
    this.ui.best.textContent = String(sim.bestScore);

    // Wind-chime combo pill
    if (sim.combo >= 2 && sim.comboTimer > 0) {
      this.ui.comboPill.classList.remove('hidden');
      this.ui.comboText.textContent = '×' + sim.combo + ' Chime';
    } else {
      this.ui.comboPill.classList.add('hidden');
    }

    // Pause icon sync
    this.ui.iconPause.classList.toggle('hidden', sim.paused);
    this.ui.iconPlay.classList.toggle('hidden', !sim.paused);
    this.ui.btnPause.classList.toggle('active', sim.paused);
    this.ui.pauseIndicator.classList.toggle('hidden', !(sim.phase === 'playing' && sim.paused));

    // Speed toggle sync
    this.ui.btnSpeed.textContent = sim.speedMult + '×';
    this.ui.btnSpeed.classList.toggle('active', sim.speedMult === 2);

    // Contextual bottom hint
    if (sim.tutorial.active) {
      this.ui.dockHint.textContent = 'Guided Start active — follow the luminous sky guide above';
    } else if (this.renderer.snipMode) {
      this.ui.dockHint.textContent = 'Snip Mode: Click any Sky-Current line to remove it (click Snip again to weave)';
    } else if (sim.mode === 'zen') {
      this.ui.dockHint.textContent = 'Zen Breeze: Drag between islands · Right-click any line to reroute · Zero game-over';
    } else {
      this.ui.dockHint.textContent = 'Drag between islands to weave Sky-Currents · Right-click a segment to remove';
    }
  };

  CloudHarborApp.prototype.handleSimEvent = function (type, payload) {
    if (type === 'weave') {
      this.sound.playWeave(true);
      if (payload.toId !== undefined) {
        var isl = this.sim.getIsland(payload.toId);
        var route = this.sim.routes[payload.routeId];
        if (isl && route) {
          this.renderer.spawnRing(isl.x, this.sim.getIslandBobY(isl), route.color, 52);
          this.renderer.spawnSparkles(isl.x, this.sim.getIslandBobY(isl), route.core, 8);
        }
      }
      this.rebuildRouteDock();
    } else if (type === 'snip') {
      this.sound.playSnip();
      this.rebuildRouteDock();
    } else if (type === 'pickup') {
      this.sound.playPickup(payload.route.id);
      this.renderer.spawnSparkles(payload.island.x, this.sim.getIslandBobY(payload.island), payload.route.color, 4);
    } else if (type === 'delivery') {
      this.sound.playDelivery(payload.combo);
      var iy = this.sim.getIslandBobY(payload.island);
      var shapeColor = SHAPES[payload.shape].color;
      this.renderer.spawnRing(payload.island.x, iy, shapeColor, 58 + Math.min(28, payload.combo * 5));
      this.renderer.spawnSparkles(payload.island.x, iy, shapeColor, 10 + Math.min(10, payload.combo * 2));
      var label = payload.combo >= 2 ? '+1 ★ ×' + payload.combo : '+1 ' + SHAPES[payload.shape].glyph;
      this.renderer.spawnFloater(payload.island.x, iy - 34, label, shapeColor);
    } else if (type === 'transfer') {
      this.sound.playTransfer();
      this.renderer.spawnRing(payload.island.x, this.sim.getIslandBobY(payload.island), '#fff4e0', 34);
    } else if (type === 'islandEmerge') {
      this.sound.playIslandEmerge();
      var ni = payload.island;
      this.renderer.spawnRing(ni.x, ni.y, SHAPES[ni.shape].color, 76);
      this.renderer.spawnSparkles(ni.x, ni.y, '#fff5e6', 14);
    } else if (type === 'tutorialAdvance') {
      this.updateTutorialBanner(payload.step);
      if (payload.step === 2 || payload.step === 3) {
        this.sound.playPluck(880, 0.16, 0.5, 0, 'sine');
      }
    } else if (type === 'tutorialComplete') {
      this.ui.tutorialBanner.classList.add('hidden');
      this.rebuildRouteDock();
      this.sound.playMilestone();
      this.showSkyBanner('SKY HARBOR OPEN!', 'Keep lanterns gliding smoothly across the archipelago', 2800);
      // Celebratory sparkle bloom across all three starter islands
      for (var i = 0; i < this.sim.islands.length; i++) {
        var ti = this.sim.islands[i];
        this.renderer.spawnRing(ti.x, this.sim.getIslandBobY(ti), '#ffe28a', 72);
        this.renderer.spawnSparkles(ti.x, this.sim.getIslandBobY(ti), '#ffb088', 10);
      }
    } else if (type === 'upgradeReady') {
      this.showUpgradeModal(payload.week, payload.choices);
    } else if (type === 'fleetChanged' || type === 'routeSelected') {
      this.rebuildRouteDock();
    } else if (type === 'warning') {
      this.sound.playWarningBell();
    } else if (type === 'zenChime') {
      this.sound.playZenChime();
    } else if (type === 'gameover') {
      this.sound.playGameOver();
      this.ui.goDeliveries.textContent = String(payload.deliveries);
      this.ui.goDays.textContent = String(payload.days);
      this.ui.goBest.textContent = String(payload.bestScore);
      this.ui.goNewBest.classList.toggle('hidden', !payload.isNewBest);
      this.ui.gameoverModal.classList.remove('hidden');
      this.updateTitleBest();
    }
  };

  /* ==================== INPUT HANDLING ==================== */
  CloudHarborApp.prototype.bindEvents = function () {
    var self = this;

    window.addEventListener('resize', function () {
      self.renderer.resize();
    });

    // Title & Modal buttons
    this.ui.btnStartRush.addEventListener('click', function () {
      self.launchMode('rush');
    });
    this.ui.btnStartZen.addEventListener('click', function () {
      self.launchMode('zen');
    });
    this.ui.btnTitleTutorial.addEventListener('click', function () {
      self.launchMode('rush', true);
    });

    // HUD buttons
    this.ui.btnSpeed.addEventListener('click', function () {
      self.sound.ensure();
      self.toggleSpeed();
    });
    this.ui.btnPause.addEventListener('click', function () {
      self.sound.ensure();
      self.togglePause();
    });
    this.ui.btnResumePill.addEventListener('click', function () {
      self.sound.ensure();
      if (self.sim.paused) self.togglePause();
    });
    this.ui.btnMute.addEventListener('click', function () {
      self.sound.toggleMute();
      self.updateSoundIcons();
    });
    this.ui.btnTutorial.addEventListener('click', function () {
      self.launchMode(self.sim.mode, true);
    });
    this.ui.btnMenu.addEventListener('click', function () {
      self.openTitleScreen();
    });
    this.ui.btnSkipTutorial.addEventListener('click', function () {
      self.sound.ensure();
      self.sim.skipTutorial();
    });
    this.ui.btnSnip.addEventListener('click', function () {
      self.sound.ensure();
      self.setSnipMode(!self.renderer.snipMode);
      self.syncHUD();
    });

    // Game over modal buttons
    this.ui.btnGoRetry.addEventListener('click', function () {
      self.launchMode('rush', false);
    });
    this.ui.btnGoZen.addEventListener('click', function () {
      self.launchMode('zen', false);
    });
    this.ui.btnGoMenu.addEventListener('click', function () {
      self.openTitleScreen();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM') {
        self.sound.toggleMute();
        self.updateSoundIcons();
      } else if (e.code === 'Space') {
        if (self.sim.phase === 'playing') {
          e.preventDefault();
          self.togglePause();
        }
      } else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        if (self.sim.phase === 'playing') {
          var rId = parseInt(e.key, 10) - 1;
          if (self.sim.selectRoute(rId)) {
            self.setSnipMode(false);
            self.rebuildRouteDock();
          }
        }
      } else if (e.code === 'Escape') {
        if (self.renderer.dragState) {
          self.renderer.dragState = null;
          self.canvas.classList.remove('dragging');
        } else if (self.renderer.snipMode) {
          self.setSnipMode(false);
        }
      }
    });

    // Suppress context menu on canvas so right-click removes route segments natively
    this.canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    // Unified Pointer Events for silky mouse & touch dragging
    this.canvas.addEventListener('pointerdown', function (e) {
      if (self.sim.phase !== 'playing') return;
      self.sound.ensure();

      var pt = self.renderer.screenToWorld(e.clientX, e.clientY);

      // Right-click OR Snip Mode -> remove clicked route segment!
      if (e.button === 2 || self.renderer.snipMode) {
        var hitSeg = self.sim.hitTestSegment(pt.x, pt.y, 18);
        if (hitSeg) {
          self.renderer.spawnSparkles(hitSeg.x, hitSeg.y, self.sim.routes[hitSeg.routeId].color, 9);
          self.sim.removeSegment(hitSeg.routeId, hitSeg.segIdx);
        }
        return;
      }

      if (e.button !== 0) return;

      // 1. Check if pointer pressed on an Island
      var isl = self.sim.hitTestIsland(pt.x, pt.y, 12);
      if (isl) {
        var routeId = self.sim.chooseDragRoute(isl.id);
        self.renderer.dragState = {
          mode: 'island',
          routeId: routeId,
          fromIslandId: isl.id,
          segIdx: -1,
          wx: pt.x,
          wy: pt.y,
          hoverIslandId: null
        };
        self.canvas.classList.add('dragging');
        try {
          self.canvas.setPointerCapture(e.pointerId);
        } catch (err) {
          // Ignore pointer capture errors
        }
        self.rebuildRouteDock();
        return;
      }

      // 2. Otherwise check if pointer grabbed an existing route segment to bend/insert an island!
      var seg = self.sim.hitTestSegment(pt.x, pt.y, 15);
      if (seg) {
        self.sim.selectRoute(seg.routeId);
        self.renderer.dragState = {
          mode: 'segment',
          routeId: seg.routeId,
          fromIslandId: -1,
          segIdx: seg.segIdx,
          wx: pt.x,
          wy: pt.y,
          hoverIslandId: null
        };
        self.canvas.classList.add('dragging');
        try {
          self.canvas.setPointerCapture(e.pointerId);
        } catch (err) {
          // Ignore
        }
        self.rebuildRouteDock();
      }
    });

    this.canvas.addEventListener('pointermove', function (e) {
      var pt = self.renderer.screenToWorld(e.clientX, e.clientY);
      var hovIsl = self.sim.hitTestIsland(pt.x, pt.y, 12);
      self.renderer.hoverIslandId = hovIsl ? hovIsl.id : null;

      if (!self.renderer.dragState) {
        self.renderer.hoverSegment = self.sim.phase === 'playing' ? self.sim.hitTestSegment(pt.x, pt.y, 16) : null;
        return;
      }

      var ds = self.renderer.dragState;
      ds.wx = pt.x;
      ds.wy = pt.y;
      ds.hoverIslandId = hovIsl && hovIsl.id !== ds.fromIslandId ? hovIsl.id : null;

      // Continuous multi-island fluid weaving while dragging!
      if (ds.mode === 'island' && ds.hoverIslandId !== null) {
        var res = self.sim.connectIslands(ds.routeId, ds.fromIslandId, ds.hoverIslandId);
        if (res.ok) {
          ds.routeId = res.routeId;
          // Advance drag origin smoothly to the newly connected island so player can chain stops in 1 stroke!
          var route = self.sim.routes[ds.routeId];
          if (route && !route.isLoop && route.nodes.length >= 2) {
            ds.fromIslandId = ds.hoverIslandId;
            ds.hoverIslandId = null;
          } else {
            // Closed loop or cleared route: finish drag cleanly
            self.renderer.dragState = null;
            self.canvas.classList.remove('dragging');
          }
        }
      }
    });

    function finishDrag(e) {
      if (!self.renderer.dragState) return;
      var ds = self.renderer.dragState;
      var pt = self.renderer.screenToWorld(e.clientX, e.clientY);
      var targetIsl = self.sim.hitTestIsland(pt.x, pt.y, 14);

      if (targetIsl) {
        if (ds.mode === 'island' && targetIsl.id !== ds.fromIslandId) {
          self.sim.connectIslands(ds.routeId, ds.fromIslandId, targetIsl.id);
        } else if (ds.mode === 'segment') {
          self.sim.insertIslandIntoSegment(ds.routeId, ds.segIdx, targetIsl.id);
        }
      }

      self.renderer.dragState = null;
      self.canvas.classList.remove('dragging');
    }

    this.canvas.addEventListener('pointerup', finishDrag);
    this.canvas.addEventListener('pointercancel', function () {
      self.renderer.dragState = null;
      self.canvas.classList.remove('dragging');
    });
  };

  CloudHarborApp.prototype.loop = function (now) {
    if (!this.lastFrameTime) this.lastFrameTime = now;
    var dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.sim.step(dt);
    this.renderer.updateEffects(dt);
    this.renderer.render();

    if (this.sim.phase === 'playing') {
      this.syncHUD();
    }

    requestAnimationFrame(this.loop);
  };

  /* ==================== EXPORT & BROWSER BOOT ==================== */
  global.CloudHarbor = {
    Sim: CloudHarborSim,
    SoundEngine: SoundEngine,
    SHAPES: SHAPES,
    ROUTE_DEFS: ROUTE_DEFS,
    evalQuadBezier: evalQuadBezier
  };

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        global.cloudHarborApp = new CloudHarborApp();
      });
    } else {
      global.cloudHarborApp = new CloudHarborApp();
    }
  }
})(typeof window !== 'undefined' ? window : this);
