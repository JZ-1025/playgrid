/* ==========================================================================
   HEX BLOOM — Tactile Hex Chain-Reaction Territory Duel
   Zero external dependencies · Classic Script · Works via file:// & 16:9 iframe
   ========================================================================== */

(function (global) {
  'use strict';

  var SQRT3 = Math.sqrt(3);
  var MAX_CASCADE_WAVES = 40;

  var HEX_DIRS = [
    { q: 1, r: 0 },   // E
    { q: 1, r: -1 },  // NE
    { q: 0, r: -1 },  // NW
    { q: -1, r: 0 },  // W
    { q: -1, r: 1 },  // SW
    { q: 0, r: 1 }    // SE
  ];

  function hexKey(q, r) {
    return q + ',' + r;
  }

  function parseKey(key) {
    var parts = key.split(',');
    return { q: parseInt(parts[0], 10), r: parseInt(parts[1], 10) };
  }

  function hexDistance(q1, r1, q2, r2) {
    var dq = q1 - q2;
    var dr = r1 - r2;
    return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
  }

  function axialToPixel(q, r, size) {
    return {
      x: size * SQRT3 * (q + r * 0.5),
      y: size * 1.5 * r
    };
  }

  function cubeRound(qf, rf) {
    var sf = -qf - rf;
    var rq = Math.round(qf);
    var rr = Math.round(rf);
    var rs = Math.round(sf);

    var dq = Math.abs(rq - qf);
    var dr = Math.abs(rr - rf);
    var ds = Math.abs(rs - sf);

    if (dq > dr && dq > ds) {
      rq = -rr - rs;
    } else if (dr > ds) {
      rr = -rq - rs;
    }
    return { q: rq, r: rr };
  }

  function pixelToAxial(x, y, size) {
    var qf = ((SQRT3 / 3) * x - (1 / 3) * y) / size;
    var rf = ((2 / 3) * y) / size;
    return cubeRound(qf, rf);
  }

  function hexDisk(radius) {
    var coords = [];
    for (var r = -radius; r <= radius; r++) {
      var qMin = Math.max(-radius, -r - radius);
      var qMax = Math.min(radius, -r + radius);
      for (var q = qMin; q <= qMax; q++) {
        coords.push([q, r]);
      }
    }
    return coords;
  }

  function filterCoords(coords, excludeList) {
    var ex = {};
    for (var i = 0; i < excludeList.length; i++) {
      ex[hexKey(excludeList[i][0], excludeList[i][1])] = true;
    }
    var out = [];
    for (var j = 0; j < coords.length; j++) {
      var c = coords[j];
      if (!ex[hexKey(c[0], c[1])]) {
        out.push(c);
      }
    }
    return out;
  }

  /* ========================================================================
     Mandatory Interactive Guided Tutorial Island (7-Hex Mini-Island)
     ======================================================================== */

  var TUTORIAL_ISLAND = {
    id: 'tutorial',
    name: 'Tutorial Atoll',
    tagline: 'Learn Planting, Blooming & Chain Reactions',
    difficulty: 'tutorial',
    coords: [
      [-1, -1], [0, -1],
      [-1, 0], [0, 0], [1, 0],
      [0, 1], [1, 1]
    ],
    mountains: [],
    shrines: [],
    initialSeeds: [
      { q: 0, r: -1, owner: 2, seeds: 1 },
      { q: 0, r: 0, owner: 1, seeds: 3 },
      { q: 1, r: 0, owner: 2, seeds: 2 },
      { q: 0, r: 1, owner: 2, seeds: 2 },
      { q: 1, r: 1, owner: 2, seeds: 1 }
    ],
    steps: [
      {
        targetKey: '-1,-1',
        badge: 'STEP 1 / 3',
        text: 'Click the glowing corner hex to plant a Solar Seed. Notice its capacity ring (2 dots = blooms at 2!).'
      },
      {
        targetKey: '-1,-1',
        badge: 'STEP 2 / 3',
        text: 'Click the SAME hex again to reach capacity — watch it BLOOM and capture the neighboring Coral hex!'
      },
      {
        targetKey: '0,0',
        badge: 'STEP 3 / 3',
        text: 'Now trigger a 2-step CHAIN REACTION by clicking the primed center hex to wipe out the island!'
      }
    ]
  };

  /* ========================================================================
     10 Handcrafted Campaign Islands
     ======================================================================== */

  var DISK2 = hexDisk(2); // 19 hexes
  var DISK3 = hexDisk(3); // 37 hexes

  // Wide archipelago: Radius 3 trimmed to |r| <= 2 (31 hexes)
  var WIDE3 = filterCoords(DISK3, [
    [0, -3], [1, -3], [2, -3], [3, -3],
    [-3, 3], [-2, 3], [-1, 3], [0, 3]
  ]); // 29 hexes

  // Hex3 without the 6 outer corners (31 hexes, crisp 6-fold symmetry)
  var CHAMFER3 = filterCoords(DISK3, [
    [3, 0], [-3, 0], [0, 3], [0, -3], [3, -3], [-3, 3]
  ]); // 31 hexes

  var CAMPAIGN_ISLANDS = [
    {
      id: 1,
      name: 'Sunlit Atoll',
      tagline: 'Pure blooming duel · Claim the corners first',
      difficulty: 'easy',
      coords: DISK2,
      mountains: [],
      shrines: [],
      initialSeeds: []
    },
    {
      id: 2,
      name: 'Twin Spires',
      tagline: 'Obsidian peaks forge low-capacity corner traps',
      difficulty: 'easy',
      coords: DISK2.concat([[-3, 1], [3, -1]]),
      mountains: [[-1, 0], [1, 0]],
      shrines: [],
      initialSeeds: []
    },
    {
      id: 3,
      name: 'Golden Sanctuary',
      tagline: 'Contest the central Sun Shrine (-1 Cap · +1 Glow)',
      difficulty: 'easy',
      coords: DISK2,
      mountains: [],
      shrines: [[0, 0]],
      initialSeeds: []
    },
    {
      id: 4,
      name: 'Crescent Cove',
      tagline: 'A central basalt ridge divides twin sacred bays',
      difficulty: 'medium',
      coords: filterCoords(WIDE3, [[-1, -2], [1, 2], [3, -2], [-3, 2]]),
      mountains: [[-1, 1], [0, 0], [1, -1]],
      shrines: [[-1, -1], [1, 1]],
      initialSeeds: []
    },
    {
      id: 5,
      name: 'Coral Bridge',
      tagline: 'Chain-react across narrow obsidian narrows',
      difficulty: 'medium',
      coords: WIDE3,
      mountains: [[0, -2], [0, -1], [0, 1], [0, 2]],
      shrines: [[-2, 1], [2, -1]],
      initialSeeds: []
    },
    {
      id: 6,
      name: 'Obsidian Caldera',
      tagline: 'Three Sun Shrines orbit a volcanic crater',
      difficulty: 'medium',
      coords: CHAMFER3,
      mountains: [[0, 0], [-2, 1], [1, -2], [1, 1]],
      shrines: [[1, 0], [0, -1], [-1, 1]],
      initialSeeds: []
    },
    {
      id: 7,
      name: "Dragon's Spine",
      tagline: 'Explosive mountain passes cut a rugged spine',
      difficulty: 'medium',
      coords: WIDE3,
      mountains: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]],
      shrines: [[0, -1], [0, 1]],
      initialSeeds: []
    },
    {
      id: 8,
      name: 'Threefold Temple',
      tagline: 'Three obsidian-walled sanctuaries feed the plaza',
      difficulty: 'hard',
      coords: CHAMFER3,
      mountains: [[-1, -1], [2, -1], [-1, 2], [1, -1], [-2, 1], [1, 1]],
      shrines: [[0, -2], [2, 0], [-2, 2]],
      initialSeeds: []
    },
    {
      id: 9,
      name: 'Shattered Reef',
      tagline: 'Forward garrisons clash across 4 reef shrines',
      difficulty: 'hard',
      coords: CHAMFER3,
      mountains: [[-1, 0], [1, 0], [0, -2], [0, 2], [-2, 2], [2, -2]],
      shrines: [[-1, -1], [1, 1], [-1, 2], [1, -2]],
      initialSeeds: [
        { q: -2, r: 0, owner: 1, seeds: 1 },
        { q: -2, r: 1, owner: 1, seeds: 1 },
        { q: 2, r: 0, owner: 2, seeds: 1 },
        { q: 2, r: -1, owner: 2, seeds: 1 }
      ]
    },
    {
      id: 10,
      name: 'Sovereign Archipelago',
      tagline: 'Grand citadel · 5 Sun Shrines · Ultimate duel',
      difficulty: 'hard',
      coords: DISK3,
      mountains: [[-2, 1], [2, -1], [-1, -1], [1, 1], [-1, 2], [1, -2]],
      shrines: [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2]],
      initialSeeds: [
        { q: -3, r: 1, owner: 1, seeds: 1 },
        { q: -3, r: 2, owner: 1, seeds: 1 },
        { q: 3, r: -1, owner: 2, seeds: 1 },
        { q: 3, r: -2, owner: 2, seeds: 1 }
      ]
    }
  ];

  /* ========================================================================
     Skirmish Map Presets & Verified Random Island Generator
     ======================================================================== */

  function isConnectedPlayable(cellsByKey, cells) {
    var playable = [];
    for (var i = 0; i < cells.length; i++) {
      if (cells[i].type !== 'mountain') {
        playable.push(cells[i]);
      }
    }
    if (playable.length === 0) return false;
    var visited = {};
    var queue = [playable[0].key];
    visited[playable[0].key] = true;
    var count = 1;
    while (queue.length > 0) {
      var cur = cellsByKey[queue.shift()];
      for (var n = 0; n < cur.neighbors.length; n++) {
        var nk = cur.neighbors[n];
        if (!visited[nk]) {
          visited[nk] = true;
          count++;
          queue.push(nk);
        }
      }
    }
    return count === playable.length;
  }

  function validateMapDef(mapDef) {
    var state = createBoardState(mapDef);
    if (!isConnectedPlayable(state.cellsByKey, state.cells)) {
      return { ok: false, reason: 'Playable hexes are not connected' };
    }
    var playableCount = 0;
    for (var i = 0; i < state.cells.length; i++) {
      var c = state.cells[i];
      if (c.type === 'mountain') continue;
      playableCount++;
      if (c.neighbors.length < 2) {
        return { ok: false, reason: 'Hex ' + c.key + ' has < 2 open neighbors' };
      }
      if (c.type === 'shrine' && c.neighbors.length < 3) {
        return { ok: false, reason: 'Sun Shrine ' + c.key + ' has < 3 open neighbors' };
      }
      if (c.capacity < 2) {
        return { ok: false, reason: 'Hex ' + c.key + ' has capacity < 2' };
      }
      if (c.seeds >= c.capacity) {
        return { ok: false, reason: 'Hex ' + c.key + ' starts at or above capacity' };
      }
    }
    if (playableCount < 6) {
      return { ok: false, reason: 'Too few playable hexes' };
    }
    return { ok: true, playableCount: playableCount };
  }

  function buildRandomSkirmishMap(rng) {
    var rand = rng || Math.random;
    for (var attempt = 0; attempt < 30; attempt++) {
      // Start from WIDE3 or CHAMFER3 and carve symmetric features
      var baseCoords = rand() < 0.5 ? WIDE3.slice() : CHAMFER3.slice();
      // Remove 0..2 symmetric outer pairs
      var removable = [];
      for (var i = 0; i < baseCoords.length; i++) {
        var c = baseCoords[i];
        if (hexDistance(0, 0, c[0], c[1]) === 3 && (c[0] > 0 || (c[0] === 0 && c[1] > 0))) {
          removable.push(c);
        }
      }
      var drops = [];
      var dropPairs = Math.floor(rand() * 3);
      for (var d = 0; d < dropPairs && removable.length > 0; d++) {
        var idx = Math.floor(rand() * removable.length);
        var chosen = removable.splice(idx, 1)[0];
        drops.push(chosen, [-chosen[0], -chosen[1]]);
      }
      var coords = filterCoords(baseCoords, drops);

      // Build candidate interior list for symmetric mountains & shrines
      var interiorHalf = [];
      for (var j = 0; j < coords.length; j++) {
        var pt = coords[j];
        var dist = hexDistance(0, 0, pt[0], pt[1]);
        if (dist >= 1 && dist <= 2 && (pt[0] > 0 || (pt[0] === 0 && pt[1] > 0))) {
          interiorHalf.push(pt);
        }
      }
      // Shuffle interiorHalf
      for (var s = interiorHalf.length - 1; s > 0; s--) {
        var k = Math.floor(rand() * (s + 1));
        var tmp = interiorHalf[s];
        interiorHalf[s] = interiorHalf[k];
        interiorHalf[k] = tmp;
      }

      var mountains = [];
      var shrines = [];
      var mPairs = 1 + Math.floor(rand() * 3); // 2 to 6 mountains
      var sPairs = 1 + Math.floor(rand() * 2); // 2 to 4 shrines
      var cursor = 0;

      if (rand() < 0.45) {
        shrines.push([0, 0]);
      } else if (rand() < 0.45) {
        mountains.push([0, 0]);
      }

      for (var mp = 0; mp < mPairs && cursor < interiorHalf.length; mp++) {
        var m = interiorHalf[cursor++];
        mountains.push(m, [-m[0], -m[1]]);
      }
      for (var sp = 0; sp < sPairs && cursor < interiorHalf.length; sp++) {
        var sh = interiorHalf[cursor++];
        shrines.push(sh, [-sh[0], -sh[1]]);
      }

      var mapDef = {
        id: 'skirmish-random',
        name: 'Random Archipelago',
        tagline: 'Procedurally sculpted symmetric island',
        coords: coords,
        mountains: mountains,
        shrines: shrines,
        initialSeeds: []
      };

      if (validateMapDef(mapDef).ok) {
        return mapDef;
      }
    }

    // Fallback guaranteed valid map
    return buildSkirmishMap('spires');
  }

  function buildSkirmishMap(presetKey, rng) {
    switch (presetKey) {
      case 'classic':
        return {
          id: 'skirmish-classic',
          name: 'Classic Hex (19)',
          tagline: 'Pure 19-hex tactical duel',
          coords: DISK2,
          mountains: [],
          shrines: [],
          initialSeeds: []
        };
      case 'grand':
        return {
          id: 'skirmish-grand',
          name: 'Grand Atoll (37)',
          tagline: 'Expansive 37-hex open archipelago',
          coords: DISK3,
          mountains: [],
          shrines: [[0, 0]],
          initialSeeds: []
        };
      case 'spires':
        return {
          id: 'skirmish-spires',
          name: 'Obsidian Spires',
          tagline: 'Mountain walls forge explosive choke traps',
          coords: WIDE3,
          mountains: [[-1, 1], [1, -1], [-2, 0], [2, 0]],
          shrines: [[0, -1], [0, 1]],
          initialSeeds: []
        };
      case 'shrines':
        return {
          id: 'skirmish-shrines',
          name: 'Twin Shrines',
          tagline: 'High-tempo shrine battleground',
          coords: CHAMFER3,
          mountains: [[0, 0]],
          shrines: [[-1, 0], [1, 0], [0, -2], [0, 2]],
          initialSeeds: []
        };
      case 'caldera':
        return {
          id: 'skirmish-caldera',
          name: 'Volcanic Ring',
          tagline: 'Circular crater archipelago',
          coords: CHAMFER3,
          mountains: [[0, 0], [-2, 1], [1, -2], [1, 1]],
          shrines: [[1, 0], [0, -1], [-1, 1]],
          initialSeeds: []
        };
      case 'random':
      default:
        return buildRandomSkirmishMap(rng);
    }
  }

  /* ========================================================================
     Board State Construction & Deterministic Chain-Reaction Engine
     ======================================================================== */

  function createBoardState(mapDef) {
    var mountainSet = {};
    var shrineSet = {};
    var i;

    for (i = 0; i < (mapDef.mountains || []).length; i++) {
      mountainSet[hexKey(mapDef.mountains[i][0], mapDef.mountains[i][1])] = true;
    }
    for (i = 0; i < (mapDef.shrines || []).length; i++) {
      shrineSet[hexKey(mapDef.shrines[i][0], mapDef.shrines[i][1])] = true;
    }

    var cellsByKey = {};
    var cells = [];

    for (i = 0; i < mapDef.coords.length; i++) {
      var q = mapDef.coords[i][0];
      var r = mapDef.coords[i][1];
      var key = hexKey(q, r);
      if (cellsByKey[key]) continue;

      var type = 'normal';
      if (mountainSet[key]) type = 'mountain';
      else if (shrineSet[key]) type = 'shrine';

      var cell = {
        q: q,
        r: r,
        key: key,
        type: type,
        owner: 0,
        seeds: 0,
        shrineCharge: type === 'shrine' ? 1 : 0,
        neighbors: [],
        capacity: 0
      };
      cellsByKey[key] = cell;
      cells.push(cell);
    }

    // Sort top-to-bottom (by r, then q) for clean 3D painter's order
    cells.sort(function (a, b) {
      if (a.r !== b.r) return a.r - b.r;
      return a.q - b.q;
    });

    // Compute playable neighbors and capacities
    for (i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (c.type === 'mountain') {
        c.neighbors = [];
        c.capacity = 0;
        continue;
      }
      var neigh = [];
      for (var d = 0; d < HEX_DIRS.length; d++) {
        var nk = hexKey(c.q + HEX_DIRS[d].q, c.r + HEX_DIRS[d].r);
        var nb = cellsByKey[nk];
        if (nb && nb.type !== 'mountain') {
          neigh.push(nk);
        }
      }
      c.neighbors = neigh;
      if (c.type === 'shrine') {
        c.capacity = Math.max(2, neigh.length - 1);
      } else {
        c.capacity = Math.max(1, neigh.length);
      }
    }

    // Apply initial seeds
    var init = mapDef.initialSeeds || [];
    for (i = 0; i < init.length; i++) {
      var item = init[i];
      var k = hexKey(item.q, item.r);
      var target = cellsByKey[k];
      if (target && target.type !== 'mountain') {
        target.owner = item.owner;
        target.seeds = item.seeds;
        if (target.type === 'shrine' && item.seeds > 0) {
          target.shrineCharge = 0;
        }
      }
    }

    return {
      cellsByKey: cellsByKey,
      cells: cells,
      currentPlayer: 1,
      turnsTaken: { 1: 0, 2: 0 },
      turnNumber: 1,
      winner: 0
    };
  }

  function cloneBoardState(state) {
    var cellsByKey = {};
    var cells = new Array(state.cells.length);
    for (var i = 0; i < state.cells.length; i++) {
      var c = state.cells[i];
      var copy = {
        q: c.q,
        r: c.r,
        key: c.key,
        type: c.type,
        owner: c.owner,
        seeds: c.seeds,
        shrineCharge: c.shrineCharge,
        neighbors: c.neighbors, // Immutable topology array
        capacity: c.capacity
      };
      cells[i] = copy;
      cellsByKey[copy.key] = copy;
    }
    return {
      cellsByKey: cellsByKey,
      cells: cells,
      currentPlayer: state.currentPlayer,
      turnsTaken: { 1: state.turnsTaken[1], 2: state.turnsTaken[2] },
      turnNumber: state.turnNumber,
      winner: state.winner
    };
  }

  function isLegalMove(state, key, player) {
    if (state.winner !== 0) return false;
    var cell = state.cellsByKey[key];
    if (!cell || cell.type === 'mountain') return false;
    return cell.owner === 0 || cell.owner === player;
  }

  function getLegalMoves(state, player) {
    if (state.winner !== 0) return [];
    var moves = [];
    for (var i = 0; i < state.cells.length; i++) {
      var c = state.cells[i];
      if (c.type !== 'mountain' && (c.owner === 0 || c.owner === player)) {
        moves.push(c.key);
      }
    }
    return moves;
  }

  function countBoardStats(state) {
    var hexes1 = 0;
    var hexes2 = 0;
    var seeds1 = 0;
    var seeds2 = 0;
    var neutral = 0;
    var totalPlayable = 0;
    for (var i = 0; i < state.cells.length; i++) {
      var c = state.cells[i];
      if (c.type === 'mountain') continue;
      totalPlayable++;
      if (c.owner === 1) {
        hexes1++;
        seeds1 += c.seeds;
      } else if (c.owner === 2) {
        hexes2++;
        seeds2 += c.seeds;
      } else {
        neutral++;
      }
    }
    return {
      hexes1: hexes1,
      hexes2: hexes2,
      seeds1: seeds1,
      seeds2: seeds2,
      neutral: neutral,
      totalPlayable: totalPlayable
    };
  }

  function checkWinner(state, isTutorial) {
    var stats = countBoardStats(state);
    var eligible = isTutorial || (state.turnsTaken[1] >= 1 && state.turnsTaken[2] >= 1);
    if (!eligible) return 0;
    if (stats.hexes1 > 0 && stats.hexes2 === 0) return 1;
    if (stats.hexes2 > 0 && stats.hexes1 === 0) return 2;
    return 0;
  }

  function simulateMove(state, key, player, options) {
    var opts = options || {};
    var isTutorial = !!opts.isTutorial;
    var recordDetails = opts.recordDetails !== false;

    if (!isLegalMove(state, key, player)) {
      return { valid: false };
    }

    var next = cloneBoardState(state);
    var target = next.cellsByKey[key];
    var opponent = player === 1 ? 2 : 1;

    target.owner = player;
    target.seeds += 1;
    var initialShrineClaim = false;
    if (target.type === 'shrine' && target.shrineCharge > 0) {
      target.seeds += target.shrineCharge;
      target.shrineCharge = 0;
      initialShrineClaim = true;
    }

    next.turnsTaken[player] += 1;

    var waves = [];
    var totalBlooms = 0;
    var capturedSet = {};
    var capturedCount = 0;
    var bloomingWaveByKey = {};
    var winner = 0;

    for (var waveNum = 1; waveNum <= MAX_CASCADE_WAVES; waveNum++) {
      // Collect all hexes at or above critical capacity simultaneously
      var bursting = [];
      for (var i = 0; i < next.cells.length; i++) {
        var c = next.cells[i];
        if (c.type !== 'mountain' && c.seeds >= c.capacity) {
          bursting.push(c);
        }
      }

      if (bursting.length === 0) {
        break;
      }

      var waveBursts = [];
      var incomingByKey = {};

      // Subtract capacity from every bursting hex first (order-independent!)
      for (var b = 0; b < bursting.length; b++) {
        var bc = bursting[b];
        bc.seeds -= bc.capacity;
        if (bc.seeds === 0) {
          bc.owner = 0;
        }
        totalBlooms++;
        if (recordDetails) {
          if (!bloomingWaveByKey[bc.key]) {
            bloomingWaveByKey[bc.key] = waveNum;
          }
          waveBursts.push({
            fromKey: bc.key,
            targets: bc.neighbors.slice(),
            residualSeeds: bc.seeds,
            residualOwner: bc.owner
          });
        }
        for (var n = 0; n < bc.neighbors.length; n++) {
          var nk = bc.neighbors[n];
          if (!incomingByKey[nk]) {
            incomingByKey[nk] = { count: 0, fromKeys: [] };
          }
          incomingByKey[nk].count += 1;
          if (recordDetails) {
            incomingByKey[nk].fromKeys.push(bc.key);
          }
        }
      }

      // Deliver all incoming seeds simultaneously
      var waveLandings = [];
      var incomingKeys = Object.keys(incomingByKey);
      for (var kIdx = 0; kIdx < incomingKeys.length; kIdx++) {
        var ik = incomingKeys[kIdx];
        var inc = incomingByKey[ik];
        var dest = next.cellsByKey[ik];
        var wasEnemy = dest.owner === opponent;
        if (wasEnemy && !capturedSet[ik]) {
          capturedSet[ik] = true;
          capturedCount++;
        }
        dest.owner = player;
        dest.seeds += inc.count;
        var absorbedShrine = false;
        if (dest.type === 'shrine' && dest.shrineCharge > 0) {
          dest.seeds += dest.shrineCharge;
          dest.shrineCharge = 0;
          absorbedShrine = true;
        }
        if (recordDetails) {
          waveLandings.push({
            key: ik,
            fromKeys: inc.fromKeys,
            addedSeeds: inc.count,
            wasEnemy: wasEnemy,
            absorbedShrine: absorbedShrine,
            newSeeds: dest.seeds,
            newOwner: dest.owner
          });
        }
      }

      // Immediately check victory after wave so infinite loops halt upon total wipeout!
      winner = checkWinner(next, isTutorial);

      if (recordDetails) {
        waves.push({
          waveIndex: waveNum,
          bursts: waveBursts,
          landings: waveLandings,
          statsAfter: countBoardStats(next),
          endedInVictory: winner !== 0
        });
      }

      if (winner !== 0) {
        break;
      }
    }

    if (winner === 0) {
      winner = checkWinner(next, isTutorial);
    }

    next.winner = winner;
    if (winner === 0) {
      next.currentPlayer = isTutorial ? 1 : opponent;
      next.turnNumber += 1;
    }

    return {
      valid: true,
      nextState: next,
      initialShrineClaim: initialShrineClaim,
      waves: waves,
      waveCount: waves.length,
      totalBlooms: totalBlooms,
      capturedCount: capturedCount,
      capturedSet: capturedSet,
      bloomingWaveByKey: bloomingWaveByKey,
      winner: winner
    };
  }

  /* ========================================================================
     Tactical AI Engine (Easy / Medium / Hard with Alpha-Beta Minimax)
     ======================================================================== */

  function evaluateBoard(state, aiPlayer, nextToMove) {
    var opp = aiPlayer === 1 ? 2 : 1;
    if (state.winner === aiPlayer) return 100000;
    if (state.winner === opp) return -100000;

    var score = 0;
    var cells = state.cells;
    var byKey = state.cellsByKey;

    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (c.type === 'mountain') continue;

      if (c.owner === 0) {
        // Small bonus if unclaimed shrine is adjacent ONLY to us
        continue;
      }

      var isAi = c.owner === aiPlayer;
      var sign = isAi ? 1 : -1;
      var margin = c.capacity - c.seeds; // >= 1 normally

      // Base territory + seed mass
      var val = 11 + c.seeds * 6;

      // Low-capacity strategic tiles (corners / mountain traps)
      if (c.capacity === 2) val += 15;
      else if (c.capacity === 3) val += 8;
      else if (c.capacity === 4) val += 3;

      // Sun Shrine ownership bonus
      if (c.type === 'shrine') {
        val += 16;
      }

      // Critical mass & neighbor threat analysis
      var adjOppPrimed = 0;
      var adjOwnPrimed = 0;
      var adjOppNonPrimed = 0;

      for (var n = 0; n < c.neighbors.length; n++) {
        var nb = byKey[c.neighbors[n]];
        if (nb.owner === 0) continue;
        var nbMargin = nb.capacity - nb.seeds;
        if (nb.owner !== c.owner) {
          if (nbMargin <= 1) adjOppPrimed++;
          else adjOppNonPrimed++;
        } else {
          if (nbMargin <= 1) adjOwnPrimed++;
        }
      }

      if (margin <= 1) {
        // This cell is PRIMED!
        if (adjOppPrimed > 0) {
          // Dangerous standoff! Whoever moves next captures this cluster!
          var holderMovesNext = (c.owner === nextToMove);
          if (holderMovesNext) {
            val += 24 + c.seeds * 3;
          } else {
            val -= 34 + c.seeds * 5;
          }
        } else {
          // Safely primed threat
          val += 13 + adjOppNonPrimed * 8 + adjOwnPrimed * 7;
        }
      } else if (adjOppPrimed > 0) {
        // Unprimed cell next to an enemy bomb is vulnerable if enemy moves next
        if (c.owner !== nextToMove) {
          val -= 8 * adjOppPrimed;
        }
      }

      score += sign * val;
    }

    return score;
  }

  function chooseAIMove(state, aiPlayer, difficulty, rng) {
    var rand = rng || Math.random;
    var moves = getLegalMoves(state, aiPlayer);
    if (moves.length === 0) return null;

    var opp = aiPlayer === 1 ? 2 : 1;

    // 1. Always check for an immediate 1-move win!
    var scored = [];
    for (var i = 0; i < moves.length; i++) {
      var mk = moves[i];
      var res = simulateMove(state, mk, aiPlayer, { recordDetails: false });
      if (!res.valid) continue;
      if (res.winner === aiPlayer) {
        return mk;
      }
      var eval1 = evaluateBoard(res.nextState, aiPlayer, opp);
      // Tiny tiebreaker jitter so games feel organic
      scored.push({
        key: mk,
        res: res,
        score1: eval1 + (rand() - 0.5) * 1.2
      });
    }

    if (scored.length === 0) return moves[0];

    scored.sort(function (a, b) {
      return b.score1 - a.score1;
    });

    // EASY AI: Plays sensibly with occasional suboptimal picks from top 4
    if (difficulty === 'easy') {
      var poolSize = Math.min(4, scored.length);
      var r = rand();
      var pickIdx = 0;
      if (r > 0.55 && poolSize >= 2) pickIdx = 1;
      if (r > 0.80 && poolSize >= 3) pickIdx = 2;
      if (r > 0.93 && poolSize >= 4) pickIdx = 3;
      return scored[pickIdx].key;
    }

    // MEDIUM AI: 1-ply sorted + 2-ply counter-bloom check on top 6 candidates
    if (difficulty === 'medium') {
      var topM = Math.min(6, scored.length);
      var bestMedKey = scored[0].key;
      var bestMedScore = -Infinity;

      for (var m = 0; m < topM; m++) {
        var cand = scored[m];
        var oppMoves = getLegalMoves(cand.res.nextState, opp);
        var worstAfterOpp = cand.score1;

        if (oppMoves.length > 0) {
          // Check opponent's most dangerous moves (primed hexes, shrines, or top quick moves)
          var worstReply = Infinity;
          var checked = 0;
          for (var om = 0; om < oppMoves.length; om++) {
            var ok = oppMoves[om];
            var ocell = cand.res.nextState.cellsByKey[ok];
            // Prioritize primed cells, unclaimed shrines, and occupied cells
            var isPriority = (ocell.owner === opp && ocell.seeds >= ocell.capacity - 1) ||
              (ocell.type === 'shrine' && ocell.shrineCharge > 0) ||
              (ocell.capacity === 2 && ocell.owner === 0);
            if (!isPriority && checked >= 8) continue;
            checked++;
            var oppRes = simulateMove(cand.res.nextState, ok, opp, { recordDetails: false });
            var val2 = evaluateBoard(oppRes.nextState, aiPlayer, aiPlayer);
            if (val2 < worstReply) worstReply = val2;
            if (oppRes.winner === opp) {
              worstReply = -100000;
              break;
            }
          }
          if (worstReply < Infinity) {
            worstAfterOpp = worstReply * 0.72 + cand.score1 * 0.28;
          }
        }

        if (worstAfterOpp > bestMedScore) {
          bestMedScore = worstAfterOpp;
          bestMedKey = cand.key;
        }
      }
      return bestMedKey;
    }

    // HARD AI: 2-Ply Alpha-Beta Minimax with smart move ordering
    var topK1 = Math.min(14, scored.length);
    var alpha = -Infinity;
    var bestHardKey = scored[0].key;

    for (var h = 0; h < topK1; h++) {
      var c1 = scored[h];
      var s1 = c1.nextState || c1.res.nextState;
      var oppMovesH = getLegalMoves(s1, opp);

      if (oppMovesH.length === 0) {
        return c1.key;
      }

      // Order opponent's replies quickly by urgency (primed cells, shrines, corners first)
      var orderedOpp = [];
      for (var oi = 0; oi < oppMovesH.length; oi++) {
        var oKey = oppMovesH[oi];
        var oc = s1.cellsByKey[oKey];
        var prio = 0;
        if (oc.owner === opp && oc.seeds >= oc.capacity - 1) prio += 100;
        else if (oc.type === 'shrine' && oc.shrineCharge > 0) prio += 60;
        else if (oc.owner === opp) prio += 25 + oc.seeds * 5;
        else if (oc.capacity === 2) prio += 30;
        else if (oc.capacity === 3) prio += 15;
        orderedOpp.push({ key: oKey, prio: prio });
      }
      orderedOpp.sort(function (a, b) { return b.prio - a.prio; });

      var topK2 = Math.min(12, orderedOpp.length);
      var minVal = Infinity;

      for (var rIdx = 0; rIdx < topK2; rIdx++) {
        var oRes = simulateMove(s1, orderedOpp[rIdx].key, opp, { recordDetails: false });
        if (!oRes.valid) continue;
        var val = evaluateBoard(oRes.nextState, aiPlayer, aiPlayer);
        if (val < minVal) {
          minVal = val;
        }
        // Alpha cutoff!
        if (minVal <= alpha) {
          break;
        }
      }

      // Blend slight preference for immediate dominance on ties
      var totalVal = minVal + c1.score1 * 0.04;
      if (totalVal > alpha) {
        alpha = totalVal;
        bestHardKey = c1.key;
      }
    }

    return bestHardKey;
  }

  /* ========================================================================
     Export Core for Headless Testing (JavaScriptCore / jsc)
     ======================================================================== */

  var HexBloomCore = {
    HEX_DIRS: HEX_DIRS,
    MAX_CASCADE_WAVES: MAX_CASCADE_WAVES,
    hexKey: hexKey,
    parseKey: parseKey,
    hexDistance: hexDistance,
    axialToPixel: axialToPixel,
    pixelToAxial: pixelToAxial,
    hexDisk: hexDisk,
    TUTORIAL_ISLAND: TUTORIAL_ISLAND,
    CAMPAIGN_ISLANDS: CAMPAIGN_ISLANDS,
    buildSkirmishMap: buildSkirmishMap,
    validateMapDef: validateMapDef,
    createBoardState: createBoardState,
    cloneBoardState: cloneBoardState,
    isLegalMove: isLegalMove,
    getLegalMoves: getLegalMoves,
    countBoardStats: countBoardStats,
    checkWinner: checkWinner,
    simulateMove: simulateMove,
    evaluateBoard: evaluateBoard,
    chooseAIMove: chooseAIMove
  };

  if (global) {
    global.HexBloomCore = HexBloomCore;
  }

  // Stop here if running headless (e.g., jsc verification without DOM)
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  /* ========================================================================
     Procedural Web Audio API Sound Engine (Marimba / Kalimba & Blooms)
     ======================================================================== */

  // Warm C Major Pentatonic ascending scale frequencies (C4 -> G6)
  var PENTATONIC = [
    261.63, 293.66, 329.63, 392.00, 440.00,
    523.25, 587.33, 659.25, 783.99, 880.00,
    1046.50, 1174.66, 1318.51, 1567.98
  ];

  var SoundEngine = {
    ctx: null,
    muted: false,
    lastHoverTs: 0,

    init: function () {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        this.ctx = null;
      }
    },

    setMuted: function (m) {
      this.muted = !!m;
    },

    // Warm marimba/kalimba tone with authentic wooden bar overtone (~3.98x fundamental)
    playMarimba: function (freq, delay, duration, volume) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      var now = this.ctx.currentTime + (delay || 0);
      var dur = duration || 0.36;
      var vol = volume || 0.18;

      var master = this.ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(vol, now + 0.006);
      master.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      master.connect(this.ctx.destination);

      // Fundamental warm woody sine
      var osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc1.connect(master);
      osc1.start(now);
      osc1.stop(now + dur + 0.02);

      // Marimba 4th harmonic bar ping (decays quickly for crisp tactile attack)
      var overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.0001, now);
      overtoneGain.gain.linearRampToValueAtTime(vol * 0.28, now + 0.003);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0005, now + Math.min(0.08, dur * 0.28));
      overtoneGain.connect(this.ctx.destination);

      var osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 3.98, now);
      osc2.connect(overtoneGain);
      osc2.start(now);
      osc2.stop(now + 0.1);
    },

    playPlant: function (fillRatio, player) {
      var baseIdx = player === 1 ? 0 : 1;
      var step = Math.min(4, Math.floor(fillRatio * 4));
      var freq = PENTATONIC[baseIdx + step];
      this.playMarimba(freq, 0, 0.24, 0.15);
    },

    playBloomWave: function (waveIndex, burstCount, player) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      var idx = Math.min(PENTATONIC.length - 1, Math.max(0, waveIndex + 1));
      var root = PENTATONIC[idx];
      var fifth = PENTATONIC[Math.min(PENTATONIC.length - 1, idx + 2)];
      var octave = root * 2;

      // Slight timbral brightness difference between Solar and Coral
      var shift = player === 1 ? 1.0 : 0.94387; // Half-step warmer for Coral

      // Arpeggiate crisp ascending marimba petals
      var notes = Math.min(4, Math.max(1, burstCount));
      for (var i = 0; i < notes; i++) {
        var f = (i % 2 === 0 ? root : fifth) * shift;
        this.playMarimba(f, i * 0.024, 0.42, 0.17 / Math.sqrt(notes));
      }

      // High shimmering botanical chime on wave >= 2
      if (waveIndex >= 2) {
        this.playMarimba(octave * shift, 0.03, 0.34, 0.09);
      }

      // Soft airy bloom pop (filtered burst)
      var now = this.ctx.currentTime;
      var popOsc = this.ctx.createOscillator();
      var popGain = this.ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(170 + waveIndex * 28, now);
      popOsc.frequency.exponentialRampToValueAtTime(62, now + 0.11);
      popGain.gain.setValueAtTime(0.001, now);
      popGain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      popGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
      popOsc.connect(popGain);
      popGain.connect(this.ctx.destination);
      popOsc.start(now);
      popOsc.stop(now + 0.13);
    },

    playShrineClaim: function () {
      this.playMarimba(523.25, 0.0, 0.48, 0.14);
      this.playMarimba(783.99, 0.055, 0.52, 0.13);
      this.playMarimba(1046.5, 0.11, 0.62, 0.11);
    },

    playHover: function () {
      if (this.muted) return;
      var nowMs = performance.now();
      if (nowMs - this.lastHoverTs < 48) return;
      this.lastHoverTs = nowMs;
      this.playMarimba(392.0, 0, 0.06, 0.026);
    },

    playUndo: function () {
      this.playMarimba(329.63, 0, 0.14, 0.1);
      this.playMarimba(261.63, 0.05, 0.18, 0.09);
    },

    playVictory: function () {
      var chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < chord.length; i++) {
        this.playMarimba(chord[i], i * 0.068, 0.72, 0.15);
      }
    },

    playDefeat: function () {
      var chord = [392.0, 349.23, 311.13, 261.63];
      for (var i = 0; i < chord.length; i++) {
        this.playMarimba(chord[i], i * 0.11, 0.55, 0.13);
      }
    }
  };

  /* ========================================================================
     Persistence Helper
     ======================================================================== */

  var STORAGE_KEY = 'hex_bloom_save_v1';

  function loadSave() {
    var fallback = {
      tutorialDone: false,
      unlockedUpTo: 1,
      completed: {},
      muted: false
    };
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return {
        tutorialDone: !!parsed.tutorialDone,
        unlockedUpTo: Math.max(1, Math.min(10, parsed.unlockedUpTo || 1)),
        completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
        muted: !!parsed.muted
      };
    } catch (e) {
      return fallback;
    }
  }

  function writeSave(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore storage failures under restricted file:// contexts
    }
  }

  /* ========================================================================
     Interactive Game Controller & Tactile Canvas Renderer
     ======================================================================== */

  var App = {
    canvas: null,
    ctx: null,
    dpr: 1,
    width: 1280,
    height: 720,

    // Layout metrics
    hexSize: 48,
    originX: 640,
    originY: 360,

    // Save & mode state
    save: null,
    mode: 'campaign',          // 'tutorial' | 'campaign' | 'skirmish'
    currentIslandId: 1,
    skirmishConfig: { opponent: 'medium', map: 'classic' },
    aiDifficulty: 'easy',      // 'easy' | 'medium' | 'hard' | 'pvp'
    currentMapDef: null,

    // Live logical state & visual state
    boardState: null,          // Authoritative logical board state
    renderState: null,         // Visual board state animated wave-by-wave!
    history: [],               // Undo snapshots
    tutorialStep: 0,           // 0, 1, 2
    maxChainThisMatch: 1,
    totalBloomsThisMatch: 0,

    // Interaction & hover preview
    hoveredKey: null,
    hoverPreview: null,
    inputLocked: false,
    aiTimerId: null,

    // Active animation systems
    animTime: 0,
    activeCascade: null,       // { waves, waveIdx, progress, duration, player, finalState, ... }
    flyingSeeds: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    cellPopTime: {},           // key -> { ts, strength, color }
    shakeAmp: 0,
    ambientMotes: [],

    // DOM cache
    dom: {},

    init: function () {
      this.save = loadSave();
      SoundEngine.setMuted(this.save.muted);

      this.cacheDOM();
      this.bindEvents();
      this.initAmbientMotes();
      this.updateMuteUI();
      this.updateTitleButton();

      // Load a gorgeous live preview board behind the Title modal
      this.loadIsland(1, false);
      this.showModal('modal-title');

      this.resize();
      this.lastFrameTs = performance.now();
      requestAnimationFrame(this.loop.bind(this));
    },

    cacheDOM: function () {
      var ids = [
        'game-canvas', 'stage', 'btn-home', 'btn-mode-pill', 'mode-pill-label',
        'tag-gold', 'tag-coral', 'name-p1', 'name-p2', 'score-gold', 'score-coral',
        'bar-gold', 'bar-coral', 'turn-badge', 'turn-text',
        'btn-undo', 'btn-restart', 'btn-tutorial', 'btn-mute', 'mute-icon',
        'tutorial-banner', 'tut-step-badge', 'tut-text', 'btn-skip-tutorial',
        'forecast-pill', 'stat-turn', 'stat-chain',
        'modal-title', 'btn-play-main', 'btn-play-label',
        'btn-open-campaign', 'btn-open-skirmish', 'btn-open-tut-from-title',
        'modal-campaign', 'campaign-grid', 'btn-unlock-all', 'btn-campaign-to-skirmish',
        'modal-skirmish', 'skirmish-opponent-group', 'skirmish-map-group', 'btn-start-skirmish',
        'modal-result', 'result-badge', 'result-title', 'result-sub',
        'res-turns', 'res-chain', 'res-blooms',
        'btn-result-primary', 'btn-result-replay', 'btn-result-undo', 'btn-result-campaign'
      ];
      for (var i = 0; i < ids.length; i++) {
        this.dom[ids[i]] = document.getElementById(ids[i]);
      }
      this.canvas = this.dom['game-canvas'];
      this.ctx = this.canvas.getContext('2d');
    },

    initAmbientMotes: function () {
      this.ambientMotes = [];
      for (var i = 0; i < 28; i++) {
        this.ambientMotes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.0 + Math.random() * 2.1,
          vx: (Math.random() - 0.5) * 0.008,
          vy: -0.006 - Math.random() * 0.012,
          phase: Math.random() * Math.PI * 2,
          warm: Math.random() < 0.72
        });
      }
    },

    bindEvents: function () {
      var self = this;

      window.addEventListener('resize', function () {
        self.resize();
      });

      // Canvas mouse/pointer
      this.canvas.addEventListener('pointermove', function (e) {
        self.onPointerMove(e);
      });
      this.canvas.addEventListener('pointerleave', function () {
        self.hoveredKey = null;
        self.hoverPreview = null;
        self.updateForecastPill();
      });
      this.canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        SoundEngine.init();
        self.onCanvasClick(e);
      });

      // Top HUD buttons
      this.dom['btn-home'].addEventListener('click', function () {
        SoundEngine.init();
        self.updateTitleButton();
        self.showModal('modal-title');
      });

      this.dom['btn-mode-pill'].addEventListener('click', function () {
        SoundEngine.init();
        self.renderCampaignGrid();
        self.showModal('modal-campaign');
      });

      this.dom['btn-undo'].addEventListener('click', function () {
        SoundEngine.init();
        self.undoMove();
      });

      this.dom['btn-restart'].addEventListener('click', function () {
        SoundEngine.init();
        self.restartCurrent();
      });

      this.dom['btn-tutorial'].addEventListener('click', function () {
        SoundEngine.init();
        self.hideAllModals();
        self.startTutorial();
      });

      this.dom['btn-mute'].addEventListener('click', function () {
        self.toggleMute();
      });

      // Tutorial skip
      this.dom['btn-skip-tutorial'].addEventListener('click', function () {
        SoundEngine.init();
        self.save.tutorialDone = true;
        writeSave(self.save);
        self.loadIsland(1, true);
      });

      // Title modal buttons
      this.dom['btn-play-main'].addEventListener('click', function () {
        SoundEngine.init();
        self.hideAllModals();
        if (!self.save.tutorialDone) {
          self.startTutorial();
        } else {
          var nextId = self.getNextPlayableIslandId();
          self.loadIsland(nextId, true);
        }
      });

      this.dom['btn-open-campaign'].addEventListener('click', function () {
        SoundEngine.init();
        self.renderCampaignGrid();
        self.showModal('modal-campaign');
      });

      this.dom['btn-open-skirmish'].addEventListener('click', function () {
        SoundEngine.init();
        self.showModal('modal-skirmish');
      });

      this.dom['btn-open-tut-from-title'].addEventListener('click', function () {
        SoundEngine.init();
        self.hideAllModals();
        self.startTutorial();
      });

      // Campaign modal
      this.dom['btn-unlock-all'].addEventListener('click', function () {
        self.save.unlockedUpTo = 10;
        self.save.tutorialDone = true;
        writeSave(self.save);
        self.renderCampaignGrid();
      });

      this.dom['btn-campaign-to-skirmish'].addEventListener('click', function () {
        self.showModal('modal-skirmish');
      });

      // Skirmish modal option groups
      this.dom['skirmish-opponent-group'].addEventListener('click', function (e) {
        var btn = e.target.closest('.choice-btn');
        if (!btn) return;
        self.skirmishConfig.opponent = btn.getAttribute('data-opponent');
        var all = self.dom['skirmish-opponent-group'].querySelectorAll('.choice-btn');
        for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
        btn.classList.add('active');
      });

      this.dom['skirmish-map-group'].addEventListener('click', function (e) {
        var btn = e.target.closest('.choice-btn');
        if (!btn) return;
        self.skirmishConfig.map = btn.getAttribute('data-map');
        var all = self.dom['skirmish-map-group'].querySelectorAll('.choice-btn');
        for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
        btn.classList.add('active');
      });

      this.dom['btn-start-skirmish'].addEventListener('click', function () {
        SoundEngine.init();
        self.hideAllModals();
        self.startSkirmish(self.skirmishConfig.opponent, self.skirmishConfig.map);
      });

      // Result modal buttons
      this.dom['btn-result-replay'].addEventListener('click', function () {
        self.hideAllModals();
        self.restartCurrent();
      });

      this.dom['btn-result-undo'].addEventListener('click', function () {
        self.hideAllModals();
        self.undoMove();
      });

      this.dom['btn-result-campaign'].addEventListener('click', function () {
        self.renderCampaignGrid();
        self.showModal('modal-campaign');
      });

      // Modal close buttons
      var closes = document.querySelectorAll('[data-close]');
      for (var c = 0; c < closes.length; c++) {
        closes[c].addEventListener('click', function (ev) {
          var targetId = ev.currentTarget.getAttribute('data-close');
          self.dom[targetId].classList.add('hidden');
        });
      }

      // Keyboard shortcuts
      window.addEventListener('keydown', function (e) {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        var key = e.key.toLowerCase();
        if (key === 'z') {
          if (self.isAnyModalOpen()) return;
          e.preventDefault();
          self.undoMove();
        } else if (key === 'r') {
          if (self.isAnyModalOpen()) return;
          e.preventDefault();
          self.restartCurrent();
        } else if (key === 'm') {
          e.preventDefault();
          self.toggleMute();
        } else if (key === 'escape') {
          if (!self.dom['modal-title'].classList.contains('hidden')) return;
          self.hideAllModals();
        }
      });
    },

    getNextPlayableIslandId: function () {
      for (var i = 1; i <= CAMPAIGN_ISLANDS.length; i++) {
        if (!this.save.completed[i]) {
          return Math.min(i, this.save.unlockedUpTo);
        }
      }
      return 10;
    },

    updateTitleButton: function () {
      if (!this.save.tutorialDone) {
        this.dom['btn-play-label'].textContent = 'Play — Guided Tutorial Island';
      } else {
        var nextId = this.getNextPlayableIslandId();
        var isl = CAMPAIGN_ISLANDS[nextId - 1];
        this.dom['btn-play-label'].textContent = 'Play Island ' + nextId + ': ' + isl.name;
      }
    },

    showModal: function (id) {
      this.hideAllModals();
      if (this.dom[id]) {
        this.dom[id].classList.remove('hidden');
      }
    },

    hideAllModals: function () {
      var list = ['modal-title', 'modal-campaign', 'modal-skirmish', 'modal-result'];
      for (var i = 0; i < list.length; i++) {
        if (this.dom[list[i]]) this.dom[list[i]].classList.add('hidden');
      }
    },

    isAnyModalOpen: function () {
      var list = ['modal-title', 'modal-campaign', 'modal-skirmish', 'modal-result'];
      for (var i = 0; i < list.length; i++) {
        if (this.dom[list[i]] && !this.dom[list[i]].classList.contains('hidden')) {
          return true;
        }
      }
      return false;
    },

    toggleMute: function () {
      this.save.muted = !this.save.muted;
      SoundEngine.setMuted(this.save.muted);
      writeSave(this.save);
      this.updateMuteUI();
    },

    updateMuteUI: function () {
      this.dom['mute-icon'].textContent = this.save.muted ? '🔇' : '🔊';
    },

    clearTimersAndAnimations: function () {
      if (this.aiTimerId) {
        clearTimeout(this.aiTimerId);
        this.aiTimerId = null;
      }
      this.activeCascade = null;
      this.flyingSeeds = [];
      this.particles = [];
      this.shockwaves = [];
      this.floatingTexts = [];
      this.cellPopTime = {};
      this.inputLocked = false;
      this.hoveredKey = null;
      this.hoverPreview = null;
    },

    startTutorial: function () {
      this.clearTimersAndAnimations();
      this.mode = 'tutorial';
      this.aiDifficulty = 'tutorial';
      this.currentMapDef = TUTORIAL_ISLAND;
      this.boardState = createBoardState(TUTORIAL_ISLAND);
      this.renderState = cloneBoardState(this.boardState);
      this.history = [];
      this.tutorialStep = 0;
      this.maxChainThisMatch = 1;
      this.totalBloomsThisMatch = 0;

      this.dom['mode-pill-label'].textContent = 'Guided Tutorial · 7 Hexes';
      this.dom['name-p1'].textContent = 'Solar';
      this.dom['name-p2'].textContent = 'Coral';
      this.dom['tutorial-banner'].classList.remove('hidden');
      this.updateTutorialBanner();
      this.fitBoard();
      this.updateHUD(this.renderState);
      this.updateForecastPill();
    },

    updateTutorialBanner: function () {
      if (this.mode !== 'tutorial') {
        this.dom['tutorial-banner'].classList.add('hidden');
        return;
      }
      var stepObj = TUTORIAL_ISLAND.steps[Math.min(this.tutorialStep, TUTORIAL_ISLAND.steps.length - 1)];
      this.dom['tut-step-badge'].textContent = stepObj.badge;
      this.dom['tut-text'].textContent = stepObj.text;
    },

    loadIsland: function (islandId, hideModals) {
      if (hideModals) this.hideAllModals();
      this.clearTimersAndAnimations();

      var island = CAMPAIGN_ISLANDS[Math.max(0, Math.min(CAMPAIGN_ISLANDS.length - 1, islandId - 1))];
      this.mode = 'campaign';
      this.currentIslandId = island.id;
      this.aiDifficulty = island.difficulty;
      this.currentMapDef = island;
      this.boardState = createBoardState(island);
      this.renderState = cloneBoardState(this.boardState);
      this.history = [];
      this.maxChainThisMatch = 1;
      this.totalBloomsThisMatch = 0;

      var diffLabel = island.difficulty.charAt(0).toUpperCase() + island.difficulty.slice(1);
      this.dom['mode-pill-label'].textContent = 'Island ' + island.id + ' · ' + island.name;
      this.dom['name-p1'].textContent = 'Solar';
      this.dom['name-p2'].textContent = 'Coral ' + diffLabel;
      this.dom['tutorial-banner'].classList.add('hidden');

      this.fitBoard();
      this.updateHUD(this.renderState);
      this.updateForecastPill();
    },

    startSkirmish: function (opponentMode, mapPreset) {
      this.clearTimersAndAnimations();
      var mapDef = buildSkirmishMap(mapPreset);
      this.mode = 'skirmish';
      this.skirmishConfig = { opponent: opponentMode, map: mapPreset };
      this.aiDifficulty = opponentMode;
      this.currentMapDef = mapDef;
      this.boardState = createBoardState(mapDef);
      this.renderState = cloneBoardState(this.boardState);
      this.history = [];
      this.maxChainThisMatch = 1;
      this.totalBloomsThisMatch = 0;

      var oppLabel = opponentMode === 'pvp'
        ? '2P Local'
        : (opponentMode.charAt(0).toUpperCase() + opponentMode.slice(1) + ' AI');
      this.dom['mode-pill-label'].textContent = mapDef.name + ' · ' + oppLabel;
      this.dom['name-p1'].textContent = opponentMode === 'pvp' ? 'P1 Solar' : 'Solar';
      this.dom['name-p2'].textContent = opponentMode === 'pvp' ? 'P2 Coral' : 'Coral ' + oppLabel.replace(' AI', '');
      this.dom['tutorial-banner'].classList.add('hidden');

      this.fitBoard();
      this.updateHUD(this.renderState);
      this.updateForecastPill();
    },

    restartCurrent: function () {
      if (this.mode === 'tutorial') {
        this.startTutorial();
      } else if (this.mode === 'campaign') {
        this.loadIsland(this.currentIslandId, true);
      } else {
        this.startSkirmish(this.skirmishConfig.opponent, this.skirmishConfig.map);
      }
    },

    renderCampaignGrid: function () {
      var grid = this.dom['campaign-grid'];
      grid.innerHTML = '';
      var self = this;

      for (var i = 0; i < CAMPAIGN_ISLANDS.length; i++) {
        (function (island) {
          var unlocked = island.id <= self.save.unlockedUpTo;
          var done = !!self.save.completed[island.id];
          var isCur = self.mode === 'campaign' && self.currentIslandId === island.id;

          var btn = document.createElement('button');
          btn.className = 'island-card' +
            (isCur ? ' island-current' : '') +
            (done ? ' island-completed' : '') +
            (!unlocked ? ' island-locked' : '');
          btn.disabled = !unlocked;

          var icons = '';
          if (island.mountains.length > 0) icons += '▲' + island.mountains.length + ' ';
          if (island.shrines.length > 0) icons += '✦' + island.shrines.length;
          if (!icons) icons = '⬡' + island.coords.length;

          btn.innerHTML =
            '<div class="island-top">' +
              '<span class="island-num">ISLAND ' + island.id + '</span>' +
              '<span class="island-status">' + (done ? '★' : (unlocked ? '●' : '🔒')) + '</span>' +
            '</div>' +
            '<div class="island-name">' + island.name + '</div>' +
            '<div class="island-tag">' + island.tagline + '</div>' +
            '<div class="island-meta">' +
              '<span class="diff-pill diff-' + island.difficulty + '">' + island.difficulty + '</span>' +
              '<span class="feature-icons">' + icons + '</span>' +
            '</div>';

          btn.addEventListener('click', function () {
            SoundEngine.init();
            self.loadIsland(island.id, true);
          });
          grid.appendChild(btn);
        })(CAMPAIGN_ISLANDS[i]);
      }
    },

    resize: function () {
      var rect = this.dom['stage'].getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, rect.width);
      this.height = Math.max(240, rect.height);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.fitBoard();
    },

    fitBoard: function () {
      if (!this.renderState || !this.renderState.cells.length) return;

      var minX = Infinity, maxX = -Infinity;
      var minY = Infinity, maxY = -Infinity;

      for (var i = 0; i < this.renderState.cells.length; i++) {
        var c = this.renderState.cells[i];
        var p = axialToPixel(c.q, c.r, 1);
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }

      // Include hex radius + 3D side extrusion padding
      var halfW = SQRT3 * 0.56;
      var unitW = (maxX - minX) + halfW * 2;
      var unitH = (maxY - minY) + 2.38;

      var topPad = this.mode === 'tutorial' ? 88 : 26;
      var botPad = 62;
      var sidePad = 36;

      var availW = Math.max(160, this.width - sidePad * 2);
      var availH = Math.max(140, this.height - topPad - botPad);

      var size = Math.min(availW / unitW, availH / unitH);
      this.hexSize = Math.max(20, Math.min(62, size));

      var centerUnitX = (minX + maxX) * 0.5;
      var centerUnitY = (minY + maxY) * 0.5;

      this.originX = this.width * 0.5 - centerUnitX * this.hexSize;
      this.originY = topPad + availH * 0.5 - centerUnitY * this.hexSize;
    },

    cellToScreen: function (q, r) {
      var p = axialToPixel(q, r, this.hexSize);
      return {
        x: this.originX + p.x,
        y: this.originY + p.y
      };
    },

    screenToCellKey: function (clientX, clientY) {
      var rect = this.canvas.getBoundingClientRect();
      var sx = clientX - rect.left;
      var sy = clientY - rect.top;
      var ax = pixelToAxial(sx - this.originX, sy - this.originY, this.hexSize);
      var key = hexKey(ax.q, ax.r);
      var cell = this.boardState && this.boardState.cellsByKey[key];
      if (!cell) return null;

      // Verify distance to center so clicking deep ocean outside corners returns null
      var pt = this.cellToScreen(cell.q, cell.r);
      var dx = sx - pt.x;
      var dy = sy - pt.y;
      if (dx * dx + dy * dy > (this.hexSize * 1.03) * (this.hexSize * 1.03)) {
        return null;
      }
      return key;
    },

    isHumanTurn: function () {
      if (!this.boardState || this.boardState.winner !== 0) return false;
      if (this.inputLocked || this.activeCascade) return false;
      if (this.mode === 'tutorial') return true;
      if (this.aiDifficulty === 'pvp') return true;
      return this.boardState.currentPlayer === 1;
    },

    onPointerMove: function (e) {
      if (this.isAnyModalOpen() || !this.isHumanTurn()) {
        if (this.hoveredKey !== null) {
          this.hoveredKey = null;
          this.hoverPreview = null;
          this.updateForecastPill();
        }
        return;
      }

      var key = this.screenToCellKey(e.clientX, e.clientY);
      if (key === this.hoveredKey) return;

      this.hoveredKey = key;
      this.hoverPreview = null;

      if (key) {
        var player = this.boardState.currentPlayer;
        var canHover = isLegalMove(this.boardState, key, player);
        if (this.mode === 'tutorial') {
          var step = TUTORIAL_ISLAND.steps[this.tutorialStep];
          canHover = canHover && step && step.targetKey === key;
        }
        if (canHover) {
          SoundEngine.playHover();
          this.hoverPreview = simulateMove(this.boardState, key, player, {
            isTutorial: this.mode === 'tutorial',
            recordDetails: true
          });
        }
      }

      this.canvas.style.cursor = this.hoverPreview ? 'pointer' : 'default';
      this.updateForecastPill();
    },

    onCanvasClick: function (e) {
      if (this.isAnyModalOpen() || !this.isHumanTurn()) return;
      var key = this.screenToCellKey(e.clientX, e.clientY);
      if (!key) return;

      var player = this.boardState.currentPlayer;

      // Tutorial enforces clicking the guided glowing hex cleanly
      if (this.mode === 'tutorial') {
        var step = TUTORIAL_ISLAND.steps[this.tutorialStep];
        if (!step || key !== step.targetKey) {
          // Gently pulse the recommended hex so the player sees it immediately
          if (step) {
            this.triggerCellPop(step.targetKey, 1.35, '#ffb830');
            SoundEngine.playUndo();
          }
          return;
        }
      }

      if (!isLegalMove(this.boardState, key, player)) return;
      this.executeMove(key, player, true);
    },

    executeMove: function (key, player, pushHistory) {
      if (pushHistory && this.mode !== 'tutorial') {
        this.history.push({
          boardState: cloneBoardState(this.boardState),
          maxChain: this.maxChainThisMatch,
          totalBlooms: this.totalBloomsThisMatch
        });
        if (this.history.length > 30) this.history.shift();
      } else if (pushHistory && this.mode === 'tutorial') {
        this.history.push({
          boardState: cloneBoardState(this.boardState),
          tutorialStep: this.tutorialStep,
          maxChain: this.maxChainThisMatch,
          totalBlooms: this.totalBloomsThisMatch
        });
      }

      var sim = simulateMove(this.boardState, key, player, {
        isTutorial: this.mode === 'tutorial',
        recordDetails: true
      });
      if (!sim.valid) return;

      this.hoveredKey = null;
      this.hoverPreview = null;
      this.updateForecastPill();
      this.inputLocked = true;

      // Update renderState immediately for the initial planted seed
      var rCell = this.renderState.cellsByKey[key];
      rCell.owner = player;
      rCell.seeds += 1;
      if (sim.initialShrineClaim) {
        rCell.seeds += rCell.shrineCharge;
        rCell.shrineCharge = 0;
        SoundEngine.playShrineClaim();
        this.spawnShrineBurst(key);
        this.spawnFloatingText(key, 'SHRINE +1!', '#ffe89c', 1.15);
      } else {
        SoundEngine.playPlant(rCell.seeds / Math.max(1, rCell.capacity), player);
      }

      this.triggerCellPop(key, 1.0, player === 1 ? '#ffb830' : '#ff4f79');
      this.spawnPlantSparks(key, player);

      // Authoritative logical board becomes final state after cascade finishes
      this.boardState = sim.nextState;

      if (sim.waveCount > this.maxChainThisMatch) {
        this.maxChainThisMatch = sim.waveCount;
      }
      this.totalBloomsThisMatch += sim.totalBlooms;

      if (sim.waves.length > 0) {
        // Begin multi-wave animated bloom cascade
        this.activeCascade = {
          waves: sim.waves,
          waveIdx: 0,
          progress: 0,
          duration: 0.27,
          player: player,
          finalState: sim.nextState,
          started: false
        };
        this.updateHUD(this.renderState);
      } else {
        // No blooms — finalize turn right away
        this.renderState = cloneBoardState(this.boardState);
        this.onTurnResolved();
      }
    },

    launchWaveVisuals: function (cascade) {
      var wave = cascade.waves[cascade.waveIdx];
      var player = cascade.player;
      var color = player === 1 ? '#ffb830' : '#ff4f79';

      // Snappier timing on deep chain waves so long cascades feel exhilarating!
      cascade.duration = Math.max(0.18, 0.27 - cascade.waveIdx * 0.018);
      cascade.progress = 0;
      cascade.started = true;

      SoundEngine.playBloomWave(wave.waveIndex, wave.bursts.length, player);
      this.shakeAmp = Math.min(7.5, 2.2 + wave.waveIndex * 1.15);

      this.flyingSeeds = [];

      for (var i = 0; i < wave.bursts.length; i++) {
        var b = wave.bursts[i];
        var rc = this.renderState.cellsByKey[b.fromKey];
        rc.seeds = b.residualSeeds;
        rc.owner = b.residualOwner;

        this.triggerCellPop(b.fromKey, 1.35, color);
        var fromPos = this.cellToScreen(rc.q, rc.r);

        // Expanding bloom shockwave
        this.shockwaves.push({
          x: fromPos.x,
          y: fromPos.y,
          r: this.hexSize * 0.25,
          maxR: this.hexSize * 1.48,
          alpha: 0.85,
          color: color
        });

        // Botanical petal burst particles
        for (var p = 0; p < 9; p++) {
          var ang = (Math.PI * 2 * p) / 9 + Math.random() * 0.4;
          var spd = this.hexSize * (1.5 + Math.random() * 1.9);
          this.particles.push({
            x: fromPos.x,
            y: fromPos.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.48 + Math.random() * 0.26,
            maxLife: 0.74,
            size: 3.5 + Math.random() * 3.5,
            rot: ang,
            vrot: (Math.random() - 0.5) * 6,
            color: player === 1
              ? (p % 2 === 0 ? '#ffe498' : '#ffb830')
              : (p % 2 === 0 ? '#ffa4bb' : '#ff4f79')
          });
        }

        // Launch flying seeds to every open neighbor
        for (var t = 0; t < b.targets.length; t++) {
          var tc = this.renderState.cellsByKey[b.targets[t]];
          var toPos = this.cellToScreen(tc.q, tc.r);
          var midX = (fromPos.x + toPos.x) * 0.5;
          var midY = (fromPos.y + toPos.y) * 0.5 - this.hexSize * 0.28;
          this.flyingSeeds.push({
            x0: fromPos.x,
            y0: fromPos.y,
            cx: midX,
            cy: midY,
            x1: toPos.x,
            y1: toPos.y,
            color: color,
            bright: player === 1 ? '#fff2c2' : '#ffd0dc'
          });
        }
      }

      // Floating chain callout on center of wave
      if (wave.bursts.length > 0) {
        var anchorKey = wave.bursts[0].fromKey;
        var label = wave.waveIndex === 1
          ? 'BLOOM!'
          : (wave.waveIndex === 2 ? 'CHAIN ×2!' : 'MEGA CHAIN ×' + wave.waveIndex + '!');
        this.spawnFloatingText(
          anchorKey,
          label,
          player === 1 ? '#ffe699' : '#ff9eb5',
          1.0 + Math.min(0.45, wave.waveIndex * 0.1)
        );
      }
    },

    applyWaveLandingsVisuals: function (cascade) {
      var wave = cascade.waves[cascade.waveIdx];
      var player = cascade.player;
      var color = player === 1 ? '#ffb830' : '#ff4f79';

      for (var i = 0; i < wave.landings.length; i++) {
        var l = wave.landings[i];
        var rc = this.renderState.cellsByKey[l.key];
        rc.owner = l.newOwner;
        rc.seeds = l.newSeeds;
        if (l.absorbedShrine) {
          rc.shrineCharge = 0;
          SoundEngine.playShrineClaim();
          this.spawnShrineBurst(l.key);
          this.spawnFloatingText(l.key, 'SHRINE +1!', '#9bf2e5', 1.1);
        }
        this.triggerCellPop(l.key, l.wasEnemy ? 1.25 : 0.85, color);
      }

      this.flyingSeeds = [];
      this.updateHUD(this.renderState);
    },

    onTurnResolved: function () {
      this.inputLocked = false;
      this.activeCascade = null;
      this.renderState = cloneBoardState(this.boardState);
      this.updateHUD(this.renderState);

      // Advance tutorial steps cleanly
      if (this.mode === 'tutorial') {
        if (this.boardState.winner === 1) {
          this.onMatchFinished(1);
          return;
        }
        this.tutorialStep = Math.min(TUTORIAL_ISLAND.steps.length - 1, this.tutorialStep + 1);
        this.updateTutorialBanner();
        return;
      }

      if (this.boardState.winner !== 0) {
        this.onMatchFinished(this.boardState.winner);
        return;
      }

      // Trigger AI turn if playing against AI
      if (this.aiDifficulty !== 'pvp' && this.boardState.currentPlayer === 2) {
        this.scheduleAITurn();
      }
    },

    scheduleAITurn: function () {
      var self = this;
      this.inputLocked = true;
      this.updateHUD(this.renderState);

      this.aiTimerId = setTimeout(function () {
        self.aiTimerId = null;
        if (!self.boardState || self.boardState.winner !== 0 || self.boardState.currentPlayer !== 2) {
          self.inputLocked = false;
          return;
        }
        var moveKey = chooseAIMove(self.boardState, 2, self.aiDifficulty);
        if (moveKey) {
          self.executeMove(moveKey, 2, false);
        } else {
          self.inputLocked = false;
        }
      }, 420);
    },

    undoMove: function () {
      if (this.activeCascade) return;
      if (this.history.length === 0) return;

      if (this.aiTimerId) {
        clearTimeout(this.aiTimerId);
        this.aiTimerId = null;
      }

      var snap = this.history.pop();
      this.boardState = cloneBoardState(snap.boardState);
      this.renderState = cloneBoardState(snap.boardState);
      this.maxChainThisMatch = snap.maxChain || 1;
      this.totalBloomsThisMatch = snap.totalBlooms || 0;
      if (this.mode === 'tutorial' && typeof snap.tutorialStep === 'number') {
        this.tutorialStep = snap.tutorialStep;
        this.updateTutorialBanner();
      }

      this.inputLocked = false;
      this.hoveredKey = null;
      this.hoverPreview = null;
      SoundEngine.playUndo();
      this.updateHUD(this.renderState);
      this.updateForecastPill();
    },

    onMatchFinished: function (winner) {
      var self = this;
      var badge = this.dom['result-badge'];
      var title = this.dom['result-title'];
      var sub = this.dom['result-sub'];
      var primaryBtn = this.dom['btn-result-primary'];
      var undoBtn = this.dom['btn-result-undo'];

      this.dom['res-turns'].textContent = String(this.boardState.turnNumber);
      this.dom['res-chain'].textContent = '×' + this.maxChainThisMatch;
      this.dom['res-blooms'].textContent = String(this.totalBloomsThisMatch);

      undoBtn.classList.add('hidden');

      if (this.mode === 'tutorial') {
        this.save.tutorialDone = true;
        this.save.unlockedUpTo = Math.max(1, this.save.unlockedUpTo);
        writeSave(this.save);
        SoundEngine.playVictory();

        badge.className = 'result-badge badge-gold';
        badge.textContent = 'TUTORIAL COMPLETE';
        title.textContent = 'ISLAND MASTERED!';
        sub.textContent = 'You mastered Solar blooming & chain reactions. Campaign Island 1: Sunlit Atoll is now unlocked!';
        primaryBtn.textContent = 'Play Island 1: Sunlit Atoll';
        primaryBtn.onclick = function () {
          self.loadIsland(1, true);
        };
      } else if (this.mode === 'campaign') {
        if (winner === 1) {
          this.save.completed[this.currentIslandId] = true;
          if (this.currentIslandId < CAMPAIGN_ISLANDS.length) {
            this.save.unlockedUpTo = Math.max(this.save.unlockedUpTo, this.currentIslandId + 1);
          }
          writeSave(this.save);
          SoundEngine.playVictory();

          badge.className = 'result-badge badge-gold';
          badge.textContent = 'SOLAR VICTORY';
          title.textContent = this.currentIslandId === 10 ? 'ARCHIPELAGO CONQUERED!' : 'ISLAND MASTERED!';
          var nextIsland = CAMPAIGN_ISLANDS[this.currentIslandId];
          if (nextIsland) {
            sub.textContent = 'Coral forces wiped from ' + this.currentMapDef.name + '. Island ' + nextIsland.id + ': ' + nextIsland.name + ' unlocked!';
            primaryBtn.textContent = 'Next · Island ' + nextIsland.id + ': ' + nextIsland.name;
            primaryBtn.onclick = function () {
              self.loadIsland(nextIsland.id, true);
            };
          } else {
            sub.textContent = 'You conquered all 10 islands of the Sovereign Archipelago!';
            primaryBtn.textContent = 'Play Custom Skirmish';
            primaryBtn.onclick = function () {
              self.showModal('modal-skirmish');
            };
          }
        } else {
          SoundEngine.playDefeat();
          badge.className = 'result-badge badge-coral';
          badge.textContent = 'CORAL VICTORY';
          title.textContent = 'ISLAND OVERRUN';
          sub.textContent = 'Coral triggered a decisive cascade on ' + this.currentMapDef.name + '. Undo your last move or try a fresh opening!';
          if (this.history.length > 0) undoBtn.classList.remove('hidden');
          primaryBtn.textContent = 'Retry Island ' + this.currentIslandId;
          primaryBtn.onclick = function () {
            self.hideAllModals();
            self.restartCurrent();
          };
        }
      } else {
        // Skirmish (AI or 2P Local)
        var isPvp = this.aiDifficulty === 'pvp';
        if (winner === 1) {
          SoundEngine.playVictory();
          badge.className = 'result-badge badge-gold';
          badge.textContent = isPvp ? 'PLAYER 1 WINS' : 'SOLAR VICTORY';
          title.textContent = 'SOLAR TRIUMPH!';
          sub.textContent = 'Solar Gold dominated ' + this.currentMapDef.name + ' with a ×' + this.maxChainThisMatch + ' peak chain!';
        } else {
          if (isPvp) SoundEngine.playVictory();
          else SoundEngine.playDefeat();
          badge.className = 'result-badge badge-coral';
          badge.textContent = isPvp ? 'PLAYER 2 WINS' : 'CORAL VICTORY';
          title.textContent = isPvp ? 'CORAL TRIUMPH!' : 'CORAL OVERRUN';
          sub.textContent = 'Deep Coral-Crimson swept ' + this.currentMapDef.name + '!';
          if (!isPvp && this.history.length > 0) undoBtn.classList.remove('hidden');
        }
        primaryBtn.textContent = 'New Skirmish Match';
        primaryBtn.onclick = function () {
          self.hideAllModals();
          self.restartCurrent();
        };
      }

      setTimeout(function () {
        self.showModal('modal-result');
      }, 360);
    },

    updateHUD: function (state) {
      var stats = countBoardStats(state);
      this.dom['score-gold'].textContent = String(stats.hexes1);
      this.dom['score-coral'].textContent = String(stats.hexes2);

      var totalOwned = stats.hexes1 + stats.hexes2;
      var goldPct = totalOwned === 0 ? 50 : Math.round((stats.hexes1 / totalOwned) * 100);
      var coralPct = totalOwned === 0 ? 50 : (100 - goldPct);

      this.dom['bar-gold'].style.width = goldPct + '%';
      this.dom['bar-coral'].style.width = coralPct + '%';

      var turnPlayer = this.activeCascade ? this.activeCascade.player : state.currentPlayer;
      var turnBadge = this.dom['turn-badge'];
      var turnText = this.dom['turn-text'];

      this.dom['tag-gold'].classList.toggle('active-turn-gold', turnPlayer === 1);
      this.dom['tag-coral'].classList.toggle('active-turn-coral', turnPlayer === 2);

      if (this.activeCascade) {
        turnBadge.className = 'turn-badge ' + (turnPlayer === 1 ? 'turn-gold' : 'turn-coral');
        turnText.textContent = 'Blooming Chain…';
      } else if (this.mode === 'tutorial') {
        turnBadge.className = 'turn-badge turn-gold';
        turnText.textContent = 'Guided Tutorial';
      } else if (turnPlayer === 1) {
        turnBadge.className = 'turn-badge turn-gold';
        turnText.textContent = this.aiDifficulty === 'pvp' ? 'P1 Solar Turn' : 'Your Turn';
      } else {
        turnBadge.className = 'turn-badge turn-coral';
        turnText.textContent = this.aiDifficulty === 'pvp' ? 'P2 Coral Turn' : 'Coral Thinking…';
      }

      this.dom['btn-undo'].disabled = this.history.length === 0 || !!this.activeCascade;
      this.dom['stat-turn'].textContent = 'Turn ' + state.turnNumber;
      this.dom['stat-chain'].textContent = 'Best Chain ×' + this.maxChainThisMatch;
    },

    updateForecastPill: function () {
      var pill = this.dom['forecast-pill'];
      if (!this.hoveredKey || !this.hoverPreview || !this.hoverPreview.valid) {
        pill.classList.add('hidden');
        return;
      }

      var cell = this.boardState.cellsByKey[this.hoveredKey];
      var prev = this.hoverPreview;
      var player = this.boardState.currentPlayer;
      var isCoral = player === 2;

      var text = '';
      if (prev.winner === player) {
        text = '✨ WINNING CHAIN! (' + prev.waveCount + ' Wave' + (prev.waveCount === 1 ? '' : 's') + ' · Captures All)';
        pill.className = 'forecast-pill forecast-win';
      } else if (prev.waveCount > 0) {
        text = '⚡ BLOOM! ' + prev.waveCount + ' Wave' + (prev.waveCount === 1 ? '' : 's') +
          ' · ' + prev.totalBlooms + ' Burst' + (prev.totalBlooms === 1 ? '' : 's') +
          (prev.capturedCount > 0 ? ' · Captures ' + prev.capturedCount + ' Hex' + (prev.capturedCount === 1 ? '' : 'es') : '');
        pill.className = 'forecast-pill' + (isCoral ? ' forecast-coral' : '');
      } else {
        var added = 1 + (prev.initialShrineClaim ? 1 : 0);
        var nextSeeds = cell.seeds + added;
        var primedTag = (nextSeeds === cell.capacity - 1) ? ' · PRIMED!' : '';
        var shrineTag = prev.initialShrineClaim ? ' (+1 Sun Shrine Ember!)' : '';
        text = 'Plant Seed → ' + nextSeeds + '/' + cell.capacity + primedTag + shrineTag;
        pill.className = 'forecast-pill' + (isCoral ? ' forecast-coral' : '');
      }

      pill.textContent = text;
    },

    /* ======================================================================
       Particle & Juice Helpers
       ====================================================================== */

    triggerCellPop: function (key, strength, color) {
      this.cellPopTime[key] = {
        ts: this.animTime,
        strength: strength || 1.0,
        color: color || '#ffb830'
      };
    },

    spawnPlantSparks: function (key, player) {
      var c = this.renderState.cellsByKey[key];
      if (!c) return;
      var pos = this.cellToScreen(c.q, c.r);
      for (var i = 0; i < 6; i++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = this.hexSize * (0.6 + Math.random() * 0.9);
        this.particles.push({
          x: pos.x,
          y: pos.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          life: 0.34 + Math.random() * 0.16,
          maxLife: 0.5,
          size: 2.5 + Math.random() * 2.2,
          rot: ang,
          vrot: 4,
          color: player === 1 ? '#ffe498' : '#ff9bb4'
        });
      }
    },

    spawnShrineBurst: function (key) {
      var c = this.renderState.cellsByKey[key];
      if (!c) return;
      var pos = this.cellToScreen(c.q, c.r);
      this.shockwaves.push({
        x: pos.x,
        y: pos.y,
        r: this.hexSize * 0.2,
        maxR: this.hexSize * 1.75,
        alpha: 0.95,
        color: '#5be7d4'
      });
      for (var i = 0; i < 12; i++) {
        var ang = (Math.PI * 2 * i) / 12;
        var spd = this.hexSize * (1.2 + Math.random() * 1.2);
        this.particles.push({
          x: pos.x,
          y: pos.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.55,
          maxLife: 0.55,
          size: 3.4,
          rot: ang,
          vrot: 5,
          color: i % 2 === 0 ? '#ffe89c' : '#5be7d4'
        });
      }
    },

    spawnFloatingText: function (key, text, color, scale) {
      var c = this.renderState.cellsByKey[key];
      if (!c) return;
      var pos = this.cellToScreen(c.q, c.r);
      this.floatingTexts.push({
        x: pos.x,
        y: pos.y - this.hexSize * 0.45,
        text: text,
        color: color,
        scale: scale || 1.0,
        life: 0.95,
        maxLife: 0.95
      });
    },

    /* ======================================================================
       Main Animation Loop
       ====================================================================== */

    loop: function (now) {
      var dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTs) / 1000));
      this.lastFrameTs = now;
      this.animTime += dt;

      this.update(dt);
      this.render();

      requestAnimationFrame(this.loop.bind(this));
    },

    update: function (dt) {
      // Decay screen micro-shake
      if (this.shakeAmp > 0.05) {
        this.shakeAmp *= Math.pow(0.015, dt);
      } else {
        this.shakeAmp = 0;
      }

      // Ambient drifting pollen motes
      for (var m = 0; m < this.ambientMotes.length; m++) {
        var mote = this.ambientMotes[m];
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;
        if (mote.y < -0.05) { mote.y = 1.05; mote.x = Math.random(); }
        if (mote.x < -0.05) mote.x = 1.05;
        if (mote.x > 1.05) mote.x = -0.05;
      }

      // Advance multi-wave cascade
      if (this.activeCascade) {
        var cas = this.activeCascade;
        if (!cas.started) {
          this.launchWaveVisuals(cas);
        } else {
          cas.progress += dt / cas.duration;
          if (cas.progress >= 1) {
            this.applyWaveLandingsVisuals(cas);
            cas.waveIdx += 1;
            if (cas.waveIdx < cas.waves.length) {
              this.launchWaveVisuals(cas);
            } else {
              this.onTurnResolved();
            }
          }
        }
      }

      // Update shockwaves
      for (var s = this.shockwaves.length - 1; s >= 0; s--) {
        var sw = this.shockwaves[s];
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8.5);
        sw.alpha -= dt * 2.1;
        if (sw.alpha <= 0.01) this.shockwaves.splice(s, 1);
      }

      // Update particles
      for (var p = this.particles.length - 1; p >= 0; p--) {
        var pt = this.particles[p];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.08, dt);
        pt.vy *= Math.pow(0.08, dt);
        pt.rot += pt.vrot * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(p, 1);
      }

      // Update floating texts
      for (var f = this.floatingTexts.length - 1; f >= 0; f--) {
        var ft = this.floatingTexts[f];
        ft.y -= 34 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(f, 1);
      }
    },

    /* ======================================================================
       Sculptural Warm-Wood & Botanical Canvas Renderer
       ====================================================================== */

    traceHexPath: function (ctx, cx, cy, r) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var angle = (Math.PI / 180) * (60 * i - 30);
        var vx = cx + r * Math.cos(angle);
        var vy = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
    },

    render: function () {
      var ctx = this.ctx;
      var w = this.width;
      var h = this.height;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Subtle camera micro-shake on big chain blooms
      if (this.shakeAmp > 0.1) {
        var sx = (Math.random() - 0.5) * this.shakeAmp;
        var sy = (Math.random() - 0.5) * this.shakeAmp;
        ctx.translate(sx, sy);
      }

      // 1. Deep Lagoon Teal Backdrop & Warm Wood Vignette
      this.drawBackdrop(ctx, w, h);

      if (!this.renderState) {
        ctx.restore();
        return;
      }

      // 2. Soft Archipelago Water Ripples & Cast Drop Shadow
      this.drawIslandRipplesAndShadow(ctx);

      // 3. Draw Every Hex Tile (3D Painter's Order)
      var cells = this.renderState.cells;
      var preview = this.hoverPreview;
      var tutTargetKey = (this.mode === 'tutorial' && this.boardState.winner === 0)
        ? TUTORIAL_ISLAND.steps[Math.min(this.tutorialStep, TUTORIAL_ISLAND.steps.length - 1)].targetKey
        : null;

      for (var i = 0; i < cells.length; i++) {
        var cell = cells[i];
        var isHover = this.hoveredKey === cell.key && !!preview;
        var bloomWaveNum = preview ? (preview.bloomingWaveByKey[cell.key] || 0) : 0;
        var willCapture = preview ? !!preview.capturedSet[cell.key] : false;
        this.drawHexTile(ctx, cell, isHover, bloomWaveNum, willCapture, tutTargetKey === cell.key);
      }

      // 4. Hover Cascade Preview Arcs (showing exact bloom propagation paths!)
      if (preview && preview.waves && preview.waves.length > 0 && !this.activeCascade) {
        this.drawHoverCascadePaths(ctx, preview);
      }

      // 5. Expanding Shockwaves
      for (var swi = 0; swi < this.shockwaves.length; swi++) {
        var sw = this.shockwaves[swi];
        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }

      // 6. Flying Seeds during active cascade
      if (this.activeCascade && this.flyingSeeds.length > 0) {
        this.drawFlyingSeeds(ctx, this.activeCascade.progress);
      }

      // 7. Botanical Petal Particles
      for (var pi = 0; pi < this.particles.length; pi++) {
        var pt = this.particles[pi];
        var alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Floating Chain Callouts
      for (var fi = 0; fi < this.floatingTexts.length; fi++) {
        var ft = this.floatingTexts[fi];
        var fAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = Math.max(0, fAlpha);
        ctx.font = '800 ' + Math.round(14 * ft.scale) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(12, 8, 5, 0.8)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 9. Tutorial Pulsing Beacon Overlay
      if (tutTargetKey && !this.activeCascade && !this.isAnyModalOpen()) {
        this.drawTutorialBeacon(ctx, tutTargetKey);
      }

      ctx.restore();
    },

    drawBackdrop: function (ctx, w, h) {
      // Deep lagoon teal radial gradient
      var cx = w * 0.5;
      var cy = h * 0.48;
      var grad = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(w, h) * 0.72);
      grad.addColorStop(0, '#17373c');
      grad.addColorStop(0.45, '#10262b');
      grad.addColorStop(0.82, '#0c191c');
      grad.addColorStop(1, '#120c09');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle warm dark-wood radial vignette around corners
      var vig = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.36, cx, cy, Math.max(w, h) * 0.75);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(18, 11, 7, 0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Gentle ambient botanical light motes
      for (var i = 0; i < this.ambientMotes.length; i++) {
        var m = this.ambientMotes[i];
        var pulse = 0.25 + 0.35 * Math.sin(this.animTime * 1.6 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.warm
          ? 'rgba(255, 206, 118, ' + (pulse * 0.45) + ')'
          : 'rgba(84, 224, 204, ' + (pulse * 0.35) + ')';
        ctx.fill();
      }
    },

    drawIslandRipplesAndShadow: function (ctx) {
      var cells = this.renderState.cells;
      var depth = this.hexSize * 0.21;
      var ripplePhase = (this.animTime * 0.22) % 1;

      // Subtle animated water shoreline rings around the island
      ctx.save();
      for (var rPass = 0; rPass < 2; rPass++) {
        var ph = (ripplePhase + rPass * 0.5) % 1;
        var expand = this.hexSize * (1.03 + ph * 0.26);
        var alpha = (1 - ph) * 0.14;
        ctx.strokeStyle = 'rgba(110, 232, 214, ' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        for (var i = 0; i < cells.length; i++) {
          var p = this.cellToScreen(cells[i].q, cells[i].r);
          this.traceHexPath(ctx, p.x, p.y + depth * 0.7, expand);
          ctx.stroke();
        }
      }

      // Soft warm abyssal shadow cast beneath the archipelago
      ctx.fillStyle = 'rgba(5, 9, 10, 0.55)';
      for (var j = 0; j < cells.length; j++) {
        var p2 = this.cellToScreen(cells[j].q, cells[j].r);
        this.traceHexPath(ctx, p2.x, p2.y + depth * 1.65, this.hexSize * 1.03);
        ctx.fill();
      }
      ctx.restore();
    },

    drawHexTile: function (ctx, cell, isHover, bloomWaveNum, willCapture, isTutTarget) {
      var pos = this.cellToScreen(cell.q, cell.r);
      var size = this.hexSize;
      var radius = size * 0.94;
      var depth = size * 0.20;

      // Subtle squash/pop animation on plant or landing
      var popLift = 0;
      var popScale = 1.0;
      var popRec = this.cellPopTime[cell.key];
      if (popRec) {
        var age = this.animTime - popRec.ts;
        if (age < 0.34) {
          var t = age / 0.34;
          var bounce = Math.sin(t * Math.PI) * (1 - t);
          popLift = bounce * 6.5 * popRec.strength;
          popScale = 1 + bounce * 0.065 * popRec.strength;
        }
      }

      var hoverLift = isHover ? 4.5 : 0;
      var cy = pos.y - hoverLift - popLift;
      var cx = pos.x;

      ctx.save();
      if (popScale !== 1.0) {
        ctx.translate(cx, cy);
        ctx.scale(popScale, popScale);
        ctx.translate(-cx, -cy);
      }

      // 3D Carved Wood Extrusion Base (bottom thickness)
      this.traceHexPath(ctx, cx, pos.y + depth, radius);
      if (cell.type === 'mountain') {
        ctx.fillStyle = '#101419';
      } else if (cell.owner === 1) {
        ctx.fillStyle = '#472a09';
      } else if (cell.owner === 2) {
        ctx.fillStyle = '#4a1222';
      } else if (cell.type === 'shrine') {
        ctx.fillStyle = '#1b3533';
      } else {
        ctx.fillStyle = '#1a120d';
      }
      ctx.fill();

      // Side bevel rim highlight
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Top Surface Face
      this.traceHexPath(ctx, cx, cy, radius);
      var topGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);

      if (cell.type === 'mountain') {
        topGrad.addColorStop(0, '#323c48');
        topGrad.addColorStop(0.55, '#1f2630');
        topGrad.addColorStop(1, '#141920');
      } else if (cell.owner === 1) {
        topGrad.addColorStop(0, '#4f3514');
        topGrad.addColorStop(0.55, '#33220d');
        topGrad.addColorStop(1, '#231608');
      } else if (cell.owner === 2) {
        topGrad.addColorStop(0, '#511c2d');
        topGrad.addColorStop(0.55, '#35111d');
        topGrad.addColorStop(1, '#240b13');
      } else if (cell.type === 'shrine') {
        topGrad.addColorStop(0, '#37443c');
        topGrad.addColorStop(0.55, '#25312d');
        topGrad.addColorStop(1, '#1b2421');
      } else {
        topGrad.addColorStop(0, '#3c2e23');
        topGrad.addColorStop(0.55, '#2c2119');
        topGrad.addColorStop(1, '#201812');
      }
      ctx.fillStyle = topGrad;
      ctx.fill();

      // Inner Carved Chamfer Rim
      var isPrimed = cell.type !== 'mountain' && cell.owner !== 0 && cell.seeds === cell.capacity - 1;
      var primePulse = isPrimed ? (0.55 + 0.45 * Math.sin(this.animTime * 6.2 + cell.q + cell.r)) : 0;

      if (isHover) {
        var activePlayer = this.boardState.currentPlayer;
        ctx.strokeStyle = activePlayer === 1 ? '#ffe194' : '#ff9cb4';
        ctx.lineWidth = 2.6;
      } else if (cell.owner === 1) {
        ctx.strokeStyle = isPrimed
          ? 'rgba(255, 224, 130, ' + (0.65 + primePulse * 0.35).toFixed(2) + ')'
          : 'rgba(255, 184, 48, 0.56)';
        ctx.lineWidth = isPrimed ? 2.4 : 1.7;
      } else if (cell.owner === 2) {
        ctx.strokeStyle = isPrimed
          ? 'rgba(255, 148, 176, ' + (0.65 + primePulse * 0.35).toFixed(2) + ')'
          : 'rgba(255, 79, 121, 0.56)';
        ctx.lineWidth = isPrimed ? 2.4 : 1.7;
      } else if (cell.type === 'shrine') {
        ctx.strokeStyle = 'rgba(112, 232, 212, 0.55)';
        ctx.lineWidth = 1.9;
      } else if (cell.type === 'mountain') {
        ctx.strokeStyle = 'rgba(148, 172, 198, 0.25)';
        ctx.lineWidth = 1.3;
      } else {
        ctx.strokeStyle = 'rgba(255, 218, 168, 0.19)';
        ctx.lineWidth = 1.25;
      }
      ctx.stroke();

      // Subtle inner glow wash for owned or primed tiles
      if (cell.owner !== 0 && cell.type !== 'mountain') {
        var glowR = radius * 0.82;
        var g = ctx.createRadialGradient(cx, cy, 2, cx, cy, glowR);
        var ratio = Math.min(1, cell.seeds / Math.max(1, cell.capacity));
        var boost = isPrimed ? (0.14 + primePulse * 0.16) : (0.08 + ratio * 0.14);
        if (cell.owner === 1) {
          g.addColorStop(0, 'rgba(255, 196, 68, ' + (boost + 0.14).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(255, 184, 48, 0)');
        } else {
          g.addColorStop(0, 'rgba(255, 86, 130, ' + (boost + 0.14).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(255, 79, 121, 0)');
        }
        ctx.fillStyle = g;
        this.traceHexPath(ctx, cx, cy, radius * 0.96);
        ctx.fill();
      }

      // Draw Terrain / Botanical Contents
      if (cell.type === 'mountain') {
        this.drawObsidianMountain(ctx, cx, cy, radius);
      } else {
        if (cell.type === 'shrine') {
          // Permanent sacred teal-gold inner hex inlay so shrines always stand out
          ctx.save();
          this.traceHexPath(ctx, cx, cy, radius * 0.84);
          ctx.strokeStyle = cell.shrineCharge > 0
            ? 'rgba(255, 224, 128, 0.55)'
            : 'rgba(92, 232, 212, 0.42)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
          this.drawSunShrineEmblem(ctx, cx, cy, radius, cell.shrineCharge > 0);
        }
        this.drawCapacityPipRing(ctx, cx, cy, radius, cell, isPrimed, primePulse);
        if (cell.seeds > 0) {
          this.drawBotanicalBlossom(ctx, cx, cy, radius, cell, isPrimed, primePulse);
        } else if (cell.type === 'shrine' && cell.shrineCharge > 0) {
          this.drawDormantShrineEmber(ctx, cx, cy, radius);
        }
      }

      // Hover Cascade Prediction Overlays!
      if (bloomWaveNum > 0) {
        var pulseDash = 0.65 + 0.35 * Math.sin(this.animTime * 8);
        var isGoldTurn = this.boardState.currentPlayer === 1;
        var predColor = isGoldTurn
          ? 'rgba(255, 224, 120, ' + pulseDash.toFixed(2) + ')'
          : 'rgba(255, 140, 172, ' + pulseDash.toFixed(2) + ')';

        ctx.save();
        this.traceHexPath(ctx, cx, cy, radius * 0.87);
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = -this.animTime * 22;
        ctx.strokeStyle = predColor;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.setLineDash([]);

        // Crisp wave number micro-badge in top-right of blooming hex
        var bx = cx + radius * 0.48;
        var by = cy - radius * 0.44;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(7.5, size * 0.19), 0, Math.PI * 2);
        ctx.fillStyle = isGoldTurn ? '#ffb830' : '#ff4f79';
        ctx.fill();
        ctx.strokeStyle = '#18100a';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = '#1a1005';
        ctx.font = '800 ' + Math.max(9, Math.round(size * 0.22)) + 'px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(bloomWaveNum), bx, by + 0.5);
        ctx.restore();
      } else if (willCapture) {
        // Enemy hex that will be flipped by hover cascade
        ctx.save();
        this.traceHexPath(ctx, cx, cy, radius * 0.85);
        ctx.strokeStyle = 'rgba(116, 245, 220, 0.82)';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.restore();
      }

      if (isTutTarget) {
        ctx.save();
        this.traceHexPath(ctx, cx, cy, radius * 0.99);
        ctx.strokeStyle = 'rgba(255, 225, 130, 0.95)';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    },

    drawObsidianMountain: function (ctx, cx, cy, r) {
      // Sculpted volcanic obsidian spire with lit facets
      var peakX = cx - r * 0.04;
      var peakY = cy - r * 0.54;
      var leftX = cx - r * 0.58;
      var leftY = cy + r * 0.26;
      var midX = cx + r * 0.02;
      var midY = cy + r * 0.46;
      var rightX = cx + r * 0.58;
      var rightY = cy + r * 0.22;

      // Secondary back ridge
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.28, cy - r * 0.24);
      ctx.lineTo(rightX, rightY);
      ctx.lineTo(cx + r * 0.14, cy + r * 0.34);
      ctx.closePath();
      ctx.fillStyle = '#181e26';
      ctx.fill();

      // Sunlit left obsidian facet
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(leftX, leftY);
      ctx.lineTo(midX, midY);
      ctx.closePath();
      var gL = ctx.createLinearGradient(peakX, peakY, leftX, leftY);
      gL.addColorStop(0, '#627488');
      gL.addColorStop(0.5, '#3b4856');
      gL.addColorStop(1, '#252d38');
      ctx.fillStyle = gL;
      ctx.fill();

      // Shadowed right obsidian facet
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(midX, midY);
      ctx.lineTo(rightX, rightY);
      ctx.closePath();
      var gR = ctx.createLinearGradient(peakX, peakY, rightX, rightY);
      gR.addColorStop(0, '#313c49');
      gR.addColorStop(1, '#12161c');
      ctx.fillStyle = gR;
      ctx.fill();

      // Crisp specular mineral ridge line
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(midX, midY);
      ctx.strokeStyle = 'rgba(204, 224, 245, 0.38)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Warm rim glint on peak
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(leftX * 0.4 + peakX * 0.6, leftY * 0.4 + peakY * 0.6);
      ctx.strokeStyle = 'rgba(255, 226, 176, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    },

    drawSunShrineEmblem: function (ctx, cx, cy, r, hasCharge) {
      ctx.save();
      ctx.translate(cx, cy);
      var rays = 8;
      var outer = r * 0.56;
      var inner = r * 0.32;
      ctx.rotate(this.animTime * (hasCharge ? 0.35 : 0.1));

      ctx.beginPath();
      for (var i = 0; i < rays * 2; i++) {
        var ang = (Math.PI * i) / rays;
        var rad = i % 2 === 0 ? outer : inner;
        var x = Math.cos(ang) * rad;
        var y = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = hasCharge ? 'rgba(255, 214, 102, 0.16)' : 'rgba(92, 224, 204, 0.10)';
      ctx.fill();
      ctx.strokeStyle = hasCharge ? 'rgba(255, 218, 118, 0.42)' : 'rgba(92, 224, 204, 0.28)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    },

    drawDormantShrineEmber: function (ctx, cx, cy, r) {
      var pulse = 0.8 + 0.2 * Math.sin(this.animTime * 4.2);
      var orbR = r * 0.24 * pulse;
      var g = ctx.createRadialGradient(cx, cy, 1, cx, cy, orbR * 2.1);
      g.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
      g.addColorStop(0.45, 'rgba(255, 206, 86, 0.72)');
      g.addColorStop(1, 'rgba(60, 200, 180, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, orbR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Tiny crisp "+1" hint inside the unclaimed solar ember
      ctx.fillStyle = '#241605';
      ctx.font = '800 ' + Math.max(9, Math.round(r * 0.26)) + 'px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', cx, cy + 0.5);
    },

    drawCapacityPipRing: function (ctx, cx, cy, r, cell, isPrimed, primePulse) {
      var cap = cell.capacity;
      if (cap <= 0) return;

      var ringR = r * 0.65;
      var pipR = Math.max(2.6, Math.min(5.2, r * (cap >= 6 ? 0.095 : 0.11)));

      // Delicate engraved track ring connecting the capacity sockets
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = cell.type === 'shrine'
        ? 'rgba(100, 232, 212, 0.26)'
        : (cell.owner === 1
          ? 'rgba(255, 198, 92, 0.22)'
          : (cell.owner === 2 ? 'rgba(255, 112, 148, 0.22)' : 'rgba(255, 232, 196, 0.12)'));
      ctx.lineWidth = 1.1;
      ctx.stroke();

      var startAngle = -Math.PI * 0.5;
      for (var i = 0; i < cap; i++) {
        var ang = startAngle + (Math.PI * 2 * i) / cap;
        var px = cx + Math.cos(ang) * ringR;
        var py = cy + Math.sin(ang) * ringR;
        var filled = i < cell.seeds;

        ctx.beginPath();
        ctx.arc(px, py, filled ? pipR * (isPrimed ? (1.06 + primePulse * 0.14) : 1.05) : pipR * 0.88, 0, Math.PI * 2);

        if (filled) {
          ctx.fillStyle = cell.owner === 1 ? '#ffd66b' : '#ff7b9c';
          ctx.shadowColor = cell.owner === 1 ? '#ffb830' : '#ff4f79';
          ctx.shadowBlur = isPrimed ? 10 : 6;
          ctx.fill();
          ctx.shadowBlur = 0;

          // Specular core highlight
          ctx.beginPath();
          ctx.arc(px - pipR * 0.24, py - pipR * 0.24, pipR * 0.34, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fill();
        } else {
          // Crisp empty socket showing remaining capacity
          ctx.fillStyle = 'rgba(14, 10, 7, 0.62)';
          ctx.fill();
          ctx.strokeStyle = cell.type === 'shrine'
            ? 'rgba(255, 218, 120, 0.58)'
            : 'rgba(255, 232, 196, 0.34)';
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
      }
    },

    drawBotanicalBlossom: function (ctx, cx, cy, r, cell, isPrimed, primePulse) {
      var count = Math.min(cell.seeds, 6);
      var isGold = cell.owner === 1;
      var mainColor = isGold ? '#ffb830' : '#ff4f79';
      var hiColor = isGold ? '#fff0ba' : '#ffc2d1';
      var deepColor = isGold ? '#c96f00' : '#b51742';

      var breath = isPrimed
        ? (1.0 + 0.11 * Math.sin(this.animTime * 7.5 + cell.q))
        : (1.0 + 0.03 * Math.sin(this.animTime * 2.5 + cell.q * 0.7));
      var rot = this.animTime * (isPrimed ? 1.15 : 0.35) + (cell.q * 0.6 + cell.r * 0.9);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(breath, breath);
      ctx.rotate(rot);

      var petalLen = r * (count === 1 ? 0.25 : 0.33);
      var petalWid = r * (count === 1 ? 0.25 : 0.17);

      if (count === 1) {
        // Single glowing botanical seed bud
        var g1 = ctx.createRadialGradient(-petalLen * 0.25, -petalLen * 0.25, 1, 0, 0, petalLen);
        g1.addColorStop(0, hiColor);
        g1.addColorStop(0.55, mainColor);
        g1.addColorStop(1, deepColor);
        ctx.fillStyle = g1;
        ctx.beginPath();
        ctx.arc(0, 0, petalLen, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Unfolding botanical petals matching seed count (2..6)
        for (var i = 0; i < count; i++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * i) / count);
          var pg = ctx.createLinearGradient(0, 0, petalLen * 1.15, 0);
          pg.addColorStop(0, deepColor);
          pg.addColorStop(0.5, mainColor);
          pg.addColorStop(1, hiColor);
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(petalLen * 0.55, -petalWid, petalLen * 1.12, 0);
          ctx.quadraticCurveTo(petalLen * 0.55, petalWid, 0, 0);
          ctx.fill();
          ctx.restore();
        }

        // Luminous blossom pistil center
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fillStyle = hiColor;
        ctx.fill();
      }

      ctx.restore();
    },

    drawHoverCascadePaths: function (ctx, preview) {
      var isGold = this.boardState.currentPlayer === 1;
      ctx.save();
      ctx.lineCap = 'round';

      var maxWavesToDraw = Math.min(preview.waves.length, 4);
      for (var w = 0; w < maxWavesToDraw; w++) {
        var wave = preview.waves[w];
        var alpha = Math.max(0.18, 0.58 - w * 0.12);
        ctx.strokeStyle = isGold
          ? 'rgba(255, 226, 128, ' + alpha.toFixed(2) + ')'
          : 'rgba(255, 146, 178, ' + alpha.toFixed(2) + ')';
        ctx.lineWidth = Math.max(1.5, 2.8 - w * 0.4);
        ctx.setLineDash([4, 5]);
        ctx.lineDashOffset = -this.animTime * 28;

        for (var b = 0; b < wave.bursts.length; b++) {
          var burst = wave.bursts[b];
          var fc = this.renderState.cellsByKey[burst.fromKey];
          var fp = this.cellToScreen(fc.q, fc.r);
          for (var t = 0; t < burst.targets.length; t++) {
            var tc = this.renderState.cellsByKey[burst.targets[t]];
            var tp = this.cellToScreen(tc.q, tc.r);
            ctx.beginPath();
            ctx.moveTo(fp.x, fp.y);
            ctx.lineTo(tp.x, tp.y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    },

    drawFlyingSeeds: function (ctx, rawT) {
      // Smooth ease-in-out curve
      var t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      var inv = 1 - t;
      var seedR = Math.max(4.5, this.hexSize * 0.145);

      ctx.save();
      for (var i = 0; i < this.flyingSeeds.length; i++) {
        var s = this.flyingSeeds[i];
        var x = inv * inv * s.x0 + 2 * inv * t * s.cx + t * t * s.x1;
        var y = inv * inv * s.y0 + 2 * inv * t * s.cy + t * t * s.y1;

        // Luminous trailing tail
        var tPrev = Math.max(0, t - 0.16);
        var invP = 1 - tPrev;
        var px = invP * invP * s.x0 + 2 * invP * tPrev * s.cx + tPrev * tPrev * s.x1;
        var py = invP * invP * s.y0 + 2 * invP * tPrev * s.cy + tPrev * tPrev * s.y1;

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = seedR * 1.15;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.55;
        ctx.stroke();

        // Glowing orb head
        ctx.globalAlpha = 1;
        var g = ctx.createRadialGradient(x, y, 1, x, y, seedR * 1.9);
        g.addColorStop(0, s.bright);
        g.addColorStop(0.5, s.color);
        g.addColorStop(1, 'rgba(255, 184, 48, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, seedR * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, seedR * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawTutorialBeacon: function (ctx, key) {
      var cell = this.renderState.cellsByKey[key];
      if (!cell) return;
      var pos = this.cellToScreen(cell.q, cell.r);
      var phase1 = (this.animTime * 0.95) % 1;
      var phase2 = (this.animTime * 0.95 + 0.5) % 1;

      ctx.save();
      var phases = [phase1, phase2];
      for (var i = 0; i < phases.length; i++) {
        var ph = phases[i];
        var r = this.hexSize * (0.86 + ph * 0.48);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 224, 120, ' + ((1 - ph) * 0.85).toFixed(3) + ')';
        ctx.lineWidth = 2.8 * (1 - ph * 0.5);
        ctx.stroke();
      }

      // Gentle bobbing pointer chevron above target hex
      var bob = Math.sin(this.animTime * 5.2) * 5;
      var tipY = pos.y - this.hexSize * 1.06 + bob;
      ctx.fillStyle = '#ffe188';
      ctx.shadowColor = '#ffb830';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(pos.x, tipY);
      ctx.lineTo(pos.x - 9, tipY - 12);
      ctx.lineTo(pos.x + 9, tipY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      App.init();
    });
  } else {
    App.init();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
