/* VECTOR RALLY — Top-Down Neon Drift Racing & Grand Prix
 * Pure simulation core (VectorRallyCore) + Canvas 2D renderer + Web Audio synth + UI controller.
 * Zero external dependencies, zero modules, zero network calls.
 */
(function (root) {
  'use strict';

  var TWO_PI = Math.PI * 2;
  var HALF_PI = Math.PI * 0.5;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= TWO_PI;
    while (a < -Math.PI) a += TWO_PI;
    return a;
  }

  function wrapDist(d, totalLen) {
    var half = totalLen * 0.5;
    while (d > half) d -= totalLen;
    while (d < -half) d += totalLen;
    return d;
  }

  function wrapS(s, totalLen) {
    var r = s % totalLen;
    return r < 0 ? r + totalLen : r;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function formatTime(sec) {
    if (sec === null || sec === undefined || !isFinite(sec) || sec < 0) {
      return '--:--.--';
    }
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    var cs = Math.floor((sec - Math.floor(sec)) * 100);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + '.' + (cs < 10 ? '0' : '') + cs;
  }

  function formatDelta(d) {
    if (!isFinite(d)) return '0.00s';
    var sign = d <= 0 ? '-' : '+';
    return sign + Math.abs(d).toFixed(2) + 's';
  }

  function ordinal(n) {
    if (n === 1) return '1ST';
    if (n === 2) return '2ND';
    if (n === 3) return '3RD';
    return n + 'TH';
  }

  // ---------------------------------------------------------------------------
  // Physics constants
  // ---------------------------------------------------------------------------
  var PHYSICS = {
    maxSpeed: 540,
    accel: 760,
    lowEndBonus: 260,
    brakeDecel: 960,
    reverseMax: -220,
    coastDrag: 230,
    offroadMaxFactor: 0.62,
    offroadDrag: 540,
    baseLatGrip: 9.8,
    driftLatGrip: 2.15,
    driftSpeedFactor: 0.96,
    steerRate: 2.75,
    driftBaseTurn: 1.52,
    driftInMult: 1.36,
    driftNeutralMult: 0.60,
    driftOutMult: 0.14,
    driftMinSpeed: 145,
    driftChargeRates: { inTurn: 1.30, neutral: 0.94, outTurn: 0.56 },
    tierThresholds: [0.42, 1.12, 1.98],
    tierBoosts: [
      null,
      { tier: 1, name: 'BLUE', power: 150, impulse: 80, duration: 0.68, color: '#38bdf8' },
      { tier: 2, name: 'AMBER', power: 225, impulse: 120, duration: 1.08, color: '#fbbf24' },
      { tier: 3, name: 'LIME', power: 300, impulse: 160, duration: 1.50, color: '#a3e635' }
    ],
    padBoost: { power: 240, impulse: 120, duration: 0.90, color: '#22d3ee' },
    padCooldown: 0.65,
    carRadius: 18,
    wallExtra: 92,
    checkpointCount: 4,
    speedToKmh: 0.37
  };

  // ---------------------------------------------------------------------------
  // 6 Handcrafted Circuits (ordered CCW visually in +Y-down coordinates,
  // start/finish straight at point 0 moving along +X).
  // ---------------------------------------------------------------------------
  var TRACK_DEFS = [
    {
      id: 'coastal-loop',
      name: 'Coastal Loop',
      tagline: 'Seaside cyan chicane & fast bays',
      difficulty: 'EASY',
      laps: 3,
      trackWidth: 210,
      grip: 1.0,
      parLap: 12.2,
      seed: 101,
      theme: 'coastal',
      palette: {
        bg: '#0d3f54',
        bgAlt: '#13576f',
        contour: 'rgba(103, 232, 249, 0.14)',
        shoulder: '#c9b48d',
        shoulderEdge: '#9e8863',
        asphalt: '#222b38',
        asphaltLight: '#2c3747',
        groove: 'rgba(10, 14, 22, 0.32)',
        curbA: '#22d3ee',
        curbB: '#f8fafc',
        rail: '#67e8f9',
        railPost: '#0c2330',
        line: '#22d3ee',
        accent: '#22d3ee',
        accent2: '#fde047'
      },
      controlPoints: [
        [0, 620],
        [680, 620],
        [1200, 480],
        [1360, 40],
        [1160, -400],
        [700, -580],
        [260, -320],
        [-140, -600],
        [-680, -680],
        [-1200, -460],
        [-1340, 20],
        [-1140, 470],
        [-620, 620]
      ],
      boostPads: [
        { t: 0.08, lane: 0.0 },
        { t: 0.56, lane: -0.18 },
        { t: 0.87, lane: 0.12 }
      ]
    },
    {
      id: 'red-canyon',
      name: 'Red Canyon',
      tagline: 'Terracotta mesas & sweeping S-curves',
      difficulty: 'MEDIUM',
      laps: 3,
      trackWidth: 196,
      grip: 0.96,
      parLap: 18.8,
      seed: 202,
      theme: 'canyon',
      palette: {
        bg: '#6d3121',
        bgAlt: '#8c3f28',
        contour: 'rgba(253, 186, 116, 0.15)',
        shoulder: '#b96942',
        shoulderEdge: '#7d3f24',
        asphalt: '#2b2424',
        asphaltLight: '#382f2d',
        groove: 'rgba(18, 10, 10, 0.34)',
        curbA: '#fbbf24',
        curbB: '#ef4444',
        rail: '#fb923c',
        railPost: '#3b1810',
        line: '#fbbf24',
        accent: '#fb923c',
        accent2: '#fbbf24'
      },
      controlPoints: [
        [0, 820],
        [740, 820],
        [1360, 560],
        [1520, 40],
        [1180, -340],
        [680, -240],
        [440, -640],
        [880, -1040],
        [360, -1320],
        [-360, -1180],
        [-880, -820],
        [-560, -300],
        [-1120, -120],
        [-1480, 220],
        [-1320, 680],
        [-680, 820]
      ],
      boostPads: [
        { t: 0.06, lane: 0.0 },
        { t: 0.44, lane: 0.15 },
        { t: 0.72, lane: -0.15 }
      ]
    },
    {
      id: 'cyber-dock',
      name: 'Cyber Dock',
      tagline: 'Electric lime harbor & tight hairpins',
      difficulty: 'MEDIUM',
      laps: 3,
      trackWidth: 186,
      grip: 0.98,
      parLap: 22.0,
      seed: 303,
      theme: 'dock',
      palette: {
        bg: '#161b33',
        bgAlt: '#1e2547',
        contour: 'rgba(163, 230, 53, 0.12)',
        shoulder: '#2d3550',
        shoulderEdge: '#1a2033',
        asphalt: '#1b1f29',
        asphaltLight: '#252b38',
        groove: 'rgba(5, 7, 12, 0.42)',
        curbA: '#a3e635',
        curbB: '#1e293b',
        rail: '#a3e635',
        railPost: '#111626',
        line: '#a3e635',
        accent: '#a3e635',
        accent2: '#818cf8'
      },
      controlPoints: [
        [0, 860],
        [780, 860],
        [1440, 700],
        [1580, 140],
        [1260, -300],
        [600, -140],
        [340, -560],
        [980, -780],
        [1320, -1160],
        [720, -1400],
        [-100, -1280],
        [-720, -980],
        [-380, -480],
        [-1020, -260],
        [-1520, -440],
        [-1660, 180],
        [-1300, 740],
        [-660, 860]
      ],
      boostPads: [
        { t: 0.05, lane: 0.0 },
        { t: 0.49, lane: 0.1 },
        { t: 0.89, lane: -0.1 }
      ]
    },
    {
      id: 'glacier-pass',
      name: 'Glacier Pass',
      tagline: 'Slick low-grip alpine ice bends',
      difficulty: 'HARD',
      laps: 3,
      trackWidth: 204,
      grip: 0.74,
      parLap: 14.5,
      seed: 404,
      theme: 'glacier',
      palette: {
        bg: '#1c3b57',
        bgAlt: '#2b5578',
        contour: 'rgba(224, 242, 254, 0.22)',
        shoulder: '#b8d7eb',
        shoulderEdge: '#7ea9c9',
        asphalt: '#2c3d52',
        asphaltLight: '#3b5069',
        groove: 'rgba(186, 230, 253, 0.16)',
        curbA: '#7dd3fc',
        curbB: '#f8fafc',
        rail: '#bae6fd',
        railPost: '#163047',
        line: '#bae6fd',
        accent: '#7dd3fc',
        accent2: '#f0f9ff'
      },
      controlPoints: [
        [0, 720],
        [780, 720],
        [1420, 520],
        [1580, -40],
        [1240, -560],
        [640, -400],
        [240, -900],
        [-460, -1040],
        [-1060, -800],
        [-1440, -340],
        [-1320, 260],
        [-880, 580],
        [-480, 720]
      ],
      boostPads: [
        { t: 0.08, lane: -0.12 },
        { t: 0.42, lane: 0.18 },
        { t: 0.90, lane: 0.0 }
      ]
    },
    {
      id: 'caldera-ring',
      name: 'Caldera Ring',
      tagline: 'Blistering coral volcano oval & kink',
      difficulty: 'MEDIUM',
      laps: 3,
      trackWidth: 212,
      grip: 1.02,
      parLap: 14.6,
      seed: 505,
      theme: 'caldera',
      palette: {
        bg: '#2b181d',
        bgAlt: '#442024',
        contour: 'rgba(251, 146, 60, 0.18)',
        shoulder: '#5d3028',
        shoulderEdge: '#3b1b18',
        asphalt: '#1e1c21',
        asphaltLight: '#2b262d',
        groove: 'rgba(8, 6, 9, 0.4)',
        curbA: '#ff5c7c',
        curbB: '#fbbf24',
        rail: '#fb7185',
        railPost: '#291016',
        line: '#fbbf24',
        accent: '#ff6b6b',
        accent2: '#fbbf24'
      },
      controlPoints: [
        [0, 740],
        [800, 740],
        [1420, 500],
        [1620, -80],
        [1380, -660],
        [780, -900],
        [180, -800],
        [-180, -480],
        [-580, -860],
        [-1200, -760],
        [-1560, -200],
        [-1380, 460],
        [-760, 740]
      ],
      boostPads: [
        { t: 0.07, lane: 0.0 },
        { t: 0.28, lane: -0.2 },
        { t: 0.62, lane: 0.16 },
        { t: 0.88, lane: -0.1 }
      ]
    },
    {
      id: 'zenith-gp',
      name: 'Zenith GP',
      tagline: 'Championship hourglass double-apex',
      difficulty: 'PRO',
      laps: 3,
      trackWidth: 192,
      grip: 0.99,
      parLap: 16.0,
      seed: 606,
      theme: 'zenith',
      palette: {
        bg: '#1c1538',
        bgAlt: '#2a1f52',
        contour: 'rgba(192, 132, 252, 0.16)',
        shoulder: '#32295c',
        shoulderEdge: '#1d1638',
        asphalt: '#1c1b29',
        asphaltLight: '#28263b',
        groove: 'rgba(8, 6, 16, 0.42)',
        curbA: '#c084fc',
        curbB: '#a3e635',
        rail: '#c084fc',
        railPost: '#140f29',
        line: '#a3e635',
        accent: '#c084fc',
        accent2: '#a3e635'
      },
      controlPoints: [
        [0, 320],
        [600, 640],
        [1240, 660],
        [1600, 220],
        [1520, -400],
        [1020, -780],
        [420, -640],
        [120, -220],
        [-120, -220],
        [-420, -640],
        [-1020, -780],
        [-1520, -400],
        [-1600, 220],
        [-1240, 660],
        [-600, 640]
      ],
      boostPads: [
        { t: 0.09, lane: 0.0 },
        { t: 0.36, lane: -0.15 },
        { t: 0.64, lane: 0.15 },
        { t: 0.91, lane: 0.0 }
      ]
    }
  ];

  // ---------------------------------------------------------------------------
  // Centripetal Catmull-Rom closed spline builder & sampler
  // ---------------------------------------------------------------------------
  function catmullRomPoint(p0, p1, p2, p3, u) {
    var alpha = 0.5;
    function tj(ti, pa, pb) {
      var dx = pb[0] - pa[0];
      var dy = pb[1] - pa[1];
      var d = Math.pow(dx * dx + dy * dy, alpha * 0.5);
      return ti + (d < 1e-4 ? 1e-4 : d);
    }
    var t0 = 0;
    var t1 = tj(t0, p0, p1);
    var t2 = tj(t1, p1, p2);
    var t3 = tj(t2, p2, p3);
    var t = t1 + (t2 - t1) * u;

    function lerpP(pa, pb, ta, tb) {
      var denom = tb - ta;
      var w = denom > 1e-6 ? (t - ta) / denom : 0;
      return [pa[0] + (pb[0] - pa[0]) * w, pa[1] + (pb[1] - pa[1]) * w];
    }

    var a1 = lerpP(p0, p1, t0, t1);
    var a2 = lerpP(p1, p2, t1, t2);
    var a3 = lerpP(p2, p3, t2, t3);
    var b1 = lerpP(a1, a2, t0, t2);
    var b2 = lerpP(a2, a3, t1, t3);
    return lerpP(b1, b2, t1, t2);
  }

  function buildTrack(def) {
    var pts = def.controlPoints;
    var numCtrl = pts.length;
    var subSteps = 32;
    var dense = [];
    var i, j;

    for (i = 0; i < numCtrl; i++) {
      var p0 = pts[(i - 1 + numCtrl) % numCtrl];
      var p1 = pts[i];
      var p2 = pts[(i + 1) % numCtrl];
      var p3 = pts[(i + 2) % numCtrl];
      for (j = 0; j < subSteps; j++) {
        dense.push(catmullRomPoint(p0, p1, p2, p3, j / subSteps));
      }
    }

    // Cumulative arc length
    var cumLen = [0];
    var totalLength = 0;
    for (i = 1; i <= dense.length; i++) {
      var a = dense[i - 1];
      var b = dense[i % dense.length];
      totalLength += Math.hypot(b[0] - a[0], b[1] - a[1]);
      cumLen.push(totalLength);
    }

    // Resample evenly
    var sampleCount = 260;
    var ds = totalLength / sampleCount;
    var samples = [];
    var cursor = 0;
    for (i = 0; i < sampleCount; i++) {
      var target = i * ds;
      while (cursor < dense.length - 1 && cumLen[cursor + 1] < target) {
        cursor++;
      }
      var s0 = cumLen[cursor];
      var s1 = cumLen[cursor + 1];
      var frac = s1 > s0 ? (target - s0) / (s1 - s0) : 0;
      var pa = dense[cursor];
      var pb = dense[(cursor + 1) % dense.length];
      samples.push({
        x: pa[0] + (pb[0] - pa[0]) * frac,
        y: pa[1] + (pb[1] - pa[1]) * frac,
        s: target,
        tx: 1,
        ty: 0,
        nx: 0,
        ny: 1,
        kappa: 0
      });
    }

    // Verify signed area — we want start tangent near +X and consistent geometry
    var signedArea = 0;
    for (i = 0; i < sampleCount; i++) {
      var c0 = samples[i];
      var c1 = samples[(i + 1) % sampleCount];
      signedArea += c0.x * c1.y - c1.x * c0.y;
    }
    signedArea *= 0.5;

    // Tangents, normals, signed curvature
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (i = 0; i < sampleCount; i++) {
      var prev = samples[(i - 1 + sampleCount) % sampleCount];
      var next = samples[(i + 1) % sampleCount];
      var dx = next.x - prev.x;
      var dy = next.y - prev.y;
      var len = Math.hypot(dx, dy) || 1;
      samples[i].tx = dx / len;
      samples[i].ty = dy / len;
      samples[i].nx = -samples[i].ty;
      samples[i].ny = samples[i].tx;
      if (samples[i].x < minX) minX = samples[i].x;
      if (samples[i].x > maxX) maxX = samples[i].x;
      if (samples[i].y < minY) minY = samples[i].y;
      if (samples[i].y > maxY) maxY = samples[i].y;
    }

    var maxAbsKappa = 0;
    for (i = 0; i < sampleCount; i++) {
      var p = samples[(i - 2 + sampleCount) % sampleCount];
      var n = samples[(i + 2) % sampleCount];
      var angDiff = wrapAngle(Math.atan2(n.ty, n.tx) - Math.atan2(p.ty, p.tx));
      samples[i].kappa = angDiff / (4 * ds);
      if (Math.abs(samples[i].kappa) > maxAbsKappa) {
        maxAbsKappa = Math.abs(samples[i].kappa);
      }
    }

    // Generate curbs strictly along corners (inside apex + outside on sharp exits)
    var curbThreshold = 0.00068;
    var curbs = [];
    var sideFlags = new Array(sampleCount);
    for (i = 0; i < sampleCount; i++) {
      var k = samples[i].kappa;
      if (Math.abs(k) >= curbThreshold) {
        sideFlags[i] = k > 0 ? 1 : -1;
      } else {
        sideFlags[i] = 0;
      }
    }
    // Group contiguous corner spans and pad gently by 1 sample
    i = 0;
    while (i < sampleCount) {
      if (sideFlags[i] !== 0) {
        var side = sideFlags[i];
        var startIdx = i;
        while (i < sampleCount && sideFlags[i] === side) i++;
        var endIdx = i - 1;
        if (endIdx - startIdx >= 2) {
          curbs.push({
            startIdx: (startIdx - 1 + sampleCount) % sampleCount,
            endIdx: (endIdx + 1) % sampleCount,
            length: (endIdx - startIdx) + 3,
            side: side
          });
        }
      } else {
        i++;
      }
    }

    // Boost pads
    var boostPads = def.boostPads.map(function (bp, idx) {
      var sIdx = Math.floor(wrapS(bp.t, 1) * sampleCount) % sampleCount;
      var sm = samples[sIdx];
      var latOffset = (bp.lane || 0) * (def.trackWidth * 0.5);
      return {
        id: idx,
        sampleIdx: sIdx,
        s: sm.s,
        lane: bp.lane || 0,
        latOffset: latOffset,
        x: sm.x + sm.nx * latOffset,
        y: sm.y + sm.ny * latOffset,
        tx: sm.tx,
        ty: sm.ty,
        nx: sm.nx,
        ny: sm.ny,
        angle: Math.atan2(sm.ty, sm.tx),
        halfLen: 46,
        halfWid: 26
      };
    });

    // Checkpoints (anti-cheat validation gates evenly spaced around loop)
    var checkpoints = [];
    for (i = 0; i < PHYSICS.checkpointCount; i++) {
      var frac = (i + 1) / (PHYSICS.checkpointCount + 1);
      var cpIdx = Math.floor(frac * sampleCount) % sampleCount;
      var cps = samples[cpIdx];
      checkpoints.push({
        id: i,
        sampleIdx: cpIdx,
        s: cps.s,
        x: cps.x,
        y: cps.y,
        tx: cps.tx,
        ty: cps.ty,
        nx: cps.nx,
        ny: cps.ny
      });
    }

    // Bounds padded generously for scenery & runoff
    var pad = def.trackWidth + 460;
    var bounds = {
      minX: minX - pad,
      maxX: maxX + pad,
      minY: minY - pad,
      maxY: maxY + pad,
      width: (maxX - minX) + pad * 2,
      height: (maxY - minY) + pad * 2
    };

    // Deterministic scenic props guaranteed clear of the track corridor
    var props = generateScenicProps(def, samples, bounds);

    return {
      id: def.id,
      name: def.name,
      tagline: def.tagline,
      difficulty: def.difficulty,
      laps: def.laps,
      trackWidth: def.trackWidth,
      halfWidth: def.trackWidth * 0.5,
      grip: def.grip,
      parLap: def.parLap,
      theme: def.theme,
      palette: def.palette,
      controlPoints: def.controlPoints,
      samples: samples,
      sampleCount: sampleCount,
      ds: ds,
      totalLength: totalLength,
      signedArea: signedArea,
      maxAbsKappa: maxAbsKappa,
      curbs: curbs,
      boostPads: boostPads,
      checkpoints: checkpoints,
      bounds: bounds,
      props: props
    };
  }

  function minDistToTrack(x, y, samples) {
    var bestSq = Infinity;
    for (var i = 0; i < samples.length; i += 2) {
      var dx = x - samples[i].x;
      var dy = y - samples[i].y;
      var d2 = dx * dx + dy * dy;
      if (d2 < bestSq) bestSq = d2;
    }
    return Math.sqrt(bestSq);
  }

  function generateScenicProps(def, samples, bounds) {
    var rand = mulberry32(def.seed);
    var props = [];
    var minClear = def.trackWidth * 0.5 + PHYSICS.wallExtra + 46;
    var targetCount = 68;
    var attempts = 0;

    // Place grandstands beside start/finish straight on Zenith / Coastal
    var sf = samples[0];
    if (def.theme === 'zenith' || def.theme === 'coastal' || def.theme === 'dock') {
      var standDist = def.trackWidth * 0.5 + 150;
      props.push({
        kind: 'grandstand',
        x: sf.x + sf.nx * standDist,
        y: sf.y + sf.ny * standDist,
        angle: Math.atan2(sf.ty, sf.tx),
        r: 48,
        w: 220,
        h: 58,
        color: def.palette.accent
      });
    }

    // Center Caldera crater centerpiece
    if (def.theme === 'caldera') {
      var cx = -40, cy = -80;
      if (minDistToTrack(cx, cy, samples) > def.trackWidth + 240) {
        props.push({
          kind: 'crater',
          x: cx,
          y: cy,
          angle: 0,
          r: 230,
          color: '#fb923c'
        });
      }
    }

    while (props.length < targetCount && attempts < 1400) {
      attempts++;
      var px = bounds.minX + 120 + rand() * (bounds.width - 240);
      var py = bounds.minY + 120 + rand() * (bounds.height - 240);
      var r = 20 + rand() * 32;
      if (minDistToTrack(px, py, samples) < minClear + r) continue;

      var overlap = false;
      for (var k = 0; k < props.length; k++) {
        var o = props[k];
        if (Math.hypot(px - o.x, py - o.y) < r + (o.r || 40) + 18) {
          overlap = true;
          break;
        }
      }
      if (overlap) continue;

      var kind = 'tree';
      var pick = rand();
      if (def.theme === 'coastal') {
        kind = pick < 0.55 ? 'palm' : pick < 0.82 ? 'rock' : 'umbrella';
      } else if (def.theme === 'canyon') {
        kind = pick < 0.52 ? 'mesa' : pick < 0.86 ? 'cactus' : 'rock';
      } else if (def.theme === 'dock') {
        kind = pick < 0.58 ? 'container' : pick < 0.82 ? 'crane' : 'pylon';
      } else if (def.theme === 'glacier') {
        kind = pick < 0.55 ? 'crystal' : pick < 0.85 ? 'pine' : 'rock';
      } else if (def.theme === 'caldera') {
        kind = pick < 0.42 ? 'vent' : pick < 0.85 ? 'rock' : 'pylon';
      } else {
        kind = pick < 0.45 ? 'pylon' : pick < 0.8 ? 'pad' : 'pine';
      }

      props.push({
        kind: kind,
        x: px,
        y: py,
        angle: rand() * TWO_PI,
        r: r,
        w: r * (1.8 + rand() * 0.9),
        h: r * (0.85 + rand() * 0.3),
        color: pick < 0.5 ? def.palette.accent : def.palette.accent2,
        variant: Math.floor(rand() * 3)
      });
    }
    return props;
  }

  // ---------------------------------------------------------------------------
  // Track spline query & geometry validation helpers
  // ---------------------------------------------------------------------------
  function sampleAtS(track, s) {
    var ws = wrapS(s, track.totalLength);
    var f = ws / track.ds;
    var i0 = Math.floor(f) % track.sampleCount;
    var i1 = (i0 + 1) % track.sampleCount;
    var frac = f - Math.floor(f);
    var a = track.samples[i0];
    var b = track.samples[i1];
    var tx = lerp(a.tx, b.tx, frac);
    var ty = lerp(a.ty, b.ty, frac);
    var tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    return {
      x: lerp(a.x, b.x, frac),
      y: lerp(a.y, b.y, frac),
      s: ws,
      tx: tx,
      ty: ty,
      nx: -ty,
      ny: tx,
      kappa: lerp(a.kappa, b.kappa, frac),
      idx: i0
    };
  }

  function projectOntoTrack(track, x, y, hintIdx) {
    var samples = track.samples;
    var n = track.sampleCount;
    var bestIdx = 0;
    var bestDistSq = Infinity;
    var i, idx, dx, dy, d2;

    if (hintIdx !== undefined && hintIdx >= 0 && hintIdx < n) {
      var win = 26;
      for (i = -win; i <= win; i++) {
        idx = (hintIdx + i + n) % n;
        dx = x - samples[idx].x;
        dy = y - samples[idx].y;
        d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    }

    // Fallback global scan if no hint or car is far from local hint
    if (bestDistSq > Math.pow(track.trackWidth * 1.45, 2)) {
      bestDistSq = Infinity;
      for (i = 0; i < n; i++) {
        dx = x - samples[i].x;
        dy = y - samples[i].y;
        d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
    }

    var sm = samples[bestIdx];
    var rx = x - sm.x;
    var ry = y - sm.y;
    var along = rx * sm.tx + ry * sm.ty;
    var lat = rx * sm.nx + ry * sm.ny;
    var s = wrapS(sm.s + along, track.totalLength);
    var refined = sampleAtS(track, s);
    var rdx = x - refined.x;
    var rdy = y - refined.y;
    var latRef = rdx * refined.nx + rdy * refined.ny;
    return {
      idx: bestIdx,
      s: s,
      dist: latRef,
      absDist: Math.abs(latRef),
      sample: refined
    };
  }

  function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    function orient(px, py, qx, qy, rx, ry) {
      return (qx - px) * (ry - py) - (qy - py) * (rx - px);
    }
    var o1 = orient(ax, ay, bx, by, cx, cy);
    var o2 = orient(ax, ay, bx, by, dx, dy);
    var o3 = orient(cx, cy, dx, dy, ax, ay);
    var o4 = orient(cx, cy, dx, dy, bx, by);
    return (o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0);
  }

  function validateTrack(track) {
    var n = track.sampleCount;
    var samples = track.samples;
    var issues = [];
    var minNonAdjDist = Infinity;
    var selfIntersections = 0;

    // Closure gap
    var first = samples[0];
    var last = samples[n - 1];
    var closureDist = Math.hypot(first.x - last.x, first.y - last.y);
    if (closureDist > track.ds * 1.6) {
      issues.push('closure gap too large: ' + closureDist.toFixed(1));
    }

    // Tangent continuity around loop
    var maxTurnStep = 0;
    for (var i = 0; i < n; i++) {
      var a = samples[i];
      var b = samples[(i + 1) % n];
      var angStep = Math.abs(wrapAngle(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx)));
      if (angStep > maxTurnStep) maxTurnStep = angStep;

      for (var j = i + 2; j < n; j++) {
        // Skip wrap-around adjacent edges
        if (i === 0 && j === n - 1) continue;
        var c = samples[j];
        var d = samples[(j + 1) % n];
        if (segmentsIntersect(a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y)) {
          selfIntersections++;
        }
        // Check ribbon clearance for segments sufficiently far along arc
        var arcSep = Math.min(j - i, n - (j - i)) * track.ds;
        if (arcSep > track.trackWidth * 2.2) {
          var dist = Math.hypot(a.x - c.x, a.y - c.y);
          if (dist < minNonAdjDist) minNonAdjDist = dist;
        }
      }
    }

    if (selfIntersections > 0) {
      issues.push('self-intersections: ' + selfIntersections);
    }
    if (minNonAdjDist < track.trackWidth * 1.25) {
      issues.push('narrow clearance: ' + minNonAdjDist.toFixed(1) + ' vs width ' + track.trackWidth);
    }

    // Boost pad & checkpoint indices valid
    for (var bp = 0; bp < track.boostPads.length; bp++) {
      var sIdx = track.boostPads[bp].sampleIdx;
      if (sIdx < 0 || sIdx >= n) issues.push('invalid boost index: ' + sIdx);
    }
    for (var cp = 0; cp < track.checkpoints.length; cp++) {
      var cpIdx = track.checkpoints[cp].sampleIdx;
      if (cpIdx < 0 || cpIdx >= n) issues.push('invalid checkpoint index: ' + cpIdx);
    }

    return {
      ok: issues.length === 0,
      id: track.id,
      length: Math.round(track.totalLength),
      closureDist: closureDist,
      maxTurnStep: maxTurnStep,
      selfIntersections: selfIntersections,
      minClearance: minNonAdjDist,
      curbCount: track.curbs.length,
      boostCount: track.boostPads.length,
      checkpointCount: track.checkpoints.length,
      issues: issues
    };
  }

  // ---------------------------------------------------------------------------
  // Car factory & AI presets
  // ---------------------------------------------------------------------------
  var RIVAL_PRESETS = [
    { id: 'ai-nova', name: 'NOVA', color: '#ff5c7c', stripe: '#ffe4e6', skill: 0.96, laneBias: -0.18 },
    { id: 'ai-apex', name: 'APEX', color: '#fbbf24', stripe: '#fef9c3', skill: 0.91, laneBias: 0.16 },
    { id: 'ai-pulse', name: 'PULSE', color: '#34d399', stripe: '#d1fae5', skill: 0.86, laneBias: 0.0 }
  ];

  function createCar(opts) {
    return {
      id: opts.id || 'player',
      name: opts.name || 'VOLT',
      isPlayer: !!opts.isPlayer,
      color: opts.color || '#38e8ff',
      stripe: opts.stripe || '#ffffff',
      skill: opts.skill || 1.0,
      laneBias: opts.laneBias || 0,
      x: opts.x || 0,
      y: opts.y || 0,
      vx: 0,
      vy: 0,
      angle: opts.angle || 0,
      steerVisual: 0,
      forwardSpeed: 0,
      lateralSpeed: 0,
      speed: 0,
      slipAngle: 0,
      drifting: false,
      driftDir: 0,
      driftCharge: 0,
      driftTier: 0,
      prevDriftTier: 0,
      boostTimer: 0,
      boostPower: 0,
      boostColor: '#38bdf8',
      padCooldown: 0,
      offTrack: false,
      onCurb: false,
      wrongWay: false,
      trackIdx: opts.trackIdx || 0,
      trackS: opts.trackS || 0,
      trackDist: opts.trackDist || 0,
      started: !!opts.started,
      lap: 1,
      nextCheckpoint: 0,
      checkpointMask: 0,
      lapStartTime: 0,
      lapTimes: [],
      sectorTimes: [],
      finished: false,
      finishTime: null,
      totalProgress: opts.totalProgress || 0,
      throttleInput: 0,
      brakeInput: 0,
      steerInput: 0,
      driftInput: false,
      prevDriftInput: false,
      aiDriftTimer: 0,
      // Telemetry / audio helpers
      gear: 1,
      rpm: 0.15,
      prevRearLX: opts.x || 0,
      prevRearLY: opts.y || 0,
      prevRearRX: opts.x || 0,
      prevRearRY: opts.y || 0,
      hasPrevWheelPos: false
    };
  }

  function placeCarAtTrack(car, track, s, latOffset) {
    var sm = sampleAtS(track, s);
    car.x = sm.x + sm.nx * latOffset;
    car.y = sm.y + sm.ny * latOffset;
    car.angle = Math.atan2(sm.ty, sm.tx);
    car.vx = 0;
    car.vy = 0;
    car.trackIdx = sm.idx;
    car.trackS = sm.s;
    car.trackDist = latOffset;
    car.started = false;
    car.lap = 1;
    car.nextCheckpoint = 0;
    car.checkpointMask = 0;
    car.lapStartTime = 0;
    car.lapTimes = [];
    car.sectorTimes = [];
    car.finished = false;
    car.finishTime = null;
    car.drifting = false;
    car.driftDir = 0;
    car.driftCharge = 0;
    car.driftTier = 0;
    car.prevDriftTier = 0;
    car.boostTimer = 0;
    car.boostPower = 0;
    car.padCooldown = 0;
    car.offTrack = false;
    car.onCurb = false;
    car.wrongWay = false;
    car.prevDriftInput = false;
    car.hasPrevWheelPos = false;
    car.totalProgress = s > track.totalLength * 0.5 ? s - track.totalLength : s;
    return car;
  }

  function computeGearAndRpm(forwardSpeed, boosting) {
    var absKmh = Math.abs(forwardSpeed) * PHYSICS.speedToKmh;
    if (forwardSpeed < -15) {
      return { gear: 'R', rpm: clamp(absKmh / 75, 0.15, 0.95) };
    }
    var bands = [0, 52, 98, 146, 192, 260];
    var g = 1;
    for (var i = 1; i <= 5; i++) {
      if (absKmh >= bands[i - 1]) g = i;
    }
    var lo = bands[g - 1];
    var hi = bands[g];
    var rpm = clamp((absKmh - lo) / (hi - lo), 0.12, 1.0);
    if (boosting) rpm = clamp(rpm + 0.14, 0.45, 1.0);
    return { gear: String(g), rpm: rpm };
  }

  // ---------------------------------------------------------------------------
  // AI controller using smooth lookahead + apex hugging + genuine drifting
  // ---------------------------------------------------------------------------
  function computeAIInput(car, track, opts) {
    opts = opts || {};
    var spd = Math.max(120, Math.hypot(car.vx, car.vy));
    var lookahead = clamp(160 + spd * 0.25, 160, 270);
    var smNear = sampleAtS(track, car.trackS + lookahead * 0.65);
    var smAhead = sampleAtS(track, car.trackS + lookahead * 1.15);
    var smFar = sampleAtS(track, car.trackS + lookahead * 1.75);

    // Peak upcoming curvature picks inside apex line
    var peakK = smAhead.kappa;
    if (Math.abs(smFar.kappa) > Math.abs(peakK)) peakK = smFar.kappa;
    if (Math.abs(smNear.kappa) > Math.abs(peakK)) peakK = smNear.kappa;

    var apexOffset = 0;
    if (Math.abs(peakK) > 0.00065) {
      var side = peakK > 0 ? 1 : -1;
      apexOffset = side * track.halfWidth * 0.42;
    } else {
      apexOffset = car.laneBias * track.halfWidth * 0.34;
    }
    apexOffset = clamp(apexOffset, -track.halfWidth * 0.52, track.halfWidth * 0.52);

    // If AI drifted wide toward shoulder, aim firmly back inside the road
    if (Math.abs(car.trackDist) > track.halfWidth * 0.58) {
      apexOffset = -Math.sign(car.trackDist) * track.halfWidth * 0.25;
      lookahead *= 0.85;
    }

    var targetSm = sampleAtS(track, car.trackS + lookahead);
    var tx = targetSm.x + targetSm.nx * apexOffset;
    var ty = targetSm.y + targetSm.ny * apexOffset;
    var desiredAngle = Math.atan2(ty - car.y, tx - car.x);
    var err = wrapAngle(desiredAngle - car.angle);

    var steer = clamp(err * 2.85, -1, 1);

    // Drift on crisp corners when fast enough & comfortably on track
    var sharpTurn = Math.abs(peakK) > 0.00145 && Math.abs(err) > 0.22;
    var driftInput = false;
    if (sharpTurn && car.forwardSpeed > 260 && Math.abs(car.trackDist) < track.halfWidth * 0.62) {
      driftInput = true;
      car.aiDriftTimer = 0.28;
    } else if (car.aiDriftTimer > 0 && car.driftTier < 2 && Math.abs(peakK) > 0.00105 && car.forwardSpeed > 240 && Math.abs(car.trackDist) < track.halfWidth * 0.7) {
      car.aiDriftTimer -= opts.dt || 1 / 60;
      driftInput = true;
    } else {
      car.aiDriftTimer = 0;
    }

    // Throttle control: feather speed into very sharp hairpins
    var throttle = 1.0;
    if (Math.abs(err) > 0.65 && car.forwardSpeed > 290) throttle = 0.45;
    else if (Math.abs(peakK) > 0.0024 && car.forwardSpeed > 380) throttle = 0.72;
    else if (Math.abs(peakK) > 0.0018 && car.forwardSpeed > 450) throttle = 0.84;

    var brake = (Math.abs(err) > 0.92 && car.forwardSpeed > 300) ? 0.65 : 0;

    // Gentle rubber banding when racing a human player (off during deterministic tests)
    var speedMult = car.isPlayer ? 1.0 : clamp(0.88 + (car.skill - 0.85) * 0.85, 0.84, 0.99);
    if (opts.rubberBand && opts.playerProgress !== undefined) {
      var gap = opts.playerProgress - car.totalProgress;
      var rb = clamp(gap / 1500, -0.05, 0.065);
      speedMult = clamp(speedMult + rb, 0.82, 1.02);
    }

    return {
      throttle: throttle,
      brake: brake,
      steer: steer,
      drift: driftInput,
      speedMult: speedMult
    };
  }

  // ---------------------------------------------------------------------------
  // Pure car physics + drift charge + turbo release + boost pad + anti-cheat
  // ---------------------------------------------------------------------------
  function stepCar(car, track, input, dt, raceTime, opts) {
    opts = opts || {};
    var events = {
      driftTierUp: 0,
      turboReleased: null,
      boostPadHit: null,
      wallHitSpeed: 0,
      lapCompleted: false,
      lapTime: 0,
      raceFinished: false,
      checkpointHit: -1,
      wrongWay: false,
      invalidCrossing: false
    };

    car.throttleInput = clamp(input.throttle || 0, 0, 1);
    car.brakeInput = clamp(input.brake || 0, 0, 1);
    car.steerInput = clamp(input.steer || 0, -1, 1);
    car.driftInput = !!input.drift;
    car.steerVisual = lerp(car.steerVisual, car.steerInput, clamp(dt * 14, 0, 1));

    if (car.padCooldown > 0) car.padCooldown = Math.max(0, car.padCooldown - dt);
    if (car.boostTimer > 0) {
      car.boostTimer = Math.max(0, car.boostTimer - dt);
      if (car.boostTimer === 0) car.boostPower = 0;
    }

    var fx = Math.cos(car.angle);
    var fy = Math.sin(car.angle);
    var rx = -fy;
    var ry = fx;

    var vf = car.vx * fx + car.vy * fy;
    var vl = car.vx * rx + car.vy * ry;

    // Drift state machine
    var canStartDrift = car.driftInput && vf > PHYSICS.driftMinSpeed && Math.abs(car.steerInput) > 0.08;
    var canKeepDrift = car.drifting && car.driftInput && vf > PHYSICS.driftMinSpeed * 0.72;

    if (canKeepDrift) {
      car.drifting = true;
    } else if (!car.drifting && canStartDrift) {
      car.drifting = true;
      car.driftDir = car.steerInput > 0 ? 1 : -1;
      car.driftCharge = 0;
      car.driftTier = 0;
      car.prevDriftTier = 0;
    } else if (car.drifting) {
      // Drift ended — if released with charge tier >= 1, fire Mini-Turbo!
      if (car.driftTier >= 1 && !car.offTrack) {
        var tb = PHYSICS.tierBoosts[car.driftTier];
        car.boostTimer = Math.max(car.boostTimer, tb.duration);
        car.boostPower = Math.max(car.boostPower, tb.power);
        car.boostColor = tb.color;
        vf += tb.impulse;
        vl *= 0.42;
        events.turboReleased = tb;
      } else if (car.driftTier >= 1 && car.offTrack) {
        // Still reward turbo off-track so players can power out of mistakes!
        var tbOff = PHYSICS.tierBoosts[car.driftTier];
        car.boostTimer = Math.max(car.boostTimer, tbOff.duration * 0.85);
        car.boostPower = Math.max(car.boostPower, tbOff.power * 0.9);
        car.boostColor = tbOff.color;
        vf += tbOff.impulse * 0.85;
        vl *= 0.42;
        events.turboReleased = tbOff;
      }
      car.drifting = false;
      car.driftDir = 0;
      car.driftCharge = 0;
      car.driftTier = 0;
      car.prevDriftTier = 0;
    }

    // Charge Mini-Turbo during active drift
    if (car.drifting) {
      var align = car.steerInput * car.driftDir; // +1 into corner, -1 counter-steer
      var chargeRate = align > 0.25
        ? PHYSICS.driftChargeRates.inTurn
        : align < -0.25
          ? PHYSICS.driftChargeRates.outTurn
          : PHYSICS.driftChargeRates.neutral;
      if (car.throttleInput > 0.1) {
        car.driftCharge += dt * chargeRate;
      } else {
        car.driftCharge += dt * chargeRate * 0.45;
      }

      var newTier = 0;
      if (car.driftCharge >= PHYSICS.tierThresholds[2]) newTier = 3;
      else if (car.driftCharge >= PHYSICS.tierThresholds[1]) newTier = 2;
      else if (car.driftCharge >= PHYSICS.tierThresholds[0]) newTier = 1;

      if (newTier > car.driftTier) {
        car.driftTier = newTier;
        events.driftTierUp = newTier;
      }
    }

    // Steering angular velocity
    var speedFactor = clamp(Math.abs(vf) / 145, 0, 1);
    var highSpeedEase = 1 - clamp((Math.abs(vf) - 480) / 700, 0, 0.24);
    var turnVel = 0;
    if (car.drifting) {
      var driftAlign = car.steerInput * car.driftDir;
      var mult;
      if (driftAlign >= 0) {
        mult = lerp(PHYSICS.driftNeutralMult, PHYSICS.driftInMult, driftAlign);
      } else {
        mult = lerp(PHYSICS.driftNeutralMult, PHYSICS.driftOutMult, -driftAlign);
      }
      turnVel = car.driftDir * PHYSICS.driftBaseTurn * mult * (0.85 + 0.15 * speedFactor);
    } else if (Math.abs(vf) > 6) {
      var revSign = vf >= 0 ? 1 : -1;
      turnVel = car.steerInput * PHYSICS.steerRate * speedFactor * highSpeedEase * revSign;
    }
    car.angle = wrapAngle(car.angle + turnVel * dt);

    // Recompute basis after rotation? Keep old velocity in world frame then project,
    // so tail genuinely slides sideways when rotating!
    var newFx = Math.cos(car.angle);
    var newFy = Math.sin(car.angle);
    var newRx = -newFy;
    var newRy = newFx;
    var worldVx = fx * vf + rx * vl;
    var worldVy = fy * vf + ry * vl;
    vf = worldVx * newFx + worldVy * newFy;
    vl = worldVx * newRx + worldVy * newRy;

    // Acceleration & braking
    var topSpeed = PHYSICS.maxSpeed * (input.speedMult !== undefined ? input.speedMult : 1.0);
    if (car.drifting) topSpeed *= PHYSICS.driftSpeedFactor;
    if (car.boostTimer > 0) topSpeed += car.boostPower;
    if (car.offTrack && car.boostTimer <= 0) topSpeed *= PHYSICS.offroadMaxFactor;

    var accelPower = PHYSICS.accel;
    if (vf >= 0 && vf < 210) {
      accelPower += PHYSICS.lowEndBonus * (1 - vf / 210);
    }
    if (car.boostTimer > 0) {
      accelPower += car.boostPower * 2.2;
    }

    if (car.throttleInput > 0.01) {
      if (vf < topSpeed) {
        vf = Math.min(topSpeed, vf + accelPower * car.throttleInput * dt);
      }
    }
    if (car.brakeInput > 0.01) {
      if (vf > 12) {
        vf -= PHYSICS.brakeDecel * car.brakeInput * dt;
        if (vf < 0) vf = 0;
      } else {
        vf -= 380 * car.brakeInput * dt;
      }
    }
    if (car.throttleInput <= 0.01 && car.brakeInput <= 0.01) {
      var drag = car.offTrack ? PHYSICS.offroadDrag : PHYSICS.coastDrag;
      if (Math.abs(vf) <= drag * dt) vf = 0;
      else vf -= Math.sign(vf) * drag * dt;
    }

    // Smooth decay back down to topSpeed when boost ends or entering off-road
    if (vf > topSpeed) {
      var decelCap = car.offTrack && car.boostTimer <= 0 ? PHYSICS.offroadDrag * 1.35 : 360;
      vf = Math.max(topSpeed, vf - decelCap * dt);
    }
    if (vf < PHYSICS.reverseMax) vf = PHYSICS.reverseMax;

    // Lateral grip (drop strongly during drift or on low-grip ice track)
    var latGrip = car.drifting
      ? PHYSICS.driftLatGrip * (0.82 + 0.18 * track.grip)
      : PHYSICS.baseLatGrip * track.grip;
    if (car.offTrack && !car.drifting) latGrip *= 0.85;
    vl *= Math.exp(-latGrip * dt);

    // Prevent endless spinning stall: cap lateral slide magnitude subtly
    var maxLat = car.drifting ? 340 : 250;
    vl = clamp(vl, -maxLat, maxLat);

    // Update world velocity & position
    car.vx = newFx * vf + newRx * vl;
    car.vy = newFy * vf + newRy * vl;
    car.x += car.vx * dt;
    car.y += car.vy * dt;

    // Track projection, off-track detection, guardrail bounce
    var prevS = car.trackS;
    var proj = projectOntoTrack(track, car.x, car.y, car.trackIdx);
    car.trackIdx = proj.idx;
    car.trackS = proj.s;
    car.trackDist = proj.dist;

    var hw = track.halfWidth;
    car.onCurb = proj.absDist >= hw * 0.88 && proj.absDist <= hw * 1.12;
    car.offTrack = proj.absDist > hw * 1.10;

    // Soft outer guardrail wall with smooth arcade wall-slide deflection
    var maxWall = hw + PHYSICS.wallExtra;
    if (proj.absDist > maxWall) {
      var sign = proj.dist >= 0 ? 1 : -1;
      var sm = proj.sample;
      car.x = sm.x + sm.nx * sign * maxWall;
      car.y = sm.y + sm.ny * sign * maxWall;
      var vn = car.vx * sm.nx * sign + car.vy * sm.ny * sign;
      if (vn > 0) {
        events.wallHitSpeed = vn;
        car.vx -= sm.nx * sign * vn * 1.32;
        car.vy -= sm.ny * sign * vn * 1.32;
        car.vx *= 0.90;
        car.vy *= 0.90;
      }
      // Gently steer heading away from wall so cars slide forward cleanly
      var tanAng = Math.atan2(sm.ty, sm.tx);
      var wallErr = wrapAngle(tanAng - car.angle);
      if (Math.abs(wallErr) < Math.PI * 0.65) {
        car.angle = wrapAngle(car.angle + wallErr * clamp(dt * 4.5, 0, 0.25));
      }
      car.trackDist = sign * maxWall;
    }

    // Boost pads
    if (car.padCooldown <= 0) {
      for (var p = 0; p < track.boostPads.length; p++) {
        var pad = track.boostPads[p];
        var dxp = car.x - pad.x;
        var dyp = car.y - pad.y;
        var along = dxp * pad.tx + dyp * pad.ty;
        var across = dxp * pad.nx + dyp * pad.ny;
        if (Math.abs(along) <= pad.halfLen + 14 && Math.abs(across) <= pad.halfWid + 12) {
          car.padCooldown = PHYSICS.padCooldown;
          car.boostTimer = Math.max(car.boostTimer, PHYSICS.padBoost.duration);
          car.boostPower = Math.max(car.boostPower, PHYSICS.padBoost.power);
          car.boostColor = PHYSICS.padBoost.color;
          car.vx += pad.tx * PHYSICS.padBoost.impulse;
          car.vy += pad.ty * PHYSICS.padBoost.impulse;
          events.boostPadHit = pad;
          break;
        }
      }
    }

    // Recompute forward/lateral/slip telemetry
    car.forwardSpeed = car.vx * newFx + car.vy * newFy;
    car.lateralSpeed = car.vx * newRx + car.vy * newRy;
    car.speed = Math.hypot(car.vx, car.vy);
    car.slipAngle = car.speed > 40 ? Math.atan2(car.lateralSpeed, Math.abs(car.forwardSpeed) + 1) : 0;

    var gr = computeGearAndRpm(car.forwardSpeed, car.boostTimer > 0);
    car.gear = gr.gear;
    car.rpm = gr.rpm;

    // Wrong-way check
    var dotTrack = newFx * proj.sample.tx + newFy * proj.sample.ty;
    car.wrongWay = car.speed > 95 && dotTrack < -0.35;
    events.wrongWay = car.wrongWay;

    // Checkpoint & anti-cheat lap counting
    var L = track.totalLength;
    var deltaS = wrapDist(car.trackS - prevS, L);

    if (deltaS > 0 && proj.absDist <= track.halfWidth + PHYSICS.wallExtra + 8) {
      // Check next expected checkpoint strictly in order
      if (car.nextCheckpoint < track.checkpoints.length) {
        var cp = track.checkpoints[car.nextCheckpoint];
        var dBefore = wrapDist(cp.s - prevS, L);
        var dAfter = wrapDist(cp.s - car.trackS, L);
        if (dBefore >= 0 && dAfter <= 0 && Math.abs(dBefore) < L * 0.25) {
          car.checkpointMask |= (1 << car.nextCheckpoint);
          events.checkpointHit = car.nextCheckpoint;
          car.nextCheckpoint++;
        }
      }

      // Check Start/Finish line wrap (moving forward past s = 0)
      if (prevS > L * 0.72 && car.trackS < L * 0.28) {
        if (!car.started) {
          // Initial grid launch across the start line
          car.started = true;
          car.lapStartTime = raceTime;
        } else if (car.nextCheckpoint === track.checkpoints.length) {
          // Valid completed lap!
          var lapTime = raceTime - car.lapStartTime;
          car.lapTimes.push(lapTime);
          car.lapStartTime = raceTime;
          car.nextCheckpoint = 0;
          car.checkpointMask = 0;
          events.lapCompleted = true;
          events.lapTime = lapTime;
          car.lap++;
          if (opts.allowFinish !== false && car.lap > track.laps && !car.finished) {
            car.finished = true;
            car.finishTime = raceTime;
            events.raceFinished = true;
          }
        } else {
          // Crossed start line without hitting all 4 checkpoints -> ignore lap!
          events.invalidCrossing = true;
        }
      }
    }

    // Smooth monotonic totalProgress for ranking
    var adjS = car.trackS;
    if ((!car.started && car.trackS > L * 0.5) || (car.lap === 1 && car.nextCheckpoint === 0 && car.trackS > L * 0.78)) {
      adjS = car.trackS - L;
    }
    car.totalProgress = car.finished
      ? (track.laps * L + 10000 - (car.finishTime || raceTime) * 10)
      : (car.lap - 1) * L + adjS;

    car.prevDriftInput = car.driftInput;
    return events;
  }

  function resolveCarCollisions(cars) {
    var hits = [];
    var minDist = PHYSICS.carRadius * 2;
    for (var i = 0; i < cars.length; i++) {
      for (var j = i + 1; j < cars.length; j++) {
        var a = cars[i];
        var b = cars[j];
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var dist = Math.hypot(dx, dy);
        if (dist > 0.001 && dist < minDist) {
          var nx = dx / dist;
          var ny = dy / dist;
          var overlap = (minDist - dist) * 0.52;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          var rvx = b.vx - a.vx;
          var rvy = b.vy - a.vy;
          var velAlong = rvx * nx + rvy * ny;
          if (velAlong < 0) {
            var imp = -velAlong * 0.68;
            a.vx -= nx * imp;
            a.vy -= ny * imp;
            b.vx += nx * imp;
            b.vy += ny * imp;
            hits.push({
              x: (a.x + b.x) * 0.5,
              y: (a.y + b.y) * 0.5,
              speed: -velAlong,
              a: a,
              b: b
            });
          }
        }
      }
    }
    return hits;
  }

  // Build all 6 tracks eagerly
  var TRACKS = TRACK_DEFS.map(buildTrack);

  var VectorRallyCore = {
    PHYSICS: PHYSICS,
    TRACK_DEFS: TRACK_DEFS,
    TRACKS: TRACKS,
    RIVAL_PRESETS: RIVAL_PRESETS,
    buildTrack: buildTrack,
    validateTrack: validateTrack,
    sampleAtS: sampleAtS,
    projectOntoTrack: projectOntoTrack,
    createCar: createCar,
    placeCarAtTrack: placeCarAtTrack,
    computeAIInput: computeAIInput,
    stepCar: stepCar,
    resolveCarCollisions: resolveCarCollisions,
    formatTime: formatTime,
    formatDelta: formatDelta,
    ordinal: ordinal,
    clamp: clamp,
    lerp: lerp,
    wrapAngle: wrapAngle,
    wrapS: wrapS,
    wrapDist: wrapDist
  };

  if (typeof globalThis !== 'undefined') globalThis.VectorRallyCore = VectorRallyCore;
  if (typeof window !== 'undefined') window.VectorRallyCore = VectorRallyCore;
  if (typeof root !== 'undefined' && root) root.VectorRallyCore = VectorRallyCore;

  // Stop here when running headless (e.g., JSC core physics tests)
  if (typeof document === 'undefined') {
    return;
  }

  // ===========================================================================
  // BROWSER RUNTIME: Audio, Storage, Renderer, Particles, HUD & Game Loop
  // ===========================================================================

  var STORAGE_PREFIX = 'vector_rally_v1_';
  var storage = {
    get: function (key, fallback) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return fallback;
        var raw = window.localStorage.getItem(STORAGE_PREFIX + key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, val) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return;
        window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(val));
      } catch (e) {
        // Ignore quota / privacy errors
      }
    }
  };

  function getTrackRecord(trackId) {
    return storage.get('rec_' + trackId, {
      bestTotal: null,
      bestLap: null,
      bestSectorSplits: null,
      ghost: null
    });
  }

  function saveTrackRecord(trackId, rec) {
    storage.set('rec_' + trackId, rec);
  }

  // ---------------------------------------------------------------------------
  // Procedural Web Audio API Engine
  // ---------------------------------------------------------------------------
  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.muted = !!storage.get('muted', false);
    this.initialized = false;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.screechFilter = null;
    this.screechGain = null;
    this.lastBumpAt = 0;
    this.lastWrongWayAt = 0;
  }

  SoundEngine.prototype.unlock = function () {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended' && this.ctx.resume) {
        try { this.ctx.resume(); } catch (e) {}
      }
      return;
    }
    var AudioCtx = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;
    try {
      var ctx = new AudioCtx();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.48;
      this.master.connect(ctx.destination);

      // Engine: dual oscillator through resonant lowpass
      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 360;
      this.engineFilter.Q.value = 2.6;

      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc1 = ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 65;

      this.engineOsc2 = ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 32.5;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);

      this.engineOsc1.start();
      this.engineOsc2.start();

      // Looping white noise for tire screech / gravel
      var bufLen = ctx.sampleRate * 1.5;
      var buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < bufLen; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      this.screechFilter = ctx.createBiquadFilter();
      this.screechFilter.type = 'bandpass';
      this.screechFilter.frequency.value = 1480;
      this.screechFilter.Q.value = 5.2;

      this.screechGain = ctx.createGain();
      this.screechGain.gain.value = 0;

      noise.connect(this.screechFilter);
      this.screechFilter.connect(this.screechGain);
      this.screechGain.connect(this.master);
      noise.start();

      this.initialized = true;
    } catch (e) {
      this.initialized = false;
    }
  };

  SoundEngine.prototype.setMuted = function (m) {
    this.muted = !!m;
    storage.set('muted', this.muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.48, this.ctx.currentTime, 0.02);
    }
  };

  SoundEngine.prototype.updateContinuous = function (active, car) {
    if (!this.initialized || !this.ctx) return;
    var now = this.ctx.currentTime;
    if (!active || !car || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.06);
      this.screechGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    var baseFreq = 58 + car.rpm * 145 + (car.boostTimer > 0 ? 36 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.035);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 0.502, now, 0.035);
    this.engineFilter.frequency.setTargetAtTime(280 + car.rpm * 1150 + (car.boostTimer > 0 ? 520 : 0), now, 0.04);
    var eGain = 0.08 + clamp(car.throttleInput * 0.06 + car.rpm * 0.05, 0, 0.12);
    this.engineGain.gain.setTargetAtTime(eGain, now, 0.04);

    var slipMag = Math.abs(car.lateralSpeed);
    var screech = 0;
    if (car.speed > 130 && (car.drifting || slipMag > 85)) {
      screech = clamp((slipMag - 50) / 210, 0, 1) * (car.drifting ? 0.11 : 0.075);
    } else if (car.offTrack && car.speed > 95) {
      screech = 0.065;
    }
    this.screechFilter.frequency.setTargetAtTime(car.offTrack ? 380 : (1320 + car.driftTier * 180 + clamp(slipMag, 0, 220)), now, 0.04);
    this.screechFilter.Q.setTargetAtTime(car.offTrack ? 1.1 : 5.4, now, 0.04);
    this.screechGain.gain.setTargetAtTime(screech, now, 0.035);
  };

  SoundEngine.prototype._tone = function (freq, dur, type, vol, endFreq, delay) {
    if (!this.initialized || !this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + (delay || 0);
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol || 0.16, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };

  SoundEngine.prototype.playClick = function () {
    this._tone(520, 0.055, 'triangle', 0.12, 740);
  };

  SoundEngine.prototype.playCountdown = function (isGo) {
    if (isGo) {
      this._tone(523.25, 0.34, 'sawtooth', 0.14, 523.25, 0);
      this._tone(659.25, 0.34, 'triangle', 0.15, 659.25, 0);
      this._tone(1046.5, 0.42, 'triangle', 0.18, 1060, 0);
    } else {
      this._tone(349.23, 0.18, 'triangle', 0.16, 330, 0);
    }
  };

  SoundEngine.prototype.playDriftTier = function (tier) {
    if (tier === 1) this._tone(587.3, 0.12, 'triangle', 0.14, 784);
    else if (tier === 2) {
      this._tone(739.9, 0.13, 'triangle', 0.16, 987.7);
      this._tone(987.7, 0.14, 'sine', 0.10, 1174, 0.04);
    } else if (tier === 3) {
      this._tone(880, 0.14, 'triangle', 0.16, 1318);
      this._tone(1318, 0.22, 'sine', 0.14, 1760, 0.05);
    }
  };

  SoundEngine.prototype.playTurbo = function (tier) {
    var base = 220 + tier * 95;
    this._tone(base, 0.32, 'sawtooth', 0.16, base * 2.4);
    this._tone(base * 1.5, 0.38, 'triangle', 0.14, base * 3.1, 0.03);
  };

  SoundEngine.prototype.playBoostPad = function () {
    this._tone(320, 0.28, 'sawtooth', 0.15, 1120);
    this._tone(640, 0.32, 'sine', 0.15, 1620, 0.04);
  };

  SoundEngine.prototype.playBump = function (intensity) {
    if (!this.initialized || !this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    if (now - this.lastBumpAt < 0.08) return;
    this.lastBumpAt = now;
    var v = clamp(intensity / 260, 0.25, 1);
    this._tone(135, 0.14, 'sine', 0.22 * v, 42);
    this._tone(210, 0.06, 'square', 0.06 * v, 70);
  };

  SoundEngine.prototype.playLap = function (isFinal) {
    var notes = isFinal ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    for (var i = 0; i < notes.length; i++) {
      this._tone(notes[i], 0.2, 'triangle', 0.14, notes[i] * 1.01, i * 0.075);
    }
  };

  SoundEngine.prototype.playFinish = function (win) {
    var notes = win
      ? [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5]
      : [440, 523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      this._tone(notes[i], i === notes.length - 1 ? 0.52 : 0.16, 'triangle', 0.15, notes[i], i * 0.085);
    }
  };

  SoundEngine.prototype.playWrongWay = function () {
    if (!this.initialized || !this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    if (now - this.lastWrongWayAt < 0.9) return;
    this.lastWrongWayAt = now;
    this._tone(260, 0.12, 'square', 0.05, 190);
  };

  // ---------------------------------------------------------------------------
  // DOM helpers
  // ---------------------------------------------------------------------------
  function $(id) {
    return document.getElementById(id);
  }

  var ui = {
    root: $('game-root'),
    canvas: $('game-canvas'),
    minimap: $('minimap-canvas'),
    hud: $('hud'),
    hudPos: $('hud-pos'),
    hudPosTotal: $('hud-pos-total'),
    hudLapLabel: $('hud-lap-label'),
    hudLap: $('hud-lap'),
    hudTimer: $('hud-timer'),
    hudBest: $('hud-best'),
    hudDelta: $('hud-delta'),
    hudTrackName: $('hud-track-name'),
    hudSpeed: $('hud-speed'),
    hudGear: $('hud-gear'),
    hudRpm: $('hud-rpm'),
    hudDriftLabel: $('hud-drift-label'),
    hudDriftPill: $('hud-drift-pill'),
    driftFill1: $('drift-fill-1'),
    driftFill2: $('drift-fill-2'),
    driftFill3: $('drift-fill-3'),
    countdown: $('countdown'),
    countdownText: $('countdown-text'),
    light0: $('light-0'),
    light1: $('light-1'),
    light2: $('light-2'),
    toast: $('toast'),
    wrongWay: $('wrong-way'),
    licenseBanner: $('license-banner'),
    tutBanner: $('tutorial-banner'),
    tutDot1: $('tut-dot-1'),
    tutDot2: $('tut-dot-2'),
    tutDot3: $('tut-dot-3'),
    tutInstruction: $('tut-instruction'),
    tutSub: $('tut-sub'),
    tutMeterFill: $('tut-meter-fill'),
    screenTitle: $('screen-title'),
    screenPause: $('screen-pause'),
    screenFinish: $('screen-finish'),
    trackGrid: $('track-grid'),
    modeGP: $('mode-gp'),
    modeTT: $('mode-tt'),
    btnPlay: $('btn-play'),
    btnTutorial: $('btn-tutorial'),
    btnTitleMute: $('btn-title-mute'),
    btnHudTut: $('btn-hud-tut'),
    btnHudRestart: $('btn-hud-restart'),
    btnHudMute: $('btn-hud-mute'),
    btnHudPause: $('btn-hud-pause'),
    btnTutSkip: $('btn-tut-skip'),
    btnResume: $('btn-resume'),
    btnPauseRestart: $('btn-pause-restart'),
    btnPauseMute: $('btn-pause-mute'),
    btnPauseTracks: $('btn-pause-tracks'),
    pauseTrackName: $('pause-track-name'),
    finishTrackName: $('finish-track-name'),
    finishTitle: $('finish-title'),
    finishRecordBadge: $('finish-record-badge'),
    finishBody: $('finish-body'),
    finishLaps: $('finish-laps'),
    btnNextRace: $('btn-next-race'),
    btnRetry: $('btn-retry'),
    btnFinishTracks: $('btn-finish-tracks'),
    touchLeft: $('touch-left'),
    touchRight: $('touch-right'),
    touchDrift: $('touch-drift'),
    touchGas: $('touch-gas')
  };

  if (!ui.canvas || !ui.canvas.getContext) {
    return;
  }

  var ctx = ui.canvas.getContext('2d');
  var mmCtx = ui.minimap && ui.minimap.getContext ? ui.minimap.getContext('2d') : null;
  var sound = new SoundEngine();

  // ---------------------------------------------------------------------------
  // Global State
  // ---------------------------------------------------------------------------
  var state = {
    screen: 'title', // 'title' | 'race' | 'pause' | 'finish'
    mode: 'gp',      // 'gp' | 'tt' | 'tutorial'
    trackIdx: 0,
    track: TRACKS[0],
    cars: [],
    player: null,
    phase: 'demo',   // 'demo' | 'countdown' | 'racing' | 'finished' | 'license'
    countdownTimer: 0,
    countdownStage: -1,
    raceTime: 0,
    licenseTimer: 0,
    toastTimer: 0,
    deltaTimer: 0,
    deltaVal: 0,
    camX: 0,
    camY: 0,
    camZoom: 0.9,
    shake: 0,
    speedLineAlpha: 0,
    particles: [],
    ambient: [],
    ghostSamples: [],
    ghostRecordTimer: 0,
    pbGhost: null,
    pbBestLap: null,
    pbBestTotal: null,
    pbSectorSplits: null,
    runSectorSplits: [],
    tutorial: {
      step: 1,
      startDist: 0,
      prevX: 0,
      prevY: 0,
      amberHit: false,
      boostHit: false,
      encourageTimer: 0
    },
    keys: {},
    touch: { left: false, right: false, drift: false, gas: false },
    bakeCanvas: null,
    skidCanvas: null,
    skidCtx: null,
    bakeScale: 0.65,
    bakeOffsetX: 0,
    bakeOffsetY: 0,
    viewW: 1280,
    viewH: 720,
    dpr: 1,
    animTime: 0,
    lastFrameTs: 0,
    acc: 0,
    hudTick: 0,
    thumbCanvases: []
  };

  function applyTrackTheme(track) {
    if (!document.documentElement || !document.documentElement.style) return;
    document.documentElement.style.setProperty('--accent', track.palette.accent);
    document.documentElement.style.setProperty('--accent2', track.palette.accent2);
  }

  function resizeCanvases() {
    var dpr = clamp((window && window.devicePixelRatio) ? window.devicePixelRatio : 1, 1, 2);
    var w = (window && window.innerWidth) ? window.innerWidth : 1280;
    var h = (window && window.innerHeight) ? window.innerHeight : 720;
    state.dpr = dpr;
    state.viewW = w;
    state.viewH = h;
    ui.canvas.width = Math.round(w * dpr);
    ui.canvas.height = Math.round(h * dpr);
    if (ui.minimap) {
      var mw = ui.minimap.clientWidth || 156;
      var mh = ui.minimap.clientHeight || 112;
      ui.minimap.width = Math.round(mw * dpr);
      ui.minimap.height = Math.round(mh * dpr);
    }
  }

  // ---------------------------------------------------------------------------
  // Offscreen Track Surface Baking + Persistent Skidmarks
  // ---------------------------------------------------------------------------
  function traceClosedSpline(c, samples, scale, ox, oy) {
    if (!samples.length) return;
    c.beginPath();
    c.moveTo((samples[0].x + ox) * scale, (samples[0].y + oy) * scale);
    for (var i = 1; i < samples.length; i++) {
      c.lineTo((samples[i].x + ox) * scale, (samples[i].y + oy) * scale);
    }
    c.closePath();
  }

  function drawProp(c, prop, theme, scale, ox, oy) {
    var px = (prop.x + ox) * scale;
    var py = (prop.y + oy) * scale;
    var r = prop.r * scale;

    c.save();
    c.translate(px, py);
    c.rotate(prop.angle);

    if (prop.kind === 'grandstand') {
      var gw = prop.w * scale;
      var gh = prop.h * scale;
      c.fillStyle = 'rgba(0,0,0,0.34)';
      c.fillRect(-gw * 0.5 + 4, -gh * 0.5 + 6, gw, gh);
      c.fillStyle = '#1e293b';
      c.fillRect(-gw * 0.5, -gh * 0.5, gw, gh);
      for (var row = 0; row < 4; row++) {
        c.fillStyle = row % 2 === 0 ? '#334155' : '#475569';
        c.fillRect(-gw * 0.48, -gh * 0.42 + row * (gh * 0.2), gw * 0.96, gh * 0.14);
      }
      c.strokeStyle = prop.color;
      c.lineWidth = Math.max(1.5, 2.5 * scale);
      c.strokeRect(-gw * 0.5, -gh * 0.5, gw, gh);
    } else if (prop.kind === 'crater') {
      var grad = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.32, '#f97316');
      grad.addColorStop(0.66, '#7f1d1d');
      grad.addColorStop(0.88, '#291518');
      grad.addColorStop(1, 'rgba(41,21,24,0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, r, 0, TWO_PI);
      c.fill();
      c.strokeStyle = 'rgba(255, 224, 130, 0.45)';
      c.lineWidth = Math.max(1, 2.5 * scale);
      c.beginPath();
      c.arc(0, 0, r * 0.46, 0.2, 2.4);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, r * 0.62, 3.1, 5.4);
      c.stroke();
    } else if (prop.kind === 'palm' || prop.kind === 'pine') {
      c.fillStyle = 'rgba(0,0,0,0.28)';
      c.beginPath();
      c.arc(4 * scale, 5 * scale, r * 0.85, 0, TWO_PI);
      c.fill();
      var fronds = prop.kind === 'palm' ? 6 : 7;
      for (var f = 0; f < fronds; f++) {
        c.save();
        c.rotate((f / fronds) * TWO_PI);
        c.fillStyle = prop.kind === 'palm'
          ? (f % 2 === 0 ? '#15803d' : '#22c55e')
          : (theme === 'glacier' ? '#475569' : '#312e81');
        c.beginPath();
        c.ellipse(r * 0.45, 0, r * 0.56, r * 0.24, 0, 0, TWO_PI);
        c.fill();
        c.restore();
      }
      c.fillStyle = prop.kind === 'palm' ? '#86efac' : (theme === 'glacier' ? '#e0f2fe' : '#a3e635');
      c.beginPath();
      c.arc(0, 0, r * 0.24, 0, TWO_PI);
      c.fill();
    } else if (prop.kind === 'mesa' || prop.kind === 'rock') {
      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.beginPath();
      c.ellipse(5 * scale, 6 * scale, r * 1.05, r * 0.78, 0, 0, TWO_PI);
      c.fill();
      c.fillStyle = theme === 'canyon' ? '#7c2d12' : theme === 'glacier' ? '#334e68' : theme === 'caldera' ? '#2c191f' : '#3e5466';
      c.beginPath();
      for (var p = 0; p < 7; p++) {
        var ang = (p / 7) * TWO_PI;
        var rad = r * (p % 2 === 0 ? 1.0 : 0.78);
        if (p === 0) c.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      c.closePath();
      c.fill();
      c.fillStyle = theme === 'canyon' ? '#b45309' : theme === 'glacier' ? '#bae6fd' : theme === 'caldera' ? '#4a252d' : '#64748b';
      c.beginPath();
      c.arc(-r * 0.14, -r * 0.14, r * 0.48, 0, TWO_PI);
      c.fill();
    } else if (prop.kind === 'cactus') {
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.beginPath();
      c.arc(3 * scale, 4 * scale, r * 0.42, 0, TWO_PI);
      c.fill();
      c.fillStyle = '#4d7c0f';
      c.beginPath();
      c.arc(0, 0, r * 0.36, 0, TWO_PI);
      c.fill();
      c.beginPath();
      c.arc(r * 0.32, 0, r * 0.2, 0, TWO_PI);
      c.fill();
      c.beginPath();
      c.arc(-r * 0.3, r * 0.12, r * 0.18, 0, TWO_PI);
      c.fill();
    } else if (prop.kind === 'umbrella') {
      c.fillStyle = 'rgba(0,0,0,0.26)';
      c.beginPath();
      c.arc(4 * scale, 5 * scale, r * 0.75, 0, TWO_PI);
      c.fill();
      for (var s = 0; s < 6; s++) {
        c.fillStyle = s % 2 === 0 ? '#f8fafc' : (prop.variant === 0 ? '#f43f5e' : '#06b6d4');
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, r * 0.72, (s / 6) * TWO_PI, ((s + 1) / 6) * TWO_PI);
        c.closePath();
        c.fill();
      }
    } else if (prop.kind === 'container') {
      var cw = prop.w * scale;
      var ch = prop.h * scale;
      c.fillStyle = 'rgba(0,0,0,0.38)';
      c.fillRect(-cw * 0.5 + 4, -ch * 0.5 + 5, cw, ch);
      c.fillStyle = prop.variant === 0 ? '#312e81' : prop.variant === 1 ? '#1e3a8a' : '#365314';
      c.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
      c.strokeStyle = prop.color;
      c.lineWidth = Math.max(1, 1.8 * scale);
      c.strokeRect(-cw * 0.5, -ch * 0.5, cw, ch);
      for (var rib = -2; rib <= 2; rib++) {
        c.fillStyle = 'rgba(255,255,255,0.12)';
        c.fillRect(rib * cw * 0.18 - 1, -ch * 0.45, 2, ch * 0.9);
      }
    } else if (prop.kind === 'crane') {
      var lw = r * 2.2;
      c.strokeStyle = '#a3e635';
      c.lineWidth = Math.max(2, 4 * scale);
      c.beginPath();
      c.moveTo(-lw * 0.5, 0);
      c.lineTo(lw * 0.5, 0);
      c.stroke();
      c.fillStyle = '#0f172a';
      c.fillRect(-r * 0.42, -r * 0.42, r * 0.84, r * 0.84);
      c.strokeStyle = '#818cf8';
      c.lineWidth = Math.max(1, 2 * scale);
      c.strokeRect(-r * 0.42, -r * 0.42, r * 0.84, r * 0.84);
    } else if (prop.kind === 'crystal') {
      c.fillStyle = 'rgba(14, 165, 233, 0.25)';
      c.beginPath();
      c.arc(0, 0, r * 1.15, 0, TWO_PI);
      c.fill();
      for (var k = 0; k < 3; k++) {
        c.save();
        c.rotate(k * 2.09);
        c.fillStyle = k === 0 ? '#e0f2fe' : '#38bdf8';
        c.beginPath();
        c.moveTo(0, -r * 0.28);
        c.lineTo(r * 0.92, 0);
        c.lineTo(0, r * 0.28);
        c.lineTo(-r * 0.2, 0);
        c.closePath();
        c.fill();
        c.restore();
      }
    } else if (prop.kind === 'vent') {
      var vg = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.95);
      vg.addColorStop(0, '#fde047');
      vg.addColorStop(0.45, '#f97316');
      vg.addColorStop(0.75, '#451a03');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = vg;
      c.beginPath();
      c.arc(0, 0, r * 0.95, 0, TWO_PI);
      c.fill();
    } else if (prop.kind === 'pylon' || prop.kind === 'pad') {
      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.beginPath();
      c.arc(3 * scale, 4 * scale, r * 0.66, 0, TWO_PI);
      c.fill();
      c.fillStyle = '#1e1b4b';
      c.beginPath();
      c.arc(0, 0, r * 0.62, 0, TWO_PI);
      c.fill();
      c.strokeStyle = prop.color;
      c.lineWidth = Math.max(1.5, 2.5 * scale);
      c.beginPath();
      c.arc(0, 0, r * 0.45, 0, TWO_PI);
      c.stroke();
      c.fillStyle = prop.color;
      c.beginPath();
      c.arc(0, 0, r * 0.16, 0, TWO_PI);
      c.fill();
    }

    c.restore();
  }

  function bakeTrackSurface(track) {
    var b = track.bounds;
    var maxEdge = 2400;
    var scale = Math.min(0.68, maxEdge / Math.max(b.width, b.height));
    var cw = Math.ceil(b.width * scale);
    var ch = Math.ceil(b.height * scale);
    var ox = -b.minX;
    var oy = -b.minY;

    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var c = canvas.getContext('2d');
    var pal = track.palette;

    // 1. Scenic terrain gradient base
    var bgGrad = c.createRadialGradient(cw * 0.5, ch * 0.48, cw * 0.08, cw * 0.5, ch * 0.5, cw * 0.62);
    bgGrad.addColorStop(0, pal.bgAlt);
    bgGrad.addColorStop(1, pal.bg);
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, cw, ch);

    // Subtle terrain grid / topographic rings
    c.strokeStyle = pal.contour;
    c.lineWidth = 1.2;
    var gridStep = Math.max(36, 120 * scale);
    var x, y;
    for (x = 0; x < cw; x += gridStep) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, ch);
      c.stroke();
    }
    for (y = 0; y < ch; y += gridStep) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(cw, y);
      c.stroke();
    }

    // Scenic topographic halos echoing the track silhouette
    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = pal.contour;
    c.lineWidth = (track.trackWidth + 520) * scale;
    c.stroke();
    c.lineWidth = (track.trackWidth + 320) * scale;
    c.stroke();

    // 2. Runoff / Shoulder zone
    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = pal.shoulderEdge;
    c.lineWidth = (track.trackWidth + PHYSICS.wallExtra * 2 + 26) * scale;
    c.stroke();

    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = pal.shoulder;
    c.lineWidth = (track.trackWidth + PHYSICS.wallExtra * 2) * scale;
    c.stroke();

    // 3. Drop shadow + Zenith viaduct glow under track edge
    c.save();
    c.translate(0, 12 * scale);
    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = 'rgba(0,0,0,0.42)';
    c.lineWidth = (track.trackWidth + 28) * scale;
    c.stroke();
    c.restore();

    // Outer guardrail glowing rim
    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = pal.rail;
    c.lineWidth = (track.trackWidth + PHYSICS.wallExtra * 2 + 4) * scale;
    c.globalAlpha = 0.28;
    c.stroke();
    c.globalAlpha = 1;

    // 4. Asphalt deck
    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = '#11161f';
    c.lineWidth = (track.trackWidth + 18) * scale;
    c.stroke();

    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = pal.asphalt;
    c.lineWidth = track.trackWidth * scale;
    c.stroke();

    // Subtle inner lighter lane
    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = pal.asphaltLight;
    c.lineWidth = track.trackWidth * 0.62 * scale;
    c.stroke();

    // Micro-speckle asphalt grain for sensation of speed
    var grainRand = mulberry32(track.theme.length * 919);
    c.fillStyle = 'rgba(255,255,255,0.045)';
    for (var g = 0; g < 1600; g++) {
      var smG = track.samples[Math.floor(grainRand() * track.sampleCount)];
      var latG = (grainRand() - 0.5) * track.trackWidth * 0.92;
      var gx = (smG.x + smG.nx * latG + ox) * scale;
      var gy = (smG.y + smG.ny * latG + oy) * scale;
      c.fillRect(gx, gy, 2, 2);
    }

    // Center dashed lane guide
    c.save();
    traceClosedSpline(c, track.samples, scale, ox, oy);
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = Math.max(1.5, 3 * scale);
    c.setLineDash([28 * scale, 34 * scale]);
    c.stroke();
    c.restore();

    // Road edge crisp painted white lines
    var i, s0, s1;
    var edgeW = track.halfWidth - 6;
    c.strokeStyle = 'rgba(255,255,255,0.48)';
    c.lineWidth = Math.max(1.2, 3.2 * scale);
    for (var sideSign = -1; sideSign <= 1; sideSign += 2) {
      c.beginPath();
      for (i = 0; i <= track.sampleCount; i++) {
        s0 = track.samples[i % track.sampleCount];
        var ex = (s0.x + s0.nx * sideSign * edgeW + ox) * scale;
        var ey = (s0.y + s0.ny * sideSign * edgeW + oy) * scale;
        if (i === 0) c.moveTo(ex, ey);
        else c.lineTo(ex, ey);
      }
      c.stroke();
    }

    // 5. Alternating Apex Curbs
    var curbInner = track.halfWidth - 4;
    var curbOuter = track.halfWidth + 19;
    for (var ci = 0; ci < track.curbs.length; ci++) {
      var cb = track.curbs[ci];
      for (var k = 0; k < cb.length; k++) {
        var idxA = (cb.startIdx + k) % track.sampleCount;
        var idxB = (idxA + 1) % track.sampleCount;
        s0 = track.samples[idxA];
        s1 = track.samples[idxB];
        c.fillStyle = (k % 2 === 0) ? pal.curbA : pal.curbB;
        c.beginPath();
        c.moveTo((s0.x + s0.nx * cb.side * curbInner + ox) * scale, (s0.y + s0.ny * cb.side * curbInner + oy) * scale);
        c.lineTo((s0.x + s0.nx * cb.side * curbOuter + ox) * scale, (s0.y + s0.ny * cb.side * curbOuter + oy) * scale);
        c.lineTo((s1.x + s1.nx * cb.side * curbOuter + ox) * scale, (s1.y + s1.ny * cb.side * curbOuter + oy) * scale);
        c.lineTo((s1.x + s1.nx * cb.side * curbInner + ox) * scale, (s1.y + s1.ny * cb.side * curbInner + oy) * scale);
        c.closePath();
        c.fill();
      }
    }

    // 6. Outer guardrail neon posts
    var wallR = track.halfWidth + PHYSICS.wallExtra;
    for (i = 0; i < track.sampleCount; i += 4) {
      s0 = track.samples[i];
      for (var ws = -1; ws <= 1; ws += 2) {
        var rx = (s0.x + s0.nx * ws * wallR + ox) * scale;
        var ry = (s0.y + s0.ny * ws * wallR + oy) * scale;
        c.fillStyle = pal.railPost;
        c.beginPath();
        c.arc(rx, ry, Math.max(2, 5.5 * scale), 0, TWO_PI);
        c.fill();
        c.fillStyle = (i % 8 === 0) ? pal.rail : 'rgba(255,255,255,0.45)';
        c.beginPath();
        c.arc(rx, ry, Math.max(1.2, 2.8 * scale), 0, TWO_PI);
        c.fill();
      }
    }

    // Zenith GP decorative waist energy arches between twin lobes
    if (track.theme === 'zenith') {
      c.save();
      c.strokeStyle = 'rgba(192, 132, 252, 0.35)';
      c.lineWidth = Math.max(3, 10 * scale);
      c.setLineDash([12 * scale, 10 * scale]);
      c.beginPath();
      c.moveTo((-420 + ox) * scale, (55 + oy) * scale);
      c.lineTo((420 + ox) * scale, (55 + oy) * scale);
      c.stroke();
      c.restore();
    }

    // 7. Scenic props outside track
    for (i = 0; i < track.props.length; i++) {
      drawProp(c, track.props[i], track.theme, scale, ox, oy);
    }

    // 8. Start / Finish checkered line baked subtly below crisp dynamic gantry
    var sf = track.samples[0];
    c.save();
    c.translate((sf.x + ox) * scale, (sf.y + oy) * scale);
    c.rotate(Math.atan2(sf.ty, sf.tx));
    var rows = 2;
    var cols = 12;
    var cellW = 14 * scale;
    var cellH = (track.trackWidth * scale) / cols;
    for (var r = 0; r < rows; r++) {
      for (var cl = 0; cl < cols; cl++) {
        c.fillStyle = (r + cl) % 2 === 0 ? '#f8fafc' : '#0f172a';
        c.fillRect((-rows * 0.5 + r) * cellW, -track.halfWidth * scale + cl * cellH, cellW, cellH);
      }
    }
    c.restore();

    state.bakeCanvas = canvas;
    state.bakeScale = scale;
    state.bakeOffsetX = ox;
    state.bakeOffsetY = oy;

    // Matching persistent skidmark layer
    var skid = document.createElement('canvas');
    skid.width = cw;
    skid.height = ch;
    state.skidCanvas = skid;
    state.skidCtx = skid.getContext('2d');
  }

  function clearSkidmarks() {
    if (state.skidCtx && state.skidCanvas) {
      state.skidCtx.clearRect(0, 0, state.skidCanvas.width, state.skidCanvas.height);
    }
  }

  function stampSkidmark(car) {
    if (!state.skidCtx) return;
    var cos = Math.cos(car.angle);
    var sin = Math.sin(car.angle);
    var rearOffset = -14;
    var halfAxle = 10;
    var rlx = car.x + cos * rearOffset - sin * halfAxle;
    var rly = car.y + sin * rearOffset + cos * halfAxle;
    var rrx = car.x + cos * rearOffset + sin * halfAxle;
    var rry = car.y + sin * rearOffset - cos * halfAxle;

    var layMark = car.drifting || (car.brakeInput > 0.3 && car.forwardSpeed > 180) || Math.abs(car.lateralSpeed) > 105;
    if (layMark && car.hasPrevWheelPos) {
      var sc = state.bakeScale;
      var ox = state.bakeOffsetX;
      var oy = state.bakeOffsetY;
      var c = state.skidCtx;
      c.strokeStyle = car.offTrack
        ? 'rgba(32, 22, 16, 0.34)'
        : car.driftTier >= 3
          ? 'rgba(13, 24, 10, 0.48)'
          : 'rgba(8, 10, 15, 0.44)';
      c.lineWidth = Math.max(1.8, (car.drifting ? 5.0 : 3.6) * sc);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo((car.prevRearLX + ox) * sc, (car.prevRearLY + oy) * sc);
      c.lineTo((rlx + ox) * sc, (rly + oy) * sc);
      c.moveTo((car.prevRearRX + ox) * sc, (car.prevRearRY + oy) * sc);
      c.lineTo((rrx + ox) * sc, (rry + oy) * sc);
      c.stroke();
    }

    car.prevRearLX = rlx;
    car.prevRearLY = rly;
    car.prevRearRX = rrx;
    car.prevRearRY = rry;
    car.hasPrevWheelPos = true;
  }

  // ---------------------------------------------------------------------------
  // Particles & Ambient FX
  // ---------------------------------------------------------------------------
  function spawnParticle(p) {
    if (state.particles.length > 260) {
      state.particles.shift();
    }
    state.particles.push(p);
  }

  function spawnDriftFX(car) {
    var cos = Math.cos(car.angle);
    var sin = Math.sin(car.angle);
    var backX = car.x - cos * 17;
    var backY = car.y - sin * 17;
    var rightX = -sin;
    var rightY = cos;

    // Tire smoke
    if (Math.random() < 0.72) {
      var side = Math.random() < 0.5 ? -1 : 1;
      spawnParticle({
        x: backX + rightX * side * 9,
        y: backY + rightY * side * 9,
        vx: -car.vx * 0.14 + (Math.random() - 0.5) * 45,
        vy: -car.vy * 0.14 + (Math.random() - 0.5) * 45,
        r: 5 + Math.random() * 5,
        grow: 18,
        life: 0.34 + Math.random() * 0.16,
        maxLife: 0.5,
        color: car.offTrack ? 'rgba(202, 168, 128, 0.55)' : 'rgba(226, 232, 240, 0.42)',
        kind: 'smoke'
      });
    }

    // Charged Drift Sparks (Blue -> Amber -> Lime!)
    var sparkColor = car.driftTier === 3
      ? '#a3e635'
      : car.driftTier === 2
        ? '#fbbf24'
        : car.driftTier === 1
          ? '#38bdf8'
          : '#e2e8f0';
    var sparkCount = car.driftTier === 0 ? 1 : (1 + car.driftTier);
    for (var s = 0; s < sparkCount; s++) {
      var sideW = s % 2 === 0 ? -1 : 1;
      var sprayAngle = car.angle + Math.PI + (Math.random() - 0.5) * 0.9;
      var spd = 110 + Math.random() * 140 + car.driftTier * 45;
      spawnParticle({
        x: backX + rightX * sideW * 10,
        y: backY + rightY * sideW * 10,
        vx: Math.cos(sprayAngle) * spd,
        vy: Math.sin(sprayAngle) * spd,
        r: 2.2 + car.driftTier * 0.9,
        life: 0.16 + Math.random() * 0.12,
        maxLife: 0.28,
        color: sparkColor,
        kind: 'spark'
      });
    }
  }

  function spawnBoostFlames(car) {
    var cos = Math.cos(car.angle);
    var sin = Math.sin(car.angle);
    for (var k = -1; k <= 1; k += 2) {
      spawnParticle({
        x: car.x - cos * 22 - sin * k * 5,
        y: car.y - sin * 22 + cos * k * 5,
        vx: -cos * (150 + Math.random() * 90) + car.vx * 0.25,
        vy: -sin * (150 + Math.random() * 90) + car.vy * 0.25,
        r: 5 + Math.random() * 4,
        grow: -10,
        life: 0.16 + Math.random() * 0.08,
        maxLife: 0.24,
        color: car.boostColor || '#38bdf8',
        kind: 'flame'
      });
    }
  }

  function spawnBurst(x, y, color, count, speed) {
    for (var i = 0; i < count; i++) {
      var a = (i / count) * TWO_PI + Math.random() * 0.35;
      var v = (0.45 + Math.random() * 0.75) * (speed || 220);
      spawnParticle({
        x: x,
        y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        r: 3 + Math.random() * 3.5,
        life: 0.32 + Math.random() * 0.36,
        maxLife: 0.68,
        color: color,
        kind: 'spark'
      });
    }
  }

  function spawnFinishConfetti(x, y) {
    var palette = ['#22d3ee', '#fbbf24', '#a3e635', '#ff5c7c', '#f8fafc', '#c084fc'];
    for (var i = 0; i < 60; i++) {
      var a = Math.random() * TWO_PI;
      var v = 90 + Math.random() * 320;
      spawnParticle({
        x: x,
        y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        r: 4 + Math.random() * 4,
        life: 0.75 + Math.random() * 0.85,
        maxLife: 1.6,
        color: palette[i % palette.length],
        kind: 'confetti',
        rot: Math.random() * TWO_PI,
        vrot: (Math.random() - 0.5) * 12
      });
    }
  }

  function initAmbient(track) {
    state.ambient = [];
    if (track.theme === 'glacier' || track.theme === 'caldera') {
      for (var i = 0; i < 42; i++) {
        state.ambient.push({
          x: Math.random() * state.viewW,
          y: Math.random() * state.viewH,
          r: track.theme === 'glacier' ? (1.5 + Math.random() * 2.5) : (1.5 + Math.random() * 2.2),
          vx: track.theme === 'glacier' ? (-28 - Math.random() * 32) : (-12 + Math.random() * 24),
          vy: track.theme === 'glacier' ? (42 + Math.random() * 48) : (-45 - Math.random() * 40),
          a: 0.25 + Math.random() * 0.45
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Race / Demo / Tutorial Setup
  // ---------------------------------------------------------------------------
  function showToast(msg, tone, dur) {
    if (!ui.toast) return;
    ui.toast.textContent = msg;
    ui.toast.className = tone || '';
    ui.toast.classList.remove('hidden');
    state.toastTimer = dur || 1.45;
  }

  function loadTrack(idx, rebuildThumbHighlight) {
    state.trackIdx = (idx + TRACKS.length) % TRACKS.length;
    state.track = TRACKS[state.trackIdx];
    applyTrackTheme(state.track);
    bakeTrackSurface(state.track);
    initAmbient(state.track);
    if (ui.hudTrackName) ui.hudTrackName.textContent = state.track.name.toUpperCase();
    if (ui.pauseTrackName) ui.pauseTrackName.textContent = state.track.name.toUpperCase();
    if (rebuildThumbHighlight) updateTrackCardSelection();
  }

  function setupDemoRace() {
    state.phase = 'demo';
    state.screen = 'title';
    state.mode = ui.modeTT && ui.modeTT.classList.contains('active') ? 'tt' : 'gp';
    state.cars = [];
    state.particles = [];
    clearSkidmarks();

    var pDemo = createCar({
      id: 'demo-volt',
      name: 'VOLT',
      isPlayer: false,
      color: '#38e8ff',
      stripe: '#ffffff',
      skill: 0.99,
      laneBias: -0.05
    });
    placeCarAtTrack(pDemo, state.track, state.track.totalLength - 95, -42);
    state.cars.push(pDemo);

    for (var i = 0; i < RIVAL_PRESETS.length; i++) {
      var rp = RIVAL_PRESETS[i];
      var ai = createCar({
        id: rp.id,
        name: rp.name,
        isPlayer: false,
        color: rp.color,
        stripe: rp.stripe,
        skill: rp.skill,
        laneBias: rp.laneBias
      });
      var row = Math.floor((i + 1) / 2);
      var col = (i + 1) % 2 === 0 ? -1 : 1;
      placeCarAtTrack(ai, state.track, state.track.totalLength - 95 - row * 82, col * 44);
      state.cars.push(ai);
    }

    state.player = state.cars[0];
    state.camX = state.player.x;
    state.camY = state.player.y;
    state.camZoom = 0.78;
    syncScreens();
  }

  function startSession(mode, trackIdx) {
    sound.unlock();
    if (trackIdx !== undefined && trackIdx !== state.trackIdx) {
      loadTrack(trackIdx, true);
    } else if (!state.bakeCanvas) {
      bakeTrackSurface(state.track);
    }

    state.mode = mode;
    state.screen = 'race';
    state.particles = [];
    state.ghostSamples = [];
    state.ghostRecordTimer = 0;
    state.raceTime = 0;
    state.deltaTimer = 0;
    state.runSectorSplits = [];
    state.shake = 0;
    state.speedLineAlpha = 0;
    state.toastTimer = 0;
    clearSkidmarks();

    var rec = getTrackRecord(state.track.id);
    state.pbGhost = rec.ghost || null;
    state.pbBestLap = rec.bestLap || null;
    state.pbBestTotal = rec.bestTotal || null;
    state.pbSectorSplits = rec.bestSectorSplits || null;

    state.cars = [];
    var player = createCar({
      id: 'player',
      name: 'VOLT',
      isPlayer: true,
      color: '#38e8ff',
      stripe: '#ffffff'
    });

    if (mode === 'tutorial') {
      // Launch on Coastal Loop just before the final sweeping corner leading into Start/Finish!
      if (state.track.id !== 'coastal-loop') {
        loadTrack(0, true);
      }
      var startS = state.track.totalLength * 0.76;
      placeCarAtTrack(player, state.track, startS, 0);
      player.started = true;
      state.cars.push(player);
      state.player = player;
      state.phase = 'racing';
      state.tutorial = {
        step: 1,
        startDist: 0,
        prevX: player.x,
        prevY: player.y,
        amberHit: false,
        boostHit: false,
        encourageTimer: 0
      };
      updateTutorialUI();
      showToast('DRIVING SCHOOL', '', 1.2);
    } else if (mode === 'tt') {
      placeCarAtTrack(player, state.track, state.track.totalLength - 86, 0);
      state.cars.push(player);
      state.player = player;
      state.phase = 'countdown';
      state.countdownTimer = 2.65;
      state.countdownStage = -1;
    } else {
      // Grand Prix: 4-car staggered 2x2 grid
      placeCarAtTrack(player, state.track, state.track.totalLength - 185, 44);
      state.cars.push(player);
      for (var i = 0; i < RIVAL_PRESETS.length; i++) {
        var rp = RIVAL_PRESETS[i];
        var ai = createCar({
          id: rp.id,
          name: rp.name,
          isPlayer: false,
          color: rp.color,
          stripe: rp.stripe,
          skill: rp.skill,
          laneBias: rp.laneBias
        });
        var gridPos = i; // rivals ahead in staggered formation!
        var sBack = gridPos === 0 ? 105 : gridPos === 1 ? 105 : 185;
        var lat = gridPos === 0 ? -44 : gridPos === 1 ? 44 : -44;
        placeCarAtTrack(ai, state.track, state.track.totalLength - sBack, lat);
        state.cars.push(ai);
      }
      state.player = player;
      state.phase = 'countdown';
      state.countdownTimer = 2.65;
      state.countdownStage = -1;
    }

    state.camX = player.x + Math.cos(player.angle) * 60;
    state.camY = player.y + Math.sin(player.angle) * 60;
    state.camZoom = mode === 'tutorial' ? 0.92 : 0.98;
    if (ui.hudBest) {
      ui.hudBest.textContent = state.pbBestLap ? formatTime(state.pbBestLap) : formatTime(state.track.parLap);
    }
    if (ui.hudDelta) ui.hudDelta.classList.add('hidden');
    if (ui.licenseBanner) ui.licenseBanner.classList.add('hidden');
    if (ui.wrongWay) ui.wrongWay.classList.add('hidden');
    syncScreens();
    updateHUD();
  }

  function syncScreens() {
    if (ui.root) ui.root.setAttribute('data-screen', state.screen);
    if (ui.screenTitle) ui.screenTitle.classList.toggle('hidden', state.screen !== 'title');
    if (ui.screenPause) ui.screenPause.classList.toggle('hidden', state.screen !== 'pause');
    if (ui.screenFinish) ui.screenFinish.classList.toggle('hidden', state.screen !== 'finish');
    if (ui.hud) ui.hud.classList.toggle('hidden', state.screen === 'title');
    if (ui.tutBanner) ui.tutBanner.classList.toggle('hidden', !(state.screen === 'race' && state.mode === 'tutorial' && state.phase !== 'license'));
    if (ui.countdown) ui.countdown.classList.toggle('hidden', !(state.screen === 'race' && state.phase === 'countdown'));
    updateMuteIcons();
  }

  function updateMuteIcons() {
    var m = sound.muted;
    ['icon-mute-hud', 'icon-mute-title'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      var w = el.querySelector('.wave');
      var s = el.querySelector('.slash');
      if (w) w.classList.toggle('hidden', m);
      if (s) s.classList.toggle('hidden', !m);
    });
    if (ui.btnPauseMute) ui.btnPauseMute.textContent = 'AUDIO: ' + (m ? 'OFF' : 'ON');
  }

  function updateTutorialUI() {
    var t = state.tutorial;
    var dots = [ui.tutDot1, ui.tutDot2, ui.tutDot3];
    for (var i = 0; i < 3; i++) {
      if (!dots[i]) continue;
      dots[i].classList.toggle('active', t.step === i + 1);
      dots[i].classList.toggle('done', t.step > i + 1);
    }
    if (t.step === 1) {
      ui.tutInstruction.textContent = 'Hold W / ↑ to accelerate and follow the glowing racing line!';
      ui.tutSub.textContent = 'Reach speed along the neon guide toward the corner';
    } else if (t.step === 2) {
      ui.tutInstruction.textContent = 'Turn into the corner while holding SPACE to DRIFT — watch the sparks charge from Blue → Amber!';
      ui.tutSub.textContent = t.encourageTimer > 0
        ? 'Hold SPACE longer while turning until sparks turn AMBER!'
        : 'Press A / ← + SPACE into the sweeping left apex';
    } else {
      ui.tutInstruction.textContent = 'Release SPACE to ignite a Mini-Turbo boost and cross the Start/Finish gate!';
      ui.tutSub.textContent = t.boostHit
        ? 'Mini-Turbo ignited! Blast straight through the checkered Start/Finish gate!'
        : 'Let go of SPACE now to fire your charged Amber turbo!';
    }
  }

  // ---------------------------------------------------------------------------
  // Race Ranking & Finish Modal
  // ---------------------------------------------------------------------------
  function getStandings() {
    var list = state.cars.slice();
    list.sort(function (a, b) {
      if (a.finished && b.finished) return (a.finishTime || 0) - (b.finishTime || 0);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    return list;
  }

  function handleRaceFinish() {
    state.phase = 'finished';
    var p = state.player;
    var standings = getStandings();
    var pos = standings.indexOf(p) + 1;
    var rec = getTrackRecord(state.track.id);
    var bestLapRun = p.lapTimes.length ? Math.min.apply(null, p.lapTimes) : null;
    var prevTotal = rec.bestTotal;
    var isNewRecord = prevTotal === null || p.finishTime < prevTotal;

    if (isNewRecord) {
      rec.bestTotal = p.finishTime;
      if (state.mode === 'tt' && state.ghostSamples.length > 4) {
        rec.ghost = state.ghostSamples.slice(0, 1800);
      }
      if (state.runSectorSplits.length) {
        rec.bestSectorSplits = state.runSectorSplits.slice();
      }
    }
    if (bestLapRun !== null && (rec.bestLap === null || bestLapRun < rec.bestLap)) {
      rec.bestLap = bestLapRun;
    }
    saveTrackRecord(state.track.id, rec);

    spawnFinishConfetti(p.x, p.y);
    sound.playFinish(pos === 1 || state.mode === 'tt');

    // Render Finish overlay
    if (ui.finishTrackName) ui.finishTrackName.textContent = state.track.name.toUpperCase() + ' • ' + (state.mode === 'tt' ? 'TIME TRIAL' : 'GRAND PRIX');
    if (ui.finishTitle) {
      ui.finishTitle.textContent = state.mode === 'tt' ? 'TIME TRIAL COMPLETE' : ordinal(pos) + ' PLACE';
    }
    if (ui.finishRecordBadge) {
      ui.finishRecordBadge.classList.toggle('hidden', !isNewRecord);
      ui.finishRecordBadge.textContent = state.mode === 'tt' ? 'NEW PB & GHOST SAVED' : 'NEW RECORD';
    }

    if (ui.finishBody) {
      if (state.mode === 'gp') {
        var winnerTime = standings[0].finished ? standings[0].finishTime : p.finishTime;
        var rows = '<table class="standings-table"><thead><tr><th>POS</th><th>DRIVER</th><th>TIME</th><th>GAP</th></tr></thead><tbody>';
        for (var i = 0; i < standings.length; i++) {
          var c = standings[i];
          var estTime = c.finished ? c.finishTime : (p.finishTime + Math.max(0.25, (p.totalProgress - c.totalProgress) / 500));
          var gap = i === 0 ? '—' : '+' + Math.max(0.01, estTime - winnerTime).toFixed(2) + 's';
          rows += '<tr class="' + (c.isPlayer ? 'is-player' : '') + '">';
          rows += '<td>' + (i + 1) + '</td>';
          rows += '<td><span class="swatch" style="background:' + c.color + '"></span>' + c.name + (c.isPlayer ? ' (YOU)' : '') + '</td>';
          rows += '<td class="mono">' + formatTime(estTime) + '</td>';
          rows += '<td class="mono">' + gap + '</td>';
          rows += '</tr>';
        }
        rows += '</tbody></table>';
        ui.finishBody.innerHTML = rows;
      } else {
        var deltaTxt = prevTotal !== null ? formatDelta(p.finishTime - prevTotal) : 'FIRST RUN';
        ui.finishBody.innerHTML =
          '<div class="tt-summary">' +
            '<div class="tt-stat"><div class="tt-stat-label">TOTAL TIME</div><div class="tt-stat-val">' + formatTime(p.finishTime) + '</div></div>' +
            '<div class="tt-stat"><div class="tt-stat-label">BEST LAP</div><div class="tt-stat-val">' + formatTime(bestLapRun) + '</div></div>' +
            '<div class="tt-stat"><div class="tt-stat-label">VS PB</div><div class="tt-stat-val" style="color:' + (isNewRecord ? '#a3e635' : '#fda4af') + '">' + deltaTxt + '</div></div>' +
          '</div>';
      }
    }

    if (ui.finishLaps) {
      var lapHtml = '';
      for (var l = 0; l < p.lapTimes.length; l++) {
        var lt = p.lapTimes[l];
        var isBest = bestLapRun !== null && Math.abs(lt - bestLapRun) < 0.001;
        lapHtml += '<span class="lap-pill' + (isBest ? ' best' : '') + '">L' + (l + 1) + ' ' + formatTime(lt) + '</span>';
      }
      ui.finishLaps.innerHTML = lapHtml;
    }

    if (ui.btnNextRace) {
      var hasNext = state.trackIdx < TRACKS.length - 1;
      ui.btnNextRace.textContent = hasNext ? 'NEXT: ' + TRACKS[state.trackIdx + 1].name.toUpperCase() : 'RACE AGAIN';
    }

    renderTrackCards();
    state.screen = 'finish';
    syncScreens();
  }

  // ---------------------------------------------------------------------------
  // Input Reading
  // ---------------------------------------------------------------------------
  function readPlayerInput() {
    var k = state.keys;
    var t = state.touch;
    var up = !!(k.KeyW || k.ArrowUp || t.gas);
    var down = !!(k.KeyS || k.ArrowDown);
    var left = !!(k.KeyA || k.ArrowLeft || t.left);
    var right = !!(k.KeyD || k.ArrowRight || t.right);
    var drift = !!(k.Space || k.ShiftLeft || k.ShiftRight || t.drift);
    return {
      throttle: up ? 1 : 0,
      brake: down ? 1 : 0,
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      drift: drift
    };
  }

  // ---------------------------------------------------------------------------
  // Main Fixed-Timestep Simulation Update
  // ---------------------------------------------------------------------------
  function stepSimulation(dt) {
    state.animTime += dt;

    // Ambient theme specks
    for (var ai = 0; ai < state.ambient.length; ai++) {
      var ap = state.ambient[ai];
      ap.x += ap.vx * dt;
      ap.y += ap.vy * dt;
      if (ap.x < -10) ap.x = state.viewW + 10;
      if (ap.x > state.viewW + 10) ap.x = -10;
      if (ap.y < -10) ap.y = state.viewH + 10;
      if (ap.y > state.viewH + 10) ap.y = -10;
    }

    // Particles
    for (var pi = state.particles.length - 1; pi >= 0; pi--) {
      var pt = state.particles[pi];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(pi, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.28, dt);
      pt.vy *= Math.pow(0.28, dt);
      if (pt.grow) pt.r = Math.max(0.5, pt.r + pt.grow * dt);
      if (pt.rot !== undefined) pt.rot += pt.vrot * dt;
    }

    if (state.toastTimer > 0) {
      state.toastTimer = Math.max(0, state.toastTimer - dt);
      if (state.toastTimer === 0 && ui.toast) ui.toast.classList.add('hidden');
    }
    if (state.deltaTimer > 0) {
      state.deltaTimer = Math.max(0, state.deltaTimer - dt);
      if (state.deltaTimer === 0 && ui.hudDelta) ui.hudDelta.classList.add('hidden');
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

    // Paused / Finish freeze cars gently
    if (state.screen === 'pause' || state.screen === 'finish') {
      sound.updateContinuous(false, null);
      return;
    }

    // Attract-mode live AI race behind title screen
    if (state.phase === 'demo') {
      for (var d = 0; d < state.cars.length; d++) {
        var dc = state.cars[d];
        var dIn = computeAIInput(dc, state.track, { dt: dt, rubberBand: false });
        stepCar(dc, state.track, dIn, dt, state.animTime, { allowFinish: false });
        stampSkidmark(dc);
        if (dc.drifting && dc.speed > 170) spawnDriftFX(dc);
        if (dc.boostTimer > 0) spawnBoostFlames(dc);
      }
      resolveCarCollisions(state.cars);
      updateCamera(state.cars[0], dt, 0.72);
      sound.updateContinuous(false, null);
      return;
    }

    // License Earned celebration transition -> launch Race 1!
    if (state.phase === 'license') {
      state.licenseTimer -= dt;
      // Gently coast player car forward
      var lp = state.player;
      stepCar(lp, state.track, { throttle: 0, brake: 0.35, steer: 0, drift: false }, dt, state.raceTime, { allowFinish: false });
      updateCamera(lp, dt, 0.88);
      sound.updateContinuous(false, null);
      if (state.licenseTimer <= 0) {
        startSession('gp', 0);
      }
      return;
    }

    // Countdown gantry (3 - 2 - 1 - GO!)
    if (state.phase === 'countdown') {
      state.countdownTimer -= dt;
      var stage = state.countdownTimer > 1.85 ? 0 : state.countdownTimer > 1.1 ? 1 : state.countdownTimer > 0.35 ? 2 : 3;
      if (stage !== state.countdownStage) {
        state.countdownStage = stage;
        if (ui.light0) ui.light0.className = 'light' + (stage === 3 ? ' green' : stage >= 0 ? ' red' : '');
        if (ui.light1) ui.light1.className = 'light' + (stage === 3 ? ' green' : stage >= 1 ? ' red' : '');
        if (ui.light2) ui.light2.className = 'light' + (stage === 3 ? ' green' : stage >= 2 ? ' red' : '');
        if (ui.countdownText) {
          ui.countdownText.textContent = stage === 3 ? 'GO!' : String(3 - stage);
          ui.countdownText.classList.toggle('go', stage === 3);
        }
        sound.playCountdown(stage === 3);
      }
      // Subtle rev feedback on gas while waiting
      var pInRev = readPlayerInput();
      state.player.throttleInput = pInRev.throttle;
      state.player.rpm = lerp(state.player.rpm, pInRev.throttle > 0 ? 0.82 : 0.16, dt * 8);
      sound.updateContinuous(true, state.player);
      updateCamera(state.player, dt, 0.96);

      if (state.countdownTimer <= 0) {
        state.phase = 'racing';
        if (ui.countdown) ui.countdown.classList.add('hidden');
      }
      return;
    }

    // Active Racing / Tutorial
    state.raceTime += dt;
    var playerProgress = state.player ? state.player.totalProgress : 0;

    for (var i = 0; i < state.cars.length; i++) {
      var car = state.cars[i];
      var prevS = car.trackS;
      var inp = car.isPlayer
        ? readPlayerInput()
        : computeAIInput(car, state.track, { dt: dt, rubberBand: true, playerProgress: playerProgress });
      var ev = stepCar(car, state.track, inp, dt, state.raceTime, {
        allowFinish: state.mode !== 'tutorial'
      });

      stampSkidmark(car);
      if (car.drifting && car.speed > 150) spawnDriftFX(car);
      if (car.boostTimer > 0) spawnBoostFlames(car);

      if (car.isPlayer) {
        if (ev.driftTierUp > 0) {
          sound.playDriftTier(ev.driftTierUp);
        }
        if (ev.turboReleased) {
          sound.playTurbo(ev.turboReleased.tier);
          state.shake = Math.max(state.shake, 4 + ev.turboReleased.tier * 2.5);
          state.speedLineAlpha = Math.max(state.speedLineAlpha, 0.45 + ev.turboReleased.tier * 0.18);
          var tone = ev.turboReleased.tier === 3 ? 'lime' : ev.turboReleased.tier === 2 ? 'amber' : '';
          showToast(ev.turboReleased.name + ' TURBO!', tone, 0.9);
          spawnBurst(car.x, car.y, ev.turboReleased.color, 12 + ev.turboReleased.tier * 4, 210);
          if (state.mode === 'tutorial' && state.tutorial.step === 3 && !state.tutorial.boostHit) {
            state.tutorial.boostHit = true;
            updateTutorialUI();
          }
        }
        if (ev.boostPadHit) {
          sound.playBoostPad();
          state.shake = Math.max(state.shake, 5.5);
          state.speedLineAlpha = Math.max(state.speedLineAlpha, 0.72);
          spawnBurst(ev.boostPadHit.x, ev.boostPadHit.y, state.track.palette.accent, 14, 230);
        }
        if (ev.wallHitSpeed > 45) {
          sound.playBump(ev.wallHitSpeed);
          state.shake = Math.max(state.shake, clamp(ev.wallHitSpeed / 40, 2, 7));
          spawnBurst(car.x, car.y, '#fbbf24', 8, 170);
        }
        if (ev.wrongWay) {
          sound.playWrongWay();
        }
        if (ui.wrongWay) {
          ui.wrongWay.classList.toggle('hidden', !ev.wrongWay || state.mode === 'tutorial');
        }

        // Checkpoint split delta vs saved PB or par
        if (ev.checkpointHit >= 0 && state.mode !== 'tutorial') {
          var idxSplit = (car.lap - 1) * PHYSICS.checkpointCount + ev.checkpointHit;
          state.runSectorSplits[idxSplit] = state.raceTime;
          var refTime = null;
          if (state.pbSectorSplits && state.pbSectorSplits[idxSplit] !== undefined) {
            refTime = state.pbSectorSplits[idxSplit];
          } else {
            var fracLap = (ev.checkpointHit + 1) / (PHYSICS.checkpointCount + 1);
            refTime = ((car.lap - 1) + fracLap) * (state.pbBestLap || state.track.parLap);
          }
          state.deltaVal = state.raceTime - refTime;
          state.deltaTimer = 2.1;
          if (ui.hudDelta) {
            ui.hudDelta.textContent = formatDelta(state.deltaVal);
            ui.hudDelta.classList.toggle('slow', state.deltaVal > 0);
            ui.hudDelta.classList.remove('hidden');
          }
        }

        if (ev.lapCompleted && !ev.raceFinished) {
          var isFinal = car.lap === state.track.laps;
          sound.playLap(isFinal);
          showToast(isFinal ? 'FINAL LAP!' : 'LAP ' + car.lap + ' / ' + state.track.laps, isFinal ? 'lime' : '', 1.65);
        }

        // Time Trial ghost recording
        if (state.mode === 'tt' && !car.finished) {
          state.ghostRecordTimer += dt;
          if (state.ghostRecordTimer >= 0.06) {
            state.ghostRecordTimer = 0;
            state.ghostSamples.push([
              Math.round(state.raceTime * 1000) / 1000,
              Math.round(car.x),
              Math.round(car.y),
              Math.round(car.angle * 100) / 100,
              car.driftTier
            ]);
          }
        }

        // Driving School interactive tutorial progression
        if (state.mode === 'tutorial') {
          updateTutorialStep(car, prevS, dt);
        }

        if (ev.raceFinished) {
          handleRaceFinish();
          return;
        }
      }
    }

    // Car-to-car collisions
    var hits = resolveCarCollisions(state.cars);
    for (var h = 0; h < hits.length; h++) {
      var ht = hits[h];
      if (ht.speed > 35) {
        spawnBurst(ht.x, ht.y, '#fde047', 6, 140);
        if (ht.a.isPlayer || ht.b.isPlayer) {
          sound.playBump(ht.speed * 1.15);
          state.shake = Math.max(state.shake, clamp(ht.speed / 45, 2, 6));
        }
      }
    }

    // Speed-line fade
    var boostTarget = state.player.boostTimer > 0 ? 0.52 : clamp((state.player.speed - 515) / 260, 0, 0.35);
    state.speedLineAlpha = lerp(state.speedLineAlpha, boostTarget, clamp(dt * 6, 0, 1));

    updateCamera(state.player, dt, null);
    sound.updateContinuous(true, state.player);
  }

  function updateTutorialStep(car, prevS, dt) {
    var t = state.tutorial;
    var stepDist = Math.hypot(car.x - t.prevX, car.y - t.prevY);
    t.prevX = car.x;
    t.prevY = car.y;
    if (t.encourageTimer > 0) t.encourageTimer = Math.max(0, t.encourageTimer - dt);

    if (t.step === 1) {
      t.startDist += stepDist;
      var prog1 = clamp((t.startDist / 340) * 0.6 + (car.speed / 260) * 0.4, 0, 1);
      if (ui.tutMeterFill) ui.tutMeterFill.style.width = (prog1 * 100).toFixed(0) + '%';
      if (t.startDist >= 300 && car.speed >= 210) {
        t.step = 2;
        sound.playDriftTier(1);
        updateTutorialUI();
      }
    } else if (t.step === 2) {
      var chargeProg = clamp(car.driftCharge / PHYSICS.tierThresholds[1], 0, 1);
      if (ui.tutMeterFill) ui.tutMeterFill.style.width = (chargeProg * 100).toFixed(0) + '%';
      if (car.driftTier >= 2) {
        t.amberHit = true;
        t.step = 3;
        sound.playDriftTier(2);
        updateTutorialUI();
      } else if (!car.drifting && car.prevDriftInput) {
        t.encourageTimer = 2.0;
        updateTutorialUI();
      }
    } else if (t.step === 3) {
      var L = state.track.totalLength;
      if (ui.tutMeterFill) {
        var rem = wrapDist(0 - car.trackS, L);
        var p3 = t.boostHit ? clamp(1 - Math.abs(rem) / 1400, 0.35, 1) : 0.25;
        ui.tutMeterFill.style.width = (p3 * 100).toFixed(0) + '%';
      }
      // Crossed the Start/Finish gate moving forward after igniting turbo!
      var crossedSF = prevS > L * 0.65 && car.trackS < L * 0.35;
      if (crossedSF && t.boostHit) {
        storage.set('tutorial_done', true);
        state.phase = 'license';
        state.licenseTimer = 2.15;
        if (ui.tutBanner) ui.tutBanner.classList.add('hidden');
        if (ui.licenseBanner) ui.licenseBanner.classList.remove('hidden');
        sound.playFinish(true);
        spawnFinishConfetti(car.x, car.y);
      }
    }
  }

  function updateCamera(target, dt, fixedZoom) {
    if (!target) return;
    var lookDist = clamp(target.speed * 0.24, 24, 155);
    var lookX = target.x + Math.cos(target.angle) * lookDist + target.vx * 0.08;
    var lookY = target.y + Math.sin(target.angle) * lookDist + target.vy * 0.08;
    var smooth = 1 - Math.exp(-6.5 * dt);
    state.camX = lerp(state.camX, lookX, smooth);
    state.camY = lerp(state.camY, lookY, smooth);

    var targetZoom = fixedZoom !== null
      ? fixedZoom
      : clamp(1.03 - (target.speed / 740) * 0.22 - (target.boostTimer > 0 ? 0.05 : 0), 0.72, 1.04);
    // Keep camera nicely framed on narrower viewports
    var fitScale = clamp(Math.min(state.viewW / 1180, state.viewH / 660), 0.72, 1.15);
    state.camZoom = lerp(state.camZoom, targetZoom * fitScale, 1 - Math.exp(-4.5 * dt));
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  function getInterpolatedGhost(t) {
    var gs = state.pbGhost;
    if (!gs || gs.length < 2) return null;
    if (t <= gs[0][0]) return null;
    var last = gs[gs.length - 1];
    if (t >= last[0]) return { x: last[1], y: last[2], angle: last[3], tier: last[4] };

    // Binary search
    var lo = 0, hi = gs.length - 1;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (gs[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    var a = gs[lo];
    var b = gs[hi];
    var frac = (b[0] - a[0]) > 1e-4 ? (t - a[0]) / (b[0] - a[0]) : 0;
    return {
      x: lerp(a[1], b[1], frac),
      y: lerp(a[2], b[2], frac),
      angle: a[3] + wrapAngle(b[3] - a[3]) * frac,
      tier: a[4]
    };
  }

  function drawBoostPads(track, t) {
    for (var i = 0; i < track.boostPads.length; i++) {
      var p = track.boostPads[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      // Glowing housing
      ctx.fillStyle = 'rgba(8, 15, 28, 0.85)';
      ctx.strokeStyle = track.palette.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-p.halfLen, -p.halfWid, p.halfLen * 2, p.halfWid * 2, 6);
      ctx.fill();
      ctx.stroke();

      // Animated chevrons
      for (var c = 0; c < 4; c++) {
        var cx = -p.halfLen + 14 + c * 21;
        var phase = ((t * 6 - c * 0.45) % 1 + 1) % 1;
        ctx.strokeStyle = phase > 0.45 ? '#ecfccb' : track.palette.accent;
        ctx.globalAlpha = 0.45 + 0.55 * phase;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 8, -p.halfWid + 9);
        ctx.lineTo(cx + 6, 0);
        ctx.lineTo(cx - 8, p.halfWid - 9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawStartGantry(track, t, highlightLime) {
    var sf = track.samples[0];
    ctx.save();
    ctx.translate(sf.x, sf.y);
    ctx.rotate(Math.atan2(sf.ty, sf.tx));

    var hw = track.halfWidth;
    if (highlightLime) {
      var pulse = 0.35 + 0.25 * Math.sin(t * 9);
      ctx.fillStyle = 'rgba(163, 230, 53, ' + pulse.toFixed(2) + ')';
      ctx.fillRect(-26, -hw, 52, hw * 2);
    }

    // Overhead slim gantry bar glow
    ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
    ctx.fillRect(-6, -hw - 26, 12, hw * 2 + 52);
    ctx.strokeStyle = highlightLime ? '#a3e635' : track.palette.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(-6, -hw - 26, 12, hw * 2 + 52);

    // Gantry pillar caps
    for (var s = -1; s <= 1; s += 2) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, s * (hw + 26), 14, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = highlightLime ? '#a3e635' : track.palette.accent;
      ctx.beginPath();
      ctx.arc(0, s * (hw + 26), 7, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTutorialGuide(track, t) {
    var startS = track.totalLength * 0.74;
    var step = 95;
    var color = state.tutorial.step === 3 ? '#a3e635' : state.tutorial.step === 2 ? '#fbbf24' : '#38bdf8';
    ctx.save();
    for (var s = startS; s < track.totalLength + 20; s += step) {
      var sm = sampleAtS(track, s);
      var phase = ((t * 3.8 - s / 360) % 1 + 1) % 1;
      ctx.save();
      ctx.translate(sm.x, sm.y);
      ctx.rotate(Math.atan2(sm.ty, sm.tx));
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28 + 0.62 * phase;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -24);
      ctx.lineTo(14, 0);
      ctx.lineTo(-14, 24);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawGhostCar(g) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);
    ctx.globalAlpha = 0.48;
    ctx.strokeStyle = '#67e8f9';
    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-21, -11, 42, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-6, -8, 15, 16, 3);
    ctx.fill();
    ctx.restore();
  }

  function drawCar(car, t) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    // Subtle headlight beams
    var beamGrad = ctx.createLinearGradient(18, 0, 120, 0);
    beamGrad.addColorStop(0, 'rgba(255, 250, 220, 0.20)');
    beamGrad.addColorStop(1, 'rgba(255, 250, 220, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(18, -9);
    ctx.lineTo(118, -32);
    ctx.lineTo(118, 32);
    ctx.lineTo(18, 9);
    ctx.closePath();
    ctx.fill();

    // Soft contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.roundRect(-20, -10, 44, 25, 7);
    ctx.fill();

    // Neon underglow intensifies with drift charge or boost!
    var glowColor = car.boostTimer > 0
      ? car.boostColor
      : car.driftTier === 3
        ? '#a3e635'
        : car.driftTier === 2
          ? '#fbbf24'
          : car.driftTier === 1
            ? '#38bdf8'
            : car.color;
    var glowAlpha = (car.boostTimer > 0 ? 0.55 : car.driftTier > 0 ? 0.42 + car.driftTier * 0.08 : (car.isPlayer ? 0.26 : 0.14));
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = glowAlpha;
    ctx.beginPath();
    ctx.roundRect(-25, -16, 50, 32, 12);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Animated turbo exhaust flames
    if (car.boostTimer > 0) {
      var fl = 16 + Math.sin(t * 58) * 6;
      ctx.fillStyle = car.boostColor;
      ctx.beginPath();
      ctx.moveTo(-21, -8);
      ctx.lineTo(-21 - fl, -5);
      ctx.lineTo(-21, -2);
      ctx.moveTo(-21, 2);
      ctx.lineTo(-21 - fl, 5);
      ctx.lineTo(-21, 8);
      ctx.fill();
    }

    // Wheels (front wheels visibly turn!)
    var wheels = [
      { x: 12, y: -11.5, steer: true },
      { x: 12, y: 11.5, steer: true },
      { x: -12, y: -11.5, steer: false },
      { x: -12, y: 11.5, steer: false }
    ];
    ctx.fillStyle = '#0b0e14';
    for (var wi = 0; wi < 4; wi++) {
      var w = wheels[wi];
      ctx.save();
      ctx.translate(w.x, w.y);
      if (w.steer) ctx.rotate(car.steerVisual * 0.42);
      ctx.fillRect(-5.5, -2.8, 11, 5.6);
      ctx.restore();
    }

    // Main GT/Rally chassis body
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-22, -11.5, 44, 23, 6);
    ctx.fill();

    // Nose wedge highlight
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(4, -10.5, 17, 21, [2, 6, 6, 2]);
    ctx.fill();

    // Twin racing stripes
    ctx.fillStyle = car.stripe;
    ctx.fillRect(-20, -3.5, 40, 2.5);
    ctx.fillRect(-20, 1, 40, 2.5);

    // Cockpit tinted glass
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.roundRect(-8, -8.2, 18, 16.4, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.beginPath();
    ctx.moveTo(2, -7.2);
    ctx.lineTo(8, -5.5);
    ctx.lineTo(8, 5.5);
    ctx.lineTo(2, 7.2);
    ctx.closePath();
    ctx.fill();

    // Rear spoiler wing
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-22.5, -13, 5.5, 26);
    ctx.fillStyle = glowColor;
    ctx.fillRect(-22, -12, 2.5, 24);

    // Brake / drift tail lights
    var braking = car.brakeInput > 0.1 || car.drifting;
    ctx.fillStyle = braking ? '#ff2a55' : '#991b1b';
    ctx.fillRect(-23, -9.5, 2.5, 5);
    ctx.fillRect(-23, 4.5, 2.5, 5);

    // Player crown triangle subtly above roof on busy packs
    ctx.restore();

    if (car.isPlayer && state.mode === 'gp') {
      ctx.save();
      ctx.translate(car.x, car.y - 26);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(-5, -3);
      ctx.lineTo(5, -3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function renderMainCanvas() {
    var dpr = state.dpr;
    var w = state.viewW;
    var h = state.viewH;
    var track = state.track;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = track.palette.bg;
    ctx.fillRect(0, 0, w, h);

    var shX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;
    var shY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;

    ctx.save();
    ctx.translate(w * 0.5 + shX, h * 0.5 + shY);
    ctx.scale(state.camZoom, state.camZoom);
    ctx.translate(-state.camX, -state.camY);

    // 1. Baked track surface + scenery
    if (state.bakeCanvas) {
      ctx.drawImage(
        state.bakeCanvas,
        -state.bakeOffsetX,
        -state.bakeOffsetY,
        state.bakeCanvas.width / state.bakeScale,
        state.bakeCanvas.height / state.bakeScale
      );
    }

    // 2. Persistent tire skidmarks
    if (state.skidCanvas) {
      ctx.drawImage(
        state.skidCanvas,
        -state.bakeOffsetX,
        -state.bakeOffsetY,
        state.skidCanvas.width / state.bakeScale,
        state.skidCanvas.height / state.bakeScale
      );
    }

    // 3. Tutorial racing guide chevrons
    if (state.mode === 'tutorial' && state.screen === 'race') {
      drawTutorialGuide(track, state.animTime);
    }

    // 4. Boost pads & animated Start/Finish gantry
    drawBoostPads(track, state.animTime);
    drawStartGantry(track, state.animTime, state.mode === 'tutorial' && state.tutorial.step === 3 && state.tutorial.boostHit);

    // 5. Particles beneath/behind cars
    for (var i = 0; i < state.particles.length; i++) {
      var pt = state.particles[i];
      var alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === 'smoke') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, TWO_PI);
        ctx.fill();
      } else if (pt.kind === 'spark') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = pt.r;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - pt.vx * 0.032, pt.y - pt.vy * 0.032);
        ctx.stroke();
      } else if (pt.kind === 'flame') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, TWO_PI);
        ctx.fill();
      } else if (pt.kind === 'confetti') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.r, -pt.r * 0.45, pt.r * 2, pt.r * 0.9);
      }
      ctx.restore();
    }

    // 6. Personal Best Ghost in Time Trial
    if (state.mode === 'tt' && state.pbGhost && state.phase === 'racing') {
      var ghost = getInterpolatedGhost(state.raceTime);
      if (ghost) drawGhostCar(ghost);
    }

    // 7. Cars (draw rivals first, player cleanly on top!)
    for (var ci = state.cars.length - 1; ci >= 0; ci--) {
      if (!state.cars[ci].isPlayer) drawCar(state.cars[ci], state.animTime);
    }
    if (state.player) {
      drawCar(state.player, state.animTime);
    }

    ctx.restore();

    // 8. Screen-space ambient snow/embers
    if (state.ambient.length) {
      ctx.save();
      ctx.fillStyle = state.track.theme === 'glacier' ? '#f0f9ff' : '#fb923c';
      for (var ai = 0; ai < state.ambient.length; ai++) {
        var ap = state.ambient[ai];
        ctx.globalAlpha = ap.a;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, ap.r, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Radial turbo speed lines
    if (state.speedLineAlpha > 0.04 && state.screen === 'race') {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.strokeStyle = (state.player && state.player.boostTimer > 0) ? state.player.boostColor : '#e0f2fe';
      ctx.globalAlpha = state.speedLineAlpha * 0.45;
      ctx.lineWidth = 2;
      var outerR = Math.hypot(w, h) * 0.56;
      for (var s = 0; s < 18; s++) {
        var ang = (s / 18) * TWO_PI + ((state.animTime * 9) % 1) * 0.2;
        var innerR = outerR * (0.58 + (s % 3) * 0.07);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * innerR, Math.sin(ang) * innerR);
        ctx.lineTo(Math.cos(ang) * outerR, Math.sin(ang) * outerR);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function renderMinimap() {
    if (!mmCtx || !ui.minimap) return;
    var dpr = state.dpr;
    var w = ui.minimap.width / dpr;
    var h = ui.minimap.height / dpr;
    var track = state.track;
    var b = track.bounds;

    mmCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mmCtx.clearRect(0, 0, w, h);

    var pad = 12;
    var scale = Math.min((w - pad * 2) / (b.width - 560), (h - pad * 2 - 8) / (b.height - 560));
    var cx = (b.minX + b.maxX) * 0.5;
    var cy = (b.minY + b.maxY) * 0.5;

    function mx(wx) { return w * 0.5 + (wx - cx) * scale; }
    function my(wy) { return (h - 6) * 0.5 + (wy - cy) * scale; }

    mmCtx.lineJoin = 'round';
    mmCtx.lineCap = 'round';
    mmCtx.beginPath();
    for (var i = 0; i < track.sampleCount; i += 2) {
      var sm = track.samples[i];
      if (i === 0) mmCtx.moveTo(mx(sm.x), my(sm.y));
      else mmCtx.lineTo(mx(sm.x), my(sm.y));
    }
    mmCtx.closePath();
    mmCtx.strokeStyle = 'rgba(255,255,255,0.22)';
    mmCtx.lineWidth = 7;
    mmCtx.stroke();
    mmCtx.strokeStyle = track.palette.accent;
    mmCtx.lineWidth = 2.5;
    mmCtx.stroke();

    // Start tick
    var sf = track.samples[0];
    mmCtx.fillStyle = '#ffffff';
    mmCtx.beginPath();
    mmCtx.arc(mx(sf.x), my(sf.y), 3.2, 0, TWO_PI);
    mmCtx.fill();

    // Ghost dot in Time Trial
    if (state.mode === 'tt' && state.pbGhost && state.phase === 'racing') {
      var g = getInterpolatedGhost(state.raceTime);
      if (g) {
        mmCtx.fillStyle = 'rgba(103, 232, 249, 0.72)';
        mmCtx.beginPath();
        mmCtx.arc(mx(g.x), my(g.y), 3.2, 0, TWO_PI);
        mmCtx.fill();
      }
    }

    // Rival dots
    for (var r = 0; r < state.cars.length; r++) {
      var c = state.cars[r];
      if (c.isPlayer) continue;
      mmCtx.fillStyle = c.color;
      mmCtx.beginPath();
      mmCtx.arc(mx(c.x), my(c.y), 3.2, 0, TWO_PI);
      mmCtx.fill();
    }

    // Player directional triangle
    if (state.player) {
      mmCtx.save();
      mmCtx.translate(mx(state.player.x), my(state.player.y));
      mmCtx.rotate(state.player.angle);
      mmCtx.fillStyle = '#ffffff';
      mmCtx.strokeStyle = '#05101a';
      mmCtx.lineWidth = 1.2;
      mmCtx.beginPath();
      mmCtx.moveTo(6, 0);
      mmCtx.lineTo(-4.5, -4);
      mmCtx.lineTo(-2.5, 0);
      mmCtx.lineTo(-4.5, 4);
      mmCtx.closePath();
      mmCtx.fill();
      mmCtx.stroke();
      mmCtx.restore();
    }
  }

  function updateHUD() {
    var p = state.player;
    if (!p || state.screen === 'title') return;

    var standings = getStandings();
    var pos = standings.indexOf(p) + 1;

    if (ui.hudPos) ui.hudPos.textContent = state.mode === 'tt' ? 'TT' : state.mode === 'tutorial' ? 'DS' : String(pos);
    if (ui.hudPosTotal) ui.hudPosTotal.textContent = state.mode === 'tt' ? 'SOLO' : state.mode === 'tutorial' ? 'DRILL' : '/4';
    if (ui.hudLapLabel) ui.hudLapLabel.textContent = state.mode === 'tutorial' ? 'STEP' : 'LAP';
    if (ui.hudLap) {
      ui.hudLap.textContent = state.mode === 'tutorial'
        ? (state.tutorial.step + '/3')
        : (Math.min(p.lap, state.track.laps) + '/' + state.track.laps);
    }
    if (ui.hudTimer) ui.hudTimer.textContent = formatTime(state.raceTime);
    if (ui.hudSpeed) ui.hudSpeed.textContent = String(Math.round(Math.abs(p.forwardSpeed) * PHYSICS.speedToKmh));
    if (ui.hudGear) ui.hudGear.textContent = p.gear;
    if (ui.hudRpm) ui.hudRpm.style.width = (p.rpm * 100).toFixed(0) + '%';

    // Drift charge 3-segment gauge (Blue -> Amber -> Lime!)
    var th = PHYSICS.tierThresholds;
    var ch = p.drifting ? p.driftCharge : (p.boostTimer > 0 ? th[2] : 0);
    if (ui.driftFill1) ui.driftFill1.style.width = (clamp(ch / th[0], 0, 1) * 100).toFixed(0) + '%';
    if (ui.driftFill2) ui.driftFill2.style.width = (clamp((ch - th[0]) / (th[1] - th[0]), 0, 1) * 100).toFixed(0) + '%';
    if (ui.driftFill3) ui.driftFill3.style.width = (clamp((ch - th[1]) / (th[2] - th[1]), 0, 1) * 100).toFixed(0) + '%';

    if (ui.hudDriftPill) {
      if (p.boostTimer > 0) {
        ui.hudDriftPill.textContent = 'TURBO!';
        ui.hudDriftPill.className = 'drift-tier-pill tier-3';
      } else if (p.driftTier === 3) {
        ui.hudDriftPill.textContent = 'LIME MAX!';
        ui.hudDriftPill.className = 'drift-tier-pill tier-3';
      } else if (p.driftTier === 2) {
        ui.hudDriftPill.textContent = 'AMBER!';
        ui.hudDriftPill.className = 'drift-tier-pill tier-2';
      } else if (p.driftTier === 1) {
        ui.hudDriftPill.textContent = 'BLUE';
        ui.hudDriftPill.className = 'drift-tier-pill tier-1';
      } else {
        ui.hudDriftPill.textContent = p.drifting ? 'CHARGING...' : 'HOLD SPACE';
        ui.hudDriftPill.className = 'drift-tier-pill';
      }
    }

    renderMinimap();
  }

  // ---------------------------------------------------------------------------
  // Track Selector Cards + Live Spline Mini-Thumbnails
  // ---------------------------------------------------------------------------
  function drawTrackThumb(canvas, track) {
    var c = canvas.getContext ? canvas.getContext('2d') : null;
    if (!c) return;
    var dpr = clamp((window && window.devicePixelRatio) ? window.devicePixelRatio : 1, 1, 2);
    var w = 82;
    var h = 54;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = track.palette.bg;
    c.fillRect(0, 0, w, h);

    var b = track.bounds;
    var scale = Math.min((w - 14) / (b.width - 540), (h - 12) / (b.height - 540));
    var cx = (b.minX + b.maxX) * 0.5;
    var cy = (b.minY + b.maxY) * 0.5;

    c.beginPath();
    for (var i = 0; i < track.sampleCount; i += 3) {
      var sm = track.samples[i];
      var px = w * 0.5 + (sm.x - cx) * scale;
      var py = h * 0.5 + (sm.y - cy) * scale;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = track.palette.accent;
    c.lineWidth = 2.6;
    c.stroke();
  }

  function renderTrackCards() {
    if (!ui.trackGrid) return;
    ui.trackGrid.innerHTML = '';
    state.thumbCanvases = [];

    for (var i = 0; i < TRACKS.length; i++) {
      (function (idx) {
        var tr = TRACKS[idx];
        var rec = getTrackRecord(tr.id);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'track-card' + (idx === state.trackIdx ? ' selected' : '');
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', idx === state.trackIdx ? 'true' : 'false');
        btn.style.setProperty('--card-accent', tr.palette.accent);

        var thumb = document.createElement('canvas');
        thumb.className = 'track-thumb';
        drawTrackThumb(thumb, tr);
        btn.appendChild(thumb);

        var meta = document.createElement('div');
        meta.className = 'track-meta';
        meta.innerHTML =
          '<div class="track-idx-row">' +
            '<span class="track-num">0' + (idx + 1) + ' • ' + (tr.grip < 0.85 ? 'ICE GRIP' : '3 LAPS') + '</span>' +
            '<span class="track-diff">' + tr.difficulty + '</span>' +
          '</div>' +
          '<div class="track-name">' + tr.name + '</div>' +
          '<div class="track-desc">' + tr.tagline + '</div>' +
          '<div class="track-best">BEST ' + formatTime(rec.bestTotal) + '</div>';
        btn.appendChild(meta);

        btn.addEventListener('click', function () {
          sound.unlock();
          sound.playClick();
          loadTrack(idx, true);
          if (state.screen === 'title') setupDemoRace();
        });

        ui.trackGrid.appendChild(btn);
        state.thumbCanvases.push(btn);
      })(i);
    }
  }

  function updateTrackCardSelection() {
    for (var i = 0; i < state.thumbCanvases.length; i++) {
      var el = state.thumbCanvases[i];
      if (!el) continue;
      el.classList.toggle('selected', i === state.trackIdx);
      el.setAttribute('aria-selected', i === state.trackIdx ? 'true' : 'false');
    }
  }

  // ---------------------------------------------------------------------------
  // Event Binding
  // ---------------------------------------------------------------------------
  function bindEvents() {
    if (window && window.addEventListener) {
      window.addEventListener('resize', resizeCanvases);
      window.addEventListener('keydown', function (e) {
        sound.unlock();
        var code = e.code || e.key;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) !== -1) {
          if (e.preventDefault) e.preventDefault();
        }
        state.keys[code] = true;

        if (e.repeat) return;

        if (code === 'KeyM') {
          sound.setMuted(!sound.muted);
          updateMuteIcons();
          return;
        }
        if (code === 'KeyR' && (state.screen === 'race' || state.screen === 'pause' || state.screen === 'finish')) {
          startSession(state.mode === 'tutorial' ? 'tutorial' : state.mode, state.trackIdx);
          return;
        }
        if ((code === 'KeyP' || code === 'Escape') && (state.screen === 'race' || state.screen === 'pause')) {
          if (state.phase !== 'license') {
            state.screen = state.screen === 'pause' ? 'race' : 'pause';
            syncScreens();
          }
          return;
        }
        if (code === 'Enter' && state.screen === 'title') {
          handlePlayClick();
        }
      });

      window.addEventListener('keyup', function (e) {
        var code = e.code || e.key;
        state.keys[code] = false;
      });
    }

    function handlePlayClick() {
      sound.unlock();
      sound.playClick();
      var tutDone = !!storage.get('tutorial_done', false);
      if (!tutDone) {
        startSession('tutorial', 0);
      } else {
        startSession(state.mode === 'tt' ? 'tt' : 'gp', state.trackIdx);
      }
    }

    if (ui.modeGP) {
      ui.modeGP.addEventListener('click', function () {
        sound.unlock();
        sound.playClick();
        state.mode = 'gp';
        ui.modeGP.classList.add('active');
        ui.modeGP.setAttribute('aria-selected', 'true');
        if (ui.modeTT) {
          ui.modeTT.classList.remove('active');
          ui.modeTT.setAttribute('aria-selected', 'false');
        }
      });
    }
    if (ui.modeTT) {
      ui.modeTT.addEventListener('click', function () {
        sound.unlock();
        sound.playClick();
        state.mode = 'tt';
        ui.modeTT.classList.add('active');
        ui.modeTT.setAttribute('aria-selected', 'true');
        if (ui.modeGP) {
          ui.modeGP.classList.remove('active');
          ui.modeGP.setAttribute('aria-selected', 'false');
        }
      });
    }

    if (ui.btnPlay) ui.btnPlay.addEventListener('click', handlePlayClick);
    if (ui.btnTutorial) {
      ui.btnTutorial.addEventListener('click', function () {
        sound.unlock();
        sound.playClick();
        startSession('tutorial', 0);
      });
    }
    if (ui.btnHudTut) {
      ui.btnHudTut.addEventListener('click', function () {
        sound.unlock();
        sound.playClick();
        startSession('tutorial', 0);
      });
    }
    if (ui.btnTutSkip) {
      ui.btnTutSkip.addEventListener('click', function () {
        sound.unlock();
        sound.playClick();
        storage.set('tutorial_done', true);
        startSession(state.mode === 'tt' ? 'tt' : 'gp', state.trackIdx);
      });
    }
    if (ui.btnHudRestart) {
      ui.btnHudRestart.addEventListener('click', function () {
        sound.unlock();
        sound.playClick();
        startSession(state.mode, state.trackIdx);
      });
    }
    if (ui.btnHudPause) {
      ui.btnHudPause.addEventListener('click', function () {
        sound.unlock();
        sound.playClick();
        if (state.screen === 'race' && state.phase !== 'license') {
          state.screen = 'pause';
          syncScreens();
        }
      });
    }
    [ui.btnHudMute, ui.btnTitleMute, ui.btnPauseMute].forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener('click', function () {
        sound.unlock();
        sound.setMuted(!sound.muted);
        updateMuteIcons();
      });
    });

    if (ui.btnResume) {
      ui.btnResume.addEventListener('click', function () {
        sound.playClick();
        state.screen = 'race';
        syncScreens();
      });
    }
    if (ui.btnPauseRestart) {
      ui.btnPauseRestart.addEventListener('click', function () {
        sound.playClick();
        startSession(state.mode, state.trackIdx);
      });
    }
    if (ui.btnPauseTracks) {
      ui.btnPauseTracks.addEventListener('click', function () {
        sound.playClick();
        renderTrackCards();
        setupDemoRace();
      });
    }
    if (ui.btnRetry) {
      ui.btnRetry.addEventListener('click', function () {
        sound.playClick();
        startSession(state.mode, state.trackIdx);
      });
    }
    if (ui.btnNextRace) {
      ui.btnNextRace.addEventListener('click', function () {
        sound.playClick();
        var nextIdx = state.trackIdx < TRACKS.length - 1 ? state.trackIdx + 1 : 0;
        startSession(state.mode === 'tutorial' ? 'gp' : state.mode, nextIdx);
      });
    }
    if (ui.btnFinishTracks) {
      ui.btnFinishTracks.addEventListener('click', function () {
        sound.playClick();
        renderTrackCards();
        setupDemoRace();
      });
    }

    // Touch buttons
    function bindTouch(el, field) {
      if (!el) return;
      el.addEventListener('pointerdown', function (e) {
        sound.unlock();
        if (e.preventDefault) e.preventDefault();
        state.touch[field] = true;
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (evName) {
        el.addEventListener(evName, function () {
          state.touch[field] = false;
        });
      });
    }
    bindTouch(ui.touchLeft, 'left');
    bindTouch(ui.touchRight, 'right');
    bindTouch(ui.touchDrift, 'drift');
    bindTouch(ui.touchGas, 'gas');
  }

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------
  var FIXED_DT = 1 / 60;

  function frame(ts) {
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    var rawDt = (ts - state.lastFrameTs) / 1000;
    state.lastFrameTs = ts;
    var dt = clamp(rawDt, 0, 0.05);

    state.acc += dt;
    while (state.acc >= FIXED_DT) {
      stepSimulation(FIXED_DT);
      state.acc -= FIXED_DT;
    }

    renderMainCanvas();

    state.hudTick++;
    if (state.hudTick % 2 === 0 && state.screen === 'race') {
      updateHUD();
    }

    if (typeof window !== 'undefined' && window.requestAnimationFrame) {
      window.requestAnimationFrame(frame);
    }
  }

  function boot() {
    resizeCanvases();
    loadTrack(0, false);
    renderTrackCards();
    bindEvents();
    setupDemoRace();
    updateMuteIcons();
    renderMainCanvas();
    if (typeof window !== 'undefined' && window.requestAnimationFrame) {
      window.requestAnimationFrame(frame);
    }
  }

  if (document.readyState === 'loading' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(this);
