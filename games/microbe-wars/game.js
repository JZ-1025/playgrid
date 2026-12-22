/* ============================================================================
 * MICROBE WARS — Bioluminescent Cell-Swarm RTS
 * Pure simulation core (`MicrobeWarsCore`) + HTML5 Canvas & Web Audio client.
 * Zero external dependencies, zero ES modules, zero network calls.
 * ============================================================================ */
(function (globalScope) {
  'use strict';

  /* ------------------------------------------------------------------------
   * PART 1: PURE SIMULATION CORE (safe under JavaScriptCore / Node / Browser)
   * ------------------------------------------------------------------------ */
  var DISH_RADIUS = 380;
  var DISH_MARGIN = 14;
  var SEND_RATIOS = [0.25, 0.5, 0.75];
  var MAX_SWARM_PACKETS = 340;
  var SOFT_SPLIT_PACKETS = 210;
  var RALLY_RADIUS = 390;

  var FACTIONS = {
    neutral: {
      id: 'neutral',
      name: 'Dormant',
      color: '#6c859e',
      mid: '#3b5166',
      core: '#c2d3e3',
      dark: '#16212c',
      glow: 'rgba(108, 133, 158, 0.24)'
    },
    player: {
      id: 'player',
      name: 'Teal',
      color: '#2ef2c4',
      mid: '#12ad8d',
      core: '#d1fff4',
      dark: '#083a32',
      glow: 'rgba(46, 242, 196, 0.44)'
    },
    coral: {
      id: 'coral',
      name: 'Coral Virus',
      color: '#ff4f79',
      mid: '#c4244d',
      core: '#ffd8e2',
      dark: '#3f0e1c',
      glow: 'rgba(255, 79, 121, 0.42)'
    },
    amber: {
      id: 'amber',
      name: 'Amber Spore',
      color: '#ffb830',
      mid: '#c97b0c',
      core: '#fff0be',
      dark: '#3e2705',
      glow: 'rgba(255, 184, 48, 0.42)'
    }
  };

  var CELL_TYPES = {
    standard: {
      id: 'standard',
      label: 'Cell',
      radius: 34,
      growthRate: 0.95,
      maxCap: 40,
      hardCap: 90,
      defense: 1.0,
      spireRange: 0,
      spireRate: 0
    },
    spire: {
      id: 'spire',
      label: 'Spire',
      radius: 36,
      growthRate: 0.62,
      maxCap: 36,
      hardCap: 80,
      defense: 1.08,
      spireRange: 158,
      spireRate: 1.35
    },
    heart: {
      id: 'heart',
      label: 'Nexus',
      radius: 44,
      growthRate: 1.9,
      maxCap: 70,
      hardCap: 115,
      defense: 1.0,
      spireRange: 0,
      spireRate: 0
    },
    shield: {
      id: 'shield',
      label: 'Shield',
      radius: 38,
      growthRate: 0.8,
      maxCap: 45,
      hardCap: 95,
      defense: 1.45,
      spireRange: 0,
      spireRate: 0
    }
  };

  function cellDef(x, y, owner, type, count) {
    return { x: x, y: y, owner: owner, type: type, count: count };
  }

  /* Handcrafted Sector 0 (Interactive Tutorial) + Sectors 1..10 */
  var SECTORS = [
    {
      id: 0,
      name: 'First Mitosis',
      subtitle: 'Interactive Tutorial',
      tutorial: true,
      difficulty: 'easy',
      parGold: 45,
      parSilver: 90,
      cells: [
        cellDef(-210, 95, 'player', 'standard', 28),
        cellDef(-35, 35, 'neutral', 'standard', 6),
        cellDef(175, -20, 'coral', 'standard', 10),
        cellDef(10, -170, 'neutral', 'heart', 8)
      ]
    },
    {
      id: 1,
      name: 'Twin Colonies',
      subtitle: 'Claim the center Nexus',
      difficulty: 'easy',
      parGold: 55,
      parSilver: 95,
      cells: [
        cellDef(-255, 0, 'player', 'standard', 26),
        cellDef(255, 0, 'coral', 'standard', 22),
        cellDef(0, 0, 'neutral', 'heart', 10),
        cellDef(-115, -175, 'neutral', 'standard', 8),
        cellDef(115, -175, 'neutral', 'standard', 8),
        cellDef(-115, 175, 'neutral', 'standard', 8),
        cellDef(115, 175, 'neutral', 'standard', 8)
      ]
    },
    {
      id: 2,
      name: 'Shielded Gate',
      subtitle: 'Armored chokepoints',
      difficulty: 'easy',
      parGold: 65,
      parSilver: 110,
      cells: [
        cellDef(-268, 0, 'player', 'standard', 28),
        cellDef(268, 0, 'coral', 'standard', 26),
        cellDef(0, -125, 'neutral', 'shield', 10),
        cellDef(0, 125, 'neutral', 'shield', 10),
        cellDef(-135, -198, 'neutral', 'standard', 8),
        cellDef(135, 198, 'neutral', 'standard', 8),
        cellDef(-135, 198, 'neutral', 'heart', 12),
        cellDef(135, -198, 'neutral', 'heart', 12)
      ]
    },
    {
      id: 3,
      name: 'Tesla Petri',
      subtitle: 'Capture Spire turrets',
      difficulty: 'medium',
      parGold: 70,
      parSilver: 120,
      cells: [
        cellDef(-265, 122, 'player', 'standard', 26),
        cellDef(-265, -122, 'player', 'standard', 18),
        cellDef(265, -122, 'coral', 'standard', 26),
        cellDef(265, 122, 'coral', 'standard', 18),
        cellDef(0, -172, 'neutral', 'spire', 9),
        cellDef(0, 172, 'neutral', 'spire', 9),
        cellDef(0, 0, 'neutral', 'heart', 14),
        cellDef(-145, 0, 'neutral', 'standard', 8),
        cellDef(145, 0, 'neutral', 'standard', 8)
      ]
    },
    {
      id: 4,
      name: 'Triad Bloom',
      subtitle: 'Three-colony deadlock',
      difficulty: 'medium',
      parGold: 80,
      parSilver: 135,
      cells: [
        cellDef(0, 0, 'neutral', 'heart', 12),
        cellDef(0, 145, 'neutral', 'shield', 9),
        cellDef(-126, -72, 'neutral', 'shield', 9),
        cellDef(126, -72, 'neutral', 'shield', 9),
        cellDef(-238, 138, 'player', 'standard', 30),
        cellDef(0, -275, 'coral', 'standard', 26),
        cellDef(238, 138, 'amber', 'standard', 26),
        cellDef(0, 290, 'neutral', 'standard', 7),
        cellDef(-252, -145, 'neutral', 'standard', 7),
        cellDef(252, -145, 'neutral', 'standard', 7)
      ]
    },
    {
      id: 5,
      name: 'Orbital Ring',
      subtitle: 'Siege the inner Nexus',
      difficulty: 'medium',
      parGold: 75,
      parSilver: 125,
      cells: [
        cellDef(0, 0, 'neutral', 'heart', 15),
        cellDef(-142, 0, 'neutral', 'shield', 10),
        cellDef(142, 0, 'neutral', 'shield', 10),
        cellDef(-282, 0, 'player', 'standard', 32),
        cellDef(282, 0, 'coral', 'standard', 30),
        cellDef(-138, -238, 'neutral', 'spire', 10),
        cellDef(138, -238, 'neutral', 'standard', 9),
        cellDef(-138, 238, 'neutral', 'standard', 9),
        cellDef(138, 238, 'neutral', 'spire', 10)
      ]
    },
    {
      id: 6,
      name: 'Binary Split',
      subtitle: 'Hold the Spire bridge',
      difficulty: 'medium',
      parGold: 85,
      parSilver: 145,
      cells: [
        cellDef(0, 272, 'player', 'standard', 30),
        cellDef(-155, 235, 'player', 'standard', 16),
        cellDef(155, 235, 'player', 'standard', 16),
        cellDef(-248, -145, 'coral', 'standard', 28),
        cellDef(-110, -252, 'coral', 'standard', 18),
        cellDef(248, -145, 'amber', 'standard', 28),
        cellDef(110, -252, 'amber', 'standard', 18),
        cellDef(0, 0, 'neutral', 'spire', 10),
        cellDef(-158, 24, 'neutral', 'shield', 10),
        cellDef(158, 24, 'neutral', 'shield', 10),
        cellDef(0, -142, 'neutral', 'heart', 12)
      ]
    },
    {
      id: 7,
      name: 'Citadel Core',
      subtitle: 'Break the Coral fortress',
      difficulty: 'hard',
      parGold: 85,
      parSilver: 145,
      cells: [
        cellDef(0, 0, 'coral', 'heart', 30),
        cellDef(0, -155, 'coral', 'spire', 12),
        cellDef(0, 155, 'coral', 'spire', 12),
        cellDef(-145, 0, 'coral', 'shield', 12),
        cellDef(145, 0, 'coral', 'shield', 12),
        cellDef(-275, -125, 'player', 'standard', 26),
        cellDef(-275, 125, 'player', 'standard', 26),
        cellDef(275, -125, 'player', 'standard', 26),
        cellDef(275, 125, 'player', 'standard', 26),
        cellDef(-136, -250, 'neutral', 'heart', 9),
        cellDef(136, 250, 'neutral', 'heart', 9)
      ]
    },
    {
      id: 8,
      name: 'Amber Tide',
      subtitle: 'Topple the eastern swarm',
      difficulty: 'hard',
      parGold: 95,
      parSilver: 160,
      cells: [
        cellDef(228, 0, 'amber', 'heart', 26),
        cellDef(115, -135, 'amber', 'spire', 12),
        cellDef(252, 178, 'amber', 'standard', 18),
        cellDef(-256, 134, 'player', 'standard', 30),
        cellDef(-268, -78, 'player', 'standard', 20),
        cellDef(-142, -246, 'coral', 'standard', 28),
        cellDef(40, -278, 'coral', 'standard', 18),
        cellDef(-55, -20, 'neutral', 'heart', 12),
        cellDef(78, 122, 'neutral', 'shield', 10),
        cellDef(-108, 122, 'neutral', 'spire', 9),
        cellDef(-42, 268, 'neutral', 'standard', 8),
        cellDef(132, 272, 'neutral', 'standard', 8)
      ]
    },
    {
      id: 9,
      name: 'Bio-Grid Matrix',
      subtitle: 'Cross-firing diamond dish',
      difficulty: 'hard',
      parGold: 100,
      parSilver: 170,
      cells: [
        cellDef(0, 0, 'neutral', 'shield', 12),
        cellDef(-144, 0, 'neutral', 'heart', 11),
        cellDef(144, 0, 'neutral', 'heart', 11),
        cellDef(0, -144, 'neutral', 'spire', 10),
        cellDef(0, 144, 'neutral', 'spire', 10),
        cellDef(-144, -144, 'neutral', 'shield', 9),
        cellDef(144, -144, 'neutral', 'shield', 9),
        cellDef(-144, 144, 'neutral', 'shield', 9),
        cellDef(144, 144, 'neutral', 'shield', 9),
        cellDef(-288, 0, 'player', 'standard', 34),
        cellDef(288, 0, 'coral', 'standard', 32),
        cellDef(0, -288, 'amber', 'standard', 32),
        cellDef(0, 288, 'neutral', 'heart', 10)
      ]
    },
    {
      id: 10,
      name: 'Apex Dish',
      subtitle: 'Grand three-way finale',
      difficulty: 'hard',
      parGold: 115,
      parSilver: 195,
      cells: [
        cellDef(0, 0, 'neutral', 'heart', 18),
        cellDef(0, -148, 'neutral', 'shield', 11),
        cellDef(-128, 74, 'neutral', 'shield', 11),
        cellDef(128, 74, 'neutral', 'shield', 11),
        cellDef(0, 166, 'neutral', 'spire', 11),
        cellDef(-144, -83, 'neutral', 'spire', 11),
        cellDef(144, -83, 'neutral', 'spire', 11),
        cellDef(0, -292, 'coral', 'heart', 26),
        cellDef(-253, 146, 'player', 'heart', 28),
        cellDef(253, 146, 'amber', 'heart', 26),
        cellDef(0, 296, 'neutral', 'standard', 10),
        cellDef(-256, -148, 'neutral', 'standard', 10),
        cellDef(256, -148, 'neutral', 'standard', 10)
      ]
    }
  ];

  var SKIRMISH_MAPS = ['symmetry', 'ring', 'crossroads', 'nexus'];

  var AI_PARAMS = {
    easy: {
      interval: 2.55,
      sendRatio: 0.45,
      minLaunch: 12,
      coordAttack: false,
      smartBias: 0.65,
      jitter: 0.45
    },
    medium: {
      interval: 1.45,
      sendRatio: 0.55,
      minLaunch: 9,
      coordAttack: true,
      smartBias: 1.0,
      jitter: 0.22
    },
    hard: {
      interval: 0.88,
      sendRatio: 0.62,
      minLaunch: 7,
      coordAttack: true,
      smartBias: 1.35,
      jitter: 0.1
    }
  };

  function seededRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function generateSkirmishConfig(options) {
    var opts = options || {};
    var diff = AI_PARAMS[opts.difficulty] ? opts.difficulty : 'medium';
    var numFactions = opts.factions === 3 ? 3 : 2;
    var mapId = SKIRMISH_MAPS.indexOf(opts.mapId) >= 0 ? opts.mapId : 'symmetry';
    var rng = seededRng(opts.seed || 1337);
    var cells = [];

    if (mapId === 'symmetry') {
      if (numFactions === 2) {
        cells.push(cellDef(-268, 0, 'player', 'standard', 28));
        cells.push(cellDef(268, 0, 'coral', 'standard', 28));
        cells.push(cellDef(0, 0, 'neutral', 'heart', 12));
        cells.push(cellDef(-132, -162, 'neutral', rng() > 0.45 ? 'spire' : 'shield', 9));
        cells.push(cellDef(132, 162, 'neutral', rng() > 0.45 ? 'spire' : 'shield', 9));
        cells.push(cellDef(-132, 162, 'neutral', 'standard', 8));
        cells.push(cellDef(132, -162, 'neutral', 'standard', 8));
        cells.push(cellDef(0, -258, 'neutral', 'standard', 7));
        cells.push(cellDef(0, 258, 'neutral', 'standard', 7));
      } else {
        cells.push(cellDef(-248, 143, 'player', 'standard', 28));
        cells.push(cellDef(0, -286, 'coral', 'standard', 28));
        cells.push(cellDef(248, 143, 'amber', 'standard', 28));
        cells.push(cellDef(0, 0, 'neutral', 'heart', 14));
        cells.push(cellDef(0, 146, 'neutral', 'shield', 10));
        cells.push(cellDef(-126, -73, 'neutral', 'shield', 10));
        cells.push(cellDef(126, -73, 'neutral', 'shield', 10));
        cells.push(cellDef(0, 290, 'neutral', 'spire', 9));
        cells.push(cellDef(-252, -145, 'neutral', 'spire', 9));
        cells.push(cellDef(252, -145, 'neutral', 'spire', 9));
      }
    } else if (mapId === 'ring') {
      cells.push(cellDef(0, 0, 'neutral', 'heart', 16));
      var ringCount = numFactions === 3 ? 9 : 8;
      var ringR = 252;
      for (var i = 0; i < ringCount; i++) {
        var ang = -Math.PI / 2 + (i * Math.PI * 2) / ringCount;
        var rx = Math.round(Math.cos(ang) * ringR);
        var ry = Math.round(Math.sin(ang) * ringR);
        var owner = 'neutral';
        var type = (i % 2 === 0) ? 'standard' : (rng() > 0.5 ? 'spire' : 'shield');
        var cnt = 9;
        if (numFactions === 2) {
          if (i === 6) { owner = 'player'; type = 'standard'; cnt = 28; }
          else if (i === 2) { owner = 'coral'; type = 'standard'; cnt = 28; }
        } else {
          if (i === 6) { owner = 'player'; type = 'standard'; cnt = 28; }
          else if (i === 0) { owner = 'coral'; type = 'standard'; cnt = 28; }
          else if (i === 3) { owner = 'amber'; type = 'standard'; cnt = 28; }
        }
        cells.push(cellDef(rx, ry, owner, type, cnt));
      }
    } else if (mapId === 'crossroads') {
      cells.push(cellDef(0, 0, 'neutral', 'spire', 10));
      cells.push(cellDef(-148, 0, 'neutral', 'shield', 10));
      cells.push(cellDef(148, 0, 'neutral', 'shield', 10));
      cells.push(cellDef(0, -148, 'neutral', 'heart', 11));
      cells.push(cellDef(0, 148, 'neutral', 'heart', 11));
      if (numFactions === 2) {
        cells.push(cellDef(-286, 0, 'player', 'standard', 30));
        cells.push(cellDef(286, 0, 'coral', 'standard', 30));
        cells.push(cellDef(-158, -238, 'neutral', 'standard', 8));
        cells.push(cellDef(158, 238, 'neutral', 'standard', 8));
        cells.push(cellDef(158, -238, 'neutral', 'standard', 8));
        cells.push(cellDef(-158, 238, 'neutral', 'standard', 8));
      } else {
        cells.push(cellDef(-286, 0, 'player', 'standard', 30));
        cells.push(cellDef(286, 0, 'coral', 'standard', 30));
        cells.push(cellDef(0, -292, 'amber', 'standard', 30));
        cells.push(cellDef(-158, 238, 'neutral', 'standard', 8));
        cells.push(cellDef(158, 238, 'neutral', 'standard', 8));
      }
    } else {
      /* nexus */
      cells.push(cellDef(-140, -140, 'neutral', 'heart', 12));
      cells.push(cellDef(140, 140, 'neutral', 'heart', 12));
      cells.push(cellDef(140, -140, 'neutral', 'spire', 10));
      cells.push(cellDef(-140, 140, 'neutral', 'spire', 10));
      cells.push(cellDef(0, 0, 'neutral', 'shield', 12));
      cells.push(cellDef(-286, 0, 'player', 'heart', 24));
      cells.push(cellDef(286, 0, 'coral', 'heart', 24));
      if (numFactions === 3) {
        cells.push(cellDef(0, -288, 'amber', 'heart', 24));
        cells.push(cellDef(0, 288, 'neutral', 'standard', 9));
      } else {
        cells.push(cellDef(0, -288, 'neutral', 'standard', 9));
        cells.push(cellDef(0, 288, 'neutral', 'standard', 9));
      }
    }

    return {
      id: -1,
      name: mapId.charAt(0).toUpperCase() + mapId.slice(1),
      subtitle: 'Custom ' + numFactions + '-Faction Skirmish (' + diff + ')',
      skirmish: true,
      difficulty: diff,
      parGold: 90,
      parSilver: 150,
      cells: cells
    };
  }

  function validateSector(sector) {
    var errors = [];
    if (!sector || !Array.isArray(sector.cells) || sector.cells.length < 2) {
      return ['Sector must have at least 2 cells'];
    }
    var hasPlayer = false;
    var hasEnemy = false;
    for (var i = 0; i < sector.cells.length; i++) {
      var c = sector.cells[i];
      var typeSpec = CELL_TYPES[c.type];
      if (!typeSpec) {
        errors.push('Cell ' + i + ' invalid type: ' + c.type);
        continue;
      }
      if (!FACTIONS[c.owner]) {
        errors.push('Cell ' + i + ' invalid owner: ' + c.owner);
      }
      if (c.owner === 'player') hasPlayer = true;
      if (c.owner === 'coral' || c.owner === 'amber') hasEnemy = true;
      var distFromOrigin = Math.hypot(c.x, c.y);
      if (distFromOrigin + typeSpec.radius + DISH_MARGIN > DISH_RADIUS) {
        errors.push('Cell ' + i + ' outside dish rim (edge=' + (distFromOrigin + typeSpec.radius).toFixed(1) + ')');
      }
      if (typeof c.count !== 'number' || !isFinite(c.count) || c.count < 0) {
        errors.push('Cell ' + i + ' invalid count: ' + c.count);
      }
      for (var j = i + 1; j < sector.cells.length; j++) {
        var d = sector.cells[j];
        var dSpec = CELL_TYPES[d.type];
        if (!dSpec) continue;
        var centerDist = Math.hypot(c.x - d.x, c.y - d.y);
        var minGap = 44;
        if (centerDist < typeSpec.radius + dSpec.radius + minGap) {
          errors.push(
            'Cells ' + i + ' & ' + j + ' too close (gap=' +
            (centerDist - typeSpec.radius - dSpec.radius).toFixed(1) + ')'
          );
        }
      }
    }
    if (!hasPlayer) errors.push('Missing player cell');
    if (!hasEnemy) errors.push('Missing enemy cell');
    return errors;
  }

  function validateAllSectors() {
    var report = { valid: true, sectors: {} };
    for (var i = 0; i < SECTORS.length; i++) {
      var s = SECTORS[i];
      var errs = validateSector(s);
      report.sectors[s.id] = errs;
      if (errs.length > 0) report.valid = false;
    }
    return report;
  }

  function computeLaneControlPoint(ax, ay, bx, by, bendSign, bendScale) {
    var dx = bx - ax;
    var dy = by - ay;
    var dist = Math.hypot(dx, dy) || 1;
    var nx = -dy / dist;
    var ny = dx / dist;
    var bend = Math.min(48, Math.max(14, dist * 0.14)) * (bendScale || 1) * (bendSign || 1);
    return {
      cx: (ax + bx) * 0.5 + nx * bend,
      cy: (ay + by) * 0.5 + ny * bend,
      dist: dist
    };
  }

  function evaluateQuadraticBezier(ax, ay, cx, cy, bx, by, t) {
    var inv = 1 - t;
    return {
      x: inv * inv * ax + 2 * inv * t * cx + t * t * bx,
      y: inv * inv * ay + 2 * inv * t * cy + t * t * by
    };
  }

  function createGameState(sectorConfig, options) {
    var opts = options || {};
    var cfg = typeof sectorConfig === 'number'
      ? (SECTORS[sectorConfig] || SECTORS[1])
      : sectorConfig;

    var cells = [];
    var factionsPresent = {};
    for (var i = 0; i < cfg.cells.length; i++) {
      var def = cfg.cells[i];
      var spec = CELL_TYPES[def.type];
      factionsPresent[def.owner] = true;
      cells.push({
        id: i,
        x: def.x,
        y: def.y,
        owner: def.owner,
        type: def.type,
        count: def.count,
        radius: spec.radius,
        growthRate: spec.growthRate,
        maxCap: spec.maxCap,
        hardCap: spec.hardCap,
        defense: spec.defense,
        spireRange: spec.spireRange,
        spireRate: spec.spireRate,
        spireCooldown: 0.25 + (i % 5) * 0.08,
        wobblePhase: (i * 1.37) % (Math.PI * 2),
        wobbleAmp: 0,
        captureFlash: 0,
        hitFlash: 0,
        shieldFlash: 0,
        pulseRate: 1.55 + (i % 4) * 0.16
      });
    }

    var activeAI = {};
    var aiOrder = ['coral', 'amber'];
    if (opts.aiFactions) {
      aiOrder = opts.aiFactions;
    } else if (opts.aiPlayer) {
      aiOrder = ['player', 'coral', 'amber'];
    }
    var diff = opts.difficulty || cfg.difficulty || 'medium';
    var baseParams = AI_PARAMS[diff] || AI_PARAMS.medium;
    for (var k = 0; k < aiOrder.length; k++) {
      var fId = aiOrder[k];
      if (factionsPresent[fId]) {
        activeAI[fId] = {
          timer: (cfg.tutorial ? 3.2 : 0.75 + k * 0.35),
          difficulty: diff,
          interval: cfg.tutorial ? 3.6 : baseParams.interval,
          sendRatio: cfg.tutorial ? 0.35 : baseParams.sendRatio,
          minLaunch: cfg.tutorial ? 18 : baseParams.minLaunch,
          coordAttack: cfg.tutorial ? false : baseParams.coordAttack,
          smartBias: baseParams.smartBias,
          jitter: baseParams.jitter
        };
      }
    }

    return {
      sectorId: cfg.id,
      sectorName: cfg.name,
      sectorSubtitle: cfg.subtitle || '',
      isTutorial: Boolean(cfg.tutorial),
      isSkirmish: Boolean(cfg.skirmish),
      parGold: cfg.parGold || 70,
      parSilver: cfg.parSilver || 120,
      difficulty: diff,
      time: 0,
      paused: false,
      outcome: null, /* 'victory' | 'defeat' | null */
      winner: null,
      tutorialStep: cfg.tutorial ? 1 : 0,
      tutorialMultiSent: false,
      cells: cells,
      swarms: [],
      nextSwarmId: 1,
      ai: activeAI,
      rng: seededRng(opts.seed || (cfg.id + 101) * 7919),
      recordEvents: opts.recordEvents !== false,
      events: [],
      stats: {
        sentPlayer: 0,
        sentEnemy: 0,
        clashes: 0,
        capturesPlayer: 0,
        zaps: 0
      },
      ambientMode: Boolean(opts.ambientMode)
    };
  }

  function pushEvent(state, evt) {
    if (!state.recordEvents) return;
    if (state.events.length > 180) {
      state.events.splice(0, state.events.length - 120);
    }
    state.events.push(evt);
  }

  function computeSendCount(cell, ratio) {
    var avail = Math.floor(cell.count);
    if (avail < 2 && avail !== 1) return 0;
    if (avail < 1) return 0;
    var r = typeof ratio === 'number' ? ratio : 0.5;
    var n = Math.floor(avail * r);
    if (n < 1 && avail >= 2) n = 1;
    if (n > avail) n = avail;
    return n;
  }

  function sendSwarm(state, sourceId, targetId, ratio) {
    if (sourceId === targetId) return 0;
    var src = state.cells[sourceId];
    var dst = state.cells[targetId];
    if (!src || !dst || src.owner === 'neutral') return 0;

    var sendCount = computeSendCount(src, ratio);
    if (sendCount <= 0) return 0;

    src.count = Math.max(0, src.count - sendCount);
    src.wobbleAmp = Math.min(1.0, src.wobbleAmp + 0.45);

    if (src.owner === 'player') {
      state.stats.sentPlayer += sendCount;
    } else {
      state.stats.sentEnemy += sendCount;
    }

    var dx = dst.x - src.x;
    var dy = dst.y - src.y;
    var dist = Math.hypot(dx, dy) || 1;
    var speed = 112;
    var travelTime = Math.max(0.35, dist / speed);

    /* Keep packets compact and capped for rock-solid 60fps & fast headless sim */
    var availableSlots = Math.max(1, MAX_SWARM_PACKETS - state.swarms.length);
    var desiredPacketSize = state.swarms.length > SOFT_SPLIT_PACKETS ? 3 : 1;
    if (sendCount > 22) desiredPacketSize = Math.max(desiredPacketSize, 2);
    var packetCount = Math.ceil(sendCount / desiredPacketSize);
    if (packetCount > availableSlots) {
      packetCount = availableSlots;
    }
    var baseSize = Math.floor(sendCount / packetCount);
    var remainder = sendCount - baseSize * packetCount;

    var bendSign = (sourceId < targetId) ? 1 : -1;
    /* Keep slight curve so opposing flows still cross right near the middle */
    var ctrl = computeLaneControlPoint(src.x, src.y, dst.x, dst.y, bendSign, 0.28);

    for (var i = 0; i < packetCount; i++) {
      var units = baseSize + (i < remainder ? 1 : 0);
      if (units <= 0) continue;
      var laneWave = ((i % 3) - 1) * 0.22;
      var localCtrl = computeLaneControlPoint(src.x, src.y, dst.x, dst.y, bendSign, 0.28 + laneWave);
      var launchDelay = Math.min(0.48, i * 0.042);
      var p = {
        id: state.nextSwarmId++,
        owner: src.owner,
        sourceId: src.id,
        targetId: dst.id,
        units: units,
        startX: src.x,
        startY: src.y,
        ctrlX: localCtrl.cx || ctrl.cx,
        ctrlY: localCtrl.cy || ctrl.cy,
        endX: dst.x,
        endY: dst.y,
        x: src.x,
        y: src.y,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        t: 0,
        delay: launchDelay,
        duration: travelTime * (0.96 + (i % 5) * 0.018),
        wobble: (i * 1.1) % (Math.PI * 2),
        alive: true
      };
      state.swarms.push(p);
    }

    pushEvent(state, {
      type: 'launch',
      owner: src.owner,
      sourceId: src.id,
      targetId: dst.id,
      x: src.x,
      y: src.y,
      amount: sendCount
    });
    return sendCount;
  }

  function sendMultiSwarm(state, sourceIds, targetId, ratio) {
    var total = 0;
    var launchedFrom = 0;
    for (var i = 0; i < sourceIds.length; i++) {
      var sid = sourceIds[i];
      if (sid === targetId) continue;
      var s = sendSwarm(state, sid, targetId, ratio);
      if (s > 0) {
        total += s;
        launchedFrom++;
      }
    }
    if (state.isTutorial && launchedFrom >= 2) {
      state.tutorialMultiSent = true;
    }
    return total;
  }

  function rallyToCell(state, owner, targetId, ratio, maxRadius) {
    var dst = state.cells[targetId];
    if (!dst) return 0;
    var radius = typeof maxRadius === 'number' ? maxRadius : RALLY_RADIUS;
    var sources = [];
    for (var i = 0; i < state.cells.length; i++) {
      var c = state.cells[i];
      if (c.id === targetId || c.owner !== owner) continue;
      if (Math.hypot(c.x - dst.x, c.y - dst.y) <= radius) {
        sources.push(c.id);
      }
    }
    return sendMultiSwarm(state, sources, targetId, ratio);
  }

  function applyPacketToCell(state, packet, cell) {
    var units = packet.units;
    if (units <= 0 || !cell) return;

    if (cell.owner === packet.owner) {
      cell.count = Math.min(cell.hardCap, cell.count + units);
      cell.wobbleAmp = Math.min(1.0, cell.wobbleAmp + 0.14);
      return;
    }

    var def = cell.defense || 1.0;
    var effDamage = units / def;
    cell.hitFlash = 1.0;
    if (def > 1.1) cell.shieldFlash = 1.0;
    cell.wobbleAmp = Math.min(1.0, cell.wobbleAmp + 0.28);

    if (cell.count - effDamage >= 0) {
      cell.count -= effDamage;
      pushEvent(state, {
        type: 'hit',
        owner: packet.owner,
        targetOwner: cell.owner,
        x: packet.x,
        y: packet.y,
        cellId: cell.id
      });
    } else {
      var leftover = Math.max(0.5, (effDamage - cell.count) * def);
      var prevOwner = cell.owner;
      cell.owner = packet.owner;
      cell.count = Math.min(cell.hardCap, leftover);
      cell.captureFlash = 1.0;
      cell.wobbleAmp = 1.0;
      if (packet.owner === 'player') {
        state.stats.capturesPlayer++;
      }
      pushEvent(state, {
        type: 'capture',
        owner: packet.owner,
        prevOwner: prevOwner,
        cellId: cell.id,
        cellType: cell.type,
        x: cell.x,
        y: cell.y
      });
    }
  }

  function updateTutorialProgress(state) {
    if (!state.isTutorial || state.outcome) return;
    var c1 = state.cells[1];
    var c2 = state.cells[2];
    var c3 = state.cells[3];

    if (state.tutorialStep === 1) {
      if ((c1 && c1.owner === 'player') || (c2 && c2.owner === 'player')) {
        state.tutorialStep = 2;
        pushEvent(state, { type: 'tutorial_step', step: 2 });
      }
    }
    if (state.tutorialStep === 2) {
      if (c2 && c2.owner === 'player') {
        state.tutorialStep = 3;
        pushEvent(state, { type: 'tutorial_step', step: 3 });
      } else if (c3 && c3.owner === 'player' && (!c2 || c2.owner === 'player')) {
        state.tutorialStep = 3;
      }
    }
  }

  function checkVictory(state) {
    if (state.ambientMode || state.outcome) return;

    var factionCells = {};
    var factionSwarms = {};
    for (var i = 0; i < state.cells.length; i++) {
      var o = state.cells[i].owner;
      if (o !== 'neutral') factionCells[o] = (factionCells[o] || 0) + 1;
    }
    for (var j = 0; j < state.swarms.length; j++) {
      var sw = state.swarms[j];
      if (sw.alive && sw.owner !== 'neutral') {
        factionSwarms[sw.owner] = (factionSwarms[sw.owner] || 0) + sw.units;
      }
    }

    var playerAlive = (factionCells.player || 0) > 0 || (factionSwarms.player || 0) > 0;
    var coralAlive = (factionCells.coral || 0) > 0 || (factionSwarms.coral || 0) > 0;
    var amberAlive = (factionCells.amber || 0) > 0 || (factionSwarms.amber || 0) > 0;

    if (!playerAlive) {
      if (coralAlive || amberAlive) {
        state.outcome = 'defeat';
        state.winner = coralAlive && !amberAlive ? 'coral' : (amberAlive && !coralAlive ? 'amber' : 'enemy');
        pushEvent(state, { type: 'defeat', winner: state.winner });
      }
      return;
    }

    if (!coralAlive && !amberAlive) {
      /* In Sector 0 tutorial, wait until player also captures the glowing Heart Nexus (cell 3) */
      if (state.isTutorial && state.cells[3] && state.cells[3].owner !== 'player') {
        state.tutorialStep = 3;
        return;
      }
      state.outcome = 'victory';
      state.winner = 'player';
      pushEvent(state, { type: 'victory', winner: 'player' });
    }
  }

  function computeIncomingThreat(state, faction) {
    var net = new Array(state.cells.length);
    for (var i = 0; i < state.cells.length; i++) net[i] = 0;
    for (var j = 0; j < state.swarms.length; j++) {
      var p = state.swarms[j];
      if (!p.alive) continue;
      if (p.owner === faction) {
        net[p.targetId] += p.units;
      } else {
        net[p.targetId] -= p.units;
      }
    }
    return net;
  }

  function runAIForFaction(state, faction) {
    var cfg = state.ai[faction];
    if (!cfg) return;

    var myCells = [];
    var enemyCells = [];
    var neutralCells = [];
    for (var i = 0; i < state.cells.length; i++) {
      var c = state.cells[i];
      if (c.owner === faction) myCells.push(c);
      else if (c.owner === 'neutral') neutralCells.push(c);
      else enemyCells.push(c);
    }
    if (myCells.length === 0) return;

    /* Tutorial keeps Coral passive until Step 3 so new players never get rushed */
    if (state.isTutorial && faction === 'coral' && state.tutorialStep < 3) {
      return;
    }

    var incomingNet = computeIncomingThreat(state, faction);
    var launchedAny = false;

    /* Sort friendly cells strongest first */
    myCells.sort(function (a, b) { return b.count - a.count; });

    /* 1. Defend threatened cells by reinforcing from healthy nearby allies */
    if (cfg.smartBias >= 0.9) {
      for (var t = 0; t < myCells.length; t++) {
        var ally = myCells[t];
        var effHealth = ally.count * ally.defense + incomingNet[ally.id];
        if (effHealth < 4 && ally.count < ally.hardCap - 6) {
          for (var s = 0; s < myCells.length; s++) {
            var helper = myCells[s];
            if (helper.id === ally.id || helper.count < 14) continue;
            var hDist = Math.hypot(helper.x - ally.x, helper.y - ally.y);
            if (hDist <= 340 && incomingNet[helper.id] >= -2) {
              sendSwarm(state, helper.id, ally.id, 0.5);
              launchedAny = true;
              break;
            }
          }
        }
      }
    }

    /* 2. Evaluate best offensive / expansion target */
    var maxActions = cfg.coordAttack ? 2 : 1;
    var actions = 0;

    for (var m = 0; m < myCells.length && actions < maxActions; m++) {
      var src = myCells[m];
      var isFull = src.count >= src.maxCap * 0.72;
      if (src.count < cfg.minLaunch && !isFull) continue;
      if (incomingNet[src.id] < -src.count * 0.45 && src.count < src.maxCap * 0.9) continue;

      var bestTarget = null;
      var bestScore = -99999;

      for (var j = 0; j < state.cells.length; j++) {
        var dst = state.cells[j];
        if (dst.id === src.id || dst.owner === faction) continue;

        var dist = Math.hypot(dst.x - src.x, dst.y - src.y);
        var isNeutral = dst.owner === 'neutral';
        var effectiveCost = dst.count * dst.defense;
        /* Slightly estimate future mitosis during flight */
        if (!isNeutral) {
          effectiveCost += (dist / 112) * dst.growthRate * 0.45;
        }
        var sendable = Math.floor(src.count) * cfg.sendRatio;
        var score = 0;

        /* Strategic objective value */
        var typeValue = dst.type === 'heart' ? 38 : (dst.type === 'spire' ? 24 : (dst.type === 'shield' ? 16 : 12));
        score += typeValue * cfg.smartBias;

        if (isNeutral) {
          score += 18 - effectiveCost * 1.4;
        } else {
          score += 22 - effectiveCost * 1.15;
          /* Favor finishing off weak enemy cells */
          if (dst.count < 8) score += 20;
        }

        if (sendable > effectiveCost * 0.92) {
          score += 28;
        } else if (isFull) {
          /* Always keep pushing when capped so AI never stalemates */
          score += 18;
        } else {
          score -= 22;
        }

        score -= dist * 0.14;
        score += (state.rng() - 0.5) * 26 * cfg.jitter;

        if (score > bestScore) {
          bestScore = score;
          bestTarget = dst;
        }
      }

      if (bestTarget && (bestScore > -10 || isFull)) {
        var ratio = cfg.sendRatio;
        if (bestTarget.owner !== 'neutral' && src.count > 26 && cfg.smartBias >= 1.1) {
          ratio = 0.75;
        } else if (bestTarget.owner === 'neutral' && bestTarget.count <= 6 && src.count > 18) {
          ratio = 0.4;
        }

        /* Coordinated double-strike for Medium/Hard AI */
        if (cfg.coordAttack && bestTarget.owner !== 'neutral' && m + 1 < myCells.length) {
          var partner = myCells[m + 1];
          if (
            partner.id !== bestTarget.id &&
            partner.count >= cfg.minLaunch + 2 &&
            Math.hypot(partner.x - bestTarget.x, partner.y - bestTarget.y) < 330
          ) {
            sendSwarm(state, partner.id, bestTarget.id, ratio);
          }
        }

        sendSwarm(state, src.id, bestTarget.id, ratio);
        launchedAny = true;
        actions++;
      }
    }

    /* 3. Backline funneling: if a healthy interior cell didn't attack, feed the frontline */
    if (!launchedAny && neutralCells.length === 0 && enemyCells.length > 0 && myCells.length >= 2) {
      var strongest = myCells[0];
      if (strongest.count >= 16) {
        var frontline = null;
        var minEnemyDist = 99999;
        for (var a = 0; a < myCells.length; a++) {
          var cand = myCells[a];
          if (cand.id === strongest.id) continue;
          for (var e = 0; e < enemyCells.length; e++) {
            var ed = Math.hypot(cand.x - enemyCells[e].x, cand.y - enemyCells[e].y);
            if (ed < minEnemyDist) {
              minEnemyDist = ed;
              frontline = cand;
            }
          }
        }
        if (frontline) {
          sendSwarm(state, strongest.id, frontline.id, 0.5);
        }
      }
    }
  }

  function stepSimulation(state, rawDt) {
    if (state.paused || state.outcome) return;
    var dt = Math.min(0.05, Math.max(0, rawDt));
    if (dt === 0) return;

    state.time += dt;

    /* 1. Cell mitosis growth, wobble decay & Spire bio-electric defense */
    for (var i = 0; i < state.cells.length; i++) {
      var cell = state.cells[i];
      cell.wobblePhase += dt * cell.pulseRate;
      cell.wobbleAmp = Math.max(0, cell.wobbleAmp - dt * 2.1);
      cell.captureFlash = Math.max(0, cell.captureFlash - dt * 1.9);
      cell.hitFlash = Math.max(0, cell.hitFlash - dt * 3.8);
      cell.shieldFlash = Math.max(0, cell.shieldFlash - dt * 3.0);

      if (cell.owner !== 'neutral') {
        if (cell.count < cell.maxCap) {
          var rate = cell.growthRate;
          if (state.isTutorial && cell.owner === 'coral' && state.tutorialStep < 3) {
            rate *= 0.12;
          }
          cell.count = Math.min(cell.maxCap, cell.count + rate * dt);
        } else if (cell.count > cell.maxCap) {
          /* Gentle metabolic decay prevents infinite stacking stalemates */
          cell.count = Math.max(cell.maxCap, cell.count - 0.18 * dt);
        }

        /* Spire bio-electric zapping */
        if (cell.type === 'spire' && cell.spireRange > 0) {
          cell.spireCooldown -= dt;
          if (cell.spireCooldown <= 0) {
            var nearest = null;
            var bestDist = cell.spireRange;
            for (var s = 0; s < state.swarms.length; s++) {
              var pkt = state.swarms[s];
              if (!pkt.alive || pkt.delay > 0 || pkt.owner === cell.owner) continue;
              var sd = Math.hypot(pkt.x - cell.x, pkt.y - cell.y);
              if (sd <= bestDist) {
                bestDist = sd;
                nearest = pkt;
              }
            }
            if (nearest) {
              cell.spireCooldown = 1 / cell.spireRate;
              nearest.units -= 1;
              if (nearest.units <= 0) nearest.alive = false;
              cell.wobbleAmp = Math.min(1, cell.wobbleAmp + 0.25);
              state.stats.zaps++;
              pushEvent(state, {
                type: 'zap',
                owner: cell.owner,
                cellId: cell.id,
                x1: cell.x,
                y1: cell.y,
                x2: nearest.x,
                y2: nearest.y
              });
            } else {
              cell.spireCooldown = 0.08;
            }
          }
        }
      }
    }

    /* 2. Move active antibody swarms along curved paths */
    for (var j = 0; j < state.swarms.length; j++) {
      var p = state.swarms[j];
      if (!p.alive) continue;
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      var prevX = p.x;
      var prevY = p.y;
      p.t += dt / p.duration;
      p.wobble += dt * 7.2;

      if (p.t >= 1) {
        var target = state.cells[p.targetId];
        p.x = p.endX;
        p.y = p.endY;
        p.alive = false;
        applyPacketToCell(state, p, target);
      } else {
        var pos = evaluateQuadraticBezier(
          p.startX, p.startY, p.ctrlX, p.ctrlY, p.endX, p.endY, p.t
        );
        p.x = pos.x;
        p.y = pos.y;
        p.vx = (p.x - prevX) / dt;
        p.vy = (p.y - prevY) / dt;
      }
    }

    /* 3. Mid-transit opposing swarm collisions & annihilation bursts */
    var collideR2 = 17 * 17;
    var len = state.swarms.length;
    for (var a = 0; a < len; a++) {
      var pa = state.swarms[a];
      if (!pa.alive || pa.delay > 0) continue;
      for (var b = a + 1; b < len; b++) {
        var pb = state.swarms[b];
        if (!pb.alive || pb.delay > 0 || pb.owner === pa.owner) continue;
        var dx = pa.x - pb.x;
        var dy = pa.y - pb.y;
        if (dx * dx + dy * dy <= collideR2) {
          var cancel = Math.min(pa.units, pb.units);
          pa.units -= cancel;
          pb.units -= cancel;
          if (pa.units <= 0) pa.alive = false;
          if (pb.units <= 0) pb.alive = false;
          state.stats.clashes += cancel;
          pushEvent(state, {
            type: 'clash',
            x: (pa.x + pb.x) * 0.5,
            y: (pa.y + pb.y) * 0.5,
            ownerA: pa.owner,
            ownerB: pb.owner
          });
          if (!pa.alive) break;
        }
      }
    }

    /* Compact dead swarm packets in place */
    var writeIdx = 0;
    for (var r = 0; r < state.swarms.length; r++) {
      if (state.swarms[r].alive && state.swarms[r].units > 0) {
        state.swarms[writeIdx++] = state.swarms[r];
      }
    }
    state.swarms.length = writeIdx;

    /* 4. Tick AI controllers */
    var aiKeys = Object.keys(state.ai);
    for (var k = 0; k < aiKeys.length; k++) {
      var f = aiKeys[k];
      var aiState = state.ai[f];
      aiState.timer -= dt;
      if (aiState.timer <= 0) {
        aiState.timer = aiState.interval * (0.85 + state.rng() * 0.35);
        runAIForFaction(state, f);
      }
    }

    /* 5. Tutorial step advancement & win/loss resolution */
    updateTutorialProgress(state);
    checkVictory(state);
  }

  function getFactionStats(state) {
    var totals = { neutral: 0, player: 0, coral: 0, amber: 0 };
    var cells = { neutral: 0, player: 0, coral: 0, amber: 0 };
    for (var i = 0; i < state.cells.length; i++) {
      var c = state.cells[i];
      totals[c.owner] = (totals[c.owner] || 0) + Math.floor(c.count);
      cells[c.owner] = (cells[c.owner] || 0) + 1;
    }
    for (var j = 0; j < state.swarms.length; j++) {
      var p = state.swarms[j];
      if (p.alive) totals[p.owner] = (totals[p.owner] || 0) + p.units;
    }
    var sum = totals.neutral + totals.player + totals.coral + totals.amber;
    return {
      units: totals,
      cells: cells,
      totalUnits: sum
    };
  }

  function getTutorialPrompt(state) {
    if (!state.isTutorial) return null;
    if (state.tutorialStep === 1) {
      return {
        step: 1,
        total: 3,
        text: 'Click & DRAG from your pulsing Teal Cell to the nearby Neutral Cell to capture it!'
      };
    }
    if (state.tutorialStep === 2) {
      return {
        step: 2,
        total: 3,
        text: 'Great! Now drag from BOTH of your cells together to overwhelm the Coral Virus cell!'
      };
    }
    var c2 = state.cells[2];
    var c3 = state.cells[3];
    if (c3 && c3.owner === 'player' && c2 && c2.owner !== 'player') {
      return {
        step: 3,
        total: 3,
        text: 'Heart Nexus secured! Clear the remaining Coral Virus colony!'
      };
    }
    return {
      step: 3,
      total: 3,
      text: 'Capture the glowing Heart Nexus to accelerate your mitosis and clear the dish!'
    };
  }

  function computeStarRating(state) {
    if (state.outcome !== 'victory') return 0;
    if (state.isTutorial) return 3;
    if (state.time <= state.parGold) return 3;
    if (state.time <= state.parSilver) return 2;
    return 1;
  }

  var MicrobeWarsCore = {
    DISH_RADIUS: DISH_RADIUS,
    SEND_RATIOS: SEND_RATIOS,
    FACTIONS: FACTIONS,
    CELL_TYPES: CELL_TYPES,
    SECTORS: SECTORS,
    SKIRMISH_MAPS: SKIRMISH_MAPS,
    AI_PARAMS: AI_PARAMS,
    generateSkirmishConfig: generateSkirmishConfig,
    validateSector: validateSector,
    validateAllSectors: validateAllSectors,
    createGameState: createGameState,
    computeLaneControlPoint: computeLaneControlPoint,
    evaluateQuadraticBezier: evaluateQuadraticBezier,
    computeSendCount: computeSendCount,
    sendSwarm: sendSwarm,
    sendMultiSwarm: sendMultiSwarm,
    rallyToCell: rallyToCell,
    stepSimulation: stepSimulation,
    runAIForFaction: runAIForFaction,
    getFactionStats: getFactionStats,
    getTutorialPrompt: getTutorialPrompt,
    computeStarRating: computeStarRating
  };

  if (typeof globalScope !== 'undefined') {
    globalScope.MicrobeWarsCore = MicrobeWarsCore;
  }

  /* ------------------------------------------------------------------------
   * PART 2: BROWSER AUDIO, RENDERER, INPUT & UI (guarded for headless tests)
   * ------------------------------------------------------------------------ */
  if (typeof document === 'undefined') {
    return;
  }

  var SAVE_KEY = 'microbe_wars_save_v1';

  function loadSave() {
    var fallback = {
      tutorialDone: false,
      stars: {},
      cleared: {},
      muted: false
    };
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return {
        tutorialDone: Boolean(parsed.tutorialDone),
        stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
        cleared: parsed.cleared && typeof parsed.cleared === 'object' ? parsed.cleared : {},
        muted: Boolean(parsed.muted)
      };
    } catch (_err) {
      return fallback;
    }
  }

  function persistSave(data) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_err) {
      /* ignore quota / privacy mode */
    }
  }

  /* ---------- Procedural Web Audio Synthesizer ---------- */
  function BioAudio(initialMuted) {
    this.ctx = null;
    this.muted = Boolean(initialMuted);
    this.lastPlayed = {};
  }

  BioAudio.prototype.unlock = function () {
    try {
      if (!this.ctx) {
        var AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;
        this.ctx = new AudioCtor();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (_err) {
      /* audio optional */
    }
  };

  BioAudio.prototype.canPlay = function (tag, minGapMs) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    var now = performance.now ? performance.now() : Date.now();
    var prev = this.lastPlayed[tag] || 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayed[tag] = now;
    return true;
  };

  BioAudio.prototype.tone = function (opts) {
    if (!this.ctx) return;
    try {
      var t0 = this.ctx.currentTime + (opts.delay || 0);
      var dur = opts.dur || 0.14;
      var osc = this.ctx.createOscillator();
      var gain = this.ctx.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(opts.f0, t0);
      if (opts.f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.f1), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(opts.vol || 0.08, t0 + (opts.attack || 0.01));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (_err) {
      /* ignore audio node failure */
    }
  };

  BioAudio.prototype.playLaunch = function (isPlayer) {
    if (!this.canPlay(isPlayer ? 'launchP' : 'launchE', isPlayer ? 48 : 110)) return;
    var pitchBoost = Math.random() * 55;
    this.tone({
      type: 'sine',
      f0: (isPlayer ? 205 : 155) + pitchBoost,
      f1: (isPlayer ? 440 : 285) + pitchBoost,
      dur: 0.11,
      vol: isPlayer ? 0.065 : 0.028
    });
  };

  BioAudio.prototype.playClash = function () {
    if (!this.canPlay('clash', 68)) return;
    var f = 680 + Math.random() * 440;
    this.tone({
      type: 'triangle',
      f0: f,
      f1: f * 0.65,
      dur: 0.055,
      attack: 0.004,
      vol: 0.022
    });
  };

  BioAudio.prototype.playHit = function () {
    if (!this.canPlay('hit', 88)) return;
    this.tone({
      type: 'sine',
      f0: 145 + Math.random() * 25,
      f1: 72,
      dur: 0.075,
      vol: 0.026
    });
  };

  BioAudio.prototype.playCapture = function (owner) {
    if (!this.canPlay('cap_' + owner, 95)) return;
    if (owner === 'player') {
      var notes = [392, 493.88, 587.33, 783.99];
      for (var i = 0; i < notes.length; i++) {
        this.tone({
          type: 'sine',
          f0: notes[i],
          dur: 0.34,
          delay: i * 0.045,
          attack: 0.015,
          vol: 0.052
        });
      }
    } else {
      var minor = [220, 261.63, 311.13];
      for (var j = 0; j < minor.length; j++) {
        this.tone({
          type: 'triangle',
          f0: minor[j],
          f1: minor[j] * 0.94,
          dur: 0.28,
          delay: j * 0.04,
          vol: 0.036
        });
      }
    }
  };

  BioAudio.prototype.playZap = function () {
    if (!this.canPlay('zap', 110)) return;
    this.tone({
      type: 'sawtooth',
      f0: 1950 + Math.random() * 350,
      f1: 310,
      dur: 0.075,
      attack: 0.004,
      vol: 0.022
    });
  };

  BioAudio.prototype.playVictory = function () {
    if (!this.canPlay('victory', 300)) return;
    var chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99];
    for (var i = 0; i < chord.length; i++) {
      this.tone({
        type: 'sine',
        f0: chord[i],
        dur: 1.05,
        delay: i * 0.07,
        attack: 0.05,
        vol: 0.048
      });
    }
  };

  BioAudio.prototype.playDefeat = function () {
    if (!this.canPlay('defeat', 300)) return;
    var chord = [293.66, 261.63, 220.0, 174.61];
    for (var i = 0; i < chord.length; i++) {
      this.tone({
        type: 'triangle',
        f0: chord[i],
        f1: chord[i] * 0.92,
        dur: 0.72,
        delay: i * 0.09,
        attack: 0.04,
        vol: 0.042
      });
    }
  };

  BioAudio.prototype.playClick = function () {
    if (!this.canPlay('click', 40)) return;
    this.tone({
      type: 'sine',
      f0: 540,
      f1: 720,
      dur: 0.045,
      vol: 0.032
    });
  };

  /* ---------- Canvas Renderer & Visual FX ---------- */
  function createSpores(count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = 60 + Math.random() * 540;
      list.push({
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad,
        r: 4 + Math.random() * 20,
        vx: (Math.random() - 0.5) * 7,
        vy: (Math.random() - 0.5) * 7,
        alpha: 0.025 + Math.random() * 0.06,
        hue: Math.random() > 0.35 ? '46, 242, 196' : '74, 152, 220'
      });
    }
    return list;
  }

  function PetriRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext ? canvas.getContext('2d') : null;
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.cx = 640;
    this.cy = 360;
    this.scale = 0.8;
    this.spores = createSpores(34);
    this.particles = [];
    this.ripples = [];
    this.arcs = [];
    this.shake = 0;
    this.clock = 0;
    this.resize();
  }

  PetriRenderer.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    var w = Math.max(320, rect.width || window.innerWidth || 1280);
    var h = Math.max(240, rect.height || window.innerHeight || 720);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.cx = w * 0.5;
    this.cy = h * 0.5 + (h < 560 ? 6 : 8);
    var usableH = Math.max(200, h - 108);
    var usableW = Math.max(260, w - 56);
    var targetDia = Math.min(usableH, usableW);
    this.scale = targetDia / (DISH_RADIUS * 2.06);
  };

  PetriRenderer.prototype.screenToDish = function (sx, sy) {
    return {
      x: (sx - this.cx) / this.scale,
      y: (sy - this.cy) / this.scale
    };
  };

  PetriRenderer.prototype.clearFx = function () {
    this.particles.length = 0;
    this.ripples.length = 0;
    this.arcs.length = 0;
    this.shake = 0;
  };

  PetriRenderer.prototype.ingestEvents = function (events, audio) {
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.type === 'launch') {
        audio.playLaunch(ev.owner === 'player');
        this.spawnRipple(ev.x, ev.y, 18, 52, FACTIONS[ev.owner].color, 0.36);
      } else if (ev.type === 'clash') {
        audio.playClash();
        this.spawnBurst(ev.x, ev.y, FACTIONS[ev.ownerA].color, FACTIONS[ev.ownerB].color, 6);
        this.spawnRipple(ev.x, ev.y, 4, 24, '#ffffff', 0.28);
      } else if (ev.type === 'hit') {
        audio.playHit();
        this.spawnBurst(ev.x, ev.y, FACTIONS[ev.owner].color, '#ffffff', 3);
      } else if (ev.type === 'capture') {
        audio.playCapture(ev.owner);
        var fColor = FACTIONS[ev.owner].color;
        this.spawnRipple(ev.x, ev.y, 26, 96, fColor, 0.65);
        this.spawnRipple(ev.x, ev.y, 16, 70, '#ffffff', 0.45);
        this.spawnBurst(ev.x, ev.y, fColor, FACTIONS[ev.owner].core, 16);
        this.shake = Math.min(8, this.shake + (ev.cellType === 'heart' ? 6 : 3.5));
      } else if (ev.type === 'zap') {
        audio.playZap();
        this.arcs.push({
          x1: ev.x1,
          y1: ev.y1,
          x2: ev.x2,
          y2: ev.y2,
          color: FACTIONS[ev.owner].color,
          life: 0.17,
          maxLife: 0.17,
          seed: Math.random() * 100
        });
        this.spawnBurst(ev.x2, ev.y2, FACTIONS[ev.owner].color, '#e6ffff', 5);
      } else if (ev.type === 'victory') {
        audio.playVictory();
        this.spawnRipple(0, 0, 40, DISH_RADIUS, FACTIONS.player.color, 1.1);
      } else if (ev.type === 'defeat') {
        audio.playDefeat();
      }
    }
    events.length = 0;
  };

  PetriRenderer.prototype.spawnRipple = function (x, y, r0, r1, color, dur) {
    if (this.ripples.length > 90) this.ripples.shift();
    this.ripples.push({ x: x, y: y, r0: r0, r1: r1, color: color, life: dur, maxLife: dur });
  };

  PetriRenderer.prototype.spawnBurst = function (x, y, colorA, colorB, count) {
    if (this.particles.length > 260) {
      this.particles.splice(0, Math.min(count, 40));
    }
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var spd = 28 + Math.random() * 98;
      var dur = 0.24 + Math.random() * 0.34;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 1.8 + Math.random() * 3.0,
        color: i % 2 === 0 ? colorA : colorB,
        life: dur,
        maxLife: dur
      });
    }
  };

  PetriRenderer.prototype.updateFx = function (dt) {
    this.clock += dt;
    this.shake = Math.max(0, this.shake - dt * 20);

    for (var s = 0; s < this.spores.length; s++) {
      var sp = this.spores[s];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (Math.hypot(sp.x, sp.y) > 580) {
        sp.vx *= -1;
        sp.vy *= -1;
      }
    }

    var pw = 0;
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life > 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        this.particles[pw++] = p;
      }
    }
    this.particles.length = pw;

    var rw = 0;
    for (var j = 0; j < this.ripples.length; j++) {
      var rp = this.ripples[j];
      rp.life -= dt;
      if (rp.life > 0) this.ripples[rw++] = rp;
    }
    this.ripples.length = rw;

    var aw = 0;
    for (var k = 0; k < this.arcs.length; k++) {
      var ac = this.arcs[k];
      ac.life -= dt;
      if (ac.life > 0) this.arcs[aw++] = ac;
    }
    this.arcs.length = aw;
  };

  function traceOrganicMembrane(ctx, cell, time, extraScale) {
    var verts = cell.type === 'spire' ? 24 : 20;
    var baseR = cell.radius * (extraScale || 1);
    var breathe = 1 + Math.sin(cell.wobblePhase) * 0.032;
    var wobbleAmt = (0.025 + cell.wobbleAmp * 0.095);
    var pts = [];

    for (var i = 0; i < verts; i++) {
      var ang = (i / verts) * Math.PI * 2;
      var wave =
        Math.sin(ang * 3 + cell.wobblePhase * 1.4) * 0.55 +
        Math.cos(ang * 5 - time * 2.1 + cell.id) * 0.45;
      var r = baseR * breathe * (1 + wave * wobbleAmt);
      if (cell.type === 'spire') {
        r += (i % 2 === 0 ? 7.5 : -1.5) * (extraScale || 1);
      }
      pts.push({
        x: cell.x + Math.cos(ang) * r,
        y: cell.y + Math.sin(ang) * r
      });
    }

    ctx.beginPath();
    var last = pts[verts - 1];
    var first = pts[0];
    ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
    for (var j = 0; j < verts; j++) {
      var curr = pts[j];
      var next = pts[(j + 1) % verts];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    ctx.closePath();
  }

  PetriRenderer.prototype.drawDish = function (ctx) {
    /* Subtle background out-of-focus bokeh spores */
    for (var s = 0; s < this.spores.length; s++) {
      var sp = this.spores[s];
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + sp.hue + ', ' + sp.alpha.toFixed(3) + ')';
      ctx.fill();
    }

    /* Outer microscope dish shadow */
    var floorGrad = ctx.createRadialGradient(-80, -110, 40, 0, 0, DISH_RADIUS + 20);
    floorGrad.addColorStop(0, '#0d2233');
    floorGrad.addColorStop(0.62, '#071420');
    floorGrad.addColorStop(1, '#040a11');

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, DISH_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = floorGrad;
    ctx.fill();

    /* Faint concentric petri measurement rings inside dish */
    ctx.strokeStyle = 'rgba(116, 198, 214, 0.055)';
    ctx.lineWidth = 1;
    var rings = [95, 190, 285];
    for (var r = 0; r < rings.length; r++) {
      ctx.beginPath();
      ctx.arc(0, 0, rings[r], 0, Math.PI * 2);
      ctx.stroke();
    }

    /* Crosshair reticle */
    ctx.beginPath();
    ctx.moveTo(-DISH_RADIUS + 14, 0);
    ctx.lineTo(DISH_RADIUS - 14, 0);
    ctx.moveTo(0, -DISH_RADIUS + 14);
    ctx.lineTo(0, DISH_RADIUS - 14);
    ctx.strokeStyle = 'rgba(116, 198, 214, 0.04)';
    ctx.stroke();

    /* Glass bevel rim */
    ctx.beginPath();
    ctx.arc(0, 0, DISH_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(110, 224, 218, 0.30)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, DISH_RADIUS + 8, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(84, 152, 180, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* Top-left specular glass reflection arc */
    ctx.beginPath();
    ctx.arc(0, 0, DISH_RADIUS - 4, Math.PI * 1.06, Math.PI * 1.44);
    ctx.strokeStyle = 'rgba(210, 255, 250, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, DISH_RADIUS - 4, Math.PI * 0.08, Math.PI * 0.32);
    ctx.strokeStyle = 'rgba(100, 230, 220, 0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    /* Measurement tick marks around petri rim */
    for (var deg = 0; deg < 360; deg += 5) {
      var rad = (deg * Math.PI) / 180;
      var major = deg % 30 === 0;
      var mid = deg % 15 === 0;
      var rIn = DISH_RADIUS + 1;
      var rOut = DISH_RADIUS + (major ? 12 : (mid ? 8 : 5));
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * rIn, Math.sin(rad) * rIn);
      ctx.lineTo(Math.cos(rad) * rOut, Math.sin(rad) * rOut);
      ctx.strokeStyle = major ? 'rgba(128, 235, 225, 0.42)' : 'rgba(116, 186, 206, 0.16)';
      ctx.lineWidth = major ? 1.6 : 1;
      ctx.stroke();
    }
    ctx.restore();
  };

  PetriRenderer.prototype.drawGuideArrow = function (ctx, from, to, color, time, bendSign) {
    var ctrl = computeLaneControlPoint(from.x, from.y, to.x, to.y, bendSign || 1, 0.55);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(ctrl.cx, ctrl.cy, to.x, to.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = -time * 52;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.setLineDash([]);

    /* Animated glowing bead traveling along the guide arrow */
    var u = (time * 0.68) % 1;
    var bead = evaluateQuadraticBezier(from.x, from.y, ctrl.cx, ctrl.cy, to.x, to.y, u);
    ctx.beginPath();
    ctx.arc(bead.x, bead.y, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8fffb';
    ctx.shadowColor = '#2ef2c4';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.restore();
  };

  PetriRenderer.prototype.drawTutorialGuides = function (ctx, state) {
    if (!state.isTutorial || state.outcome) return;
    var c0 = state.cells[0];
    var c1 = state.cells[1];
    var c2 = state.cells[2];
    var c3 = state.cells[3];
    if (!c0 || !c1 || !c2 || !c3) return;

    var pulse = 0.55 + Math.sin(this.clock * 4.8) * 0.35;
    var clock = this.clock;
    var drawRing = function (cell, col) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, cell.radius + 13 + Math.sin(clock * 6) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = pulse;
      ctx.stroke();
      ctx.restore();
    };

    if (state.tutorialStep === 1) {
      drawRing(c0, '#2ef2c4');
      drawRing(c1, '#ffffff');
      this.drawGuideArrow(ctx, c0, c1, '#2ef2c4', this.clock, -1);
    } else if (state.tutorialStep === 2) {
      if (c0.owner === 'player') drawRing(c0, '#2ef2c4');
      if (c1.owner === 'player') drawRing(c1, '#2ef2c4');
      drawRing(c2, '#ff85a2');
      this.drawGuideArrow(ctx, c0, c1, '#2ef2c4', this.clock, -0.7);
      this.drawGuideArrow(ctx, c1, c2, '#2ef2c4', this.clock + 0.35, 0.7);
    } else if (state.tutorialStep === 3 && c3.owner !== 'player') {
      drawRing(c3, '#ffe484');
      var src = c2.owner === 'player' ? c2 : c1.owner === 'player' ? c1 : c0;
      this.drawGuideArrow(ctx, src, c3, '#ffe484', this.clock, 0.6);
    }
  };

  PetriRenderer.prototype.drawSelectionOverlay = function (ctx, state, input) {
    if (!input.selectedIds || input.selectedIds.length === 0) return;

    var hoverCell = input.hoverId >= 0 ? state.cells[input.hoverId] : null;
    var targetPt = hoverCell ? { x: hoverCell.x, y: hoverCell.y } : (input.dragging ? input.pointerDish : null);

    var totalSendPreview = 0;

    for (var i = 0; i < input.selectedIds.length; i++) {
      var sid = input.selectedIds[i];
      var src = state.cells[sid];
      if (!src || src.owner !== 'player') continue;

      /* Selection halo */
      ctx.save();
      ctx.beginPath();
      ctx.arc(src.x, src.y, src.radius + 9 + Math.sin(this.clock * 6 + i) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = '#2ef2c4';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -this.clock * 24;
      ctx.stroke();
      ctx.restore();

      /* Spire range ring when selected */
      if (src.type === 'spire' && src.spireRange > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(src.x, src.y, src.spireRange, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(46, 242, 196, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 8]);
        ctx.stroke();
        ctx.restore();
      }

      if (targetPt && (!hoverCell || hoverCell.id !== src.id)) {
        var sendAmt = computeSendCount(src, input.sendRatio);
        totalSendPreview += sendAmt;
        ctx.save();
        var ctrl = computeLaneControlPoint(src.x, src.y, targetPt.x, targetPt.y, 1, 0.25);
        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.quadraticCurveTo(ctrl.cx, ctrl.cy, targetPt.x, targetPt.y);
        ctx.strokeStyle = hoverCell && hoverCell.owner === 'player'
          ? 'rgba(46, 242, 196, 0.72)'
          : 'rgba(195, 255, 242, 0.72)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -this.clock * 46;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (hoverCell && targetPt && totalSendPreview > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(hoverCell.x, hoverCell.y, hoverCell.radius + 11, 0, Math.PI * 2);
      ctx.strokeStyle = hoverCell.owner === 'player' ? '#2ef2c4' : '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      /* Live send count badge near target */
      var label = (hoverCell.owner === 'player' ? '+' : '→ ') + totalSendPreview;
      var bx = hoverCell.x;
      var by = hoverCell.y - hoverCell.radius - 24;
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      var tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(5, 16, 26, 0.90)';
      ctx.strokeStyle = '#2ef2c4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(bx - tw * 0.5, by - 11, tw, 22, 11);
      } else {
        ctx.rect(bx - tw * 0.5, by - 11, tw, 22);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9fff6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx, by);
      ctx.restore();
    }
  };

  PetriRenderer.prototype.drawCell = function (ctx, cell, hoverId) {
    var pal = FACTIONS[cell.owner] || FACTIONS.neutral;
    var time = this.clock;
    var countInt = Math.floor(cell.count);

    ctx.save();

    /* Faint Spire range ring when hovered */
    if (cell.type === 'spire' && cell.owner !== 'neutral' && hoverId === cell.id) {
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, cell.spireRange, 0, Math.PI * 2);
      ctx.fillStyle = pal.glow.replace(/0\.\d+\)/, '0.06)');
      ctx.fill();
      ctx.strokeStyle = pal.color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    /* Ambient bioluminescent outer halo */
    var haloR = cell.radius * (cell.type === 'heart' ? 1.85 : 1.55);
    var halo = ctx.createRadialGradient(cell.x, cell.y, cell.radius * 0.35, cell.x, cell.y, haloR);
    halo.addColorStop(0, pal.glow);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath();
    ctx.arc(cell.x, cell.y, haloR, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();

    /* Shield Shell armored outer chitin arcs */
    if (cell.type === 'shield') {
      var segs = 4;
      var spin = time * 0.22 + cell.id;
      ctx.save();
      ctx.lineWidth = cell.shieldFlash > 0 ? 5.5 : 4.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = cell.shieldFlash > 0 ? '#ffffff' : pal.color;
      ctx.globalAlpha = 0.78;
      for (var sg = 0; sg < segs; sg++) {
        var a0 = spin + (sg * Math.PI * 2) / segs + 0.16;
        var a1 = a0 + (Math.PI * 2) / segs - 0.32;
        ctx.beginPath();
        ctx.arc(cell.x, cell.y, cell.radius + 7, a0, a1);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Squishy pulsing membrane body */
    traceOrganicMembrane(ctx, cell, time, 1.0);
    var bodyGrad = ctx.createRadialGradient(
      cell.x - cell.radius * 0.28,
      cell.y - cell.radius * 0.3,
      cell.radius * 0.08,
      cell.x,
      cell.y,
      cell.radius * 1.15
    );
    bodyGrad.addColorStop(0, cell.hitFlash > 0.4 ? '#ffffff' : pal.core);
    bodyGrad.addColorStop(0.28, pal.color);
    bodyGrad.addColorStop(0.75, pal.mid);
    bodyGrad.addColorStop(1, pal.dark);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.lineWidth = cell.type === 'shield' ? 3.2 : 2.1;
    ctx.strokeStyle = cell.captureFlash > 0.1 ? '#ffffff' : pal.color;
    ctx.stroke();

    /* Mitosis growth ring just inside membrane */
    if (cell.owner !== 'neutral') {
      var fillFrac = Math.min(1, cell.count / cell.maxCap);
      ctx.beginPath();
      ctx.arc(
        cell.x,
        cell.y,
        cell.radius - 5.5,
        -Math.PI / 2,
        -Math.PI / 2 + fillFrac * Math.PI * 2
      );
      ctx.strokeStyle = cell.count >= cell.maxCap ? '#fff5be' : 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = cell.count >= cell.maxCap ? 2.4 : 1.7;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    /* Heart / Nexus glowing double nucleus */
    if (cell.type === 'heart') {
      var sep = 10 + Math.sin(time * 2.8 + cell.id) * 1.8;
      var ang = time * 0.9 + cell.id;
      for (var n = 0; n < 2; n++) {
        var nx = cell.x + Math.cos(ang + n * Math.PI) * sep;
        var ny = cell.y + Math.sin(ang + n * Math.PI) * sep;
        ctx.beginPath();
        ctx.arc(nx, ny, 10.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 245, 190, 0.28)';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, cell.radius + 7 + Math.sin(time * 3) * 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 232, 138, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    /* Spire subtle inner crackling core */
    if (cell.type === 'spire' && cell.owner !== 'neutral') {
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    /* Microscope specular bubble gloss */
    ctx.beginPath();
    ctx.ellipse(
      cell.x - cell.radius * 0.3,
      cell.y - cell.radius * 0.33,
      cell.radius * 0.24,
      cell.radius * 0.13,
      -0.55,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fill();

    /* Orbiting flagella dots representing cell count */
    var dotCount = Math.min(24, Math.max(0, Math.round(countInt / (countInt > 24 ? 2 : 1))));
    if (dotCount > 0) {
      var orbitBase = cell.radius + (cell.type === 'shield' ? 14 : 11);
      ctx.fillStyle = pal.core;
      for (var d = 0; d < dotCount; d++) {
        var oa = (d / dotCount) * Math.PI * 2 + time * (0.48 + (cell.id % 3) * 0.08) * (cell.id % 2 === 0 ? 1 : -1);
        var orbR = orbitBase + Math.sin(time * 3 + d * 1.4) * 2.2;
        var ox = cell.x + Math.cos(oa) * orbR;
        var oy = cell.y + Math.sin(oa) * orbR;
        ctx.beginPath();
        ctx.arc(ox, oy, d % 5 === 0 ? 2.5 : 1.7, 0, Math.PI * 2);
        ctx.globalAlpha = cell.owner === 'neutral' ? 0.55 : 0.85;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* Cell count integer badge */
    ctx.beginPath();
    ctx.arc(cell.x, cell.y, 15.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5, 14, 22, 0.56)';
    ctx.fill();

    ctx.font = '800 ' + (cell.type === 'heart' ? '18' : '15') + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5fffd';
    ctx.fillText(String(countInt), cell.x, cell.y + 0.5);

    /* Subtle type glyph under count for special cells */
    if (cell.type !== 'standard') {
      ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = cell.type === 'heart' ? '#ffe58f' : (cell.type === 'spire' ? '#c8fff5' : '#d2e6f5');
      ctx.globalAlpha = 0.88;
      var tag = cell.type === 'heart' ? '2×' : (cell.type === 'spire' ? 'ZAP' : 'DEF');
      ctx.fillText(tag, cell.x, cell.y + 20);
      ctx.globalAlpha = 1;
    }

    /* Capture white bloom flash */
    if (cell.captureFlash > 0.01) {
      traceOrganicMembrane(ctx, cell, time, 1.0 + (1 - cell.captureFlash) * 0.25);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (cell.captureFlash * 0.48).toFixed(3) + ')';
      ctx.fill();
    }

    ctx.restore();
  };

  PetriRenderer.prototype.drawSwarms = function (ctx, state) {
    for (var i = 0; i < state.swarms.length; i++) {
      var p = state.swarms[i];
      if (!p.alive || p.delay > 0) continue;
      var pal = FACTIONS[p.owner] || FACTIONS.player;
      var ang = Math.atan2(p.vy, p.vx);
      var sizeScale = p.units >= 3 ? 1.4 : (p.units === 2 ? 1.18 : 1.0);
      var swimX = Math.cos(ang + Math.PI / 2) * Math.sin(p.wobble) * 3.2;
      var swimY = Math.sin(ang + Math.PI / 2) * Math.sin(p.wobble) * 3.2;
      var px = p.x + swimX;
      var py = p.y + swimY;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);

      /* Bioluminescent tapered tail */
      ctx.beginPath();
      ctx.moveTo(4 * sizeScale, 0);
      ctx.quadraticCurveTo(-5 * sizeScale, -3.5 * sizeScale, -14 * sizeScale, Math.sin(p.wobble * 1.4) * 3);
      ctx.quadraticCurveTo(-5 * sizeScale, 3.5 * sizeScale, 4 * sizeScale, 0);
      ctx.fillStyle = pal.glow;
      ctx.fill();

      /* Glowing core capsule */
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.2 * sizeScale, 3.0 * sizeScale, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.color;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(1.8 * sizeScale, 0, 1.8 * sizeScale, 0, Math.PI * 2);
      ctx.fillStyle = pal.core;
      ctx.fill();
      ctx.restore();
    }
  };

  PetriRenderer.prototype.drawFx = function (ctx) {
    /* Ripples */
    for (var i = 0; i < this.ripples.length; i++) {
      var rp = this.ripples[i];
      var t = 1 - rp.life / rp.maxLife;
      var r = rp.r0 + (rp.r1 - rp.r0) * t;
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = (1 - t) * 0.65;
      ctx.lineWidth = Math.max(0.8, 3.2 * (1 - t));
      ctx.stroke();
      ctx.restore();
    }

    /* Spire jagged lightning arcs */
    for (var a = 0; a < this.arcs.length; a++) {
      var ac = this.arcs[a];
      var alpha = ac.life / ac.maxLife;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ac.x1, ac.y1);
      var segs = 5;
      for (var s = 1; s < segs; s++) {
        var frac = s / segs;
        var jx = (Math.sin(ac.seed + s * 7.3 + this.clock * 40) * 11);
        var jy = (Math.cos(ac.seed + s * 5.9 + this.clock * 35) * 11);
        ctx.lineTo(ac.x1 + (ac.x2 - ac.x1) * frac + jx, ac.y1 + (ac.y2 - ac.y1) * frac + jy);
      }
      ctx.lineTo(ac.x2, ac.y2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2 * alpha;
      ctx.globalAlpha = alpha;
      ctx.shadowColor = ac.color;
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.strokeStyle = ac.color;
      ctx.lineWidth = 1.6 * alpha;
      ctx.stroke();
      ctx.restore();
    }

    /* Burst particles */
    for (var p = 0; p < this.particles.length; p++) {
      var pt = this.particles[p];
      var pa = pt.life / pt.maxLife;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * pa, 0, Math.PI * 2);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = pa;
      ctx.fill();
      ctx.restore();
    }
  };

  PetriRenderer.prototype.render = function (state, input) {
    var ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    /* Deep microscope vignette backdrop */
    var bgGrad = ctx.createRadialGradient(
      this.cx, this.cy * 0.92, 40,
      this.cx, this.cy, Math.max(this.width, this.height) * 0.68
    );
    bgGrad.addColorStop(0, '#0b1e2e');
    bgGrad.addColorStop(0.58, '#060d14');
    bgGrad.addColorStop(1, '#02060b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    var sx = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake : 0;
    var sy = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake : 0;
    ctx.translate(this.cx + sx, this.cy + sy);
    ctx.scale(this.scale, this.scale);

    this.drawDish(ctx);
    this.drawTutorialGuides(ctx, state);
    this.drawSelectionOverlay(ctx, state, input);
    this.drawSwarms(ctx, state);
    for (var i = 0; i < state.cells.length; i++) {
      this.drawCell(ctx, state.cells[i], input.hoverId);
    }
    this.drawFx(ctx);

    ctx.restore();
  };

  /* ---------- UI & Controller ---------- */
  function formatTime(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var rem = s % 60;
    return m + ':' + (rem < 10 ? '0' : '') + rem;
  }

  function renderStarsHtml(count) {
    var out = '';
    for (var i = 1; i <= 3; i++) {
      out += '<span class="' + (i <= count ? 'lit' : '') + '">★</span>';
    }
    return out;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function MicrobeWarsApp() {
    this.save = loadSave();
    this.audio = new BioAudio(this.save.muted);
    this.canvas = $('game-canvas');
    this.renderer = new PetriRenderer(this.canvas);
    this.state = null;
    this.mode = 'title'; /* 'title' | 'playing' | 'ended' */
    this.speed = 1;
    this.sendRatio = 0.5;
    this.lastSectorId = 1;
    this.skirmishOpts = { difficulty: 'medium', factions: 2, mapId: 'symmetry' };
    this.activeSkirmishConfig = null;
    this.hudTick = 0;
    this.lastFrame = 0;
    this.endShown = false;

    this.input = {
      dragging: false,
      pointerId: null,
      pointerDish: { x: 0, y: 0 },
      selectedIds: [],
      hoverId: -1,
      sendRatio: 0.5,
      lastTapTime: 0,
      lastTapCell: -1,
      downCellId: -1,
      movedOutsideDown: false
    };

    this.bindDom();
    this.buildSectorGrid();
    this.updateMuteButton();
    this.updateTitleProgress();
    this.startAmbientDish();
    this.lastFrame = performance.now ? performance.now() : Date.now();
    this.rafId = window.requestAnimationFrame(this.loop.bind(this));
  }

  MicrobeWarsApp.prototype.startAmbientDish = function () {
    this.mode = 'title';
    this.endShown = false;
    this.renderer.clearFx();
    this.state = createGameState(SECTORS[4], {
      aiPlayer: true,
      difficulty: 'medium',
      ambientMode: true,
      recordEvents: false
    });
    this.showOnlyOverlay('overlay-title');
    $('hud-top').classList.add('hidden');
    $('hud-bottom').classList.add('hidden');
    $('tutorial-banner').classList.add('hidden');
  };

  MicrobeWarsApp.prototype.showOnlyOverlay = function (id) {
    var ids = ['overlay-title', 'overlay-sectors', 'overlay-skirmish', 'overlay-pause', 'overlay-end'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (!el) continue;
      if (ids[i] === id) el.classList.remove('hidden');
      else el.classList.add('hidden');
    }
  };

  MicrobeWarsApp.prototype.startSector = function (sectorOrId) {
    this.audio.unlock();
    this.audio.playClick();
    var cfg = typeof sectorOrId === 'number' ? (SECTORS[sectorOrId] || SECTORS[1]) : sectorOrId;
    if (typeof cfg.id === 'number' && cfg.id >= 1) {
      this.lastSectorId = cfg.id;
    }
    this.activeSkirmishConfig = cfg.skirmish ? cfg : null;
    this.state = createGameState(cfg, {
      difficulty: cfg.difficulty || 'medium',
      recordEvents: true,
      seed: cfg.skirmish ? (Date.now() & 0xfffffff) : undefined
    });
    this.renderer.clearFx();
    this.input.selectedIds = [];
    this.input.dragging = false;
    this.input.hoverId = -1;
    this.mode = 'playing';
    this.endShown = false;

    this.showOnlyOverlay(null);
    $('hud-top').classList.remove('hidden');
    $('hud-bottom').classList.remove('hidden');
    $('hud-sector-label').textContent = cfg.skirmish ? 'Skirmish' : (cfg.tutorial ? 'Tutorial' : 'Sector ' + cfg.id);
    $('hud-sector-name').textContent = cfg.name;
    this.syncPauseButton();
    this.updateTutorialBanner();
    this.updateHud();
  };

  MicrobeWarsApp.prototype.restartCurrent = function () {
    if (!this.state) return;
    if (this.activeSkirmishConfig) {
      this.startSector(this.activeSkirmishConfig);
    } else {
      this.startSector(this.state.sectorId);
    }
  };

  MicrobeWarsApp.prototype.setRatio = function (ratio) {
    this.sendRatio = ratio;
    this.input.sendRatio = ratio;
    var btns = [
      { id: 'btn-ratio-25', v: 0.25 },
      { id: 'btn-ratio-50', v: 0.5 },
      { id: 'btn-ratio-75', v: 0.75 }
    ];
    for (var i = 0; i < btns.length; i++) {
      var el = $(btns[i].id);
      if (el) el.classList.toggle('active', Math.abs(btns[i].v - ratio) < 0.01);
    }
    this.audio.playClick();
  };

  MicrobeWarsApp.prototype.toggleSpeed = function () {
    this.speed = this.speed === 1 ? 2 : 1;
    var el = $('btn-speed');
    if (el) {
      el.textContent = this.speed + '×';
      el.classList.toggle('active', this.speed === 2);
    }
    this.audio.playClick();
  };

  MicrobeWarsApp.prototype.togglePause = function () {
    if (this.mode !== 'playing' || !this.state || this.state.outcome) return;
    this.state.paused = !this.state.paused;
    this.syncPauseButton();
    if (this.state.paused) this.showOnlyOverlay('overlay-pause');
    else this.showOnlyOverlay(null);
    this.audio.playClick();
  };

  MicrobeWarsApp.prototype.syncPauseButton = function () {
    var el = $('btn-pause');
    if (!el || !this.state) return;
    el.textContent = this.state.paused ? 'Resume' : 'Pause';
    el.classList.toggle('active', Boolean(this.state.paused));
  };

  MicrobeWarsApp.prototype.toggleMute = function () {
    this.audio.unlock();
    this.audio.muted = !this.audio.muted;
    this.save.muted = this.audio.muted;
    persistSave(this.save);
    this.updateMuteButton();
  };

  MicrobeWarsApp.prototype.updateMuteButton = function () {
    var el = $('btn-mute');
    if (!el) return;
    el.textContent = this.audio.muted ? 'Muted' : 'SFX';
    el.classList.toggle('active', this.audio.muted);
  };

  MicrobeWarsApp.prototype.updateTitleProgress = function () {
    var clearedCount = 0;
    var starTotal = 0;
    for (var id = 1; id <= 10; id++) {
      if (this.save.cleared[id]) clearedCount++;
      starTotal += this.save.stars[id] || 0;
    }
    var el = $('title-progress');
    if (el) {
      el.textContent = clearedCount + ' / 10 Sectors Secured · ' + starTotal + ' ★';
    }
  };

  MicrobeWarsApp.prototype.buildSectorGrid = function () {
    var grid = $('sector-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var self = this;

    for (var i = 1; i < SECTORS.length; i++) {
      (function (sec) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'sector-card' + (self.save.cleared[sec.id] ? ' cleared' : '');
        var hasAmber = sec.cells.some(function (c) { return c.owner === 'amber'; });
        var stars = self.save.stars[sec.id] || 0;
        var pips = '<span class="pip pip-player"></span><span class="pip pip-coral"></span>' +
          (hasAmber ? '<span class="pip pip-amber"></span>' : '');
        card.innerHTML =
          '<div class="sc-top"><span class="sc-num">' + (sec.id < 10 ? '0' : '') + sec.id + '</span>' +
          '<span class="sc-pips">' + pips + '</span></div>' +
          '<div class="sc-name">' + sec.name + '</div>' +
          '<div class="sc-meta">' + sec.cells.length + ' cells · ' + sec.difficulty + '</div>' +
          '<div class="sc-stars">' + renderStarsHtml(stars) + '</div>';
        card.addEventListener('click', function () {
          self.startSector(sec.id);
        });
        grid.appendChild(card);
      })(SECTORS[i]);
    }
  };

  MicrobeWarsApp.prototype.updateTutorialBanner = function () {
    var banner = $('tutorial-banner');
    if (!banner || !this.state) return;
    var prompt = getTutorialPrompt(this.state);
    if (!prompt || this.state.outcome) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    $('tutorial-step-badge').textContent = prompt.step + ' / ' + prompt.total;
    $('tutorial-text').textContent = prompt.text;
  };

  MicrobeWarsApp.prototype.updateHud = function () {
    if (!this.state) return;
    var stats = getFactionStats(this.state);
    var total = Math.max(1, stats.totalUnits);
    $('dom-player').style.width = ((stats.units.player / total) * 100).toFixed(1) + '%';
    $('dom-neutral').style.width = ((stats.units.neutral / total) * 100).toFixed(1) + '%';
    $('dom-amber').style.width = ((stats.units.amber / total) * 100).toFixed(1) + '%';
    $('dom-coral').style.width = ((stats.units.coral / total) * 100).toFixed(1) + '%';

    var enemyUnits = stats.units.coral + stats.units.amber;
    $('hud-unit-counts').textContent = stats.units.player + ' vs ' + enemyUnits;
    $('hud-timer').textContent = formatTime(this.state.time);
    this.updateTutorialBanner();
  };

  MicrobeWarsApp.prototype.showEndScreen = function () {
    if (this.endShown || !this.state || !this.state.outcome) return;
    this.endShown = true;
    this.mode = 'ended';
    $('tutorial-banner').classList.add('hidden');

    var won = this.state.outcome === 'victory';
    var stars = computeStarRating(this.state);

    if (won) {
      if (this.state.isTutorial) {
        this.save.tutorialDone = true;
        persistSave(this.save);
      } else if (!this.state.isSkirmish && this.state.sectorId >= 1) {
        this.save.cleared[this.state.sectorId] = true;
        this.save.stars[this.state.sectorId] = Math.max(this.save.stars[this.state.sectorId] || 0, stars);
        persistSave(this.save);
      }
      this.buildSectorGrid();
      this.updateTitleProgress();
    }

    $('end-eyebrow').textContent = this.state.isTutorial
      ? (won ? 'TRAINING COMPLETE' : 'TRY AGAIN')
      : (this.state.isSkirmish ? 'SKIRMISH COMPLETE' : 'SECTOR ' + this.state.sectorId);
    var endTitle = $('end-title');
    endTitle.textContent = won ? 'CULTURE SECURED' : 'COLONY OVERRUN';
    endTitle.className = 'modal-title end-title ' + (won ? 'victory' : 'defeat');
    $('end-stars').innerHTML = renderStarsHtml(stars);
    $('end-time').textContent = formatTime(this.state.time);
    $('end-sent').textContent = String(this.state.stats.sentPlayer);
    $('end-clashes').textContent = String(this.state.stats.clashes);

    var nextBtn = $('btn-end-next');
    if (this.state.isSkirmish) {
      nextBtn.textContent = 'New Skirmish';
    } else if (this.state.isTutorial) {
      nextBtn.textContent = 'Enter Sector 1';
    } else if (won && this.state.sectorId < 10) {
      nextBtn.textContent = 'Next Sector';
    } else {
      nextBtn.textContent = won ? 'Sector Select' : 'Try Again';
    }

    this.showOnlyOverlay('overlay-end');
  };

  MicrobeWarsApp.prototype.findCellAt = function (dishPt, pad) {
    if (!this.state) return -1;
    var extra = typeof pad === 'number' ? pad : 16;
    var bestId = -1;
    var bestDist = Infinity;
    for (var i = 0; i < this.state.cells.length; i++) {
      var c = this.state.cells[i];
      var d = Math.hypot(dishPt.x - c.x, dishPt.y - c.y);
      if (d <= c.radius + extra && d < bestDist) {
        bestDist = d;
        bestId = c.id;
      }
    }
    return bestId;
  };

  MicrobeWarsApp.prototype.onPointerDown = function (ev) {
    this.audio.unlock();
    if (this.mode !== 'playing' || !this.state || this.state.paused || this.state.outcome) return;

    var rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : { left: 0, top: 0 };
    var dishPt = this.renderer.screenToDish(ev.clientX - rect.left, ev.clientY - rect.top);
    var cid = this.findCellAt(dishPt, 18);

    this.input.pointerDish = dishPt;
    this.input.hoverId = cid;
    this.input.downCellId = cid;
    this.input.movedOutsideDown = false;

    if (cid >= 0) {
      var cell = this.state.cells[cid];
      if (cell.owner === 'player') {
        /* Shift-click adds to multi-cell selection without clearing previous cells */
        if (ev.shiftKey) {
          if (this.input.selectedIds.indexOf(cid) < 0) {
            this.input.selectedIds.push(cid);
          }
        } else {
          this.input.selectedIds = [cid];
        }
        this.input.dragging = true;
        this.input.pointerId = ev.pointerId;
        if (this.canvas.setPointerCapture && ev.pointerId !== undefined) {
          try { this.canvas.setPointerCapture(ev.pointerId); } catch (_err) { /* ignore */ }
        }
      } else if (this.input.selectedIds.length > 0 && !ev.shiftKey) {
        /* Allow click-to-send when cells are already Shift-selected */
        sendMultiSwarm(this.state, this.input.selectedIds, cid, this.sendRatio);
        this.input.selectedIds = [];
      }
    } else if (!ev.shiftKey) {
      this.input.selectedIds = [];
    }
  };

  MicrobeWarsApp.prototype.onPointerMove = function (ev) {
    if (this.mode !== 'playing' || !this.state) return;
    var rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : { left: 0, top: 0 };
    var dishPt = this.renderer.screenToDish(ev.clientX - rect.left, ev.clientY - rect.top);
    var cid = this.findCellAt(dishPt, 18);
    this.input.pointerDish = dishPt;
    this.input.hoverId = cid;

    if (!this.input.dragging) return;
    if (cid !== this.input.downCellId) {
      this.input.movedOutsideDown = true;
    }
    /* Chain-drag across multiple friendly cells! */
    if (cid >= 0 && this.state.cells[cid].owner === 'player') {
      if (this.input.selectedIds.indexOf(cid) < 0) {
        this.input.selectedIds.push(cid);
        this.state.cells[cid].wobbleAmp = Math.min(1, this.state.cells[cid].wobbleAmp + 0.25);
        this.audio.playClick();
      }
    }
  };

  MicrobeWarsApp.prototype.onPointerUp = function (ev) {
    if (this.mode !== 'playing' || !this.state) return;
    var rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : { left: 0, top: 0 };
    var dishPt = this.renderer.screenToDish(ev.clientX - rect.left, ev.clientY - rect.top);
    var cid = this.findCellAt(dishPt, 20);
    var now = performance.now ? performance.now() : Date.now();

    if (this.input.dragging) {
      this.input.dragging = false;
      if (cid >= 0) {
        if (this.input.movedOutsideDown || this.input.selectedIds.length > 1 || cid !== this.input.downCellId) {
          sendMultiSwarm(this.state, this.input.selectedIds, cid, this.sendRatio);
          if (!ev.shiftKey) this.input.selectedIds = [];
        } else if (
          this.input.lastTapCell === cid &&
          now - this.input.lastTapTime <= 380
        ) {
          /* Double-click / double-tap on your cell rallies nearby allies to reinforce it */
          rallyToCell(this.state, 'player', cid, this.sendRatio, RALLY_RADIUS);
          this.input.selectedIds = [];
          this.input.lastTapTime = 0;
          this.input.lastTapCell = -1;
          return;
        }
      } else if (!ev.shiftKey) {
        this.input.selectedIds = [];
      }
    } else if (
      cid >= 0 &&
      this.input.lastTapCell === cid &&
      now - this.input.lastTapTime <= 380
    ) {
      /* Double-clicking an enemy/neutral cell rallies nearby friendly cells to attack it */
      rallyToCell(this.state, 'player', cid, this.sendRatio, RALLY_RADIUS);
      this.input.lastTapTime = 0;
      this.input.lastTapCell = -1;
      return;
    }

    if (cid >= 0 && !this.input.movedOutsideDown) {
      this.input.lastTapTime = now;
      this.input.lastTapCell = cid;
    }
  };

  MicrobeWarsApp.prototype.bindDom = function () {
    var self = this;

    window.addEventListener('resize', function () { self.renderer.resize(); });

    this.canvas.addEventListener('pointerdown', function (e) { self.onPointerDown(e); });
    this.canvas.addEventListener('pointermove', function (e) { self.onPointerMove(e); });
    this.canvas.addEventListener('pointerup', function (e) { self.onPointerUp(e); });
    this.canvas.addEventListener('pointercancel', function () {
      self.input.dragging = false;
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === '1') self.setRatio(0.25);
      else if (e.key === '2') self.setRatio(0.5);
      else if (e.key === '3') self.setRatio(0.75);
      else if (e.key === ' ' || e.code === 'Space') {
        if (self.mode === 'playing') {
          e.preventDefault();
          self.togglePause();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (self.mode === 'playing' || self.mode === 'ended') {
          self.restartCurrent();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        self.toggleMute();
      } else if (e.key === 'Escape') {
        self.input.selectedIds = [];
        if (self.mode === 'playing' && self.state && self.state.paused) {
          self.togglePause();
        } else if (self.mode === 'title') {
          self.showOnlyOverlay('overlay-title');
        }
      }
    });

    /* Title buttons */
    $('btn-play').addEventListener('click', function () {
      self.audio.unlock();
      if (!self.save.tutorialDone) {
        self.startSector(0);
      } else {
        var nextSec = 1;
        for (var i = 1; i <= 10; i++) {
          if (!self.save.cleared[i]) { nextSec = i; break; }
        }
        self.startSector(nextSec);
      }
    });
    $('btn-open-sectors').addEventListener('click', function () {
      self.audio.unlock();
      self.audio.playClick();
      self.buildSectorGrid();
      self.showOnlyOverlay('overlay-sectors');
    });
    $('btn-open-skirmish').addEventListener('click', function () {
      self.audio.unlock();
      self.audio.playClick();
      self.showOnlyOverlay('overlay-skirmish');
    });
    $('btn-title-tutorial').addEventListener('click', function () { self.startSector(0); });

    /* HUD buttons */
    $('btn-hud-tutorial').addEventListener('click', function () { self.startSector(0); });
    $('btn-hud-sectors').addEventListener('click', function () {
      if (self.state && !self.state.outcome) {
        self.state.paused = true;
        self.syncPauseButton();
      }
      self.buildSectorGrid();
      self.showOnlyOverlay('overlay-sectors');
    });
    $('btn-speed').addEventListener('click', function () { self.toggleSpeed(); });
    $('btn-pause').addEventListener('click', function () { self.togglePause(); });
    $('btn-restart').addEventListener('click', function () { self.restartCurrent(); });
    $('btn-mute').addEventListener('click', function () { self.toggleMute(); });
    $('btn-tutorial-skip').addEventListener('click', function () {
      self.save.tutorialDone = true;
      persistSave(self.save);
      self.startSector(1);
    });

    /* Ratio pills */
    $('btn-ratio-25').addEventListener('click', function () { self.setRatio(0.25); });
    $('btn-ratio-50').addEventListener('click', function () { self.setRatio(0.5); });
    $('btn-ratio-75').addEventListener('click', function () { self.setRatio(0.75); });

    /* Sector select modal */
    $('btn-sectors-tutorial').addEventListener('click', function () { self.startSector(0); });
    $('btn-sectors-close').addEventListener('click', function () {
      if (self.mode === 'title') {
        self.showOnlyOverlay('overlay-title');
      } else if (self.state && !self.state.outcome) {
        self.state.paused = false;
        self.syncPauseButton();
        self.showOnlyOverlay(null);
      } else {
        self.showOnlyOverlay('overlay-end');
      }
    });

    /* Skirmish modal */
    $('btn-skirmish-close').addEventListener('click', function () {
      self.showOnlyOverlay(self.mode === 'title' ? 'overlay-title' : null);
    });
    this.bindChoiceGroup('skirmish-diff-group', 'diff', function (v) { self.skirmishOpts.difficulty = v; });
    this.bindChoiceGroup('skirmish-factions-group', 'factions', function (v) { self.skirmishOpts.factions = Number(v); });
    this.bindChoiceGroup('skirmish-map-group', 'map', function (v) { self.skirmishOpts.mapId = v; });
    $('btn-skirmish-launch').addEventListener('click', function () {
      var cfg = generateSkirmishConfig({
        difficulty: self.skirmishOpts.difficulty,
        factions: self.skirmishOpts.factions,
        mapId: self.skirmishOpts.mapId,
        seed: Date.now() & 0xfffffff
      });
      self.startSector(cfg);
    });

    /* Pause overlay */
    $('btn-resume').addEventListener('click', function () { self.togglePause(); });
    $('btn-pause-restart').addEventListener('click', function () { self.restartCurrent(); });
    $('btn-pause-sectors').addEventListener('click', function () {
      self.buildSectorGrid();
      self.showOnlyOverlay('overlay-sectors');
    });
    $('btn-pause-title').addEventListener('click', function () { self.startAmbientDish(); });

    /* End overlay */
    $('btn-end-next').addEventListener('click', function () {
      if (!self.state) return;
      if (self.state.outcome !== 'victory') {
        self.restartCurrent();
      } else if (self.state.isSkirmish) {
        self.showOnlyOverlay('overlay-skirmish');
      } else if (self.state.isTutorial) {
        self.startSector(1);
      } else if (self.state.sectorId < 10) {
        self.startSector(self.state.sectorId + 1);
      } else {
        self.buildSectorGrid();
        self.showOnlyOverlay('overlay-sectors');
      }
    });
    $('btn-end-retry').addEventListener('click', function () { self.restartCurrent(); });
    $('btn-end-sectors').addEventListener('click', function () {
      self.buildSectorGrid();
      self.showOnlyOverlay('overlay-sectors');
    });
  };

  MicrobeWarsApp.prototype.bindChoiceGroup = function (groupId, attr, onSelect) {
    var group = $(groupId);
    if (!group) return;
    var buttons = group.querySelectorAll('.choice-btn');
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          for (var j = 0; j < buttons.length; j++) {
            buttons[j].classList.remove('active');
          }
          btn.classList.add('active');
          onSelect(btn.getAttribute('data-' + attr));
        });
      })(buttons[i]);
    }
  };

  MicrobeWarsApp.prototype.loop = function (ts) {
    var rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrame) / 1000));
    this.lastFrame = ts;

    if (this.state) {
      if (this.mode === 'title') {
        stepSimulation(this.state, rawDt);
        /* Restart ambient battle cleanly if one AI runs away */
        var ambStats = getFactionStats(this.state);
        if (ambStats.cells.player === 0 || ambStats.cells.coral === 0 || ambStats.cells.amber === 0 || this.state.time > 180) {
          this.state = createGameState(SECTORS[4], {
            aiPlayer: true,
            difficulty: 'medium',
            ambientMode: true,
            recordEvents: false,
            seed: (ts | 0) + 17
          });
        }
      } else if (this.mode === 'playing') {
        var simSteps = this.speed === 2 ? 2 : 1;
        for (var i = 0; i < simSteps; i++) {
          stepSimulation(this.state, rawDt);
        }
        this.renderer.ingestEvents(this.state.events, this.audio);

        if (this.state.outcome && !this.endShown) {
          this.showEndScreen();
        }
        this.hudTick += rawDt;
        if (this.hudTick >= 0.12) {
          this.hudTick = 0;
          this.updateHud();
        }
      }
      this.renderer.updateFx(rawDt);
      this.renderer.render(this.state, this.input);
    }

    this.rafId = window.requestAnimationFrame(this.loop.bind(this));
  };

  function bootstrap() {
    if ($('game-canvas')) {
      window.microbeWarsApp = new MicrobeWarsApp();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
