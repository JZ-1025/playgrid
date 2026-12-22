// Core Game Engine: real-time 2D raycast shadows, physics, creature animation, UI & sandbox
(function (global) {
  'use strict';

  const { WORLD_W, WORLD_H, BORDER, LEVELS, SANDBOX_PRESET } = global.GAME_DATA;

  // =========================================================================
  // PURE GEOMETRY & RAYCAST ENGINE (also exported for automated verification)
  // =========================================================================
  const Geom = {
    clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    },

    dist(ax, ay, bx, by) {
      return Math.hypot(bx - ax, by - ay);
    },

    getRectVerts(cx, cy, w, h, angle) {
      const hw = w * 0.5;
      const hh = h * 0.5;
      const c = Math.cos(angle || 0);
      const s = Math.sin(angle || 0);
      return [
        { x: cx + (-hw * c - -hh * s), y: cy + (-hw * s + -hh * c) },
        { x: cx + (hw * c - -hh * s), y: cy + (hw * s + -hh * c) },
        { x: cx + (hw * c - hh * s), y: cy + (hw * s + hh * c) },
        { x: cx + (-hw * c - hh * s), y: cy + (-hw * s + hh * c) }
      ];
    },

    getScarabState(light) {
      const pts = light.path;
      const n = pts.length;
      if (n < 2) return { x: pts[0].x, y: pts[0].y, angle: 0 };
      const segs = [];
      let totalLen = 0;
      const count = light.closed ? n : n - 1;
      for (let i = 0; i < count; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        segs.push({ a, b, len });
        totalLen += len;
      }
      if (totalLen <= 0.001) return { x: pts[0].x, y: pts[0].y, angle: 0 };
      let d = (((light.t % 1) + 1) % 1) * totalLen;
      for (let i = 0; i < segs.length; i++) {
        const sg = segs[i];
        if (d <= sg.len || i === segs.length - 1) {
          const f = sg.len > 0 ? Geom.clamp(d / sg.len, 0, 1) : 0;
          return {
            x: sg.a.x + (sg.b.x - sg.a.x) * f,
            y: sg.a.y + (sg.b.y - sg.a.y) * f,
            angle: Math.atan2(sg.b.y - sg.a.y, sg.b.x - sg.a.x),
            totalLen
          };
        }
        d -= sg.len;
      }
      return { x: pts[0].x, y: pts[0].y, angle: 0, totalLen };
    },

    getLightPos(light) {
      if (light.type === 'fixed' || light.type === 'free') {
        return { x: light.x, y: light.y };
      }
      if (light.type === 'line') {
        const t = Geom.clamp(light.t, 0, 1);
        return {
          x: light.x1 + (light.x2 - light.x1) * t,
          y: light.y1 + (light.y2 - light.y1) * t
        };
      }
      if (light.type === 'arc') {
        const t = light.fullCircle ? ((light.t % 1) + 1) % 1 : Geom.clamp(light.t, 0, 1);
        const a = light.a1 + (light.a2 - light.a1) * t;
        return {
          x: light.cx + Math.cos(a) * light.orbitR,
          y: light.cy + Math.sin(a) * light.orbitR
        };
      }
      if (light.type === 'scarab') {
        return Geom.getScarabState(light);
      }
      return { x: light.x || 0, y: light.y || 0 };
    },

    getObstacleShapes(obstacles, time) {
      const shapes = [];
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (o.type === 'circle') {
          shapes.push({ kind: 'circle', x: o.x, y: o.y, r: o.r, ref: o });
        } else if (o.type === 'rect' || o.type === 'pushBlock') {
          shapes.push({
            kind: 'poly',
            cx: o.x,
            cy: o.y,
            w: o.w,
            h: o.h,
            angle: o.angle || 0,
            verts: Geom.getRectVerts(o.x, o.y, o.w, o.h, o.angle || 0),
            ref: o
          });
        } else if (o.type === 'orbitOrb') {
          const a = (o.phase || 0) + time * (o.speed || 0.5);
          const x = o.cx + Math.cos(a) * o.rx;
          const y = o.cy + Math.sin(a) * o.ry;
          o._x = x;
          o._y = y;
          shapes.push({ kind: 'circle', x, y, r: o.r, ref: o });
        } else if (o.type === 'patrolOrb') {
          const s = 0.5 - 0.5 * Math.cos((o.phase || 0) + time * (o.speed || 0.7));
          const x = o.x1 + (o.x2 - o.x1) * s;
          const y = o.y1 + (o.y2 - o.y1) * s;
          o._x = x;
          o._y = y;
          shapes.push({ kind: 'circle', x, y, r: o.r, ref: o });
        } else if (o.type === 'wheel') {
          const baseA = o._angle !== undefined ? o._angle : (o.phase || 0) + time * (o.speed || 0.4);
          const bladeLen = o.outerR - o.innerR;
          const midR = (o.outerR + o.innerR) * 0.5;
          for (let b = 0; b < o.blades; b++) {
            const a = baseA + (b * Math.PI * 2) / o.blades;
            const bx = o.cx + Math.cos(a) * midR;
            const by = o.cy + Math.sin(a) * midR;
            shapes.push({
              kind: 'poly',
              cx: bx,
              cy: by,
              w: bladeLen,
              h: o.thickness,
              angle: a,
              verts: Geom.getRectVerts(bx, by, bladeLen, o.thickness, a),
              ref: o,
              isBlade: true
            });
          }
        }
      }
      return shapes;
    },

    segIntersectsCircle(ax, ay, bx, by, cx, cy, r) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-8) {
        return (ax - cx) * (ax - cx) + (ay - cy) * (ay - cy) <= r * r;
      }
      let t = ((cx - ax) * dx + (cy - ay) * dy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const px = ax + t * dx;
      const py = ay + t * dy;
      const ex = px - cx;
      const ey = py - cy;
      return ex * ex + ey * ey <= r * r;
    },

    segIntersectsSeg(ax, ay, bx, by, cx, cy, dx, dy) {
      const rx = bx - ax;
      const ry = by - ay;
      const sx = dx - cx;
      const sy = dy - cy;
      const denom = rx * sy - ry * sx;
      if (Math.abs(denom) < 1e-9) return false;
      const qpx = cx - ax;
      const qpy = cy - ay;
      const t = (qpx * sy - qpy * sx) / denom;
      const u = (qpx * ry - qpy * rx) / denom;
      return t >= 0 && t <= 1 && u >= 0 && u <= 1;
    },

    pointInPoly(px, py, verts) {
      let inside = false;
      for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
        const xi = verts[i].x, yi = verts[i].y;
        const xj = verts[j].x, yj = verts[j].y;
        const intersect =
          yi > py !== yj > py &&
          px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    },

    isLightBlocked(lx, ly, px, py, shapes) {
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (s.kind === 'circle') {
          if (Geom.segIntersectsCircle(lx, ly, px, py, s.x, s.y, s.r)) return true;
        } else if (s.kind === 'poly') {
          if (Geom.pointInPoly(px, py, s.verts)) return true;
          const v = s.verts;
          for (let j = 0; j < v.length; j++) {
            const a = v[j];
            const b = v[(j + 1) % v.length];
            if (Geom.segIntersectsSeg(lx, ly, px, py, a.x, a.y, b.x, b.y)) return true;
          }
        }
      }
      return false;
    },

    getExposureAt(px, py, lights, shapes) {
      let total = 0;
      for (let i = 0; i < lights.length; i++) {
        const light = lights[i];
        if (light.disabled) continue;
        const pos = Geom.getLightPos(light);
        const d = Math.hypot(px - pos.x, py - pos.y);
        const radius = light.radius || 1400;
        if (d > radius) continue;
        if (!Geom.isLightBlocked(pos.x, pos.y, px, py, shapes)) {
          // Soft fade only in outer 12% of finite-radius local lights (scarabs)
          let strength = 1.0;
          if (radius < 800 && d > radius * 0.88) {
            strength = Geom.clamp((radius - d) / (radius * 0.12), 0, 1);
          }
          total += strength;
        }
      }
      return total;
    },

    getPlayerExposure(px, py, lights, shapes) {
      const off = 4.5;
      const pts = [
        [px, py],
        [px + off, py],
        [px - off, py],
        [px, py + off],
        [px, py - off]
      ];
      let sum = 0;
      let litCount = 0;
      for (let i = 0; i < pts.length; i++) {
        const e = Geom.getExposureAt(pts[i][0], pts[i][1], lights, shapes);
        if (e > 0.05) litCount++;
        sum += e;
      }
      // Generous shadow edge forgiveness: if center and >=3 samples are shaded, completely safe
      if (litCount <= 1) return 0;
      return sum / pts.length;
    },

    // Push a circle out of an oriented rectangle (returns push vector {dx, dy} or null)
    resolveCircleOrientedRect(px, py, pr, cx, cy, w, h, angle) {
      const c = Math.cos(-(angle || 0));
      const s = Math.sin(-(angle || 0));
      const dx = px - cx;
      const dy = py - cy;
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const closestX = Geom.clamp(lx, -hw, hw);
      const closestY = Geom.clamp(ly, -hh, hh);
      let diffX = lx - closestX;
      let diffY = ly - closestY;
      const distSq = diffX * diffX + diffY * diffY;
      if (distSq >= pr * pr) return null;

      let pushLocalX = 0;
      let pushLocalY = 0;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const pen = pr - dist;
        pushLocalX = (diffX / dist) * pen;
        pushLocalY = (diffY / dist) * pen;
      } else {
        // Center is inside rect: push out along nearest face
        const ox = hw - Math.abs(lx);
        const oy = hh - Math.abs(ly);
        if (ox < oy) {
          pushLocalX = (lx >= 0 ? 1 : -1) * (ox + pr);
        } else {
          pushLocalY = (ly >= 0 ? 1 : -1) * (oy + pr);
        }
      }
      // Rotate back to world space
      const wc = Math.cos(angle || 0);
      const ws = Math.sin(angle || 0);
      return {
        dx: pushLocalX * wc - pushLocalY * ws,
        dy: pushLocalX * ws + pushLocalY * wc
      };
    },

    projectPointToSegment(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-6) return { t: 0, x: x1, y: y1, dist: Math.hypot(px - x1, py - y1) };
      const t = Geom.clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
      const x = x1 + dx * t;
      const y = y1 + dy * t;
      return { t, x, y, dist: Math.hypot(px - x, py - y) };
    },

    projectPointToArc(px, py, cx, cy, orbitR, a1, a2, fullCircle) {
      let a = Math.atan2(py - cy, px - cx);
      if (fullCircle) {
        let norm = ((a - a1) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const t = norm / (Math.PI * 2);
        const x = cx + Math.cos(a) * orbitR;
        const y = cy + Math.sin(a) * orbitR;
        return { t, x, y, dist: Math.abs(Math.hypot(px - cx, py - cy) - orbitR) };
      }
      // Normalize angle relative to mid-angle of arc [a1, a2]
      const span = a2 - a1;
      const mid = (a1 + a2) * 0.5;
      let rel = a - mid;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      const clampedRel = Geom.clamp(rel, -Math.abs(span) * 0.5, Math.abs(span) * 0.5);
      const bestA = mid + clampedRel;
      const t = Geom.clamp((bestA - a1) / span, 0, 1);
      const x = cx + Math.cos(bestA) * orbitR;
      const y = cy + Math.sin(bestA) * orbitR;
      return { t, x, y, dist: Math.hypot(px - x, py - y) };
    }
  };

  global.UMBRA_GEOM = Geom;

  // Stop here when running headless unit tests in JavaScriptCore (no DOM)
  if (typeof document === 'undefined') return;

  // =========================================================================
  // DETERMINISTIC RNG FOR ARCHITECTURAL FLOOR TEXTURES
  // =========================================================================
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // =========================================================================
  // PERSISTENCE
  // =========================================================================
  const STORAGE_KEY = 'umbra_save_v1';
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlocked: Math.max(1, parsed.unlocked || 1),
          cleared: parsed.cleared || {},
          pearls: parsed.pearls || {},
          unsinged: parsed.unsinged || {},
          sandboxUnlocked: !!parsed.sandboxUnlocked,
          totalTime: parsed.totalTime || 0
        };
      }
    } catch (_) {}
    return {
      unlocked: 1,
      cleared: {},
      pearls: {},
      unsinged: {},
      sandboxUnlocked: false,
      totalTime: 0
    };
  }

  function writeSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  // =========================================================================
  // MAIN GAME CONTROLLER
  // =========================================================================
  class UmbraGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new global.SoundEngine();
      this.save = loadSave();

      // HiDPI setup (logical 1100 x 680)
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = WORLD_W * this.dpr;
      this.canvas.height = WORLD_H * this.dpr;

      // Offscreen rendering layers (1100 x 680 for crisp fast 60fps raycast lighting)
      this.shadowFloor = this._makeBuffer();
      this.litFloor = this._makeBuffer();
      this.singleLight = this._makeBuffer();
      this.lightAccum = this._makeBuffer();
      this.litMasked = this._makeBuffer();

      // Mode: 'title' | 'playing' | 'transition' | 'finale' | 'sandbox'
      this.mode = 'title';
      this.levelIndex = 0;
      this.level = null;
      this.time = 0;
      this.levelTime = 0;
      this.lastFrame = performance.now();

      // Player state
      this.player = this._createPlayer(550, 340);
      this.everSinged = false;
      this.respawnTimer = 0;
      this.winTimer = 0;
      this.fadeAlpha = 0;
      this.fadeTarget = 0;
      this.fadeCallback = null;

      // Interaction & Input
      this.keys = {};
      this.mouse = { x: 550, y: 200, down: false };
      this.draggingLight = null;
      this.hoverLight = null;
      this.hasMovedOnce = false;
      this.hasDraggedOnce = false;
      this.hasPushedOnce = false;
      this.activeDragSpeed = 0;
      this.activeDragNorm = 0.5;
      this.activeStoneSpeed = 0;
      this.selectedLightIdx = 0;

      // Title diorama state
      this.titleSun = { x: 290, y: 190 };
      this.titleCreature = { x: 590, y: 395, blink: 2.2 };

      // Finale animation state
      this.finaleTimer = 0;
      this.finaleStars = [];

      // Sandbox state
      this.sandboxTool = 'move';
      this.sandboxDragObj = null;

      // Visual FX
      this.particles = [];
      this.afterimages = [];
      this.ambientMotes = [];
      this.ripples = [];
      this.shake = 0;
      this.hudQuietTimer = 0;
      this.bannerTimer = 0;

      // DOM elements
      this.elHud = document.getElementById('hud');
      this.elHudLeft = document.getElementById('hud-left');
      this.elStageNum = document.getElementById('stage-num');
      this.elStageName = document.getElementById('stage-name');
      this.elPearlCount = document.getElementById('pearl-count');
      this.elBanner = document.getElementById('stage-banner');
      this.elBannerNum = document.getElementById('banner-num');
      this.elBannerTitle = document.getElementById('banner-title');
      this.elModal = document.getElementById('chapters-modal');
      this.elChapterGrid = document.getElementById('chapter-grid');
      this.elModalStats = document.getElementById('modal-stats');
      this.elSandboxBtn = document.getElementById('btn-sandbox');
      this.elSandboxBar = document.getElementById('sandbox-bar');

      this._initAmbientMotes();
      this._bindEvents();
      this._renderTitleFloors();
      this._loop(performance.now());
    }

    _makeBuffer() {
      const c = document.createElement('canvas');
      c.width = WORLD_W;
      c.height = WORLD_H;
      return { canvas: c, ctx: c.getContext('2d') };
    }

    _createPlayer(x, y) {
      const tendrils = [];
      for (let i = 0; i < 5; i++) {
        const pts = [];
        for (let j = 0; j < 6; j++) pts.push({ x, y });
        tendrils.push(pts);
      }
      return {
        x,
        y,
        vx: 0,
        vy: 0,
        r: 14,
        burn: 0,
        exposure: 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashDx: 1,
        dashDy: 0,
        lookX: 1,
        lookY: 0,
        blinkTimer: 2.4,
        blinkOpen: 1,
        squash: 0,
        tendrils,
        alive: true,
        enteringPortal: false
      };
    }

    _initAmbientMotes() {
      this.ambientMotes = [];
      for (let i = 0; i < 52; i++) {
        this.ambientMotes.push({
          x: BORDER + Math.random() * (WORLD_W - BORDER * 2),
          y: BORDER + Math.random() * (WORLD_H - BORDER * 2),
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 10 - 3,
          r: 1.1 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    // =========================================================================
    // INPUT & UI BINDING
    // =========================================================================
    _canvasCoords(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * WORLD_W,
        y: ((e.clientY - rect.top) / rect.height) * WORLD_H
      };
    }

    _bindEvents() {
      window.addEventListener('keydown', (e) => {
        this.sound.init();
        const k = e.key.toLowerCase();

        if (this.mode === 'title') {
          if (k === 'enter' || k === ' ') {
            e.preventDefault();
            this._startFromTitle();
          }
          return;
        }

        if (k === 'escape') {
          e.preventDefault();
          this._toggleChaptersModal();
          return;
        }

        if (!this.elModal.classList.contains('hidden')) return;

        if (k === 'm') {
          this._toggleMute();
          return;
        }

        if (k === 'r' && (this.mode === 'playing' || this.mode === 'sandbox')) {
          if (this.mode === 'sandbox') {
            this._enterSandbox();
          } else {
            this._loadLevel(this.levelIndex, false);
          }
          return;
        }

        if (k === 'tab' && this.level) {
          e.preventDefault();
          const draggables = this.level.lights.filter((l) => l.type === 'line' || l.type === 'arc');
          if (draggables.length > 1) {
            this.selectedLightIdx = (this.selectedLightIdx + 1) % draggables.length;
          }
          return;
        }

        if ((k === ' ' || k === 'shift') && (this.mode === 'playing' || this.mode === 'sandbox')) {
          e.preventDefault();
          this._tryDash();
        }

        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
          e.preventDefault();
        }
        this.keys[k] = true;
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = {};
        this.mouse.down = false;
        this.draggingLight = null;
        this.sandboxDragObj = null;
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        this.sound.init();
        const pt = this._canvasCoords(e);
        this.mouse.x = pt.x;
        this.mouse.y = pt.y;
        this.mouse.down = true;

        if (this.mode === 'title') {
          this._startFromTitle();
          return;
        }

        if (this.mode === 'finale') {
          if (this.finaleTimer > 2.2) {
            // Check finale button hitboxes
            if (pt.y > 530 && pt.y < 590) {
              if (pt.x > 330 && pt.x < 540) {
                this._enterSandbox();
              } else if (pt.x > 560 && pt.x < 770) {
                this._openChaptersModal();
              }
            }
          }
          return;
        }

        if (!this.elModal.classList.contains('hidden')) return;

        if (this.mode === 'sandbox' && this.sandboxTool !== 'move') {
          this._handleSandboxClick(pt.x, pt.y);
          return;
        }

        this._tryGrabLight(pt.x, pt.y);
        if (!this.draggingLight && this.mode === 'sandbox' && this.sandboxTool === 'move') {
          this._tryGrabSandboxObstacle(pt.x, pt.y);
        }
      });

      window.addEventListener('pointermove', (e) => {
        const pt = this._canvasCoords(e);
        this.mouse.x = pt.x;
        this.mouse.y = pt.y;

        if (this.draggingLight && (this.mode === 'playing' || this.mode === 'sandbox')) {
          this._dragLightTo(this.draggingLight, pt.x, pt.y);
        } else if (this.sandboxDragObj && this.mode === 'sandbox') {
          this.sandboxDragObj.x = Geom.clamp(pt.x, BORDER + 35, WORLD_W - BORDER - 35);
          this.sandboxDragObj.y = Geom.clamp(pt.y, BORDER + 35, WORLD_H - BORDER - 35);
        }
      });

      window.addEventListener('pointerup', () => {
        this.mouse.down = false;
        this.draggingLight = null;
        this.sandboxDragObj = null;
      });

      // HUD buttons
      document.getElementById('btn-chapters').addEventListener('click', () => {
        this.sound.init();
        this._toggleChaptersModal();
      });
      document.getElementById('btn-close-chapters').addEventListener('click', () => {
        this._closeChaptersModal();
      });
      document.getElementById('btn-reset').addEventListener('click', () => {
        this.sound.init();
        if (this.mode === 'sandbox') this._enterSandbox();
        else if (this.mode === 'playing') this._loadLevel(this.levelIndex, false);
      });
      document.getElementById('btn-mute').addEventListener('click', () => {
        this.sound.init();
        this._toggleMute();
      });
      this.elSandboxBtn.addEventListener('click', () => {
        this._closeChaptersModal();
        this._enterSandbox();
      });

      // Sandbox toolbar
      this.elSandboxBar.querySelectorAll('.sb-btn[data-tool]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sandboxTool = btn.dataset.tool;
          this.elSandboxBar.querySelectorAll('.sb-btn[data-tool]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });
      document.getElementById('sb-clear').addEventListener('click', () => {
        if (!this.level) return;
        this.level.obstacles = [];
        this.level.lights = [{ id: 'sb1', type: 'free', x: 220, y: 180, radius: 1450 }];
        this._prerenderFloors(this.level, 99);
      });
      document.getElementById('sb-exit').addEventListener('click', () => {
        this.elSandboxBar.classList.add('hidden');
        this._loadLevel(Math.min(this.save.unlocked - 1, LEVELS.length - 1), true);
      });
    }

    _toggleMute() {
      const muted = this.sound.toggleMute();
      document.getElementById('icon-sound-on').classList.toggle('hidden', muted);
      document.getElementById('icon-sound-off').classList.toggle('hidden', !muted);
    }

    _startFromTitle() {
      this.sound.init();
      this.sound.playRespawn();
      const startIdx = Math.min(this.save.unlocked - 1, LEVELS.length - 1);
      this._transitionTo(() => {
        this.elHud.classList.remove('hidden');
        this._loadLevel(startIdx, true);
      });
    }

    _transitionTo(callback) {
      if (this.fadeTarget === 1) return;
      this.fadeTarget = 1;
      this.fadeCallback = callback;
    }

    // =========================================================================
    // LEVEL LOADING & CLONING
    // =========================================================================
    _cloneLevel(src) {
      return JSON.parse(JSON.stringify(src));
    }

    _loadLevel(index, showBanner) {
      this.levelIndex = Geom.clamp(index, 0, LEVELS.length - 1);
      this.level = this._cloneLevel(LEVELS[this.levelIndex]);
      this.mode = 'playing';
      this.elSandboxBar.classList.add('hidden');
      this.elHud.classList.remove('hidden');
      this._initLevelRuntime(showBanner);
    }

    _enterSandbox() {
      this.level = this._cloneLevel(SANDBOX_PRESET);
      this.mode = 'sandbox';
      this.elHud.classList.remove('hidden');
      this.elSandboxBar.classList.remove('hidden');
      this.sandboxTool = 'move';
      this.elSandboxBar.querySelectorAll('.sb-btn[data-tool]').forEach((b) => {
        b.classList.toggle('active', b.dataset.tool === 'move');
      });
      this._initLevelRuntime(true);
    }

    _initLevelRuntime(showBanner) {
      const lv = this.level;
      this.levelTime = 0;
      this.respawnTimer = 0;
      this.winTimer = 0;
      this.everSinged = false;
      this.draggingLight = null;
      this.hoverLight = null;
      this.particles = [];
      this.afterimages = [];
      this.ripples = [];
      this.selectedLightIdx = 0;

      // Initialize dynamic runtime fields on obstacles, switches, levers, gates, pearls
      lv.obstacles.forEach((o) => {
        if (o.type === 'wheel') {
          o._angle = o.phase || 0;
          o._dir = 1;
        }
        if (o.type === 'pushBlock') {
          o._vx = 0;
          o._vy = 0;
        }
      });
      lv.switches.forEach((sw) => {
        sw._active = false;
        sw._anim = 0;
      });
      lv.levers.forEach((lvObj) => {
        lvObj._cooldown = 0;
        lvObj._anim = 0;
      });
      lv.gates.forEach((g) => {
        g._open = false;
        g._openFrac = 0;
        g._grace = 0;
      });
      const savedPearls = this.save.pearls[this.levelIndex] || [];
      lv.pearls.forEach((p, idx) => {
        p._collected = !!savedPearls[idx];
        p._anim = Math.random() * Math.PI * 2;
      });

      this.player = this._createPlayer(lv.spawn.x, lv.spawn.y);
      this._prerenderFloors(lv, this.mode === 'sandbox' ? 99 : this.levelIndex + 1);
      this._updateHud();

      if (showBanner) {
        this._showBanner(lv.roman, lv.name);
      }
      this.hudQuietTimer = 3.2;
      this.elHudLeft.classList.remove('quiet');
      this._spawnRipple(lv.spawn.x, lv.spawn.y, '#c7dcff', 42);
    }

    _showBanner(roman, title) {
      this.elBannerNum.textContent = roman;
      this.elBannerTitle.textContent = title;
      this.elBanner.classList.remove('hidden');
      requestAnimationFrame(() => this.elBanner.classList.add('visible'));
      this.bannerTimer = 2.15;
    }

    _updateHud() {
      if (!this.level) return;
      this.elStageNum.textContent = this.level.roman;
      this.elStageName.textContent = this.level.name;
      if (this.mode === 'sandbox') {
        this.elPearlCount.textContent = 'Sandbox';
      } else {
        const total = this.level.pearls.length;
        const got = this.level.pearls.filter((p) => p._collected).length;
        this.elPearlCount.textContent = `${got} / ${total}`;
      }
    }

    // =========================================================================
    // CHAPTERS MODAL
    // =========================================================================
    _toggleChaptersModal() {
      if (this.elModal.classList.contains('hidden')) {
        this._openChaptersModal();
      } else {
        this._closeChaptersModal();
      }
    }

    _openChaptersModal() {
      this.elChapterGrid.innerHTML = '';
      let totalPearls = 0;
      let gotPearls = 0;
      let clearedCount = 0;

      LEVELS.forEach((lv, i) => {
        const unlocked = i < this.save.unlocked;
        const cleared = !!this.save.cleared[i];
        const unsinged = !!this.save.unsinged[i];
        const pSaved = this.save.pearls[i] || [];
        totalPearls += lv.pearls.length;
        const pGot = lv.pearls.reduce((acc, _, idx) => acc + (pSaved[idx] ? 1 : 0), 0);
        gotPearls += pGot;
        if (cleared) clearedCount++;

        const btn = document.createElement('button');
        btn.className = 'chapter-tile' + (!unlocked ? ' locked' : '') + (this.mode === 'playing' && i === this.levelIndex ? ' current' : '');

        let pearlsHtml = '';
        for (let k = 0; k < lv.pearls.length; k++) {
          pearlsHtml += `<span class="${pSaved[k] ? 'got' : ''}">✦</span>`;
        }

        btn.innerHTML = `
          <div class="tile-top">
            <span class="tile-roman">${lv.roman}</span>
            <span class="tile-badges">
              ${unsinged ? '<span class="badge-unsinged" title="Unsinged">☾</span>' : ''}
              ${cleared ? '<span style="color:#f5d897" title="Cleared">◆</span>' : ''}
            </span>
          </div>
          <div class="tile-title">${unlocked ? lv.name : '· · ·'}</div>
          <div class="tile-pearls">${unlocked ? pearlsHtml : ''}</div>
        `;

        if (unlocked) {
          btn.addEventListener('click', () => {
            this._closeChaptersModal();
            this._loadLevel(i, true);
          });
        }
        this.elChapterGrid.appendChild(btn);
      });

      this.elModalStats.textContent = `${clearedCount}/${LEVELS.length} Cleared  ·  ✦ ${gotPearls}/${totalPearls}`;
      this.elSandboxBtn.classList.toggle('hidden', !this.save.sandboxUnlocked);
      this.elModal.classList.remove('hidden');
    }

    _closeChaptersModal() {
      this.elModal.classList.add('hidden');
    }

    // =========================================================================
    // PRE-RENDERED ARCHITECTURAL FLOORS (SHADOW + SUNLIT)
    // =========================================================================
    _renderTitleFloors() {
      const dummy = {
        lights: [],
        obstacles: [],
        switches: [],
        gates: []
      };
      this._prerenderFloors(dummy, 777);
    }

    _prerenderFloors(lv, seed) {
      const rng = mulberry32(seed * 9187 + 1337);

      // --- 1. SHADOW FLOOR (Deep twilight marble + secret starlight constellations) ---
      const sctx = this.shadowFloor.ctx;
      const sg = sctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 40, WORLD_W * 0.5, WORLD_H * 0.5, 680);
      sg.addColorStop(0, '#171f38');
      sg.addColorStop(0.62, '#11172a');
      sg.addColorStop(1, '#0b0f1e');
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Architectural stone grid
      const tile = 55;
      sctx.strokeStyle = 'rgba(140, 170, 230, 0.065)';
      sctx.lineWidth = 1;
      for (let x = BORDER; x <= WORLD_W - BORDER; x += tile) {
        sctx.beginPath();
        sctx.moveTo(x, BORDER);
        sctx.lineTo(x, WORLD_H - BORDER);
        sctx.stroke();
      }
      for (let y = BORDER; y <= WORLD_H - BORDER; y += tile) {
        sctx.beginPath();
        sctx.moveTo(BORDER, y);
        sctx.lineTo(WORLD_W - BORDER, y);
        sctx.stroke();
      }

      // Subtle concentric astronomical compass rings
      sctx.strokeStyle = 'rgba(155, 190, 255, 0.06)';
      sctx.lineWidth = 1;
      [140, 260, 390].forEach((rad) => {
        sctx.beginPath();
        sctx.arc(WORLD_W * 0.5, WORLD_H * 0.5, rad, 0, Math.PI * 2);
        sctx.stroke();
      });

      // Secret constellation filaments (ONLY visible in darkness!)
      const stars = [];
      for (let i = 0; i < 42; i++) {
        stars.push({
          x: BORDER + 24 + rng() * (WORLD_W - BORDER * 2 - 48),
          y: BORDER + 24 + rng() * (WORLD_H - BORDER * 2 - 48),
          r: 0.9 + rng() * 1.4,
          a: 0.25 + rng() * 0.5
        });
      }
      sctx.strokeStyle = 'rgba(175, 206, 255, 0.085)';
      sctx.lineWidth = 0.85;
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const d = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y);
          if (d < 135 && rng() < 0.45) {
            sctx.beginPath();
            sctx.moveTo(stars[i].x, stars[i].y);
            sctx.lineTo(stars[j].x, stars[j].y);
            sctx.stroke();
          }
        }
      }
      stars.forEach((st) => {
        sctx.fillStyle = `rgba(210, 228, 255, ${st.a})`;
        sctx.beginPath();
        sctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        sctx.fill();
      });

      // --- 2. LIT FLOOR (Warm sunlit travertine marble + gleaming brass inlays) ---
      const lctx = this.litFloor.ctx;
      const lg = lctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.48, 50, WORLD_W * 0.5, WORLD_H * 0.5, 700);
      lg.addColorStop(0, '#f7e9c7');
      lg.addColorStop(0.55, '#ebd4a2');
      lg.addColorStop(1, '#d9ba7f');
      lctx.fillStyle = lg;
      lctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Subtle warm marble tiles
      const rng2 = mulberry32(seed * 4211 + 99);
      for (let x = BORDER; x < WORLD_W - BORDER; x += tile) {
        for (let y = BORDER; y < WORLD_H - BORDER; y += tile) {
          const shade = (rng2() - 0.5) * 14;
          lctx.fillStyle = shade > 0 ? `rgba(255, 250, 232, ${shade / 200})` : `rgba(145, 108, 52, ${-shade / 240})`;
          lctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
        }
      }
      lctx.strokeStyle = 'rgba(138, 102, 48, 0.16)';
      lctx.lineWidth = 1;
      for (let x = BORDER; x <= WORLD_W - BORDER; x += tile) {
        lctx.beginPath();
        lctx.moveTo(x, BORDER);
        lctx.lineTo(x, WORLD_H - BORDER);
        lctx.stroke();
      }
      for (let y = BORDER; y <= WORLD_H - BORDER; y += tile) {
        lctx.beginPath();
        lctx.moveTo(BORDER, y);
        lctx.lineTo(WORLD_W - BORDER, y);
        lctx.stroke();
      }

      // Subtle brass compass arcs on sunlit floor
      lctx.strokeStyle = 'rgba(176, 132, 56, 0.22)';
      lctx.lineWidth = 1.2;
      [140, 260, 390].forEach((rad) => {
        lctx.beginPath();
        lctx.arc(WORLD_W * 0.5, WORLD_H * 0.5, rad, 0, Math.PI * 2);
        lctx.stroke();
      });

      // Decorative subtle floor speckles
      for (let i = 0; i < 240; i++) {
        const sx = BORDER + rng2() * (WORLD_W - BORDER * 2);
        const sy = BORDER + rng2() * (WORLD_H - BORDER * 2);
        lctx.fillStyle = rng2() > 0.5 ? 'rgba(255,250,235,0.22)' : 'rgba(128,92,42,0.12)';
        lctx.fillRect(sx, sy, 2, 2);
      }

      // Draw static track grooves onto BOTH floors (brass on lit, cool silver on shadow)
      this._drawTracksToFloor(sctx, lv, true);
      this._drawTracksToFloor(lctx, lv, false);
    }

    _drawTracksToFloor(ctx, lv, isShadow) {
      if (!lv) return;
      // Moving orb tracks
      (lv.obstacles || []).forEach((o) => {
        ctx.save();
        ctx.strokeStyle = isShadow ? 'rgba(160, 190, 240, 0.2)' : 'rgba(128, 92, 36, 0.34)';
        ctx.lineWidth = 4;
        ctx.setLineDash([6, 6]);
        if (o.type === 'patrolOrb') {
          ctx.beginPath();
          ctx.moveTo(o.x1, o.y1);
          ctx.lineTo(o.x2, o.y2);
          ctx.stroke();
        } else if (o.type === 'orbitOrb') {
          ctx.beginPath();
          ctx.ellipse(o.cx, o.cy, o.rx, o.ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });

      // Scarab patrol tracks
      (lv.lights || []).forEach((l) => {
        if (l.type !== 'scarab' || !l.path || l.path.length < 2) return;
        ctx.save();
        ctx.strokeStyle = isShadow ? 'rgba(218, 176, 98, 0.25)' : 'rgba(145, 96, 28, 0.36)';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(l.path[0].x, l.path[0].y);
        for (let i = 1; i < l.path.length; i++) ctx.lineTo(l.path[i].x, l.path[i].y);
        if (l.closed) ctx.closePath();
        ctx.stroke();
        ctx.restore();
      });
    }

    // =========================================================================
    // LIGHT DRAGGING & SANDBOX EDITING
    // =========================================================================
    _findLightAt(px, py) {
      if (!this.level) return null;
      let best = null;
      let bestDist = 42;
      for (let i = 0; i < this.level.lights.length; i++) {
        const l = this.level.lights[i];
        if (l.type === 'fixed' || l.type === 'scarab') continue;
        const pos = Geom.getLightPos(l);
        const dOrb = Math.hypot(px - pos.x, py - pos.y);
        if (dOrb < bestDist) {
          bestDist = dOrb;
          best = l;
        }
        // Also allow grabbing directly anywhere along the rail!
        if (l.type === 'line') {
          const pr = Geom.projectPointToSegment(px, py, l.x1, l.y1, l.x2, l.y2);
          if (pr.dist < 26 && pr.dist < bestDist) {
            bestDist = pr.dist;
            best = l;
          }
        } else if (l.type === 'arc') {
          const pr = Geom.projectPointToArc(px, py, l.cx, l.cy, l.orbitR, l.a1, l.a2, l.fullCircle);
          if (pr.dist < 26 && pr.dist < bestDist) {
            bestDist = pr.dist;
            best = l;
          }
        }
      }
      return best;
    }

    _tryGrabLight(px, py) {
      const l = this._findLightAt(px, py);
      if (l) {
        this.draggingLight = l;
        this.hasDraggedOnce = true;
        this._dragLightTo(l, px, py);
      }
    }

    _dragLightTo(light, px, py) {
      const oldPos = Geom.getLightPos(light);
      if (light.type === 'free') {
        light.x = Geom.clamp(px, BORDER + 22, WORLD_W - BORDER - 22);
        light.y = Geom.clamp(py, BORDER + 22, WORLD_H - BORDER - 22);
        this.activeDragNorm = light.x / WORLD_W;
      } else if (light.type === 'line') {
        const pr = Geom.projectPointToSegment(px, py, light.x1, light.y1, light.x2, light.y2);
        light.t = pr.t;
        this.activeDragNorm = light.t;
      } else if (light.type === 'arc') {
        const pr = Geom.projectPointToArc(px, py, light.cx, light.cy, light.orbitR, light.a1, light.a2, light.fullCircle);
        light.t = pr.t;
        this.activeDragNorm = light.t;
      }
      const newPos = Geom.getLightPos(light);
      const moved = Math.hypot(newPos.x - oldPos.x, newPos.y - oldPos.y);
      this.activeDragSpeed = Math.min(1, moved / 18);
    }

    _tryGrabSandboxObstacle(px, py) {
      for (let i = this.level.obstacles.length - 1; i >= 0; i--) {
        const o = this.level.obstacles[i];
        const rad = o.type === 'circle' ? o.r : Math.max(o.w, o.h) * 0.55;
        if (Math.hypot(px - o.x, py - o.y) <= rad + 8) {
          this.sandboxDragObj = o;
          return;
        }
      }
    }

    _handleSandboxClick(px, py) {
      const lv = this.level;
      if (!lv) return;
      const x = Geom.clamp(px, BORDER + 40, WORLD_W - BORDER - 40);
      const y = Geom.clamp(py, BORDER + 40, WORLD_H - BORDER - 40);

      if (this.sandboxTool === 'pillar') {
        lv.obstacles.push({ type: 'circle', x, y, r: 44 });
        this._spawnRipple(x, y, '#d8b572', 44);
      } else if (this.sandboxTool === 'block') {
        lv.obstacles.push({ type: 'pushBlock', x, y, w: 64, h: 64, _vx: 0, _vy: 0 });
        this._spawnRipple(x, y, '#c7dcff', 44);
      } else if (this.sandboxTool === 'sun') {
        lv.lights.push({ id: 'sb_' + Date.now(), type: 'free', x, y, radius: 1450 });
        this._spawnRipple(x, y, '#ffe59c', 55);
      } else if (this.sandboxTool === 'scarab') {
        lv.lights.push({
          id: 'sc_' + Date.now(),
          type: 'scarab',
          path: [
            { x: Geom.clamp(x - 110, 80, WORLD_W - 80), y: Geom.clamp(y - 70, 80, WORLD_H - 80) },
            { x: Geom.clamp(x + 110, 80, WORLD_W - 80), y: Geom.clamp(y - 70, 80, WORLD_H - 80) },
            { x: Geom.clamp(x + 110, 80, WORLD_W - 80), y: Geom.clamp(y + 70, 80, WORLD_H - 80) },
            { x: Geom.clamp(x - 110, 80, WORLD_W - 80), y: Geom.clamp(y + 70, 80, WORLD_H - 80) }
          ],
          closed: true,
          speed: 115,
          t: 0,
          radius: 460
        });
        this._prerenderFloors(lv, 99);
      } else if (this.sandboxTool === 'erase') {
        // Erase closest obstacle or light (keep at least 1 light if only 1? Allow 0 lights too!)
        for (let i = lv.lights.length - 1; i >= 0; i--) {
          const p = Geom.getLightPos(lv.lights[i]);
          if (Math.hypot(px - p.x, py - p.y) < 36) {
            lv.lights.splice(i, 1);
            this._prerenderFloors(lv, 99);
            return;
          }
        }
        for (let i = lv.obstacles.length - 1; i >= 0; i--) {
          const o = lv.obstacles[i];
          const r = o.r || Math.max(o.w || 40, o.h || 40) * 0.6;
          if (Math.hypot(px - o.x, py - o.y) < r + 10) {
            lv.obstacles.splice(i, 1);
            return;
          }
        }
      }
      this.sound.playLever();
    }

    _tryDash() {
      const p = this.player;
      if (!p.alive || p.enteringPortal || p.dashCooldown > 0) return;
      let dx = 0;
      let dy = 0;
      if (this.keys['w'] || this.keys['arrowup']) dy -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) dy += 1;
      if (this.keys['a'] || this.keys['arrowleft']) dx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) dx += 1;
      const len = Math.hypot(dx, dy);
      if (len > 0.01) {
        p.dashDx = dx / len;
        p.dashDy = dy / len;
      } else {
        const lLen = Math.hypot(p.lookX, p.lookY) || 1;
        p.dashDx = p.lookX / lLen;
        p.dashDy = p.lookY / lLen;
      }
      p.dashTimer = 0.17;
      p.dashCooldown = 0.82;
      p.squash = 0.42;
      this.sound.playDash();
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: -p.dashDx * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
          vy: -p.dashDy * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
          r: 2 + Math.random() * 3,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color: '#a8c6ff'
        });
      }
    }

    // =========================================================================
    // SIMULATION UPDATE
    // =========================================================================
    _update(dt) {
      this.time += dt;
      this.activeDragSpeed *= 0.82;
      this.activeStoneSpeed *= 0.8;
      this.shake *= Math.pow(0.001, dt);

      // Fade curtain
      if (this.fadeTarget > this.fadeAlpha) {
        this.fadeAlpha = Math.min(1, this.fadeAlpha + dt * 2.9);
        if (this.fadeAlpha >= 1 && this.fadeCallback) {
          const cb = this.fadeCallback;
          this.fadeCallback = null;
          cb();
          this.fadeTarget = 0;
        }
      } else if (this.fadeTarget < this.fadeAlpha) {
        this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.4);
      }

      // Banner fade out
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) {
          this.elBanner.classList.remove('visible');
          setTimeout(() => {
            if (this.bannerTimer <= 0) this.elBanner.classList.add('hidden');
          }, 600);
        }
      }

      // Quiet HUD fade
      if (this.hudQuietTimer > 0) {
        this.hudQuietTimer -= dt;
        if (this.hudQuietTimer <= 0) {
          this.elHudLeft.classList.add('quiet');
        }
      }

      // Ambient motes
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < BORDER) m.x = WORLD_W - BORDER;
        if (m.x > WORLD_W - BORDER) m.x = BORDER;
        if (m.y < BORDER) m.y = WORLD_H - BORDER;
        if (m.y > WORLD_H - BORDER) m.y = BORDER;
      }

      if (this.mode === 'title') {
        this._updateTitle(dt);
        this.sound.updateContinuous(0, 0, 0, 0.5, 0);
        return;
      }

      if (this.mode === 'finale') {
        this._updateFinale(dt);
        this.sound.updateContinuous(0, 0, 0, 0.5, 0);
        return;
      }

      if (!this.elModal.classList.contains('hidden') || !this.level) {
        this.sound.updateContinuous(0, 0, 0, 0.5, 0);
        return;
      }

      this._updatePlay(dt);
    }

    _updateTitle(dt) {
      // Sun gently follows mouse (or drifts smoothly in an arc)
      const tx = Geom.clamp(this.mouse.x, 120, WORLD_W - 120);
      const ty = Geom.clamp(this.mouse.y, 90, WORLD_H - 90);
      this.titleSun.x += (tx - this.titleSun.x) * Math.min(1, dt * 4.5);
      this.titleSun.y += (ty - this.titleSun.y) * Math.min(1, dt * 4.5);

      // Little creature shyly hides behind the central pillar (550, 340, r=54) away from the sun!
      const ang = Math.atan2(340 - this.titleSun.y, 550 - this.titleSun.x);
      const targetX = 550 + Math.cos(ang) * 92;
      const targetY = 340 + Math.sin(ang) * 92;
      this.titleCreature.x += (targetX - this.titleCreature.x) * Math.min(1, dt * 5.0);
      this.titleCreature.y += (targetY - this.titleCreature.y) * Math.min(1, dt * 5.0);
      this.titleCreature.blink -= dt;
      if (this.titleCreature.blink < -0.14) this.titleCreature.blink = 2.4 + Math.random() * 2.5;
    }

    _updateFinale(dt) {
      this.finaleTimer += dt;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
    }

    _updatePlay(dt) {
      const lv = this.level;
      this.levelTime += dt;
      if (this.mode === 'playing') this.save.totalTime += dt;

      // Keyboard Q / E sun nudging fallback
      const draggables = lv.lights.filter((l) => l.type === 'line' || l.type === 'arc');
      if (draggables.length > 0 && !this.draggingLight) {
        const active = draggables[this.selectedLightIdx % draggables.length];
        let dir = 0;
        if (this.keys['q']) dir -= 1;
        if (this.keys['e']) dir += 1;
        if (dir !== 0) {
          this.hasDraggedOnce = true;
          const speed = active.fullCircle ? 0.34 : 0.45;
          active.t = active.fullCircle
            ? ((active.t + dir * speed * dt) % 1 + 1) % 1
            : Geom.clamp(active.t + dir * speed * dt, 0, 1);
          this.activeDragSpeed = 0.65;
          this.activeDragNorm = active.t;
        }
      }

      // Hover cursor check
      if (!this.draggingLight) {
        this.hoverLight = this._findLightAt(this.mouse.x, this.mouse.y);
      }
      if (this.draggingLight) {
        this.canvas.style.cursor = 'grabbing';
      } else if (this.hoverLight) {
        this.canvas.style.cursor = 'grab';
      } else if (this.mode === 'sandbox' && this.sandboxTool !== 'move') {
        this.canvas.style.cursor = 'crosshair';
      } else {
        this.canvas.style.cursor = 'default';
      }

      // Update scarab lights
      for (let i = 0; i < lv.lights.length; i++) {
        const l = lv.lights[i];
        if (l.type === 'scarab') {
          const st = Geom.getScarabState(l);
          const total = st.totalLen || 1;
          l.t = (l.t + (l.speed * dt) / total) % 1;
        }
      }

      // Update rotating shutter wheels
      for (let i = 0; i < lv.obstacles.length; i++) {
        const o = lv.obstacles[i];
        if (o.type === 'wheel') {
          o._angle += (o.speed || 0.4) * (o._dir || 1) * dt;
        }
      }

      // Compute current obstacle shapes for physics & raycasting
      const shapes = Geom.getObstacleShapes(lv.obstacles, this.levelTime);

      // Update Switches (Moon-Eyes & Sun-Crystals)
      const switchState = {};
      for (let i = 0; i < lv.switches.length; i++) {
        const sw = lv.switches[i];
        const exp = Geom.getExposureAt(sw.x, sw.y, lv.lights, shapes);
        const nowActive = sw.kind === 'moon' ? exp < 0.05 : exp >= 0.05;
        if (nowActive !== sw._active) {
          sw._active = nowActive;
          if (sw.kind === 'moon') this.sound.playMoonEye(nowActive);
          else this.sound.playSunCrystal(nowActive);
          if (nowActive) {
            this._spawnRipple(sw.x, sw.y, sw.kind === 'moon' ? '#b8d4ff' : '#ffd87a', 46);
          }
        }
        sw._anim += ((sw._active ? 1 : 0) - sw._anim) * Math.min(1, dt * 8);
        switchState[sw.id] = sw._active;
      }

      // Update Gates
      for (let i = 0; i < lv.gates.length; i++) {
        const g = lv.gates[i];
        const allMet = (g.requires || []).every((id) => !!switchState[id]);
        if (allMet) {
          g._grace = g.grace || 0.45;
          if (!g._open) {
            g._open = true;
            this.sound.playGate(true);
            this._spawnRipple(g.x, g.y, '#e8d7a4', 52);
          }
        } else if (g._open) {
          g._grace -= dt;
          if (g._grace <= 0) {
            g._open = false;
            this.sound.playGate(false);
          }
        }
        g._openFrac += ((g._open ? 1 : 0) - g._openFrac) * Math.min(1, dt * 7.5);
      }

      // Update Player
      this._updatePlayer(dt, lv, shapes);

      // Update Pushable Block damping & collisions
      for (let i = 0; i < lv.obstacles.length; i++) {
        const o = lv.obstacles[i];
        if (o.type === 'pushBlock') {
          o._vx *= Math.pow(0.0005, dt);
          o._vy *= Math.pow(0.0005, dt);
        }
      }

      // Update particles, afterimages, ripples
      this._updateFx(dt);

      // Update continuous procedural audio
      const p = this.player;
      this.sound.updateContinuous(
        p.alive && !p.enteringPortal ? p.exposure : 0,
        p.alive && !p.enteringPortal ? p.burn : 0,
        this.activeDragSpeed,
        this.activeDragNorm,
        this.activeStoneSpeed
      );
    }

    _updatePlayer(dt, lv, shapes) {
      const p = this.player;

      // Portal victory pull-in
      if (p.enteringPortal) {
        this.winTimer += dt;
        const portal = lv.portal;
        p.x += (portal.x - p.x) * Math.min(1, dt * 9);
        p.y += (portal.y - p.y) * Math.min(1, dt * 9);
        p.exposure = 0;
        p.burn = Math.max(0, p.burn - dt * 3);
        this._updateTendrils(p, dt);
        if (this.winTimer > 0.72 && !p.finishedTriggered) {
          p.finishedTriggered = true;
          this._finishLevel();
        }
        return;
      }

      // Respawn countdown after burning out
      if (!p.alive) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          this.player = this._createPlayer(lv.spawn.x, lv.spawn.y);
          this.sound.playRespawn();
          this._spawnRipple(lv.spawn.x, lv.spawn.y, '#b9d4ff', 44);
        }
        return;
      }

      // Movement input
      let ix = 0;
      let iy = 0;
      if (this.keys['w'] || this.keys['arrowup']) iy -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) iy += 1;
      if (this.keys['a'] || this.keys['arrowleft']) ix -= 1;
      if (this.keys['d'] || this.keys['arrowright']) ix += 1;

      const ilen = Math.hypot(ix, iy);
      if (ilen > 0.01) {
        ix /= ilen;
        iy /= ilen;
        this.hasMovedOnce = true;
        p.lookX += (ix - p.lookX) * Math.min(1, dt * 14);
        p.lookY += (iy - p.lookY) * Math.min(1, dt * 14);
      }

      // Dash cooldown & timer
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        const dashSpeed = 540;
        p.vx = p.dashDx * dashSpeed;
        p.vy = p.dashDy * dashSpeed;
        this.afterimages.push({ x: p.x, y: p.y, r: p.r, alpha: 0.52 });
      } else {
        const moveSpeed = 220;
        const tvx = ix * moveSpeed;
        const tvy = iy * moveSpeed;
        const accel = ilen > 0.01 ? 16 : 14;
        p.vx += (tvx - p.vx) * Math.min(1, dt * accel);
        p.vy += (tvy - p.vy) * Math.min(1, dt * accel);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Collide with walls & obstacles (and push blocks!)
      this._resolvePlayerCollisions(p, lv, shapes, dt);

      // Recompute shapes after any pushBlock moved!
      const updatedShapes = Geom.getObstacleShapes(lv.obstacles, this.levelTime);

      // Check mechanical levers
      for (let i = 0; i < lv.levers.length; i++) {
        const lvObj = lv.levers[i];
        if (lvObj._cooldown > 0) lvObj._cooldown -= dt;
        lvObj._anim += (0 - lvObj._anim) * Math.min(1, dt * 6);
        if (Math.hypot(p.x - lvObj.x, p.y - lvObj.y) < p.r + lvObj.r - 4 && lvObj._cooldown <= 0) {
          lvObj._cooldown = 1.0;
          lvObj._anim = 1;
          const wheel = lv.obstacles.find((o) => o.id === lvObj.targetWheelId);
          if (wheel) wheel._dir = -(wheel._dir || 1);
          this.sound.playLever();
          this._spawnRipple(lvObj.x, lvObj.y, '#f5d897', 42);
        }
      }

      // Check Starlight Pearls
      for (let i = 0; i < lv.pearls.length; i++) {
        const prl = lv.pearls[i];
        prl._anim += dt * 2.4;
        if (!prl._collected && Math.hypot(p.x - prl.x, p.y - prl.y) < p.r + 16) {
          prl._collected = true;
          const gotCount = lv.pearls.filter((q) => q._collected).length;
          this.sound.playPearl(gotCount - 1);
          if (this.mode === 'playing') {
            if (!this.save.pearls[this.levelIndex]) this.save.pearls[this.levelIndex] = [];
            this.save.pearls[this.levelIndex][i] = true;
            writeSave(this.save);
          }
          this._updateHud();
          this._spawnRipple(prl.x, prl.y, '#d6e7ff', 48);
          for (let k = 0; k < 18; k++) {
            const a = (k / 18) * Math.PI * 2 + Math.random() * 0.2;
            const spd = 45 + Math.random() * 95;
            this.particles.push({
              x: prl.x,
              y: prl.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              r: 1.8 + Math.random() * 2.4,
              life: 0.45 + Math.random() * 0.35,
              maxLife: 0.8,
              color: '#e0eeff'
            });
          }
        }
      }

      // Check Moon Portal
      if (lv.portal && Math.hypot(p.x - lv.portal.x, p.y - lv.portal.y) < lv.portal.r + p.r * 0.45) {
        p.enteringPortal = true;
        this.winTimer = 0;
        if (lv.portal.isFinale) this.sound.playEclipseFinale();
        else this.sound.playPortalWin();
        this._spawnRipple(lv.portal.x, lv.portal.y, '#d9e9ff', 80);
        for (let k = 0; k < 28; k++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 40 + Math.random() * 140;
          this.particles.push({
            x: lv.portal.x,
            y: lv.portal.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: 2 + Math.random() * 2.5,
            life: 0.55 + Math.random() * 0.45,
            maxLife: 1.0,
            color: k % 2 === 0 ? '#dceaff' : '#f7d894'
          });
        }
        return;
      }

      // Evaluate Light Exposure & Burn!
      const exp = Geom.getPlayerExposure(p.x, p.y, lv.lights, updatedShapes);
      p.exposure = exp;

      if (exp > 0.05) {
        // Dash halves burn accumulation slightly so tight sunlit slits feel super crisp!
        const dashFactor = p.dashTimer > 0 ? 0.55 : 1.0;
        // 1 sun -> burns in ~0.95s; 2 suns -> burns in ~0.48s
        const burnRate = (1.05 * Math.min(2.1, exp)) * dashFactor;
        p.burn = Math.min(1, p.burn + burnRate * dt);
        if (p.burn > 0.14) this.everSinged = true;
        this.shake = Math.max(this.shake, p.burn * 3.5);

        // Sizzling golden embers
        if (Math.random() < 0.65 + p.burn * 0.6) {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 18,
            y: p.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 55,
            vy: -35 - Math.random() * 70,
            r: 1.5 + Math.random() * 2.5,
            life: 0.25 + Math.random() * 0.3,
            maxLife: 0.55,
            color: Math.random() > 0.35 ? '#ffd478' : '#ff8c42'
          });
        }

        if (p.burn >= 1) {
          p.alive = false;
          this.respawnTimer = 0.58;
          this.shake = 7;
          this.sound.playBurnOut();
          this._spawnRipple(p.x, p.y, '#ffbe66', 54);
          for (let k = 0; k < 26; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 40 + Math.random() * 140;
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              r: 2 + Math.random() * 3,
              life: 0.3 + Math.random() * 0.45,
              maxLife: 0.75,
              color: k % 3 === 0 ? '#fff2c9' : '#ff9f43'
            });
          }
          return;
        }
      } else {
        // Rapid cool relief inside shadow!
        p.burn = Math.max(0, p.burn - dt * 1.95);
        if (Math.random() < 0.08) {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 14,
            y: p.y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 16,
            vy: -8 - Math.random() * 16,
            r: 1.2 + Math.random() * 1.4,
            life: 0.5 + Math.random() * 0.4,
            maxLife: 0.9,
            color: 'rgba(182, 212, 255, 0.85)'
          });
        }
      }

      // Expressive blinking & squash decay
      p.squash *= Math.pow(0.002, dt);
      p.blinkTimer -= dt;
      if (p.blinkTimer <= 0) {
        p.blinkOpen = 0;
        if (p.blinkTimer < -0.11) {
          p.blinkOpen = 1;
          p.blinkTimer = 2.5 + Math.random() * 2.8;
        }
      }

      this._updateTendrils(p, dt);
    }

    _resolvePlayerCollisions(p, lv, shapes, dt) {
      // Room border
      p.x = Geom.clamp(p.x, BORDER + p.r, WORLD_W - BORDER - p.r);
      p.y = Geom.clamp(p.y, BORDER + p.r, WORLD_H - BORDER - p.r);

      // Pushable blocks first so player transfers momentum cleanly
      for (let i = 0; i < lv.obstacles.length; i++) {
        const o = lv.obstacles[i];
        if (o.type !== 'pushBlock') continue;
        const push = Geom.resolveCircleOrientedRect(p.x, p.y, p.r, o.x, o.y, o.w, o.h, 0);
        if (push) {
          // Move block slightly in opposite direction of push-out!
          const pushMag = Math.hypot(push.dx, push.dy);
          if (pushMag > 0.01) {
            const nx = -push.dx / pushMag;
            const ny = -push.dy / pushMag;
            const pushStep = Math.min(pushMag * 0.62, 130 * dt);
            const oldX = o.x;
            const oldY = o.y;
            o.x += nx * pushStep;
            o.y += ny * pushStep;
            this._resolveBlockCollisions(o, lv, shapes);
            const moved = Math.hypot(o.x - oldX, o.y - oldY);
            if (moved > 0.08) {
              this.hasPushedOnce = true;
              this.activeStoneSpeed = Math.max(this.activeStoneSpeed, moved / Math.max(dt, 0.008));
            }
          }
          // Re-resolve player cleanly outside block
          const push2 = Geom.resolveCircleOrientedRect(p.x, p.y, p.r, o.x, o.y, o.w, o.h, 0);
          if (push2) {
            p.x += push2.dx;
            p.y += push2.dy;
          }
        }
      }

      // All static, moving, and wheel shapes
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (s.ref && s.ref.type === 'pushBlock') continue;
        if (s.kind === 'circle') {
          const dx = p.x - s.x;
          const dy = p.y - s.y;
          const d = Math.hypot(dx, dy);
          const minD = p.r + s.r;
          if (d < minD) {
            const nx = d > 1e-4 ? dx / d : 1;
            const ny = d > 1e-4 ? dy / d : 0;
            p.x = s.x + nx * minD;
            p.y = s.y + ny * minD;
          }
        } else if (s.kind === 'poly') {
          const push = Geom.resolveCircleOrientedRect(p.x, p.y, p.r, s.cx, s.cy, s.w, s.h, s.angle);
          if (push) {
            p.x += push.dx;
            p.y += push.dy;
          }
        }
      }

      // Closed gates
      for (let i = 0; i < lv.gates.length; i++) {
        const g = lv.gates[i];
        if (g._openFrac > 0.65) continue;
        const push = Geom.resolveCircleOrientedRect(p.x, p.y, p.r, g.x, g.y, g.w, g.h, g.angle || 0);
        if (push) {
          p.x += push.dx;
          p.y += push.dy;
        }
      }

      // Final border clamp
      p.x = Geom.clamp(p.x, BORDER + p.r, WORLD_W - BORDER - p.r);
      p.y = Geom.clamp(p.y, BORDER + p.r, WORLD_H - BORDER - p.r);
    }

    _resolveBlockCollisions(blk, lv, shapes) {
      const hw = blk.w * 0.5;
      const hh = blk.h * 0.5;
      blk.x = Geom.clamp(blk.x, BORDER + hw + 2, WORLD_W - BORDER - hw - 2);
      blk.y = Geom.clamp(blk.y, BORDER + hh + 2, WORLD_H - BORDER - hh - 2);

      // Keep away from fixed lights so blocks don't swallow the sun
      for (let i = 0; i < lv.lights.length; i++) {
        const l = lv.lights[i];
        if (l.type === 'scarab') continue;
        const lp = Geom.getLightPos(l);
        const push = Geom.resolveCircleOrientedRect(lp.x, lp.y, 26, blk.x, blk.y, blk.w, blk.h, 0);
        if (push) {
          blk.x -= push.dx;
          blk.y -= push.dy;
        }
      }

      // Keep clear of other obstacles
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (s.ref === blk) continue;
        if (s.kind === 'circle') {
          const push = Geom.resolveCircleOrientedRect(s.x, s.y, s.r + 2, blk.x, blk.y, blk.w, blk.h, 0);
          if (push) {
            blk.x -= push.dx;
            blk.y -= push.dy;
          }
        } else if (s.kind === 'poly') {
          // AABB separation for non-rotated rects & blocks
          const dx = blk.x - s.cx;
          const dy = blk.y - s.cy;
          const ox = hw + s.w * 0.5 - Math.abs(dx);
          const oy = hh + s.h * 0.5 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox < oy) blk.x += dx >= 0 ? ox : -ox;
            else blk.y += dy >= 0 ? oy : -oy;
          }
        }
      }

      // Closed gates block pushBlocks too
      for (let i = 0; i < lv.gates.length; i++) {
        const g = lv.gates[i];
        if (g._openFrac > 0.65) continue;
        const dx = blk.x - g.x;
        const dy = blk.y - g.y;
        const ox = hw + g.w * 0.5 - Math.abs(dx);
        const oy = hh + g.h * 0.5 - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) blk.x += dx >= 0 ? ox : -ox;
          else blk.y += dy >= 0 ? oy : -oy;
        }
      }

      blk.x = Geom.clamp(blk.x, BORDER + hw + 2, WORLD_W - BORDER - hw - 2);
      blk.y = Geom.clamp(blk.y, BORDER + hh + 2, WORLD_H - BORDER - hh - 2);
    }

    _updateTendrils(p, dt) {
      for (let t = 0; t < p.tendrils.length; t++) {
        const pts = p.tendrils[t];
        const baseAngle = (t / p.tendrils.length) * Math.PI * 2 + this.time * 0.9;
        pts[0].x = p.x + Math.cos(baseAngle) * 5;
        pts[0].y = p.y + Math.sin(baseAngle) * 5;
        for (let j = 1; j < pts.length; j++) {
          const prev = pts[j - 1];
          const cur = pts[j];
          // Gentle floating drift
          cur.x += Math.cos(this.time * 2.4 + t * 1.7 + j * 0.6) * 14 * dt;
          cur.y += Math.sin(this.time * 2.1 + t * 1.3 + j * 0.5) * 14 * dt;
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const segLen = 4.2;
          if (d > segLen) {
            cur.x = prev.x + (dx / d) * segLen;
            cur.y = prev.y + (dy / d) * segLen;
          }
        }
      }
    }

    _updateFx(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.25, dt);
        pt.vy *= Math.pow(0.25, dt);
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.alpha -= dt * 2.4;
        if (a.alpha <= 0) this.afterimages.splice(i, 1);
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 6.5);
        rp.alpha -= dt * 1.65;
        if (rp.alpha <= 0) this.ripples.splice(i, 1);
      }
    }

    _spawnRipple(x, y, color, maxR) {
      this.ripples.push({ x, y, r: 8, maxR: maxR || 50, color, alpha: 0.9 });
    }

    _finishLevel() {
      this.save.cleared[this.levelIndex] = true;
      if (!this.everSinged) this.save.unsinged[this.levelIndex] = true;
      if (this.levelIndex + 1 < LEVELS.length) {
        this.save.unlocked = Math.max(this.save.unlocked, this.levelIndex + 2);
        writeSave(this.save);
        this._transitionTo(() => {
          this._loadLevel(this.levelIndex + 1, true);
        });
      } else {
        // Completed Chapter XII — Unlock Sandbox & Launch Eclipse Finale!
        this.save.sandboxUnlocked = true;
        writeSave(this.save);
        this._transitionTo(() => {
          this._startFinale();
        });
      }
    }

    _startFinale() {
      this.mode = 'finale';
      this.finaleTimer = 0;
      this.elHud.classList.add('hidden');
      this.elSandboxBar.classList.add('hidden');
      this.finaleStars = [];
      for (let i = 0; i < 160; i++) {
        this.finaleStars.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          r: 0.7 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 2.4
        });
      }
    }

    // =========================================================================
    // REAL-TIME 2D RAYCAST SHADOW COMPOSITOR
    // =========================================================================
    _computeLightMap(lights, shapes) {
      const accum = this.lightAccum.ctx;
      accum.clearRect(0, 0, WORLD_W, WORLD_H);
      const single = this.singleLight.ctx;

      // In multi-sun rooms, each sun contributes partial luminance so 1-sun vs 2-sun vs 0-sun is crystal-clear!
      const activeLights = lights.filter((l) => !l.disabled);
      const perLightAlpha = activeLights.length >= 2 ? 0.64 : 1.0;

      for (let i = 0; i < activeLights.length; i++) {
        const l = activeLights[i];
        const pos = Geom.getLightPos(l);
        const rad = l.radius || 1450;

        single.globalCompositeOperation = 'source-over';
        single.clearRect(0, 0, WORLD_W, WORLD_H);

        // Radial light mask
        const grad = single.createRadialGradient(pos.x, pos.y, 10, pos.x, pos.y, rad);
        if (rad < 800) {
          // Local scarab lantern with crisp outer rim
          grad.addColorStop(0, `rgba(255, 255, 255, ${perLightAlpha})`);
          grad.addColorStop(0.86, `rgba(255, 255, 255, ${perLightAlpha})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 255, 255, ${perLightAlpha})`);
          grad.addColorStop(0.75, `rgba(255, 255, 255, ${perLightAlpha * 0.96})`);
          grad.addColorStop(1, `rgba(255, 255, 255, ${perLightAlpha * 0.85})`);
        }
        single.fillStyle = grad;
        single.fillRect(0, 0, WORLD_W, WORLD_H);

        // Carve exact shadow volumes using destination-out
        single.globalCompositeOperation = 'destination-out';
        single.fillStyle = '#000';

        for (let j = 0; j < shapes.length; j++) {
          const s = shapes[j];
          if (s.kind === 'circle') {
            this._carveCircleShadow(single, pos.x, pos.y, s.x, s.y, s.r);
          } else if (s.kind === 'poly') {
            this._carvePolyShadow(single, pos.x, pos.y, s.verts);
          }
        }

        // Accumulate light onto lightAccumCanvas additively
        accum.globalCompositeOperation = 'lighter';
        accum.drawImage(this.singleLight.canvas, 0, 0);
      }
      accum.globalCompositeOperation = 'source-over';
    }

    _carveCircleShadow(ctx, lx, ly, cx, cy, r) {
      const dx = cx - lx;
      const dy = cy - ly;
      const d = Math.hypot(dx, dy);
      if (d <= r + 0.5) {
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        return;
      }
      const theta = Math.atan2(dy, dx);
      const alpha = Math.asin(Geom.clamp(r / d, -1, 1));
      const tLen = Math.sqrt(Math.max(0, d * d - r * r));
      const far = 3000;

      const a1 = theta + alpha;
      const a2 = theta - alpha;
      const t1x = lx + Math.cos(a1) * tLen;
      const t1y = ly + Math.sin(a1) * tLen;
      const t2x = lx + Math.cos(a2) * tLen;
      const t2y = ly + Math.sin(a2) * tLen;

      ctx.beginPath();
      ctx.moveTo(t1x, t1y);
      // Multi-point far arc ensures zero pinching even when light is right next to pillar
      const steps = 4;
      for (let k = 0; k <= steps; k++) {
        const ang = a1 + ((a2 - a1) * k) / steps;
        ctx.lineTo(lx + Math.cos(ang) * far, ly + Math.sin(ang) * far);
      }
      ctx.lineTo(t2x, t2y);
      ctx.closePath();
      ctx.fill();
    }

    _carvePolyShadow(ctx, lx, ly, verts) {
      const far = 3000;
      const n = verts.length;

      // Extrude every edge away from light
      for (let i = 0; i < n; i++) {
        const a = verts[i];
        const b = verts[(i + 1) % n];
        const adx = a.x - lx;
        const ady = a.y - ly;
        const alen = Math.hypot(adx, ady) || 1;
        const bdx = b.x - lx;
        const bdy = b.y - ly;
        const blen = Math.hypot(bdx, bdy) || 1;
        const mx = (a.x + b.x) * 0.5 - lx;
        const my = (a.y + b.y) * 0.5 - ly;
        const mlen = Math.hypot(mx, my) || 1;

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + (adx / alen) * far, a.y + (ady / alen) * far);
        ctx.lineTo(lx + (mx / mlen) * far, ly + (my / mlen) * far);
        ctx.lineTo(b.x + (bdx / blen) * far, b.y + (bdy / blen) * far);
        ctx.lineTo(b.x, b.y);
        ctx.closePath();
        ctx.fill();
      }

      // Fill interior too
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(verts[i].x, verts[i].y);
      ctx.closePath();
      ctx.fill();
    }

    _compositeLitWorld(ctx, lights, shapes) {
      this._computeLightMap(lights, shapes);

      // 1. Base twilight shadow floor
      ctx.drawImage(this.shadowFloor.canvas, 0, 0);

      // 2. Mask sunlit travertine floor with accumulated light map
      const mctx = this.litMasked.ctx;
      mctx.globalCompositeOperation = 'source-over';
      mctx.clearRect(0, 0, WORLD_W, WORLD_H);
      mctx.drawImage(this.litFloor.canvas, 0, 0);
      mctx.globalCompositeOperation = 'destination-in';
      mctx.drawImage(this.lightAccum.canvas, 0, 0);
      mctx.globalCompositeOperation = 'source-over';

      ctx.drawImage(this.litMasked.canvas, 0, 0);

      // 3. Subtle warm golden sunlight atmospheric bloom
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.16;
      ctx.drawImage(this.lightAccum.canvas, 0, 0);
      ctx.restore();
    }

    // =========================================================================
    // MAIN RENDER LOOP
    // =========================================================================
    _render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      if (this.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      }

      if (this.mode === 'title') {
        this._renderTitle(ctx);
      } else if (this.mode === 'finale') {
        this._renderFinale(ctx);
      } else if (this.level) {
        this._renderPlay(ctx);
      }

      // Fade transition curtain
      if (this.fadeAlpha > 0.005) {
        ctx.fillStyle = `rgba(7, 9, 16, ${this.fadeAlpha})`;
        ctx.fillRect(-10, -10, WORLD_W + 20, WORLD_H + 20);
      }

      ctx.restore();
    }

    _renderTitle(ctx) {
      const titleLights = [{ id: 'ts', type: 'fixed', x: this.titleSun.x, y: this.titleSun.y, radius: 1450 }];
      const titleObs = [
        { type: 'circle', x: 550, y: 340, r: 54 },
        { type: 'circle', x: 310, y: 470, r: 36 },
        { type: 'circle', x: 790, y: 215, r: 36 }
      ];
      const shapes = Geom.getObstacleShapes(titleObs, this.time);
      this._compositeLitWorld(ctx, titleLights, shapes);
      this._drawBorderFrame(ctx);

      // Draw ambient motes
      this._drawAmbientMotes(ctx, titleLights, shapes);

      // Draw timid creature peeking behind central pillar
      const tc = this.titleCreature;
      const lookAng = Math.atan2(this.titleSun.y - tc.y, this.titleSun.x - tc.x);
      this._drawWispRaw(ctx, tc.x, tc.y, 15, Math.cos(lookAng), Math.sin(lookAng), tc.blink > 0 ? 1 : 0, 0, 0, []);

      // Draw title pillars with rim lighting
      this._drawObstacles(ctx, titleObs, shapes, titleLights);

      // Draw warm cursor sun
      this._drawSunOrb(ctx, this.titleSun.x, this.titleSun.y, false, false, false);

      // Elegant minimal title overlay
      ctx.save();
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(6, 8, 16, 0.85)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#faf3e3';
      ctx.font = '500 66px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
      ctx.fillText('U M B R A', WORLD_W * 0.5, 168);

      // Fine brass rule
      const ruleGrad = ctx.createLinearGradient(WORLD_W * 0.5 - 120, 0, WORLD_W * 0.5 + 120, 0);
      ruleGrad.addColorStop(0, 'rgba(216, 181, 114, 0)');
      ruleGrad.addColorStop(0.5, 'rgba(245, 216, 151, 0.85)');
      ruleGrad.addColorStop(1, 'rgba(216, 181, 114, 0)');
      ctx.strokeStyle = ruleGrad;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(WORLD_W * 0.5 - 125, 190);
      ctx.lineTo(WORLD_W * 0.5 + 125, 190);
      ctx.stroke();

      // Pulsing prompt
      const pulse = 0.52 + 0.42 * Math.sin(this.time * 2.4);
      ctx.shadowBlur = 14;
      ctx.fillStyle = `rgba(246, 238, 220, ${pulse})`;
      ctx.font = 'italic 18px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
      ctx.fillText('click anywhere to awaken', WORLD_W * 0.5, WORLD_H - 72);
      ctx.restore();
    }

    _renderPlay(ctx) {
      const lv = this.level;
      const shapes = Geom.getObstacleShapes(lv.obstacles, this.levelTime);

      // 1. Real-time raycast shadow + sunlit world composite
      this._compositeLitWorld(ctx, lv.lights, shapes);

      // 2. Decorative carved sanctuary border frame
      this._drawBorderFrame(ctx);

      // 3. Switch-to-gate inlaid circuit wires
      this._drawCircuitWires(ctx, lv);

      // 4. Draggable brass sun rails (drawn on floor)
      this._drawLightRails(ctx, lv.lights);

      // 5. Floor interactive elements: Switches, Levers, Portal, Pearls
      this._drawSwitches(ctx, lv.switches);
      this._drawLevers(ctx, lv.levers);
      if (lv.portal) this._drawPortal(ctx, lv.portal);
      this._drawPearls(ctx, lv.pearls);

      // 6. Subtle wordless diegetic cues (only before discovered!)
      this._drawDiegeticHints(ctx, lv);

      // 7. Ambient dust & fireflies
      this._drawAmbientMotes(ctx, lv.lights, shapes);

      // 8. Ripples & Dash afterimages
      this._drawRipples(ctx);
      this._drawAfterimages(ctx);

      // 9. Player Wisp
      if (this.player.alive) {
        this._drawPlayer(ctx, this.player);
      }

      // 10. Sculptural 2.5D obstacles & gates ON TOP of lighting
      this._drawGates(ctx, lv.gates);
      this._drawObstacles(ctx, lv.obstacles, shapes, lv.lights);

      // 11. Luminous Suns & Scarabs ON TOP
      this._drawLights(ctx, lv.lights);

      // 12. Embers & Starlight particles
      this._drawParticles(ctx);
    }

    _renderFinale(ctx) {
      const t = this.finaleTimer;
      // Deep nocturnal cosmos
      const bg = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.44, 20, WORLD_W * 0.5, WORLD_H * 0.44, 680);
      bg.addColorStop(0, '#161e3c');
      bg.addColorStop(0.55, '#0b0f21');
      bg.addColorStop(1, '#04060d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Twinkling stars
      this.finaleStars.forEach((st) => {
        const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
        ctx.fillStyle = `rgba(218, 232, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Dramatic Eclipse animation at (550, 255)
      const ex = WORLD_W * 0.5;
      const ey = 250;
      const merge = Geom.clamp(t / 2.2, 0, 1);
      const ease = 1 - Math.pow(1 - merge, 3);

      // Golden corona blooming behind moon
      const coronaR = 78 + 38 * ease + Math.sin(t * 2.2) * 4;
      const cg = ctx.createRadialGradient(ex, ey, 48, ex, ey, coronaR + 55);
      cg.addColorStop(0, `rgba(255, 224, 148, ${0.75 * ease})`);
      cg.addColorStop(0.42, `rgba(240, 186, 98, ${0.32 * ease})`);
      cg.addColorStop(1, 'rgba(240, 186, 98, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(ex, ey, coronaR + 55, 0, Math.PI * 2);
      ctx.fill();

      // Twin suns gliding inward into eclipse
      const spread = (1 - ease) * 240;
      if (spread > 2) {
        this._drawSunOrb(ctx, ex - spread, ey, false, false, false);
        this._drawSunOrb(ctx, ex + spread, ey, false, false, false);
      }

      // Velvet eclipsing moon disk + diamond ring glint
      ctx.fillStyle = '#090d1b';
      ctx.beginPath();
      ctx.arc(ex, ey, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 232, 172, ${0.9 * ease})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Little wisp peacefully floating at center of eclipse moon
      const lookX = Math.cos(t * 0.7) * 0.4;
      const lookY = Math.sin(t * 0.9) * 0.3;
      this._drawWispRaw(ctx, ex, ey + Math.sin(t * 2) * 3, 15, lookX, lookY, 1, 0, 0, []);

      // Constellation arc of all collected Pearls!
      let totalPearls = 0;
      let gotPearls = 0;
      let unsingedCount = 0;
      const pearlSlots = [];
      LEVELS.forEach((lv, i) => {
        if (this.save.unsinged[i]) unsingedCount++;
        const saved = this.save.pearls[i] || [];
        lv.pearls.forEach((_, j) => {
          totalPearls++;
          const got = !!saved[j];
          if (got) gotPearls++;
          pearlSlots.push(got);
        });
      });

      const arcAlpha = Geom.clamp((t - 0.9) / 1.2, 0, 1);
      if (arcAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = arcAlpha;
        const arcR = 132;
        const startA = -Math.PI * 0.85;
        const endA = -Math.PI * 0.15;
        pearlSlots.forEach((got, idx) => {
          const f = pearlSlots.length > 1 ? idx / (pearlSlots.length - 1) : 0.5;
          const a = startA + (endA - startA) * f;
          const px = ex + Math.cos(a) * arcR;
          const py = ey + Math.sin(a) * arcR;
          ctx.fillStyle = got ? '#e2efff' : 'rgba(180, 200, 235, 0.2)';
          ctx.beginPath();
          ctx.arc(px, py, got ? 3.5 : 2.0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // Typography & buttons
      const textAlpha = Geom.clamp((t - 1.4) / 1.2, 0, 1);
      if (textAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8f0dc';
        ctx.font = '500 40px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
        ctx.fillText('T H E   E C L I P S E', ex, 405);

        ctx.fillStyle = '#c8d9f8';
        ctx.font = 'italic 17px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
        ctx.fillText('Shadow and light rest in balance.', ex, 440);

        const mins = Math.floor(this.save.totalTime / 60);
        const secs = Math.floor(this.save.totalTime % 60);
        const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
        ctx.fillStyle = 'rgba(235, 224, 198, 0.78)';
        ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText(
          `✦ ${gotPearls} / ${totalPearls} Starlight Pearls    ·    ☾ ${unsingedCount} / ${LEVELS.length} Unsinged    ·    ${timeStr}`,
          ex,
          482
        );

        // Two sleek buttons
        const hoverSb = this.mouse.y > 530 && this.mouse.y < 590 && this.mouse.x > 330 && this.mouse.x < 540;
        const hoverCh = this.mouse.y > 530 && this.mouse.y < 590 && this.mouse.x > 560 && this.mouse.x < 770;
        this.canvas.style.cursor = hoverSb || hoverCh ? 'pointer' : 'default';

        this._drawCanvasPillBtn(ctx, 435, 560, 200, 44, '✦  Orrery Sandbox', hoverSb, '#d6e7ff');
        this._drawCanvasPillBtn(ctx, 665, 560, 200, 44, 'Chambers', hoverCh, '#f5d897');
        ctx.restore();
      }
      this._drawBorderFrame(ctx);
    }

    _drawCanvasPillBtn(ctx, cx, cy, w, h, label, hover, accent) {
      const r = h * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, r);
      ctx.fillStyle = hover ? 'rgba(216, 181, 114, 0.22)' : 'rgba(18, 24, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = hover ? accent : 'rgba(216, 181, 114, 0.42)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = hover ? '#ffffff' : accent;
      ctx.font = '15px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + 1);
      ctx.restore();
    }

    // =========================================================================
    // WORLD OBJECT RENDERERS
    // =========================================================================
    _drawBorderFrame(ctx) {
      ctx.save();
      // Carved dark stone outer border
      ctx.fillStyle = '#141826';
      ctx.fillRect(0, 0, WORLD_W, BORDER);
      ctx.fillRect(0, WORLD_H - BORDER, WORLD_W, BORDER);
      ctx.fillRect(0, 0, BORDER, WORLD_H);
      ctx.fillRect(WORLD_W - BORDER, 0, BORDER, WORLD_H);

      // Inner brass trim lines
      ctx.strokeStyle = 'rgba(216, 181, 114, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(BORDER + 0.5, BORDER + 0.5, WORLD_W - BORDER * 2 - 1, WORLD_H - BORDER * 2 - 1);

      ctx.strokeStyle = 'rgba(216, 181, 114, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(BORDER - 7, BORDER - 7, WORLD_W - (BORDER - 7) * 2, WORLD_H - (BORDER - 7) * 2);

      // Corner brass medallions
      const corners = [
        [BORDER, BORDER],
        [WORLD_W - BORDER, BORDER],
        [BORDER, WORLD_H - BORDER],
        [WORLD_W - BORDER, WORLD_H - BORDER]
      ];
      corners.forEach(([x, y]) => {
        ctx.fillStyle = '#c8a25d';
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawLightRails(ctx, lights) {
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        if (l.type !== 'line' && l.type !== 'arc') continue;
        const active = this.draggingLight === l || this.hoverLight === l;

        ctx.save();
        // Dark groove under rail
        ctx.strokeStyle = 'rgba(18, 14, 10, 0.45)';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        this._traceRail(ctx, l);
        ctx.stroke();

        // Brass track body
        ctx.strokeStyle = active ? '#ffe29c' : 'rgba(208, 168, 92, 0.78)';
        ctx.lineWidth = active ? 4.5 : 3.5;
        this._traceRail(ctx, l);
        ctx.stroke();

        // End caps for non-closed rails
        if (l.type === 'line') {
          [
            [l.x1, l.y1],
            [l.x2, l.y2]
          ].forEach(([ex, ey]) => {
            ctx.fillStyle = '#e5c176';
            ctx.beginPath();
            ctx.arc(ex, ey, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#332410';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          });
        } else if (l.type === 'arc' && !l.fullCircle) {
          [l.a1, l.a2].forEach((a) => {
            const ex = l.cx + Math.cos(a) * l.orbitR;
            const ey = l.cy + Math.sin(a) * l.orbitR;
            ctx.fillStyle = '#e5c176';
            ctx.beginPath();
            ctx.arc(ex, ey, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#332410';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          });
        }
        ctx.restore();
      }
    }

    _traceRail(ctx, l) {
      ctx.beginPath();
      if (l.type === 'line') {
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
      } else if (l.type === 'arc') {
        if (l.fullCircle) {
          ctx.arc(l.cx, l.cy, l.orbitR, 0, Math.PI * 2);
        } else {
          ctx.arc(l.cx, l.cy, l.orbitR, l.a1, l.a2, l.a2 < l.a1);
        }
      }
    }

    _drawCircuitWires(ctx, lv) {
      for (let i = 0; i < lv.gates.length; i++) {
        const g = lv.gates[i];
        (g.requires || []).forEach((id) => {
          const sw = lv.switches.find((s) => s.id === id);
          if (!sw) return;
          const isMoon = sw.kind === 'moon';
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(sw.x, sw.y);
          // Graceful architectural right-angle / midpoint curve
          const mx = (sw.x + g.x) * 0.5;
          ctx.quadraticCurveTo(mx, sw.y, g.x, g.y);

          ctx.strokeStyle = sw._active
            ? isMoon
              ? 'rgba(180, 218, 255, 0.85)'
              : 'rgba(255, 215, 110, 0.88)'
            : isMoon
              ? 'rgba(120, 145, 190, 0.28)'
              : 'rgba(165, 130, 68, 0.3)';
          ctx.lineWidth = sw._active ? 3 : 2;
          ctx.setLineDash([7, 6]);
          ctx.lineDashOffset = sw._active ? -this.time * 42 : 0;
          ctx.stroke();
          ctx.restore();
        });
      }
    }

    _drawSwitches(ctx, switches) {
      for (let i = 0; i < switches.length; i++) {
        const sw = switches[i];
        const a = sw._anim;
        ctx.save();
        ctx.translate(sw.x, sw.y);

        if (sw.kind === 'moon') {
          // Silver Moon-Eye (blooms in darkness!)
          if (a > 0.05) {
            const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, sw.r + 22);
            glow.addColorStop(0, `rgba(170, 212, 255, ${0.48 * a})`);
            glow.addColorStop(1, 'rgba(170, 212, 255, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, sw.r + 22, 0, Math.PI * 2);
            ctx.fill();
          }

          // Outer silver bezel
          ctx.fillStyle = a > 0.5 ? '#1c2a4a' : '#2a2824';
          ctx.beginPath();
          ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = a > 0.3 ? '#cde4ff' : 'rgba(145, 155, 175, 0.65)';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // Opening Eye / Crescent
          const lidH = 2 + a * 9.5;
          ctx.beginPath();
          ctx.moveTo(-13, 0);
          ctx.quadraticCurveTo(0, -lidH, 13, 0);
          ctx.quadraticCurveTo(0, lidH, -13, 0);
          ctx.fillStyle = a > 0.2 ? '#e3f0ff' : 'rgba(160, 170, 195, 0.35)';
          ctx.fill();

          if (a > 0.25) {
            // Crescent pupil
            ctx.fillStyle = '#182b52';
            ctx.beginPath();
            ctx.arc(0, 0, 5.2 * a, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e8f3ff';
            ctx.beginPath();
            ctx.arc(2.2 * a, -1.2 * a, 3.8 * a, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Gold Sun-Crystal (charges in golden light!)
          if (a > 0.05) {
            const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, sw.r + 24);
            glow.addColorStop(0, `rgba(255, 214, 102, ${0.58 * a})`);
            glow.addColorStop(1, 'rgba(255, 214, 102, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, sw.r + 24, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = a > 0.5 ? '#4a3512' : '#1b1d2b';
          ctx.beginPath();
          ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = a > 0.3 ? '#ffe085' : 'rgba(182, 148, 86, 0.55)';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // Rotating golden diamond crystal
          ctx.rotate(this.time * (0.3 + a * 1.4));
          const sz = 11 + a * 3;
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.72, 0);
          ctx.lineTo(0, sz);
          ctx.lineTo(-sz * 0.72, 0);
          ctx.closePath();
          ctx.fillStyle = a > 0.3 ? '#ffebad' : 'rgba(185, 146, 78, 0.42)';
          ctx.fill();
          ctx.strokeStyle = a > 0.3 ? '#fff7da' : 'rgba(210, 170, 95, 0.55)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawLevers(ctx, levers) {
      for (let i = 0; i < levers.length; i++) {
        const lv = levers[i];
        ctx.save();
        ctx.translate(lv.x, lv.y);
        ctx.fillStyle = '#2c251c';
        ctx.beginPath();
        ctx.arc(0, 0, lv.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lv._anim > 0.1 ? '#fff0bd' : '#d8b572';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Twin curved reverse arrows
        ctx.strokeStyle = '#f5d897';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 9, -0.4, Math.PI - 0.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 9, Math.PI - 0.4, Math.PI * 2 - 0.6);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawGates(ctx, gates) {
      for (let i = 0; i < gates.length; i++) {
        const g = gates[i];
        const open = g._openFrac;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.angle || 0);

        const isVertical = g.h > g.w;
        const span = isVertical ? g.h : g.w;
        const thick = isVertical ? g.w : g.h;
        const halfOpen = span * 0.48 * open;

        // Draw two retracting lattice leaves (transparent to light!)
        for (const side of [-1, 1]) {
          const leafLen = Math.max(0, span * 0.5 - halfOpen);
          if (leafLen < 2) continue;
          ctx.save();
          if (isVertical) {
            const y0 = side < 0 ? -span * 0.5 : span * 0.5 - leafLen;
            ctx.fillStyle = 'rgba(28, 34, 54, 0.72)';
            ctx.fillRect(-thick * 0.35, y0, thick * 0.7, leafLen);
            ctx.strokeStyle = open > 0.2 ? '#f5e2a8' : '#b89a64';
            ctx.lineWidth = 2;
            ctx.strokeRect(-thick * 0.35, y0, thick * 0.7, leafLen);
            // Energy lattice bars
            ctx.strokeStyle = 'rgba(205, 224, 255, 0.48)';
            ctx.lineWidth = 1.2;
            for (let k = 8; k < leafLen - 4; k += 12) {
              ctx.beginPath();
              ctx.moveTo(-thick * 0.35, y0 + k);
              ctx.lineTo(thick * 0.35, y0 + k);
              ctx.stroke();
            }
          } else {
            const x0 = side < 0 ? -span * 0.5 : span * 0.5 - leafLen;
            ctx.fillStyle = 'rgba(28, 34, 54, 0.72)';
            ctx.fillRect(x0, -thick * 0.35, leafLen, thick * 0.7);
            ctx.strokeStyle = open > 0.2 ? '#f5e2a8' : '#b89a64';
            ctx.lineWidth = 2;
            ctx.strokeRect(x0, -thick * 0.35, leafLen, thick * 0.7);
            ctx.strokeStyle = 'rgba(205, 224, 255, 0.48)';
            ctx.lineWidth = 1.2;
            for (let k = 8; k < leafLen - 4; k += 12) {
              ctx.beginPath();
              ctx.moveTo(x0 + k, -thick * 0.35);
              ctx.lineTo(x0 + k, thick * 0.35);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        ctx.restore();
      }
    }

    _drawPortal(ctx, portal) {
      ctx.save();
      ctx.translate(portal.x, portal.y);

      const pulse = 0.85 + 0.15 * Math.sin(this.time * 2.8);
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, portal.r * 2.3);
      glow.addColorStop(0, 'rgba(215, 235, 255, 0.75)');
      glow.addColorStop(0.42, 'rgba(135, 180, 255, 0.32)');
      glow.addColorStop(1, 'rgba(135, 180, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, portal.r * 2.3 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rotating celestial ring
      ctx.save();
      ctx.rotate(this.time * 0.85);
      ctx.strokeStyle = portal.isFinale ? 'rgba(248, 218, 146, 0.88)' : 'rgba(205, 225, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, portal.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Inner dark velvet well
      ctx.fillStyle = '#0d1428';
      ctx.beginPath();
      ctx.arc(0, 0, portal.r - 5, 0, Math.PI * 2);
      ctx.fill();

      // Luminous crescent moon emblem inside
      ctx.fillStyle = portal.isFinale ? '#fce29f' : '#e6f1ff';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d1428';
      ctx.beginPath();
      ctx.arc(4.8, -2.5, 9.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawPearls(ctx, pearls) {
      for (let i = 0; i < pearls.length; i++) {
        const prl = pearls[i];
        if (prl._collected) continue;
        const bob = Math.sin(prl._anim) * 3.5;
        ctx.save();
        ctx.translate(prl.x, prl.y + bob);

        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
        glow.addColorStop(0, 'rgba(220, 238, 255, 0.78)');
        glow.addColorStop(1, 'rgba(155, 195, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();

        // Four-pointed starlight pearl
        ctx.rotate(Math.sin(prl._anim * 0.5) * 0.25);
        ctx.fillStyle = '#eef5ff';
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? 10 : 3.6;
          const a = (k * Math.PI) / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    _drawObstacles(ctx, obstacles, shapes, lights) {
      // Draw static pillars, walls, push blocks, clockwork orbs, shutter wheels with directional rim light
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        const ref = s.ref;
        ctx.save();

        if (s.kind === 'circle') {
          const isOrb = ref.type === 'orbitOrb' || ref.type === 'patrolOrb';
          // Ground ambient contact shadow
          ctx.fillStyle = 'rgba(5, 7, 14, 0.42)';
          ctx.beginPath();
          ctx.arc(s.x, s.y + 3, s.r + 3, 0, Math.PI * 2);
          ctx.fill();

          // Body gradient
          const grad = ctx.createRadialGradient(s.x - s.r * 0.25, s.y - s.r * 0.25, s.r * 0.1, s.x, s.y, s.r);
          if (isOrb) {
            grad.addColorStop(0, '#785d32');
            grad.addColorStop(0.65, '#46341c');
            grad.addColorStop(1, '#261b0e');
          } else {
            grad.addColorStop(0, '#373e55');
            grad.addColorStop(0.68, '#232839');
            grad.addColorStop(1, '#141724');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();

          // Carved concentric inner bevel ring
          ctx.strokeStyle = isOrb ? 'rgba(245, 206, 126, 0.45)' : 'rgba(216, 181, 114, 0.24)';
          ctx.lineWidth = isOrb ? 2 : 1.4;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 0.72, 0, Math.PI * 2);
          ctx.stroke();

          if (isOrb) {
            // Clockwork brass spokes
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(this.levelTime * 1.1);
            ctx.strokeStyle = 'rgba(240, 204, 128, 0.45)';
            ctx.lineWidth = 1.6;
            for (let k = 0; k < 4; k++) {
              const a = (k * Math.PI) / 2;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
              ctx.lineTo(Math.cos(a) * (s.r * 0.7), Math.sin(a) * (s.r * 0.7));
              ctx.stroke();
            }
            ctx.fillStyle = '#e5c176';
            ctx.beginPath();
            ctx.arc(0, 0, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Dynamic golden rim highlight facing each active light!
          lights.forEach((l) => {
            const lp = Geom.getLightPos(l);
            const d = Math.hypot(lp.x - s.x, lp.y - s.y);
            if (d > (l.radius || 1450) + s.r) return;
            const ang = Math.atan2(lp.y - s.y, lp.x - s.x);
            ctx.strokeStyle = isOrb ? 'rgba(255, 232, 165, 0.85)' : 'rgba(255, 224, 152, 0.65)';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r - 1.2, ang - 0.95, ang + 0.95);
            ctx.stroke();
          });
        } else if (s.kind === 'poly') {
          const isPush = ref.type === 'pushBlock';
          const isBlade = !!s.isBlade;

          ctx.translate(s.cx, s.cy);
          ctx.rotate(s.angle || 0);

          // Contact shadow
          ctx.fillStyle = 'rgba(5, 7, 14, 0.42)';
          ctx.fillRect(-s.w * 0.5 - 2, -s.h * 0.5 + 2, s.w + 4, s.h + 3);

          // Fill
          if (isPush) {
            const bg = ctx.createLinearGradient(-s.w * 0.5, -s.h * 0.5, s.w * 0.5, s.h * 0.5);
            bg.addColorStop(0, '#2a3352');
            bg.addColorStop(1, '#14192d');
            ctx.fillStyle = bg;
          } else if (isBlade) {
            const bg = ctx.createLinearGradient(-s.w * 0.5, 0, s.w * 0.5, 0);
            bg.addColorStop(0, '#5c4623');
            bg.addColorStop(0.5, '#3b2c16');
            bg.addColorStop(1, '#6a522a');
            ctx.fillStyle = bg;
          } else {
            const bg = ctx.createLinearGradient(-s.w * 0.5, -s.h * 0.5, s.w * 0.5, s.h * 0.5);
            bg.addColorStop(0, '#32384e');
            bg.addColorStop(1, '#1b1f2e');
            ctx.fillStyle = bg;
          }
          ctx.beginPath();
          ctx.roundRect(-s.w * 0.5, -s.h * 0.5, s.w, s.h, isPush ? 7 : 4);
          ctx.fill();

          ctx.strokeStyle = isPush
            ? 'rgba(175, 208, 255, 0.58)'
            : isBlade
              ? 'rgba(245, 208, 128, 0.6)'
              : 'rgba(216, 181, 114, 0.34)';
          ctx.lineWidth = isPush ? 2.2 : 1.5;
          ctx.stroke();

          if (isPush) {
            // Subtle tactile directional glyph etched on top of pushable obsidian block
            ctx.strokeStyle = 'rgba(182, 214, 255, 0.48)';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(-s.w * 0.28, -s.h * 0.28, s.w * 0.56, s.h * 0.56);
            // 4 tiny corner rivets
            const o = s.w * 0.34;
            [
              [-o, -o],
              [o, -o],
              [-o, o],
              [o, o]
            ].forEach(([rx, ry]) => {
              ctx.fillStyle = '#c9e0ff';
              ctx.beginPath();
              ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
              ctx.fill();
            });
          } else if (isBlade) {
            ctx.strokeStyle = 'rgba(245, 216, 151, 0.35)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-s.w * 0.4, 0);
            ctx.lineTo(s.w * 0.4, 0);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Draw central brass ring for shutter wheels
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (o.type !== 'wheel') continue;
        ctx.save();
        ctx.strokeStyle = 'rgba(224, 186, 108, 0.52)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(o.cx, o.cy, o.innerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(224, 186, 108, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(o.cx, o.cy, o.outerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawLights(ctx, lights) {
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        if (l.type === 'scarab') {
          this._drawScarab(ctx, l);
        } else {
          const pos = Geom.getLightPos(l);
          const draggable = l.type === 'line' || l.type === 'arc' || l.type === 'free';
          const hovered = this.hoverLight === l;
          const dragged = this.draggingLight === l;
          this._drawSunOrb(ctx, pos.x, pos.y, draggable, hovered, dragged);
        }
      }
    }

    _drawSunOrb(ctx, x, y, draggable, hovered, dragged) {
      ctx.save();
      ctx.translate(x, y);

      // Warm outer corona
      const coronaR = dragged ? 58 : hovered ? 52 : 44;
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, coronaR);
      g.addColorStop(0, 'rgba(255, 250, 224, 0.98)');
      g.addColorStop(0.35, 'rgba(255, 214, 118, 0.62)');
      g.addColorStop(1, 'rgba(255, 194, 84, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, coronaR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating astrolabe brass ring for draggable suns
      if (draggable) {
        ctx.save();
        ctx.rotate(this.time * (dragged ? 1.8 : 0.65));
        const ringR = dragged ? 25 : hovered ? 23 : 20;
        ctx.strokeStyle = dragged ? '#ffffff' : hovered ? '#fff0bd' : 'rgba(245, 206, 120, 0.85)';
        ctx.lineWidth = dragged ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // 4 tiny astrolabe ticks
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (ringR - 3), Math.sin(a) * (ringR - 3));
          ctx.lineTo(Math.cos(a) * (ringR + 4), Math.sin(a) * (ringR + 4));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Blazing core
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2be54';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    _drawScarab(ctx, light) {
      const st = Geom.getScarabState(light);
      ctx.save();
      ctx.translate(st.x, st.y);

      // Subtle dashed golden boundary showing exact light radius
      ctx.strokeStyle = 'rgba(255, 220, 130, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, light.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Lantern aura
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
      glow.addColorStop(0, 'rgba(255, 246, 205, 0.92)');
      glow.addColorStop(0.5, 'rgba(255, 204, 96, 0.42)');
      glow.addColorStop(1, 'rgba(255, 190, 72, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();

      // Articulated brass scarab body
      ctx.rotate(st.angle);
      const legWag = Math.sin(this.time * 16) * 3;
      ctx.strokeStyle = '#d4a650';
      ctx.lineWidth = 1.8;
      for (const side of [-1, 1]) {
        for (let l = -1; l <= 1; l++) {
          ctx.beginPath();
          ctx.moveTo(l * 6, side * 7);
          ctx.lineTo(l * 8 + legWag * side * (l === 0 ? -1 : 1), side * 15);
          ctx.stroke();
        }
      }

      // Shell
      ctx.fillStyle = '#5c4119';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2ca74';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glowing lantern bulb mounted on its back
      ctx.fillStyle = '#fff9e0';
      ctx.beginPath();
      ctx.arc(-1, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawPlayer(ctx, p) {
      // Eye target: glance curiously toward sun if user is actively dragging a sun!
      let lx = p.lookX;
      let ly = p.lookY;
      if (this.draggingLight) {
        const sp = Geom.getLightPos(this.draggingLight);
        const d = Math.hypot(sp.x - p.x, sp.y - p.y) || 1;
        lx = (sp.x - p.x) / d;
        ly = (sp.y - p.y) / d;
      }

      // Draw diegetic dash-ready orbital motes (2 delicate silver dots)
      if (p.dashCooldown <= 0 && !p.enteringPortal) {
        ctx.save();
        for (let i = 0; i < 2; i++) {
          const a = this.time * 2.5 + i * Math.PI;
          const mx = p.x + Math.cos(a) * (p.r + 7);
          const my = p.y + Math.sin(a) * (p.r + 7);
          ctx.fillStyle = 'rgba(205, 226, 255, 0.55)';
          ctx.beginPath();
          ctx.arc(mx, my, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Diegetic burn/grace ring when exposed to sunlight!
      if (p.burn > 0.02) {
        ctx.save();
        const remain = 1 - p.burn;
        ctx.strokeStyle = p.burn > 0.65 ? '#ff7c43' : '#ffd57a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * remain);
        ctx.stroke();
        ctx.restore();
      }

      const scale = p.enteringPortal ? Math.max(0.1, 1 - this.winTimer * 1.15) : 1;
      this._drawWispRaw(ctx, p.x, p.y, p.r * scale, lx, ly, p.blinkOpen, p.burn, p.exposure, p.tendrils);
    }

    _drawWispRaw(ctx, x, y, r, lookX, lookY, blinkOpen, burn, exposure, tendrils) {
      ctx.save();
      const shiverX = exposure > 0.05 ? (Math.random() - 0.5) * burn * 3.5 : 0;
      const shiverY = exposure > 0.05 ? (Math.random() - 0.5) * burn * 3.5 : 0;
      const cx = x + shiverX;
      const cy = y + shiverY;

      // Flowing ink tendrils
      if (tendrils && tendrils.length) {
        ctx.lineCap = 'round';
        for (let t = 0; t < tendrils.length; t++) {
          const pts = tendrils[t];
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let j = 1; j < pts.length; j++) {
            ctx.lineTo(pts[j].x, pts[j].y);
          }
          ctx.strokeStyle = exposure > 0.05 ? 'rgba(65, 32, 18, 0.55)' : 'rgba(10, 13, 28, 0.72)';
          ctx.lineWidth = 4.2 - t * 0.35;
          ctx.stroke();
        }
      }

      // Soft nocturnal halo
      const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.9);
      if (exposure > 0.05) {
        halo.addColorStop(0, `rgba(255, 165, 68, ${0.42 + burn * 0.4})`);
        halo.addColorStop(1, 'rgba(255, 140, 48, 0)');
      } else {
        halo.addColorStop(0, 'rgba(130, 175, 255, 0.24)');
        halo.addColorStop(1, 'rgba(130, 175, 255, 0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Velvet obsidian body (shrinks subtly as it burns!)
      const bodyR = r * (1 - burn * 0.22) + Math.sin(this.time * 4.5) * 0.5;
      ctx.fillStyle = '#070913';
      ctx.beginPath();
      ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = exposure > 0.05 ? '#ffbe66' : 'rgba(165, 200, 255, 0.45)';
      ctx.lineWidth = exposure > 0.05 ? 1.8 : 1.1;
      ctx.stroke();

      // Expressive luminous eyes
      const ex = cx + lookX * 3.4;
      const ey = cy + lookY * 3.4;
      const perpX = -lookY * 4.2;
      const perpY = lookX * 4.2;
      const eyePositions = [
        [ex + perpX, ey + perpY],
        [ex - perpX, ey - perpY]
      ];

      if (exposure > 0.05 && burn > 0.08) {
        // Wincing > < eyes in sunlight!
        ctx.strokeStyle = '#fff0c2';
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        eyePositions.forEach(([px, py], idx) => {
          const dir = idx === 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(px - 2.2 * dir, py - 2.2);
          ctx.lineTo(px + 1.5 * dir, py);
          ctx.lineTo(px - 2.2 * dir, py + 2.2);
          ctx.stroke();
        });
      } else {
        // Calm bright eyes (blink smoothly)
        ctx.fillStyle = '#edf4ff';
        eyePositions.forEach(([px, py]) => {
          ctx.beginPath();
          ctx.ellipse(px, py, 2.7, Math.max(0.5, 3.1 * blinkOpen), 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.restore();
    }

    _drawDiegeticHints(ctx, lv) {
      if (!lv.hint) return;
      ctx.save();
      if (lv.hint === 'move' && !this.hasMovedOnce) {
        const a = 0.42 + 0.2 * Math.sin(this.time * 2.5);
        const bx = lv.spawn.x;
        const by = lv.spawn.y + 46;
        ctx.strokeStyle = `rgba(210, 228, 255, ${a})`;
        ctx.fillStyle = `rgba(210, 228, 255, ${a})`;
        ctx.lineWidth = 1.2;
        ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const keys = [
          ['W', 0, -24],
          ['A', -24, 0],
          ['S', 0, 0],
          ['D', 24, 0]
        ];
        keys.forEach(([ch, ox, oy]) => {
          ctx.beginPath();
          ctx.roundRect(bx + ox - 9, by + oy - 9, 18, 18, 4);
          ctx.stroke();
          ctx.fillText(ch, bx + ox, by + oy + 0.5);
        });
      } else if (lv.hint === 'drag' && !this.hasDraggedOnce) {
        const sun = lv.lights.find((l) => l.type === 'line' || l.type === 'arc');
        if (sun) {
          const pos = Geom.getLightPos(sun);
          const pulse = (this.time * 0.9) % 1;
          ctx.strokeStyle = `rgba(255, 236, 175, ${(1 - pulse) * 0.85})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 22 + pulse * 36, 0, Math.PI * 2);
          ctx.stroke();

          // Subtle sliding arrow along the rail
          const ax = pos.x + 42 + Math.sin(this.time * 3.5) * 14;
          ctx.strokeStyle = 'rgba(255, 232, 165, 0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ax - 12, pos.y);
          ctx.lineTo(ax + 12, pos.y);
          ctx.lineTo(ax + 6, pos.y - 6);
          ctx.moveTo(ax + 12, pos.y);
          ctx.lineTo(ax + 6, pos.y + 6);
          ctx.stroke();
        }
      } else if (lv.hint === 'push' && !this.hasPushedOnce) {
        const blk = lv.obstacles.find((o) => o.type === 'pushBlock');
        if (blk) {
          const pulse = 0.45 + 0.35 * Math.sin(this.time * 3.2);
          ctx.strokeStyle = `rgba(195, 222, 255, ${pulse})`;
          ctx.lineWidth = 2;
          const ax = blk.x + blk.w * 0.5 + 14 + Math.sin(this.time * 3.2) * 5;
          ctx.beginPath();
          ctx.moveTo(ax - 6, blk.y);
          ctx.lineTo(ax + 6, blk.y);
          ctx.lineTo(ax + 1, blk.y - 5);
          ctx.moveTo(ax + 6, blk.y);
          ctx.lineTo(ax + 1, blk.y + 5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawAmbientMotes(ctx, lights, shapes) {
      ctx.save();
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        const exp = Geom.getExposureAt(m.x, m.y, lights, shapes);
        const tw = 0.45 + 0.55 * Math.sin(this.time * 2.1 + m.phase);
        ctx.fillStyle = exp > 0.05
          ? `rgba(255, 240, 192, ${0.42 * tw})`
          : `rgba(175, 210, 255, ${0.38 * tw})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawRipples(ctx) {
      for (let i = 0; i < this.ripples.length; i++) {
        const rp = this.ripples[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawAfterimages(ctx) {
      for (let i = 0; i < this.afterimages.length; i++) {
        const a = this.afterimages[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, a.alpha * 0.55);
        ctx.fillStyle = '#090d1c';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.save();
        ctx.globalAlpha = Geom.clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // =========================================================================
    // RAF LOOP
    // =========================================================================
    _loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this._update(dt);
      this._render();
      requestAnimationFrame((t) => this._loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.umbraGame = new UmbraGame();
  });
})(typeof window !== 'undefined' ? window : globalThis);
