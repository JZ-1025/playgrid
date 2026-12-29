// PLAYGRID 2.0 — Editorial Poster Game Storefront (Zero external dependencies)
(function (global) {
  'use strict';

  const CATEGORIES = [
    { id: 'action', zh: '动作', en: 'Action' },
    { id: 'puzzle', zh: '解谜', en: 'Puzzle' },
    { id: 'arcade', zh: '街机', en: 'Arcade' },
    { id: 'strategy', zh: '策略', en: 'Strategy' },
    { id: 'chill', zh: '休闲', en: 'Chill' },
    { id: 'experimental', zh: '实验', en: 'Experimental' }
  ];

  const I18N = {
    zh: {
      navDiscover: '精选',
      navBrowse: '全部游戏',
      navLibrary: '收藏',
      navRecent: '最近',
      searchPlaceholder: '搜索游戏…',
      profileTip: '玩家档案与成就',
      profileTitle: '玩家档案与成就',
      randomTip: '随机打开一款游戏',
      sfxTip: '切换界面交互音',
      addGame: '添加或管理游戏',
      featuredPrefix: '精选推荐',
      playNow: '立即游玩',
      favoriteBtn: '收藏',
      favoritedBtn: '已收藏',
      rowEditorsZh: '编辑精选',
      rowEditorsEn: "EDITOR'S CHOICE",
      rowActionZh: '高能动作与街机',
      rowActionEn: 'ACTION & ARCADE',
      rowWorldsZh: '策略与奇思妙想',
      rowWorldsEn: 'STRATEGY & WORLDS',
      seeAll: '查看全部',
      allChip: '全部',
      sectionAll: '全部游戏',
      sectionLibrary: '我的收藏',
      sectionRecent: '最近游玩',
      sectionSearch: '搜索结果',
      sortFeatured: '精选排序',
      sortNewest: '最新上架',
      sortPopular: '最多游玩',
      sortAZ: '名称 A–Z',
      footerNote: '纯静态原创游戏集合 · 即点即玩 · 零广告零依赖',
      manageCatalog: '管理与导入游戏',
      backHome: '返回商店',
      restartGame: '重新加载',
      theaterMode: '宽屏模式',
      fullscreen: '全屏',
      loadingGame: '正在载入…',
      controlsTitle: '操作方式',
      upNext: '继续探索',
      inputPcLong: '键鼠操作',
      inputTouchLong: '键鼠 / 触控可用',
      playedPrefix: '本机游玩',
      playedSuffix: '次',
      studioTitle: '添加与管理游戏',
      tabDrop: '导入单个 HTML',
      tabFolder: '登记目录游戏',
      tabManage: '清单与导出',
      dropTitle: '拖入任意 .html 游戏文件，或点击选择',
      dropSub: '保存在浏览器本地，即刻生成独立商店页面',
      fieldTitle: '游戏名称',
      fieldCategory: '分类',
      fieldAuthor: '作者',
      fieldCover: '自定义封面图（可选）',
      fieldDesc: '一句话简介',
      fieldControls: '按键说明（逗号分隔）',
      fieldPath: '入口路径',
      fieldTags: '标签（逗号分隔）',
      btnImportPlay: '导入并上架',
      btnRegisterGame: '登记到商店',
      folderTip: '适合多文件游戏：将游戏文件夹放进 <code>games/</code> 目录后填写相对路径。',
      manageTip: '导出 <code>catalog.js</code> 替换站点根目录即可部署更新。',
      exportCatalog: '下载 catalog.js',
      copyCatalog: '复制代码',
      emptySearchTitle: '没有找到匹配的游戏',
      emptySearchDesc: '试试换个关键词，或浏览全部游戏。',
      emptyFavTitle: '收藏夹还是空的',
      emptyFavDesc: '点击封面右上角的爱心即可收藏喜欢的游戏。',
      emptyRecentTitle: '暂无游玩记录',
      emptyRecentDesc: '打开任意游戏开始游玩，它会自动出现在这里。',
      browseAllBtn: '浏览全部游戏',
      toastImported: '已上架到商店',
      toastRegistered: '已登记到本地商店',
      toastDeleted: '已移除条目',
      toastCopied: 'catalog.js 已复制到剪贴板',
      toastDownloaded: '已下载 catalog.js',
      toastNoHtml: '请先选择 .html 游戏文件',
      toastSfxOn: '界面交互音已开启',
      toastSfxOff: '界面交互音已静音',
      statExplored: '已探索游戏',
      statSessions: '累计游玩',
      statSaved: '收藏精选',
      statRecords: '跨游戏存档',
      savesHeading: '跨游戏战绩（自动读取本地存档）',
      savesEmpty: '游玩站内游戏后，你获得的星级、最高波次和通关记录会自动汇聚在此。',
      achHeading: '成就徽章',
      serverRequiredNote: '该游戏为 Godot Web 导出，无法通过 file:// 直接加载。请双击文件夹中的 Start PLAYGRID.command 打开 http://localhost:8080 游玩。'
    },
    en: {
      navDiscover: 'Discover',
      navBrowse: 'Browse',
      navLibrary: 'Library',
      navRecent: 'Recent',
      searchPlaceholder: 'Search games…',
      profileTip: 'Player Passport & Achievements',
      profileTitle: 'Player Passport',
      randomTip: 'Open a random game',
      sfxTip: 'Toggle UI Sound',
      addGame: 'Add & Manage Games',
      featuredPrefix: 'FEATURED',
      playNow: 'Play Now',
      favoriteBtn: 'Save',
      favoritedBtn: 'Saved',
      rowEditorsZh: "Editor's Choice",
      rowEditorsEn: 'CURATED TRIO',
      rowActionZh: 'Action & Arcade',
      rowActionEn: 'HIGH OCTANE',
      rowWorldsZh: 'Strategy & Worlds',
      rowWorldsEn: 'CRAFTED MECHANICS',
      seeAll: 'See All',
      allChip: 'All',
      sectionAll: 'All Games',
      sectionLibrary: 'Saved Library',
      sectionRecent: 'Recently Played',
      sectionSearch: 'Search Results',
      sortFeatured: 'Featured',
      sortNewest: 'Newest',
      sortPopular: 'Most Played',
      sortAZ: 'Title A–Z',
      footerNote: 'Static original web arcade · Instant play · Zero ads',
      manageCatalog: 'Manage Catalog',
      backHome: 'Back to Store',
      restartGame: 'Restart',
      theaterMode: 'Wide Stage',
      fullscreen: 'Fullscreen',
      loadingGame: 'Loading…',
      controlsTitle: 'Controls',
      upNext: 'More to Play',
      inputPcLong: 'Keyboard & Mouse',
      inputTouchLong: 'Mouse & Touch Ready',
      playedPrefix: 'Played',
      playedSuffix: '× locally',
      studioTitle: 'Add & Manage Games',
      tabDrop: 'Import Single HTML',
      tabFolder: 'Link Folder Game',
      tabManage: 'Catalog & Export',
      dropTitle: 'Drop any .html game here, or click to browse',
      dropSub: 'Stored locally in your browser with instant playback',
      fieldTitle: 'Game Title',
      fieldCategory: 'Category',
      fieldAuthor: 'Author',
      fieldCover: 'Custom Cover Image (optional)',
      fieldDesc: 'Short Synopsis',
      fieldControls: 'Controls (comma separated)',
      fieldPath: 'Entry Path',
      fieldTags: 'Tags (comma separated)',
      btnImportPlay: 'Import & Publish',
      btnRegisterGame: 'Register Game',
      folderTip: 'Place multi-file games inside <code>games/</code> and enter the relative path below.',
      manageTip: 'Export <code>catalog.js</code> and replace the file in your site root before deploying.',
      exportCatalog: 'Download catalog.js',
      copyCatalog: 'Copy Code',
      emptySearchTitle: 'No matching games',
      emptySearchDesc: 'Try another keyword or browse the full catalog.',
      emptyFavTitle: 'Your library is empty',
      emptyFavDesc: 'Click the heart on any game poster to save it here.',
      emptyRecentTitle: 'No recent sessions',
      emptyRecentDesc: 'Launch any game and it will appear here automatically.',
      browseAllBtn: 'Browse All Games',
      toastImported: 'Game imported to store',
      toastRegistered: 'Game registered locally',
      toastDeleted: 'Entry removed',
      toastCopied: 'catalog.js copied to clipboard',
      toastDownloaded: 'catalog.js downloaded',
      toastNoHtml: 'Please select an .html file first',
      toastSfxOn: 'UI sound enabled',
      toastSfxOff: 'UI sound muted',
      statExplored: 'Games Explored',
      statSessions: 'Sessions',
      statSaved: 'Saved',
      statRecords: 'Save Records',
      savesHeading: 'Cross-Game Save Highlights',
      savesEmpty: 'Stars, waves, and puzzle clears earned inside PLAYGRID games aggregate here automatically.',
      achHeading: 'Achievements',
      serverRequiredNote: 'This Godot Web export cannot load over file://. Double-click Start PLAYGRID.command and open http://localhost:8080 to play.'
    }
  };

  // Minimal 1.6px inline SVG icons (zero emojis in UI chrome)
  const SVG = {
    play: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><polygon points="3.5,2 14,8 3.5,14"/></svg>',
    heart: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M10 16.5s-6.2-3.9-7.3-7.7C2 6.3 3.8 4 6.2 4c1.6 0 2.9.9 3.8 2.2C10.9 4.9 12.2 4 13.8 4 16.2 4 18 6.3 17.3 8.8 16.2 12.6 10 16.5 10 16.5z"/></svg>',
    keyboard: '<svg class="poster-input-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="16" height="10" rx="2"/><path d="M5.5 8.5h.01M8.5 8.5h.01M11.5 8.5h.01M14.5 8.5h.01M6.5 12h7"/></svg>',
    touch: '<svg class="poster-input-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="7.5" r="2.2"/><path d="M10 9.8v6.2M6.5 11.2a5 5 0 1 1 7 0"/></svg>',
    chevronRight: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5L10.5 8 6 12.5"/></svg>',
    check: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>',
    star: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.5l-3.8 2.1.7-4.3-3.1-3 4.3-.6z"/></svg>'
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(str) {
    const s = String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || 'game-' + Math.random().toString(36).slice(2, 7);
  }

  function serializeCatalogJS(entries) {
    const clean = entries.map((g) => ({
      id: g.id,
      title: g.title,
      titleZh: g.titleZh || g.title,
      category: g.category || 'arcade',
      url: g.url,
      size: g.size || '1x1',
      featured: !!g.featured,
      input: g.input || 'pc',
      highlight: g.highlight || '',
      highlightZh: g.highlightZh || g.highlight || '',
      author: g.author || 'PLAYGRID Originals',
      desc: g.desc || '',
      descZh: g.descZh || g.desc || '',
      tags: g.tags || [],
      controls: g.controls || [],
      cover: g.cover || '',
      theme: g.theme || 'cyan',
      pattern: g.pattern || 'orbits',
      requiresServer: !!g.requiresServer,
      addedAt: g.addedAt || new Date().toISOString().slice(0, 10)
    }));
    return [
      '// PLAYGRID — Exported Game Catalog',
      '(function (global) {',
      "  'use strict';",
      '',
      '  global.PLAYGRID_CATALOG = ' + JSON.stringify(clean, null, 2).replace(/\n/g, '\n  ') + ';',
      "})(typeof window !== 'undefined' ? window : globalThis);",
      ''
    ].join('\n');
  }

  global.PLAYGRID_CORE = { CATEGORIES, I18N, escapeHtml, slugify, serializeCatalogJS };
  if (typeof document === 'undefined') return;

  // =========================================================================
  // LOCAL STORAGE & INDEXEDDB BLOB STORE
  // =========================================================================
  const LS_STATE = 'playgrid_state_v1';
  const LS_CUSTOM = 'playgrid_custom_games_v1';
  const IDB_NAME = 'playgrid_blobs_v1';
  const IDB_STORE = 'htmlFiles';

  const BlobStore = {
    _db: null,
    _mem: {},
    open() {
      if (this._db) return Promise.resolve(this._db);
      if (typeof indexedDB === 'undefined') return Promise.resolve(null);
      return new Promise((resolve) => {
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
          };
          req.onsuccess = () => { this._db = req.result; resolve(this._db); };
          req.onerror = () => resolve(null);
        } catch (_) { resolve(null); }
      });
    },
    async put(id, htmlText) {
      this._mem[id] = htmlText;
      const db = await this.open();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(htmlText, id);
          tx.oncomplete = tx.onerror = () => resolve();
        } catch (_) { resolve(); }
      });
    },
    async get(id) {
      if (this._mem[id]) return this._mem[id];
      const db = await this.open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_) { resolve(null); }
      });
    },
    async remove(id) {
      delete this._mem[id];
      const db = await this.open();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).delete(id);
          tx.oncomplete = tx.onerror = () => resolve();
        } catch (_) { resolve(); }
      });
    }
  };

  function readJson(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (_) { return fallback; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  // =========================================================================
  // QUIET CONSOLE UI AUDIO (Unlocks only on real user gesture — zero warnings)
  // =========================================================================
  class ConsoleSFX {
    constructor(enabled) {
      this.enabled = enabled !== false;
      this.ctx = null;
      this.unlocked = false;
      this.lastHover = 0;
      const unlock = () => {
        this.unlocked = true;
        if (this.enabled && !this.ctx) this._init();
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
    _init() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { this.ctx = new AC(); } catch (_) { return null; }
      return this.ctx;
    }
    _ready() {
      if (!this.enabled || !this.unlocked) return null;
      if (!this.ctx) this._init();
      if (!this.ctx || this.ctx.state !== 'running') return null;
      return this.ctx;
    }
    hover() {
      const ctx = this._ready();
      if (!ctx) return;
      const now = Date.now();
      if (now - this.lastHover < 70) return;
      this.lastHover = now;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(480, t);
      o.frequency.exponentialRampToValueAtTime(340, t + 0.02);
      g.gain.setValueAtTime(0.014, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.024);
    }
    click() {
      const ctx = this._ready();
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(600, t);
      o.frequency.exponentialRampToValueAtTime(280, t + 0.032);
      g.gain.setValueAtTime(0.028, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.038);
    }
    launch() {
      const ctx = this._ready();
      if (!ctx) return;
      const t = ctx.currentTime;
      [440, 659.25].forEach((f, idx) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, t + idx * 0.045);
        g.gain.setValueAtTime(0.0001, t + idx * 0.045);
        g.gain.linearRampToValueAtTime(0.03, t + idx * 0.045 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.045 + 0.19);
        o.connect(g); g.connect(ctx.destination);
        o.start(t + idx * 0.045); o.stop(t + idx * 0.045 + 0.2);
      });
    }
    fav(on) {
      const ctx = this._ready();
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(on ? 587 : 494, t);
      o.frequency.exponentialRampToValueAtTime(on ? 880 : 370, t + 0.085);
      g.gain.setValueAtTime(0.026, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.11);
    }
  }

  // =========================================================================
  // MAIN STOREFRONT APPLICATION
  // =========================================================================
  class PlayGridStore {
    constructor() {
      const saved = readJson(LS_STATE, {});
      this.state = {
        lang: saved.lang || 'zh',
        sfx: saved.sfx !== undefined ? !!saved.sfx : true,
        favorites: saved.favorites || {},
        plays: saved.plays || {},
        recent: saved.recent || []
      };
      this.customGames = readJson(LS_CUSTOM, []);

      this.route = 'home'; // home | browse | favorites | recent | category | play
      this.activeCategory = null;
      this.activeGameId = null;
      this.searchQuery = '';
      this.sortBy = 'featured';
      this.wideMode = false;
      this.activeBlobUrl = null;
      this.pendingDropHtml = null;
      this.heroIndex = 0;
      this.heroTimer = null;
      this.heroPaused = false;
      this.loaderTimer = null;
      this.toastTimer = null;

      this._cacheEls();
      this.sfx = new ConsoleSFX(this.state.sfx);
      this._populateSelects();
      this._bindEvents();
      this._applyI18n();
      this._updateSfxBtn();
      this._handleHashChange();
    }

    _cacheEls() {
      this.elNav = document.getElementById('site-nav');
      this.elAmbientImg = document.getElementById('ambient-wash-img');
      this.elHero = document.getElementById('hero-slot');
      this.elEditorial = document.getElementById('editorial-rows');
      this.elChipStrip = document.getElementById('chip-strip');
      this.elGrid = document.getElementById('game-grid');
      this.elEmpty = document.getElementById('empty-state');
      this.elSectionTitle = document.getElementById('section-title');
      this.elSectionCount = document.getElementById('section-count');
      this.elSearch = document.getElementById('search-input');
      this.elSort = document.getElementById('sort-select');
      this.elBadgeFav = document.getElementById('badge-fav');
      this.elBadgeRecent = document.getElementById('badge-recent');
      this.elProfilePillText = document.getElementById('profile-pill-text');

      this.elViewDiscover = document.getElementById('view-discover');
      this.elViewPlayer = document.getElementById('view-player');
      this.elPlayerLayout = document.getElementById('player-layout');
      this.elStageAmbient = document.getElementById('stage-ambient-glow');
      this.elStageBox = document.getElementById('stage-box');
      this.elIframe = document.getElementById('game-iframe');
      this.elStageLoader = document.getElementById('stage-loader');
      this.elPlayCurtain = document.getElementById('play-curtain');
      this.elCurtainBg = document.getElementById('curtain-bg');
      this.elCurtainTitle = document.getElementById('curtain-title');
      this.elCurtainServerNote = document.getElementById('curtain-server-note');

      this.elCrumbCat = document.getElementById('player-crumb-cat');
      this.elCrumbTitle = document.getElementById('player-crumb-title');
      this.elDockTitle = document.getElementById('dock-title');
      this.elDockSubtitle = document.getElementById('dock-subtitle');
      this.elDockAuthor = document.getElementById('dock-author');
      this.elDockPlays = document.getElementById('dock-plays');
      this.elBtnFav = document.getElementById('btn-fav');
      this.elFavLabel = document.getElementById('fav-label');
      this.elInfoDesc = document.getElementById('info-desc');
      this.elInfoTags = document.getElementById('info-tags');
      this.elInfoControls = document.getElementById('info-controls');
      this.elRelatedGrid = document.getElementById('related-grid');

      this.elStudioModal = document.getElementById('studio-modal');
      this.elProfileModal = document.getElementById('profile-modal');
      this.elProfileBody = document.getElementById('profile-body');
      this.elDropzone = document.getElementById('dropzone');
      this.elFileInput = document.getElementById('file-html-input');
      this.elDropFilePill = document.getElementById('drop-file-pill');
      this.elManageList = document.getElementById('manage-list');
      this.elToast = document.getElementById('toast');
    }

    t(key) {
      const dict = I18N[this.state.lang] || I18N.zh;
      return dict[key] || I18N.en[key] || key;
    }

    getCatLabel(catId) {
      const c = CATEGORIES.find((x) => x.id === catId) || CATEGORIES[0];
      return this.state.lang === 'zh' ? c.zh : c.en;
    }

    splitTitle(g) {
      const main = g.title || g.titleZh || '';
      if (this.state.lang !== 'zh') return { main, sub: '' };
      const raw = g.titleZh || '';
      const parts = raw.split(/\s*·\s*/);
      if (parts.length >= 2) return { main: parts[0], sub: parts.slice(1).join(' · ') };
      return { main, sub: raw !== main ? raw : '' };
    }

    getDesc(g) {
      return this.state.lang === 'zh' ? (g.descZh || g.desc || '') : (g.desc || g.descZh || '');
    }

    getHighlight(g) {
      if (this.state.lang === 'zh' && g.highlightZh) return g.highlightZh;
      if (g.highlight) return g.highlight;
      return this.getCatLabel(g.category);
    }

    getAllGames() {
      const builtIn = (global.PLAYGRID_CATALOG || []).map((g) => Object.assign({ _source: 'catalog' }, g));
      const map = new Map();
      builtIn.forEach((g) => map.set(g.id, g));
      this.customGames.forEach((g) => map.set(g.id, g));
      return Array.from(map.values());
    }

    saveState() { writeJson(LS_STATE, this.state); }
    saveCustomGames() { writeJson(LS_CUSTOM, this.customGames); }

    _populateSelects() {
      const opts = CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(this.state.lang === 'zh' ? c.zh : c.en)}</option>`).join('');
      document.getElementById('drop-cat').innerHTML = opts;
      document.getElementById('folder-cat').innerHTML = opts;
    }

    _applyI18n() {
      document.documentElement.lang = this.state.lang === 'zh' ? 'zh-CN' : 'en';
      document.getElementById('lang-label').textContent = this.state.lang === 'zh' ? 'EN' : '中文';
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const val = this.t(el.getAttribute('data-i18n'));
        if (val.includes('<code>')) el.innerHTML = val;
        else el.textContent = val;
      });
      document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        el.setAttribute('placeholder', this.t(el.getAttribute('data-i18n-placeholder')));
      });
      document.querySelectorAll('[data-i18n-title]').forEach((el) => {
        el.setAttribute('title', this.t(el.getAttribute('data-i18n-title')));
      });
      this._populateSelects();
    }

    _setAmbientCover(coverUrl) {
      if (!this.elAmbientImg) return;
      if (!coverUrl) {
        this.elAmbientImg.innerHTML = '';
        return;
      }
      this.elAmbientImg.innerHTML = `<img src="${escapeHtml(coverUrl)}" alt="" />`;
    }

    _bindEvents() {
      window.addEventListener('hashchange', () => this._handleHashChange());
      window.addEventListener('scroll', () => {
        if (this.elNav) this.elNav.classList.toggle('scrolled', window.scrollY > 24);
      }, { passive: true });

      window.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName || '').toLowerCase();
        if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
          e.preventDefault();
          if (this.route === 'play') location.hash = '#/';
          this.elSearch.focus();
        } else if (e.key === 'Escape') {
          this._closeStudio();
          this._closeProfile();
        }
      });

      document.querySelectorAll('.nav-link[data-route]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sfx.click();
          const r = btn.dataset.route;
          location.hash = r === 'home' ? '#/' : `#/${r}`;
        });
      });

      this.elSearch.addEventListener('input', () => {
        this.searchQuery = this.elSearch.value.trim();
        if (this.route === 'play') location.hash = '#/browse';
        else this._renderDiscover();
      });

      this.elSort.addEventListener('change', () => {
        this.sortBy = this.elSort.value;
        this._renderDiscover();
      });

      document.getElementById('btn-lang').addEventListener('click', () => {
        this.sfx.click();
        this.state.lang = this.state.lang === 'zh' ? 'en' : 'zh';
        this.saveState();
        this._applyI18n();
        this._renderAll();
      });

      document.getElementById('btn-sfx').addEventListener('click', () => {
        this.state.sfx = !this.state.sfx;
        this.sfx.enabled = this.state.sfx;
        this.saveState();
        this._updateSfxBtn();
        if (this.state.sfx) this.sfx.click();
        this.showToast(this.t(this.state.sfx ? 'toastSfxOn' : 'toastSfxOff'));
      });

      document.getElementById('btn-random').addEventListener('click', () => {
        this.sfx.launch();
        const games = this.getAllGames();
        if (!games.length) return;
        const pick = games[Math.floor(Math.random() * games.length)];
        location.hash = '#/play/' + encodeURIComponent(pick.id);
      });

      ['btn-open-studio', 'btn-footer-studio'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => { this.sfx.click(); this._openStudio('drop'); });
      });
      document.getElementById('btn-close-studio').addEventListener('click', () => this._closeStudio());
      document.getElementById('studio-backdrop').addEventListener('click', () => this._closeStudio());

      ['btn-profile', 'btn-footer-passport'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => { this.sfx.click(); this._openProfile(); });
      });
      document.getElementById('btn-close-profile').addEventListener('click', () => this._closeProfile());
      document.getElementById('profile-backdrop').addEventListener('click', () => this._closeProfile());

      // Player controls
      document.getElementById('btn-back-home').addEventListener('click', () => {
        this.sfx.click();
        location.hash = '#/';
      });
      document.getElementById('btn-launch-iframe').addEventListener('click', () => this._launchActiveIframe());
      document.getElementById('btn-reload-game').addEventListener('click', () => {
        this.sfx.click();
        this._launchActiveIframe();
      });
      document.getElementById('btn-theater').addEventListener('click', () => {
        this.sfx.click();
        this.wideMode = !this.wideMode;
        this.elPlayerLayout.classList.toggle('wide', this.wideMode);
      });
      document.getElementById('btn-fullscreen').addEventListener('click', () => {
        this.sfx.click();
        this._requestFullscreen();
      });
      this.elBtnFav.addEventListener('click', () => {
        if (!this.activeGameId) return;
        this._toggleFavorite(this.activeGameId);
        this._updatePlayerFavBtn();
      });

      this.elIframe.addEventListener('load', () => {
        const src = this.elIframe.getAttribute('src') || '';
        if (!src || src === 'about:blank') return;
        this._hideStageLoader();
        setTimeout(() => {
          try {
            this.elIframe.focus();
            if (this.elIframe.contentWindow) this.elIframe.contentWindow.focus();
          } catch (_) {}
        }, 60);
      });

      // Studio modal forms
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => this._switchStudioTab(btn.dataset.tab));
      });
      this.elDropzone.addEventListener('click', () => this.elFileInput.click());
      this.elFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) this._handleDroppedFile(e.target.files[0]);
      });
      this.elDropzone.addEventListener('dragover', (e) => { e.preventDefault(); this.elDropzone.classList.add('dragover'); });
      this.elDropzone.addEventListener('dragleave', () => this.elDropzone.classList.remove('dragover'));
      this.elDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        this.elDropzone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) this._handleDroppedFile(e.dataTransfer.files[0]);
      });
      document.getElementById('form-drop').addEventListener('submit', (e) => { e.preventDefault(); this._submitDropGame(); });
      document.getElementById('form-folder').addEventListener('submit', (e) => { e.preventDefault(); this._submitFolderGame(); });
      document.getElementById('btn-export-catalog').addEventListener('click', () => this._downloadCatalog());
      document.getElementById('btn-copy-catalog').addEventListener('click', () => this._copyCatalog());
    }

    _updateSfxBtn() {
      const btn = document.getElementById('btn-sfx');
      const onIco = document.getElementById('sfx-ico-on');
      const offIco = document.getElementById('sfx-ico-off');
      if (btn) btn.classList.toggle('muted', !this.state.sfx);
      if (onIco) onIco.classList.toggle('hidden', !this.state.sfx);
      if (offIco) offIco.classList.toggle('hidden', this.state.sfx);
    }

    _stopHeroTimer() {
      if (this.heroTimer) { clearInterval(this.heroTimer); this.heroTimer = null; }
    }

    // =========================================================================
    // ROUTING
    // =========================================================================
    _handleHashChange() {
      const hash = (location.hash || '#/').replace(/^#\/?/, '');
      const parts = hash.split('/').filter(Boolean);
      this._teardownIframe();

      if (parts[0] === 'play' && parts[1]) {
        this.route = 'play';
        this.activeGameId = decodeURIComponent(parts[1]);
        this.activeCategory = null;
      } else if (parts[0] === 'category' && parts[1]) {
        this.route = 'category';
        this.activeCategory = parts[1];
        this.activeGameId = null;
      } else if (parts[0] === 'browse' || parts[0] === 'favorites' || parts[0] === 'recent') {
        this.route = parts[0];
        this.activeCategory = null;
        this.activeGameId = null;
      } else {
        this.route = 'home';
        this.activeCategory = null;
        this.activeGameId = null;
      }

      this._renderAll();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    _renderAll() {
      this._renderNav();
      this._updateProfilePill();
      const inPlayer = this.route === 'play';
      document.body.classList.toggle('in-player', inPlayer);

      if (inPlayer) {
        this._stopHeroTimer();
        this.elViewDiscover.classList.add('hidden');
        this.elViewPlayer.classList.remove('hidden');
        this._renderPlayer();
      } else {
        this.elViewPlayer.classList.add('hidden');
        this.elViewDiscover.classList.remove('hidden');
        this._renderDiscover();
      }
    }

    _renderNav() {
      const games = this.getAllGames();
      const favCount = games.filter((g) => this.state.favorites[g.id]).length;
      const recCount = this.state.recent.filter((id) => games.some((g) => g.id === id)).length;
      this.elBadgeFav.textContent = favCount;
      this.elBadgeRecent.textContent = recCount;

      const navActive = this.route === 'category' ? 'browse' : this.route;
      document.querySelectorAll('.nav-link[data-route]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.route === navActive);
      });
    }

    // =========================================================================
    // STOREFRONT DISCOVER VIEW
    // =========================================================================
    _renderDiscover() {
      const allGames = this.getAllGames();
      const isCleanHome = this.route === 'home' && !this.searchQuery;
      document.body.classList.toggle('no-billboard', !isCleanHome);

      if (isCleanHome && allGames.length > 0) {
        this.elHero.classList.remove('hidden');
        this._renderBillboard(allGames);
        this.elEditorial.classList.remove('hidden');
        this._renderEditorialRows(allGames);
      } else {
        this._stopHeroTimer();
        this.elHero.classList.add('hidden');
        this.elEditorial.classList.add('hidden');
        if (allGames[0] && allGames[0].cover) this._setAmbientCover(allGames[0].cover);
      }

      // Filter tabs
      const allActive = !this.activeCategory && this.route !== 'favorites' && this.route !== 'recent';
      const showTabs = this.route === 'home' || this.route === 'browse' || this.route === 'category';
      this.elChipStrip.classList.toggle('hidden', !showTabs);
      if (showTabs) {
        this.elChipStrip.innerHTML =
          `<button class="filter-tab ${allActive ? 'active' : ''}" data-cat="all">${escapeHtml(this.t('allChip'))}</button>` +
          CATEGORIES.map((c) => {
            const act = this.route === 'category' && this.activeCategory === c.id;
            return `<button class="filter-tab ${act ? 'active' : ''}" data-cat="${c.id}">${escapeHtml(this.state.lang === 'zh' ? c.zh : c.en)}</button>`;
          }).join('');
        this.elChipStrip.querySelectorAll('.filter-tab').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.sfx.click();
            const cat = btn.dataset.cat;
            location.hash = cat === 'all' ? '#/browse' : '#/category/' + cat;
          });
        });
      }

      // Filter list
      let list = allGames.slice();
      if (this.route === 'category' && this.activeCategory) {
        list = list.filter((g) => g.category === this.activeCategory);
      } else if (this.route === 'favorites') {
        list = list.filter((g) => this.state.favorites[g.id]);
      } else if (this.route === 'recent') {
        list = this.state.recent.map((id) => allGames.find((g) => g.id === id)).filter(Boolean);
      }

      if (this.searchQuery) {
        const q = this.searchQuery.toLowerCase();
        list = list.filter((g) => [g.title, g.titleZh, g.desc, g.descZh, g.category, ...(g.tags || [])].join(' ').toLowerCase().includes(q));
      }

      if (this.route !== 'recent') {
        if (this.sortBy === 'newest') list.sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
        else if (this.sortBy === 'popular') list.sort((a, b) => (this.state.plays[b.id] || 0) - (this.state.plays[a.id] || 0));
        else if (this.sortBy === 'az') list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
        else list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
      }

      if (this.searchQuery) this.elSectionTitle.textContent = `${this.t('sectionSearch')} “${this.searchQuery}”`;
      else if (this.route === 'category') this.elSectionTitle.textContent = this.getCatLabel(this.activeCategory);
      else if (this.route === 'favorites') this.elSectionTitle.textContent = this.t('sectionLibrary');
      else if (this.route === 'recent') this.elSectionTitle.textContent = this.t('sectionRecent');
      else this.elSectionTitle.textContent = this.t('sectionAll');

      this.elSectionCount.textContent = String(list.length);

      if (!list.length) {
        this.elGrid.classList.add('hidden');
        this.elEmpty.classList.remove('hidden');
        let h = this.t('emptySearchTitle'), p = this.t('emptySearchDesc');
        if (!this.searchQuery && this.route === 'favorites') { h = this.t('emptyFavTitle'); p = this.t('emptyFavDesc'); }
        else if (!this.searchQuery && this.route === 'recent') { h = this.t('emptyRecentTitle'); p = this.t('emptyRecentDesc'); }
        this.elEmpty.innerHTML = `<h3>${escapeHtml(h)}</h3><p>${escapeHtml(p)}</p><button class="btn-white" id="btn-empty-browse">${escapeHtml(this.t('browseAllBtn'))}</button>`;
        document.getElementById('btn-empty-browse').addEventListener('click', () => {
          this.searchQuery = '';
          this.elSearch.value = '';
          location.hash = '#/browse';
        });
      } else {
        this.elEmpty.classList.add('hidden');
        this.elGrid.classList.remove('hidden');
        this.elGrid.innerHTML = list.map((g) => this._renderPosterCard(g)).join('');
        this._bindPosterCards(this.elGrid);
      }
    }

    _renderBillboard(allGames) {
      this._stopHeroTimer();
      const featured = allGames.filter((g) => g.featured);
      const slides = featured.length ? featured : allGames.slice(0, 5);
      if (this.heroIndex >= slides.length) this.heroIndex = 0;
      const g = slides[this.heroIndex];
      const sp = this.splitTitle(g);
      const isFav = !!this.state.favorites[g.id];

      this._setAmbientCover(g.cover);

      const stripHtml = slides.length > 1
        ? `<div class="billboard-strip">
            ${slides.map((s, idx) => `
              <button class="strip-thumb ${idx === this.heroIndex ? 'active' : ''}" data-slide="${idx}" aria-label="${escapeHtml(s.title)}">
                <img src="${escapeHtml(s.cover)}" alt="" />
                <span class="strip-bar"></span>
              </button>
            `).join('')}
          </div>`
        : '';

      this.elHero.innerHTML = `
        <div class="billboard ${this.heroPaused ? 'is-paused' : ''}" id="billboard-wrap">
          <div class="billboard-media">
            <img src="${escapeHtml(g.cover)}" alt="${escapeHtml(g.title)}" />
          </div>
          <div class="billboard-scrim"></div>
          <div class="billboard-inner">
            <div class="billboard-copy">
              <div class="billboard-kicker">${escapeHtml(this.t('featuredPrefix'))} · ${escapeHtml(this.getCatLabel(g.category))}</div>
              <h1 class="billboard-title">${escapeHtml(sp.main)}</h1>
              ${sp.sub ? `<div class="billboard-sub">${escapeHtml(sp.sub)}</div>` : '<div style="height:14px"></div>'}
              <p class="billboard-pitch">${escapeHtml(this.getDesc(g))}</p>
              <div class="billboard-cta">
                <button class="btn-white" id="hero-play">${SVG.play}<span>${escapeHtml(this.t('playNow'))}</span></button>
                <button class="btn-glass ${isFav ? 'active' : ''}" id="hero-fav">${SVG.heart}<span>${escapeHtml(this.t(isFav ? 'favoritedBtn' : 'favoriteBtn'))}</span></button>
              </div>
            </div>
            ${stripHtml}
          </div>
        </div>
      `;

      document.getElementById('hero-play').addEventListener('click', () => {
        this.sfx.launch();
        location.hash = '#/play/' + encodeURIComponent(g.id);
      });
      document.getElementById('hero-fav').addEventListener('click', () => {
        this._toggleFavorite(g.id);
        this._renderBillboard(allGames);
      });

      if (slides.length > 1) {
        const wrap = document.getElementById('billboard-wrap');
        wrap.addEventListener('mouseenter', () => { this.heroPaused = true; wrap.classList.add('is-paused'); });
        wrap.addEventListener('mouseleave', () => { this.heroPaused = false; wrap.classList.remove('is-paused'); });
        this.elHero.querySelectorAll('[data-slide]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.sfx.click();
            this.heroIndex = Number(btn.dataset.slide) || 0;
            this._renderBillboard(allGames);
          });
        });
        this.heroTimer = setInterval(() => {
          if (this.heroPaused || this.route !== 'home' || this.searchQuery) return;
          this.heroIndex = (this.heroIndex + 1) % slides.length;
          this._renderBillboard(this.getAllGames());
        }, 7000);
      }
    }

    _renderEditorialRows(allGames) {
      const pick = (ids) => ids.map((id) => allGames.find((g) => g.id === id)).filter(Boolean);
      const rows = [
        {
          title: this.t('rowEditorsZh'),
          en: this.t('rowEditorsEn'),
          gridClass: 'grid-trio',
          hash: '#/browse',
          games: pick(['ricochet-ronin', 'umbra', 'cloud-harbor'])
        },
        {
          title: this.t('rowActionZh'),
          en: this.t('rowActionEn'),
          gridClass: 'poster-grid',
          hash: '#/category/action',
          games: pick(['swapshot', 'mirrorlock', 'chrono-breaker', 'pulse-drift'])
        },
        {
          title: this.t('rowWorldsZh'),
          en: this.t('rowWorldsEn'),
          gridClass: 'poster-grid',
          hash: '#/category/strategy',
          games: pick(['starforge-defense', 'hex-bloom', 'the-hours-we-leave', 'encore'])
        }
      ].filter((r) => r.games.length >= 3);

      this.elEditorial.innerHTML = rows.map((r) => `
        <div class="row-block">
          <div class="row-head">
            <div class="row-title-group">
              <h2 class="row-heading">${escapeHtml(r.title)}</h2>
              <span class="row-sub-en">${escapeHtml(r.en)}</span>
            </div>
            <button class="row-more" data-row-hash="${escapeHtml(r.hash)}">
              <span>${escapeHtml(this.t('seeAll'))}</span>${SVG.chevronRight}
            </button>
          </div>
          <div class="${r.gridClass}">
            ${r.games.map((g) => this._renderPosterCard(g)).join('')}
          </div>
        </div>
      `).join('');

      this.elEditorial.querySelectorAll('[data-row-hash]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sfx.click();
          location.hash = btn.dataset.rowHash;
        });
      });
      this._bindPosterCards(this.elEditorial);
    }

    _renderPosterCard(g) {
      const sp = this.splitTitle(g);
      const isFav = !!this.state.favorites[g.id];
      const meta = this.state.lang === 'zh'
        ? (sp.sub ? `${sp.sub} · ${this.getCatLabel(g.category)}` : this.getHighlight(g))
        : `${this.getCatLabel(g.category)} · ${this.getHighlight(g)}`;
      const inputIco = g.input === 'touch' ? SVG.touch : SVG.keyboard;
      const inputTitle = this.t(g.input === 'touch' ? 'inputTouchLong' : 'inputPcLong');

      return `
        <article class="poster-card" data-game-id="${escapeHtml(g.id)}">
          <div class="poster-frame">
            <img src="${escapeHtml(g.cover)}" alt="${escapeHtml(g.title)}" loading="lazy" decoding="async" />
            <div class="poster-hover-overlay"></div>
            <button class="poster-fav ${isFav ? 'active' : ''}" data-fav-id="${escapeHtml(g.id)}" aria-label="Favorite">${SVG.heart}</button>
            <div class="poster-play-fab">${SVG.play}</div>
          </div>
          <div class="poster-info">
            <div class="poster-titles">
              <div class="poster-name">${escapeHtml(sp.main)}</div>
              <div class="poster-meta">${escapeHtml(meta)}</div>
            </div>
            <span title="${escapeHtml(inputTitle)}">${inputIco}</span>
          </div>
        </article>
      `;
    }

    _bindPosterCards(container) {
      container.querySelectorAll('.poster-card[data-game-id]').forEach((card) => {
        card.addEventListener('mouseenter', () => this.sfx.hover());
        card.addEventListener('click', (e) => {
          const favBtn = e.target.closest('[data-fav-id]');
          if (favBtn) {
            e.stopPropagation();
            this._toggleFavorite(favBtn.dataset.favId);
            this._renderDiscover();
            return;
          }
          this.sfx.launch();
          location.hash = '#/play/' + encodeURIComponent(card.dataset.gameId);
        });
      });
    }

    // =========================================================================
    // CINEMA SCREENING ROOM (PLAYER VIEW)
    // =========================================================================
    _teardownIframe() {
      this._hideStageLoader();
      this.elIframe.src = 'about:blank';
      if (this.activeBlobUrl) {
        URL.revokeObjectURL(this.activeBlobUrl);
        this.activeBlobUrl = null;
      }
    }

    _showStageLoader() {
      clearTimeout(this.loaderTimer);
      this.elStageLoader.classList.remove('hidden');
      this.loaderTimer = setTimeout(() => this._hideStageLoader(), 1800);
    }

    _hideStageLoader() {
      clearTimeout(this.loaderTimer);
      this.elStageLoader.classList.add('hidden');
    }

    _renderPlayer() {
      const games = this.getAllGames();
      const game = games.find((g) => g.id === this.activeGameId);
      if (!game) { location.hash = '#/'; return; }

      this.state.plays[game.id] = (this.state.plays[game.id] || 0) + 1;
      this.state.recent = [game.id, ...this.state.recent.filter((id) => id !== game.id)].slice(0, 12);
      this.saveState();
      this._renderNav();
      this._updateProfilePill();

      const sp = this.splitTitle(game);
      this._setAmbientCover(game.cover);
      if (this.elStageAmbient) {
        this.elStageAmbient.innerHTML = game.cover ? `<img src="${escapeHtml(game.cover)}" alt="" />` : '';
      }

      const needsServerWarning = !!game.requiresServer && location.protocol === 'file:';
      this.elCurtainBg.innerHTML = game.cover ? `<img src="${escapeHtml(game.cover)}" alt="" />` : '';
      this.elCurtainTitle.textContent = sp.main;
      this.elCurtainServerNote.textContent = needsServerWarning ? this.t('serverRequiredNote') : '';
      this.elCurtainServerNote.classList.toggle('hidden', !needsServerWarning);

      this.elCrumbCat.textContent = this.getCatLabel(game.category);
      this.elCrumbTitle.textContent = sp.main;
      this.elDockTitle.textContent = sp.main;
      this.elDockSubtitle.textContent = sp.sub;
      this.elDockAuthor.textContent = `${this.getCatLabel(game.category)} · ${this.t(game.input === 'touch' ? 'inputTouchLong' : 'inputPcLong')}`;

      const plays = this.state.plays[game.id] || 1;
      this.elDockPlays.textContent = plays >= 2
        ? `${this.t('playedPrefix')} ${plays} ${this.t('playedSuffix')}`
        : this.getHighlight(game);

      this._updatePlayerFavBtn();

      this.elInfoDesc.textContent = this.getDesc(game);
      this.elInfoControls.innerHTML = (game.controls && game.controls.length ? game.controls : ['Keyboard', 'Mouse'])
        .map((c) => `<span class="ctrl-pill">${escapeHtml(c)}</span>`).join('');
      this.elInfoTags.innerHTML = (game.tags || []).map((tg) => `<span>#${escapeHtml(tg)}</span>`).join('');

      // Related 4-card strip (prioritize same category + high-craft variety)
      const sameCat = games.filter((g) => g.id !== game.id && g.category === game.category);
      const others = games.filter((g) => g.id !== game.id && g.category !== game.category);
      const related = [...sameCat, ...others].slice(0, 4);
      this.elRelatedGrid.innerHTML = related.map((g) => this._renderPosterCard(g)).join('');
      this._bindPosterCards(this.elRelatedGrid);

      if (needsServerWarning) this.elPlayCurtain.classList.remove('hidden');
      else this._launchActiveIframe();
    }

    _updatePlayerFavBtn() {
      const fav = !!this.state.favorites[this.activeGameId];
      this.elBtnFav.classList.toggle('active', fav);
      this.elFavLabel.textContent = this.t(fav ? 'favoritedBtn' : 'favoriteBtn');
    }

    async _launchActiveIframe() {
      const game = this.getAllGames().find((g) => g.id === this.activeGameId);
      if (!game) return;
      this.elPlayCurtain.classList.add('hidden');
      this._teardownIframe();
      this._showStageLoader();
      if (game._source === 'localHtml') {
        const html = await BlobStore.get(game.id);
        if (html) {
          this.activeBlobUrl = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
          this.elIframe.src = this.activeBlobUrl;
        } else {
          this._hideStageLoader();
        }
      } else {
        this.elIframe.src = game.url;
      }
    }

    _requestFullscreen() {
      const el = this.elStageBox;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    }

    _toggleFavorite(id) {
      this.state.favorites[id] = !this.state.favorites[id];
      this.sfx.fav(!!this.state.favorites[id]);
      this.saveState();
      this._renderNav();
      this._updateProfilePill();
    }

    // =========================================================================
    // CROSS-GAME PLAYER PASSPORT & ACHIEVEMENTS
    // =========================================================================
    _scanCrossGameSaves() {
      const specs = [
        { key: 'mirrorlock_save_v1', label: 'Mirrorlock' },
        { key: 'swapshot_records_v1', label: 'Swapshot' },
        { key: 'encore_save_v1', label: 'ENCORE' },
        { key: 'skyvault_save_v1', label: 'Skyvault' },
        { key: 'sandflow_progress_v1', label: 'Sandflow' },
        { key: 'foldline_save_v1', label: 'Foldline' },
        { key: 'microbe_wars_save_v1', label: 'Microbe Wars' },
        { key: 'astral_putt_progress_v1', label: 'Astral Putt' },
        { key: 'ricochet_ronin_save_v1', label: 'Ricochet Ronin' },
        { key: 'hex_bloom_save_v1', label: 'Hex Bloom' },
        { key: 'prism_weaver_save_v1', label: 'Prism Weaver' },
        { key: 'magnetic_monks_save_v1', label: 'Magnetic Monks' },
        { key: 'umbra_save_v1', label: 'UMBRA' },
        { key: 'hours-we-leave-v1', label: 'The Hours We Leave' }
      ];
      const highlights = [];
      let totalRecords = 0;
      specs.forEach((sp) => {
        const d = readJson(sp.key, null);
        if (!d || typeof d !== 'object') return;
        let summary = '';
        if (typeof d.bestWave === 'number' && d.bestWave > 0) {
          summary = `Wave ${d.bestWave}` + (d.bestScore ? ` · ${d.bestScore} pts` : '');
          totalRecords += d.bestWave;
        } else if (typeof d.bestScore === 'number' && d.bestScore > 0) {
          summary = `${d.bestScore} pts`; totalRecords += 1;
        } else if (d.stars && typeof d.stars === 'object') {
          const st = Object.values(d.stars).reduce((a, b) => a + (Number(b) || 0), 0);
          if (st > 0) { summary = `${st} Stars`; totalRecords += st; }
        } else if (d.completed && typeof d.completed === 'object') {
          const cnt = Array.isArray(d.completed) ? d.completed.length : Object.values(d.completed).filter(Boolean).length;
          if (cnt > 0) { summary = `${cnt} cleared`; totalRecords += cnt; }
        } else if (d.cleared && typeof d.cleared === 'object') {
          const cnt = Array.isArray(d.cleared) ? d.cleared.length : Object.values(d.cleared).filter(Boolean).length;
          if (cnt > 0) { summary = `${cnt} cleared`; totalRecords += cnt; }
        } else if (d.rooms && typeof d.rooms === 'object') {
          const vals = Object.values(d.rooms);
          const st = vals.reduce((a, r) => a + (r && Number(r.stars) ? Number(r.stars) : 0), 0);
          const clr = vals.filter((r) => r && (r.cleared || r.bestTime || r.stars > 0)).length;
          if (st > 0) { summary = `${st} Stars`; totalRecords += st; }
          else if (clr > 0) { summary = `${clr} cleared`; totalRecords += clr; }
        } else if (d.courses && typeof d.courses === 'object') {
          const clr = Object.values(d.courses).filter((c) => c && (c.bestTime || c.medal)).length;
          if (clr > 0) { summary = `${clr} courses`; totalRecords += clr; }
        }
        if (summary) highlights.push({ label: sp.label, summary });
      });
      return { highlights, totalRecords };
    }

    _computePassport() {
      const games = this.getAllGames();
      const playedIds = Object.keys(this.state.plays).filter((id) => (this.state.plays[id] || 0) > 0 && games.some((g) => g.id === id));
      const totalSessions = Object.values(this.state.plays).reduce((a, b) => a + (Number(b) || 0), 0);
      const favCount = Object.keys(this.state.favorites).filter((id) => this.state.favorites[id]).length;
      const genres = new Set(playedIds.map((id) => (games.find((g) => g.id === id) || {}).category).filter(Boolean));
      const fpsPlayed = ['mirrorlock', 'swapshot', 'void-runner'].some((id) => (this.state.plays[id] || 0) > 0);
      const puzzlePlayed = ['foldline', 'umbra', 'prism-weaver', 'the-hours-we-leave'].some((id) => (this.state.plays[id] || 0) > 0);
      const cross = this._scanCrossGameSaves();

      const badges = [
        { zh: '初次启程', en: 'First Launch', dZh: '游玩任意 1 款游戏', dEn: 'Play your first game', ok: playedIds.length >= 1 },
        { zh: '第一人称老手', en: 'Sharpshooter', dZh: '体验任意一款 3D FPS', dEn: 'Play any 3D FPS title', ok: fpsPlayed },
        { zh: '解谜策展人', en: 'Mind Sculptor', dZh: '体验任意一款深度解谜作品', dEn: 'Play a featured puzzle title', ok: puzzlePlayed },
        { zh: '全能玩家', en: 'Genre Hopper', dZh: '涉猎 3 个以上不同类型', dEn: 'Explore 3+ game genres', ok: genres.size >= 3 },
        { zh: '私人收藏家', en: 'Collector', dZh: '收藏 3 款以上游戏', dEn: 'Save 3+ games to Library', ok: favCount >= 3 },
        { zh: '商店探险家', en: 'Explorer', dZh: '体验 5 款以上游戏', dEn: 'Play 5+ distinct titles', ok: playedIds.length >= 5 },
        { zh: '深度常客', en: 'Regular', dZh: '累计启动游戏 10 次', dEn: 'Reach 10+ total sessions', ok: totalSessions >= 10 },
        { zh: '破纪录者', en: 'Record Holder', dZh: '在任意游戏留下星级/高分存档', dEn: 'Earn an in-game record', ok: cross.highlights.length >= 1 }
      ];
      const unlocked = badges.filter((b) => b.ok).length;
      const xp = playedIds.length * 40 + totalSessions * 12 + unlocked * 75 + cross.totalRecords * 15;
      const level = Math.min(20, 1 + Math.floor(xp / 140));
      const ranksZh = ['新晋玩家', '资深挑战者', '核心鉴赏家', '首席策展人', 'PLAYGRID 传奇'];
      const ranksEn = ['Newcomer', 'Challenger', 'Connoisseur', 'Lead Curator', 'PLAYGRID Legend'];
      const rIdx = Math.min(ranksZh.length - 1, Math.floor((level - 1) / 3));

      return {
        totalGames: games.length,
        playedCount: playedIds.length,
        totalSessions,
        favCount,
        cross,
        badges,
        unlocked,
        level,
        xp,
        xpPct: Math.round(((xp % 140) / 140) * 100),
        rankTitle: this.state.lang === 'zh' ? ranksZh[rIdx] : ranksEn[rIdx]
      };
    }

    _updateProfilePill() {
      const p = this._computePassport();
      if (this.elProfilePillText) this.elProfilePillText.textContent = `Lv.${p.level} · ${p.playedCount}/${p.totalGames}`;
    }

    _openProfile() {
      const p = this._computePassport();
      const zh = this.state.lang === 'zh';
      const savesHtml = p.cross.highlights.length
        ? p.cross.highlights.map((h) => `<span class="save-chip"><span>${escapeHtml(h.label)}</span><strong>${escapeHtml(h.summary)}</strong></span>`).join('')
        : `<p class="pane-tip">${escapeHtml(this.t('savesEmpty'))}</p>`;

      this.elProfileBody.innerHTML = `
        <div class="passport-hero">
          <div>
            <div class="passport-rank-title">Lv.${p.level} · ${escapeHtml(p.rankTitle)}</div>
            <div class="passport-rank-sub">${p.unlocked}/${p.badges.length} ${zh ? '已解锁成就' : 'achievements'} · ${p.xp} XP</div>
          </div>
          <div class="passport-xp-wrap">
            <div class="passport-xp-head"><span>LV.${p.level}</span><span>${p.xpPct}%</span></div>
            <div class="passport-xp-bar"><div class="passport-xp-fill" style="width:${p.xpPct}%"></div></div>
          </div>
        </div>
        <div class="passport-stats">
          <div class="pstat-card"><strong>${p.playedCount}/${p.totalGames}</strong><span>${escapeHtml(this.t('statExplored'))}</span></div>
          <div class="pstat-card"><strong>${p.totalSessions}</strong><span>${escapeHtml(this.t('statSessions'))}</span></div>
          <div class="pstat-card"><strong>${p.favCount}</strong><span>${escapeHtml(this.t('statSaved'))}</span></div>
          <div class="pstat-card"><strong>${p.cross.highlights.length}</strong><span>${escapeHtml(this.t('statRecords'))}</span></div>
        </div>
        <div>
          <div class="passport-section-title">${escapeHtml(this.t('savesHeading'))}</div>
          <div class="passport-saves">${savesHtml}</div>
        </div>
        <div>
          <div class="passport-section-title">${escapeHtml(this.t('achHeading'))}</div>
          <div class="badge-grid">
            ${p.badges.map((b) => `
              <div class="ach-card ${b.ok ? 'unlocked' : ''}">
                <div class="ach-mark">${b.ok ? SVG.check : SVG.star}</div>
                <div>
                  <div class="ach-name">${escapeHtml(zh ? b.zh : b.en)}</div>
                  <div class="ach-desc">${escapeHtml(zh ? b.dZh : b.dEn)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      this.elProfileModal.classList.remove('hidden');
    }

    _closeProfile() { this.elProfileModal.classList.add('hidden'); }

    // =========================================================================
    // STUDIO MODAL (Import Single HTML / Link Folder / Export catalog.js)
    // =========================================================================
    _openStudio(tab) {
      this.elStudioModal.classList.remove('hidden');
      this._switchStudioTab(tab || 'drop');
    }
    _closeStudio() { this.elStudioModal.classList.add('hidden'); }
    _switchStudioTab(tab) {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('hidden', p.id !== 'tab-' + tab));
      if (tab === 'manage') this._renderManageList();
    }
    _handleDroppedFile(file) {
      const r = new FileReader();
      r.onload = () => {
        this.pendingDropHtml = String(r.result || '');
        this.elDropFilePill.textContent = file.name;
        this.elDropFilePill.classList.remove('hidden');
        const ti = document.getElementById('drop-title');
        if (!ti.value.trim()) ti.value = file.name.replace(/\.(html|htm)$/i, '');
      };
      r.readAsText(file);
    }
    _readDataUrl(file) {
      return new Promise((res) => {
        if (!file) return res('');
        const r = new FileReader();
        r.onload = () => res(String(r.result || ''));
        r.onerror = () => res('');
        r.readAsDataURL(file);
      });
    }
    async _submitDropGame() {
      if (!this.pendingDropHtml) { this.showToast(this.t('toastNoHtml')); return; }
      const title = document.getElementById('drop-title').value.trim();
      if (!title) return;
      const cat = document.getElementById('drop-cat').value;
      const author = document.getElementById('drop-author').value.trim() || 'You';
      const desc = document.getElementById('drop-desc').value.trim();
      const controls = document.getElementById('drop-controls').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
      const cover = await this._readDataUrl(document.getElementById('drop-cover').files[0]);
      const id = slugify(title) + '-' + Date.now().toString(36).slice(-4);
      await BlobStore.put(id, this.pendingDropHtml);
      this.customGames.unshift({
        id, title, titleZh: title, category: cat, url: '', size: '1x1', featured: false,
        input: 'pc', highlight: this.getCatLabel(cat), highlightZh: this.getCatLabel(cat),
        author, desc, descZh: desc, tags: [this.getCatLabel(cat)], controls, cover,
        addedAt: new Date().toISOString().slice(0, 10), _source: 'localHtml'
      });
      this.saveCustomGames();
      this.pendingDropHtml = null;
      this.elDropFilePill.classList.add('hidden');
      document.getElementById('form-drop').reset();
      this._closeStudio();
      this.showToast(this.t('toastImported'));
      location.hash = '#/play/' + encodeURIComponent(id);
    }
    _submitFolderGame() {
      const title = document.getElementById('folder-title').value.trim();
      const url = document.getElementById('folder-url').value.trim();
      if (!title || !url) return;
      const cat = document.getElementById('folder-cat').value;
      const author = document.getElementById('folder-author').value.trim() || 'You';
      const desc = document.getElementById('folder-desc').value.trim();
      const tags = document.getElementById('folder-tags').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
      const controls = document.getElementById('folder-controls').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
      const id = slugify(title);
      this.customGames = this.customGames.filter((g) => g.id !== id);
      this.customGames.unshift({
        id, title, titleZh: title, category: cat, url, size: '1x1', featured: false,
        input: 'pc', highlight: tags.slice(0, 2).join(' · ') || this.getCatLabel(cat),
        highlightZh: tags.slice(0, 2).join(' · ') || this.getCatLabel(cat),
        author, desc, descZh: desc, tags, controls, cover: '',
        addedAt: new Date().toISOString().slice(0, 10), _source: 'folder'
      });
      this.saveCustomGames();
      document.getElementById('form-folder').reset();
      this._closeStudio();
      this.showToast(this.t('toastRegistered'));
      location.hash = '#/play/' + encodeURIComponent(id);
    }
    _renderManageList() {
      const games = this.getAllGames();
      this.elManageList.innerHTML = games.map((g) => `
        <div class="manage-row">
          <div><strong>${escapeHtml(g.title)}</strong><small>${escapeHtml(g._source === 'localHtml' ? 'Local HTML · IndexedDB' : g.url)}</small></div>
          ${g._source !== 'catalog' ? `<button class="btn-danger" data-del-id="${escapeHtml(g.id)}">Remove</button>` : ''}
        </div>
      `).join('');
      this.elManageList.querySelectorAll('[data-del-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          this.customGames = this.customGames.filter((g) => g.id !== btn.dataset.delId);
          this.saveCustomGames();
          await BlobStore.remove(btn.dataset.delId);
          this.showToast(this.t('toastDeleted'));
          this._renderManageList();
          this._renderAll();
        });
      });
    }
    _downloadCatalog() {
      const code = serializeCatalogJS(this.getAllGames().filter((g) => g._source !== 'localHtml'));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
      a.download = 'catalog.js';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      this.showToast(this.t('toastDownloaded'));
    }
    async _copyCatalog() {
      const code = serializeCatalogJS(this.getAllGames().filter((g) => g._source !== 'localHtml'));
      try { await navigator.clipboard.writeText(code); this.showToast(this.t('toastCopied')); }
      catch (_) { this._downloadCatalog(); }
    }
    showToast(msg) {
      this.elToast.textContent = msg;
      this.elToast.classList.remove('hidden');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.elToast.classList.add('hidden'), 2600);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.playGridApp = new PlayGridStore();
  });
})(typeof window !== 'undefined' ? window : globalThis);
