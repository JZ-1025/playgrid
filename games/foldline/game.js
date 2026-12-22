(function (global) {
  'use strict';

  /* =========================================================================
   *  FOLDLINE CORE — Pure deterministic origami engine, puzzles & BFS solver
   * ========================================================================= */
  const INK_META = {
    G: { name: 'Gold',   hex: '#f6b93b', dark: '#c98a12', light: '#ffe194' },
    T: { name: 'Teal',   hex: '#38e8d6', dark: '#14a69a', light: '#9bf9ef' },
    C: { name: 'Coral',  hex: '#ff6b81', dark: '#cc3650', light: '#ffb3bf' },
    I: { name: 'Indigo', hex: '#818cf8', dark: '#4f55c4', light: '#c3c8ff' },
    _: { name: 'Vellum', hex: '#f7f1e3', dark: '#d6cbb3', light: '#fffdf7' },
  };
  const COLOR_CODES = ['G', 'T', 'C', 'I'];

  /* 12 handcrafted puzzles — verified via BFS exact shortest-path solver */
  const PUZZLES = [
    {
      id: 1,
      title: 'First Crease',
      par: 1,
      tutorial: true,
      note: 'Bring the two Gold stamps into a crisp vertical bar.',
      rows: [
        'G___',
        '___G',
      ],
      target: [
        'G_',
        'G_',
      ],
    },
    {
      id: 2,
      title: 'Double Fold',
      par: 2,
      tutorial: true,
      note: 'Combine a vertical and horizontal crease to build a Gold L-shape.',
      rows: [
        'G___',
        '____',
        '__G_',
        '_G_G',
      ],
      target: [
        'GG',
        '_G',
      ],
    },
    {
      id: 3,
      title: 'Two-Color Ink',
      par: 2,
      tutorial: true,
      note: 'Translucent vellum reveals ink below — top color wins on overlap.',
      rows: [
        'G__T',
        '_T__',
        'T_G_',
      ],
      target: [
        'GT',
        'TG',
      ],
    },
    {
      id: 4,
      title: 'Ribbon Stripe',
      par: 2,
      note: 'An off-center fold weaves alternating Gold and Teal bands.',
      rows: [
        'G_T_G',
        '___T_',
        'T_G_T',
      ],
      target: [
        'GGT',
        'TTG',
      ],
    },
    {
      id: 5,
      title: 'Corner Notch',
      par: 2,
      note: 'Shaped paper keeps its chamfered cutout when corners align.',
      rows: [
        '.C_.',
        'G___',
        'C_G_',
        '.__.',
      ],
      target: [
        '.C',
        'CG',
      ],
    },
    {
      id: 6,
      title: 'Over & Under',
      par: 3,
      note: 'Flipping a layered flap turns its buried ink face-up!',
      rows: [
        'G_T_I',
        'T__G_',
      ],
      target: [
        'I',
        'G',
      ],
    },
    {
      id: 7,
      title: 'Window Frame',
      par: 3,
      note: 'Fold inward around the cutout to frame an open center window.',
      rows: [
        'C_G_C',
        '_G_G_',
        '__.__',
        'G_C_G',
      ],
      target: [
        'CGC',
        '_._',
        'GCG',
      ],
    },
    {
      id: 8,
      title: 'Split Chevron',
      par: 3,
      note: 'Three asymmetric creases interlock Indigo, Gold, and Coral.',
      rows: [
        'I__G_',
        '_C__I',
        'G__C_',
        '__I_G',
      ],
      target: [
        'IG',
        'CI',
      ],
    },
    {
      id: 9,
      title: 'Hidden Layer',
      par: 3,
      note: 'Tuck inks temporarily, then turn the stack over to reveal all four.',
      rows: [
        'G__T',
        '_IC_',
        'C__G',
        'T__I',
      ],
      target: [
        'TI',
        'CG',
      ],
    },
    {
      id: 10,
      title: 'Four-Ink Seal',
      par: 3,
      note: 'Gather all four fountain inks across a wide drafting sheet.',
      rows: [
        'G_C__T',
        '_I__G_',
        '__T_C_',
        'C_G__I',
      ],
      target: [
        'IC',
        'GT',
      ],
    },
    {
      id: 11,
      title: 'Indigo Weave',
      par: 4,
      note: 'Tight interleaved folds require crisp layer order from every edge.',
      rows: [
        'I_T_I',
        '_G_C_',
        'T_I_T',
        '_C_G_',
        'I_T_I',
      ],
      target: [
        'IT',
        'IC',
      ],
    },
    {
      id: 12,
      title: 'Grand Origami',
      par: 4,
      note: 'Four precision folds condense the full 6×6 sheet into a royal crest.',
      rows: [
        '.G_T_C',
        'I_G_T_',
        '_C_I_G',
        'T_I_C_',
        '_G_T_I',
        'C_T_G.',
      ],
      target: [
        'GC',
        'TI',
      ],
    },
  ];

  function parseSheet(rows) {
    const h = rows.length;
    const w = rows[0].length;
    const cells = new Array(w * h);
    for (let y = 0; y < h; y++) {
      const r = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = r[x];
        cells[y * w + x] = ch === '.' ? null : [ch];
      }
    }
    return { w, h, ox: 0, oy: 0, cells };
  }

  function cloneState(state) {
    const cells = new Array(state.cells.length);
    for (let i = 0; i < state.cells.length; i++) {
      cells[i] = state.cells[i] ? state.cells[i].slice() : null;
    }
    return { w: state.w, h: state.h, ox: state.ox, oy: state.oy, cells };
  }

  function visibleColor(stack) {
    if (!stack) return '.';
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i] !== '_') return stack[i];
    }
    return '_';
  }

  function buriedColor(stack) {
    if (!stack || stack.length < 2) return null;
    const vis = visibleColor(stack);
    if (vis === '_' || vis === '.') return null;
    let foundTop = false;
    for (let i = stack.length - 1; i >= 0; i--) {
      const ch = stack[i];
      if (ch === '_') continue;
      if (!foundTop) {
        foundTop = true;
      } else if (ch !== vis) {
        return ch;
      }
    }
    return null;
  }

  function stackDepth(stack) {
    return stack ? stack.length : 0;
  }

  function getBounds(state) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let row = 0; row < state.h; row++) {
      for (let col = 0; col < state.w; col++) {
        if (state.cells[row * state.w + col] !== null) {
          const wx = state.ox + col;
          const wy = state.oy + row;
          if (wx < minX) minX = wx;
          if (wx + 1 > maxX) maxX = wx + 1;
          if (wy < minY) minY = wy;
          if (wy + 1 > maxY) maxY = wy + 1;
        }
      }
    }
    if (minX === Infinity) return { minX: 0, maxX: 0, minY: 0, maxY: 0, w: 0, h: 0 };
    return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
  }

  function listMoves(state) {
    const b = getBounds(state);
    const moves = [];
    for (let x = b.minX + 1; x < b.maxX; x++) {
      moves.push({ axis: 'v', line: x, side: 'pos' });
      moves.push({ axis: 'v', line: x, side: 'neg' });
    }
    for (let y = b.minY + 1; y < b.maxY; y++) {
      moves.push({ axis: 'h', line: y, side: 'pos' });
      moves.push({ axis: 'h', line: y, side: 'neg' });
    }
    return moves;
  }

  function isValidMove(state, move) {
    if (!move) return false;
    const b = getBounds(state);
    if (move.axis === 'v') {
      return Number.isInteger(move.line) && move.line > b.minX && move.line < b.maxX &&
        (move.side === 'neg' || move.side === 'pos');
    }
    if (move.axis === 'h') {
      return Number.isInteger(move.line) && move.line > b.minY && move.line < b.maxY &&
        (move.side === 'neg' || move.side === 'pos');
    }
    return false;
  }

  function applyFold(state, move) {
    const { w, h, ox, oy, cells } = state;
    const { axis, line, side } = move;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    const stationary = [];
    const moving = [];

    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const s = cells[row * w + col];
        if (!s) continue;
        const wx = ox + col;
        const wy = oy + row;
        const isMov = axis === 'v'
          ? (side === 'neg' ? wx < line : wx >= line)
          : (side === 'neg' ? wy < line : wy >= line);
        if (isMov) {
          const nx = axis === 'v' ? 2 * line - 1 - wx : wx;
          const ny = axis === 'h' ? 2 * line - 1 - wy : wy;
          moving.push({ nx, ny, stack: s });
          if (nx < minX) minX = nx;
          if (nx + 1 > maxX) maxX = nx + 1;
          if (ny < minY) minY = ny;
          if (ny + 1 > maxY) maxY = ny + 1;
        } else {
          stationary.push({ wx, wy, stack: s });
          if (wx < minX) minX = wx;
          if (wx + 1 > maxX) maxX = wx + 1;
          if (wy < minY) minY = wy;
          if (wy + 1 > maxY) maxY = wy + 1;
        }
      }
    }

    const nw = maxX - minX;
    const nh = maxY - minY;
    const out = new Array(nw * nh).fill(null);

    for (let i = 0; i < stationary.length; i++) {
      const it = stationary[i];
      out[(it.wy - minY) * nw + (it.wx - minX)] = it.stack.slice();
    }
    for (let i = 0; i < moving.length; i++) {
      const it = moving[i];
      const idx = (it.ny - minY) * nw + (it.nx - minX);
      const rev = it.stack.slice().reverse();
      out[idx] = out[idx] ? out[idx].concat(rev) : rev;
    }

    return { w: nw, h: nh, ox: minX, oy: minY, cells: out };
  }

  function computeFoldGeometry(state, move) {
    const { w, h, ox, oy, cells } = state;
    const { axis, line, side } = move;
    const stationary = [];
    const moving = [];
    const destMap = Object.create(null);

    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const s = cells[row * w + col];
        if (!s) continue;
        const wx = ox + col;
        const wy = oy + row;
        const isMov = axis === 'v'
          ? (side === 'neg' ? wx < line : wx >= line)
          : (side === 'neg' ? wy < line : wy >= line);
        if (isMov) {
          const nx = axis === 'v' ? 2 * line - 1 - wx : wx;
          const ny = axis === 'h' ? 2 * line - 1 - wy : wy;
          const rev = s.slice().reverse();
          moving.push({ wx, wy, nx, ny, front: s, back: rev });
        } else {
          stationary.push({ wx, wy, stack: s });
          destMap[wx + ',' + wy] = s;
        }
      }
    }

    const previewLand = [];
    for (let i = 0; i < moving.length; i++) {
      const m = moving[i];
      const dst = destMap[m.nx + ',' + m.ny] || null;
      const merged = dst ? dst.concat(m.back) : m.back;
      previewLand.push({
        nx: m.nx,
        ny: m.ny,
        hadPaper: !!dst,
        prevVis: dst ? visibleColor(dst) : '.',
        nextVis: visibleColor(merged),
        nextBuried: buriedColor(merged),
        nextDepth: merged.length,
        changedColor: !!dst && visibleColor(dst) !== '_' && visibleColor(dst) !== visibleColor(merged),
      });
    }

    return { stationary, moving, previewLand, result: applyFold(state, move) };
  }

  function normalizeVisible(state) {
    const b = getBounds(state);
    if (b.w === 0 || b.h === 0) return { w: 0, h: 0, vis: [] };
    const vis = [];
    for (let wy = b.minY; wy < b.maxY; wy++) {
      let rowStr = '';
      const row = wy - state.oy;
      for (let wx = b.minX; wx < b.maxX; wx++) {
        const col = wx - state.ox;
        const s = (row >= 0 && row < state.h && col >= 0 && col < state.w)
          ? state.cells[row * state.w + col] : null;
        rowStr += visibleColor(s);
      }
      vis.push(rowStr);
    }
    return { w: b.w, h: b.h, vis };
  }

  function normalizeKey(state) {
    const b = getBounds(state);
    let key = b.w + 'x' + b.h + '|';
    for (let wy = b.minY; wy < b.maxY; wy++) {
      const row = wy - state.oy;
      for (let wx = b.minX; wx < b.maxX; wx++) {
        const col = wx - state.ox;
        const s = (row >= 0 && row < state.h && col >= 0 && col < state.w)
          ? state.cells[row * state.w + col] : null;
        key += (s ? s.join('') : '.') + ',';
      }
      key += '/';
    }
    return key;
  }

  function matchesTarget(state, targetVis) {
    const norm = normalizeVisible(state);
    if (norm.h !== targetVis.length || norm.w !== targetVis[0].length) return false;
    for (let y = 0; y < norm.h; y++) {
      if (norm.vis[y] !== targetVis[y]) return false;
    }
    return true;
  }

  function getTargetStats(targetVis) {
    const h = targetVis.length;
    const w = targetVis[0].length;
    let count = 0;
    const colors = { G: 0, T: 0, C: 0, I: 0 };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = targetVis[y][x];
        if (ch !== '.') count++;
        if (ch !== '.' && ch !== '_') colors[ch]++;
      }
    }
    return { w, h, count, colors };
  }

  function getStateStats(state) {
    const b = getBounds(state);
    let count = 0;
    const colors = { G: 0, T: 0, C: 0, I: 0 };
    for (let i = 0; i < state.cells.length; i++) {
      const s = state.cells[i];
      if (!s) continue;
      count++;
      for (let j = 0; j < s.length; j++) {
        if (s[j] !== '_') colors[s[j]]++;
      }
    }
    return { w: b.w, h: b.h, count, colors };
  }

  function canPossiblySolve(state, tStats) {
    const st = getStateStats(state);
    if (st.w < tStats.w || st.h < tStats.h || st.count < tStats.count) return false;
    for (let i = 0; i < COLOR_CODES.length; i++) {
      const c = COLOR_CODES[i];
      if (tStats.colors[c] > 0 && st.colors[c] === 0) return false;
    }
    return true;
  }

  function getTargetColors(targetVis) {
    const found = [];
    const seen = Object.create(null);
    for (let y = 0; y < targetVis.length; y++) {
      for (let x = 0; x < targetVis[y].length; x++) {
        const ch = targetVis[y][x];
        if (ch !== '.' && ch !== '_' && !seen[ch]) {
          seen[ch] = true;
          found.push(ch);
        }
      }
    }
    return found;
  }

  function solveBFS(startState, targetVis, maxDepth, maxExpanded) {
    const depthLimit = typeof maxDepth === 'number' ? maxDepth : 6;
    const expandLimit = typeof maxExpanded === 'number' ? maxExpanded : 18000;
    if (matchesTarget(startState, targetVis)) {
      return { path: [], expanded: 0, visited: 1, finalBounds: getBounds(startState) };
    }
    const tStats = getTargetStats(targetVis);
    if (!canPossiblySolve(startState, tStats)) return null;

    const seen = new Set();
    seen.add(normalizeKey(startState));
    const queue = [{ state: startState, path: [] }];
    let head = 0;
    let expanded = 0;

    while (head < queue.length) {
      const node = queue[head++];
      if (node.path.length >= depthLimit) continue;
      if (expanded >= expandLimit) break;
      expanded++;

      const moves = listMoves(node.state);
      for (let i = 0; i < moves.length; i++) {
        const mv = moves[i];
        const next = applyFold(node.state, mv);
        if (matchesTarget(next, targetVis)) {
          return {
            path: node.path.concat([mv]),
            expanded,
            visited: seen.size,
            finalBounds: getBounds(next),
          };
        }
        if (node.path.length + 1 >= depthLimit) continue;
        if (!canPossiblySolve(next, tStats)) continue;
        const k = normalizeKey(next);
        if (seen.has(k)) continue;
        seen.add(k);
        queue.push({ state: next, path: node.path.concat([mv]) });
      }
    }
    return null;
  }

  function getHint(state, puzzle, remainingCap) {
    const cap = typeof remainingCap === 'number' ? Math.max(2, remainingCap) : Math.max(puzzle.par + 1, 5);
    const sol = solveBFS(state, puzzle.target, cap, 16000);
    if (!sol) return { solvable: false, move: null, stepsLeft: -1, finalBounds: null };
    return {
      solvable: true,
      move: sol.path[0] || null,
      stepsLeft: sol.path.length,
      path: sol.path,
      finalBounds: sol.finalBounds,
    };
  }

  function computeStars(folds, par) {
    if (folds <= par) return 3;
    if (folds === par + 1) return 2;
    return 1;
  }

  function describeMove(move) {
    if (!move) return '';
    if (move.axis === 'v') {
      return move.side === 'pos'
        ? 'Fold the RIGHT flap left across the glowing crease'
        : 'Fold the LEFT flap right across the glowing crease';
    }
    return move.side === 'pos'
      ? 'Fold the BOTTOM flap up across the glowing crease'
      : 'Fold the TOP flap down across the glowing crease';
  }

  function createPuzzleState(puzzle) {
    return parseSheet(puzzle.rows);
  }

  const FoldlineCore = {
    INK_META,
    COLOR_CODES,
    PUZZLES,
    parseSheet,
    cloneState,
    createPuzzleState,
    visibleColor,
    buriedColor,
    stackDepth,
    getBounds,
    listMoves,
    isValidMove,
    applyFold,
    computeFoldGeometry,
    normalizeVisible,
    normalizeKey,
    matchesTarget,
    getTargetStats,
    getStateStats,
    getTargetColors,
    canPossiblySolve,
    solveBFS,
    getHint,
    computeStars,
    describeMove,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FoldlineCore;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FoldlineCore = FoldlineCore;
  }
  if (typeof window !== 'undefined') {
    window.FoldlineCore = FoldlineCore;
  }

  /* Stop here when loaded headless (e.g. JSC BFS verification) */
  if (typeof document === 'undefined') return;

  /* =========================================================================
   *  PROCEDURAL WEB AUDIO ENGINE — Tactile paper rustle & koto triad
   * ========================================================================= */
  const SoundEngine = (function () {
    let ctx = null;
    let noiseBuffer = null;
    let muted = false;

    function ensureContext() {
      if (muted) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          ctx = new AudioCtx();
        } catch (_e) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (_e) {}
      }
      if (!noiseBuffer && ctx) {
        const len = Math.floor(ctx.sampleRate * 0.6);
        noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      return ctx;
    }

    function setMuted(val) {
      muted = !!val;
    }

    function isMuted() {
      return muted;
    }

    function playHover() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.032);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    function playFold(maxDepth) {
      const c = ensureContext();
      if (!c || !noiseBuffer) return;
      const now = c.currentTime;
      const depthBoost = Math.min(1.5, 0.9 + (maxDepth || 1) * 0.09);

      // 1) Filtered paper swoosh / rustle
      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.6, now);
      bp.frequency.setValueAtTime(680, now);
      bp.frequency.exponentialRampToValueAtTime(2550, now + 0.14);
      bp.frequency.exponentialRampToValueAtTime(980, now + 0.29);
      const nGain = c.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.085, now + 0.05);
      nGain.gain.linearRampToValueAtTime(0.055, now + 0.18);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(c.destination);
      src.start(now);
      src.stop(now + 0.31);

      // 2) Crisp crease snap transient at flap landing
      const snap = c.createBufferSource();
      snap.buffer = noiseBuffer;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2600, now + 0.24);
      const sGain = c.createGain();
      sGain.gain.setValueAtTime(0.0001, now + 0.235);
      sGain.gain.linearRampToValueAtTime(0.11 * depthBoost, now + 0.245);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
      snap.connect(hp);
      hp.connect(sGain);
      sGain.connect(c.destination);
      snap.start(now + 0.23);
      snap.stop(now + 0.31);

      // 3) Soft wooden drafting-table settle thump
      const thud = c.createOscillator();
      const tGain = c.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(128, now + 0.245);
      thud.frequency.exponentialRampToValueAtTime(58, now + 0.34);
      tGain.gain.setValueAtTime(0.0001, now + 0.24);
      tGain.gain.linearRampToValueAtTime(0.065 * depthBoost, now + 0.252);
      tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      thud.connect(tGain);
      tGain.connect(c.destination);
      thud.start(now + 0.24);
      thud.stop(now + 0.36);
    }

    function playUndo() {
      const c = ensureContext();
      if (!c || !noiseBuffer) return;
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.8, now);
      bp.frequency.setValueAtTime(1900, now);
      bp.frequency.exponentialRampToValueAtTime(580, now + 0.16);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(c.destination);
      src.start(now);
      src.stop(now + 0.19);
    }

    function playHint() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const notes = [880, 1318.5];
      notes.forEach(function (freq, idx) {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.07;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.048, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }

    function playClear(isPerfect) {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      // Serene koto / harp pentatonic chord (D5 - F#5 - A5 - D6 - E6)
      const freqs = isPerfect ? [587.33, 739.99, 880, 1174.66, 1318.51] : [587.33, 739.99, 880, 1174.66];
      freqs.forEach(function (freq, i) {
        const t = now + 0.06 + i * 0.085;
        const osc = c.createOscillator();
        const osc2 = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc2.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 2, t);
        const subGain = c.createGain();
        subGain.gain.setValueAtTime(0.18, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.062, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
        osc.connect(gain);
        osc2.connect(subGain);
        subGain.connect(gain);
        gain.connect(c.destination);
        osc.start(t);
        osc2.start(t);
        osc.stop(t + 1.0);
        osc2.stop(t + 1.0);
      });
    }

    function playError() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.11);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    return {
      unlock: ensureContext,
      setMuted,
      isMuted,
      playHover,
      playFold,
      playUndo,
      playHint,
      playClear,
      playError,
    };
  })();

  /* =========================================================================
   *  STORAGE — Safe localStorage wrapper
   * ========================================================================= */
  const STORAGE_KEY = 'foldline_save_v1';

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { stages: {}, muted: false, tutorialDone: false };
      const parsed = JSON.parse(raw);
      return {
        stages: parsed && typeof parsed.stages === 'object' ? parsed.stages : {},
        muted: !!(parsed && parsed.muted),
        tutorialDone: !!(parsed && parsed.tutorialDone),
      };
    } catch (_e) {
      return { stages: {}, muted: false, tutorialDone: false };
    }
  }

  function saveProgress(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_e) {}
  }

  /* =========================================================================
   *  PAPER TEXTURE GENERATOR — Warm cotton vellum with subtle laid fibers
   * ========================================================================= */
  let paperPatternCache = null;

  function getPaperPattern(ctx) {
    if (paperPatternCache) return paperPatternCache;
    const size = 160;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    if (!octx) return null;

    octx.fillStyle = '#f7f1e3';
    octx.fillRect(0, 0, size, size);

    // Deterministic pseudo-random cotton speckles & laid fibers
    let seed = 4219;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Subtle horizontal laid paper lines
    for (let y = 0; y < size; y += 6) {
      octx.fillStyle = rand() > 0.5 ? 'rgba(130, 112, 85, 0.025)' : 'rgba(255, 255, 255, 0.04)';
      octx.fillRect(0, y, size, 1);
    }

    // Fine fibers
    for (let i = 0; i < 190; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 3 + rand() * 8;
      const ang = rand() * Math.PI * 2;
      octx.strokeStyle = rand() > 0.45 ? 'rgba(148, 128, 96, 0.075)' : 'rgba(255, 252, 244, 0.14)';
      octx.lineWidth = 0.7;
      octx.beginPath();
      octx.moveTo(x, y);
      octx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      octx.stroke();
    }

    // Tiny cotton pulp specks
    for (let i = 0; i < 160; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.4 + rand() * 0.9;
      octx.fillStyle = rand() > 0.35 ? 'rgba(125, 108, 82, 0.065)' : 'rgba(255, 250, 238, 0.18)';
      octx.beginPath();
      octx.arc(x, y, r, 0, Math.PI * 2);
      octx.fill();
    }

    try {
      paperPatternCache = ctx.createPattern(off, 'repeat');
    } catch (_e) {
      paperPatternCache = null;
    }
    return paperPatternCache;
  }

  /* =========================================================================
   *  DOM REFERENCES
   * ========================================================================= */
  const el = {
    boardCanvas: document.getElementById('boardCanvas'),
    targetCanvas: document.getElementById('targetCanvas'),
    stagePillBtn: document.getElementById('stagePillBtn'),
    stageIndexText: document.getElementById('stageIndexText'),
    stageTitleText: document.getElementById('stageTitleText'),
    foldCountText: document.getElementById('foldCountText'),
    parCountText: document.getElementById('parCountText'),
    liveStarsText: document.getElementById('liveStarsText'),
    modeBadge: document.getElementById('modeBadge'),
    undoBtn: document.getElementById('undoBtn'),
    resetBtn: document.getElementById('resetBtn'),
    hintBtn: document.getElementById('hintBtn'),
    guideBtn: document.getElementById('guideBtn'),
    tutorialBtn: document.getElementById('tutorialBtn'),
    muteBtn: document.getElementById('muteBtn'),
    muteIcon: document.getElementById('muteIcon'),
    stagesBtn: document.getElementById('stagesBtn'),
    totalStarsBadge: document.getElementById('totalStarsBadge'),
    tutorialBanner: document.getElementById('tutorialBanner'),
    tutStepBadge: document.getElementById('tutStepBadge'),
    tutMessage: document.getElementById('tutMessage'),
    tutSkipBtn: document.getElementById('tutSkipBtn'),
    clearOverlay: document.getElementById('clearOverlay'),
    clearKicker: document.getElementById('clearKicker'),
    clearTitle: document.getElementById('clearTitle'),
    clearStars: document.getElementById('clearStars'),
    clearFolds: document.getElementById('clearFolds'),
    clearPar: document.getElementById('clearPar'),
    clearBest: document.getElementById('clearBest'),
    clearReplayBtn: document.getElementById('clearReplayBtn'),
    clearStagesBtn: document.getElementById('clearStagesBtn'),
    clearNextBtn: document.getElementById('clearNextBtn'),
    clearHintLine: document.getElementById('clearHintLine'),
    statusToast: document.getElementById('statusToast'),
    targetSizeTag: document.getElementById('targetSizeTag'),
    sheetSizeTag: document.getElementById('sheetSizeTag'),
    colorLegend: document.getElementById('colorLegend'),
    puzzleNoteText: document.getElementById('puzzleNoteText'),
    railFeedback: document.getElementById('railFeedback'),
    prevStageBtn: document.getElementById('prevStageBtn'),
    nextStageBtn: document.getElementById('nextStageBtn'),
    stageModal: document.getElementById('stageModal'),
    stageBackdrop: document.getElementById('stageBackdrop'),
    stageGrid: document.getElementById('stageGrid'),
    drawerProgressText: document.getElementById('drawerProgressText'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),
    closeStageModalBtn: document.getElementById('closeStageModalBtn'),
  };

  const bctx = el.boardCanvas.getContext('2d');
  const tctx = el.targetCanvas.getContext('2d');

  /* =========================================================================
   *  APPLICATION STATE
   * ========================================================================= */
  const progress = loadProgress();
  SoundEngine.setMuted(progress.muted);

  const app = {
    puzzleIdx: 0,
    state: null,
    history: [],
    folds: 0,
    solved: false,
    showGuide: false,
    tutorialActive: !progress.tutorialDone,
    hoverMove: null,
    lastHoverKey: '',
    hintMove: null,
    hintInfo: null,
    canonicalGuideBounds: null,
    // Drag tracking
    pointerDown: false,
    dragStartPx: null,
    dragStartWorld: null,
    dragMoved: false,
    // Animation state
    anim: null,          // { geom, move, startTime, duration, maxDepth }
    landingFlash: 0,     // 0..1 brief crease shimmer after fold lands
    landingMove: null,
    particles: [],
    confetti: [],
    // Viewport / camera (in world cells)
    viewW: 900,
    viewH: 600,
    dpr: 1,
    cam: { cx: 2, cy: 1, cell: 96, tx: 2, ty: 1, tc: 96 },
    toastTimer: null,
    rafId: 0,
    lastFrameTime: 0,
  };

  /* =========================================================================
   *  HELPERS — Geometry, Stars, Drawing primitives
   * ========================================================================= */
  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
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

  function starsText(n) {
    return '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
  }

  function totalStarsEarned() {
    let sum = 0;
    for (let i = 0; i < PUZZLES.length; i++) {
      const rec = progress.stages[PUZZLES[i].id];
      if (rec && rec.stars) sum += rec.stars;
    }
    return sum;
  }

  function totalStagesSolved() {
    let count = 0;
    for (let i = 0; i < PUZZLES.length; i++) {
      const rec = progress.stages[PUZZLES[i].id];
      if (rec && rec.stars > 0) count++;
    }
    return count;
  }

  function moveKey(mv) {
    return mv ? (mv.axis + ':' + mv.line + ':' + mv.side) : '';
  }

  function sameMove(a, b) {
    return !!a && !!b && a.axis === b.axis && a.line === b.line && a.side === b.side;
  }

  function worldToScreen(wx, wy) {
    const ox = app.viewW * 0.5;
    const oy = (app.tutorialActive ? app.viewH * 0.455 : app.viewH * 0.5);
    return {
      x: ox + (wx - app.cam.cx) * app.cam.cell,
      y: oy + (wy - app.cam.cy) * app.cam.cell,
    };
  }

  function screenToWorld(sx, sy) {
    const ox = app.viewW * 0.5;
    const oy = (app.tutorialActive ? app.viewH * 0.455 : app.viewH * 0.5);
    return {
      wx: app.cam.cx + (sx - ox) / app.cam.cell,
      wy: app.cam.cy + (sy - oy) / app.cam.cell,
    };
  }

  function updateCameraTarget(instant) {
    if (!app.state) return;
    const b = getBounds(app.state);
    const padX = Math.max(150, app.viewW * 0.2);
    const padY = Math.max(130, app.viewH * (app.tutorialActive ? 0.28 : 0.2));
    const availW = Math.max(180, app.viewW - padX);
    const availH = Math.max(160, app.viewH - padY);
    const spanW = Math.max(2, b.w);
    const spanH = Math.max(2, b.h);
    const rawCell = Math.min(availW / spanW, availH / spanH);
    const cell = Math.max(46, Math.min(126, rawCell));
    app.cam.tx = (b.minX + b.maxX) * 0.5;
    app.cam.ty = (b.minY + b.maxY) * 0.5;
    app.cam.tc = cell;
    if (instant) {
      app.cam.cx = app.cam.tx;
      app.cam.cy = app.cam.ty;
      app.cam.cell = app.cam.tc;
    }
  }

  function showToast(msg, kind, ms) {
    if (app.toastTimer) {
      clearTimeout(app.toastTimer);
      app.toastTimer = null;
    }
    el.statusToast.textContent = msg;
    el.statusToast.className = 'status-toast' + (kind ? ' ' + kind : '');
    app.toastTimer = setTimeout(function () {
      el.statusToast.classList.add('hidden');
      app.toastTimer = null;
    }, ms || 2600);
  }

  function setRailFeedback(msg, kind) {
    el.railFeedback.textContent = msg;
    el.railFeedback.className = 'rail-feedback' + (kind ? ' ' + kind : '');
  }

  /* =========================================================================
   *  PUZZLE LOADING & PROGRESSION
   * ========================================================================= */
  function loadPuzzle(idx, options) {
    const clamped = Math.max(0, Math.min(PUZZLES.length - 1, idx));
    const puz = PUZZLES[clamped];
    app.puzzleIdx = clamped;
    app.state = createPuzzleState(puz);
    app.history = [];
    app.folds = 0;
    app.solved = false;
    app.anim = null;
    app.hoverMove = null;
    app.lastHoverKey = '';
    app.hintMove = null;
    app.hintInfo = null;
    app.particles = [];
    app.confetti = [];
    app.landingFlash = 0;
    app.landingMove = null;

    // Precompute canonical resting bounds for overlay guide (G)
    const initSol = solveBFS(app.state, puz.target, puz.par, 16000);
    app.canonicalGuideBounds = initSol ? initSol.finalBounds : null;

    if (options && options.startTutorial) {
      app.tutorialActive = true;
    }
    if (clamped >= 3 && app.tutorialActive) {
      // Auto-complete tutorial once past stage 3
      app.tutorialActive = false;
      progress.tutorialDone = true;
      saveProgress(progress);
    }

    el.clearOverlay.classList.add('hidden');
    el.statusToast.classList.add('hidden');
    updateCameraTarget(true);
    updateUI();
    renderTargetPreview();
    syncTutorialStep();
    setRailFeedback('Hover any dashed crease to preview your fold.', '');
  }

  function syncTutorialStep() {
    const puz = PUZZLES[app.puzzleIdx];
    if (!app.tutorialActive || !puz.tutorial || app.solved) {
      el.tutorialBanner.classList.add('hidden');
      el.modeBadge.classList.add('hidden');
      return;
    }

    el.tutorialBanner.classList.remove('hidden');
    el.modeBadge.classList.remove('hidden');
    const stepNum = app.puzzleIdx + 1;
    el.modeBadge.textContent = 'Tutorial ' + stepNum + '/3';
    el.tutStepBadge.textContent = 'TUTORIAL ' + stepNum + ' / 3';

    const hint = getHint(app.state, puz, Math.max(puz.par + 1, 4));
    if (hint.solvable && hint.move) {
      app.hintMove = hint.move;
      app.hintInfo = hint;
    }

    if (app.puzzleIdx === 0) {
      el.tutMessage.textContent = 'Hover the glowing center crease and click the RIGHT flap to fold it left!';
    } else if (app.puzzleIdx === 1) {
      if (app.folds === 0) {
        el.tutMessage.textContent = 'Fold the RIGHT flap left along the glowing vertical crease.';
      } else if (hint.solvable && hint.move) {
        el.tutMessage.textContent = 'Nice! Now ' + describeMove(hint.move).toLowerCase() + ' to form the Gold L-shape.';
      } else {
        el.tutMessage.textContent = 'Oops! Press Z to undo and follow the glowing crease.';
      }
    } else if (app.puzzleIdx === 2) {
      if (app.folds === 0) {
        el.tutMessage.textContent = 'Gold & Teal ink bleed through vellum. Follow the glowing crease to align them!';
      } else if (hint.solvable && hint.move) {
        el.tutMessage.textContent = 'Check the tiny corner peek tab on stacked ink — ' + describeMove(hint.move).toLowerCase() + '!';
      } else {
        el.tutMessage.textContent = 'Press Z to undo and try matching the Gold & Teal target.';
      }
    }
  }

  function updateUI() {
    const puz = PUZZLES[app.puzzleIdx];
    const b = getBounds(app.state);
    const numStr = String(puz.id).padStart(2, '0');
    el.stageIndexText.textContent = numStr + ' / ' + PUZZLES.length;
    el.stageTitleText.textContent = puz.title;
    el.foldCountText.textContent = String(app.folds);
    el.foldCountText.classList.toggle('over-par', app.folds > puz.par);
    el.parCountText.textContent = String(puz.par);

    const potStars = computeStars(app.folds, puz.par);
    el.liveStarsText.textContent = starsText(potStars);

    el.undoBtn.disabled = app.history.length === 0 || !!app.anim;
    el.resetBtn.disabled = (app.history.length === 0 && !app.solved) || !!app.anim;
    el.guideBtn.classList.toggle('active', app.showGuide);
    el.muteBtn.classList.toggle('active', SoundEngine.isMuted());
    el.muteIcon.textContent = SoundEngine.isMuted() ? '✕' : '♪';

    const totalEarned = totalStarsEarned();
    el.totalStarsBadge.textContent = totalEarned + '/' + (PUZZLES.length * 3);

    const tW = puz.target[0].length;
    const tH = puz.target.length;
    const hasCutout = puz.target.some(function (r) { return r.indexOf('.') !== -1; });
    el.targetSizeTag.textContent = tW + '×' + tH + (hasCutout ? ' CUT' : '');
    el.sheetSizeTag.textContent = b.w + '×' + b.h;
    el.puzzleNoteText.textContent = puz.note;

    el.prevStageBtn.disabled = app.puzzleIdx === 0;
    el.nextStageBtn.disabled = app.puzzleIdx === PUZZLES.length - 1;

    // Color legend chips for current puzzle
    const used = getTargetColors(puz.target);
    el.colorLegend.innerHTML = '';
    used.forEach(function (code) {
      const chip = document.createElement('span');
      chip.className = 'ink-chip';
      const dot = document.createElement('span');
      dot.className = 'ink-dot';
      dot.style.background = INK_META[code].hex;
      const lbl = document.createTextNode(INK_META[code].name);
      chip.appendChild(dot);
      chip.appendChild(lbl);
      el.colorLegend.appendChild(chip);
    });
  }

  /* =========================================================================
   *  GAMEPLAY ACTIONS — Fold, Undo, Reset, Hint, Guide
   * ========================================================================= */
  function executeFold(move) {
    if (app.anim || app.solved) return;
    if (!isValidMove(app.state, move)) return;

    SoundEngine.unlock();
    const geom = computeFoldGeometry(app.state, move);
    let maxDepth = 1;
    for (let i = 0; i < geom.result.cells.length; i++) {
      const s = geom.result.cells[i];
      if (s && s.length > maxDepth) maxDepth = s.length;
    }

    app.history.push(cloneState(app.state));
    app.hoverMove = null;
    app.lastHoverKey = '';
    app.hintMove = null;
    app.anim = {
      geom,
      move,
      startTime: performance.now(),
      duration: 330,
      maxDepth,
    };
    SoundEngine.playFold(maxDepth);
    el.undoBtn.disabled = true;
    el.resetBtn.disabled = true;
  }

  function finishFoldAnimation() {
    const anim = app.anim;
    app.anim = null;
    if (!anim) return;

    app.state = anim.geom.result;
    app.folds += 1;
    app.landingFlash = 1;
    app.landingMove = anim.move;
    spawnCreaseDust(anim.move, app.state);

    const puz = PUZZLES[app.puzzleIdx];
    const solved = matchesTarget(app.state, puz.target);

    if (solved) {
      app.solved = true;
      const stars = computeStars(app.folds, puz.par);
      const prev = progress.stages[puz.id];
      const bestFolds = prev && typeof prev.best === 'number'
        ? Math.min(prev.best, app.folds)
        : app.folds;
      const bestStars = prev && typeof prev.stars === 'number'
        ? Math.max(prev.stars, stars)
        : stars;
      progress.stages[puz.id] = { best: bestFolds, stars: bestStars };
      if (app.puzzleIdx === 2 && app.tutorialActive) {
        app.tutorialActive = false;
        progress.tutorialDone = true;
      }
      saveProgress(progress);

      SoundEngine.playClear(stars === 3);
      spawnClearConfetti(puz);
      updateCameraTarget(false);
      updateUI();
      syncTutorialStep();
      showClearCard(puz, stars, bestFolds);
      return;
    }

    // Not solved yet — refresh camera target gently & check dead end
    updateCameraTarget(false);
    updateUI();
    syncTutorialStep();

    const tStats = getTargetStats(puz.target);
    const possible = canPossiblySolve(app.state, tStats);
    const validLeft = listMoves(app.state).length;
    if (!possible || validLeft === 0) {
      SoundEngine.playError();
      const msg = validLeft === 0
        ? 'No creases left — press Z to Undo or R to Reset!'
        : 'Sheet is past target size/colors — press Z to Undo!';
      showToast(msg, 'warn', 3200);
      setRailFeedback(msg, 'warn');
    } else if (app.folds >= puz.par) {
      const tip = app.folds === puz.par
        ? 'At par! Undo (Z) or tap Hint (H) for an optimal line.'
        : 'Over par — you can still solve, or press Z to undo.';
      setRailFeedback(tip, 'hint');
    } else {
      setRailFeedback('Good fold! Hover the next crease to continue.', '');
    }
  }

  function showClearCard(puz, stars, bestFolds) {
    const isLast = app.puzzleIdx === PUZZLES.length - 1;
    const campaignDone = totalStagesSolved() === PUZZLES.length;

    el.clearKicker.textContent = stars === 3 ? (isLast ? 'GRAND MASTER · PAR PERFECT' : 'PAR PERFECT') : 'CLEAN FOLD';
    el.clearKicker.className = 'clear-kicker' + (stars === 3 ? ' perfect' : '');
    el.clearTitle.textContent = puz.title;
    el.clearStars.textContent = starsText(stars);
    el.clearFolds.textContent = String(app.folds);
    el.clearPar.textContent = String(puz.par);
    el.clearBest.textContent = String(bestFolds);

    if (isLast) {
      el.clearNextBtn.textContent = campaignDone ? 'All 12 Solved (' + totalStarsEarned() + '★)' : 'Stage Select';
      el.clearHintLine.textContent = 'Press Enter to browse all 12 sheets';
    } else {
      el.clearNextBtn.textContent = 'Next Puzzle →';
      el.clearHintLine.textContent = 'Press Enter or Space to continue';
    }
    el.clearOverlay.classList.remove('hidden');
  }

  function doUndo() {
    if (app.anim || app.history.length === 0) return;
    SoundEngine.unlock();
    SoundEngine.playUndo();
    app.state = app.history.pop();
    app.folds = Math.max(0, app.folds - 1);
    app.solved = false;
    app.hintMove = null;
    app.confetti = [];
    el.clearOverlay.classList.add('hidden');
    updateCameraTarget(false);
    updateUI();
    syncTutorialStep();
    setRailFeedback('Undid last fold.', '');
  }

  function doReset() {
    if (app.anim) return;
    if (app.history.length === 0 && !app.solved) return;
    SoundEngine.unlock();
    SoundEngine.playUndo();
    const keepTut = app.tutorialActive;
    loadPuzzle(app.puzzleIdx, { startTutorial: keepTut });
    showToast('Sheet flattened.', '', 1400);
  }

  function doHint() {
    if (app.anim || app.solved) return;
    SoundEngine.unlock();
    const puz = PUZZLES[app.puzzleIdx];
    const remainingBudget = Math.max(puz.par + 2, 6);
    const info = getHint(app.state, puz, remainingBudget);
    app.hintInfo = info;

    if (!info.solvable || !info.move) {
      SoundEngine.playError();
      app.hintMove = null;
      showToast('Dead end! Press Z to Undo or R to Reset.', 'warn', 3200);
      setRailFeedback('No solution from this fold state — Undo (Z) or Reset (R).', 'warn');
      return;
    }

    SoundEngine.playHint();
    app.hintMove = info.move;
    const desc = describeMove(info.move) + ' (' + info.stepsLeft + (info.stepsLeft === 1 ? ' fold left)' : ' folds left)');
    showToast(desc, 'hint', 3400);
    setRailFeedback('Hint: ' + desc + '.', 'hint');
  }

  function toggleGuide() {
    SoundEngine.unlock();
    app.showGuide = !app.showGuide;
    el.guideBtn.classList.toggle('active', app.showGuide);
    showToast(app.showGuide ? 'Target guide overlay ON' : 'Target guide overlay OFF', '', 1400);
    SoundEngine.playHover();
  }

  function toggleMute() {
    const next = !SoundEngine.isMuted();
    SoundEngine.setMuted(next);
    progress.muted = next;
    saveProgress(progress);
    updateUI();
  }

  /* =========================================================================
   *  PARTICLES — Crease dust & celebration paper confetti
   * ========================================================================= */
  function spawnCreaseDust(move, state) {
    const b = getBounds(state);
    const count = 16;
    for (let i = 0; i < count; i++) {
      let wx, wy, vx, vy;
      if (move.axis === 'v') {
        wx = move.line;
        wy = b.minY + Math.random() * Math.max(1, b.h);
        vx = (Math.random() - 0.5) * 1.4;
        vy = (Math.random() - 0.5) * 0.9;
      } else {
        wx = b.minX + Math.random() * Math.max(1, b.w);
        wy = move.line;
        vx = (Math.random() - 0.5) * 0.9;
        vy = (Math.random() - 0.5) * 1.4;
      }
      app.particles.push({
        wx, wy, vx, vy,
        life: 1,
        decay: 1.8 + Math.random() * 1.2,
        size: 1.8 + Math.random() * 2.8,
        color: Math.random() > 0.4 ? '#ffe8a8' : '#f7f1e3',
      });
    }
  }

  function spawnClearConfetti(puz) {
    const palette = getTargetColors(puz.target).map(function (c) { return INK_META[c].hex; });
    palette.push('#f7f1e3', '#f6b93b');
    const b = getBounds(app.state);
    const cx = (b.minX + b.maxX) * 0.5;
    const cy = (b.minY + b.maxY) * 0.5;
    for (let i = 0; i < 64; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 290;
      const sp = worldToScreen(cx, cy);
      app.confetti.push({
        x: sp.x + (Math.random() - 0.5) * 70,
        y: sp.y + (Math.random() - 0.5) * 40,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 140,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        w: 5 + Math.random() * 7,
        h: 3 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.36 + Math.random() * 0.24,
      });
    }
  }

  /* =========================================================================
   *  POINTER & CREASE PICKING
   * ========================================================================= */
  function pickCreaseAtScreen(sx, sy) {
    if (app.anim || app.solved) return null;
    const b = getBounds(app.state);
    const { wx, wy } = screenToWorld(sx, sy);
    const margin = 0.72;
    if (wx < b.minX - margin || wx > b.maxX + margin || wy < b.minY - margin || wy > b.maxY + margin) {
      return null;
    }

    let bestDist = Infinity;
    let bestAxis = null;
    let bestLine = null;

    for (let x = b.minX + 1; x < b.maxX; x++) {
      const d = Math.abs(wx - x);
      if (d < bestDist) {
        bestDist = d;
        bestAxis = 'v';
        bestLine = x;
      }
    }
    for (let y = b.minY + 1; y < b.maxY; y++) {
      const d = Math.abs(wy - y);
      if (d < bestDist) {
        bestDist = d;
        bestAxis = 'h';
        bestLine = y;
      }
    }

    if (bestAxis === null || bestDist > 0.62) return null;

    let side;
    if (bestAxis === 'v') {
      const diff = wx - bestLine;
      if (Math.abs(diff) < 0.04 && app.hintMove && app.hintMove.axis === 'v' && app.hintMove.line === bestLine) {
        side = app.hintMove.side;
      } else {
        side = diff < 0 ? 'neg' : 'pos';
      }
    } else {
      const diff = wy - bestLine;
      if (Math.abs(diff) < 0.04 && app.hintMove && app.hintMove.axis === 'h' && app.hintMove.line === bestLine) {
        side = app.hintMove.side;
      } else {
        side = diff < 0 ? 'neg' : 'pos';
      }
    }

    return { axis: bestAxis, line: bestLine, side };
  }

  function pickDragMove(startWorld, endWorld) {
    const dx = endWorld.wx - startWorld.wx;
    const dy = endWorld.wy - startWorld.wy;
    const b = getBounds(app.state);

    if (Math.abs(dx) >= Math.abs(dy)) {
      if (b.w <= 1) return null;
      const side = dx < 0 ? 'pos' : 'neg';
      const midX = (startWorld.wx + endWorld.wx) * 0.5;
      let bestLine = null;
      let bestDist = Infinity;
      for (let x = b.minX + 1; x < b.maxX; x++) {
        // Favor creases actually crossed or nearest to midpoint
        const crossed = (startWorld.wx < x && endWorld.wx >= x) || (startWorld.wx >= x && endWorld.wx < x);
        const d = Math.abs(midX - x) - (crossed ? 10 : 0);
        if (d < bestDist) {
          bestDist = d;
          bestLine = x;
        }
      }
      return bestLine !== null ? { axis: 'v', line: bestLine, side } : null;
    } else {
      if (b.h <= 1) return null;
      const side = dy < 0 ? 'pos' : 'neg';
      const midY = (startWorld.wy + endWorld.wy) * 0.5;
      let bestLine = null;
      let bestDist = Infinity;
      for (let y = b.minY + 1; y < b.maxY; y++) {
        const crossed = (startWorld.wy < y && endWorld.wy >= y) || (startWorld.wy >= y && endWorld.wy < y);
        const d = Math.abs(midY - y) - (crossed ? 10 : 0);
        if (d < bestDist) {
          bestDist = d;
          bestLine = y;
        }
      }
      return bestLine !== null ? { axis: 'h', line: bestLine, side } : null;
    }
  }

  function getCanvasPos(ev) {
    const rect = el.boardCanvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  /* =========================================================================
   *  CANVAS RENDERING — Paper craft, deckle edges, 2.5D hinged flip, ghosts
   * ========================================================================= */
  function drawPaperPatch(ctx, x, y, size, vis, buried, depth, opts) {
    const pad = Math.max(1.5, size * 0.032);
    const rx = x + pad;
    const ry = y + pad;
    const rw = size - pad * 2;
    const rh = size - pad * 2;
    const rad = Math.max(3, size * 0.075);

    // 1) Deckle paper thickness edges for stacked plies (depth >= 2)
    if (depth >= 2 && !(opts && opts.noShadow)) {
      const steps = Math.min(5, depth - 1);
      for (let i = steps; i >= 1; i--) {
        const off = i * Math.min(2.6, Math.max(1.4, size * 0.025));
        ctx.fillStyle = i % 2 === 0 ? '#a99d88' : '#dfd5c0';
        roundedRectPath(ctx, rx + off * 0.85, ry + off, rw, rh, rad);
        ctx.fill();
      }
    }

    // 2) Warm textured ivory vellum face
    const pat = getPaperPattern(ctx);
    ctx.fillStyle = pat || '#f7f1e3';
    roundedRectPath(ctx, rx, ry, rw, rh, rad);
    ctx.fill();

    // Subtle crisp vellum border bevel
    ctx.strokeStyle = 'rgba(122, 106, 82, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 3) Translucent screen-printed ink patch
    if (vis && vis !== '_' && vis !== '.' && INK_META[vis]) {
      const meta = INK_META[vis];
      const ip = Math.max(4, size * 0.115);
      const ix = x + ip;
      const iy = y + ip;
      const iw = size - ip * 2;
      const ih = size - ip * 2;
      const irad = Math.max(3, size * 0.085);

      const grad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
      grad.addColorStop(0, meta.light);
      grad.addColorStop(0.28, meta.hex);
      grad.addColorStop(1, meta.dark);

      ctx.save();
      roundedRectPath(ctx, ix, iy, iw, ih, irad);
      ctx.fillStyle = grad;
      ctx.globalAlpha = opts && typeof opts.alpha === 'number' ? opts.alpha : 0.94;
      ctx.fill();

      // Subtle inner highlight rim
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Buried ink corner peek tab (bottom-right triangle showing ink tucked below)
      if (buried && INK_META[buried]) {
        const tri = Math.max(9, iw * 0.34);
        ctx.beginPath();
        ctx.moveTo(ix + iw - tri, iy + ih);
        ctx.lineTo(ix + iw, iy + ih - tri);
        ctx.lineTo(ix + iw, iy + ih - irad);
        ctx.quadraticCurveTo(ix + iw, iy + ih, ix + iw - irad, iy + ih);
        ctx.closePath();
        ctx.fillStyle = '#f7f1e3';
        ctx.fill();

        const triIn = tri - 2.2;
        ctx.beginPath();
        ctx.moveTo(ix + iw - triIn, iy + ih - 0.8);
        ctx.lineTo(ix + iw - 0.8, iy + ih - triIn);
        ctx.lineTo(ix + iw - 0.8, iy + ih - Math.max(1.5, irad - 1));
        ctx.quadraticCurveTo(ix + iw - 0.8, iy + ih - 0.8, ix + iw - Math.max(1.5, irad - 1), iy + ih - 0.8);
        ctx.closePath();
        ctx.fillStyle = INK_META[buried].hex;
        ctx.fill();
      }
      ctx.restore();
    } else if (vis === '_' && size >= 34) {
      // Very subtle architectural crosshair tick in center of blank vellum
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 114, 88, 0.14)';
      ctx.lineWidth = 1;
      const cx = x + size * 0.5;
      const cy = y + size * 0.5;
      const d = Math.max(2.5, size * 0.045);
      ctx.beginPath();
      ctx.moveTo(cx - d, cy);
      ctx.lineTo(cx + d, cy);
      ctx.moveTo(cx, cy - d);
      ctx.lineTo(cx, cy + d);
      ctx.stroke();
      ctx.restore();
    }

    // 4) Discreet ply count numeral for thick stacks (depth >= 3)
    if (depth >= 3 && size >= 44 && !(opts && opts.minimal)) {
      ctx.save();
      ctx.font = '600 ' + Math.round(Math.max(8, size * 0.11)) + 'px "SF Mono", Menlo, monospace';
      ctx.fillStyle = vis === '_' ? 'rgba(92, 78, 56, 0.45)' : 'rgba(17, 21, 32, 0.52)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('×' + depth, rx + 5, ry + 3);
      ctx.restore();
    }
  }

  function drawDropShadow(ctx, x, y, size, depth, lift) {
    const extra = Math.min(18, (depth - 1) * 2.6) + (lift || 0);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, ' + Math.min(0.46, 0.24 + (depth - 1) * 0.03) + ')';
    roundedRectPath(
      ctx,
      x + 4 + extra * 0.45,
      y + 6 + extra * 0.65,
      size - 2,
      size - 2,
      Math.max(4, size * 0.08)
    );
    ctx.fill();
    ctx.restore();
  }

  /* Perspective-foreshortened trapezoid cell for hinged 2.5D paper flip */
  function drawFlippingCell(ctx, cellInfo, move, ease, cellSize, originPx, flipSide) {
    const angle = ease * Math.PI;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const isBack = angle >= Math.PI * 0.5;
    const stack = isBack ? cellInfo.back : cellInfo.front;
    const vis = visibleColor(stack);
    const buried = buriedColor(stack);

    const creaseCoord = move.axis === 'v'
      ? worldToScreen(move.line, 0).x
      : worldToScreen(0, move.line).y;

    function projectPoint(wx, wy) {
      const sp = worldToScreen(wx, wy);
      if (move.axis === 'v') {
        const dist = sp.x - creaseCoord;
        const px = creaseCoord + dist * cosA;
        const centerY = app.viewH * (app.tutorialActive ? 0.455 : 0.5);
        const flare = Math.abs(dist) * sinA * 0.14 * ((sp.y - centerY) / Math.max(120, cellSize * 2));
        return { x: px, y: sp.y + flare };
      } else {
        const dist = sp.y - creaseCoord;
        const py = creaseCoord + dist * cosA;
        const centerX = app.viewW * 0.5;
        const flare = Math.abs(dist) * sinA * 0.14 * ((sp.x - centerX) / Math.max(120, cellSize * 2));
        return { x: sp.x + flare, y: py };
      }
    }

    const p00 = projectPoint(cellInfo.wx, cellInfo.wy);
    const p10 = projectPoint(cellInfo.wx + 1, cellInfo.wy);
    const p11 = projectPoint(cellInfo.wx + 1, cellInfo.wy + 1);
    const p01 = projectPoint(cellInfo.wx, cellInfo.wy + 1);

    // Quad outline
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y);
    ctx.lineTo(p10.x, p10.y);
    ctx.lineTo(p11.x, p11.y);
    ctx.lineTo(p01.x, p01.y);
    ctx.closePath();

    const pat = getPaperPattern(ctx);
    ctx.fillStyle = pat || '#f7f1e3';
    ctx.fill();

    // Specular lighting / ambient fold darkening
    const shade = sinA * 0.22;
    if (shade > 0.01) {
      ctx.fillStyle = isBack
        ? 'rgba(255, 248, 224, ' + (shade * 0.38) + ')'
        : 'rgba(17, 21, 32, ' + (shade * 0.72) + ')';
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(122, 106, 82, 0.38)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw inset ink patch projected into the same trapezoid
    if (vis && vis !== '_' && vis !== '.' && INK_META[vis]) {
      const m = 0.12;
      const q00 = projectPoint(cellInfo.wx + m, cellInfo.wy + m);
      const q10 = projectPoint(cellInfo.wx + 1 - m, cellInfo.wy + m);
      const q11 = projectPoint(cellInfo.wx + 1 - m, cellInfo.wy + 1 - m);
      const q01 = projectPoint(cellInfo.wx + m, cellInfo.wy + 1 - m);

      ctx.beginPath();
      ctx.moveTo(q00.x, q00.y);
      ctx.lineTo(q10.x, q10.y);
      ctx.lineTo(q11.x, q11.y);
      ctx.lineTo(q01.x, q01.y);
      ctx.closePath();
      ctx.fillStyle = INK_META[vis].hex;
      ctx.globalAlpha = 0.92;
      ctx.fill();

      if (buried && INK_META[buried]) {
        const tm = 0.6;
        const b0 = projectPoint(cellInfo.wx + tm, cellInfo.wy + 1 - m);
        const b1 = projectPoint(cellInfo.wx + 1 - m, cellInfo.wy + tm);
        const b2 = projectPoint(cellInfo.wx + 1 - m, cellInfo.wy + 1 - m);
        ctx.beginPath();
        ctx.moveTo(b0.x, b0.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.lineTo(b2.x, b2.y);
        ctx.closePath();
        ctx.fillStyle = INK_META[buried].hex;
        ctx.fill();
      }
    }

    // Brief crease rim glint right near vertical
    if (Math.abs(cosA) < 0.25) {
      ctx.fillStyle = 'rgba(255, 240, 195, ' + (0.28 * (1 - Math.abs(cosA) / 0.25)) + ')';
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(p01.x, p01.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCreaseMargins(ctx, b, cellSize, activeMove, hintMove, now) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);

    function drawDiamond(x, y, r, color, stroke, glow) {
      ctx.save();
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    const gap = Math.max(12, cellSize * 0.21);

    // Vertical crease markers
    for (let x = b.minX + 1; x < b.maxX; x++) {
      const top = worldToScreen(x, b.minY);
      const bot = worldToScreen(x, b.maxY);
      const isActive = activeMove && activeMove.axis === 'v' && activeMove.line === x;
      const isHint = hintMove && hintMove.axis === 'v' && hintMove.line === x;

      // Subtle dashed line across sheet
      ctx.save();
      ctx.setLineDash(isActive || isHint ? [6, 5] : [3, 5]);
      ctx.strokeStyle = isActive
        ? 'rgba(246, 185, 59, 0.92)'
        : isHint
          ? 'rgba(246, 185, 59, ' + (0.48 + pulse * 0.45) + ')'
          : 'rgba(17, 21, 32, 0.24)';
      ctx.lineWidth = isActive ? 2.4 : isHint ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y + 1);
      ctx.lineTo(bot.x, bot.y - 1);
      ctx.stroke();
      ctx.restore();

      const r = isActive ? 6.5 : isHint ? 5.5 + pulse * 1.5 : 3.8;
      const col = (isActive || isHint) ? '#f6b93b' : 'rgba(247, 241, 227, 0.38)';
      const st = (isActive || isHint) ? '#fff1c2' : 'rgba(247, 241, 227, 0.12)';
      drawDiamond(top.x, top.y - gap, r, col, st, isActive || isHint);
      drawDiamond(bot.x, bot.y + gap, r, col, st, isActive || isHint);
    }

    // Horizontal crease markers
    for (let y = b.minY + 1; y < b.maxY; y++) {
      const left = worldToScreen(b.minX, y);
      const right = worldToScreen(b.maxX, y);
      const isActive = activeMove && activeMove.axis === 'h' && activeMove.line === y;
      const isHint = hintMove && hintMove.axis === 'h' && hintMove.line === y;

      ctx.save();
      ctx.setLineDash(isActive || isHint ? [6, 5] : [3, 5]);
      ctx.strokeStyle = isActive
        ? 'rgba(246, 185, 59, 0.92)'
        : isHint
          ? 'rgba(246, 185, 59, ' + (0.48 + pulse * 0.45) + ')'
          : 'rgba(17, 21, 32, 0.24)';
      ctx.lineWidth = isActive ? 2.4 : isHint ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(left.x + 1, left.y);
      ctx.lineTo(right.x - 1, right.y);
      ctx.stroke();
      ctx.restore();

      const r = isActive ? 6.5 : isHint ? 5.5 + pulse * 1.5 : 3.8;
      const col = (isActive || isHint) ? '#f6b93b' : 'rgba(247, 241, 227, 0.38)';
      const st = (isActive || isHint) ? '#fff1c2' : 'rgba(247, 241, 227, 0.12)';
      drawDiamond(left.x - gap, left.y, r, col, st, isActive || isHint);
      drawDiamond(right.x + gap, right.y, r, col, st, isActive || isHint);
    }
  }

  function drawFoldArrowAndPreview(ctx, state, move, cellSize, isHintOnly, now) {
    const geom = computeFoldGeometry(state, move);
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);

    // 1) Luminous tint over the moving flap that will fold
    ctx.save();
    for (let i = 0; i < geom.moving.length; i++) {
      const m = geom.moving[i];
      const sp = worldToScreen(m.wx, m.wy);
      ctx.fillStyle = isHintOnly
        ? 'rgba(246, 185, 59, ' + (0.10 + pulse * 0.12) + ')'
        : 'rgba(246, 185, 59, 0.18)';
      roundedRectPath(ctx, sp.x + 2, sp.y + 2, cellSize - 4, cellSize - 4, Math.max(3, cellSize * 0.07));
      ctx.fill();
      if (!isHintOnly) {
        ctx.strokeStyle = 'rgba(246, 185, 59, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2) Live translucent ghost of where the folded flap lands (exact resulting ink!)
    if (!isHintOnly) {
      ctx.save();
      for (let i = 0; i < geom.previewLand.length; i++) {
        const pl = geom.previewLand[i];
        const sp = worldToScreen(pl.nx, pl.ny);
        const pad = Math.max(4, cellSize * 0.09);
        const w = cellSize - pad * 2;
        roundedRectPath(ctx, sp.x + pad, sp.y + pad, w, w, Math.max(4, cellSize * 0.09));
        if (pl.nextVis && pl.nextVis !== '_' && INK_META[pl.nextVis]) {
          ctx.fillStyle = INK_META[pl.nextVis].hex;
          ctx.globalAlpha = 0.42;
          ctx.fill();
          ctx.globalAlpha = 0.92;
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(247, 241, 227, 0.24)';
          ctx.fill();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(247, 241, 227, 0.72)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Small warning dot when folding covers an existing different ink color
        if (pl.changedColor) {
          ctx.fillStyle = '#111520';
          ctx.beginPath();
          ctx.arc(sp.x + cellSize * 0.5, sp.y + cellSize * 0.5, Math.max(4, cellSize * 0.065), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = INK_META[pl.nextVis].hex;
          ctx.beginPath();
          ctx.arc(sp.x + cellSize * 0.5, sp.y + cellSize * 0.5, Math.max(2.2, cellSize * 0.036), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 3) Sweeping curved directional arrow across the crease line
    const b = getBounds(state);
    const midY = (b.minY + b.maxY) * 0.5;
    const midX = (b.minX + b.maxX) * 0.5;
    const span = Math.min(0.92, Math.max(0.48, cellSize < 64 ? 0.65 : 0.72)) * (isHintOnly ? (0.94 + pulse * 0.1) : 1);
    const dir = move.side === 'pos' ? -1 : 1; // pos folds toward negative coords

    let sx, sy, ex, ey, cpx, cpy;
    if (move.axis === 'v') {
      const a = worldToScreen(move.line - dir * span * 0.75, midY);
      const c = worldToScreen(move.line + dir * span * 0.75, midY);
      sx = a.x; sy = a.y;
      ex = c.x; ey = c.y;
      cpx = (sx + ex) * 0.5;
      cpy = Math.min(sy, ey) - cellSize * 0.48;
    } else {
      const a = worldToScreen(midX, move.line - dir * span * 0.75);
      const c = worldToScreen(midX, move.line + dir * span * 0.75);
      sx = a.x; sy = a.y;
      ex = c.x; ey = c.y;
      cpx = Math.max(sx, ex) + cellSize * 0.48;
      cpy = (sy + ey) * 0.5;
    }

    ctx.save();
    ctx.strokeStyle = isHintOnly ? 'rgba(246, 185, 59, ' + (0.68 + pulse * 0.3) + ')' : '#ffe194';
    ctx.lineWidth = isHintOnly ? 3.2 : 2.8;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cpx, cpy, ex, ey);
    ctx.stroke();

    // Arrowhead tangent at t=1
    const tx = ex - cpx;
    const ty = ey - cpy;
    const ang = Math.atan2(ty, tx);
    const head = Math.max(9, cellSize * 0.14);
    ctx.fillStyle = isHintOnly ? '#f6b93b' : '#ffe194';
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(ang - 0.48) * head, ey - Math.sin(ang - 0.48) * head);
    ctx.lineTo(ex - Math.cos(ang + 0.48) * head, ey - Math.sin(ang + 0.48) * head);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGuideOverlay(ctx, puzzle, cellSize) {
    if (!app.showGuide || app.solved) return;
    const tVis = puzzle.target;
    const tw = tVis[0].length;
    const th = tVis.length;
    const b = getBounds(app.state);

    let gx = b.minX;
    let gy = b.minY;
    if (app.hintInfo && app.hintInfo.solvable && app.hintInfo.finalBounds) {
      gx = app.hintInfo.finalBounds.minX;
      gy = app.hintInfo.finalBounds.minY;
    } else if (app.canonicalGuideBounds) {
      gx = app.canonicalGuideBounds.minX;
      gy = app.canonicalGuideBounds.minY;
    }
    // Keep guide visible near current sheet if user drifted far
    if (gx + tw <= b.minX || gx >= b.maxX || gy + th <= b.minY || gy >= b.maxY) {
      gx = b.minX;
      gy = b.minY;
    }

    ctx.save();
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const ch = tVis[y][x];
        const sp = worldToScreen(gx + x, gy + y);
        if (ch === '.') {
          // Dotted cutout marker
          ctx.setLineDash([2, 4]);
          ctx.strokeStyle = 'rgba(255, 107, 129, 0.55)';
          ctx.lineWidth = 1.4;
          roundedRectPath(ctx, sp.x + 6, sp.y + 6, cellSize - 12, cellSize - 12, 4);
          ctx.stroke();
          continue;
        }
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = ch === '_' ? 'rgba(247, 241, 227, 0.58)' : INK_META[ch].hex;
        ctx.lineWidth = 2.2;
        roundedRectPath(ctx, sp.x + 5, sp.y + 5, cellSize - 10, cellSize - 10, 6);
        ctx.stroke();

        if (ch !== '_' && INK_META[ch]) {
          ctx.setLineDash([]);
          ctx.fillStyle = INK_META[ch].hex;
          ctx.beginPath();
          ctx.arc(sp.x + cellSize - 12, sp.y + 12, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#111520';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);
    const p0 = worldToScreen(gx, gy);
    ctx.strokeStyle = 'rgba(56, 232, 214, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    roundedRectPath(ctx, p0.x + 1, p0.y + 1, tw * cellSize - 2, th * cellSize - 2, 8);
    ctx.stroke();
    ctx.restore();
  }

  function renderBoard(now) {
    const ctx = bctx;
    ctx.save();
    ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
    ctx.clearRect(0, 0, app.viewW, app.viewH);

    // Subtle mat drafting corner registration crosshairs
    ctx.strokeStyle = 'rgba(152, 164, 190, 0.14)';
    ctx.lineWidth = 1;
    const m = 18;
    const cLen = 10;
    [
      [m, m, 1, 1],
      [app.viewW - m, m, -1, 1],
      [m, app.viewH - m, 1, -1],
      [app.viewW - m, app.viewH - m, -1, -1],
    ].forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] + c[3] * cLen);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0] + c[2] * cLen, c[1]);
      ctx.stroke();
    });

    const puz = PUZZLES[app.puzzleIdx];
    const cellSize = app.cam.cell;
    const state = app.state;
    const b = getBounds(state);

    // Subtle initial-sheet footprint dashed outline on drafting mat
    const initP = worldToScreen(0, 0);
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(152, 164, 190, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(initP.x, initP.y, puz.rows[0].length * cellSize, puz.rows.length * cellSize);
    ctx.restore();

    if (app.anim) {
      const elapsed = now - app.anim.startTime;
      const rawT = Math.min(1, Math.max(0, elapsed / app.anim.duration));
      const ease = rawT < 0.5
        ? 4 * rawT * rawT * rawT
        : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      // Stationary half shadows first
      for (let i = 0; i < app.anim.geom.stationary.length; i++) {
        const it = app.anim.geom.stationary[i];
        const sp = worldToScreen(it.wx, it.wy);
        drawDropShadow(ctx, sp.x, sp.y, cellSize, stackDepth(it.stack), 0);
      }
      // Stationary half faces
      for (let i = 0; i < app.anim.geom.stationary.length; i++) {
        const it = app.anim.geom.stationary[i];
        const sp = worldToScreen(it.wx, it.wy);
        drawPaperPatch(ctx, sp.x, sp.y, cellSize, visibleColor(it.stack), buriedColor(it.stack), stackDepth(it.stack));
      }

      // Dynamic cast shadow sweeping from lifted flap across stationary mat
      const sinA = Math.sin(ease * Math.PI);
      if (sinA > 0.02) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, ' + (sinA * 0.24) + ')';
        const dir = app.anim.move.side === 'pos' ? -1 : 1;
        for (let i = 0; i < app.anim.geom.moving.length; i++) {
          const mvCell = app.anim.geom.moving[i];
          const lerpX = app.anim.move.axis === 'v' ? (mvCell.wx + (mvCell.nx - mvCell.wx) * ease) : mvCell.wx;
          const lerpY = app.anim.move.axis === 'h' ? (mvCell.wy + (mvCell.ny - mvCell.wy) * ease) : mvCell.wy;
          const sp = worldToScreen(lerpX, lerpY);
          const off = sinA * 18;
          roundedRectPath(ctx, sp.x + off * 0.6 * dir + 6, sp.y + off * 0.8 + 8, cellSize - 6, cellSize - 6, 5);
          ctx.fill();
        }
        ctx.restore();
      }

      // Moving flap 2.5D hinged trapezoid cells
      for (let i = 0; i < app.anim.geom.moving.length; i++) {
        drawFlippingCell(ctx, app.anim.geom.moving[i], app.anim.move, ease, cellSize, initP, app.anim.move.side);
      }

      // Glowing hinged crease spine
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 165, ' + (0.45 + sinA * 0.5) + ')';
      ctx.lineWidth = 2.4;
      if (app.anim.move.axis === 'v') {
        const p0 = worldToScreen(app.anim.move.line, b.minY);
        const p1 = worldToScreen(app.anim.move.line, b.maxY);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      } else {
        const p0 = worldToScreen(b.minX, app.anim.move.line);
        const p1 = worldToScreen(b.maxX, app.anim.move.line);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();

      if (rawT >= 1) {
        finishFoldAnimation();
      }
    } else {
      // Static board render: drop shadows first
      const settleLift = app.landingFlash * 2.5;
      for (let row = 0; row < state.h; row++) {
        for (let col = 0; col < state.w; col++) {
          const s = state.cells[row * state.w + col];
          if (!s) continue;
          const sp = worldToScreen(state.ox + col, state.oy + row);
          drawDropShadow(ctx, sp.x, sp.y, cellSize, stackDepth(s), settleLift);
        }
      }
      // Paper faces
      for (let row = 0; row < state.h; row++) {
        for (let col = 0; col < state.w; col++) {
          const s = state.cells[row * state.w + col];
          if (!s) continue;
          const sp = worldToScreen(state.ox + col, state.oy + row);
          drawPaperPatch(ctx, sp.x, sp.y, cellSize, visibleColor(s), buriedColor(s), stackDepth(s));
        }
      }

      // Brief specular landing flash along the just-folded crease
      if (app.landingFlash > 0.02 && app.landingMove) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 232, 165, ' + (app.landingFlash * 0.72) + ')';
        ctx.lineWidth = 2 + app.landingFlash * 3;
        if (app.landingMove.axis === 'v') {
          const p0 = worldToScreen(app.landingMove.line, b.minY);
          const p1 = worldToScreen(app.landingMove.line, b.maxY);
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        } else {
          const p0 = worldToScreen(b.minX, app.landingMove.line);
          const p1 = worldToScreen(b.maxX, app.landingMove.line);
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
        ctx.restore();
      }

      // Overlay guide (G)
      drawGuideOverlay(ctx, puz, cellSize);

      // Valid crease lines & margin tabs
      if (!app.solved) {
        drawCreaseMargins(ctx, b, cellSize, app.hoverMove, app.hintMove, now);
      }

      // Hint arrow (when active and not overridden by hover on same crease)
      if (!app.solved && app.hintMove && !sameMove(app.hoverMove, app.hintMove)) {
        drawFoldArrowAndPreview(ctx, state, app.hintMove, cellSize, true, now);
      }

      // Active hover preview ghost + directional arrow
      if (!app.solved && app.hoverMove) {
        drawFoldArrowAndPreview(ctx, state, app.hoverMove, cellSize, false, now);
      }

      // Subtle celebration glow ring behind solved jewel
      if (app.solved) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
        const tl = worldToScreen(b.minX, b.minY);
        ctx.save();
        ctx.strokeStyle = 'rgba(246, 185, 59, ' + (0.45 + pulse * 0.45) + ')';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#f6b93b';
        ctx.shadowBlur = 16;
        roundedRectPath(ctx, tl.x - 4, tl.y - 4, b.w * cellSize + 8, b.h * cellSize + 8, 10);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Crease dust particles
    for (let i = 0; i < app.particles.length; i++) {
      const p = app.particles[i];
      const sp = worldToScreen(p.wx, p.wy);
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Confetti paper flakes
    for (let i = 0; i < app.confetti.length; i++) {
      const c = app.confetti[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, c.life);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSilhouetteToCanvas(canvas, visRows, padPx) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width > 10 ? rect.width : canvas.width;
    const cssH = rect.height > 10 ? rect.height : canvas.height;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const rows = visRows.length;
    const cols = visRows[0].length;
    const pad = typeof padPx === 'number' ? padPx : 18;
    const size = Math.min((cssW - pad * 2) / cols, (cssH - pad * 2) / rows);
    const totalW = size * cols;
    const totalH = size * rows;
    const ox = (cssW - totalW) * 0.5;
    const oy = (cssH - totalH) * 0.5;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const ch = visRows[y][x];
        if (ch === '.') {
          // Subtle hollow cutout hint inside dark frame
          if (size >= 16) {
            ctx.save();
            ctx.setLineDash([2, 3]);
            ctx.strokeStyle = 'rgba(152, 164, 190, 0.28)';
            ctx.lineWidth = 1;
            roundedRectPath(ctx, ox + x * size + 4, oy + y * size + 4, size - 8, size - 8, 3);
            ctx.stroke();
            ctx.restore();
          }
          continue;
        }
        drawDropShadow(ctx, ox + x * size, oy + y * size, size, 2, 0);
      }
    }
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const ch = visRows[y][x];
        if (ch === '.') continue;
        drawPaperPatch(ctx, ox + x * size, oy + y * size, size, ch, null, 1, { noShadow: true, minimal: true });
      }
    }
    ctx.restore();
  }

  function renderTargetPreview() {
    drawSilhouetteToCanvas(el.targetCanvas, PUZZLES[app.puzzleIdx].target, 20);
  }

  /* =========================================================================
   *  STAGE SELECT DRAWER
   * ========================================================================= */
  function openStageModal() {
    el.drawerProgressText.textContent =
      totalStagesSolved() + ' / ' + PUZZLES.length + ' solved · ' + totalStarsEarned() + ' / ' + (PUZZLES.length * 3) + ' ★';
    el.stageGrid.innerHTML = '';

    PUZZLES.forEach(function (puz, idx) {
      const rec = progress.stages[puz.id];
      const earned = rec ? rec.stars : 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'stage-card' + (idx === app.puzzleIdx ? ' current' : '');

      const top = document.createElement('div');
      top.className = 'stage-card-top';
      const num = document.createElement('span');
      num.className = 'sc-num';
      num.textContent = '#' + String(puz.id).padStart(2, '0');
      const st = document.createElement('span');
      st.className = 'sc-stars' + (earned > 0 ? '' : ' empty');
      st.textContent = starsText(earned);
      top.appendChild(num);
      top.appendChild(st);

      const prevWrap = document.createElement('div');
      prevWrap.className = 'sc-preview';
      const mini = document.createElement('canvas');
      mini.width = 120;
      mini.height = 54;
      mini.style.width = '100%';
      mini.style.height = '100%';
      prevWrap.appendChild(mini);

      const name = document.createElement('div');
      name.className = 'sc-name';
      name.textContent = puz.title;

      const meta = document.createElement('div');
      meta.className = 'sc-meta';
      const dims = document.createElement('span');
      dims.textContent = puz.rows[0].length + '×' + puz.rows.length + ' → ' + puz.target[0].length + '×' + puz.target.length;
      const parSpan = document.createElement('span');
      parSpan.textContent = rec ? ('Best ' + rec.best + ' / Par ' + puz.par) : ('Par ' + puz.par);
      meta.appendChild(dims);
      meta.appendChild(parSpan);

      card.appendChild(top);
      card.appendChild(prevWrap);
      card.appendChild(name);
      card.appendChild(meta);

      card.addEventListener('click', function () {
        closeStageModal();
        loadPuzzle(idx, { startTutorial: false });
      });

      el.stageGrid.appendChild(card);
      // Draw mini target silhouette
      drawSilhouetteToCanvas(mini, puz.target, 7);
    });

    el.stageModal.classList.remove('hidden');
  }

  function closeStageModal() {
    el.stageModal.classList.add('hidden');
  }

  /* =========================================================================
   *  RESIZE & MAIN ANIMATION LOOP
   * ========================================================================= */
  function resizeCanvas() {
    const parent = el.boardCanvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    app.dpr = Math.min(2, window.devicePixelRatio || 1);
    app.viewW = Math.max(300, Math.floor(rect.width));
    app.viewH = Math.max(240, Math.floor(rect.height));
    el.boardCanvas.width = Math.round(app.viewW * app.dpr);
    el.boardCanvas.height = Math.round(app.viewH * app.dpr);
    updateCameraTarget(true);
    renderTargetPreview();
  }

  function tick(now) {
    const dt = app.lastFrameTime ? Math.min(0.05, (now - app.lastFrameTime) / 1000) : 0.016;
    app.lastFrameTime = now;

    // Smooth camera glide after folds complete
    const k = 1 - Math.exp(-8 * dt);
    app.cam.cx += (app.cam.tx - app.cam.cx) * k;
    app.cam.cy += (app.cam.ty - app.cam.cy) * k;
    app.cam.cell += (app.cam.tc - app.cam.cell) * k;

    // Decay landing crease shimmer
    if (app.landingFlash > 0) {
      app.landingFlash = Math.max(0, app.landingFlash - dt * 2.8);
    }

    // Step crease dust particles
    for (let i = app.particles.length - 1; i >= 0; i--) {
      const p = app.particles[i];
      p.wx += p.vx * dt;
      p.wy += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) app.particles.splice(i, 1);
    }

    // Step celebration confetti
    for (let i = app.confetti.length - 1; i >= 0; i--) {
      const c = app.confetti[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 420 * dt;
      c.vx *= Math.pow(0.45, dt);
      c.rot += c.vrot * dt;
      c.life -= c.decay * dt;
      if (c.life <= 0 || c.y > app.viewH + 40) app.confetti.splice(i, 1);
    }

    renderBoard(now);
    app.rafId = window.requestAnimationFrame(tick);
  }

  /* =========================================================================
   *  EVENT LISTENERS
   * ========================================================================= */
  el.boardCanvas.addEventListener('pointermove', function (ev) {
    const pos = getCanvasPos(ev);
    if (app.pointerDown && app.dragStartPx) {
      const dist = Math.hypot(pos.x - app.dragStartPx.x, pos.y - app.dragStartPx.y);
      if (dist > 18) {
        app.dragMoved = true;
        const endWorld = screenToWorld(pos.x, pos.y);
        const mv = pickDragMove(app.dragStartWorld, endWorld);
        if (mv) {
          const mk = moveKey(mv);
          if (mk !== app.lastHoverKey) {
            app.lastHoverKey = mk;
            SoundEngine.playHover();
          }
          app.hoverMove = mv;
        }
        return;
      }
    }
    const mv = pickCreaseAtScreen(pos.x, pos.y);
    const mk = moveKey(mv);
    if (mk !== app.lastHoverKey) {
      app.lastHoverKey = mk;
      if (mv) SoundEngine.playHover();
    }
    app.hoverMove = mv;
    el.boardCanvas.style.cursor = (mv && !app.solved) ? 'pointer' : 'default';
  });

  el.boardCanvas.addEventListener('pointerleave', function () {
    if (!app.pointerDown) {
      app.hoverMove = null;
      app.lastHoverKey = '';
    }
  });

  el.boardCanvas.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0) return;
    SoundEngine.unlock();
    const pos = getCanvasPos(ev);
    app.pointerDown = true;
    app.dragStartPx = pos;
    app.dragStartWorld = screenToWorld(pos.x, pos.y);
    app.dragMoved = false;
  });

  window.addEventListener('pointerup', function (ev) {
    if (!app.pointerDown) return;
    const pos = getCanvasPos(ev);
    const moved = app.dragMoved;
    const startW = app.dragStartWorld;
    app.pointerDown = false;
    app.dragStartPx = null;
    app.dragStartWorld = null;
    app.dragMoved = false;

    if (app.anim || app.solved) return;
    if (!el.stageModal.classList.contains('hidden')) return;

    if (moved && startW) {
      const mv = pickDragMove(startW, screenToWorld(pos.x, pos.y));
      if (mv) executeFold(mv);
    } else {
      const mv = pickCreaseAtScreen(pos.x, pos.y);
      if (mv) executeFold(mv);
    }
  });

  // Top & Side Controls
  el.undoBtn.addEventListener('click', doUndo);
  el.resetBtn.addEventListener('click', doReset);
  el.hintBtn.addEventListener('click', doHint);
  el.guideBtn.addEventListener('click', toggleGuide);
  el.muteBtn.addEventListener('click', toggleMute);
  el.stagePillBtn.addEventListener('click', openStageModal);
  el.stagesBtn.addEventListener('click', openStageModal);
  el.closeStageModalBtn.addEventListener('click', closeStageModal);
  el.stageBackdrop.addEventListener('click', closeStageModal);

  el.tutorialBtn.addEventListener('click', function () {
    SoundEngine.unlock();
    loadPuzzle(0, { startTutorial: true });
    showToast('Tutorial started on Puzzle 1', 'hint', 1800);
  });

  el.tutSkipBtn.addEventListener('click', function () {
    app.tutorialActive = false;
    app.hintMove = null;
    progress.tutorialDone = true;
    saveProgress(progress);
    syncTutorialStep();
    showToast('Tutorial skipped — tap ? Tutorial anytime.', '', 2000);
  });

  el.prevStageBtn.addEventListener('click', function () {
    if (app.puzzleIdx > 0) loadPuzzle(app.puzzleIdx - 1, { startTutorial: false });
  });
  el.nextStageBtn.addEventListener('click', function () {
    if (app.puzzleIdx < PUZZLES.length - 1) loadPuzzle(app.puzzleIdx + 1, { startTutorial: false });
  });

  el.clearReplayBtn.addEventListener('click', function () {
    loadPuzzle(app.puzzleIdx, { startTutorial: false });
  });
  el.clearStagesBtn.addEventListener('click', function () {
    el.clearOverlay.classList.add('hidden');
    openStageModal();
  });
  el.clearNextBtn.addEventListener('click', function () {
    if (app.puzzleIdx < PUZZLES.length - 1) {
      loadPuzzle(app.puzzleIdx + 1, { startTutorial: app.tutorialActive });
    } else {
      el.clearOverlay.classList.add('hidden');
      openStageModal();
    }
  });

  el.resetProgressBtn.addEventListener('click', function () {
    progress.stages = {};
    progress.tutorialDone = false;
    saveProgress(progress);
    updateUI();
    openStageModal();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', function (ev) {
    const key = (ev.key || '').toLowerCase();
    if (key === 'escape') {
      if (!el.stageModal.classList.contains('hidden')) closeStageModal();
      return;
    }
    if (!el.stageModal.classList.contains('hidden')) return;

    if (app.solved && (key === 'enter' || key === ' ')) {
      ev.preventDefault();
      el.clearNextBtn.click();
      return;
    }
    if (key === 'z') {
      ev.preventDefault();
      doUndo();
    } else if (key === 'r') {
      ev.preventDefault();
      doReset();
    } else if (key === 'h') {
      ev.preventDefault();
      doHint();
    } else if (key === 'g') {
      ev.preventDefault();
      toggleGuide();
    } else if (key === 'm') {
      ev.preventDefault();
      toggleMute();
    } else if (key === 'arrowleft' || key === '[') {
      if (app.puzzleIdx > 0) loadPuzzle(app.puzzleIdx - 1, { startTutorial: false });
    } else if (key === 'arrowright' || key === ']') {
      if (app.puzzleIdx < PUZZLES.length - 1) loadPuzzle(app.puzzleIdx + 1, { startTutorial: false });
    }
  });

  window.addEventListener('resize', resizeCanvas);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(function () { resizeCanvas(); });
    ro.observe(el.boardCanvas.parentElement);
  }

  /* Boot */
  app.state = createPuzzleState(PUZZLES[0]);
  resizeCanvas();
  loadPuzzle(0, { startTutorial: !progress.tutorialDone });
  app.lastFrameTime = performance.now();
  app.rafId = window.requestAnimationFrame(tick);
})(typeof globalThis !== 'undefined' ? globalThis : this);
