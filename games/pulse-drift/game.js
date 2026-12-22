(function (global) {
  'use strict';

  // =========================================================================
  // PURE CORE CONSTANTS & LOGIC (Exported for headless JSC sanity checks)
  // =========================================================================
  var WORLD_W = 1280;
  var WORLD_H = 720;

  var ARENA_BOUNDS = {
    minX: 28,
    maxX: WORLD_W - 28,
    minY: 66,
    maxY: WORLD_H - 28
  };

  var CONFIG = {
    BASE_SPEED: 295,
    MAX_SPEED: 740,
    SPEED_DECAY: 1.55,
    STEER_RATE_KEY: 2.85,
    STEER_RATE_MOUSE: 1.35,
    ORBIT_MIN_SPEED: 280,
    ORBIT_MAX_SPEED: 540,
    ORBIT_ACCEL: 245,
    CHARGE_RATE: 1.05,
    SLINGSHOT_BASE_BOOST: 145,
    SLINGSHOT_CHARGE_BOOST: 385,
    TETHER_RANGE: 275,
    TUTORIAL_TETHER_RANGE: 350,
    MIN_ORBIT_R: 54,
    MAX_ORBIT_R: 235,
    SHIP_RADIUS: 14,
    GATE_HALF_WIDTH: 62,
    TUTORIAL_GATE_HALF_WIDTH: 78,
    CRYSTAL_RADIUS: 22,
    COMBO_DURATION: 5.8,
    TUTORIAL_COMBO_DURATION: 8.5,
    INVULN_DURATION: 1.6,
    MAX_SHIELDS: 3,
    TUTORIAL_ORBIT_GOAL: 0.6
  };

  var COLORS = {
    obsidian: '#070913',
    voltLime: '#ccff29',
    electricCyan: '#38e8ff',
    neonCoral: '#ff4f79',
    solarGold: '#ffd84d',
    white: '#f4f8ff'
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function computeOrbitDirection(rx, ry, vx, vy) {
    var cross = rx * vy - ry * vx;
    return cross >= 0 ? 1 : -1;
  }

  function computeTangentVector(rx, ry, orbitDir) {
    var len = Math.hypot(rx, ry);
    if (len < 1e-6) {
      return { x: 1, y: 0 };
    }
    var ux = rx / len;
    var uy = ry / len;
    var dir = orbitDir >= 0 ? 1 : -1;
    return {
      x: -uy * dir,
      y: ux * dir
    };
  }

  function findNearestPylon(ship, pylons, maxRange) {
    var best = null;
    var bestDist = maxRange;
    for (var i = 0; i < pylons.length; i++) {
      var p = pylons[i];
      var d = Math.hypot(ship.x - p.x, ship.y - p.y);
      if (d <= bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best ? { pylon: best, dist: bestDist } : null;
  }

  function stepOrbitPhysics(ship, pylon, dt, cfg) {
    var c = cfg || CONFIG;
    if (pylon.vx) ship.x += pylon.vx * dt;
    if (pylon.vy) ship.y += pylon.vy * dt;

    var rx = ship.x - pylon.x;
    var ry = ship.y - pylon.y;
    var dist = Math.hypot(rx, ry);
    if (dist < 1e-4) {
      rx = c.MIN_ORBIT_R;
      ry = 0;
      dist = c.MIN_ORBIT_R;
    }

    // Gently tighten wide orbits for an exhilarating whip effect
    var desiredR = clamp(ship.orbitRadius || dist, c.MIN_ORBIT_R, c.MAX_ORBIT_R);
    if (desiredR > 92) {
      desiredR = Math.max(92, desiredR - 26 * dt);
    }
    ship.orbitRadius = desiredR;

    var r = dist + (desiredR - dist) * Math.min(1, dt * 7.5);
    r = clamp(r, c.MIN_ORBIT_R, c.MAX_ORBIT_R);

    ship.orbitSpeed = clamp(
      (ship.orbitSpeed || c.ORBIT_MIN_SPEED) + c.ORBIT_ACCEL * dt,
      c.ORBIT_MIN_SPEED,
      c.ORBIT_MAX_SPEED
    );

    var omega = (ship.orbitSpeed / Math.max(r, 40)) * (ship.orbitDir >= 0 ? 1 : -1);
    var theta = Math.atan2(ry, rx) + omega * dt;

    ship.x = pylon.x + Math.cos(theta) * r;
    ship.y = pylon.y + Math.sin(theta) * r;

    var tan = computeTangentVector(ship.x - pylon.x, ship.y - pylon.y, ship.orbitDir);
    ship.vx = tan.x * ship.orbitSpeed;
    ship.vy = tan.y * ship.orbitSpeed;
    ship.angle = Math.atan2(ship.vy, ship.vx);

    ship.orbitTime = (ship.orbitTime || 0) + dt;
    ship.driftCharge = clamp((ship.driftCharge || 0) + dt * c.CHARGE_RATE, 0, 1);

    return tan;
  }

  function releaseSlingshot(ship, pylon, cfg) {
    var c = cfg || CONFIG;
    var rx = ship.x - pylon.x;
    var ry = ship.y - pylon.y;
    var tan = computeTangentVector(rx, ry, ship.orbitDir);
    var charge = clamp(ship.driftCharge || 0, 0, 1);
    var baseBoost = charge > 0.08 ? c.SLINGSHOT_BASE_BOOST : c.SLINGSHOT_BASE_BOOST * 0.35;
    var launchSpeed = clamp(
      Math.max(ship.orbitSpeed || c.BASE_SPEED, c.BASE_SPEED) + baseBoost + c.SLINGSHOT_CHARGE_BOOST * charge,
      c.BASE_SPEED,
      c.MAX_SPEED
    );

    ship.vx = tan.x * launchSpeed;
    ship.vy = tan.y * launchSpeed;
    ship.angle = Math.atan2(ship.vy, ship.vx);

    var boostDuration = charge >= 0.12 ? (0.65 + 0.65 * charge) : 0.22;
    ship.boostTimer = boostDuration;
    ship.orbitTime = 0;
    ship.driftCharge = 0;

    return {
      launchSpeed: launchSpeed,
      driftCharge: charge,
      boostDuration: boostDuration,
      dirX: tan.x,
      dirY: tan.y
    };
  }

  function resolveWallBounce(ship, bounds) {
    var b = bounds || ARENA_BOUNDS;
    var r = ship.radius || CONFIG.SHIP_RADIUS;
    var minX = b.minX + r;
    var maxX = b.maxX - r;
    var minY = b.minY + r;
    var maxY = b.maxY - r;

    var bounced = false;
    var side = null;
    var hitX = ship.x;
    var hitY = ship.y;

    if (ship.x < minX) {
      ship.x = minX;
      ship.vx = Math.abs(ship.vx);
      if (ship.vx < 85) ship.vx = 85;
      bounced = true;
      side = 'left';
      hitX = b.minX;
      hitY = ship.y;
    } else if (ship.x > maxX) {
      ship.x = maxX;
      ship.vx = -Math.abs(ship.vx);
      if (ship.vx > -85) ship.vx = -85;
      bounced = true;
      side = 'right';
      hitX = b.maxX;
      hitY = ship.y;
    }

    if (ship.y < minY) {
      ship.y = minY;
      ship.vy = Math.abs(ship.vy);
      if (ship.vy < 85) ship.vy = 85;
      bounced = true;
      side = 'top';
      hitX = ship.x;
      hitY = b.minY;
    } else if (ship.y > maxY) {
      ship.y = maxY;
      ship.vy = -Math.abs(ship.vy);
      if (ship.vy > -85) ship.vy = -85;
      bounced = true;
      side = 'bottom';
      hitX = ship.x;
      hitY = b.maxY;
    }

    if (bounced) {
      ship.angle = Math.atan2(ship.vy, ship.vx);
    }

    return { bounced: bounced, side: side, hitX: hitX, hitY: hitY };
  }

  function cross2D(ax, ay, bx, by) {
    return ax * by - ay * bx;
  }

  function onSegment(px, py, qx, qy, rx, ry) {
    return (
      qx <= Math.max(px, rx) + 1e-6 &&
      qx >= Math.min(px, rx) - 1e-6 &&
      qy <= Math.max(py, ry) + 1e-6 &&
      qy >= Math.min(py, ry) - 1e-6
    );
  }

  function segmentIntersectsSegment(ax, ay, bx, by, cx, cy, dx, dy) {
    var d1 = cross2D(dx - cx, dy - cy, ax - cx, ay - cy);
    var d2 = cross2D(dx - cx, dy - cy, bx - cx, by - cy);
    var d3 = cross2D(bx - ax, by - ay, cx - ax, cy - ay);
    var d4 = cross2D(bx - ax, by - ay, dx - ax, dy - ay);

    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
      return true;
    }
    if (Math.abs(d1) < 1e-6 && onSegment(cx, cy, ax, ay, dx, dy)) return true;
    if (Math.abs(d2) < 1e-6 && onSegment(cx, cy, bx, by, dx, dy)) return true;
    if (Math.abs(d3) < 1e-6 && onSegment(ax, ay, cx, cy, bx, by)) return true;
    if (Math.abs(d4) < 1e-6 && onSegment(ax, ay, dx, dy, bx, by)) return true;
    return false;
  }

  function pointToSegmentDistance(px, py, ax, ay, bx, by) {
    var abx = bx - ax;
    var aby = by - ay;
    var lenSq = abx * abx + aby * aby;
    if (lenSq < 1e-8) {
      return Math.hypot(px - ax, py - ay);
    }
    var t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    var cx = ax + t * abx;
    var cy = ay + t * aby;
    return Math.hypot(px - cx, py - cy);
  }

  function getGateEndpoints(gate) {
    var hw = gate.halfWidth || CONFIG.GATE_HALF_WIDTH;
    var dx = Math.cos(gate.angle) * hw;
    var dy = Math.sin(gate.angle) * hw;
    return {
      x1: gate.x - dx,
      y1: gate.y - dy,
      x2: gate.x + dx,
      y2: gate.y + dy
    };
  }

  function checkGateCrossing(prevX, prevY, currX, currY, gate, extraRadius) {
    var eps = getGateEndpoints(gate);
    if (segmentIntersectsSegment(prevX, prevY, currX, currY, eps.x1, eps.y1, eps.x2, eps.y2)) {
      return true;
    }
    var tol = extraRadius != null ? extraRadius : 16;
    return pointToSegmentDistance(currX, currY, eps.x1, eps.y1, eps.x2, eps.y2) <= tol;
  }

  function computeMultiplier(combo) {
    if (combo <= 1) return 1;
    if (combo >= 5) return 5;
    return Math.floor(combo);
  }

  function isFeverActive(combo) {
    return combo >= 5;
  }

  function applyShieldHit(state) {
    if (state.invulnTimer > 0 || state.shields <= 0) {
      return { damaged: false, gameOver: false, shieldsLeft: state.shields };
    }
    state.shields = Math.max(0, state.shields - 1);
    state.invulnTimer = CONFIG.INVULN_DURATION;
    state.combo = 0;
    state.comboTimer = 0;
    return {
      damaged: true,
      gameOver: state.shields <= 0,
      shieldsLeft: state.shields
    };
  }

  function createTutorialState() {
    return {
      step: 1,
      orbitAccum: 0,
      step2Passed: false,
      step3Gates: 0,
      step3Crystals: 0,
      completed: false
    };
  }

  function advanceTutorialStep(tut, event) {
    if (!tut || tut.completed) {
      return { transitioned: false, fromStep: tut ? tut.step : 0, toStep: 'complete' };
    }

    if (tut.step === 1 && event.type === 'orbit_tick') {
      tut.orbitAccum = Math.min(CONFIG.TUTORIAL_ORBIT_GOAL, tut.orbitAccum + (event.dt || 0));
      if (tut.orbitAccum >= CONFIG.TUTORIAL_ORBIT_GOAL) {
        tut.step = 2;
        return { transitioned: true, fromStep: 1, toStep: 2 };
      }
      return { transitioned: false, fromStep: 1, toStep: 1 };
    }

    if (tut.step === 2 && event.type === 'gate_passed') {
      tut.step2Passed = true;
      tut.step = 3;
      return { transitioned: true, fromStep: 2, toStep: 3 };
    }

    if (tut.step === 3) {
      if (event.type === 'gate_passed') {
        tut.step3Gates += 1;
      } else if (event.type === 'crystal_smashed') {
        tut.step3Crystals += 1;
      }
      if (tut.step3Gates >= 2 || tut.step3Crystals >= 1) {
        tut.completed = true;
        return { transitioned: true, fromStep: 3, toStep: 'complete' };
      }
      return { transitioned: false, fromStep: 3, toStep: 3 };
    }

    return { transitioned: false, fromStep: tut.step, toStep: tut.step };
  }

  function createInitialWaveConfig(wave) {
    var w = Math.max(1, Math.floor(wave || 1));
    var subtitles = [
      'ORBITAL ARENA',
      'DRIFTING PYLONS',
      'PULSE SWEEPERS',
      'GRAVITY VORTEX',
      'HYPER SLINGSHOT',
      'SINGULARITY RUSH'
    ];
    return {
      wave: w,
      objectiveQuota: 4 + w,
      pylonCount: Math.min(6, 4 + Math.floor((w - 1) / 2)),
      movingPylons: w === 1 ? 0 : Math.min(4, w - 1),
      droneCount: Math.min(7, 1 + w),
      droneSpeed: Math.min(205, 86 + (w - 1) * 18),
      laserCount: w < 3 ? 0 : Math.min(3, w - 2),
      gateCount: w >= 4 ? 3 : 2,
      crystalCount: 2,
      subtitle: subtitles[Math.min(subtitles.length - 1, w - 1)]
    };
  }

  var PulseDriftCore = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    ARENA_BOUNDS: ARENA_BOUNDS,
    CONFIG: CONFIG,
    COLORS: COLORS,
    clamp: clamp,
    normalizeAngle: normalizeAngle,
    computeOrbitDirection: computeOrbitDirection,
    computeTangentVector: computeTangentVector,
    findNearestPylon: findNearestPylon,
    stepOrbitPhysics: stepOrbitPhysics,
    releaseSlingshot: releaseSlingshot,
    resolveWallBounce: resolveWallBounce,
    segmentIntersectsSegment: segmentIntersectsSegment,
    pointToSegmentDistance: pointToSegmentDistance,
    getGateEndpoints: getGateEndpoints,
    checkGateCrossing: checkGateCrossing,
    computeMultiplier: computeMultiplier,
    isFeverActive: isFeverActive,
    applyShieldHit: applyShieldHit,
    createTutorialState: createTutorialState,
    advanceTutorialStep: advanceTutorialStep,
    createInitialWaveConfig: createInitialWaveConfig
  };

  global.PulseDriftCore = PulseDriftCore;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PulseDriftCore;
  }

  // Headless guard for JavaScriptCore / Node sanity verification
  if (typeof document === 'undefined') {
    return;
  }

  // =========================================================================
  // SAFE STORAGE HELPERS
  // =========================================================================
  var STORAGE_BEST = 'pulseDrift_bestScore_v1';
  var STORAGE_TUTORIAL = 'pulseDrift_tutorialDone_v1';
  var STORAGE_MUTED = 'pulseDrift_muted_v1';

  function storageGet(key, fallback) {
    try {
      var v = global.localStorage ? global.localStorage.getItem(key) : null;
      return v !== null ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function storageSet(key, val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, String(val));
      }
    } catch (_) {
      // Ignore storage quota or sandbox restrictions
    }
  }

  // =========================================================================
  // PROCEDURAL WEB AUDIO SYNTH ENGINE
  // =========================================================================
  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.muted = storageGet(STORAGE_MUTED, '0') === '1';
    this.tetherOsc = null;
    this.tetherSub = null;
    this.tetherFilter = null;
    this.tetherGain = null;
    this.tetherActive = false;
    this.noiseBuffer = null;
    this.feverBeatIndex = 0;
  }

  SoundEngine.prototype.ensureContext = function () {
    if (this.muted) return null;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.42;
        this.master.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer();
      } catch (_) {
        this.ctx = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      try {
        this.ctx.resume();
      } catch (_) {}
    }
    return this.ctx;
  };

  SoundEngine.prototype._createNoiseBuffer = function () {
    var sr = this.ctx.sampleRate;
    var len = Math.floor(sr * 0.6);
    var buf = this.ctx.createBuffer(1, len, sr);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  };

  SoundEngine.prototype.setMuted = function (mute) {
    this.muted = !!mute;
    storageSet(STORAGE_MUTED, this.muted ? '1' : '0');
    if (this.muted) {
      this.stopTetherHum();
    }
  };

  SoundEngine.prototype.toggleMute = function () {
    this.setMuted(!this.muted);
    return this.muted;
  };

  SoundEngine.prototype.startTetherHum = function () {
    if (this.muted || this.tetherActive) return;
    var ctx = this.ensureContext();
    if (!ctx) return;

    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var sub = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);

    sub.type = 'triangle';
    sub.frequency.setValueAtTime(72.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);
    filter.Q.setValueAtTime(4.5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.06);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    sub.start(now);

    this.tetherOsc = osc;
    this.tetherSub = sub;
    this.tetherFilter = filter;
    this.tetherGain = gain;
    this.tetherActive = true;

    // Crisp lock-on transient click
    this._playTone(540, 880, 0.075, 'triangle', 0.14);
  };

  SoundEngine.prototype.updateTetherHum = function (charge) {
    if (!this.tetherActive || !this.ctx || this.muted) return;
    var c = clamp(charge, 0, 1);
    var now = this.ctx.currentTime;
    var baseFreq = 148 + c * 285;
    this.tetherOsc.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.tetherSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.03);
    this.tetherFilter.frequency.setTargetAtTime(520 + c * 1750, now, 0.035);
    this.tetherGain.gain.setTargetAtTime(0.12 + c * 0.11, now, 0.04);
  };

  SoundEngine.prototype.stopTetherHum = function () {
    if (!this.tetherActive) return;
    this.tetherActive = false;
    if (!this.ctx || !this.tetherGain) return;

    var now = this.ctx.currentTime;
    var osc = this.tetherOsc;
    var sub = this.tetherSub;
    var gain = this.tetherGain;
    this.tetherOsc = null;
    this.tetherSub = null;
    this.tetherFilter = null;
    this.tetherGain = null;

    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.stop(now + 0.06);
      sub.stop(now + 0.06);
    } catch (_) {}
  };

  SoundEngine.prototype._playTone = function (fStart, fEnd, dur, type, vol, delay) {
    if (this.muted) return;
    var ctx = this.ensureContext();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(fStart, t0);
    if (fEnd && fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.18, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };

  SoundEngine.prototype.playSlingshot = function (charge) {
    if (this.muted) return;
    var ctx = this.ensureContext();
    if (!ctx) return;
    var c = clamp(charge, 0, 1);
    var now = ctx.currentTime;

    // Bandpass noise whoosh
    if (this.noiseBuffer) {
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(360 + c * 320, now);
      filter.frequency.exponentialRampToValueAtTime(1600 + c * 1500, now + 0.14);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.28);

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22 + c * 0.16, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.3);
    }

    // Punchy synth propulsion sweep
    this._playTone(210 + c * 150, 620 + c * 420, 0.18, 'triangle', 0.16 + c * 0.1);
  };

  SoundEngine.prototype.playGateChime = function (combo, boosted) {
    if (this.muted) return;
    // Neon D-major pentatonic scale climbing with combo
    var scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
    var idx = clamp((combo || 1) - 1, 0, scale.length - 1);
    var root = scale[idx];
    this._playTone(root, root * 1.005, 0.26, 'sine', 0.24, 0);
    this._playTone(root * 1.5, root * 1.505, 0.22, 'triangle', 0.13, 0.025);
    if (boosted) {
      this._playTone(root * 2, root * 2.01, 0.28, 'sine', 0.14, 0.055);
    }
  };

  SoundEngine.prototype.playCrystalShatter = function (combo) {
    if (this.muted) return;
    var base = 660 + clamp(combo || 1, 1, 8) * 55;
    this._playTone(base, base * 1.15, 0.14, 'triangle', 0.18, 0);
    this._playTone(base * 1.25, base * 1.5, 0.16, 'sine', 0.17, 0.04);
    this._playTone(base * 1.5, base * 2.0, 0.22, 'sine', 0.15, 0.08);
  };

  SoundEngine.prototype.playShieldHit = function () {
    if (this.muted) return;
    var ctx = this.ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime;

    // Sub thud drop
    this._playTone(150, 36, 0.32, 'sawtooth', 0.34, 0);
    this._playTone(95, 28, 0.36, 'sine', 0.36, 0);

    // Metallic crunch burst
    if (this.noiseBuffer) {
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.22);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.26);
    }
  };

  SoundEngine.prototype.playShieldRestore = function () {
    if (this.muted) return;
    this._playTone(440, 660, 0.16, 'sine', 0.16, 0);
    this._playTone(660, 880, 0.24, 'triangle', 0.16, 0.08);
  };

  SoundEngine.prototype.playWallBounce = function () {
    if (this.muted) return;
    this._playTone(210, 290, 0.085, 'sine', 0.09, 0);
  };

  SoundEngine.prototype.playFeverPulse = function () {
    if (this.muted) return;
    var notes = [73.42, 73.42, 87.31, 110.0, 73.42, 73.42, 98.0, 82.41];
    var freq = notes[this.feverBeatIndex % notes.length];
    this.feverBeatIndex++;
    this._playTone(freq * 1.02, freq, 0.17, 'sawtooth', 0.13, 0);
    this._playTone(freq * 0.5, freq * 0.5, 0.18, 'sine', 0.15, 0);
  };

  SoundEngine.prototype.playFanfare = function () {
    if (this.muted) return;
    var chord = [440, 554.37, 659.25, 880];
    for (var i = 0; i < chord.length; i++) {
      this._playTone(chord[i], chord[i] * 1.005, 0.34, 'triangle', 0.14, i * 0.065);
    }
  };

  SoundEngine.prototype.playGameOver = function () {
    if (this.muted) return;
    this._playTone(340, 120, 0.45, 'sawtooth', 0.22, 0);
    this._playTone(220, 65, 0.65, 'triangle', 0.24, 0.12);
  };

  // =========================================================================
  // MAIN GAME APPLICATION
  // =========================================================================
  function PulseDriftApp() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.sound = new SoundEngine();

    // DOM elements
    this.dom = {
      hud: document.getElementById('hud'),
      score: document.getElementById('hud-score'),
      best: document.getElementById('hud-best'),
      wave: document.getElementById('hud-wave'),
      waveFill: document.getElementById('hud-wave-fill'),
      comboPill: document.getElementById('hud-combo-pill'),
      multiplier: document.getElementById('hud-multiplier'),
      feverTag: document.getElementById('hud-fever-tag'),
      comboFill: document.getElementById('hud-combo-fill'),
      shieldPips: document.querySelectorAll('#hud-shields .shield-pip'),
      btnTutorial: document.getElementById('btn-tutorial'),
      btnMute: document.getElementById('btn-mute'),
      muteLabel: document.getElementById('mute-label'),
      btnPause: document.getElementById('btn-pause'),
      tutorialBanner: document.getElementById('tutorial-banner'),
      tutorialStepBadge: document.getElementById('tutorial-step-badge'),
      tutorialInstruction: document.getElementById('tutorial-instruction'),
      tutorialProgressFill: document.getElementById('tutorial-progress-fill'),
      tutorialProgressLabel: document.getElementById('tutorial-progress-label'),
      btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
      arenaBanner: document.getElementById('arena-banner'),
      arenaBannerSub: document.getElementById('arena-banner-sub'),
      arenaBannerMain: document.getElementById('arena-banner-main'),
      overlayTitle: document.getElementById('overlay-title'),
      titleBest: document.getElementById('title-best-score'),
      btnPlay: document.getElementById('btn-play'),
      btnTitleTutorial: document.getElementById('btn-title-tutorial'),
      overlayPause: document.getElementById('overlay-pause'),
      btnResume: document.getElementById('btn-resume'),
      btnPauseTutorial: document.getElementById('btn-pause-tutorial'),
      btnPauseRestart: document.getElementById('btn-pause-restart'),
      overlayGameOver: document.getElementById('overlay-gameover'),
      goNewBest: document.getElementById('gameover-new-best'),
      goScore: document.getElementById('go-score'),
      goBest: document.getElementById('go-best'),
      goWave: document.getElementById('go-wave'),
      goCombo: document.getElementById('go-combo'),
      goGates: document.getElementById('go-gates'),
      goCrystals: document.getElementById('go-crystals'),
      btnRetry: document.getElementById('btn-retry'),
      btnGoTutorial: document.getElementById('btn-go-tutorial')
    };

    // Viewport transform state
    this.dpr = 1;
    this.vw = WORLD_W;
    this.vh = WORLD_H;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    // Mode: 'title' | 'tutorial' | 'playing' | 'paused' | 'gameover'
    this.mode = 'title';
    this.modeBeforePause = 'playing';

    // Persistent data
    this.bestScore = parseInt(storageGet(STORAGE_BEST, '0'), 10) || 0;
    this.tutorialDone = storageGet(STORAGE_TUTORIAL, '0') === '1';

    // Input state
    this.input = {
      left: false,
      right: false,
      spaceDown: false,
      mouseDown: false,
      tetherHeld: false,
      mouseActive: false,
      mouseWorldX: WORLD_W * 0.5,
      mouseWorldY: WORLD_H * 0.5
    };

    // Game runtime state
    this.time = 0;
    this.hitStopTimer = 0;
    this.shakeTrauma = 0;
    this.bannerTimer = 0;
    this.tutorialTransitionTimer = 0;
    this.feverPulseAccum = 0;
    this.waveBreatherTimer = 0;

    this.score = 0;
    this.wave = 1;
    this.waveProgress = 0;
    this.waveQuota = 5;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 1;
    this.gatesPassed = 0;
    this.crystalsSmashed = 0;
    this.gatesSinceShield = 0;
    this.shields = CONFIG.MAX_SHIELDS;
    this.invulnTimer = 0;
    this.wasFever = false;

    this.tutorial = createTutorialState();

    // Entities
    this.ship = this._createShip(WORLD_W * 0.35, WORLD_H * 0.55, -0.25);
    this.tetheredPylon = null;
    this.nearestPylonPreview = null;
    this.pylons = [];
    this.gates = [];
    this.crystals = [];
    this.drones = [];
    this.lasers = [];
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.wallRipples = [];
    this.stars = this._createStars();

    this._lastFrame = 0;
    this._rafId = 0;

    this._bindEvents();
    this._resize();
    this._syncMuteUI();
    this._syncBestUI();
    this._setupAttractDemo();
    this._startLoop();
  }

  PulseDriftApp.prototype._createStars = function () {
    var stars = [];
    for (var i = 0; i < 95; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        size: 0.7 + Math.random() * 1.9,
        alpha: 0.16 + Math.random() * 0.52,
        speed: 0.004 + Math.random() * 0.014,
        tint: i % 5 === 0 ? COLORS.electricCyan : (i % 9 === 0 ? COLORS.voltLime : '#dbe9ff')
      });
    }
    return stars;
  };

  PulseDriftApp.prototype._createShip = function (x, y, angle) {
    var spd = CONFIG.BASE_SPEED;
    return {
      x: x,
      y: y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      angle: angle,
      radius: CONFIG.SHIP_RADIUS,
      orbitRadius: 110,
      orbitDir: 1,
      orbitSpeed: CONFIG.ORBIT_MIN_SPEED,
      orbitTime: 0,
      driftCharge: 0,
      boostTimer: 0,
      trail: []
    };
  };

  PulseDriftApp.prototype._resize = function () {
    this.dpr = Math.min(global.devicePixelRatio || 1, 2.5);
    this.vw = global.innerWidth || WORLD_W;
    this.vh = global.innerHeight || WORLD_H;
    this.canvas.width = Math.max(1, Math.floor(this.vw * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.vh * this.dpr));
    this.canvas.style.width = this.vw + 'px';
    this.canvas.style.height = this.vh + 'px';

    this.scale = Math.min(this.vw / WORLD_W, this.vh / WORLD_H);
    this.offsetX = (this.vw - WORLD_W * this.scale) * 0.5;
    this.offsetY = (this.vh - WORLD_H * this.scale) * 0.5;
  };

  PulseDriftApp.prototype._screenToWorld = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    var sx = clientX - rect.left;
    var sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale
    };
  };

  PulseDriftApp.prototype._resetInput = function () {
    this.input.left = false;
    this.input.right = false;
    this.input.spaceDown = false;
    this.input.mouseDown = false;
    this.input.tetherHeld = false;
    this.tetheredPylon = null;
    this.sound.stopTetherHum();
  };

  PulseDriftApp.prototype._bindEvents = function () {
    var self = this;

    global.addEventListener('resize', function () {
      self._resize();
    });

    global.addEventListener('blur', function () {
      self.sound.stopTetherHum();
      self.input.spaceDown = false;
      self.input.mouseDown = false;
      self.input.tetherHeld = false;
      if (self.tetheredPylon) {
        self._releaseCurrentTether();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        self.sound.stopTetherHum();
        if (self.mode === 'playing') {
          self._pauseGame();
        }
      }
    });

    // Keyboard
    global.addEventListener('keydown', function (e) {
      var code = e.code;
      if (code === 'Space' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown') {
        e.preventDefault();
      }

      if (code === 'KeyM') {
        self.sound.toggleMute();
        self._syncMuteUI();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (self.mode === 'playing' || self.mode === 'tutorial') {
          self._pauseGame();
        } else if (self.mode === 'paused') {
          self._resumeGame();
        }
        return;
      }

      if (code === 'KeyR' && self.mode === 'gameover') {
        self.startArenaRun();
        return;
      }

      if (code === 'Enter') {
        if (self.mode === 'title') {
          self.handlePlayClicked();
          return;
        }
        if (self.mode === 'gameover') {
          self.startArenaRun();
          return;
        }
        if (self.mode === 'paused') {
          self._resumeGame();
          return;
        }
      }

      if (code === 'KeyA' || code === 'ArrowLeft') self.input.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') self.input.right = true;

      if (code === 'Space' && (self.mode === 'playing' || self.mode === 'tutorial')) {
        self.sound.ensureContext();
        if (!self.input.spaceDown) {
          self.input.spaceDown = true;
          self._syncTetherInput();
        }
      }
    });

    global.addEventListener('keyup', function (e) {
      var code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') self.input.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') self.input.right = false;
      if (code === 'Space') {
        self.input.spaceDown = false;
        self._syncTetherInput();
      }
    });

    // Pointer controls on canvas
    this.canvas.addEventListener('pointermove', function (e) {
      var pt = self._screenToWorld(e.clientX, e.clientY);
      self.input.mouseWorldX = pt.x;
      self.input.mouseWorldY = pt.y;
      self.input.mouseActive = true;
    });

    this.canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (self.mode !== 'playing' && self.mode !== 'tutorial') return;
      self.sound.ensureContext();
      var pt = self._screenToWorld(e.clientX, e.clientY);
      self.input.mouseWorldX = pt.x;
      self.input.mouseWorldY = pt.y;
      self.input.mouseActive = true;
      self.input.mouseDown = true;
      self._syncTetherInput();
    });

    global.addEventListener('pointerup', function () {
      if (self.input.mouseDown) {
        self.input.mouseDown = false;
        self._syncTetherInput();
      }
    });

    global.addEventListener('pointercancel', function () {
      if (self.input.mouseDown) {
        self.input.mouseDown = false;
        self._syncTetherInput();
      }
    });

    // Prevent HUD button presses from triggering canvas tether
    function bindButton(el, fn) {
      if (!el) return;
      el.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
      });
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        self.sound.ensureContext();
        fn();
      });
    }

    bindButton(this.dom.btnPlay, function () { self.handlePlayClicked(); });
    bindButton(this.dom.btnTitleTutorial, function () { self.startTutorial(); });
    bindButton(this.dom.btnTutorial, function () { self.startTutorial(); });
    bindButton(this.dom.btnSkipTutorial, function () {
      self.tutorialDone = true;
      storageSet(STORAGE_TUTORIAL, '1');
      self.startArenaRun();
    });
    bindButton(this.dom.btnMute, function () {
      self.sound.toggleMute();
      self._syncMuteUI();
    });
    bindButton(this.dom.btnPause, function () {
      if (self.mode === 'paused') self._resumeGame();
      else if (self.mode === 'playing' || self.mode === 'tutorial') self._pauseGame();
    });
    bindButton(this.dom.btnResume, function () { self._resumeGame(); });
    bindButton(this.dom.btnPauseTutorial, function () { self.startTutorial(); });
    bindButton(this.dom.btnPauseRestart, function () { self.startArenaRun(); });
    bindButton(this.dom.btnRetry, function () { self.startArenaRun(); });
    bindButton(this.dom.btnGoTutorial, function () { self.startTutorial(); });
  };

  PulseDriftApp.prototype._syncTetherInput = function () {
    var shouldHold = (this.mode === 'playing' || this.mode === 'tutorial') &&
      (this.input.spaceDown || this.input.mouseDown);

    var wasHeld = this.input.tetherHeld;
    this.input.tetherHeld = shouldHold;

    if (shouldHold && !wasHeld) {
      this._attemptTetherLock();
    } else if (!shouldHold && wasHeld) {
      if (this.tetheredPylon) {
        this._releaseCurrentTether();
      }
    }
  };

  PulseDriftApp.prototype._syncMuteUI = function () {
    var muted = this.sound.muted;
    this.dom.muteLabel.textContent = muted ? 'SFX OFF' : 'SFX ON';
    this.dom.btnMute.classList.toggle('muted', muted);
    this.dom.btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
  };

  PulseDriftApp.prototype._syncBestUI = function () {
    this.dom.best.textContent = String(this.bestScore);
    this.dom.titleBest.textContent = String(this.bestScore);
  };

  PulseDriftApp.prototype._showOverlay = function (which) {
    this.dom.overlayTitle.classList.toggle('hidden', which !== 'title');
    this.dom.overlayPause.classList.toggle('hidden', which !== 'pause');
    this.dom.overlayGameOver.classList.toggle('hidden', which !== 'gameover');
  };

  PulseDriftApp.prototype._showArenaBanner = function (sub, main, duration) {
    this.dom.arenaBannerSub.textContent = sub;
    this.dom.arenaBannerMain.textContent = main;
    this.dom.arenaBanner.classList.remove('hidden');
    // Re-trigger animation cleanly
    this.dom.arenaBanner.style.animation = 'none';
    void this.dom.arenaBanner.offsetWidth;
    this.dom.arenaBanner.style.animation = '';
    this.bannerTimer = duration || 1.75;
  };

  PulseDriftApp.prototype._hideArenaBanner = function () {
    this.dom.arenaBanner.classList.add('hidden');
    this.bannerTimer = 0;
  };

  // =========================================================================
  // GAME MODES & LIFECYCLE
  // =========================================================================
  PulseDriftApp.prototype.handlePlayClicked = function () {
    if (!this.tutorialDone) {
      this.startTutorial();
    } else {
      this.startArenaRun();
    }
  };

  PulseDriftApp.prototype._setupAttractDemo = function () {
    this.mode = 'title';
    this._resetInput();
    this._showOverlay('title');
    this.dom.hud.classList.add('hidden');
    this.dom.tutorialBanner.classList.add('hidden');
    this._hideArenaBanner();

    this.pylons = [
      this._makePylon(WORLD_W * 0.32, WORLD_H * 0.48, 0, 0),
      this._makePylon(WORLD_W * 0.68, WORLD_H * 0.52, 0, 0)
    ];
    this.gates = [
      this._makeGate(WORLD_W * 0.5, WORLD_H * 0.3, Math.PI * 0.5, CONFIG.GATE_HALF_WIDTH),
      this._makeGate(WORLD_W * 0.5, WORLD_H * 0.72, Math.PI * 0.5, CONFIG.GATE_HALF_WIDTH)
    ];
    this.crystals = [
      this._makeCrystal(WORLD_W * 0.2, WORLD_H * 0.28),
      this._makeCrystal(WORLD_W * 0.8, WORLD_H * 0.74)
    ];
    this.drones = [];
    this.lasers = [];
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.ship = this._createShip(WORLD_W * 0.32, WORLD_H * 0.48 - 115, 0);
    this.ship.orbitRadius = 115;
    this.ship.orbitDir = 1;
    this.tetheredPylon = this.pylons[0];
    this.demoSwitchTimer = 2.0;
  };

  PulseDriftApp.prototype.startTutorial = function () {
    this.mode = 'tutorial';
    this._resetInput();
    this._showOverlay(null);
    this.dom.hud.classList.remove('hidden');
    this.dom.tutorialBanner.classList.remove('hidden');
    this._hideArenaBanner();

    this.tutorial = createTutorialState();
    this.tutorialTransitionTimer = 0;

    this.score = 0;
    this.wave = 1;
    this.waveProgress = 0;
    this.waveQuota = 3;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 1;
    this.gatesPassed = 0;
    this.crystalsSmashed = 0;
    this.gatesSinceShield = 0;
    this.shields = CONFIG.MAX_SHIELDS;
    this.invulnTimer = 0;
    this.wasFever = false;
    this.hitStopTimer = 0;
    this.shakeTrauma = 0;

    this.drones = [];
    this.lasers = [];
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.wallRipples = [];

    this._setupTutorialStep1();
    this._syncHudUI();
    this._syncTutorialUI();
  };

  PulseDriftApp.prototype._setupTutorialStep1 = function () {
    this.pylons = [
      this._makePylon(WORLD_W * 0.5, 379, 0, 0)
    ];
    this.gates = [];
    this.crystals = [];
    this.ship = this._createShip(WORLD_W * 0.28, 445, -0.34);
    this.tetheredPylon = null;
    this.rings.push({
      x: this.pylons[0].x,
      y: this.pylons[0].y,
      r: 22,
      maxR: 165,
      color: COLORS.electricCyan,
      alpha: 0.9,
      width: 3
    });
  };

  PulseDriftApp.prototype._setupTutorialStep2 = function () {
    // Dynamically position a generous Gold Score Gate cleanly ahead of current orbit tangent!
    var p = this.pylons[0] || this._makePylon(WORLD_W * 0.5, 379, 0, 0);
    if (this.pylons.length === 0) this.pylons.push(p);

    var rx = this.ship.x - p.x;
    var ry = this.ship.y - p.y;
    var curTheta = Math.atan2(ry, rx);
    var dir = this.ship.orbitDir || 1;
    // Place gate ~110 degrees further around orbit along exact un-clamped tangent projection
    var releaseTheta = curTheta + dir * 1.92;
    var orbitR = clamp(Math.hypot(rx, ry), 85, 130);
    var releaseX = p.x + Math.cos(releaseTheta) * orbitR;
    var releaseY = p.y + Math.sin(releaseTheta) * orbitR;
    var tan = computeTangentVector(releaseX - p.x, releaseY - p.y, dir);

    var gateX = clamp(releaseX + tan.x * 155, ARENA_BOUNDS.minX + 100, ARENA_BOUNDS.maxX - 100);
    var gateY = clamp(releaseY + tan.y * 155, ARENA_BOUNDS.minY + 85, ARENA_BOUNDS.maxY - 85);

    // Gate bar perpendicular to launch vector so ship threads straight through center
    var gateAngle = Math.atan2(tan.y, tan.x) + Math.PI * 0.5;
    var gate = this._makeGate(gateX, gateY, gateAngle, CONFIG.TUTORIAL_GATE_HALF_WIDTH);
    gate.label = 'GOLD GATE';
    this.gates = [gate];
    this.crystals = [];

    this._spawnBurst(gateX, gateY, COLORS.solarGold, 18, 220);
    this.rings.push({
      x: gateX,
      y: gateY,
      r: 18,
      maxR: 140,
      color: COLORS.solarGold,
      alpha: 0.95,
      width: 3
    });
  };

  PulseDriftApp.prototype._setupTutorialStep3 = function () {
    this.pylons = [
      this._makePylon(WORLD_W * 0.34, WORLD_H * 0.56, 0, 0),
      this._makePylon(WORLD_W * 0.66, WORLD_H * 0.56, 0, 0)
    ];
    var g1 = this._makeGate(WORLD_W * 0.5, WORLD_H * 0.37, Math.PI * 0.5, CONFIG.TUTORIAL_GATE_HALF_WIDTH);
    var g2 = this._makeGate(WORLD_W * 0.5, WORLD_H * 0.74, Math.PI * 0.5, CONFIG.TUTORIAL_GATE_HALF_WIDTH);
    g1.label = 'GOLD GATE';
    g2.label = 'GOLD GATE';
    this.gates = [g1, g2];

    var c1 = this._makeCrystal(WORLD_W * 0.18, WORLD_H * 0.42);
    var c2 = this._makeCrystal(WORLD_W * 0.82, WORLD_H * 0.42);
    c1.label = 'CRYSTAL';
    c2.label = 'CRYSTAL';
    this.crystals = [c1, c2];

    this._spawnBurst(c1.x, c1.y, COLORS.electricCyan, 14, 180);
    this._spawnBurst(c2.x, c2.y, COLORS.electricCyan, 14, 180);
  };

  PulseDriftApp.prototype._syncTutorialUI = function () {
    if (this.mode !== 'tutorial') return;
    var t = this.tutorial;
    if (t.completed) {
      this.dom.tutorialStepBadge.textContent = 'TRAINING COMPLETE';
      this.dom.tutorialInstruction.textContent = 'All systems nominal — launching Orbital Arena!';
      this.dom.tutorialProgressFill.style.width = '100%';
      this.dom.tutorialProgressLabel.textContent = 'DONE!';
      return;
    }

    if (t.step === 1) {
      var pct1 = Math.round((t.orbitAccum / CONFIG.TUTORIAL_ORBIT_GOAL) * 100);
      this.dom.tutorialStepBadge.textContent = 'TRAINING 1 / 3';
      this.dom.tutorialInstruction.textContent = 'Hold SPACE or LEFT CLICK near the glowing pylon to laser-tether & orbit!';
      this.dom.tutorialProgressFill.style.width = pct1 + '%';
      this.dom.tutorialProgressLabel.textContent = t.orbitAccum.toFixed(1) + 's / 0.6s';
    } else if (t.step === 2) {
      this.dom.tutorialStepBadge.textContent = 'TRAINING 2 / 3';
      this.dom.tutorialInstruction.textContent = 'Release to SLINGSHOT through the glowing Gold Gate!';
      var chargePct = this.tetheredPylon ? Math.round(this.ship.driftCharge * 100) : 0;
      this.dom.tutorialProgressFill.style.width = (this.tetheredPylon ? Math.max(25, chargePct) : 15) + '%';
      this.dom.tutorialProgressLabel.textContent = this.tetheredPylon ? 'AIM & RELEASE' : 'TETHER & AIM';
    } else if (t.step === 3) {
      var pct3 = t.step3Gates >= 1 ? 50 : 0;
      this.dom.tutorialStepBadge.textContent = 'TRAINING 3 / 3';
      this.dom.tutorialInstruction.textContent = 'Chain 2 gates or smash a Crystal Target to ignite your Combo Multiplier!';
      this.dom.tutorialProgressFill.style.width = pct3 + '%';
      this.dom.tutorialProgressLabel.textContent = t.step3Gates + '/2 Gates · 0/1 Crystal';
    }
  };

  PulseDriftApp.prototype.startArenaRun = function () {
    this.mode = 'playing';
    this._resetInput();
    this._showOverlay(null);
    this.dom.hud.classList.remove('hidden');
    this.dom.tutorialBanner.classList.add('hidden');
    this._hideArenaBanner();

    this.score = 0;
    this.wave = 1;
    this.waveProgress = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 1;
    this.gatesPassed = 0;
    this.crystalsSmashed = 0;
    this.gatesSinceShield = 0;
    this.shields = CONFIG.MAX_SHIELDS;
    this.invulnTimer = 0;
    this.wasFever = false;
    this.hitStopTimer = 0;
    this.shakeTrauma = 0;
    this.feverPulseAccum = 0;

    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.wallRipples = [];

    this.ship = this._createShip(WORLD_W * 0.5, WORLD_H * 0.72, -Math.PI * 0.5 + 0.35);
    this.tetheredPylon = null;

    this._loadWave(1, true);
    this._syncHudUI();
  };

  PulseDriftApp.prototype._loadWave = function (waveNum, isFirst) {
    var wc = createInitialWaveConfig(waveNum);
    this.wave = wc.wave;
    this.waveProgress = 0;
    this.waveQuota = wc.objectiveQuota;
    this.waveBreatherTimer = isFirst ? 0.5 : 1.0;

    // Release tether cleanly if pylons rebuild
    if (this.tetheredPylon) {
      this.tetheredPylon = null;
      this.sound.stopTetherHum();
    }

    // Build well-spaced Gravity Pylons
    this.pylons = [];
    var layouts = {
      4: [
        [0.27, 0.35], [0.73, 0.35],
        [0.27, 0.70], [0.73, 0.70]
      ],
      5: [
        [0.24, 0.34], [0.76, 0.34],
        [0.50, 0.52],
        [0.24, 0.72], [0.76, 0.72]
      ],
      6: [
        [0.22, 0.34], [0.50, 0.32], [0.78, 0.34],
        [0.22, 0.72], [0.50, 0.72], [0.78, 0.72]
      ]
    };
    var pts = layouts[wc.pylonCount] || layouts[4];
    for (var i = 0; i < pts.length; i++) {
      var px = pts[i][0] * WORLD_W;
      var py = pts[i][1] * WORLD_H;
      var moves = i < wc.movingPylons;
      var ampX = moves ? (38 + (i % 2) * 28) : 0;
      var ampY = moves ? (28 + ((i + 1) % 2) * 24) : 0;
      var pylon = this._makePylon(px, py, ampX, ampY);
      pylon.phase = i * 1.45;
      pylon.moveSpeed = 0.7 + (i % 3) * 0.22;
      this.pylons.push(pylon);
    }

    // Spawn Gold Gates & Crystal Targets
    this.gates = [];
    for (var g = 0; g < wc.gateCount; g++) {
      this.gates.push(this._spawnGate());
    }

    this.crystals = [];
    for (var c = 0; c < wc.crystalCount; c++) {
      this.crystals.push(this._spawnCrystal());
    }

    // Spawn Crimson Hazard Drones (always telegraphed & far from ship)
    this.drones = [];
    for (var d = 0; d < wc.droneCount; d++) {
      this.drones.push(this._spawnDrone(wc.droneSpeed, d));
    }

    // Spawn Pulsing Laser Sweep Hazards (Wave 3+)
    this.lasers = [];
    for (var l = 0; l < wc.laserCount; l++) {
      this.lasers.push(this._spawnLaserSweep(l, wc.laserCount));
    }

    this._showArenaBanner('WAVE ' + wc.wave, wc.subtitle, 1.85);
    if (!isFirst) {
      this.sound.playFanfare();
      this.score += 250 * wc.wave;
      this._spawnPopup(this.ship.x, this.ship.y - 32, 'WAVE CLEAR +' + (250 * wc.wave), COLORS.voltLime, 1.25);
    }
  };

  PulseDriftApp.prototype._pauseGame = function () {
    if (this.mode !== 'playing' && this.mode !== 'tutorial') return;
    this.modeBeforePause = this.mode;
    this.mode = 'paused';
    this.sound.stopTetherHum();
    this.input.tetherHeld = false;
    this.input.spaceDown = false;
    this.input.mouseDown = false;
    this._showOverlay('pause');
  };

  PulseDriftApp.prototype._resumeGame = function () {
    if (this.mode !== 'paused') return;
    this.mode = this.modeBeforePause || 'playing';
    this._showOverlay(null);
    this._lastFrame = performance.now();
  };

  PulseDriftApp.prototype._triggerGameOver = function () {
    this.mode = 'gameover';
    this.sound.stopTetherHum();
    this.sound.playGameOver();
    this._resetInput();
    this.dom.tutorialBanner.classList.add('hidden');
    this._hideArenaBanner();

    this._spawnBurst(this.ship.x, this.ship.y, COLORS.neonCoral, 42, 360);
    this._spawnBurst(this.ship.x, this.ship.y, COLORS.electricCyan, 24, 240);
    this.shakeTrauma = 1.0;

    var isNewBest = this.score > this.bestScore;
    if (isNewBest) {
      this.bestScore = this.score;
      storageSet(STORAGE_BEST, this.bestScore);
      this._syncBestUI();
    }

    this.dom.goNewBest.classList.toggle('hidden', !isNewBest);
    this.dom.goScore.textContent = String(this.score);
    this.dom.goBest.textContent = String(this.bestScore);
    this.dom.goWave.textContent = String(this.wave);
    this.dom.goCombo.textContent = '×' + this.maxCombo;
    this.dom.goGates.textContent = String(this.gatesPassed);
    this.dom.goCrystals.textContent = String(this.crystalsSmashed);

    this._showOverlay('gameover');
  };

  // =========================================================================
  // ENTITY FACTORIES & FAIR SPAWNING
  // =========================================================================
  PulseDriftApp.prototype._makePylon = function (x, y, ampX, ampY) {
    return {
      x: x,
      y: y,
      baseX: x,
      baseY: y,
      vx: 0,
      vy: 0,
      ampX: ampX || 0,
      ampY: ampY || 0,
      phase: 0,
      moveSpeed: 0.75,
      radius: 20,
      spin: Math.random() * Math.PI * 2,
      pulse: Math.random() * Math.PI * 2
    };
  };

  PulseDriftApp.prototype._makeGate = function (x, y, angle, halfWidth) {
    return {
      x: x,
      y: y,
      angle: angle,
      halfWidth: halfWidth || CONFIG.GATE_HALF_WIDTH,
      pulse: Math.random() * Math.PI * 2,
      spawnAnim: 0,
      label: null
    };
  };

  PulseDriftApp.prototype._makeCrystal = function (x, y) {
    return {
      x: x,
      y: y,
      radius: CONFIG.CRYSTAL_RADIUS,
      spin: Math.random() * Math.PI * 2,
      pulse: Math.random() * Math.PI * 2,
      spawnAnim: 0,
      label: null
    };
  };

  PulseDriftApp.prototype._findSafeSpot = function (minDistFromShip, minDistFromPylons, pad) {
    var margin = pad || 110;
    var bestX = WORLD_W * 0.5;
    var bestY = WORLD_H * 0.5;
    var bestScore = -1;

    for (var attempt = 0; attempt < 36; attempt++) {
      var x = ARENA_BOUNDS.minX + margin + Math.random() * (ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX - margin * 2);
      var y = ARENA_BOUNDS.minY + margin + Math.random() * (ARENA_BOUNDS.maxY - ARENA_BOUNDS.minY - margin * 2);

      var dShip = Math.hypot(x - this.ship.x, y - this.ship.y);
      var minPylon = 9999;
      for (var i = 0; i < this.pylons.length; i++) {
        minPylon = Math.min(minPylon, Math.hypot(x - this.pylons[i].x, y - this.pylons[i].y));
      }
      var minOther = 9999;
      for (var g = 0; g < this.gates.length; g++) {
        minOther = Math.min(minOther, Math.hypot(x - this.gates[g].x, y - this.gates[g].y));
      }
      for (var c = 0; c < this.crystals.length; c++) {
        minOther = Math.min(minOther, Math.hypot(x - this.crystals[c].x, y - this.crystals[c].y));
      }

      if (dShip >= minDistFromShip && minPylon >= minDistFromPylons && minOther >= 120) {
        return { x: x, y: y };
      }

      var heuristic = Math.min(dShip, 340) + Math.min(minPylon, 180) + Math.min(minOther, 180);
      if (heuristic > bestScore) {
        bestScore = heuristic;
        bestX = x;
        bestY = y;
      }
    }

    return { x: bestX, y: bestY };
  };

  PulseDriftApp.prototype._spawnGate = function () {
    var spot = this._findSafeSpot(220, 105, 115);
    // Orient gate facing cleanly near nearest pylon tangent for super fun slingshots
    var angle = Math.random() * Math.PI;
    if (this.pylons.length > 0) {
      var nearest = this.pylons[0];
      var bestD = 9999;
      for (var i = 0; i < this.pylons.length; i++) {
        var d = Math.hypot(spot.x - this.pylons[i].x, spot.y - this.pylons[i].y);
        if (d < bestD) {
          bestD = d;
          nearest = this.pylons[i];
        }
      }
      // Radial angle makes the gate opening perpendicular to tangential orbital release!
      angle = Math.atan2(spot.y - nearest.y, spot.x - nearest.x) + (Math.random() - 0.5) * 0.45;
    }
    return this._makeGate(spot.x, spot.y, angle, CONFIG.GATE_HALF_WIDTH);
  };

  PulseDriftApp.prototype._spawnCrystal = function () {
    var spot = this._findSafeSpot(210, 95, 95);
    return this._makeCrystal(spot.x, spot.y);
  };

  PulseDriftApp.prototype._spawnDrone = function (speed, index) {
    var spot = this._findSafeSpot(290, 80, 80);
    var dir = Math.random() * Math.PI * 2;
    return {
      x: spot.x,
      y: spot.y,
      vx: Math.cos(dir) * speed,
      vy: Math.sin(dir) * speed,
      speed: speed,
      radius: 17,
      spin: Math.random() * Math.PI * 2,
      homing: index % 2 === 1,
      telegraphTimer: 1.15
    };
  };

  PulseDriftApp.prototype._spawnLaserSweep = function (index, total) {
    var corners = [
      [ARENA_BOUNDS.minX + 55, ARENA_BOUNDS.minY + 55, 0.35],
      [ARENA_BOUNDS.maxX - 55, ARENA_BOUNDS.maxY - 55, Math.PI + 0.35],
      [ARENA_BOUNDS.maxX - 55, ARENA_BOUNDS.minY + 55, Math.PI - 0.4]
    ];
    var pick = corners[index % corners.length];
    return {
      x: pick[0],
      y: pick[1],
      angle: pick[2],
      sweepSpeed: (index % 2 === 0 ? 1 : -1) * (0.34 + 0.06 * index),
      length: 560,
      phaseTimer: 1.4 + index * 1.1,
      // state: 'cooldown' -> 'warn' -> 'fire'
      state: 'cooldown',
      radius: 15
    };
  };

  // =========================================================================
  // TETHER & SLINGSHOT ACTIONS
  // =========================================================================
  PulseDriftApp.prototype._attemptTetherLock = function () {
    if (this.tetheredPylon) return;
    var range = this.mode === 'tutorial' ? CONFIG.TUTORIAL_TETHER_RANGE : CONFIG.TETHER_RANGE;
    var found = findNearestPylon(this.ship, this.pylons, range);
    if (!found) return;

    var p = found.pylon;
    this.tetheredPylon = p;
    var rx = this.ship.x - p.x;
    var ry = this.ship.y - p.y;

    this.ship.orbitDir = computeOrbitDirection(rx, ry, this.ship.vx, this.ship.vy);
    this.ship.orbitRadius = clamp(found.dist, CONFIG.MIN_ORBIT_R, CONFIG.MAX_ORBIT_R);

    var curSpeed = Math.hypot(this.ship.vx, this.ship.vy);
    this.ship.orbitSpeed = clamp(Math.max(curSpeed * 0.92, CONFIG.ORBIT_MIN_SPEED), CONFIG.ORBIT_MIN_SPEED, CONFIG.ORBIT_MAX_SPEED);
    this.ship.orbitTime = 0;
    this.ship.driftCharge = 0;

    this.sound.startTetherHum();
    this.rings.push({
      x: p.x,
      y: p.y,
      r: p.radius,
      maxR: found.dist,
      color: COLORS.electricCyan,
      alpha: 0.72,
      width: 2.5
    });
    this._spawnBurst(this.ship.x, this.ship.y, COLORS.electricCyan, 8, 150);
  };

  PulseDriftApp.prototype._releaseCurrentTether = function () {
    var p = this.tetheredPylon;
    if (!p) return;
    this.tetheredPylon = null;
    this.sound.stopTetherHum();

    var res = releaseSlingshot(this.ship, p, CONFIG);
    this.sound.playSlingshot(res.driftCharge);

    if (res.driftCharge >= 0.14) {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.18 + res.driftCharge * 0.25);
      this._spawnDirectionalBurst(
        this.ship.x,
        this.ship.y,
        -res.dirX,
        -res.dirY,
        res.driftCharge > 0.65 ? COLORS.voltLime : COLORS.electricCyan,
        14 + Math.floor(res.driftCharge * 14),
        260 + res.driftCharge * 220
      );
      this.rings.push({
        x: this.ship.x,
        y: this.ship.y,
        r: 12,
        maxR: 62 + res.driftCharge * 46,
        color: COLORS.voltLime,
        alpha: 0.85,
        width: 2.8
      });
    }
  };

  // =========================================================================
  // SCORING, COMBO, FEVER & DAMAGE
  // =========================================================================
  PulseDriftApp.prototype._onGatePassed = function (gate, idx) {
    var boosted = this.ship.boostTimer > 0.05;
    this.gatesPassed += 1;
    this.combo += 1;
    this.comboTimer = this.mode === 'tutorial' ? CONFIG.TUTORIAL_COMBO_DURATION : CONFIG.COMBO_DURATION;

    var mult = computeMultiplier(this.combo);
    if (mult > this.maxCombo) this.maxCombo = mult;

    var feverNow = isFeverActive(this.combo);
    var basePts = boosted ? 150 : 100;
    var gained = basePts * mult;
    this.score += gained;

    this.sound.playGateChime(this.combo, boosted);
    this._spawnBurst(gate.x, gate.y, COLORS.solarGold, boosted ? 28 : 18, boosted ? 340 : 230);
    this._spawnBurst(gate.x, gate.y, COLORS.voltLime, 12, 260);
    this.rings.push({
      x: gate.x,
      y: gate.y,
      r: 20,
      maxR: 135,
      color: boosted ? COLORS.voltLime : COLORS.solarGold,
      alpha: 0.95,
      width: 3.5
    });

    if (boosted) {
      this.hitStopTimer = 0.028;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.28);
      this._spawnPopup(gate.x, gate.y - 18, 'SLINGSHOT +' + gained, COLORS.voltLime, 1.25);
    } else {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.14);
      this._spawnPopup(gate.x, gate.y - 14, '+' + gained + (mult > 1 ? ' ×' + mult : ''), COLORS.solarGold, 1.05);
    }

    // Shield restoration every 2 gates while damaged, OR on entering Fever!
    if (this.mode === 'playing') {
      if (this.shields < CONFIG.MAX_SHIELDS) {
        this.gatesSinceShield += 1;
        if (this.gatesSinceShield >= 2) {
          this.gatesSinceShield = 0;
          this.shields = Math.min(CONFIG.MAX_SHIELDS, this.shields + 1);
          this.sound.playShieldRestore();
          this._spawnPopup(this.ship.x, this.ship.y - 38, 'SHIELD +1', COLORS.electricCyan, 1.15);
          this.rings.push({
            x: this.ship.x,
            y: this.ship.y,
            r: 14,
            maxR: 92,
            color: COLORS.electricCyan,
            alpha: 0.9,
            width: 3
          });
        }
      } else {
        this.gatesSinceShield = 0;
      }
    }

    // Trigger Fever entrance celebration
    if (feverNow && !this.wasFever) {
      this.wasFever = true;
      this.feverPulseAccum = 0;
      this.sound.playFanfare();
      this._spawnPopup(this.ship.x, this.ship.y - 54, 'FEVER MODE ×5!', COLORS.voltLime, 1.45);
      if (this.mode === 'playing' && this.shields < CONFIG.MAX_SHIELDS) {
        this.shields += 1;
        this.sound.playShieldRestore();
      }
    }

    if (this.mode === 'tutorial') {
      this.gates.splice(idx, 1);
      var res = advanceTutorialStep(this.tutorial, { type: 'gate_passed', wasSlingshot: boosted });
      this._handleTutorialTransition(res);
      if (this.tutorial.step === 3 && !this.tutorial.completed && this.gates.length < 2) {
        var fresh = this._spawnGate();
        fresh.halfWidth = CONFIG.TUTORIAL_GATE_HALF_WIDTH;
        fresh.label = 'GOLD GATE';
        this.gates.push(fresh);
      }
      this._syncTutorialUI();
    } else {
      this.gates[idx] = this._spawnGate();
      this._advanceWaveProgress();
    }
  };

  PulseDriftApp.prototype._onCrystalSmashed = function (crystal, idx) {
    var boosted = this.ship.boostTimer > 0.05 || isFeverActive(this.combo);
    this.crystalsSmashed += 1;
    this.combo += 1;
    this.comboTimer = this.mode === 'tutorial' ? CONFIG.TUTORIAL_COMBO_DURATION : CONFIG.COMBO_DURATION;

    var mult = computeMultiplier(this.combo);
    if (mult > this.maxCombo) this.maxCombo = mult;

    var basePts = boosted ? 240 : 120;
    var gained = basePts * mult;
    this.score += gained;

    this.sound.playCrystalShatter(this.combo);
    this.hitStopTimer = 0.036;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.34);

    this._spawnBurst(crystal.x, crystal.y, COLORS.electricCyan, 26, 360);
    this._spawnBurst(crystal.x, crystal.y, COLORS.voltLime, 16, 290);
    this.rings.push({
      x: crystal.x,
      y: crystal.y,
      r: 14,
      maxR: boosted ? 175 : 110,
      color: COLORS.electricCyan,
      alpha: 0.95,
      width: 3.5
    });

    // Shattering a crystal while boosted emits a protective EMP pushback against nearby drones!
    if (boosted && this.mode === 'playing') {
      for (var d = 0; d < this.drones.length; d++) {
        var dr = this.drones[d];
        var dx = dr.x - crystal.x;
        var dy = dr.y - crystal.y;
        var dist = Math.hypot(dx, dy);
        if (dist < 220 && dist > 1) {
          dr.vx = (dx / dist) * dr.speed * 1.45;
          dr.vy = (dy / dist) * dr.speed * 1.45;
        }
      }
      this._spawnPopup(crystal.x, crystal.y - 18, 'CRUSH +' + gained, COLORS.electricCyan, 1.3);
    } else {
      this._spawnPopup(crystal.x, crystal.y - 14, 'CRYSTAL +' + gained, COLORS.electricCyan, 1.12);
    }

    if (isFeverActive(this.combo) && !this.wasFever) {
      this.wasFever = true;
      this.feverPulseAccum = 0;
      this.sound.playFanfare();
      this._spawnPopup(this.ship.x, this.ship.y - 54, 'FEVER MODE ×5!', COLORS.voltLime, 1.45);
    }

    if (this.mode === 'tutorial') {
      this.crystals.splice(idx, 1);
      var res = advanceTutorialStep(this.tutorial, { type: 'crystal_smashed' });
      this._handleTutorialTransition(res);
      this._syncTutorialUI();
    } else {
      this.crystals[idx] = this._spawnCrystal();
      this._advanceWaveProgress();
    }
  };

  PulseDriftApp.prototype._handleTutorialTransition = function (res) {
    if (!res || !res.transitioned) return;
    if (res.toStep === 2) {
      this.sound.playFanfare();
      this._spawnPopup(this.ship.x, this.ship.y - 36, 'ORBIT LOCKED!', COLORS.electricCyan, 1.3);
      this._setupTutorialStep2();
    } else if (res.toStep === 3) {
      this.sound.playFanfare();
      this._spawnPopup(this.ship.x, this.ship.y - 36, 'GREAT SLINGSHOT!', COLORS.voltLime, 1.35);
      this._setupTutorialStep3();
    } else if (res.toStep === 'complete') {
      this.sound.playFanfare();
      this.tutorialDone = true;
      storageSet(STORAGE_TUTORIAL, '1');
      this._showArenaBanner('ALL SYSTEMS READY', 'TRAINING COMPLETE — ENTERING ARENA', 2.0);
      this.tutorialTransitionTimer = 2.05;
      this._spawnBurst(this.ship.x, this.ship.y, COLORS.voltLime, 36, 360);
      this._spawnBurst(this.ship.x, this.ship.y, COLORS.electricCyan, 24, 280);
    }
  };

  PulseDriftApp.prototype._advanceWaveProgress = function () {
    this.waveProgress += 1;
    if (this.waveProgress >= this.waveQuota) {
      this._loadWave(this.wave + 1, false);
    }
  };

  PulseDriftApp.prototype._onHazardCollision = function (hx, hy) {
    if (this.mode !== 'playing') return;
    var stateProxy = {
      shields: this.shields,
      invulnTimer: this.invulnTimer,
      combo: this.combo,
      comboTimer: this.comboTimer
    };
    var res = applyShieldHit(stateProxy);
    if (!res.damaged) return;

    this.shields = stateProxy.shields;
    this.invulnTimer = stateProxy.invulnTimer;
    this.combo = stateProxy.combo;
    this.comboTimer = stateProxy.comboTimer;
    this.wasFever = false;
    this.gatesSinceShield = 0;

    this.sound.playShieldHit();
    this.hitStopTimer = 0.055;
    this.shakeTrauma = 0.85;

    this._spawnBurst(this.ship.x, this.ship.y, COLORS.neonCoral, 28, 320);
    this.rings.push({
      x: this.ship.x,
      y: this.ship.y,
      r: 18,
      maxR: 165,
      color: COLORS.neonCoral,
      alpha: 0.95,
      width: 4
    });

    // Knock nearby drones away so the player never gets unfairly pinned
    for (var i = 0; i < this.drones.length; i++) {
      var dr = this.drones[i];
      var dx = dr.x - this.ship.x;
      var dy = dr.y - this.ship.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 220 && dist > 1) {
        dr.vx = (dx / dist) * dr.speed * 1.4;
        dr.vy = (dy / dist) * dr.speed * 1.4;
      }
    }

    if (res.gameOver) {
      this._triggerGameOver();
    } else {
      this._spawnPopup(this.ship.x, this.ship.y - 30, 'SHIELD HIT! (' + this.shields + ' LEFT)', COLORS.neonCoral, 1.25);
      // Bounce ship away from hazard slightly
      var awayX = this.ship.x - hx;
      var awayY = this.ship.y - hy;
      var al = Math.hypot(awayX, awayY) || 1;
      if (!this.tetheredPylon) {
        this.ship.vx = (awayX / al) * CONFIG.BASE_SPEED * 1.1;
        this.ship.vy = (awayY / al) * CONFIG.BASE_SPEED * 1.1;
        this.ship.angle = Math.atan2(this.ship.vy, this.ship.vx);
      }
    }
  };

  // =========================================================================
  // FX HELPERS
  // =========================================================================
  PulseDriftApp.prototype._spawnBurst = function (x, y, color, count, maxSpeed) {
    for (var i = 0; i < count; i++) {
      if (this.particles.length > 260) this.particles.shift();
      var a = Math.random() * Math.PI * 2;
      var spd = (0.25 + Math.random() * 0.75) * maxSpeed;
      var life = 0.28 + Math.random() * 0.42;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: life,
        maxLife: life,
        size: 2 + Math.random() * 3.5,
        color: color
      });
    }
  };

  PulseDriftApp.prototype._spawnDirectionalBurst = function (x, y, dirX, dirY, color, count, maxSpeed) {
    var baseAngle = Math.atan2(dirY, dirX);
    for (var i = 0; i < count; i++) {
      if (this.particles.length > 260) this.particles.shift();
      var a = baseAngle + (Math.random() - 0.5) * 1.15;
      var spd = (0.35 + Math.random() * 0.75) * maxSpeed;
      var life = 0.22 + Math.random() * 0.34;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: life,
        maxLife: life,
        size: 2 + Math.random() * 3.2,
        color: color
      });
    }
  };

  PulseDriftApp.prototype._spawnPopup = function (x, y, text, color, scale) {
    this.popups.push({
      x: clamp(x, 110, WORLD_W - 110),
      y: clamp(y, 90, WORLD_H - 60),
      text: text,
      color: color || COLORS.voltLime,
      scale: scale || 1,
      life: 0.95,
      maxLife: 0.95
    });
  };

  // =========================================================================
  // MAIN SIMULATION STEP
  // =========================================================================
  PulseDriftApp.prototype._startLoop = function () {
    var self = this;
    this._lastFrame = performance.now();
    function tick(now) {
      var rawDt = (now - self._lastFrame) / 1000;
      self._lastFrame = now;
      var dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      self._update(dt);
      self._render();
      self._rafId = global.requestAnimationFrame(tick);
    }
    this._rafId = global.requestAnimationFrame(tick);
  };

  PulseDriftApp.prototype._update = function (dt) {
    this.time += dt;

    // Parallax starfield drifts continuously
    for (var s = 0; s < this.stars.length; s++) {
      var st = this.stars[s];
      st.x -= st.speed * dt;
      if (st.x < 0) st.x += 1;
    }

    if (this.mode === 'paused') return;

    // Camera shake decay
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);

    // Center banner countdown
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this._hideArenaBanner();
      }
    }

    // Hit-stop micro-freeze (brief tactile impact pause)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    // Attract mode demo on Title screen
    if (this.mode === 'title') {
      this._updateAttractDemo(dt);
      this._updateParticlesAndFX(dt);
      return;
    }

    if (this.mode === 'gameover') {
      this._updateParticlesAndFX(dt);
      return;
    }

    // Tutorial completion countdown into Wave 1
    if (this.mode === 'tutorial' && this.tutorial.completed) {
      this.tutorialTransitionTimer -= dt;
      if (this.tutorialTransitionTimer <= 0) {
        this.startArenaRun();
        return;
      }
    }

    // Update pylons (moving pylons in Wave 2+)
    for (var i = 0; i < this.pylons.length; i++) {
      var p = this.pylons[i];
      p.spin += dt * (p === this.tetheredPylon ? 3.2 : 1.0);
      p.pulse += dt * 3.1;
      var prevPx = p.x;
      var prevPy = p.y;
      if (p.ampX || p.ampY) {
        p.phase += dt * p.moveSpeed;
        p.x = clamp(p.baseX + Math.sin(p.phase) * p.ampX, ARENA_BOUNDS.minX + 150, ARENA_BOUNDS.maxX - 150);
        p.y = clamp(p.baseY + Math.cos(p.phase * 0.85) * p.ampY, ARENA_BOUNDS.minY + 125, ARENA_BOUNDS.maxY - 125);
      }
      p.vx = (p.x - prevPx) / dt;
      p.vy = (p.y - prevPy) / dt;
    }

    // Ship timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.ship.boostTimer > 0) this.ship.boostTimer = Math.max(0, this.ship.boostTimer - dt);
    if (this.waveBreatherTimer > 0) this.waveBreatherTimer = Math.max(0, this.waveBreatherTimer - dt);

    // Combo decay
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
        this.wasFever = false;
      }
    }

    // Fever rhythmic bass pulse
    if (this.mode === 'playing' && isFeverActive(this.combo)) {
      this.feverPulseAccum += dt;
      if (this.feverPulseAccum >= 0.234) { // ~128 BPM eighth/pulse feel
        this.feverPulseAccum -= 0.234;
        this.sound.playFeverPulse();
      }
    }

    // Auto-attempt lock if player holds tether and flies into range of a pylon
    if (this.input.tetherHeld && !this.tetheredPylon) {
      this._attemptTetherLock();
    }

    // Ship physics step
    this.ship.prevX = this.ship.x;
    this.ship.prevY = this.ship.y;

    if (this.tetheredPylon) {
      stepOrbitPhysics(this.ship, this.tetheredPylon, dt, CONFIG);
      this.sound.updateTetherHum(this.ship.driftCharge);

      // Orbit sparks peel off the skiff hull
      if (Math.random() < 0.38 + this.ship.driftCharge * 0.52) {
        this._spawnDirectionalBurst(
          this.ship.x,
          this.ship.y,
          -Math.cos(this.ship.angle),
          -Math.sin(this.ship.angle),
          this.ship.driftCharge > 0.65 ? COLORS.voltLime : COLORS.electricCyan,
          1,
          140 + this.ship.driftCharge * 120
        );
      }

      // Tutorial Step 1 orbit progress
      if (this.mode === 'tutorial' && this.tutorial.step === 1) {
        var tutRes = advanceTutorialStep(this.tutorial, { type: 'orbit_tick', dt: dt });
        this._handleTutorialTransition(tutRes);
      }

      // Guard arena wall while orbiting: softly bounce & detach if clipped
      var outWall = (
        this.ship.x < ARENA_BOUNDS.minX + this.ship.radius ||
        this.ship.x > ARENA_BOUNDS.maxX - this.ship.radius ||
        this.ship.y < ARENA_BOUNDS.minY + this.ship.radius ||
        this.ship.y > ARENA_BOUNDS.maxY - this.ship.radius
      );
      if (outWall) {
        this.tetheredPylon = null;
        this.sound.stopTetherHum();
        var wbOrb = resolveWallBounce(this.ship, ARENA_BOUNDS);
        if (wbOrb.bounced) this._onWallBounce(wbOrb);
      }
    } else {
      // Free glide flight with gentle steering
      var speed = Math.hypot(this.ship.vx, this.ship.vy);
      var targetCruise = CONFIG.BASE_SPEED * (isFeverActive(this.combo) ? 1.12 : 1.0);
      if (speed > targetCruise) {
        var decay = this.ship.boostTimer > 0 ? CONFIG.SPEED_DECAY * 0.42 : CONFIG.SPEED_DECAY;
        speed = Math.max(targetCruise, speed - (speed - targetCruise) * Math.min(1, dt * decay));
      } else {
        speed = Math.min(targetCruise, speed + 240 * dt);
      }

      var turn = 0;
      if (this.input.left) turn -= CONFIG.STEER_RATE_KEY * dt;
      if (this.input.right) turn += CONFIG.STEER_RATE_KEY * dt;

      // Subtle curve toward mouse cursor if keyboard steering isn't active
      if (!this.input.left && !this.input.right && this.input.mouseActive) {
        var mdx = this.input.mouseWorldX - this.ship.x;
        var mdy = this.input.mouseWorldY - this.ship.y;
        if (Math.hypot(mdx, mdy) > 52) {
          var desiredAngle = Math.atan2(mdy, mdx);
          var diff = normalizeAngle(desiredAngle - this.ship.angle);
          if (Math.abs(diff) > 0.08) {
            turn += clamp(diff * 2.1, -CONFIG.STEER_RATE_MOUSE, CONFIG.STEER_RATE_MOUSE) * dt;
          }
        }
      }

      // Tutorial Step 1 helper: gently curve toward center pylon if idling away so player never gets stuck
      if (this.mode === 'tutorial' && this.tutorial.step === 1 && !this.input.left && !this.input.right && this.pylons[0]) {
        var pdx = this.pylons[0].x - this.ship.x;
        var pdy = this.pylons[0].y - this.ship.y;
        var pDist = Math.hypot(pdx, pdy);
        if (pDist > 260) {
          var toCenter = Math.atan2(pdy, pdx);
          var cDiff = normalizeAngle(toCenter - this.ship.angle);
          turn += clamp(cDiff, -0.75, 0.75) * dt;
        }
      }

      this.ship.angle = normalizeAngle(this.ship.angle + turn);
      this.ship.vx = Math.cos(this.ship.angle) * speed;
      this.ship.vy = Math.sin(this.ship.angle) * speed;
      this.ship.x += this.ship.vx * dt;
      this.ship.y += this.ship.vy * dt;

      var wb = resolveWallBounce(this.ship, ARENA_BOUNDS);
      if (wb.bounced) {
        this._onWallBounce(wb);
      }
    }

    // Ribbon trail sample
    this.ship.trail.push({
      x: this.ship.x,
      y: this.ship.y,
      boosted: this.ship.boostTimer > 0.05 || this.ship.driftCharge > 0.55,
      fever: isFeverActive(this.combo)
    });
    var maxTrail = isFeverActive(this.combo) ? 34 : 26;
    while (this.ship.trail.length > maxTrail) {
      this.ship.trail.shift();
    }

    // Preview nearest lockable pylon
    var previewRange = this.mode === 'tutorial' ? CONFIG.TUTORIAL_TETHER_RANGE : CONFIG.TETHER_RANGE;
    this.nearestPylonPreview = this.tetheredPylon
      ? null
      : findNearestPylon(this.ship, this.pylons, previewRange);

    // Update & check Gold Score Gates
    var waveBefore = this.wave;
    var tutStepBefore = this.tutorial.step;
    var tutDoneBefore = this.tutorial.completed;
    for (var g = this.gates.length - 1; g >= 0; g--) {
      var gate = this.gates[g];
      if (!gate) continue;
      gate.pulse += dt * 4.2;
      gate.spawnAnim = Math.min(1, gate.spawnAnim + dt * 4.5);
      if (checkGateCrossing(this.ship.prevX, this.ship.prevY, this.ship.x, this.ship.y, gate, this.ship.radius + 5)) {
        this._onGatePassed(gate, g);
        if (this.wave !== waveBefore || this.tutorial.step !== tutStepBefore || this.tutorial.completed !== tutDoneBefore) {
          break;
        }
      }
    }

    // Update & check Crystal Targets
    waveBefore = this.wave;
    tutStepBefore = this.tutorial.step;
    tutDoneBefore = this.tutorial.completed;
    for (var c = this.crystals.length - 1; c >= 0; c--) {
      var cr = this.crystals[c];
      if (!cr) continue;
      cr.spin += dt * 1.9;
      cr.pulse += dt * 3.8;
      cr.spawnAnim = Math.min(1, cr.spawnAnim + dt * 4.5);

      // Subtle magnetic pull during Fever Mode
      if (isFeverActive(this.combo)) {
        var cdx = this.ship.x - cr.x;
        var cdy = this.ship.y - cr.y;
        var cd = Math.hypot(cdx, cdy);
        if (cd < 140 && cd > 1) {
          cr.x += (cdx / cd) * 165 * dt;
          cr.y += (cdy / cd) * 165 * dt;
        }
      }

      var hitDist = pointToSegmentDistance(cr.x, cr.y, this.ship.prevX, this.ship.prevY, this.ship.x, this.ship.y);
      if (hitDist <= cr.radius + this.ship.radius + 4) {
        this._onCrystalSmashed(cr, c);
        if (this.wave !== waveBefore || this.tutorial.step !== tutStepBefore || this.tutorial.completed !== tutDoneBefore) {
          break;
        }
      }
    }

    // Update Crimson Hazard Drones & Pulsing Lasers (ARENA MODE ONLY — NEVER IN TUTORIAL)
    if (this.mode === 'playing') {
      this._updateHazards(dt);
    }

    this._updateParticlesAndFX(dt);
    this._syncHudUI();
    if (this.mode === 'tutorial') {
      this._syncTutorialUI();
    }
  };

  PulseDriftApp.prototype._updateAttractDemo = function (dt) {
    this.demoSwitchTimer -= dt;
    if (this.tetheredPylon) {
      stepOrbitPhysics(this.ship, this.tetheredPylon, dt, CONFIG);
      if (this.demoSwitchTimer <= 0) {
        releaseSlingshot(this.ship, this.tetheredPylon, CONFIG);
        this.tetheredPylon = null;
        this.demoSwitchTimer = 1.15;
      }
    } else {
      this.ship.x += this.ship.vx * dt;
      this.ship.y += this.ship.vy * dt;
      resolveWallBounce(this.ship, ARENA_BOUNDS);
      if (this.demoSwitchTimer <= 0) {
        var found = findNearestPylon(this.ship, this.pylons, 360);
        if (found) {
          this.tetheredPylon = found.pylon;
          this.ship.orbitDir = computeOrbitDirection(
            this.ship.x - found.pylon.x,
            this.ship.y - found.pylon.y,
            this.ship.vx,
            this.ship.vy
          );
          this.ship.orbitRadius = clamp(found.dist, 75, 165);
          this.ship.orbitSpeed = 350;
          this.demoSwitchTimer = 1.55;
        }
      }
    }
    this.ship.trail.push({ x: this.ship.x, y: this.ship.y, boosted: !this.tetheredPylon, fever: false });
    if (this.ship.trail.length > 28) this.ship.trail.shift();
    for (var i = 0; i < this.pylons.length; i++) {
      this.pylons[i].spin += dt * 1.4;
      this.pylons[i].pulse += dt * 3;
    }
    for (var g = 0; g < this.gates.length; g++) {
      this.gates[g].pulse += dt * 3.5;
      this.gates[g].spawnAnim = 1;
    }
    for (var c = 0; c < this.crystals.length; c++) {
      this.crystals[c].spin += dt * 1.6;
      this.crystals[c].spawnAnim = 1;
    }
  };

  PulseDriftApp.prototype._updateHazards = function (dt) {
    // Crimson Hazard Drones
    for (var i = 0; i < this.drones.length; i++) {
      var dr = this.drones[i];
      dr.spin += dt * 3.6;

      if (dr.telegraphTimer > 0) {
        dr.telegraphTimer = Math.max(0, dr.telegraphTimer - dt);
        continue;
      }

      if (dr.homing && this.waveBreatherTimer <= 0) {
        var dx = this.ship.x - dr.x;
        var dy = this.ship.y - dr.y;
        var d = Math.hypot(dx, dy) || 1;
        var desiredVx = (dx / d) * dr.speed;
        var desiredVy = (dy / d) * dr.speed;
        dr.vx += (desiredVx - dr.vx) * Math.min(1, dt * 1.15);
        dr.vy += (desiredVy - dr.vy) * Math.min(1, dt * 1.15);
      }

      // Normalize speed
      var spd = Math.hypot(dr.vx, dr.vy) || 1;
      var targetSpd = dr.speed;
      if (spd > targetSpd) {
        var nextSpd = Math.max(targetSpd, spd - 260 * dt);
        dr.vx = (dr.vx / spd) * nextSpd;
        dr.vy = (dr.vy / spd) * nextSpd;
      }

      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;

      // Bounce drones cleanly inside arena
      var pad = dr.radius + 4;
      if (dr.x < ARENA_BOUNDS.minX + pad) { dr.x = ARENA_BOUNDS.minX + pad; dr.vx = Math.abs(dr.vx); }
      if (dr.x > ARENA_BOUNDS.maxX - pad) { dr.x = ARENA_BOUNDS.maxX - pad; dr.vx = -Math.abs(dr.vx); }
      if (dr.y < ARENA_BOUNDS.minY + pad) { dr.y = ARENA_BOUNDS.minY + pad; dr.vy = Math.abs(dr.vy); }
      if (dr.y > ARENA_BOUNDS.maxY - pad) { dr.y = ARENA_BOUNDS.maxY - pad; dr.vy = -Math.abs(dr.vy); }

      // Ship collision
      var hitDist = pointToSegmentDistance(dr.x, dr.y, this.ship.prevX, this.ship.prevY, this.ship.x, this.ship.y);
      if (hitDist <= dr.radius + this.ship.radius - 2) {
        this._onHazardCollision(dr.x, dr.y);
      }
    }

    // Pulsing Laser Sweep Emitters (Wave 3+)
    for (var l = 0; l < this.lasers.length; l++) {
      var lz = this.lasers[l];
      lz.phaseTimer -= dt;
      if (lz.state === 'cooldown') {
        lz.angle += lz.sweepSpeed * 0.45 * dt;
        if (lz.phaseTimer <= 0) {
          lz.state = 'warn';
          lz.phaseTimer = 1.05;
        }
      } else if (lz.state === 'warn') {
        lz.angle += lz.sweepSpeed * 0.25 * dt;
        if (lz.phaseTimer <= 0) {
          lz.state = 'fire';
          lz.phaseTimer = 1.65;
        }
      } else if (lz.state === 'fire') {
        lz.angle += lz.sweepSpeed * dt;
        var ex = lz.x + Math.cos(lz.angle) * lz.length;
        var ey = lz.y + Math.sin(lz.angle) * lz.length;
        var distBeam = pointToSegmentDistance(this.ship.x, this.ship.y, lz.x, lz.y, ex, ey);
        if (distBeam <= this.ship.radius + 5) {
          this._onHazardCollision(lz.x, lz.y);
        }
        if (lz.phaseTimer <= 0) {
          lz.state = 'cooldown';
          lz.phaseTimer = 2.1;
        }
      }
    }
  };

  PulseDriftApp.prototype._onWallBounce = function (wb) {
    this.sound.playWallBounce();
    this._spawnBurst(wb.hitX, wb.hitY, COLORS.electricCyan, 8, 160);
    this.wallRipples.push({
      x: wb.hitX,
      y: wb.hitY,
      side: wb.side,
      life: 0.42,
      maxLife: 0.42
    });
  };

  PulseDriftApp.prototype._updateParticlesAndFX = function (dt) {
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.14, dt);
      pt.vy *= Math.pow(0.14, dt);
    }

    for (var r = this.rings.length - 1; r >= 0; r--) {
      var rg = this.rings[r];
      rg.r += (rg.maxR - rg.r) * Math.min(1, dt * 8.5) + 45 * dt;
      rg.alpha -= dt * 2.1;
      if (rg.alpha <= 0.02 || rg.r >= rg.maxR) {
        this.rings.splice(r, 1);
      }
    }

    for (var p = this.popups.length - 1; p >= 0; p--) {
      var pop = this.popups[p];
      pop.life -= dt;
      pop.y -= 44 * dt;
      if (pop.life <= 0) {
        this.popups.splice(p, 1);
      }
    }

    for (var w = this.wallRipples.length - 1; w >= 0; w--) {
      this.wallRipples[w].life -= dt;
      if (this.wallRipples[w].life <= 0) {
        this.wallRipples.splice(w, 1);
      }
    }
  };

  PulseDriftApp.prototype._syncHudUI = function () {
    this.dom.score.textContent = String(this.score);
    if (this.score > this.bestScore) {
      this.dom.best.textContent = String(this.score);
    } else {
      this.dom.best.textContent = String(this.bestScore);
    }

    this.dom.wave.textContent = this.mode === 'tutorial' ? 'TRN' : String(this.wave);
    var wPct = this.mode === 'tutorial'
      ? Math.round(((this.tutorial.step - 1) / 3) * 100)
      : Math.round((this.waveProgress / Math.max(1, this.waveQuota)) * 100);
    this.dom.waveFill.style.width = clamp(wPct, 0, 100) + '%';

    var mult = computeMultiplier(this.combo);
    var fever = isFeverActive(this.combo);
    this.dom.multiplier.textContent = '×' + mult;
    this.dom.comboPill.classList.toggle('active', this.combo >= 2 && !fever);
    this.dom.comboPill.classList.toggle('fever', fever);
    this.dom.feverTag.classList.toggle('hidden', !fever);

    var maxDur = this.mode === 'tutorial' ? CONFIG.TUTORIAL_COMBO_DURATION : CONFIG.COMBO_DURATION;
    var cPct = this.combo > 0 ? clamp((this.comboTimer / maxDur) * 100, 0, 100) : 0;
    this.dom.comboFill.style.width = cPct + '%';

    for (var i = 0; i < this.dom.shieldPips.length; i++) {
      var pip = this.dom.shieldPips[i];
      pip.classList.toggle('active', i < this.shields);
      pip.classList.toggle('damaged', i >= this.shields);
    }
  };

  // =========================================================================
  // RENDERING (Retina DPR Canvas, Glow Ribbons, Neon Arena)
  // =========================================================================
  PulseDriftApp.prototype._render = function () {
    var ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Deep synth-obsidian viewport fill + starfield
    var bgGrad = ctx.createRadialGradient(
      this.vw * 0.5, this.vh * 0.45, 40,
      this.vw * 0.5, this.vh * 0.5, Math.max(this.vw, this.vh) * 0.78
    );
    var fever = isFeverActive(this.combo) && this.mode === 'playing';
    bgGrad.addColorStop(0, fever ? '#14182f' : '#0d1328');
    bgGrad.addColorStop(1, COLORS.obsidian);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.vw, this.vh);

    // Stars across full viewport
    for (var s = 0; s < this.stars.length; s++) {
      var st = this.stars[s];
      ctx.globalAlpha = st.alpha * (0.72 + 0.28 * Math.sin(this.time * 2.2 + s));
      ctx.fillStyle = st.tint;
      ctx.fillRect(st.x * this.vw, st.y * this.vh, st.size, st.size);
    }
    ctx.globalAlpha = 1;

    // 2. Transform into logical 1280x720 world with smooth camera shake
    var shakeMag = this.shakeTrauma * this.shakeTrauma * 14;
    var shakeX = shakeMag ? (Math.random() * 2 - 1) * shakeMag : 0;
    var shakeY = shakeMag ? (Math.random() * 2 - 1) * shakeMag : 0;

    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.scale, this.scale);

    // 3. Reactive arena grid & glowing cushion border
    this._renderArenaGrid(ctx, fever);
    this._renderArenaBorder(ctx, fever);

    // 4. Gravity Pylons & Tether Lock Preview
    this._renderPylons(ctx);

    // 5. Gold Score Gates
    this._renderGates(ctx);

    // 6. Crystal Targets
    this._renderCrystals(ctx);

    // 7. Crimson Hazards (Lasers & Drones)
    this._renderLasers(ctx);
    this._renderDrones(ctx);

    // 8. Active Electric Laser Tether + Tangent Aim Trajectory Arrow
    if (this.tetheredPylon) {
      this._renderTetherAndAim(ctx);
    }

    // 9. Expanding Shockwave Rings
    this._renderRings(ctx);

    // 10. Star-Skiff Glowing Ribbon Trail & Vector Hull
    if (this.mode !== 'gameover') {
      this._renderShipTrail(ctx);
      this._renderShip(ctx);
    }

    // 11. Particles & Kinetic Floating Popups
    this._renderParticles(ctx);
    this._renderPopups(ctx);

    ctx.restore();
  };

  PulseDriftApp.prototype._renderArenaGrid = function (ctx, fever) {
    var b = ARENA_BOUNDS;
    var step = 64;
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    ctx.clip();

    ctx.lineWidth = 1;
    ctx.strokeStyle = fever ? 'rgba(204, 255, 41, 0.085)' : 'rgba(56, 232, 255, 0.065)';

    ctx.beginPath();
    for (var x = b.minX; x <= b.maxX; x += step) {
      ctx.moveTo(x, b.minY);
      ctx.lineTo(x, b.maxY);
    }
    for (var y = b.minY; y <= b.maxY; y += step) {
      ctx.moveTo(b.minX, y);
      ctx.lineTo(b.maxX, y);
    }
    ctx.stroke();

    // Soft local highlight glow beneath the skiff
    var shipGlow = ctx.createRadialGradient(this.ship.x, this.ship.y, 6, this.ship.x, this.ship.y, 175);
    shipGlow.addColorStop(0, fever ? 'rgba(204, 255, 41, 0.14)' : 'rgba(56, 232, 255, 0.11)');
    shipGlow.addColorStop(1, 'rgba(7, 9, 19, 0)');
    ctx.fillStyle = shipGlow;
    ctx.fillRect(this.ship.x - 180, this.ship.y - 180, 360, 360);

    ctx.restore();
  };

  PulseDriftApp.prototype._renderArenaBorder = function (ctx, fever) {
    var b = ARENA_BOUNDS;
    var w = b.maxX - b.minX;
    var h = b.maxY - b.minY;

    ctx.save();
    ctx.strokeStyle = fever
      ? 'rgba(204, 255, 41, ' + (0.55 + 0.22 * Math.sin(this.time * 9)) + ')'
      : 'rgba(56, 232, 255, 0.36)';
    ctx.lineWidth = fever ? 3 : 2;
    ctx.shadowColor = fever ? COLORS.voltLime : COLORS.electricCyan;
    ctx.shadowBlur = fever ? 18 : 10;
    ctx.strokeRect(b.minX, b.minY, w, h);

    // Corner brackets for crisp sci-fi framing
    var cLen = 22;
    ctx.strokeStyle = fever ? COLORS.voltLime : COLORS.electricCyan;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.minX, b.minY + cLen); ctx.lineTo(b.minX, b.minY); ctx.lineTo(b.minX + cLen, b.minY);
    ctx.moveTo(b.maxX - cLen, b.minY); ctx.lineTo(b.maxX, b.minY); ctx.lineTo(b.maxX, b.minY + cLen);
    ctx.moveTo(b.minX, b.maxY - cLen); ctx.lineTo(b.minX, b.maxY); ctx.lineTo(b.minX + cLen, b.maxY);
    ctx.moveTo(b.maxX - cLen, b.maxY); ctx.lineTo(b.maxX, b.maxY); ctx.lineTo(b.maxX, b.maxY - cLen);
    ctx.stroke();

    // Wall cushion bounce ripples
    for (var i = 0; i < this.wallRipples.length; i++) {
      var wr = this.wallRipples[i];
      var t = 1 - wr.life / wr.maxLife;
      var span = 24 + t * 115;
      ctx.strokeStyle = COLORS.electricCyan;
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      if (wr.side === 'left' || wr.side === 'right') {
        ctx.moveTo(wr.x, clamp(wr.y - span, b.minY, b.maxY));
        ctx.lineTo(wr.x, clamp(wr.y + span, b.minY, b.maxY));
      } else {
        ctx.moveTo(clamp(wr.x - span, b.minX, b.maxX), wr.y);
        ctx.lineTo(clamp(wr.x + span, b.minX, b.maxX), wr.y);
      }
      ctx.stroke();
    }

    ctx.restore();
  };

  PulseDriftApp.prototype._renderPylons = function (ctx) {
    var range = this.mode === 'tutorial' ? CONFIG.TUTORIAL_TETHER_RANGE : CONFIG.TETHER_RANGE;
    var previewPylon = this.nearestPylonPreview ? this.nearestPylonPreview.pylon : null;

    for (var i = 0; i < this.pylons.length; i++) {
      var p = this.pylons[i];
      var isTethered = p === this.tetheredPylon;
      var isPreview = p === previewPylon && this.mode !== 'title';
      var isTutStep1 = this.mode === 'tutorial' && this.tutorial.step === 1;

      ctx.save();

      // Tether range indicator ring (prominent in tutorial & on nearest lockable pylon)
      if (isTutStep1 || isPreview) {
        var pulseAlpha = isTutStep1
          ? 0.34 + 0.16 * Math.sin(this.time * 5.2)
          : 0.18 + 0.08 * Math.sin(this.time * 4.5);
        ctx.strokeStyle = isTethered ? COLORS.voltLime : COLORS.electricCyan;
        ctx.globalAlpha = pulseAlpha;
        ctx.lineWidth = isTutStep1 ? 2.2 : 1.5;
        ctx.setLineDash([10, 10]);
        ctx.lineDashOffset = -this.time * 36;
        ctx.beginPath();
        ctx.arc(p.x, p.y, range, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Dashed preview tether beam to nearest in-range pylon
      if (isPreview && !isTethered) {
        ctx.strokeStyle = COLORS.electricCyan;
        ctx.globalAlpha = isTutStep1 ? 0.55 : 0.28;
        ctx.lineWidth = isTutStep1 ? 2 : 1.4;
        ctx.setLineDash([7, 8]);
        ctx.lineDashOffset = -this.time * 54;
        ctx.beginPath();
        ctx.moveTo(this.ship.x, this.ship.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.globalAlpha = 1;

      // Ambient gravity well radial glow
      var glowR = isTethered ? 86 : (isPreview || isTutStep1 ? 68 : 54);
      var grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, glowR);
      if (isTethered) {
        grad.addColorStop(0, 'rgba(204, 255, 41, 0.45)');
        grad.addColorStop(0.5, 'rgba(56, 232, 255, 0.18)');
        grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      } else {
        grad.addColorStop(0, 'rgba(56, 232, 255, 0.34)');
        grad.addColorStop(0.55, 'rgba(56, 232, 255, 0.08)');
        grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating outer hexagon ring
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.strokeStyle = isTethered ? COLORS.voltLime : COLORS.electricCyan;
      ctx.lineWidth = isTethered ? 3 : 2.2;
      ctx.shadowColor = isTethered ? COLORS.voltLime : COLORS.electricCyan;
      ctx.shadowBlur = isTethered ? 18 : 12;

      var hexR = p.radius + 5 + Math.sin(p.pulse) * 2.2;
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        var ha = (k / 6) * Math.PI * 2;
        var hx = Math.cos(ha) * hexR;
        var hy = Math.sin(ha) * hexR;
        if (k === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();

      // Inner core
      ctx.fillStyle = isTethered ? COLORS.voltLime : '#b8f7ff';
      ctx.beginPath();
      ctx.arc(0, 0, isTethered ? 9.5 : 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Tutorial callout label on pylon in Step 1
      if (isTutStep1) {
        ctx.save();
        ctx.font = '700 12px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.electricCyan;
        ctx.shadowColor = COLORS.electricCyan;
        ctx.shadowBlur = 10;
        ctx.fillText('GRAVITY PYLON — HOLD SPACE / CLICK', p.x, p.y + 48);
        ctx.restore();
      }
    }
  };

  PulseDriftApp.prototype._renderGates = function (ctx) {
    for (var i = 0; i < this.gates.length; i++) {
      var gate = this.gates[i];
      var scale = 0.25 + 0.75 * gate.spawnAnim;
      var hw = gate.halfWidth * scale;
      var dx = Math.cos(gate.angle) * hw;
      var dy = Math.sin(gate.angle) * hw;
      var x1 = gate.x - dx;
      var y1 = gate.y - dy;
      var x2 = gate.x + dx;
      var y2 = gate.y + dy;

      var aimedAt = this._isTangentAimedAtSegment(x1, y1, x2, y2);

      ctx.save();

      // Shimmering portal beam
      ctx.strokeStyle = aimedAt ? COLORS.voltLime : COLORS.solarGold;
      ctx.lineWidth = aimedAt ? 10 : 6.5;
      ctx.globalAlpha = 0.24 + 0.1 * Math.sin(gate.pulse);
      ctx.shadowColor = aimedAt ? COLORS.voltLime : COLORS.solarGold;
      ctx.shadowBlur = aimedAt ? 28 : 18;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Core laser line
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = aimedAt ? 4 : 2.8;
      ctx.strokeStyle = aimedAt ? '#f3ffaa' : '#fff0a6';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Twin anchor nodes
      var nodes = [[x1, y1], [x2, y2]];
      for (var n = 0; n < 2; n++) {
        ctx.fillStyle = aimedAt ? COLORS.voltLime : COLORS.solarGold;
        ctx.beginPath();
        ctx.arc(nodes[n][0], nodes[n][1], aimedAt ? 8.5 : 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#070913';
        ctx.beginPath();
        ctx.arc(nodes[n][0], nodes[n][1], 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tutorial release prompt right over gate when lined up!
      if (aimedAt && this.mode === 'tutorial' && this.tutorial.step === 2) {
        ctx.font = '800 14px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.voltLime;
        ctx.shadowColor = COLORS.voltLime;
        ctx.shadowBlur = 14;
        ctx.fillText('RELEASE NOW!', gate.x, gate.y - 26);
      } else if (gate.label && this.mode === 'tutorial') {
        ctx.font = '700 11px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.solarGold;
        ctx.shadowBlur = 8;
        ctx.fillText(gate.label, gate.x, gate.y - 24);
      }

      ctx.restore();
    }
  };

  PulseDriftApp.prototype._renderCrystals = function (ctx) {
    for (var i = 0; i < this.crystals.length; i++) {
      var cr = this.crystals[i];
      var r = cr.radius * (0.25 + 0.75 * cr.spawnAnim);
      var aimed = this._isTangentAimedAtPoint(cr.x, cr.y, cr.radius + 14);

      ctx.save();
      ctx.translate(cr.x, cr.y);

      // Soft aura
      var grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
      grad.addColorStop(0, aimed ? 'rgba(204, 255, 41, 0.35)' : 'rgba(56, 232, 255, 0.3)');
      grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(cr.spin);
      ctx.strokeStyle = aimed ? COLORS.voltLime : COLORS.electricCyan;
      ctx.fillStyle = aimed ? 'rgba(204, 255, 41, 0.22)' : 'rgba(56, 232, 255, 0.2)';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = aimed ? COLORS.voltLime : COLORS.electricCyan;
      ctx.shadowBlur = 14;

      // Octagonal diamond crystal
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner facet core
      ctx.fillStyle = '#eaffff';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(r * 0.3, 0);
      ctx.lineTo(0, r * 0.42);
      ctx.lineTo(-r * 0.3, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      if (cr.label && this.mode === 'tutorial') {
        ctx.save();
        ctx.font = '700 11px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.electricCyan;
        ctx.fillText(cr.label, cr.x, cr.y + r + 18);
        ctx.restore();
      }
    }
  };

  PulseDriftApp.prototype._renderDrones = function (ctx) {
    for (var i = 0; i < this.drones.length; i++) {
      var dr = this.drones[i];
      ctx.save();
      ctx.translate(dr.x, dr.y);

      if (dr.telegraphTimer > 0) {
        var frac = dr.telegraphTimer / 1.15;
        ctx.strokeStyle = COLORS.neonCoral;
        ctx.globalAlpha = 0.35 + 0.55 * (1 - frac);
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, dr.radius + frac * 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      // Crimson hazard aura
      var grad = ctx.createRadialGradient(0, 0, 2, 0, 0, dr.radius * 2.2);
      grad.addColorStop(0, 'rgba(255, 79, 121, 0.38)');
      grad.addColorStop(1, 'rgba(255, 79, 121, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, dr.radius * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(dr.spin);
      ctx.strokeStyle = COLORS.neonCoral;
      ctx.fillStyle = 'rgba(255, 79, 121, 0.24)';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = COLORS.neonCoral;
      ctx.shadowBlur = 14;

      // 4-point spiky saw-drone
      var spikes = dr.homing ? 5 : 4;
      ctx.beginPath();
      for (var k = 0; k < spikes * 2; k++) {
        var a = (k / (spikes * 2)) * Math.PI * 2;
        var rad = k % 2 === 0 ? dr.radius + 3 : dr.radius * 0.48;
        var px = Math.cos(a) * rad;
        var py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd0dc';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  };

  PulseDriftApp.prototype._renderLasers = function (ctx) {
    for (var i = 0; i < this.lasers.length; i++) {
      var lz = this.lasers[i];
      var ex = lz.x + Math.cos(lz.angle) * lz.length;
      var ey = lz.y + Math.sin(lz.angle) * lz.length;

      ctx.save();
      if (lz.state === 'warn') {
        ctx.strokeStyle = COLORS.neonCoral;
        ctx.globalAlpha = 0.45 + 0.4 * Math.sin(this.time * 28);
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(lz.x, lz.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (lz.state === 'fire') {
        // Outer glow
        ctx.strokeStyle = COLORS.neonCoral;
        ctx.globalAlpha = 0.38;
        ctx.lineWidth = 14;
        ctx.shadowColor = COLORS.neonCoral;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(lz.x, lz.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Hot core
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffd5e0';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(lz.x, lz.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Emitter node
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#180c18';
      ctx.strokeStyle = COLORS.neonCoral;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = COLORS.neonCoral;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(lz.x, lz.y, lz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = lz.state === 'fire' ? '#ffffff' : COLORS.neonCoral;
      ctx.beginPath();
      ctx.arc(lz.x, lz.y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  };

  PulseDriftApp.prototype._getTangentAimRay = function () {
    if (!this.tetheredPylon) return null;
    var tan = computeTangentVector(
      this.ship.x - this.tetheredPylon.x,
      this.ship.y - this.tetheredPylon.y,
      this.ship.orbitDir
    );
    var len = 210 + this.ship.driftCharge * 220;
    return {
      x1: this.ship.x,
      y1: this.ship.y,
      x2: this.ship.x + tan.x * len,
      y2: this.ship.y + tan.y * len,
      tx: tan.x,
      ty: tan.y,
      len: len
    };
  };

  PulseDriftApp.prototype._isTangentAimedAtSegment = function (gx1, gy1, gx2, gy2) {
    var ray = this._getTangentAimRay();
    if (!ray) return false;
    return segmentIntersectsSegment(ray.x1, ray.y1, ray.x2, ray.y2, gx1, gy1, gx2, gy2);
  };

  PulseDriftApp.prototype._isTangentAimedAtPoint = function (px, py, radius) {
    var ray = this._getTangentAimRay();
    if (!ray) return false;
    return pointToSegmentDistance(px, py, ray.x1, ray.y1, ray.x2, ray.y2) <= radius;
  };

  PulseDriftApp.prototype._renderTetherAndAim = function (ctx) {
    var p = this.tetheredPylon;
    var charge = this.ship.driftCharge;

    ctx.save();

    // 1. Electric crackling lightning laser tether
    var dx = this.ship.x - p.x;
    var dy = this.ship.y - p.y;
    var dist = Math.hypot(dx, dy) || 1;
    var nx = -dy / dist;
    var ny = dx / dist;
    var segs = 10;

    // Outer plasma glow beam
    ctx.strokeStyle = charge > 0.65 ? COLORS.voltLime : COLORS.electricCyan;
    ctx.lineWidth = 6 + charge * 4;
    ctx.globalAlpha = 0.25 + charge * 0.2;
    ctx.shadowColor = charge > 0.65 ? COLORS.voltLime : COLORS.electricCyan;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(this.ship.x, this.ship.y);
    ctx.stroke();

    // Jagged electric core arc
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = charge > 0.72 ? '#f4ffba' : '#d6fcff';
    ctx.lineWidth = 2.2 + charge * 1.3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    for (var i = 1; i < segs; i++) {
      var t = i / segs;
      var jitter = (Math.random() - 0.5) * (8 + charge * 13);
      ctx.lineTo(p.x + dx * t + nx * jitter, p.y + dy * t + ny * jitter);
    }
    ctx.lineTo(this.ship.x, this.ship.y);
    ctx.stroke();

    // 2. Visual Tangent Aim Trajectory Arrow!
    var ray = this._getTangentAimRay();
    if (ray) {
      var lockedOn = false;
      for (var g = 0; g < this.gates.length; g++) {
        var eps = getGateEndpoints(this.gates[g]);
        if (segmentIntersectsSegment(ray.x1, ray.y1, ray.x2, ray.y2, eps.x1, eps.y1, eps.x2, eps.y2)) {
          lockedOn = true;
          break;
        }
      }
      if (!lockedOn) {
        for (var c = 0; c < this.crystals.length; c++) {
          if (pointToSegmentDistance(this.crystals[c].x, this.crystals[c].y, ray.x1, ray.y1, ray.x2, ray.y2) <= this.crystals[c].radius + 14) {
            lockedOn = true;
            break;
          }
        }
      }

      var aimColor = lockedOn ? COLORS.voltLime : (charge > 0.55 ? COLORS.voltLime : COLORS.electricCyan);
      var aimLen = Math.min(ray.len, 165 + charge * 125);
      var endX = ray.x1 + ray.tx * aimLen;
      var endY = ray.y1 + ray.ty * aimLen;

      ctx.strokeStyle = aimColor;
      ctx.shadowColor = aimColor;
      ctx.shadowBlur = lockedOn ? 18 : 10;
      ctx.globalAlpha = lockedOn ? 0.95 : 0.72;
      ctx.lineWidth = lockedOn ? 3.2 : 2.2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -this.time * 95;
      ctx.beginPath();
      ctx.moveTo(ray.x1 + ray.tx * 20, ray.y1 + ray.ty * 20);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead chevron at tip
      var headAngle = Math.atan2(ray.ty, ray.tx);
      var headSize = lockedOn ? 14 : 11;
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - Math.cos(headAngle - 0.52) * headSize, endY - Math.sin(headAngle - 0.52) * headSize);
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - Math.cos(headAngle + 0.52) * headSize, endY - Math.sin(headAngle + 0.52) * headSize);
      ctx.stroke();

      // Drift Charge arc gauge hugging the skiff
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = charge > 0.7 ? COLORS.voltLime : COLORS.electricCyan;
      ctx.beginPath();
      ctx.arc(this.ship.x, this.ship.y, 24, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * charge);
      ctx.stroke();
    }

    ctx.restore();
  };

  PulseDriftApp.prototype._renderShipTrail = function (ctx) {
    var tr = this.ship.trail;
    if (tr.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (var i = 1; i < tr.length; i++) {
      var frac = i / tr.length;
      var p0 = tr[i - 1];
      var p1 = tr[i];
      var col = p1.fever
        ? (i % 2 === 0 ? COLORS.voltLime : COLORS.solarGold)
        : (p1.boosted ? COLORS.voltLime : COLORS.electricCyan);

      ctx.strokeStyle = col;
      ctx.globalAlpha = frac * frac * 0.72;
      ctx.lineWidth = 1.5 + frac * (p1.boosted || p1.fever ? 9.5 : 6.5);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  };

  PulseDriftApp.prototype._renderShip = function (ctx) {
    // Brief invulnerability flicker after taking a shield hit
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
      return;
    }

    var boosted = this.ship.boostTimer > 0.05 || isFeverActive(this.combo);
    ctx.save();
    ctx.translate(this.ship.x, this.ship.y);

    // Subtle orbital shield ring pips around ship hull
    if (this.mode === 'playing' && this.shields > 0) {
      var arcSpan = (Math.PI * 2) / CONFIG.MAX_SHIELDS;
      ctx.strokeStyle = this.invulnTimer > 0 ? COLORS.neonCoral : 'rgba(56, 232, 255, 0.35)';
      ctx.lineWidth = 2;
      for (var sh = 0; sh < this.shields; sh++) {
        var sa = this.time * 1.4 + sh * arcSpan;
        ctx.beginPath();
        ctx.arc(0, 0, 22, sa, sa + arcSpan * 0.62);
        ctx.stroke();
      }
    }

    ctx.rotate(this.ship.angle);

    // Dynamic engine flame
    var speed = Math.hypot(this.ship.vx, this.ship.vy);
    var flameLen = 10 + (speed / CONFIG.MAX_SPEED) * 24 + Math.random() * 6;
    ctx.fillStyle = boosted ? COLORS.voltLime : COLORS.electricCyan;
    ctx.shadowColor = boosted ? COLORS.voltLime : COLORS.electricCyan;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-10, -4.5);
    ctx.lineTo(-10 - flameLen, 0);
    ctx.lineTo(-10, 4.5);
    ctx.closePath();
    ctx.fill();

    // Sleek vector star-skiff hull
    ctx.fillStyle = '#0c152b';
    ctx.strokeStyle = boosted ? COLORS.voltLime : COLORS.electricCyan;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = boosted ? COLORS.voltLime : COLORS.electricCyan;
    ctx.shadowBlur = boosted ? 22 : 14;

    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(-11, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright cockpit spine
    ctx.fillStyle = boosted ? '#f7ffbe' : '#d6fbff';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-3, -4);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  PulseDriftApp.prototype._renderRings = function (ctx) {
    for (var i = 0; i < this.rings.length; i++) {
      var rg = this.rings[i];
      ctx.save();
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = Math.max(0, rg.alpha);
      ctx.lineWidth = rg.width || 2.5;
      ctx.shadowColor = rg.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  PulseDriftApp.prototype._renderParticles = function (ctx) {
    ctx.save();
    for (var i = 0; i < this.particles.length; i++) {
      var pt = this.particles[i];
      var a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  PulseDriftApp.prototype._renderPopups = function (ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    for (var i = 0; i < this.popups.length; i++) {
      var pop = this.popups[i];
      var a = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = '800 ' + Math.round(15 * pop.scale) + 'px "SF Mono", monospace';
      ctx.fillStyle = pop.color;
      ctx.shadowColor = pop.color;
      ctx.shadowBlur = 12;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  };

  // Boot on DOM ready
  function boot() {
    global.__pulseDriftApp = new PulseDriftApp();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
