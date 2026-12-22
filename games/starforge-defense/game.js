/* ============================================================================
   STARFORGE DEFENSE — Rotating-Ring Radial Space-Station Tower Defense
   Pure vanilla JS (zero dependencies, zero CDNs, zero ES modules, offline-ready)
   ============================================================================ */

(function (global) {
  'use strict';

  /* ==========================================================================
     1. CORE CONSTANTS, GEOMETRY, TURRETS, ENEMIES & 15-WAVE DEFINITIONS
     ========================================================================== */

  var GEO = {
    LANE_COUNT: 6,
    R_CORE: 38,
    R_CORE_OCCLUDE: 34,
    R_INNER: 115,
    R_OUTER: 212,
    R_SPAWN: 348,
    R_WORLD: 374,
    SOCKET_HIT_RADIUS: 24,
    HANDLE_HIT_RADIUS: 24,
    RING_HANDLE_OFFSETS: [
      Math.PI / 6,
      (Math.PI * 5) / 6,
      (Math.PI * 9) / 6
    ]
  };

  var MAX_CORE_HP = 20;
  var START_SHARDS = 150;
  var TUTORIAL_START_SHARDS = 135;
  var SELL_REFUND_RATE = 0.7;
  var INTERMISSION_SECONDS = 12;

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a <= -Math.PI) a += Math.PI * 2;
    return a;
  }

  function getLaneAngle(laneIndex) {
    var idx = ((laneIndex % GEO.LANE_COUNT) + GEO.LANE_COUNT) % GEO.LANE_COUNT;
    return idx * ((Math.PI * 2) / GEO.LANE_COUNT);
  }

  function getEnemyWorldPos(laneIndex, radius) {
    var angle = getLaneAngle(laneIndex);
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      angle: angle
    };
  }

  function getSocketWorldPos(ring, index, innerAngle) {
    var idx = ((index % GEO.LANE_COUNT) + GEO.LANE_COUNT) % GEO.LANE_COUNT;
    var step = (Math.PI * 2) / GEO.LANE_COUNT;
    var angle = ring === 'inner'
      ? (innerAngle || 0) + idx * step
      : (idx + 0.5) * step;
    var r = ring === 'inner' ? GEO.R_INNER : GEO.R_OUTER;
    return {
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
      angle: angle,
      r: r
    };
  }

  function getRingHandlePositions(innerAngle) {
    var handles = [];
    for (var i = 0; i < GEO.RING_HANDLE_OFFSETS.length; i++) {
      var a = (innerAngle || 0) + GEO.RING_HANDLE_OFFSETS[i];
      handles.push({
        x: Math.cos(a) * GEO.R_INNER,
        y: Math.sin(a) * GEO.R_INNER,
        angle: a
      });
    }
    return handles;
  }

  function pointToSegmentDistSq(px, py, ax, ay, bx, by) {
    var abx = bx - ax;
    var aby = by - ay;
    var lenSq = abx * abx + aby * aby;
    if (lenSq < 1e-8) {
      var dx0 = px - ax;
      var dy0 = py - ay;
      return dx0 * dx0 + dy0 * dy0;
    }
    var t = ((px - ax) * abx + (py - ay) * aby) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    var cx = ax + abx * t;
    var cy = ay + aby * t;
    var dx = px - cx;
    var dy = py - cy;
    return dx * dx + dy * dy;
  }

  function segmentHitsCircle(ax, ay, bx, by, cx, cy, radius) {
    return pointToSegmentDistSq(cx, cy, ax, ay, bx, by) <= radius * radius;
  }

  function hasCoreLineOfSight(ax, ay, bx, by) {
    return !segmentHitsCircle(ax, ay, bx, by, 0, 0, GEO.R_CORE_OCCLUDE);
  }

  function computeSolarBeamEnd(px, py, angle) {
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    var maxR = GEO.R_SPAWN + 14;
    var tHit = maxR;

    // Intersect with outer arena boundary circle
    var bOut = 2 * (px * dx + py * dy);
    var cOut = px * px + py * py - maxR * maxR;
    var discOut = bOut * bOut - 4 * cOut;
    if (discOut >= 0) {
      var tOut = (-bOut + Math.sqrt(discOut)) * 0.5;
      if (tOut > 20) tHit = tOut;
    }

    // Clamp at Star Core boundary so beam never slices visually through the Core
    var bCore = 2 * (px * dx + py * dy);
    var cCore = px * px + py * py - GEO.R_CORE * GEO.R_CORE;
    var discCore = bCore * bCore - 4 * cCore;
    if (discCore >= 0) {
      var tCore = (-bCore - Math.sqrt(discCore)) * 0.5;
      if (tCore > 0 && tCore < tHit) {
        tHit = tCore;
      }
    }

    return {
      x: px + dx * tHit,
      y: py + dy * tHit,
      length: tHit
    };
  }

  var TURRET_DEFS = {
    pulse: {
      id: 'pulse',
      name: 'Pulse Turret',
      shortName: 'Pulse',
      color: '#22d3ee',
      glow: 'rgba(34, 211, 238, 0.55)',
      role: 'Rapid kinetic bolts',
      cost: 50,
      upgradeCosts: [65, 110],
      tiers: [
        { damage: 16, fireRate: 2.3, range: 168, projSpeed: 540 },
        { damage: 28, fireRate: 2.8, range: 188, projSpeed: 580 },
        { damage: 46, fireRate: 3.4, range: 212, projSpeed: 640 }
      ]
    },
    tesla: {
      id: 'tesla',
      name: 'Arc Tesla',
      shortName: 'Arc Tesla',
      color: '#a855f7',
      glow: 'rgba(168, 85, 247, 0.58)',
      role: 'Chains across 3-5 foes',
      cost: 85,
      upgradeCosts: [95, 150],
      tiers: [
        { damage: 22, fireRate: 1.15, range: 160, chains: 3, chainRange: 96, chainDecay: 0.82 },
        { damage: 36, fireRate: 1.35, range: 180, chains: 4, chainRange: 112, chainDecay: 0.85 },
        { damage: 58, fireRate: 1.60, range: 202, chains: 5, chainRange: 128, chainDecay: 0.88 }
      ]
    },
    cryo: {
      id: 'cryo',
      name: 'Cryo Nova',
      shortName: 'Cryo Nova',
      color: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.55)',
      role: 'Slowing frost waves',
      cost: 75,
      upgradeCosts: [85, 135],
      tiers: [
        { damage: 12, fireRate: 0.72, range: 144, slowFactor: 0.38, slowDuration: 2.4 },
        { damage: 22, fireRate: 0.85, range: 164, slowFactor: 0.48, slowDuration: 2.8 },
        { damage: 38, fireRate: 1.00, range: 186, slowFactor: 0.58, slowDuration: 3.3 }
      ]
    },
    solar: {
      id: 'solar',
      name: 'Solar Lance',
      shortName: 'Solar Lance',
      color: '#f59e0b',
      glow: 'rgba(245, 158, 11, 0.62)',
      role: 'Piercing star-lane beam',
      cost: 120,
      upgradeCosts: [130, 200],
      tiers: [
        { damage: 70, fireRate: 0.56, range: 295, beamWidth: 15, armorPierce: true },
        { damage: 122, fireRate: 0.66, range: 325, beamWidth: 18, armorPierce: true },
        { damage: 205, fireRate: 0.80, range: 356, beamWidth: 21, armorPierce: true }
      ]
    }
  };

  function getTurretStats(type, tier) {
    var def = TURRET_DEFS[type];
    if (!def) return null;
    var idx = Math.max(0, Math.min(def.tiers.length - 1, (tier || 1) - 1));
    return def.tiers[idx];
  }

  function getUpgradeCost(type, currentTier) {
    var def = TURRET_DEFS[type];
    if (!def || currentTier < 1 || currentTier >= def.tiers.length) return null;
    return def.upgradeCosts[currentTier - 1];
  }

  function getTotalInvested(type, tier) {
    var def = TURRET_DEFS[type];
    if (!def) return 0;
    var total = def.cost;
    for (var t = 1; t < tier && t <= def.upgradeCosts.length; t++) {
      total += def.upgradeCosts[t - 1];
    }
    return total;
  }

  function getSellValue(type, tier) {
    return Math.round(getTotalInvested(type, tier) * SELL_REFUND_RATE);
  }

  var ENEMY_DEFS = {
    scout: {
      id: 'scout',
      name: 'Void Scout',
      hp: 44,
      speed: 62,
      coreDamage: 1,
      reward: 12,
      score: 100,
      radius: 11,
      armor: 0,
      color: '#fb7185',
      accent: '#fda4af'
    },
    swarm: {
      id: 'swarm',
      name: 'Swarm Drone',
      hp: 25,
      speed: 82,
      coreDamage: 1,
      reward: 7,
      score: 70,
      radius: 8,
      armor: 0,
      color: '#e879f9',
      accent: '#f5d0fe'
    },
    cruiser: {
      id: 'cruiser',
      name: 'Armored Cruiser',
      hp: 215,
      speed: 35,
      coreDamage: 2,
      reward: 32,
      score: 300,
      radius: 16,
      armor: 0.25,
      color: '#f59e0b',
      accent: '#fde68a'
    },
    splitter: {
      id: 'splitter',
      name: 'Splitting Core',
      hp: 138,
      speed: 45,
      coreDamage: 2,
      reward: 24,
      score: 250,
      radius: 14,
      armor: 0,
      color: '#34d399',
      accent: '#a7f3d0',
      splitsInto: 2
    },
    fragment: {
      id: 'fragment',
      name: 'Core Fragment',
      hp: 38,
      speed: 74,
      coreDamage: 1,
      reward: 6,
      score: 60,
      radius: 8,
      armor: 0,
      color: '#2dd4bf',
      accent: '#99f6e4'
    },
    boss: {
      id: 'boss',
      name: 'Boss Dreadnought',
      hp: 1050,
      speed: 22,
      coreDamage: 5,
      reward: 140,
      score: 1500,
      radius: 24,
      armor: 0.20,
      color: '#f43f5e',
      accent: '#fbbf24',
      isBoss: true
    }
  };

  /* 15 Handcrafted Escalating Waves */
  var WAVES = [
    {
      waveNum: 1,
      name: 'FIRST CONTACT',
      bonus: 30,
      hpScale: 1.0,
      groups: [
        { lane: 0, type: 'scout', count: 4, delay: 0.4, interval: 1.25 },
        { lane: 3, type: 'scout', count: 4, delay: 4.5, interval: 1.25 }
      ]
    },
    {
      waveNum: 2,
      name: 'FLANKING SCOUTS',
      bonus: 35,
      hpScale: 1.05,
      groups: [
        { lane: 1, type: 'scout', count: 4, delay: 0.4, interval: 1.1 },
        { lane: 4, type: 'scout', count: 4, delay: 3.2, interval: 1.1 },
        { lane: 2, type: 'scout', count: 4, delay: 6.4, interval: 1.0 }
      ]
    },
    {
      waveNum: 3,
      name: 'SWARM SURGE',
      bonus: 40,
      hpScale: 1.08,
      groups: [
        { lane: 0, type: 'swarm', count: 9, delay: 0.4, interval: 0.42 },
        { lane: 2, type: 'swarm', count: 9, delay: 3.8, interval: 0.42 },
        { lane: 5, type: 'scout', count: 5, delay: 5.5, interval: 0.95 }
      ]
    },
    {
      waveNum: 4,
      name: 'ARMORED VANGUARD',
      bonus: 45,
      hpScale: 1.12,
      groups: [
        { lane: 1, type: 'cruiser', count: 1, delay: 0.5, interval: 2.0 },
        { lane: 1, type: 'scout', count: 5, delay: 1.6, interval: 0.85 },
        { lane: 4, type: 'cruiser', count: 1, delay: 4.4, interval: 2.0 },
        { lane: 4, type: 'swarm', count: 8, delay: 5.4, interval: 0.45 }
      ]
    },
    {
      waveNum: 5,
      name: 'BOSS: IRON DREADNOUGHT',
      bossTitle: 'IRON DREADNOUGHT',
      bonus: 65,
      hpScale: 1.08,
      groups: [
        { lane: 0, type: 'boss', count: 1, delay: 1.0, interval: 1.0 },
        { lane: 2, type: 'swarm', count: 8, delay: 2.6, interval: 0.45 },
        { lane: 4, type: 'swarm', count: 8, delay: 5.5, interval: 0.45 },
        { lane: 3, type: 'scout', count: 5, delay: 8.0, interval: 0.9 }
      ]
    },
    {
      waveNum: 6,
      name: 'QUANTUM SPLIT',
      bonus: 55,
      hpScale: 1.24,
      groups: [
        { lane: 1, type: 'splitter', count: 3, delay: 0.5, interval: 1.6 },
        { lane: 3, type: 'splitter', count: 3, delay: 3.4, interval: 1.6 },
        { lane: 5, type: 'scout', count: 7, delay: 5.2, interval: 0.72 }
      ]
    },
    {
      waveNum: 7,
      name: 'CROSSFIRE BLITZ',
      bonus: 60,
      hpScale: 1.32,
      groups: [
        { lane: 0, type: 'swarm', count: 10, delay: 0.4, interval: 0.36 },
        { lane: 3, type: 'swarm', count: 10, delay: 1.8, interval: 0.36 },
        { lane: 2, type: 'scout', count: 6, delay: 4.4, interval: 0.65 },
        { lane: 5, type: 'splitter', count: 3, delay: 5.5, interval: 1.35 }
      ]
    },
    {
      waveNum: 8,
      name: 'ARMORED PHALANX',
      bonus: 65,
      hpScale: 1.42,
      groups: [
        { lane: 0, type: 'cruiser', count: 2, delay: 0.5, interval: 2.2 },
        { lane: 0, type: 'swarm', count: 8, delay: 1.4, interval: 0.4 },
        { lane: 3, type: 'cruiser', count: 2, delay: 3.8, interval: 2.2 },
        { lane: 5, type: 'splitter', count: 4, delay: 5.4, interval: 1.3 }
      ]
    },
    {
      waveNum: 9,
      name: 'ORBITAL VORTEX',
      bonus: 75,
      hpScale: 1.52,
      groups: [
        { lane: 0, type: 'scout', count: 5, delay: 0.4, interval: 0.55 },
        { lane: 1, type: 'swarm', count: 8, delay: 2.2, interval: 0.35 },
        { lane: 2, type: 'splitter', count: 3, delay: 4.2, interval: 1.1 },
        { lane: 3, type: 'cruiser', count: 2, delay: 6.2, interval: 1.8 },
        { lane: 4, type: 'swarm', count: 9, delay: 8.0, interval: 0.35 },
        { lane: 5, type: 'scout', count: 6, delay: 9.8, interval: 0.55 }
      ]
    },
    {
      waveNum: 10,
      name: 'BOSS: VOID LEVIATHAN',
      bossTitle: 'VOID LEVIATHAN',
      bonus: 95,
      hpScale: 1.75,
      groups: [
        { lane: 3, type: 'boss', count: 1, delay: 1.0, interval: 1.0 },
        { lane: 0, type: 'cruiser', count: 2, delay: 2.4, interval: 2.4 },
        { lane: 1, type: 'swarm', count: 10, delay: 4.0, interval: 0.38 },
        { lane: 5, type: 'swarm', count: 10, delay: 6.2, interval: 0.38 },
        { lane: 2, type: 'splitter', count: 3, delay: 8.5, interval: 1.4 }
      ]
    },
    {
      waveNum: 11,
      name: 'FRACTURED SWARM',
      bonus: 85,
      hpScale: 1.88,
      groups: [
        { lane: 1, type: 'splitter', count: 4, delay: 0.4, interval: 1.2 },
        { lane: 4, type: 'splitter', count: 4, delay: 2.0, interval: 1.2 },
        { lane: 0, type: 'swarm', count: 12, delay: 3.6, interval: 0.32 },
        { lane: 2, type: 'swarm', count: 12, delay: 5.4, interval: 0.32 },
        { lane: 5, type: 'cruiser', count: 2, delay: 7.0, interval: 2.0 }
      ]
    },
    {
      waveNum: 12,
      name: 'SIEGE COLUMNS',
      bonus: 90,
      hpScale: 2.02,
      groups: [
        { lane: 0, type: 'cruiser', count: 3, delay: 0.4, interval: 1.6 },
        { lane: 0, type: 'scout', count: 7, delay: 1.2, interval: 0.5 },
        { lane: 3, type: 'cruiser', count: 3, delay: 3.6, interval: 1.6 },
        { lane: 3, type: 'scout', count: 7, delay: 4.4, interval: 0.5 },
        { lane: 1, type: 'splitter', count: 4, delay: 6.8, interval: 1.1 },
        { lane: 4, type: 'splitter', count: 4, delay: 7.5, interval: 1.1 }
      ]
    },
    {
      waveNum: 13,
      name: 'HYPER-SWEEP',
      bonus: 100,
      hpScale: 2.18,
      groups: [
        { lane: 0, type: 'swarm', count: 11, delay: 0.3, interval: 0.3 },
        { lane: 2, type: 'cruiser', count: 3, delay: 1.5, interval: 1.6 },
        { lane: 4, type: 'splitter', count: 4, delay: 2.8, interval: 1.0 },
        { lane: 1, type: 'swarm', count: 11, delay: 4.4, interval: 0.3 },
        { lane: 3, type: 'cruiser', count: 3, delay: 5.8, interval: 1.6 },
        { lane: 5, type: 'splitter', count: 4, delay: 7.2, interval: 1.0 }
      ]
    },
    {
      waveNum: 14,
      name: 'ECLIPSE ARMADA',
      bonus: 115,
      hpScale: 2.35,
      groups: [
        { lane: 0, type: 'cruiser', count: 3, delay: 0.4, interval: 1.5 },
        { lane: 1, type: 'splitter', count: 5, delay: 1.2, interval: 1.0 },
        { lane: 2, type: 'swarm', count: 14, delay: 2.4, interval: 0.28 },
        { lane: 3, type: 'cruiser', count: 3, delay: 3.8, interval: 1.5 },
        { lane: 4, type: 'splitter', count: 5, delay: 5.0, interval: 1.0 },
        { lane: 5, type: 'swarm', count: 14, delay: 6.4, interval: 0.28 }
      ]
    },
    {
      waveNum: 15,
      name: 'BOSS: OMEGA DREADNOUGHT',
      bossTitle: 'OMEGA DREADNOUGHT',
      bonus: 150,
      hpScale: 2.55,
      bossHpMult: 1.35,
      groups: [
        { lane: 0, type: 'boss', count: 1, delay: 1.0, interval: 1.0 },
        { lane: 3, type: 'cruiser', count: 3, delay: 2.2, interval: 1.9 },
        { lane: 1, type: 'splitter', count: 4, delay: 3.5, interval: 1.15 },
        { lane: 5, type: 'splitter', count: 4, delay: 4.8, interval: 1.15 },
        { lane: 2, type: 'swarm', count: 14, delay: 6.5, interval: 0.3 },
        { lane: 4, type: 'swarm', count: 14, delay: 7.8, interval: 0.3 }
      ]
    }
  ];

  function getWaveDef(waveNum) {
    if (waveNum >= 1 && waveNum <= WAVES.length) {
      return WAVES[waveNum - 1];
    }
    var extra = Math.max(1, waveNum - WAVES.length);
    var hpScale = Number((2.55 * Math.pow(1.18, extra)).toFixed(2));
    var isBossWave = waveNum % 5 === 0;
    var groups = [];
    var baseLane = (waveNum * 2) % GEO.LANE_COUNT;

    if (isBossWave) {
      groups.push({
        lane: baseLane,
        type: 'boss',
        count: extra >= 10 ? 2 : 1,
        delay: 1.0,
        interval: 6.0
      });
    }

    var pool = ['cruiser', 'splitter', 'swarm', 'scout'];
    for (var i = 0; i < GEO.LANE_COUNT; i++) {
      var lane = (baseLane + i) % GEO.LANE_COUNT;
      var type = pool[(waveNum + i) % pool.length];
      var count = type === 'swarm'
        ? Math.min(20, 11 + extra)
        : type === 'cruiser'
          ? Math.min(6, 2 + Math.floor(extra / 2))
          : type === 'splitter'
            ? Math.min(7, 3 + Math.floor(extra / 2))
            : Math.min(12, 6 + Math.floor(extra / 2));
      var interval = type === 'swarm' ? 0.26 : type === 'cruiser' ? 1.45 : type === 'splitter' ? 0.95 : 0.48;
      groups.push({
        lane: lane,
        type: type,
        count: count,
        delay: 0.6 + i * 1.45,
        interval: interval
      });
    }

    return {
      waveNum: waveNum,
      name: isBossWave ? ('ENDLESS BOSS #' + (waveNum / 5)) : ('ENDLESS SURGE ' + waveNum),
      bossTitle: isBossWave ? ('VOID TITAN MK-' + (waveNum / 5)) : null,
      bonus: 120 + extra * 15,
      hpScale: hpScale,
      bossHpMult: 1.25 + extra * 0.05,
      groups: groups
    };
  }

  /* Export Core for headless jsc verification & debugging */
  var StarforgeCore = {
    GEO: GEO,
    MAX_CORE_HP: MAX_CORE_HP,
    START_SHARDS: START_SHARDS,
    TUTORIAL_START_SHARDS: TUTORIAL_START_SHARDS,
    SELL_REFUND_RATE: SELL_REFUND_RATE,
    TURRET_DEFS: TURRET_DEFS,
    ENEMY_DEFS: ENEMY_DEFS,
    WAVES: WAVES,
    normalizeAngle: normalizeAngle,
    getLaneAngle: getLaneAngle,
    getEnemyWorldPos: getEnemyWorldPos,
    getSocketWorldPos: getSocketWorldPos,
    getRingHandlePositions: getRingHandlePositions,
    pointToSegmentDistSq: pointToSegmentDistSq,
    segmentHitsCircle: segmentHitsCircle,
    hasCoreLineOfSight: hasCoreLineOfSight,
    computeSolarBeamEnd: computeSolarBeamEnd,
    getTurretStats: getTurretStats,
    getUpgradeCost: getUpgradeCost,
    getTotalInvested: getTotalInvested,
    getSellValue: getSellValue,
    getWaveDef: getWaveDef
  };

  global.StarforgeCore = StarforgeCore;

  /* Stop here in headless JS engines (e.g. jsc) where document is unavailable */
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  /* ==========================================================================
     2. PROCEDURAL WEB AUDIO ENGINE
     ========================================================================== */

  var AudioEngine = (function () {
    var ctx = null;
    var muted = false;
    var lastShotTime = { pulse: 0, tesla: 0, cryo: 0, solar: 0, tick: 0 };

    function ensureCtx() {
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
        try { ctx.resume(); } catch (e) {}
      }
      return ctx;
    }

    function createNoiseBuffer(audioCtx, duration) {
      var len = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
      var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    function tone(audioCtx, type, startFreq, endFreq, dur, vol, delay) {
      var t0 = audioCtx.currentTime + (delay || 0);
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, t0);
      if (endFreq && endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(audioCtx, dur, vol, filterType, freqStart, freqEnd, delay) {
      var t0 = audioCtx.currentTime + (delay || 0);
      var src = audioCtx.createBufferSource();
      src.buffer = createNoiseBuffer(audioCtx, dur);
      var filter = audioCtx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd && freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
      }
      var gain = audioCtx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    return {
      unlock: function () { ensureCtx(); },
      isMuted: function () { return muted; },
      toggleMute: function () {
        muted = !muted;
        return muted;
      },
      playClick: function () {
        var c = ensureCtx();
        if (!c) return;
        tone(c, 'triangle', 620, 480, 0.045, 0.07);
      },
      playBuild: function () {
        var c = ensureCtx();
        if (!c) return;
        tone(c, 'triangle', 300, 440, 0.08, 0.13, 0);
        tone(c, 'sine', 520, 780, 0.12, 0.11, 0.055);
        noise(c, 0.04, 0.05, 'highpass', 1800, 3200, 0);
      },
      playUpgrade: function () {
        var c = ensureCtx();
        if (!c) return;
        tone(c, 'triangle', 440, 440, 0.09, 0.11, 0);
        tone(c, 'triangle', 554.37, 554.37, 0.10, 0.11, 0.06);
        tone(c, 'sine', 659.25, 659.25, 0.12, 0.12, 0.12);
        tone(c, 'sine', 880, 920, 0.22, 0.13, 0.18);
      },
      playSell: function () {
        var c = ensureCtx();
        if (!c) return;
        tone(c, 'triangle', 540, 360, 0.09, 0.10, 0);
        tone(c, 'sine', 360, 260, 0.11, 0.09, 0.07);
      },
      playPulse: function () {
        var c = ensureCtx();
        if (!c) return;
        var now = performance.now();
        if (now - lastShotTime.pulse < 45) return;
        lastShotTime.pulse = now;
        var jitter = 0.94 + Math.random() * 0.12;
        tone(c, 'triangle', 980 * jitter, 270 * jitter, 0.065, 0.065);
      },
      playTesla: function () {
        var c = ensureCtx();
        if (!c) return;
        var now = performance.now();
        if (now - lastShotTime.tesla < 65) return;
        lastShotTime.tesla = now;
        tone(c, 'sawtooth', 1480, 520, 0.07, 0.055);
        noise(c, 0.09, 0.075, 'bandpass', 2400, 900);
      },
      playCryo: function () {
        var c = ensureCtx();
        if (!c) return;
        var now = performance.now();
        if (now - lastShotTime.cryo < 90) return;
        lastShotTime.cryo = now;
        tone(c, 'sine', 1320, 660, 0.24, 0.065, 0);
        tone(c, 'sine', 1760, 990, 0.20, 0.05, 0.03);
        noise(c, 0.18, 0.035, 'highpass', 2600, 1200);
      },
      playSolar: function () {
        var c = ensureCtx();
        if (!c) return;
        var now = performance.now();
        if (now - lastShotTime.solar < 80) return;
        lastShotTime.solar = now;
        tone(c, 'sawtooth', 620, 165, 0.26, 0.095);
        tone(c, 'sine', 1240, 340, 0.22, 0.075);
        noise(c, 0.22, 0.06, 'bandpass', 1400, 420);
      },
      playExplosion: function (big) {
        var c = ensureCtx();
        if (!c) return;
        if (big) {
          tone(c, 'sine', 130, 30, 0.48, 0.24);
          tone(c, 'sawtooth', 95, 28, 0.38, 0.12);
          noise(c, 0.45, 0.18, 'lowpass', 680, 110);
        } else {
          tone(c, 'sine', 240, 65, 0.13, 0.07);
          noise(c, 0.11, 0.055, 'lowpass', 950, 220);
        }
      },
      playCoreHit: function () {
        var c = ensureCtx();
        if (!c) return;
        tone(c, 'sawtooth', 180, 75, 0.25, 0.18, 0);
        tone(c, 'square', 140, 65, 0.22, 0.10, 0.06);
      },
      playRingTick: function () {
        var c = ensureCtx();
        if (!c) return;
        var now = performance.now();
        if (now - lastShotTime.tick < 55) return;
        lastShotTime.tick = now;
        tone(c, 'sine', 520, 760, 0.025, 0.03);
      },
      playWaveStart: function () {
        var c = ensureCtx();
        if (!c) return;
        tone(c, 'triangle', 220, 330, 0.28, 0.12, 0);
        tone(c, 'sine', 440, 660, 0.34, 0.10, 0.1);
      },
      playBossAlert: function () {
        var c = ensureCtx();
        if (!c) return;
        tone(c, 'sawtooth', 150, 110, 0.35, 0.14, 0);
        tone(c, 'sawtooth', 150, 105, 0.45, 0.15, 0.32);
      },
      playVictory: function () {
        var c = ensureCtx();
        if (!c) return;
        var notes = [523.25, 659.25, 783.99, 1046.5];
        for (var i = 0; i < notes.length; i++) {
          tone(c, 'triangle', notes[i], notes[i], 0.32, 0.13, i * 0.1);
        }
      },
      playGameOver: function () {
        var c = ensureCtx();
        if (!c) return;
        var notes = [330, 293.66, 246.94, 185];
        for (var i = 0; i < notes.length; i++) {
          tone(c, 'sawtooth', notes[i], notes[i] * 0.92, 0.34, 0.11, i * 0.14);
        }
      }
    };
  })();

  /* ==========================================================================
     3. LOCAL STORAGE PERSISTENCE
     ========================================================================== */

  var STORAGE_KEY_BEST = 'starforge_best_v1';
  var STORAGE_KEY_TUT = 'starforge_tutorial_done';

  function loadBestRecord() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY_BEST);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          bestWave: Number(parsed.bestWave) || 0,
          highScore: Number(parsed.highScore) || 0
        };
      }
    } catch (e) {}
    return { bestWave: 0, highScore: 0 };
  }

  function saveBestRecord(bestWave, highScore) {
    try {
      window.localStorage.setItem(STORAGE_KEY_BEST, JSON.stringify({
        bestWave: bestWave,
        highScore: highScore
      }));
    } catch (e) {}
  }

  function isTutorialDone() {
    try {
      return window.localStorage.getItem(STORAGE_KEY_TUT) === '1';
    } catch (e) {
      return false;
    }
  }

  function markTutorialDone() {
    try {
      window.localStorage.setItem(STORAGE_KEY_TUT, '1');
    } catch (e) {}
  }

  /* ==========================================================================
     4. DOM REFERENCES & CANVAS VIEWPORT STATE
     ========================================================================== */

  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');

  var dom = {
    hudHp: document.getElementById('hudHp'),
    statHp: document.querySelector('.stat-hp'),
    hudShards: document.getElementById('hudShards'),
    hudScore: document.getElementById('hudScore'),
    hudBest: document.getElementById('hudBest'),
    hudWaveNum: document.getElementById('hudWaveNum'),
    hudWaveName: document.getElementById('hudWaveName'),
    bossBarWrap: document.getElementById('bossBarWrap'),
    bossName: document.getElementById('bossName'),
    bossBarFill: document.getElementById('bossBarFill'),
    bossHpText: document.getElementById('bossHpText'),
    btnSpeed: document.getElementById('btnSpeed'),
    btnPause: document.getElementById('btnPause'),
    btnMute: document.getElementById('btnMute'),
    btnTutorial: document.getElementById('btnTutorial'),
    btnRestart: document.getElementById('btnRestart'),
    tutorialBanner: document.getElementById('tutorialBanner'),
    tutorialStepTag: document.getElementById('tutorialStepTag'),
    tutorialText: document.getElementById('tutorialText'),
    btnSkipTutorial: document.getElementById('btnSkipTutorial'),
    centerToast: document.getElementById('centerToast'),
    centerToastSub: document.getElementById('centerToastSub'),
    centerToastMain: document.getElementById('centerToastMain'),
    btnRotCCW: document.getElementById('btnRotCCW'),
    btnRotCW: document.getElementById('btnRotCW'),
    dockIdle: document.getElementById('dockIdle'),
    dockBuild: document.getElementById('dockBuild'),
    dockUpgrade: document.getElementById('dockUpgrade'),
    buildSocketTag: document.getElementById('buildSocketTag'),
    btnCloseBuild: document.getElementById('btnCloseBuild'),
    btnCloseUpg: document.getElementById('btnCloseUpg'),
    upgDot: document.getElementById('upgDot'),
    upgName: document.getElementById('upgName'),
    upgTier: document.getElementById('upgTier'),
    upgRingTag: document.getElementById('upgRingTag'),
    upgStats: document.getElementById('upgStats'),
    btnUpgrade: document.getElementById('btnUpgrade'),
    upgCostText: document.getElementById('upgCostText'),
    btnSell: document.getElementById('btnSell'),
    sellRefundText: document.getElementById('sellRefundText'),
    btnCallWave: document.getElementById('btnCallWave'),
    waveBtnTop: document.getElementById('waveBtnTop'),
    waveBtnSub: document.getElementById('waveBtnSub'),
    endModal: document.getElementById('endModal'),
    endCard: document.querySelector('.modal-card'),
    endBadge: document.getElementById('endBadge'),
    endTitle: document.getElementById('endTitle'),
    endSubtitle: document.getElementById('endSubtitle'),
    endWave: document.getElementById('endWave'),
    endScore: document.getElementById('endScore'),
    endBest: document.getElementById('endBest'),
    endKills: document.getElementById('endKills'),
    btnEndless: document.getElementById('btnEndless'),
    btnPlayAgain: document.getElementById('btnPlayAgain'),
    turretCards: {
      pulse: document.getElementById('card-pulse'),
      tesla: document.getElementById('card-tesla'),
      cryo: document.getElementById('card-cryo'),
      solar: document.getElementById('card-solar')
    }
  };

  var view = {
    w: 1280,
    h: 720,
    dpr: 1,
    cx: 640,
    cy: 345,
    scale: 0.78
  };

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    view.w = Math.max(320, Math.floor(rect.width || window.innerWidth));
    view.h = Math.max(240, Math.floor(rect.height || window.innerHeight));
    view.dpr = Math.min(2.5, window.devicePixelRatio || 1);

    canvas.width = Math.floor(view.w * view.dpr);
    canvas.height = Math.floor(view.h * view.dpr);

    var compact = view.w <= 960 || view.h <= 580;
    var topPad = compact ? 44 : 52;
    var botPad = compact ? 78 : 92;
    var availH = Math.max(180, view.h - topPad - botPad);
    var availW = Math.max(280, view.w - 28);

    view.cx = view.w * 0.5;
    view.cy = topPad + availH * 0.5;
    // Horizontal span needs ~2*378; vertical span for 6 lanes at 0,60,120... needs ~2*335
    view.scale = Math.min(availW / 776, availH / 696);
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - view.cx) / view.scale,
      y: (sy - view.cy) / view.scale
    };
  }

  /* ==========================================================================
     5. BACKGROUND STARFIELD GENERATION
     ========================================================================== */

  var stars = [];
  (function initStars() {
    for (var i = 0; i < 145; i++) {
      stars.push({
        nx: Math.random(),
        ny: Math.random(),
        r: 0.6 + Math.random() * 1.45,
        alpha: 0.18 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.8,
        tint: i % 9 === 0 ? '#7dd3fc' : i % 13 === 0 ? '#c4b5fd' : '#e2e8f0'
      });
    }
  })();

  /* ==========================================================================
     6. GAME STATE & ENTITY MANAGEMENT
     ========================================================================== */

  var nextEntityId = 1;
  var bestRecord = loadBestRecord();

  var state = {
    mode: 'playing', // 'playing' | 'victory' | 'gameover'
    endless: false,
    paused: false,
    speedMult: 1,
    time: 0,

    hp: MAX_CORE_HP,
    maxHp: MAX_CORE_HP,
    shards: START_SHARDS,
    score: 0,
    kills: 0,

    wave: 0,
    waveActive: false,
    spawningDone: true,
    intermissionTimer: 0,
    autoWaveCountdown: false,
    spawnQueue: [],
    currentWaveDef: null,

    // Tutorial state: 0 = off, 1 = build pulse on inner-0, 2 = rotate & kill opposite scout, 3 = upgrade pulse
    tutorialStep: 0,
    tutorialStartAngle: 0,
    tutorialRotated: false,
    tutorialPostTimer: 0,

    // Inner orbital ring rotation
    innerAngle: 0,
    innerVel: 0,
    lastTickSector: 0,

    // Sockets: 6 inner + 6 outer
    sockets: [],
    selectedSocketId: null,
    hoveredSocketId: null,
    hoveringRingHandle: false,

    // Entities & VFX
    enemies: [],
    projectiles: [],
    lightningArcs: [],
    frostWaves: [],
    solarBeams: [],
    particles: [],
    shockwaves: [],
    popups: [],

    // Feedback
    shakeMag: 0,
    coreFlash: 0,
    toastTimer: 0
  };

  var input = {
    keys: {},
    btnRotCCW: false,
    btnRotCW: false,
    draggingRing: false,
    dragPrevAngle: 0,
    dragPointerId: null,
    pointerDownPos: null
  };

  function createFreshSockets() {
    var list = [];
    for (var i = 0; i < GEO.LANE_COUNT; i++) {
      list.push({
        id: 'inner-' + i,
        ring: 'inner',
        index: i,
        turret: null
      });
    }
    for (var j = 0; j < GEO.LANE_COUNT; j++) {
      list.push({
        id: 'outer-' + j,
        ring: 'outer',
        index: j,
        turret: null
      });
    }
    return list;
  }

  function getSocketById(id) {
    for (var i = 0; i < state.sockets.length; i++) {
      if (state.sockets[i].id === id) return state.sockets[i];
    }
    return null;
  }

  function getSocketPosition(sock) {
    return getSocketWorldPos(sock.ring, sock.index, state.innerAngle);
  }

  function showToast(sub, main, duration, isBoss) {
    dom.centerToastSub.textContent = sub;
    dom.centerToastMain.textContent = main;
    dom.centerToast.classList.remove('hidden');
    if (isBoss) dom.centerToast.classList.add('toast-boss');
    else dom.centerToast.classList.remove('toast-boss');
    state.toastTimer = duration || 2.2;
  }

  function addPopup(x, y, text, color, scale) {
    state.popups.push({
      x: x,
      y: y,
      vy: -26,
      text: text,
      color: color || '#fde68a',
      scale: scale || 1,
      life: 0.9,
      maxLife: 0.9
    });
  }

  function addShockwave(x, y, maxR, color, lineWidth, dur) {
    state.shockwaves.push({
      x: x,
      y: y,
      r: 4,
      maxR: maxR,
      color: color,
      lineWidth: lineWidth || 2.5,
      life: dur || 0.35,
      maxLife: dur || 0.35
    });
  }

  function spawnParticles(x, y, color, count, speedMin, speedMax, sizeMin, sizeMax) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var spd = speedMin + Math.random() * (speedMax - speedMin);
      var life = 0.25 + Math.random() * 0.42;
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: color,
        life: life,
        maxLife: life
      });
    }
  }

  function updateBestRecord() {
    var changed = false;
    if (state.wave > bestRecord.bestWave) {
      bestRecord.bestWave = state.wave;
      changed = true;
    }
    if (state.score > bestRecord.highScore) {
      bestRecord.highScore = state.score;
      changed = true;
    }
    if (changed) {
      saveBestRecord(bestRecord.bestWave, bestRecord.highScore);
    }
  }

  /* ==========================================================================
     7. RESET, TUTORIAL FLOW & WAVE MANAGEMENT
     ========================================================================== */

  function resetGame(startTutorial) {
    state.mode = 'playing';
    state.endless = false;
    state.paused = false;
    state.speedMult = 1;
    state.hp = MAX_CORE_HP;
    state.shards = startTutorial ? TUTORIAL_START_SHARDS : START_SHARDS;
    state.score = 0;
    state.kills = 0;

    state.wave = 0;
    state.waveActive = false;
    state.spawningDone = true;
    state.intermissionTimer = 0;
    state.autoWaveCountdown = false;
    state.spawnQueue = [];
    state.currentWaveDef = null;

    state.innerAngle = 0;
    state.innerVel = 0;
    state.lastTickSector = 0;
    state.sockets = createFreshSockets();
    state.selectedSocketId = null;
    state.hoveredSocketId = null;

    state.enemies = [];
    state.projectiles = [];
    state.lightningArcs = [];
    state.frostWaves = [];
    state.solarBeams = [];
    state.particles = [];
    state.shockwaves = [];
    state.popups = [];
    state.shakeMag = 0;
    state.coreFlash = 0;
    state.toastTimer = 0;
    dom.centerToast.classList.add('hidden');
    dom.endModal.classList.add('hidden');

    state.tutorialPostTimer = 0;
    state.tutorialRotated = false;
    state.tutorialStartAngle = 0;

    if (startTutorial) {
      state.tutorialStep = 1;
      dom.hudWaveNum.textContent = 'WAVE 0';
      dom.hudWaveName.textContent = 'GUIDED TRAINING';
    } else {
      state.tutorialStep = 0;
      dom.hudWaveNum.textContent = 'STANDBY';
      dom.hudWaveName.textContent = 'READY FOR WAVE 1';
    }

    syncUI();
  }

  function skipTutorial() {
    markTutorialDone();
    AudioEngine.playClick();
    resetGame(false);
    showToast('TRAINING SKIPPED', 'READY TO DEPLOY — WAVE 1', 1.8, false);
  }

  function spawnEnemy(type, lane, hpScale, opts) {
    var def = ENEMY_DEFS[type];
    if (!def) return null;
    opts = opts || {};
    var hpMult = (hpScale || 1) * (opts.hpMult || 1);
    var maxHp = Math.round(def.hp * hpMult);
    var startR = opts.startRadius !== undefined ? opts.startRadius : GEO.R_SPAWN;
    var enemy = {
      id: nextEntityId++,
      type: type,
      name: opts.customName || def.name,
      lane: ((lane % GEO.LANE_COUNT) + GEO.LANE_COUNT) % GEO.LANE_COUNT,
      r: startR,
      hp: maxHp,
      maxHp: maxHp,
      speed: opts.speed || def.speed,
      coreDamage: def.coreDamage,
      reward: opts.reward !== undefined ? opts.reward : def.reward,
      score: opts.score !== undefined ? opts.score : def.score,
      radius: def.radius,
      armor: def.armor || 0,
      color: def.color,
      accent: def.accent,
      isBoss: !!def.isBoss,
      splitsInto: def.splitsInto || 0,
      slowFactor: 0,
      slowTimer: 0,
      hitFlash: 0,
      spin: Math.random() * Math.PI * 2,
      isTutorial: !!opts.isTutorial
    };
    state.enemies.push(enemy);
    return enemy;
  }

  function startTutorialStep2() {
    state.tutorialStep = 2;
    state.tutorialStartAngle = state.innerAngle;
    state.tutorialRotated = false;
    state.selectedSocketId = null;
    // Spawn Training Void Scout on exact opposite lane (Lane 3 = 180° West)
    spawnEnemy('scout', 3, 0.95, {
      speed: 44,
      reward: 15,
      score: 100,
      isTutorial: true
    });
    AudioEngine.playWaveStart();
    syncUI();
  }

  function startTutorialStep3() {
    state.tutorialStep = 3;
    // Ensure player definitely has enough shards to upgrade (65)
    if (state.shards < 65) state.shards = 65;
    AudioEngine.playBuild();
    syncUI();
  }

  function completeTutorial() {
    state.tutorialStep = 0;
    markTutorialDone();
    showToast('TRAINING COMPLETE', 'ORBITAL DEFENSE ONLINE — WAVE 1 INCOMING', 2.8, false);
    AudioEngine.playVictory();
    state.tutorialPostTimer = 2.9;
    dom.hudWaveNum.textContent = 'WAVE 1';
    dom.hudWaveName.textContent = 'INCOMING';
    syncUI();
  }

  function getEarlyWaveBonus() {
    if (state.tutorialStep > 0 || state.tutorialPostTimer > 0) return 0;
    if (state.wave === 0) return 0; // First wave launch has no early bonus
    if (!state.spawningDone) return 0;
    if (state.intermissionTimer > 0) {
      return Math.ceil(state.intermissionTimer * 2.5) + 10;
    }
    if (state.waveActive && state.spawningDone) {
      return 25; // Calling next wave while finishing remaining enemies!
    }
    return 0;
  }

  function canCallNextWave() {
    if (state.mode !== 'playing') return false;
    if (state.tutorialStep > 0 || state.tutorialPostTimer > 0) return false;
    if (!state.endless && state.wave >= WAVES.length) return false;
    if (!state.waveActive) return true;
    return state.spawningDone;
  }

  function launchNextWave(isManualCall) {
    if (!canCallNextWave()) return;

    var earlyBonus = isManualCall ? getEarlyWaveBonus() : 0;
    if (earlyBonus > 0) {
      state.shards += earlyBonus;
      state.score += earlyBonus * 5;
      addPopup(0, -GEO.R_CORE - 14, '+' + earlyBonus + ' ✦ EARLY', '#fde68a', 1.15);
      addShockwave(0, 0, 74, '#fbbf24', 2.5, 0.45);
    }

    state.wave += 1;
    var waveDef = getWaveDef(state.wave);
    state.currentWaveDef = waveDef;
    state.waveActive = true;
    state.spawningDone = false;
    state.intermissionTimer = 0;
    state.autoWaveCountdown = false;

    // Build chronological spawn queue for this wave
    var entries = [];
    for (var g = 0; g < waveDef.groups.length; g++) {
      var grp = waveDef.groups[g];
      for (var c = 0; c < grp.count; c++) {
        entries.push({
          time: grp.delay + c * grp.interval,
          lane: grp.lane,
          type: grp.type,
          hpScale: waveDef.hpScale,
          hpMult: grp.type === 'boss' ? (waveDef.bossHpMult || 1) : 1,
          customName: grp.type === 'boss' ? (waveDef.bossTitle || 'BOSS DREADNOUGHT') : null
        });
      }
    }
    entries.sort(function (a, b) { return a.time - b.time; });
    state.spawnQueue = state.spawnQueue.concat(entries);

    var isBoss = !!waveDef.bossTitle;
    if (isBoss) {
      AudioEngine.playBossAlert();
      showToast('WARNING — CAPITAL SIGNATURE', 'WAVE ' + state.wave + ': ' + waveDef.bossTitle, 2.5, true);
    } else {
      AudioEngine.playWaveStart();
      showToast('WAVE ' + state.wave + (state.endless ? ' (ENDLESS)' : ' / ' + WAVES.length), waveDef.name, 1.85, false);
    }

    updateBestRecord();
    syncUI();
  }

  function getUpcomingLaneForecast() {
    var map = {};
    // Show active spawn queue first; if between waves, preview NEXT wave!
    if (state.tutorialStep === 2) {
      map[3] = { count: 1, boss: false, scout: true };
      return map;
    }
    if (state.spawnQueue.length > 0) {
      for (var i = 0; i < state.spawnQueue.length; i++) {
        var e = state.spawnQueue[i];
        if (!map[e.lane]) map[e.lane] = { count: 0, boss: false };
        map[e.lane].count++;
        if (e.type === 'boss') map[e.lane].boss = true;
      }
      return map;
    }
    if (state.tutorialStep === 0 && state.mode === 'playing') {
      var nextNum = state.wave + 1;
      if (state.endless || nextNum <= WAVES.length) {
        var nextDef = getWaveDef(nextNum);
        for (var g = 0; g < nextDef.groups.length; g++) {
          var grp = nextDef.groups[g];
          if (!map[grp.lane]) map[grp.lane] = { count: 0, boss: false };
          map[grp.lane].count += grp.count;
          if (grp.type === 'boss') map[grp.lane].boss = true;
        }
      }
    }
    return map;
  }

  /* ==========================================================================
     8. TURRET CONSTRUCTION, UPGRADING & SELLING
     ========================================================================== */

  function buildTurretOnSelected(type) {
    if (state.mode !== 'playing') return;
    var sock = getSocketById(state.selectedSocketId);
    if (!sock || sock.turret) return;

    // Tutorial Step 1 guard: enforce inner-0 + Pulse Turret
    if (state.tutorialStep === 1 && (sock.id !== 'inner-0' || type !== 'pulse')) {
      return;
    }
    if (state.tutorialStep === 2 || state.tutorialStep === 3) return;

    var def = TURRET_DEFS[type];
    if (!def || state.shards < def.cost) return;

    state.shards -= def.cost;
    var pos = getSocketPosition(sock);
    sock.turret = {
      type: type,
      tier: 1,
      aimAngle: pos.angle,
      cooldown: 0.1,
      recoil: 0,
      chargeGlow: 0
    };

    AudioEngine.playBuild();
    addShockwave(pos.x, pos.y, 34, def.color, 2.5, 0.32);
    spawnParticles(pos.x, pos.y, def.color, 14, 35, 110, 1.5, 3.2);
    addPopup(pos.x, pos.y - 16, '-' + def.cost + ' ✦', '#93c5fd', 0.92);

    if (state.tutorialStep === 1 && sock.id === 'inner-0' && type === 'pulse') {
      startTutorialStep2();
      return;
    }

    syncUI();
  }

  function upgradeSelectedTurret() {
    if (state.mode !== 'playing') return;
    var sock = getSocketById(state.selectedSocketId);
    if (!sock || !sock.turret) return;
    if (state.tutorialStep === 1 || state.tutorialStep === 2) return;

    var cost = getUpgradeCost(sock.turret.type, sock.turret.tier);
    if (cost === null || state.shards < cost) return;

    state.shards -= cost;
    sock.turret.tier += 1;
    var def = TURRET_DEFS[sock.turret.type];
    var pos = getSocketPosition(sock);

    AudioEngine.playUpgrade();
    addShockwave(pos.x, pos.y, 48, '#fde68a', 3, 0.4);
    addShockwave(pos.x, pos.y, 32, def.color, 2, 0.32);
    spawnParticles(pos.x, pos.y, '#fde68a', 18, 45, 135, 1.8, 3.6);
    addPopup(pos.x, pos.y - 18, 'TIER ' + sock.turret.tier + '!', '#fde68a', 1.15);

    if (state.tutorialStep === 3) {
      completeTutorial();
      return;
    }

    syncUI();
  }

  function sellSelectedTurret() {
    if (state.mode !== 'playing') return;
    if (state.tutorialStep > 0) return; // Prevent accidental tutorial softlock
    var sock = getSocketById(state.selectedSocketId);
    if (!sock || !sock.turret) return;

    var refund = getSellValue(sock.turret.type, sock.turret.tier);
    var pos = getSocketPosition(sock);
    state.shards += refund;
    sock.turret = null;

    AudioEngine.playSell();
    addShockwave(pos.x, pos.y, 30, '#fb7185', 2, 0.28);
    spawnParticles(pos.x, pos.y, '#94a3b8', 10, 30, 85, 1.5, 2.8);
    addPopup(pos.x, pos.y - 14, '+' + refund + ' ✦', '#fde68a', 1.0);
    syncUI();
  }

  /* ==========================================================================
     9. COMBAT & SIMULATION UPDATE
     ========================================================================== */

  function applyDamageToEnemy(enemy, rawDamage, opts) {
    if (!enemy || enemy.hp <= 0) return;
    opts = opts || {};
    var effectiveArmor = opts.armorPierce ? 0 : (enemy.armor || 0);
    var dmg = Math.max(1, rawDamage * (1 - effectiveArmor));
    enemy.hp -= dmg;
    enemy.hitFlash = 0.11;

    if (opts.showPopup) {
      var pos = getEnemyWorldPos(enemy.lane, enemy.r);
      addPopup(pos.x + (Math.random() - 0.5) * 10, pos.y - 10, Math.round(dmg).toString(), opts.popupColor || '#fde68a', 0.85);
    }

    if (enemy.hp <= 0) {
      handleEnemyDeath(enemy);
    }
  }

  function handleEnemyDeath(enemy) {
    var pos = getEnemyWorldPos(enemy.lane, enemy.r);
    state.shards += enemy.reward;
    state.score += enemy.score;
    state.kills += 1;

    var isBig = enemy.isBoss || enemy.type === 'cruiser';
    AudioEngine.playExplosion(isBig);

    if (enemy.isBoss) {
      state.shakeMag = Math.max(state.shakeMag, 14);
      addShockwave(pos.x, pos.y, 92, '#fbbf24', 4, 0.55);
      addShockwave(pos.x, pos.y, 64, '#f43f5e', 3, 0.42);
      spawnParticles(pos.x, pos.y, '#fbbf24', 34, 55, 210, 2.2, 5.2);
      spawnParticles(pos.x, pos.y, '#f43f5e', 28, 45, 175, 2.0, 4.5);
    } else if (enemy.type === 'cruiser') {
      state.shakeMag = Math.max(state.shakeMag, 6.5);
      addShockwave(pos.x, pos.y, 46, '#f59e0b', 2.8, 0.36);
      spawnParticles(pos.x, pos.y, '#fbbf24', 18, 40, 140, 1.8, 3.8);
    } else {
      addShockwave(pos.x, pos.y, 24, enemy.color, 1.8, 0.24);
      spawnParticles(pos.x, pos.y, enemy.color, 10, 35, 115, 1.4, 3.0);
    }

    addPopup(pos.x, pos.y - 10, '+' + enemy.reward + ' ✦', '#fde68a', enemy.isBoss ? 1.3 : 0.92);

    // Splitting Core spawns 2 fragments along the same lane!
    if (enemy.splitsInto > 0) {
      var scale = state.currentWaveDef ? state.currentWaveDef.hpScale : 1;
      for (var s = 0; s < enemy.splitsInto; s++) {
        var offsetR = Math.min(GEO.R_SPAWN - 6, Math.max(GEO.R_CORE + 22, enemy.r + (s === 0 ? -12 : 12)));
        spawnEnemy('fragment', enemy.lane, scale, { startRadius: offsetR });
      }
      addShockwave(pos.x, pos.y, 34, '#34d399', 2.2, 0.3);
    }

    // Tutorial Step 2 check!
    if (enemy.isTutorial && state.tutorialStep === 2) {
      startTutorialStep3();
    }

    updateBestRecord();
  }

  function firePulseTurret(turret, pos, target, stats) {
    var tPos = getEnemyWorldPos(target.lane, target.r);
    var angle = Math.atan2(tPos.y - pos.y, tPos.x - pos.x);
    turret.aimAngle = angle;
    turret.recoil = 1;

    var barrelOffset = 15;
    state.projectiles.push({
      x: pos.x + Math.cos(angle) * barrelOffset,
      y: pos.y + Math.sin(angle) * barrelOffset,
      vx: Math.cos(angle) * stats.projSpeed,
      vy: Math.sin(angle) * stats.projSpeed,
      targetId: target.id,
      speed: stats.projSpeed,
      damage: stats.damage,
      color: TURRET_DEFS.pulse.color,
      tier: turret.tier,
      life: 1.4
    });

    AudioEngine.playPulse();
  }

  function fireTeslaTurret(turret, pos, primaryTarget, stats) {
    var tPos = getEnemyWorldPos(primaryTarget.lane, primaryTarget.r);
    turret.aimAngle = Math.atan2(tPos.y - pos.y, tPos.x - pos.x);
    turret.recoil = 0.8;

    var hitIds = {};
    var points = [{ x: pos.x, y: pos.y }];
    var current = primaryTarget;
    var dmg = stats.damage;

    for (var hop = 0; hop < stats.chains && current; hop++) {
      hitIds[current.id] = true;
      var cPos = getEnemyWorldPos(current.lane, current.r);
      points.push({ x: cPos.x, y: cPos.y });
      applyDamageToEnemy(current, dmg, { showPopup: false });
      spawnParticles(cPos.x, cPos.y, '#c084fc', 5, 25, 90, 1.2, 2.4);

      dmg *= stats.chainDecay;

      // Find nearest unhit enemy within chainRange
      var nextBest = null;
      var nextDistSq = stats.chainRange * stats.chainRange;
      for (var i = 0; i < state.enemies.length; i++) {
        var cand = state.enemies[i];
        if (cand.hp <= 0 || hitIds[cand.id]) continue;
        var candPos = getEnemyWorldPos(cand.lane, cand.r);
        var dx = candPos.x - cPos.x;
        var dy = candPos.y - cPos.y;
        var dSq = dx * dx + dy * dy;
        if (dSq <= nextDistSq) {
          nextDistSq = dSq;
          nextBest = cand;
        }
      }
      current = nextBest;
    }

    state.lightningArcs.push({
      points: points,
      life: 0.22,
      maxLife: 0.22,
      tier: turret.tier
    });

    AudioEngine.playTesla();
  }

  function fireCryoTurret(turret, pos, stats) {
    turret.recoil = 0.9;
    var rSq = stats.range * stats.range;

    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e.hp <= 0) continue;
      var ePos = getEnemyWorldPos(e.lane, e.r);
      var dx = ePos.x - pos.x;
      var dy = ePos.y - pos.y;
      if (dx * dx + dy * dy <= rSq && hasCoreLineOfSight(pos.x, pos.y, ePos.x, ePos.y)) {
        if (stats.slowFactor > e.slowFactor) {
          e.slowFactor = stats.slowFactor;
        }
        e.slowTimer = Math.max(e.slowTimer, stats.slowDuration);
        applyDamageToEnemy(e, stats.damage, { showPopup: false });
      }
    }

    state.frostWaves.push({
      x: pos.x,
      y: pos.y,
      r: 12,
      maxR: stats.range,
      life: 0.36,
      maxLife: 0.36,
      tier: turret.tier
    });

    AudioEngine.playCryo();
  }

  function fireSolarTurret(turret, pos, target, stats) {
    var tPos = getEnemyWorldPos(target.lane, target.r);
    var angle = Math.atan2(tPos.y - pos.y, tPos.x - pos.x);
    turret.aimAngle = angle;
    turret.recoil = 1.25;
    turret.chargeGlow = 1;

    // Extend beam straight through target all the way across the star-lane (clamped at outer rim or Star Core)
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    var beamEnd = computeSolarBeamEnd(pos.x, pos.y, angle);
    var endX = beamEnd.x;
    var endY = beamEnd.y;

    // Check every enemy pierced along the beam segment!
    var hitHalfWidth = stats.beamWidth * 0.55;
    var piercedCount = 0;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e.hp <= 0) continue;
      var ePos = getEnemyWorldPos(e.lane, e.r);
      if (segmentHitsCircle(pos.x, pos.y, endX, endY, ePos.x, ePos.y, e.radius + hitHalfWidth)) {
        // Ensure enemy isn't behind the Star Core along the beam
        if (hasCoreLineOfSight(pos.x, pos.y, ePos.x, ePos.y)) {
          piercedCount++;
          applyDamageToEnemy(e, stats.damage, {
            armorPierce: true,
            showPopup: true,
            popupColor: '#fde68a'
          });
          spawnParticles(ePos.x, ePos.y, '#fbbf24', 7, 40, 130, 1.5, 3.2);
        }
      }
    }

    state.solarBeams.push({
      x1: pos.x + dx * 14,
      y1: pos.y + dy * 14,
      x2: endX,
      y2: endY,
      width: stats.beamWidth,
      life: 0.28,
      maxLife: 0.28,
      tier: turret.tier
    });

    if (piercedCount >= 3) {
      state.shakeMag = Math.max(state.shakeMag, 3.5);
    }
    AudioEngine.playSolar();
  }

  function findBestTargetForTurret(pos, range) {
    var best = null;
    var bestR = Infinity; // Closest to Star Core wins!
    var rSq = range * range;

    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e.hp <= 0) continue;
      var ePos = getEnemyWorldPos(e.lane, e.r);
      var dx = ePos.x - pos.x;
      var dy = ePos.y - pos.y;
      if (dx * dx + dy * dy > rSq) continue;
      if (!hasCoreLineOfSight(pos.x, pos.y, ePos.x, ePos.y)) continue;
      if (e.r < bestR) {
        bestR = e.r;
        best = e;
      }
    }
    return best;
  }

  function updateInnerRingRotation(rawDt) {
    // Inner ring rotation stays responsive even at 2x speed (using rawDt!)
    var rotDir = 0;
    if (input.keys['KeyQ'] || input.keys['ArrowLeft'] || input.btnRotCCW) rotDir -= 1;
    if (input.keys['KeyE'] || input.keys['ArrowRight'] || input.btnRotCW) rotDir += 1;

    if (!input.draggingRing) {
      var targetVel = rotDir * 2.05;
      var accel = rotDir !== 0 ? 14 : 11;
      state.innerVel += (targetVel - state.innerVel) * Math.min(1, accel * rawDt);
      if (Math.abs(state.innerVel) < 0.004 && rotDir === 0) {
        state.innerVel = 0;
      }
      state.innerAngle = normalizeAngle(state.innerAngle + state.innerVel * rawDt);
    }

    // Subtle mechanical detent tick every 30°
    var sector = Math.floor((state.innerAngle + Math.PI) / (Math.PI / 6));
    if (sector !== state.lastTickSector) {
      state.lastTickSector = sector;
      if (Math.abs(state.innerVel) > 0.15 || input.draggingRing) {
        AudioEngine.playRingTick();
      }
    }

    // Track rotation progress during Tutorial Step 2
    if (state.tutorialStep === 2) {
      var delta = Math.abs(normalizeAngle(state.innerAngle - state.tutorialStartAngle));
      if (delta > 0.55) {
        state.tutorialRotated = true;
      }
    }
  }

  function updateSimulation(rawDt) {
    state.time += rawDt;

    if (state.toastTimer > 0) {
      state.toastTimer -= rawDt;
      if (state.toastTimer <= 0) {
        dom.centerToast.classList.add('hidden');
      }
    }

    if (state.mode !== 'playing' || state.paused) {
      return;
    }

    updateInnerRingRotation(rawDt);

    var dt = rawDt * state.speedMult;

    // Post-tutorial countdown to Wave 1
    if (state.tutorialPostTimer > 0) {
      state.tutorialPostTimer -= rawDt;
      if (state.tutorialPostTimer <= 0) {
        state.tutorialPostTimer = 0;
        launchNextWave(false);
      }
    }

    // Auto intermission timer between waves
    if (state.autoWaveCountdown && !state.waveActive && state.tutorialStep === 0 && state.tutorialPostTimer <= 0) {
      state.intermissionTimer -= dt;
      if (state.intermissionTimer <= 0) {
        state.intermissionTimer = 0;
        state.autoWaveCountdown = false;
        launchNextWave(false);
      }
    }

    // Process spawn queue
    if (state.spawnQueue.length > 0) {
      for (var q = state.spawnQueue.length - 1; q >= 0; q--) {
        state.spawnQueue[q].time -= dt;
        if (state.spawnQueue[q].time <= 0) {
          var entry = state.spawnQueue.splice(q, 1)[0];
          spawnEnemy(entry.type, entry.lane, entry.hpScale, {
            hpMult: entry.hpMult,
            customName: entry.customName
          });
        }
      }
      if (state.spawnQueue.length === 0) {
        state.spawningDone = true;
      }
    }

    // Update enemies
    for (var i = state.enemies.length - 1; i >= 0; i--) {
      var e = state.enemies[i];
      if (e.hp <= 0) {
        state.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.spin += dt * (e.isBoss ? 0.55 : 2.1);

      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) {
          e.slowTimer = 0;
          e.slowFactor = 0;
        }
      }

      var curSpeed = e.speed * (1 - e.slowFactor);

      // Tutorial safety hold: Training Void Scout stalls at r = 162 if player hasn't rotated yet
      if (e.isTutorial && state.tutorialStep === 2 && e.r <= 165) {
        curSpeed = 0;
      }

      e.r -= curSpeed * dt;

      // Check Star Core breach
      if (e.r <= GEO.R_CORE + e.radius * 0.45) {
        if (e.isTutorial) {
          // Never fail tutorial; bounce safely back out to 175
          e.r = 175;
        } else {
          state.hp = Math.max(0, state.hp - e.coreDamage);
          state.coreFlash = 1.0;
          state.shakeMag = Math.max(state.shakeMag, e.isBoss ? 16 : 9);
          var breachPos = getEnemyWorldPos(e.lane, GEO.R_CORE + 6);
          addShockwave(0, 0, 78, '#f43f5e', 3.5, 0.45);
          spawnParticles(breachPos.x, breachPos.y, '#f43f5e', 20, 45, 160, 2, 4.2);
          addPopup(breachPos.x, breachPos.y - 12, '-' + e.coreDamage + ' CORE', '#fb7185', 1.15);
          AudioEngine.playCoreHit();
          state.enemies.splice(i, 1);

          if (state.hp <= 0) {
            triggerGameOver();
            return;
          }
        }
      }
    }

    // Update turrets & firing
    for (var s = 0; s < state.sockets.length; s++) {
      var sock = state.sockets[s];
      var tur = sock.turret;
      if (!tur) continue;

      if (tur.recoil > 0) tur.recoil = Math.max(0, tur.recoil - dt * 5.2);
      if (tur.chargeGlow > 0) tur.chargeGlow = Math.max(0, tur.chargeGlow - dt * 2.5);
      if (tur.cooldown > 0) tur.cooldown -= dt;

      var pos = getSocketPosition(sock);
      var stats = getTurretStats(tur.type, tur.tier);
      var target = findBestTargetForTurret(pos, stats.range);

      if (target) {
        var tPos = getEnemyWorldPos(target.lane, target.r);
        var desiredAngle = Math.atan2(tPos.y - pos.y, tPos.x - pos.x);
        var diff = normalizeAngle(desiredAngle - tur.aimAngle);
        tur.aimAngle = normalizeAngle(tur.aimAngle + diff * Math.min(1, dt * 16));

        if (tur.cooldown <= 0) {
          tur.cooldown = 1 / stats.fireRate;
          if (tur.type === 'pulse') {
            firePulseTurret(tur, pos, target, stats);
          } else if (tur.type === 'tesla') {
            fireTeslaTurret(tur, pos, target, stats);
          } else if (tur.type === 'cryo') {
            fireCryoTurret(tur, pos, stats);
          } else if (tur.type === 'solar') {
            fireSolarTurret(tur, pos, target, stats);
          }
        }
      } else {
        // Gently rest pointing outward radially
        var restDiff = normalizeAngle(pos.angle - tur.aimAngle);
        tur.aimAngle = normalizeAngle(tur.aimAngle + restDiff * Math.min(1, dt * 3.5));
      }
    }

    // Update projectiles (Pulse bolts with light tracking so fast scouts never glitch-dodge)
    for (var p = state.projectiles.length - 1; p >= 0; p--) {
      var proj = state.projectiles[p];
      proj.life -= dt;
      if (proj.life <= 0) {
        state.projectiles.splice(p, 1);
        continue;
      }

      // Mild homing toward assigned target if still alive
      var targetEnemy = null;
      for (var k = 0; k < state.enemies.length; k++) {
        if (state.enemies[k].id === proj.targetId && state.enemies[k].hp > 0) {
          targetEnemy = state.enemies[k];
          break;
        }
      }
      if (targetEnemy) {
        var tp = getEnemyWorldPos(targetEnemy.lane, targetEnemy.r);
        var toX = tp.x - proj.x;
        var toY = tp.y - proj.y;
        var len = Math.hypot(toX, toY) || 1;
        proj.vx = (toX / len) * proj.speed;
        proj.vy = (toY / len) * proj.speed;
      }

      var prevX = proj.x;
      var prevY = proj.y;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      // Hit check against enemies
      var hit = false;
      for (var ei = 0; ei < state.enemies.length; ei++) {
        var en = state.enemies[ei];
        if (en.hp <= 0) continue;
        var ep = getEnemyWorldPos(en.lane, en.r);
        if (segmentHitsCircle(prevX, prevY, proj.x, proj.y, ep.x, ep.y, en.radius + 5)) {
          applyDamageToEnemy(en, proj.damage, { showPopup: false });
          spawnParticles(proj.x, proj.y, proj.color, 4, 25, 85, 1.1, 2.2);
          hit = true;
          break;
        }
      }

      if (hit || proj.x * proj.x + proj.y * proj.y > (GEO.R_WORLD + 40) * (GEO.R_WORLD + 40)) {
        state.projectiles.splice(p, 1);
      }
    }

    // Remove dead enemies cleared by turret hits
    for (var clean = state.enemies.length - 1; clean >= 0; clean--) {
      if (state.enemies[clean].hp <= 0) {
        state.enemies.splice(clean, 1);
      }
    }

    // Check Wave Completion!
    if (state.waveActive && state.spawningDone && state.enemies.length === 0) {
      state.waveActive = false;
      var wDef = state.currentWaveDef;
      if (wDef) {
        state.shards += wDef.bonus;
        state.score += wDef.bonus * 8 + state.hp * 20;
        addPopup(0, -GEO.R_CORE - 16, 'WAVE CLEAR +' + wDef.bonus + ' ✦', '#67e8f9', 1.2);
        addShockwave(0, 0, 96, '#22d3ee', 2.5, 0.5);
      }
      updateBestRecord();

      if (!state.endless && state.wave >= WAVES.length) {
        triggerVictory();
        return;
      }

      state.intermissionTimer = INTERMISSION_SECONDS;
      state.autoWaveCountdown = true;
      showToast('WAVE ' + state.wave + ' CLEARED', '+' + (wDef ? wDef.bonus : 30) + ' STAR-SHARDS', 1.7, false);
    }

    // Update VFX lifetimes
    for (var l = state.lightningArcs.length - 1; l >= 0; l--) {
      state.lightningArcs[l].life -= dt;
      if (state.lightningArcs[l].life <= 0) state.lightningArcs.splice(l, 1);
    }
    for (var f = state.frostWaves.length - 1; f >= 0; f--) {
      var fw = state.frostWaves[f];
      fw.life -= dt;
      fw.r = fw.maxR * (1 - Math.max(0, fw.life / fw.maxLife));
      if (fw.life <= 0) state.frostWaves.splice(f, 1);
    }
    for (var sb = state.solarBeams.length - 1; sb >= 0; sb--) {
      state.solarBeams[sb].life -= dt;
      if (state.solarBeams[sb].life <= 0) state.solarBeams.splice(sb, 1);
    }
    for (var sw = state.shockwaves.length - 1; sw >= 0; sw--) {
      var waveObj = state.shockwaves[sw];
      waveObj.life -= dt;
      waveObj.r = waveObj.maxR * (1 - Math.max(0, waveObj.life / waveObj.maxLife));
      if (waveObj.life <= 0) state.shockwaves.splice(sw, 1);
    }
    for (var pt = state.particles.length - 1; pt >= 0; pt--) {
      var part = state.particles[pt];
      part.life -= dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.vx *= Math.pow(0.18, dt);
      part.vy *= Math.pow(0.18, dt);
      if (part.life <= 0) state.particles.splice(pt, 1);
    }
    for (var pp = state.popups.length - 1; pp >= 0; pp--) {
      var pop = state.popups[pp];
      pop.life -= rawDt;
      pop.y += pop.vy * rawDt;
      if (pop.life <= 0) state.popups.splice(pp, 1);
    }

    if (state.shakeMag > 0) {
      state.shakeMag = Math.max(0, state.shakeMag - rawDt * 28);
    }
    if (state.coreFlash > 0) {
      state.coreFlash = Math.max(0, state.coreFlash - rawDt * 3.2);
    }
  }

  function triggerVictory() {
    state.mode = 'victory';
    updateBestRecord();
    AudioEngine.playVictory();
    dom.endCard.classList.add('victory');
    dom.endBadge.textContent = 'SECTOR SECURED';
    dom.endTitle.textContent = 'STARFORGE VICTORIOUS';
    dom.endSubtitle.textContent = 'All 15 void waves repelled! Continue into Endless Mode to test your orbital defense.';
    dom.endWave.textContent = '15 / 15';
    dom.endScore.textContent = state.score.toLocaleString();
    dom.endBest.textContent = 'W' + bestRecord.bestWave + ' · ' + bestRecord.highScore.toLocaleString();
    dom.endKills.textContent = state.kills.toLocaleString();
    dom.btnEndless.classList.remove('hidden');
    dom.endModal.classList.remove('hidden');
    syncUI();
  }

  function triggerGameOver() {
    state.mode = 'gameover';
    updateBestRecord();
    AudioEngine.playGameOver();
    dom.endCard.classList.remove('victory');
    dom.endBadge.textContent = 'DEFENSE FAILED';
    dom.endTitle.textContent = 'STAR CORE BREACHED';
    dom.endSubtitle.textContent = 'The void armada overwhelmed your orbital rings on Wave ' + Math.max(1, state.wave) + '.';
    dom.endWave.textContent = String(state.wave);
    dom.endScore.textContent = state.score.toLocaleString();
    dom.endBest.textContent = 'W' + bestRecord.bestWave + ' · ' + bestRecord.highScore.toLocaleString();
    dom.endKills.textContent = state.kills.toLocaleString();
    dom.btnEndless.classList.add('hidden');
    dom.endModal.classList.remove('hidden');
    syncUI();
  }

  function enterEndlessMode() {
    state.mode = 'playing';
    state.endless = true;
    state.intermissionTimer = 6;
    state.autoWaveCountdown = true;
    dom.endModal.classList.add('hidden');
    AudioEngine.playWaveStart();
    showToast('ENDLESS PROTOCOL ENGAGED', 'SURVIVE AS LONG AS POSSIBLE', 2.2, false);
    syncUI();
  }

  /* ==========================================================================
     10. HUD & BOTTOM DOCK SYNCHRONIZATION
     ========================================================================== */

  function syncUI() {
    dom.hudHp.textContent = state.hp + '/' + state.maxHp;
    dom.statHp.classList.remove('hp-warn', 'hp-crit');
    if (state.hp <= 6) dom.statHp.classList.add('hp-crit');
    else if (state.hp <= 12) dom.statHp.classList.add('hp-warn');

    dom.hudShards.textContent = String(state.shards);
    dom.hudScore.textContent = state.score.toLocaleString();
    dom.hudBest.textContent = 'W' + bestRecord.bestWave + ' · ' + bestRecord.highScore.toLocaleString();

    if (state.tutorialStep > 0) {
      dom.hudWaveNum.textContent = 'WAVE 0';
      dom.hudWaveName.textContent = 'INTERACTIVE TUTORIAL';
    } else if (state.wave === 0) {
      dom.hudWaveNum.textContent = state.tutorialPostTimer > 0 ? 'WAVE 1' : 'STANDBY';
      dom.hudWaveName.textContent = state.tutorialPostTimer > 0 ? 'INCOMING' : 'DEPLOY DEFENSES';
    } else {
      dom.hudWaveNum.textContent = state.endless
        ? ('ENDLESS W' + state.wave)
        : ('WAVE ' + state.wave + ' / ' + WAVES.length);
      dom.hudWaveName.textContent = state.currentWaveDef ? state.currentWaveDef.name : '';
    }

    // Boss HP Bar
    var activeBoss = null;
    for (var i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].isBoss && state.enemies[i].hp > 0) {
        activeBoss = state.enemies[i];
        break;
      }
    }
    if (activeBoss) {
      dom.bossBarWrap.classList.remove('hidden');
      dom.bossName.textContent = activeBoss.name;
      var pct = Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100));
      dom.bossBarFill.style.width = pct.toFixed(1) + '%';
      dom.bossHpText.textContent = Math.ceil(activeBoss.hp);
    } else {
      dom.bossBarWrap.classList.add('hidden');
    }

    // Top Buttons
    dom.btnSpeed.textContent = state.speedMult + '×';
    dom.btnSpeed.classList.toggle('active', state.speedMult > 1);
    dom.btnPause.textContent = state.paused ? '▶' : '⏸';
    dom.btnPause.classList.toggle('active', state.paused);
    dom.btnMute.textContent = AudioEngine.isMuted() ? '🔇' : '🔊';

    // Tutorial Banner & Highlight Pulses
    dom.btnRotCCW.classList.remove('tut-pulse');
    dom.btnRotCW.classList.remove('tut-pulse');
    dom.btnUpgrade.classList.remove('tut-pulse');
    dom.turretCards.pulse.classList.remove('tut-pulse');

    if (state.tutorialStep > 0) {
      dom.tutorialBanner.classList.remove('hidden');
      dom.tutorialStepTag.textContent = 'STEP ' + state.tutorialStep + ' / 3';
      if (state.tutorialStep === 1) {
        dom.tutorialText.textContent = 'Click the pulsing Inner Ring Socket and build a PULSE TURRET (costs 50 Star-Shards).';
      } else if (state.tutorialStep === 2) {
        dom.tutorialText.textContent = 'A Void Scout is approaching on the opposite lane! Press Q / E (or drag the glowing Ring Handle) to ROTATE your Inner Ring and swing your turret to intercept it!';
        dom.btnRotCCW.classList.add('tut-pulse');
        dom.btnRotCW.classList.add('tut-pulse');
      } else if (state.tutorialStep === 3) {
        dom.tutorialText.textContent = 'Click your Pulse Turret and hit UPGRADE to boost its firepower!';
      }
    } else {
      dom.tutorialBanner.classList.add('hidden');
    }

    // Context-sensitive Bottom Dock
    var sel = getSocketById(state.selectedSocketId);
    if (!sel) {
      dom.dockIdle.classList.remove('hidden');
      dom.dockBuild.classList.add('hidden');
      dom.dockUpgrade.classList.add('hidden');
    } else if (!sel.turret) {
      dom.dockIdle.classList.add('hidden');
      dom.dockBuild.classList.remove('hidden');
      dom.dockUpgrade.classList.add('hidden');

      dom.buildSocketTag.textContent = sel.ring === 'inner' ? 'INNER RING' : 'OUTER BASTION';
      dom.buildSocketTag.classList.toggle('outer', sel.ring === 'outer');

      var types = ['pulse', 'tesla', 'cryo', 'solar'];
      for (var t = 0; t < types.length; t++) {
        var key = types[t];
        var card = dom.turretCards[key];
        var cost = TURRET_DEFS[key].cost;
        var tutLocked = (state.tutorialStep === 1 && (sel.id !== 'inner-0' || key !== 'pulse')) || state.tutorialStep >= 2;
        card.disabled = state.shards < cost || tutLocked;
      }
      if (state.tutorialStep === 1 && sel.id === 'inner-0') {
        dom.turretCards.pulse.classList.add('tut-pulse');
      }
    } else {
      dom.dockIdle.classList.add('hidden');
      dom.dockBuild.classList.add('hidden');
      dom.dockUpgrade.classList.remove('hidden');

      var tur = sel.turret;
      var def = TURRET_DEFS[tur.type];
      var stats = getTurretStats(tur.type, tur.tier);
      var upgCost = getUpgradeCost(tur.type, tur.tier);
      var refund = getSellValue(tur.type, tur.tier);
      var roman = tur.tier === 1 ? 'TIER I' : tur.tier === 2 ? 'TIER II' : 'TIER III (MAX)';

      dom.upgDot.className = 'tc-dot tc-' + tur.type;
      dom.upgName.textContent = def.name;
      dom.upgTier.textContent = roman;
      dom.upgRingTag.textContent = sel.ring === 'inner' ? 'INNER' : 'OUTER';
      dom.upgRingTag.classList.toggle('outer', sel.ring === 'outer');

      var extraStat = '';
      if (tur.type === 'tesla') extraStat = ' · CHAINS ' + stats.chains;
      else if (tur.type === 'cryo') extraStat = ' · SLOW ' + Math.round(stats.slowFactor * 100) + '%';
      else if (tur.type === 'solar') extraStat = ' · PIERCE';

      dom.upgStats.textContent = 'DMG ' + stats.damage + ' · ' + stats.fireRate.toFixed(1) + '/s · RNG ' + stats.range + extraStat;

      if (upgCost === null) {
        dom.btnUpgrade.disabled = true;
        dom.upgCostText.textContent = 'MAXED';
      } else {
        var blockUpg = state.tutorialStep === 1 || state.tutorialStep === 2;
        dom.btnUpgrade.disabled = state.shards < upgCost || blockUpg;
        dom.upgCostText.textContent = '✦ ' + upgCost;
        if (state.tutorialStep === 3 && !dom.btnUpgrade.disabled) {
          dom.btnUpgrade.classList.add('tut-pulse');
        }
      }

      dom.btnSell.disabled = state.tutorialStep > 0;
      dom.sellRefundText.textContent = '+' + refund + ' ✦';
    }

    // Wave Call Button
    var callReady = canCallNextWave();
    dom.btnCallWave.disabled = !callReady;
    dom.btnCallWave.classList.remove('bonus-ready');

    if (state.tutorialStep > 0) {
      dom.waveBtnTop.textContent = 'TUTORIAL';
      dom.waveBtnSub.textContent = 'STEP ' + state.tutorialStep + ' / 3';
    } else if (state.tutorialPostTimer > 0) {
      dom.waveBtnTop.textContent = 'WAVE 1';
      dom.waveBtnSub.textContent = 'IN ' + Math.ceil(state.tutorialPostTimer) + 's';
    } else if (callReady) {
      var bonus = getEarlyWaveBonus();
      if (state.wave === 0) {
        dom.waveBtnTop.textContent = 'START WAVE 1';
        dom.waveBtnSub.textContent = 'PRESS SPACE';
      } else if (bonus > 0) {
        dom.btnCallWave.classList.add('bonus-ready');
        dom.waveBtnTop.textContent = 'CALL WAVE ' + (state.wave + 1);
        var secs = state.intermissionTimer > 0 ? (' (' + Math.ceil(state.intermissionTimer) + 's)') : '';
        dom.waveBtnSub.textContent = '+' + bonus + ' ✦ BONUS' + secs;
      } else {
        dom.waveBtnTop.textContent = 'CALL WAVE ' + (state.wave + 1);
        dom.waveBtnSub.textContent = 'READY';
      }
    } else {
      var remaining = state.enemies.length + state.spawnQueue.length;
      dom.waveBtnTop.textContent = 'WAVE ' + state.wave;
      dom.waveBtnSub.textContent = remaining + ' HOSTILES';
    }
  }

  /* ==========================================================================
     11. RETINA CANVAS RENDERER
     ========================================================================== */

  function drawRoundedRectPath(x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawBackground() {
    ctx.save();
    // Deep-space radial gradient
    var grad = ctx.createRadialGradient(view.cx, view.cy, 20, view.cx, view.cy, Math.max(view.w, view.h) * 0.72);
    grad.addColorStop(0, '#0d1b36');
    grad.addColorStop(0.45, '#070d1c');
    grad.addColorStop(1, '#04070f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, view.w, view.h);

    // Subtle twinkling stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var twinkle = 0.55 + 0.45 * Math.sin(state.time * s.speed + s.phase);
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.nx * view.w, s.ny * view.h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTacticalGridAndLanes(forecast) {
    // Faint polar radar rings
    ctx.save();
    var radarRadii = [78, 164, 280, GEO.R_SPAWN];
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);
    for (var r = 0; r < radarRadii.length; r++) {
      ctx.beginPath();
      ctx.arc(0, 0, radarRadii[r], 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Active enemy counts per lane for danger glow
    var activeLaneCounts = [0, 0, 0, 0, 0, 0];
    for (var e = 0; e < state.enemies.length; e++) {
      activeLaneCounts[state.enemies[e].lane]++;
    }

    // 6 Glowing Radial Star-Lanes
    for (var lane = 0; lane < GEO.LANE_COUNT; lane++) {
      var angle = getLaneAngle(lane);
      var cos = Math.cos(angle);
      var sin = Math.sin(angle);
      var hasThreat = activeLaneCounts[lane] > 0 || !!forecast[lane];
      var hasBoss = forecast[lane] && forecast[lane].boss;

      var x1 = cos * GEO.R_CORE;
      var y1 = sin * GEO.R_CORE;
      var x2 = cos * GEO.R_SPAWN;
      var y2 = sin * GEO.R_SPAWN;

      // Wide glowing star-lane corridor
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = hasBoss
        ? 'rgba(244, 63, 94, 0.22)'
        : hasThreat
          ? 'rgba(251, 113, 133, 0.14)'
          : 'rgba(34, 211, 238, 0.10)';
      ctx.lineWidth = 14;
      ctx.stroke();

      // Sharp central energy rail
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = hasBoss
        ? 'rgba(251, 113, 133, 0.65)'
        : hasThreat
          ? 'rgba(251, 146, 60, 0.44)'
          : 'rgba(56, 189, 248, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Animated inward-flowing directional chevrons
      var flowPhase = (state.time * 42) % 44;
      ctx.strokeStyle = hasThreat ? 'rgba(253, 186, 116, 0.45)' : 'rgba(103, 232, 249, 0.24)';
      ctx.lineWidth = 1.5;
      for (var d = GEO.R_SPAWN - 20 - flowPhase; d > GEO.R_CORE + 26; d -= 44) {
        ctx.save();
        ctx.translate(cos * d, sin * d);
        ctx.rotate(angle + Math.PI); // Point inward toward Star Core
        ctx.beginPath();
        ctx.moveTo(-5, -4.5);
        ctx.lineTo(2, 0);
        ctx.lineTo(-5, 4.5);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Void Warp Portal at outer lane tip
      ctx.save();
      ctx.translate(x2, y2);
      var pSpin = state.time * (hasThreat ? 1.8 : 0.7) * (lane % 2 === 0 ? 1 : -1);
      ctx.rotate(pSpin);
      ctx.strokeStyle = hasBoss ? '#f43f5e' : hasThreat ? '#fb923c' : 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = hasThreat ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, hasThreat ? 14 : 11, 0, Math.PI * 1.4);
      ctx.stroke();

      ctx.fillStyle = hasBoss ? 'rgba(244, 63, 94, 0.35)' : hasThreat ? 'rgba(251, 113, 133, 0.25)' : 'rgba(14, 116, 144, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, hasThreat ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Incoming threat forecast badge outside portal
      if (forecast[lane]) {
        var pulse = 0.75 + 0.25 * Math.sin(state.time * 6 + lane);
        var bx = cos * (GEO.R_SPAWN + 22);
        var by = sin * (GEO.R_SPAWN + 22);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = forecast[lane].boss ? 'rgba(159, 18, 57, 0.92)' : 'rgba(124, 45, 18, 0.86)';
        ctx.strokeStyle = forecast[lane].boss ? '#fb7185' : '#fdba74';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = '700 9.5px "SF Mono", Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(forecast[lane].boss ? 'BOSS' : String(forecast[lane].count), bx, by + 0.5);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawOrbitalRings() {
    // 1. Fixed Outer Bastion Ring (R_OUTER)
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_OUTER, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_OUTER, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Rotatable Inner Orbital Ring (R_INNER)
    ctx.save();
    var rotating = input.draggingRing || Math.abs(state.innerVel) > 0.08;
    var tutRingHighlight = state.tutorialStep === 2;

    // Outer cyan bloom
    ctx.strokeStyle = tutRingHighlight
      ? 'rgba(34, 211, 238, 0.34)'
      : rotating
        ? 'rgba(34, 211, 238, 0.28)'
        : 'rgba(34, 211, 238, 0.16)';
    ctx.lineWidth = tutRingHighlight ? 18 : 13;
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_INNER, 0, Math.PI * 2);
    ctx.stroke();

    // Main double-rail glowing metallic track
    ctx.strokeStyle = rotating || tutRingHighlight ? '#67e8f9' : 'rgba(34, 211, 238, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_INNER + 4.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(59, 130, 246, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_INNER - 4.5, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating structural ticks around Inner Ring
    ctx.save();
    ctx.rotate(state.innerAngle);
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.55)';
    ctx.lineWidth = 1.5;
    for (var k = 0; k < 24; k++) {
      var a = (k / 24) * Math.PI * 2;
      var c = Math.cos(a);
      var s = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(c * (GEO.R_INNER - 4), s * (GEO.R_INNER - 4));
      ctx.lineTo(c * (GEO.R_INNER + 4), s * (GEO.R_INNER + 4));
      ctx.stroke();
    }
    ctx.restore();

    // 3 Glowing Ring Handles (for intuitive mouse drag!)
    var handles = getRingHandlePositions(state.innerAngle);
    for (var h = 0; h < handles.length; h++) {
      var hp = handles[h];
      var hi = input.draggingRing || state.hoveringRingHandle || tutRingHighlight;
      var hPulse = tutRingHighlight ? (0.85 + 0.25 * Math.sin(state.time * 7)) : 1;

      ctx.save();
      ctx.translate(hp.x, hp.y);
      ctx.rotate(hp.angle + Math.PI / 2);

      // Handle glow pod
      if (hi) {
        ctx.fillStyle = tutRingHighlight ? 'rgba(34, 211, 238, 0.35)' : 'rgba(34, 211, 238, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, 16 * hPulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = hi ? '#0e7490' : '#0c2745';
      ctx.strokeStyle = hi ? '#a5f3fc' : '#22d3ee';
      ctx.lineWidth = hi ? 2.2 : 1.6;
      drawRoundedRectPath(-14, -7.5, 28, 15, 7);
      ctx.fill();
      ctx.stroke();

      // Grip chevron arrows (◂ ▸)
      ctx.fillStyle = hi ? '#ffffff' : '#67e8f9';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(-4.5, -3.5);
      ctx.lineTo(-4.5, 3.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(4.5, -3.5);
      ctx.lineTo(4.5, 3.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tutorial Step 2 animated curved guide arrows around the ring
    if (tutRingHighlight) {
      var arcPulse = 0.65 + 0.35 * Math.sin(state.time * 5.5);
      ctx.save();
      ctx.globalAlpha = arcPulse;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, GEO.R_INNER + 25, state.innerAngle - 0.55, state.innerAngle + 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, GEO.R_INNER + 25, state.innerAngle + Math.PI - 0.55, state.innerAngle + Math.PI + 0.55);
      ctx.stroke();
      ctx.setLineDash([]);

      // Floating callout near top handle
      var labelHandle = handles[2]; // top-ish handle
      ctx.fillStyle = 'rgba(6, 17, 36, 0.92)';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.4;
      drawRoundedRectPath(labelHandle.x - 62, labelHandle.y - 34, 124, 21, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a5f3fc';
      ctx.font = '800 10px "SF Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DRAG RING or Q / E', labelHandle.x, labelHandle.y - 23.5);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawStarCore() {
    ctx.save();
    var hpRatio = state.hp / state.maxHp;
    var coreHue = hpRatio > 0.55 ? '#22d3ee' : hpRatio > 0.28 ? '#f59e0b' : '#f43f5e';
    var coreGlow = hpRatio > 0.55 ? 'rgba(34, 211, 238, 0.45)' : hpRatio > 0.28 ? 'rgba(245, 158, 11, 0.48)' : 'rgba(244, 63, 94, 0.55)';
    var pulse = 1 + 0.05 * Math.sin(state.time * 4.2);

    // Outer plasma aura
    var aura = ctx.createRadialGradient(0, 0, 8, 0, 0, GEO.R_CORE * 1.85);
    aura.addColorStop(0, state.coreFlash > 0.1 ? 'rgba(244, 63, 94, 0.7)' : coreGlow);
    aura.addColorStop(0.55, 'rgba(14, 116, 144, 0.14)');
    aura.addColorStop(1, 'rgba(6, 10, 20, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_CORE * 1.85, 0, Math.PI * 2);
    ctx.fill();

    // Core dark housing
    ctx.fillStyle = '#071226';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_CORE, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating outer containment arcs
    ctx.save();
    ctx.rotate(state.time * 0.65);
    ctx.strokeStyle = coreHue;
    ctx.lineWidth = 2.6;
    for (var i = 0; i < 3; i++) {
      var a0 = i * ((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(0, 0, GEO.R_CORE - 5, a0, a0 + 1.15);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating inner hex frame
    ctx.save();
    ctx.rotate(-state.time * 1.05);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var v = 0; v < 6; v++) {
      var va = (v / 6) * Math.PI * 2;
      var vx = Math.cos(va) * 21;
      var vy = Math.sin(va) * 21;
      if (v === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Luminous plasma star heart
    var heart = ctx.createRadialGradient(0, 0, 2, 0, 0, 17 * pulse);
    heart.addColorStop(0, '#ffffff');
    heart.addColorStop(0.45, state.coreFlash > 0.15 ? '#fda4af' : coreHue);
    heart.addColorStop(1, 'rgba(14, 116, 144, 0)');
    ctx.fillStyle = heart;
    ctx.beginPath();
    ctx.arc(0, 0, 17 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Core Integrity radial meter arc around perimeter
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, GEO.R_CORE + 4.5, 0, Math.PI * 2);
    ctx.stroke();

    if (hpRatio > 0) {
      ctx.strokeStyle = coreHue;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, GEO.R_CORE + 4.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
      ctx.stroke();
    }

    // Center HP digits
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "SF Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(state.hp), 0, 0.5);

    ctx.restore();
  }

  function drawSelectedRangePreview() {
    var sel = getSocketById(state.selectedSocketId);
    if (!sel) return;
    var pos = getSocketPosition(sel);
    var range = sel.turret ? getTurretStats(sel.turret.type, sel.turret.tier).range : 168;
    var color = sel.turret ? TURRET_DEFS[sel.turret.type].color : '#22d3ee';

    ctx.save();
    // Draw firing range circle with subtle Core shadow wedge so occlusion is visually crystal clear!
    var distToCore = Math.hypot(pos.x, pos.y);
    var angleToCore = Math.atan2(-pos.y, -pos.x);
    var shadowHalf = distToCore > GEO.R_CORE_OCCLUDE
      ? Math.asin(GEO.R_CORE_OCCLUDE / distToCore)
      : 0;

    // Lit firing arc
    ctx.fillStyle = 'rgba(34, 211, 238, 0.065)';
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    if (range > distToCore - GEO.R_CORE_OCCLUDE && shadowHalf > 0) {
      ctx.moveTo(pos.x, pos.y);
      ctx.arc(pos.x, pos.y, range, angleToCore + shadowHalf, angleToCore + Math.PI * 2 - shadowHalf);
      ctx.closePath();
    } else {
      ctx.arc(pos.x, pos.y, range, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawTurretSprite(pos, tur) {
    var def = TURRET_DEFS[tur.type];
    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Tier upgrade halo rings
    if (tur.tier >= 2) {
      ctx.strokeStyle = def.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 17.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (tur.tier >= 3) {
      ctx.save();
      ctx.rotate(state.time * 1.4);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 20.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Armored base mount
    ctx.fillStyle = '#0c1830';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotate turret head
    ctx.rotate(tur.aimAngle);
    var kick = -tur.recoil * 3.5;

    if (tur.type === 'pulse') {
      // Cyan kinetic rail barrels
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 1.2;
      if (tur.tier === 1) {
        ctx.fillRect(2 + kick, -2.6, 15, 5.2);
        ctx.strokeRect(2 + kick, -2.6, 15, 5.2);
      } else if (tur.tier === 2) {
        ctx.fillRect(2 + kick, -5.5, 16, 3.6);
        ctx.fillRect(2 + kick, 1.9, 16, 3.6);
      } else {
        ctx.fillRect(2 + kick, -6.5, 16, 3);
        ctx.fillRect(4 + kick, -1.7, 17, 3.4);
        ctx.fillRect(2 + kick, 3.5, 16, 3);
      }
      // Turret cap
      ctx.fillStyle = '#102544';
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(1, 0, 3.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (tur.type === 'tesla') {
      // Violet arcing coil prongs
      var prongs = tur.tier + 1;
      ctx.strokeStyle = '#d8b4fe';
      ctx.lineWidth = 2;
      for (var p = 0; p < prongs; p++) {
        var pa = (p / prongs) * Math.PI * 2 + state.time * 2.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(pa) * 5, Math.sin(pa) * 5);
        ctx.lineTo(Math.cos(pa) * 13.5, Math.sin(pa) * 13.5);
        ctx.stroke();
      }
      // Glowing violet orb
      var tGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 9);
      tGrad.addColorStop(0, '#ffffff');
      tGrad.addColorStop(0.5, '#c084fc');
      tGrad.addColorStop(1, '#581c87');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 7.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (tur.type === 'cryo') {
      // Crystalline ice emitter star
      ctx.rotate(state.time * 0.9);
      var petals = tur.tier === 1 ? 4 : 6;
      ctx.fillStyle = '#bae6fd';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.4;
      for (var c = 0; c < petals; c++) {
        ctx.save();
        ctx.rotate((c / petals) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(13.5 + tur.recoil * 2, -2.5);
        ctx.lineTo(15.5 + tur.recoil * 2, 0);
        ctx.lineTo(13.5 + tur.recoil * 2, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (tur.type === 'solar') {
      // Gold piercing solar lance cannon
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(20 + kick, 0);
      ctx.lineTo(4 + kick, -6.5);
      ctx.lineTo(-7 + kick, -8.5);
      ctx.lineTo(-4 + kick, 0);
      ctx.lineTo(-7 + kick, 8.5);
      ctx.lineTo(4 + kick, 6.5);
      ctx.closePath();
      ctx.fill();

      // Inner blinding solar lens
      ctx.fillStyle = tur.chargeGlow > 0.2 ? '#ffffff' : '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(16 + kick, 0);
      ctx.lineTo(2 + kick, -2.6);
      ctx.lineTo(2 + kick, 2.6);
      ctx.closePath();
      ctx.fill();

      if (tur.tier >= 2) {
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-2, -10.5);
        ctx.lineTo(10, -7);
        ctx.moveTo(-2, 10.5);
        ctx.lineTo(10, 7);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Small crisp Tier pips below socket
    ctx.save();
    for (var pip = 0; pip < tur.tier; pip++) {
      var px = pos.x + (pip - (tur.tier - 1) * 0.5) * 6;
      var py = pos.y + 19;
      ctx.fillStyle = tur.tier === 3 ? '#fde68a' : def.color;
      ctx.beginPath();
      ctx.arc(px, py, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSocketsAndTurrets() {
    for (var i = 0; i < state.sockets.length; i++) {
      var sock = state.sockets[i];
      var pos = getSocketPosition(sock);
      var isSel = sock.id === state.selectedSocketId;
      var isHov = sock.id === state.hoveredSocketId;
      var isTutTarget = (state.tutorialStep === 1 && sock.id === 'inner-0') ||
                        (state.tutorialStep === 3 && sock.id === 'inner-0');

      // Tutorial pulsing beacon around target socket
      if (isTutTarget) {
        var bPhase = (state.time * 1.45) % 1;
        ctx.save();
        ctx.strokeStyle = state.tutorialStep === 3 ? '#fbbf24' : '#22d3ee';
        ctx.globalAlpha = 1 - bPhase;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 18 + bPhase * 26, 0, Math.PI * 2);
        ctx.stroke();

        // Floating canvas callout tag
        if (!isSel) {
          var tagText = state.tutorialStep === 1 ? 'CLICK SOCKET' : 'CLICK TO UPGRADE';
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(6, 17, 36, 0.92)';
          ctx.strokeStyle = state.tutorialStep === 3 ? '#fbbf24' : '#22d3ee';
          ctx.lineWidth = 1.5;
          drawRoundedRectPath(pos.x - 56, pos.y - 44, 112, 21, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = state.tutorialStep === 3 ? '#fde68a' : '#a5f3fc';
          ctx.font = '800 10px "SF Mono", Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tagText, pos.x, pos.y - 33.5);
        }
        ctx.restore();
      }

      if (!sock.turret) {
        // Empty Socket Pad
        ctx.save();
        ctx.translate(pos.x, pos.y);
        if (sock.ring === 'outer') {
          // Octagonal Bastion Socket
          ctx.fillStyle = isSel ? 'rgba(34, 211, 238, 0.24)' : isHov ? 'rgba(56, 189, 248, 0.16)' : 'rgba(12, 22, 42, 0.9)';
          ctx.strokeStyle = isSel ? '#67e8f9' : isHov ? '#38bdf8' : 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = isSel ? 2.4 : 1.6;
          ctx.beginPath();
          for (var o = 0; o < 8; o++) {
            var oa = (o / 8) * Math.PI * 2 + Math.PI / 8;
            var ox = Math.cos(oa) * 15;
            var oy = Math.sin(oa) * 15;
            if (o === 0) ctx.moveTo(ox, oy);
            else ctx.lineTo(ox, oy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Circular Inner Orbital Socket
          ctx.fillStyle = isSel || isTutTarget ? 'rgba(34, 211, 238, 0.28)' : isHov ? 'rgba(34, 211, 238, 0.18)' : 'rgba(9, 22, 46, 0.94)';
          ctx.strokeStyle = isSel || isTutTarget ? '#67e8f9' : isHov ? '#22d3ee' : 'rgba(34, 211, 238, 0.65)';
          ctx.lineWidth = isSel || isTutTarget ? 2.4 : 1.7;
          ctx.beginPath();
          ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Subtle '+' build glyph
        ctx.strokeStyle = isSel || isHov || isTutTarget ? '#a5f3fc' : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4.5, 0);
        ctx.lineTo(4.5, 0);
        ctx.moveTo(0, -4.5);
        ctx.lineTo(0, 4.5);
        ctx.stroke();
        ctx.restore();
      } else {
        drawTurretSprite(pos, sock.turret);
      }

      // Selection reticle
      if (isSel) {
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(state.time * 1.1);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2;
        for (var b = 0; b < 4; b++) {
          var ba = (b / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(0, 0, 23, ba - 0.28, ba + 0.28);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function drawEnemies() {
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      var pos = getEnemyWorldPos(e.lane, e.r);
      var inwardAngle = pos.angle + Math.PI;
      var chilled = e.slowTimer > 0;
      var fill = e.hitFlash > 0 ? '#ffffff' : (chilled ? '#7dd3fc' : e.color);
      var stroke = e.hitFlash > 0 ? '#ffffff' : (chilled ? '#e0f2fe' : e.accent);

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Subtle engine glow behind enemy
      ctx.fillStyle = chilled ? 'rgba(56, 189, 248, 0.22)' : 'rgba(244, 63, 94, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (e.type === 'scout') {
        ctx.rotate(inwardAngle);
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(e.radius + 3, 0);
        ctx.lineTo(-e.radius, -e.radius * 0.78);
        ctx.lineTo(-e.radius * 0.45, 0);
        ctx.lineTo(-e.radius, e.radius * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.type === 'swarm') {
        ctx.rotate(inwardAngle);
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(e.radius + 2, 0);
        ctx.lineTo(0, -e.radius * 0.85);
        ctx.lineTo(-e.radius, 0);
        ctx.lineTo(0, e.radius * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.type === 'cruiser') {
        ctx.rotate(inwardAngle);
        // Heavy armored hexagon hull
        ctx.fillStyle = '#1e1b18';
        ctx.strokeStyle = fill;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (var c = 0; c < 6; c++) {
          var ca = (c / 6) * Math.PI * 2;
          var cx = Math.cos(ca) * e.radius;
          var cy = Math.sin(ca) * e.radius * 0.88;
          if (c === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner armor core
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(e.radius * 0.55, 0);
        ctx.lineTo(-e.radius * 0.35, -e.radius * 0.45);
        ctx.lineTo(-e.radius * 0.35, e.radius * 0.45);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === 'splitter' || e.type === 'fragment') {
        ctx.rotate(e.spin);
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.8;
        var sides = e.type === 'splitter' ? 4 : 3;
        ctx.beginPath();
        for (var s = 0; s < sides; s++) {
          var sa = (s / sides) * Math.PI * 2;
          var sx = Math.cos(sa) * e.radius;
          var sy = Math.sin(sa) * e.radius;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (e.type === 'splitter') {
          // Orbiting unstable twin nuclei
          ctx.fillStyle = '#ecfdf5';
          ctx.beginPath();
          ctx.arc(-4.5, 0, 2.5, 0, Math.PI * 2);
          ctx.arc(4.5, 0, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.type === 'boss') {
        // Massive rotating Dreadnought fortress
        ctx.rotate(e.spin * 0.5);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        for (var seg = 0; seg < 4; seg++) {
          var ba = (seg / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius + 5, ba - 0.45, ba + 0.45);
          ctx.stroke();
        }

        ctx.rotate(-e.spin * 0.5 + inwardAngle);
        ctx.fillStyle = '#290a15';
        ctx.strokeStyle = fill;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (var b = 0; b < 8; b++) {
          var bAng = (b / 8) * Math.PI * 2;
          var br = b % 2 === 0 ? e.radius : e.radius * 0.78;
          var bx = Math.cos(bAng) * br;
          var by = Math.sin(bAng) * br;
          if (b === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing crimson core
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Frost crystal aura if slowed
      if (chilled) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Crisp mini HP bar (when damaged or for Cruisers/Bosses/Tutorial)
      if (e.hp < e.maxHp || e.isBoss || e.type === 'cruiser' || e.isTutorial) {
        var bw = e.isBoss ? 44 : Math.max(20, e.radius * 2);
        var bh = e.isBoss ? 5 : 3.5;
        var byOff = -e.radius - 10;
        var ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = 'rgba(6, 10, 20, 0.85)';
        ctx.fillRect(-bw * 0.5, byOff, bw, bh);
        ctx.fillStyle = e.isBoss ? '#f43f5e' : ratio > 0.5 ? '#34d399' : ratio > 0.25 ? '#fbbf24' : '#fb7185';
        ctx.fillRect(-bw * 0.5, byOff, bw * ratio, bh);
      }

      ctx.restore();
    }
  }

  function drawCombatVFX() {
    // 1. Expanding Cryo Frost Waves
    for (var f = 0; f < state.frostWaves.length; f++) {
      var fw = state.frostWaves[f];
      var alpha = Math.max(0, fw.life / fw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.3;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(fw.x, fw.y, fw.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(fw.x, fw.y, fw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Solar Lance Piercing Beams
    for (var sb = 0; sb < state.solarBeams.length; sb++) {
      var beam = state.solarBeams[sb];
      var ba = Math.max(0, beam.life / beam.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      // Wide golden bloom
      ctx.globalAlpha = ba * 0.42;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = beam.width * (0.7 + 0.6 * ba);
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Intense inner amber beam
      ctx.globalAlpha = ba * 0.88;
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = beam.width * 0.48 * ba;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Blinding white core filament
      ctx.globalAlpha = ba;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, beam.width * 0.2 * ba);
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Arc Tesla Chain Lightning
    for (var l = 0; l < state.lightningArcs.length; l++) {
      var arc = state.lightningArcs[l];
      var la = Math.max(0, arc.life / arc.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (var seg = 0; seg < arc.points.length - 1; seg++) {
        var p1 = arc.points[seg];
        var p2 = arc.points[seg + 1];
        var steps = 5;
        var dx = p2.x - p1.x;
        var dy = p2.y - p1.y;
        var len = Math.hypot(dx, dy) || 1;
        var nx = -dy / len;
        var ny = dx / len;

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        for (var k = 1; k < steps; k++) {
          var t = k / steps;
          var jitter = (Math.random() - 0.5) * 14;
          ctx.lineTo(p1.x + dx * t + nx * jitter, p1.y + dy * t + ny * jitter);
        }
        ctx.lineTo(p2.x, p2.y);

        ctx.globalAlpha = la * 0.55;
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.globalAlpha = la;
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Pulse Kinetic Bolts
    for (var p = 0; p < state.projectiles.length; p++) {
      var pr = state.projectiles[p];
      var ang = Math.atan2(pr.vy, pr.vx);
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = pr.tier >= 3 ? 3.5 : 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Shockwave rings
    for (var sw = 0; sw < state.shockwaves.length; sw++) {
      var s = state.shockwaves[sw];
      var sa = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = sa * 0.8;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * sa;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Explosion Particles
    for (var pt = 0; pt < state.particles.length; pt++) {
      var part = state.particles[pt];
      var pa = Math.max(0, part.life / part.maxLife);
      ctx.save();
      ctx.globalAlpha = pa;
      ctx.fillStyle = part.color;
      ctx.beginPath();
      ctx.arc(part.x, part.y, part.size * (0.4 + 0.6 * pa), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Floating Damage / Shard Popups
    for (var pp = 0; pp < state.popups.length; pp++) {
      var pop = state.popups[pp];
      var alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 ' + Math.round(11.5 * pop.scale) + 'px "SF Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(4, 7, 15, 0.85)';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function render() {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    drawBackground();

    var shakeX = state.shakeMag > 0.2 ? (Math.random() - 0.5) * state.shakeMag : 0;
    var shakeY = state.shakeMag > 0.2 ? (Math.random() - 0.5) * state.shakeMag : 0;

    ctx.save();
    ctx.translate(view.cx + shakeX, view.cy + shakeY);
    ctx.scale(view.scale, view.scale);

    var forecast = getUpcomingLaneForecast();
    drawTacticalGridAndLanes(forecast);
    drawSelectedRangePreview();
    drawOrbitalRings();
    drawStarCore();
    drawSocketsAndTurrets();
    drawEnemies();
    drawCombatVFX();

    ctx.restore();
  }

  /* ==========================================================================
     12. POINTER, DRAG & KEYBOARD INPUT HANDLING
     ========================================================================== */

  function hitTestRingHandle(wx, wy) {
    var handles = getRingHandlePositions(state.innerAngle);
    for (var i = 0; i < handles.length; i++) {
      var dx = wx - handles[i].x;
      var dy = wy - handles[i].y;
      if (dx * dx + dy * dy <= GEO.HANDLE_HIT_RADIUS * GEO.HANDLE_HIT_RADIUS) {
        return true;
      }
    }
    return false;
  }

  function hitTestSocket(wx, wy) {
    var best = null;
    var bestDistSq = GEO.SOCKET_HIT_RADIUS * GEO.SOCKET_HIT_RADIUS;
    for (var i = 0; i < state.sockets.length; i++) {
      var pos = getSocketPosition(state.sockets[i]);
      var dx = wx - pos.x;
      var dy = wy - pos.y;
      var dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        best = state.sockets[i];
      }
    }
    return best;
  }

  function isOnInnerRingTrack(wx, wy) {
    var dist = Math.hypot(wx, wy);
    return Math.abs(dist - GEO.R_INNER) <= 22;
  }

  canvas.addEventListener('pointerdown', function (ev) {
    AudioEngine.unlock();
    if (state.mode !== 'playing') return;

    var rect = canvas.getBoundingClientRect();
    var w = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);

    // Priority 1: Check Ring Handles (always drags!)
    if (hitTestRingHandle(w.x, w.y)) {
      input.draggingRing = true;
      input.dragPointerId = ev.pointerId;
      input.dragPrevAngle = Math.atan2(w.y, w.x);
      state.innerVel = 0;
      canvas.setPointerCapture(ev.pointerId);
      canvas.style.cursor = 'grabbing';
      return;
    }

    // Priority 2: Check Socket click
    var sock = hitTestSocket(w.x, w.y);
    if (sock) {
      input.pointerDownPos = { x: ev.clientX, y: ev.clientY, socketId: sock.id };
      return;
    }

    // Priority 3: Clicking/dragging anywhere on the Inner Ring track rotates it!
    if (isOnInnerRingTrack(w.x, w.y)) {
      input.draggingRing = true;
      input.dragPointerId = ev.pointerId;
      input.dragPrevAngle = Math.atan2(w.y, w.x);
      state.innerVel = 0;
      canvas.setPointerCapture(ev.pointerId);
      canvas.style.cursor = 'grabbing';
      return;
    }

    // Clicked open deep space -> deselect
    if (state.selectedSocketId !== null) {
      state.selectedSocketId = null;
      syncUI();
    }
  });

  canvas.addEventListener('pointermove', function (ev) {
    var rect = canvas.getBoundingClientRect();
    var w = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);

    if (input.draggingRing && ev.pointerId === input.dragPointerId) {
      var curAngle = Math.atan2(w.y, w.x);
      var delta = normalizeAngle(curAngle - input.dragPrevAngle);
      input.dragPrevAngle = curAngle;
      state.innerAngle = normalizeAngle(state.innerAngle + delta);
      state.innerVel = delta * 18;
      canvas.style.cursor = 'grabbing';
      return;
    }

    var onHandle = hitTestRingHandle(w.x, w.y);
    var sock = onHandle ? null : hitTestSocket(w.x, w.y);
    state.hoveringRingHandle = onHandle;
    state.hoveredSocketId = sock ? sock.id : null;

    if (onHandle || (!sock && isOnInnerRingTrack(w.x, w.y))) {
      canvas.style.cursor = 'grab';
    } else if (sock) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'default';
    }
  });

  function endPointer(ev) {
    if (input.draggingRing && ev.pointerId === input.dragPointerId) {
      input.draggingRing = false;
      input.dragPointerId = null;
      try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
      canvas.style.cursor = 'default';
      return;
    }

    if (input.pointerDownPos) {
      var sockId = input.pointerDownPos.socketId;
      input.pointerDownPos = null;
      if (state.tutorialStep === 1 && sockId !== 'inner-0') {
        AudioEngine.playClick();
        return;
      }
      if (state.tutorialStep === 3 && sockId !== 'inner-0') {
        AudioEngine.playClick();
        return;
      }
      state.selectedSocketId = sockId;
      AudioEngine.playClick();
      syncUI();
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  // Keyboard Controls
  window.addEventListener('keydown', function (ev) {
    if (ev.repeat && (ev.code === 'Space' || ev.code === 'KeyP' || ev.code === 'KeyM')) return;
    AudioEngine.unlock();
    input.keys[ev.code] = true;

    if (ev.code === 'KeyQ' || ev.code === 'ArrowLeft') {
      dom.btnRotCCW.classList.add('pressed');
    } else if (ev.code === 'KeyE' || ev.code === 'ArrowRight') {
      dom.btnRotCW.classList.add('pressed');
    } else if (ev.code === 'Digit1') {
      buildTurretOnSelected('pulse');
    } else if (ev.code === 'Digit2') {
      buildTurretOnSelected('tesla');
    } else if (ev.code === 'Digit3') {
      buildTurretOnSelected('cryo');
    } else if (ev.code === 'Digit4') {
      buildTurretOnSelected('solar');
    } else if (ev.code === 'KeyU') {
      upgradeSelectedTurret();
    } else if (ev.code === 'KeyS' || ev.code === 'Backspace' || ev.code === 'Delete') {
      sellSelectedTurret();
    } else if (ev.code === 'Space') {
      ev.preventDefault();
      launchNextWave(true);
    } else if (ev.code === 'KeyP') {
      state.paused = !state.paused;
      syncUI();
    } else if (ev.code === 'KeyM') {
      AudioEngine.toggleMute();
      syncUI();
    } else if (ev.code === 'Escape') {
      state.selectedSocketId = null;
      syncUI();
    }
  });

  window.addEventListener('keyup', function (ev) {
    input.keys[ev.code] = false;
    if (ev.code === 'KeyQ' || ev.code === 'ArrowLeft') {
      dom.btnRotCCW.classList.remove('pressed');
    } else if (ev.code === 'KeyE' || ev.code === 'ArrowRight') {
      dom.btnRotCW.classList.remove('pressed');
    }
  });

  window.addEventListener('blur', function () {
    input.keys = {};
    input.btnRotCCW = false;
    input.btnRotCW = false;
    input.draggingRing = false;
    dom.btnRotCCW.classList.remove('pressed');
    dom.btnRotCW.classList.remove('pressed');
  });

  /* ==========================================================================
     13. UI BUTTON WIRING
     ========================================================================== */

  function bindHoldButton(btn, flagName) {
    btn.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      AudioEngine.unlock();
      input[flagName] = true;
      btn.classList.add('pressed');
    });
    function release() {
      input[flagName] = false;
      btn.classList.remove('pressed');
    }
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
  }

  bindHoldButton(dom.btnRotCCW, 'btnRotCCW');
  bindHoldButton(dom.btnRotCW, 'btnRotCW');

  var cardKeys = ['pulse', 'tesla', 'cryo', 'solar'];
  for (var ck = 0; ck < cardKeys.length; ck++) {
    (function (type) {
      dom.turretCards[type].addEventListener('click', function () {
        AudioEngine.unlock();
        buildTurretOnSelected(type);
      });
    })(cardKeys[ck]);
  }

  dom.btnUpgrade.addEventListener('click', function () {
    AudioEngine.unlock();
    upgradeSelectedTurret();
  });

  dom.btnSell.addEventListener('click', function () {
    AudioEngine.unlock();
    sellSelectedTurret();
  });

  dom.btnCloseBuild.addEventListener('click', function () {
    state.selectedSocketId = null;
    syncUI();
  });
  dom.btnCloseUpg.addEventListener('click', function () {
    state.selectedSocketId = null;
    syncUI();
  });

  dom.btnCallWave.addEventListener('click', function () {
    AudioEngine.unlock();
    launchNextWave(true);
  });

  dom.btnSpeed.addEventListener('click', function () {
    AudioEngine.unlock();
    state.speedMult = state.speedMult === 1 ? 2 : 1;
    AudioEngine.playClick();
    syncUI();
  });

  dom.btnPause.addEventListener('click', function () {
    AudioEngine.unlock();
    state.paused = !state.paused;
    AudioEngine.playClick();
    syncUI();
  });

  dom.btnMute.addEventListener('click', function () {
    AudioEngine.toggleMute();
    syncUI();
  });

  dom.btnTutorial.addEventListener('click', function () {
    AudioEngine.unlock();
    AudioEngine.playClick();
    resetGame(true);
  });

  dom.btnSkipTutorial.addEventListener('click', function () {
    AudioEngine.unlock();
    skipTutorial();
  });

  dom.btnRestart.addEventListener('click', function () {
    AudioEngine.unlock();
    AudioEngine.playClick();
    resetGame(false);
    showToast('STATION RESET', 'DEPLOY DEFENSES FOR WAVE 1', 1.6, false);
  });

  dom.btnEndless.addEventListener('click', function () {
    AudioEngine.unlock();
    enterEndlessMode();
  });

  dom.btnPlayAgain.addEventListener('click', function () {
    AudioEngine.unlock();
    AudioEngine.playClick();
    resetGame(false);
  });

  /* ==========================================================================
     14. MAIN ANIMATION LOOP & BOOTSTRAP
     ========================================================================== */

  var lastFrameTime = 0;
  var uiSyncAccum = 0;

  function tick(ts) {
    if (!lastFrameTime) lastFrameTime = ts;
    var rawDt = Math.min(0.05, Math.max(0, (ts - lastFrameTime) / 1000));
    lastFrameTime = ts;

    updateSimulation(rawDt);
    render();

    // Refresh HUD readouts cleanly ~10x/sec (for countdown timers, boss bar, affordability)
    uiSyncAccum += rawDt;
    if (uiSyncAccum >= 0.1) {
      uiSyncAccum = 0;
      syncUI();
    }

    window.requestAnimationFrame(tick);
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  resetGame(!isTutorialDone());
  window.requestAnimationFrame(tick);
})(typeof window !== 'undefined' ? window : globalThis);
