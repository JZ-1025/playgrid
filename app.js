// PLAYGRID — Static Web Game Portal Engine (Zero dependencies, file:// & http:// ready)
(function (global) {
  'use strict';

  // =========================================================================
  // CATEGORIES, THEMES & BILINGUAL I18N
  // =========================================================================
  const CATEGORIES = [
    { id: 'action', color: '#ff5c7c', theme: 'coral', zh: '动作冒险', en: 'Action' },
    { id: 'puzzle', color: '#38e8ff', theme: 'cyan', zh: '烧脑解谜', en: 'Puzzle' },
    { id: 'arcade', color: '#ccff29', theme: 'lime', zh: '街机挑战', en: 'Arcade' },
    { id: 'strategy', color: '#ffb830', theme: 'amber', zh: '策略战术', en: 'Strategy' },
    { id: 'chill', color: '#a78bfa', theme: 'violet', zh: '休闲治愈', en: 'Chill' },
    { id: 'experimental', color: '#2ef2a3', theme: 'mint', zh: '创意实验', en: 'Experimental' }
  ];

  const THEMES = {
    lime: { bg1: '#111b10', bg2: '#090d14', a: '#ccff29', b: '#45f29c' },
    coral: { bg1: '#23101a', bg2: '#0c0d16', a: '#ff5c7c', b: '#ff9654' },
    cyan: { bg1: '#0d1d29', bg2: '#090d18', a: '#38e8ff', b: '#6c8bff' },
    amber: { bg1: '#231a0d', bg2: '#0c0e17', a: '#ffb830', b: '#ff6f4c' },
    violet: { bg1: '#1a132c', bg2: '#0a0c16', a: '#a78bfa', b: '#f472b6' },
    mint: { bg1: '#0d221c', bg2: '#090d16', a: '#2ef2a3', b: '#38e8ff' }
  };

  // 8 stylized empty-slot blueprint previews (shown only when preview toggle is on & catalog is empty)
  const BLUEPRINT_SLOTS = [
    { id: 'slot-01', slotNum: '01', category: 'experimental', size: '2x2', theme: 'cyan', pattern: 'orbits', zh: '首发精选展位 #01', en: 'Featured Slot #01' },
    { id: 'slot-02', slotNum: '02', category: 'action', size: '2x1', theme: 'coral', pattern: 'prisms', zh: '横向主打展位 #02', en: 'Spotlight Slot #02' },
    { id: 'slot-03', slotNum: '03', category: 'arcade', size: '1x1', theme: 'lime', pattern: 'grid', zh: '街机展位 #03', en: 'Arcade Slot #03' },
    { id: 'slot-04', slotNum: '04', category: 'puzzle', size: '1x1', theme: 'mint', pattern: 'rings', zh: '解谜展位 #04', en: 'Puzzle Slot #04' },
    { id: 'slot-05', slotNum: '05', category: 'strategy', size: '1x1', theme: 'amber', pattern: 'blocks', zh: '策略展位 #05', en: 'Strategy Slot #05' },
    { id: 'slot-06', slotNum: '06', category: 'chill', size: '2x1', theme: 'violet', pattern: 'waves', zh: '休闲宽屏展位 #06', en: 'Chill Wide Slot #06' },
    { id: 'slot-07', slotNum: '07', category: 'arcade', size: '1x1', theme: 'lime', pattern: 'orbits', zh: '创意展位 #07', en: 'Indie Slot #07' },
    { id: 'slot-08', slotNum: '08', category: 'action', size: '1x1', theme: 'coral', pattern: 'waves', zh: '动作展位 #08', en: 'Action Slot #08' }
  ];

  const I18N = {
    zh: {
      brandTag: 'ARCADE HUB',
      navHome: '发现大厅',
      navRecent: '最近游玩',
      navFav: '我的收藏',
      navCategories: '游戏分类',
      addGame: '添加游戏',
      searchPlaceholder: '搜索游戏名称、标签或玩法… (按 / 聚焦)',
      randomGame: '手气不错',
      randomTip: '随机打开一款游戏',
      blueprintToggle: '预览占位展位',
      sortFeatured: '推荐排序',
      sortNewest: '最新上架',
      sortPopular: '最多游玩',
      sortAZ: '名称 A-Z',
      allChip: '全部',
      footerNote: '纯静态小游戏聚合站 · 零依赖 · 随时一键部署上线',
      manageCatalog: '管理游戏清单',
      previewPlayer: '预览影院播放器',
      backHome: '返回大厅',
      previewBadge: 'THEATER PLAYER PREVIEW',
      previewHeading: '影院游玩容器已就绪',
      previewDesc: '你的任何 HTML5 / Canvas / Godot Web / Unity WebGL 游戏都会在这里丝滑运行，自动支持全屏、影院模式、一键重启与键盘焦点接管。',
      addGameNow: '现在导入第一款游戏',
      testFullscreen: '测试全屏效果',
      playNow: '立即开玩',
      restartGame: '重新加载游戏',
      theaterMode: '切换影院宽屏',
      fullscreen: '全屏游玩',
      aboutGame: '关于这款游戏',
      controlsTitle: '操作方式',
      upNext: '更多推荐',
      studioTitle: '添加与管理小游戏',
      tabDrop: '导入单个 HTML 游戏',
      tabFolder: '登记本地游戏目录',
      tabManage: '清单与导出部署',
      dropTitle: '把任意 .html 小游戏拖到这里，或点击选择',
      dropSub: '支持即刻在大厅中生成卡片并游玩（保存在浏览器本地，无需配置服务器）',
      fieldTitle: '游戏名称',
      fieldCategory: '分类',
      fieldSize: '卡片尺寸',
      fieldAuthor: '作者',
      fieldDesc: '简介',
      fieldControls: '按键说明（逗号分隔）',
      fieldCover: '自定义封面图（可选）',
      fieldPath: '入口路径 (相对网址)',
      fieldTags: '标签（逗号分隔）',
      btnImportPlay: '导入并上架大厅',
      btnRegisterGame: '登记到大厅',
      folderTip: '适合多文件游戏（HTML + JS + CSS / Godot / Unity WebGL）：把游戏文件夹放进 <code>games/</code> 目录，然后在这里填写入口路径。',
      manageTip: '将本地登记的游戏导出为 <code>catalog.js</code>，直接替换网站根目录文件即可部署到 GitHub Pages / Vercel / Cloudflare Pages。',
      exportCatalog: '下载 catalog.js',
      copyCatalog: '复制代码',
      heroReadyBadge: 'PORTAL ONLINE · 随时开建',
      heroEmptyTitle: '你的专属小游戏网站，已准备就绪。',
      heroEmptyDesc: '参考 Poki 与 CrazyGames 打造的极速纯静态游戏大厅。以后我们每做出一款新游戏，丢进 games/ 文件夹或直接拖入网页，就能立刻拥有独立封面、搜索分类与全屏影院游玩页。',
      heroAddFirst: '导入第一款游戏',
      heroPreviewBtn: '体验影院播放器',
      statInstalled: '已上架游戏',
      statCategories: '内置分区',
      statReady: '部署就绪',
      sectionDiscover: '探索游戏',
      sectionBlueprint: '大厅展位预览',
      sectionRecent: '最近游玩',
      sectionFav: '我的收藏',
      sectionSearch: '搜索结果',
      slotFill: '＋ 填入',
      slotSub: '点击预览影院页 · 右上角可填入游戏',
      playsSuffix: '次游玩',
      emptyNoGamesTitle: '大厅目前还没有上架游戏',
      emptyNoGamesDesc: '点击右上角「+ 添加游戏」可直接拖入任意 .html 文件，或者开启右上角「预览占位展位」查看完整 Bento 排版效果。',
      emptySearchTitle: '没有找到匹配的游戏',
      emptySearchDesc: '试试换个关键词，或者清空搜索框查看全部展位。',
      emptyFavTitle: '还没有收藏任何游戏',
      emptyFavDesc: '游玩时点一下爱心 ♡，喜欢的小游戏就会出现在这里。',
      emptyRecentTitle: '最近游玩记录为空',
      emptyRecentDesc: '打开任意一款游戏开始玩，它会自动记录在这里方便下次继续。',
      toastImported: '已成功上架到大厅！',
      toastRegistered: '已登记到本地大厅！记得可在「清单与导出」下载 catalog.js',
      toastDeleted: '已移除该条目',
      toastCopied: 'catalog.js 代码已复制到剪贴板',
      toastDownloaded: '已下载 catalog.js',
      toastNoHtml: '请先选择或拖入一个 .html 文件',
      toastNoGamesRandom: '还没有可游玩的游戏，已为你打开影院播放器预览',
      manageEmpty: '还没有手动登记的游戏。可以在前两个标签页导入或登记！',
      badgeLocalHtml: '本地导入 HTML',
      badgeFolder: '目录游戏',
      badgeCatalog: 'catalog.js 内置',
      removeBtn: '移除',
      heroFeaturedBadge: '精选推荐',
      playFeatured: '立即开玩',
      loadingGame: '正在加载游戏…',
      favoriteBtn: '收藏',
      favoritedBtn: '已收藏',
      inputPc: '⌨ PC',
      inputTouch: '👆 触控',
      inputPcLong: '⌨ 键鼠操作',
      inputTouchLong: '👆 键鼠 / 触控可用',
      playedHerePrefix: '本机游玩',
      playedHereSuffix: '次',
      serverRequiredNote: '该游戏为 Godot Web 导出，浏览器会拦截直接从 file:// 加载。请双击文件夹中的 Start PLAYGRID.command（或运行 python3 -m http.server 8080）打开 http://localhost:8080 游玩。'
    },
    en: {
      brandTag: 'ARCADE HUB',
      navHome: 'Discover',
      navRecent: 'Recently Played',
      navFav: 'Favorites',
      navCategories: 'Categories',
      addGame: 'Add Game',
      searchPlaceholder: 'Search games, tags, or genres… (Press /)',
      randomGame: 'Surprise Me',
      randomTip: 'Open a random game',
      blueprintToggle: 'Preview Empty Slots',
      sortFeatured: 'Featured',
      sortNewest: 'Newest',
      sortPopular: 'Most Played',
      sortAZ: 'Title A-Z',
      allChip: 'All',
      footerNote: 'Pure static web arcade · Zero dependencies · Deploy anywhere',
      manageCatalog: 'Manage Catalog',
      previewPlayer: 'Preview Theater Player',
      backHome: 'Back to Lobby',
      previewBadge: 'THEATER PLAYER PREVIEW',
      previewHeading: 'Theater Player Ready',
      previewDesc: 'Any HTML5, Canvas, Godot Web, or Unity WebGL game launches seamlessly right here with fullscreen, theater mode, instant restart, and keyboard focus handoff.',
      addGameNow: 'Import Your First Game',
      testFullscreen: 'Test Fullscreen',
      playNow: 'Play Now',
      restartGame: 'Restart Game',
      theaterMode: 'Toggle Theater Mode',
      fullscreen: 'Fullscreen',
      aboutGame: 'About This Game',
      controlsTitle: 'Controls',
      upNext: 'Up Next',
      studioTitle: 'Add & Manage Games',
      tabDrop: 'Import Single HTML',
      tabFolder: 'Link Game Folder',
      tabManage: 'Catalog & Export',
      dropTitle: 'Drop any .html game here, or click to browse',
      dropSub: 'Instantly creates a playable card stored locally in your browser — no server required.',
      fieldTitle: 'Game Title',
      fieldCategory: 'Category',
      fieldSize: 'Card Size',
      fieldAuthor: 'Author',
      fieldDesc: 'Short Description',
      fieldControls: 'Controls (comma separated)',
      fieldCover: 'Custom Cover Image (optional)',
      fieldPath: 'Entry Path (relative URL)',
      fieldTags: 'Tags (comma separated)',
      btnImportPlay: 'Import to Lobby',
      btnRegisterGame: 'Register Game',
      folderTip: 'Best for multi-file games (HTML+JS+CSS, Godot, Unity WebGL): place your game folder inside <code>games/</code> and enter its entry path below.',
      manageTip: 'Export your registered games into <code>catalog.js</code> and replace the file in your site root to deploy on GitHub Pages, Vercel, or Cloudflare Pages.',
      exportCatalog: 'Download catalog.js',
      copyCatalog: 'Copy Code',
      heroReadyBadge: 'PORTAL ONLINE · READY TO BUILD',
      heroEmptyTitle: 'Your Web Arcade Portal is Ready.',
      heroEmptyDesc: 'A fast, Poki & CrazyGames-inspired static portal built for your original games. Whenever we make a new game, drop it into games/ or drag it here for instant cards, filters, and theater playback.',
      heroAddFirst: 'Add First Game',
      heroPreviewBtn: 'Preview Theater Player',
      statInstalled: 'Games Live',
      statCategories: 'Categories',
      statReady: 'Deploy Ready',
      sectionDiscover: 'Discover Games',
      sectionBlueprint: 'Portal Layout Blueprint',
      sectionRecent: 'Recently Played',
      sectionFav: 'Favorites',
      sectionSearch: 'Search Results',
      slotFill: '＋ Fill',
      slotSub: 'Click to preview player · Fill anytime',
      playsSuffix: 'plays',
      emptyNoGamesTitle: 'No Games Installed Yet',
      emptyNoGamesDesc: 'Click "+ Add Game" to drag in any .html game, or turn on "Preview Empty Slots" to explore the Bento layout.',
      emptySearchTitle: 'No Matching Games',
      emptySearchDesc: 'Try another keyword or clear your search filter.',
      emptyFavTitle: 'No Favorites Yet',
      emptyFavDesc: 'Hit the heart icon while playing to pin your favorites here.',
      emptyRecentTitle: 'No Recent Games',
      emptyRecentDesc: 'Launch any game and it will automatically appear here.',
      toastImported: 'Game imported to lobby!',
      toastRegistered: 'Game registered! Export catalog.js in Manage tab before deploying.',
      toastDeleted: 'Entry removed',
      toastCopied: 'catalog.js copied to clipboard',
      toastDownloaded: 'catalog.js downloaded',
      toastNoHtml: 'Please select or drop an .html file first',
      toastNoGamesRandom: 'No games added yet — opened Theater Player preview',
      manageEmpty: 'No custom games added yet. Use the first two tabs to import or register one!',
      badgeLocalHtml: 'Local HTML',
      badgeFolder: 'Folder Game',
      badgeCatalog: 'catalog.js',
      removeBtn: 'Remove',
      heroFeaturedBadge: 'FEATURED PICK',
      playFeatured: 'Play Now',
      loadingGame: 'Loading game…',
      favoriteBtn: 'Save',
      favoritedBtn: 'Saved',
      inputPc: '⌨ PC',
      inputTouch: '👆 Touch',
      inputPcLong: '⌨ Keyboard & Mouse',
      inputTouchLong: '👆 Mouse & Touch Ready',
      playedHerePrefix: 'Played',
      playedHereSuffix: '× here',
      serverRequiredNote: 'This Godot Web export cannot load over file:// due to browser security. Double-click Start PLAYGRID.command (or run python3 -m http.server 8080) and open http://localhost:8080 to play.'
    }
  };

  // =========================================================================
  // PURE HELPERS & PROCEDURAL VECTOR COVER ART
  // =========================================================================
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(str) {
    const s = String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return s || 'game-' + Math.random().toString(36).slice(2, 7);
  }

  function hashStr(str) {
    let h = 2166136261;
    const s = String(str || 'playgrid');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function generateCoverSVG(themeName, patternName, seedStr) {
    const t = THEMES[themeName] || THEMES.lime;
    const h = hashStr(seedStr || 'slot');
    const gid = 'g_' + (h % 999999);
    const rot = (h % 60) - 30;
    let shapes = '';

    if (patternName === 'orbits') {
      shapes = `
        <circle cx="290" cy="110" r="105" fill="none" stroke="${t.a}" stroke-opacity="0.28" stroke-width="1.8"/>
        <circle cx="290" cy="110" r="68" fill="none" stroke="${t.b}" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="10 8"/>
        <circle cx="290" cy="110" r="24" fill="${t.a}" fill-opacity="0.9"/>
        <circle cx="222" cy="128" r="7" fill="${t.b}"/>
        <circle cx="348" cy="64" r="5" fill="#fff" fill-opacity="0.8"/>
      `;
    } else if (patternName === 'prisms') {
      shapes = `
        <g transform="rotate(${rot} 210 110)">
          <polygon points="150,175 235,30 320,175" fill="none" stroke="${t.a}" stroke-width="2.2" stroke-opacity="0.75"/>
          <polygon points="188,162 248,58 308,162" fill="${t.a}" fill-opacity="0.16" stroke="${t.b}" stroke-width="1.4"/>
          <line x1="70" y1="125" x2="360" y2="95" stroke="${t.b}" stroke-opacity="0.55" stroke-width="1.6"/>
        </g>
      `;
    } else if (patternName === 'grid') {
      shapes = `
        <path d="M0 155 L400 155 M0 185 L400 185 M40 125 L0 220 M120 125 L95 220 M200 125 L200 220 M280 125 L305 220 M360 125 L400 220"
              stroke="${t.a}" stroke-opacity="0.34" stroke-width="1.4"/>
        <circle cx="200" cy="108" r="36" fill="${t.a}" fill-opacity="0.22" stroke="${t.a}" stroke-width="2"/>
        <polygon points="190,94 218,108 190,122" fill="${t.a}"/>
      `;
    } else if (patternName === 'waves') {
      shapes = `
        <path d="M-10 140 Q 95 75, 200 135 T 410 120" fill="none" stroke="${t.a}" stroke-width="2.4" stroke-opacity="0.78"/>
        <path d="M-10 165 Q 95 105, 200 160 T 410 148" fill="none" stroke="${t.b}" stroke-width="1.8" stroke-opacity="0.5"/>
        <path d="M-10 190 Q 95 135, 200 185 T 410 175" fill="none" stroke="#ffffff" stroke-width="1.1" stroke-opacity="0.22"/>
      `;
    } else if (patternName === 'blocks') {
      shapes = `
        <g transform="translate(210 105)">
          <rect x="-78" y="-44" width="52" height="52" rx="10" fill="${t.a}" fill-opacity="0.22" stroke="${t.a}" stroke-width="1.8"/>
          <rect x="-14" y="-62" width="60" height="60" rx="12" fill="${t.b}" fill-opacity="0.28" stroke="${t.b}" stroke-width="1.8"/>
          <rect x="42" y="-12" width="44" height="44" rx="9" fill="#ffffff" fill-opacity="0.08" stroke="${t.a}" stroke-opacity="0.5" stroke-width="1.4"/>
        </g>
      `;
    } else {
      shapes = `
        <circle cx="200" cy="110" r="88" fill="none" stroke="${t.a}" stroke-opacity="0.22" stroke-width="1.5"/>
        <circle cx="200" cy="110" r="56" fill="none" stroke="${t.b}" stroke-opacity="0.48" stroke-width="2"/>
        <circle cx="200" cy="110" r="26" fill="none" stroke="${t.a}" stroke-opacity="0.88" stroke-width="2.2"/>
      `;
    }

    return `<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${t.bg1}"/>
          <stop offset="100%" stop-color="${t.bg2}"/>
        </linearGradient>
        <radialGradient id="${gid}_r" cx="72%" cy="28%" r="68%">
          <stop offset="0%" stop-color="${t.a}" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="${t.a}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="400" height="225" fill="url(#${gid})"/>
      <rect width="400" height="225" fill="url(#${gid}_r)"/>
      ${shapes}
    </svg>`;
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
      author: g.author || 'Creator',
      desc: g.desc || '',
      descZh: g.descZh || g.desc || '',
      tags: g.tags || [],
      controls: g.controls || [],
      cover: g.cover || '',
      theme: g.theme || 'lime',
      pattern: g.pattern || 'orbits',
      requiresServer: !!g.requiresServer,
      addedAt: g.addedAt || new Date().toISOString().slice(0, 10)
    }));

    return [
      '// PLAYGRID — Exported Game Catalog (drop into site root before deploying)',
      '(function (global) {',
      "  'use strict';",
      '',
      '  global.PLAYGRID_CATALOG = ' + JSON.stringify(clean, null, 2).replace(/\n/g, '\n  ') + ';',
      "})(typeof window !== 'undefined' ? window : globalThis);",
      ''
    ].join('\n');
  }

  global.PLAYGRID_CORE = {
    CATEGORIES,
    THEMES,
    BLUEPRINT_SLOTS,
    I18N,
    escapeHtml,
    slugify,
    generateCoverSVG,
    serializeCatalogJS
  };

  if (typeof document === 'undefined') return;

  // =========================================================================
  // LOCAL STORAGE & INDEXEDDB STORE (for imported single-HTML games)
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
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE);
            }
          };
          req.onsuccess = () => {
            this._db = req.result;
            resolve(this._db);
          };
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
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
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) {
          resolve();
        }
      });
    },

    async get(id) {
      if (this._mem[id]) return this._mem[id];
      const db = await this.open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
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
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) {
          resolve();
        }
      });
    }
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  // =========================================================================
  // MAIN PORTAL APPLICATION
  // =========================================================================
  class PlayGridApp {
    constructor() {
      const savedState = readJson(LS_STATE, {});
      this.state = {
        lang: savedState.lang || 'zh',
        collapsed: !!savedState.collapsed,
        showBlueprint: savedState.showBlueprint !== undefined ? !!savedState.showBlueprint : true,
        favorites: savedState.favorites || {},
        likes: savedState.likes || {},
        plays: savedState.plays || {},
        recent: savedState.recent || []
      };

      // Custom games registered via Studio modal (local HTML or folder links)
      this.customGames = readJson(LS_CUSTOM, []);

      // Active navigation & filters
      this.route = 'home'; // home | recent | favorites | category | play | preview
      this.activeCategory = null;
      this.activeGameId = null;
      this.previewSlotId = null;
      this.searchQuery = '';
      this.sortBy = 'featured';
      this.theaterMode = false;
      this.activeBlobUrl = null;
      this.pendingDropFile = null;
      this.pendingDropHtml = null;
      this.toastTimer = null;
      this.heroIndex = 0;
      this.heroTimer = null;
      this.heroPaused = false;
      this.loaderTimer = null;

      this._cacheEls();
      this._populateSelects();
      this._bindEvents();
      this._applySidebarState();
      this._applyI18n();
      this._handleHashChange();
    }

    _cacheEls() {
      this.elShell = document.getElementById('shell');
      this.elCatNav = document.getElementById('category-nav');
      this.elChipStrip = document.getElementById('chip-strip');
      this.elHero = document.getElementById('hero-slot');
      this.elGrid = document.getElementById('game-grid');
      this.elEmpty = document.getElementById('empty-state');
      this.elSectionTitle = document.getElementById('section-title');
      this.elSectionCount = document.getElementById('section-count');
      this.elSearch = document.getElementById('search-input');
      this.elSort = document.getElementById('sort-select');
      this.elBlueprintToggle = document.getElementById('toggle-blueprint');
      this.elBlueprintWrap = document.getElementById('blueprint-toggle-wrap');
      this.elBadgeRecent = document.getElementById('badge-recent');
      this.elBadgeFav = document.getElementById('badge-fav');

      this.elViewDiscover = document.getElementById('view-discover');
      this.elViewPlayer = document.getElementById('view-player');
      this.elPlayerLayout = document.getElementById('player-layout');
      this.elStageBox = document.getElementById('stage-box');
      this.elIframe = document.getElementById('game-iframe');
      this.elStageLoader = document.getElementById('stage-loader');
      this.elPreviewStage = document.getElementById('preview-stage');
      this.elPlayCurtain = document.getElementById('play-curtain');
      this.elCurtainBg = document.getElementById('curtain-bg');
      this.elCurtainTitle = document.getElementById('curtain-title');
      this.elCurtainServerNote = document.getElementById('curtain-server-note');

      this.elCrumbCat = document.getElementById('player-crumb-cat');
      this.elCrumbTitle = document.getElementById('player-crumb-title');
      this.elDockAvatar = document.getElementById('dock-avatar');
      this.elDockTitle = document.getElementById('dock-title');
      this.elDockAuthor = document.getElementById('dock-author');
      this.elDockPlays = document.getElementById('dock-plays');
      this.elBtnFav = document.getElementById('btn-fav');
      this.elFavHeart = document.getElementById('fav-heart');
      this.elFavLabel = document.getElementById('fav-label');
      this.elInfoDesc = document.getElementById('info-desc');
      this.elInfoTags = document.getElementById('info-tags');
      this.elInfoControls = document.getElementById('info-controls');
      this.elRelatedGrid = document.getElementById('related-grid');

      this.elStudioModal = document.getElementById('studio-modal');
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

    getCatMeta(catId) {
      return CATEGORIES.find((c) => c.id === catId) || CATEGORIES[2];
    }

    getCatLabel(catId) {
      const c = this.getCatMeta(catId);
      return this.state.lang === 'zh' ? c.zh : c.en;
    }

    getGameTitle(g) {
      return this.state.lang === 'zh' ? (g.titleZh || g.title) : (g.title || g.titleZh);
    }

    getGameDesc(g) {
      return this.state.lang === 'zh' ? (g.descZh || g.desc || '') : (g.desc || g.descZh || '');
    }

    getGameHighlight(g) {
      if (this.state.lang === 'zh' && g.highlightZh) return g.highlightZh;
      if (g.highlight) return g.highlight;
      const tags = (g.tags || []).filter((tg) => tg && tg.toLowerCase() !== 'tutorial').slice(0, 2);
      return tags.length ? tags.join(' · ') : (g.author || 'PLAYGRID');
    }

    getInputBadge(g, longForm) {
      const isTouch = g.input === 'touch';
      if (longForm) return this.t(isTouch ? 'inputTouchLong' : 'inputPcLong');
      return this.t(isTouch ? 'inputTouch' : 'inputPc');
    }

    isNewGame(g) {
      return String(g.addedAt || '') >= '2026-12-23';
    }

    renderCoverArt(g, altText) {
      const cat = this.getCatMeta(g.category);
      const fallbackSvg = generateCoverSVG(g.theme || cat.theme, g.pattern || 'orbits', g.id);
      if (g.cover) {
        return `<img src="${escapeHtml(g.cover)}" alt="${escapeHtml(altText || '')}" loading="lazy" decoding="async" /><div class="cover-fallback hidden">${fallbackSvg}</div>`;
      }
      return fallbackSvg;
    }

    _wireImageFallbacks(root) {
      if (!root) return;
      root.querySelectorAll('img').forEach((img) => {
        img.addEventListener('error', () => {
          img.style.display = 'none';
          const fb = img.nextElementSibling;
          if (fb && fb.classList.contains('cover-fallback')) fb.classList.remove('hidden');
        }, { once: true });
      });
    }

    getAllGames() {
      const builtIn = (global.PLAYGRID_CATALOG || []).map((g) => Object.assign({ _source: 'catalog' }, g));
      const byId = new Map();
      builtIn.forEach((g) => byId.set(g.id, g));
      this.customGames.forEach((g) => byId.set(g.id, g));
      return Array.from(byId.values());
    }

    saveState() {
      writeJson(LS_STATE, this.state);
    }

    saveCustomGames() {
      writeJson(LS_CUSTOM, this.customGames);
    }

    _populateSelects() {
      const opts = CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(this.state.lang === 'zh' ? c.zh : c.en)}</option>`).join('');
      document.getElementById('drop-cat').innerHTML = opts;
      document.getElementById('folder-cat').innerHTML = opts;
      this.elBlueprintToggle.checked = this.state.showBlueprint;
    }

    _applySidebarState() {
      this.elShell.classList.toggle('collapsed', this.state.collapsed);
    }

    _applyI18n() {
      document.documentElement.lang = this.state.lang === 'zh' ? 'zh-CN' : 'en';
      document.getElementById('lang-label').textContent = this.state.lang === 'zh' ? 'EN' : '中文';

      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        const val = this.t(key);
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

    _bindEvents() {
      window.addEventListener('hashchange', () => this._handleHashChange());

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName || '').toLowerCase();
        if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
          e.preventDefault();
          if (this.route === 'play' || this.route === 'preview') {
            location.hash = '#/';
          }
          this.elSearch.focus();
        } else if (e.key === 'Escape') {
          if (!this.elStudioModal.classList.contains('hidden')) {
            this._closeStudio();
          }
          this.elShell.classList.remove('mobile-open');
        }
      });

      // Sidebar toggle & mobile menu
      document.getElementById('btn-sidebar-toggle').addEventListener('click', () => {
        this.state.collapsed = !this.state.collapsed;
        this.saveState();
        this._applySidebarState();
      });
      document.getElementById('btn-mobile-menu').addEventListener('click', () => {
        this.elShell.classList.toggle('mobile-open');
      });

      // Static sidebar routes
      document.querySelectorAll('.nav-item[data-route]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = btn.dataset.route;
          this.elShell.classList.remove('mobile-open');
          location.hash = r === 'home' ? '#/' : `#/${r}`;
        });
      });

      // Search & Sort & Blueprint toggle
      this.elSearch.addEventListener('input', () => {
        this.searchQuery = this.elSearch.value.trim();
        if (this.route === 'play' || this.route === 'preview') {
          location.hash = '#/';
        } else {
          this._renderDiscover();
        }
      });

      this.elSort.addEventListener('change', () => {
        this.sortBy = this.elSort.value;
        this._renderDiscover();
      });

      this.elBlueprintToggle.addEventListener('change', () => {
        this.state.showBlueprint = this.elBlueprintToggle.checked;
        this.saveState();
        this._renderDiscover();
      });

      // Topbar actions
      document.getElementById('btn-lang').addEventListener('click', () => {
        this.state.lang = this.state.lang === 'zh' ? 'en' : 'zh';
        this.saveState();
        this._applyI18n();
        this._renderAll();
      });

      document.getElementById('btn-random').addEventListener('click', () => {
        const games = this.getAllGames();
        if (!games.length) {
          this.showToast(this.t('toastNoGamesRandom'));
          location.hash = '#/preview/slot-01';
          return;
        }
        const pick = games[Math.floor(Math.random() * games.length)];
        location.hash = '#/play/' + encodeURIComponent(pick.id);
      });

      // Studio triggers
      ['btn-open-studio', 'btn-open-studio-side', 'btn-footer-studio', 'btn-preview-add'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => this._openStudio('drop'));
      });
      document.getElementById('btn-footer-preview').addEventListener('click', () => {
        location.hash = '#/preview/slot-01';
      });
      document.getElementById('btn-close-studio').addEventListener('click', () => this._closeStudio());
      document.getElementById('studio-backdrop').addEventListener('click', () => this._closeStudio());

      // Player view buttons
      document.getElementById('btn-back-home').addEventListener('click', () => {
        location.hash = '#/';
      });
      document.getElementById('btn-launch-iframe').addEventListener('click', () => this._launchActiveIframe());
      document.getElementById('btn-reload-game').addEventListener('click', () => this._reloadActiveGame());
      document.getElementById('btn-theater').addEventListener('click', () => {
        this.theaterMode = !this.theaterMode;
        this.elPlayerLayout.classList.toggle('theater', this.theaterMode);
      });
      document.getElementById('btn-fullscreen').addEventListener('click', () => this._requestFullscreen());
      document.getElementById('btn-preview-fs').addEventListener('click', () => this._requestFullscreen());

      this.elBtnFav.addEventListener('click', () => {
        if (!this.activeGameId) return;
        this._toggleFavorite(this.activeGameId);
        this._updatePlayerMetaBar();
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

      // Studio tabs
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => this._switchStudioTab(btn.dataset.tab));
      });

      // Dropzone events
      this.elDropzone.addEventListener('click', () => this.elFileInput.click());
      this.elFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) this._handleDroppedFile(e.target.files[0]);
      });
      this.elDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        this.elDropzone.classList.add('dragover');
      });
      this.elDropzone.addEventListener('dragleave', () => {
        this.elDropzone.classList.remove('dragover');
      });
      this.elDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        this.elDropzone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          this._handleDroppedFile(e.dataTransfer.files[0]);
        }
      });

      // Studio Form 1: Import single HTML
      document.getElementById('form-drop').addEventListener('submit', (e) => {
        e.preventDefault();
        this._submitDropGame();
      });

      // Studio Form 2: Register folder game
      document.getElementById('form-folder').addEventListener('submit', (e) => {
        e.preventDefault();
        this._submitFolderGame();
      });

      // Export / Copy catalog.js
      document.getElementById('btn-export-catalog').addEventListener('click', () => this._downloadCatalog());
      document.getElementById('btn-copy-catalog').addEventListener('click', () => this._copyCatalog());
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
        this.previewSlotId = null;
      } else if (parts[0] === 'preview') {
        this.route = 'preview';
        this.activeGameId = null;
        this.previewSlotId = parts[1] || 'slot-01';
      } else if (parts[0] === 'category' && parts[1]) {
        this.route = 'category';
        this.activeCategory = parts[1];
        this.activeGameId = null;
      } else if (parts[0] === 'recent') {
        this.route = 'recent';
        this.activeCategory = null;
        this.activeGameId = null;
      } else if (parts[0] === 'favorites') {
        this.route = 'favorites';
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

    _stopHeroTimer() {
      if (this.heroTimer) {
        clearInterval(this.heroTimer);
        this.heroTimer = null;
      }
    }

    _renderAll() {
      this._renderSidebar();
      if (this.route === 'play' || this.route === 'preview') {
        this._stopHeroTimer();
        this.elViewDiscover.classList.add('hidden');
        this.elViewPlayer.classList.remove('hidden');
        if (this.route === 'play') this._renderPlayer();
        else this._renderPlayerPreview();
      } else {
        this.elViewPlayer.classList.add('hidden');
        this.elViewDiscover.classList.remove('hidden');
        this._renderDiscover();
      }
    }

    // =========================================================================
    // SIDEBAR & CHIPS
    // =========================================================================
    _renderSidebar() {
      const games = this.getAllGames();
      const favCount = games.filter((g) => this.state.favorites[g.id]).length;
      const recCount = this.state.recent.filter((id) => games.some((g) => g.id === id)).length;
      this.elBadgeFav.textContent = favCount;
      this.elBadgeRecent.textContent = recCount;

      document.querySelectorAll('.nav-item[data-route]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.route === this.route);
      });

      this.elCatNav.innerHTML = CATEGORIES.map((c) => {
        const cnt = games.filter((g) => g.category === c.id).length;
        const active = this.route === 'category' && this.activeCategory === c.id;
        return `<button class="nav-item ${active ? 'active' : ''}" data-cat="${c.id}">
          <span class="nav-dot" style="background:${c.color};color:${c.color}"></span>
          <span class="nav-label">${escapeHtml(this.state.lang === 'zh' ? c.zh : c.en)}</span>
          <span class="nav-badge">${cnt}</span>
        </button>`;
      }).join('');

      this.elCatNav.querySelectorAll('.nav-item[data-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.elShell.classList.remove('mobile-open');
          location.hash = '#/category/' + btn.dataset.cat;
        });
      });

      // Horizontal category quick chips
      const allActive = this.route === 'home';
      this.elChipStrip.innerHTML =
        `<button class="chip ${allActive ? 'active' : ''}" data-chip="all">${escapeHtml(this.t('allChip'))}</button>` +
        CATEGORIES.map((c) => {
          const active = this.route === 'category' && this.activeCategory === c.id;
          return `<button class="chip ${active ? 'active' : ''}" data-chip="${c.id}">
            <span style="width:7px;height:7px;border-radius:50%;background:${c.color};display:inline-block"></span>
            ${escapeHtml(this.state.lang === 'zh' ? c.zh : c.en)}
          </button>`;
        }).join('');

      this.elChipStrip.querySelectorAll('.chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ch = btn.dataset.chip;
          location.hash = ch === 'all' ? '#/' : '#/category/' + ch;
        });
      });
    }

    // =========================================================================
    // DISCOVER VIEW (HERO + BENTO GRID)
    // =========================================================================
    _renderDiscover() {
      const allGames = this.getAllGames();
      this.elBlueprintWrap.classList.toggle('hidden', allGames.length > 0);

      // Hero banner only on clean Home (without active search)
      if (this.route === 'home' && !this.searchQuery) {
        this.elHero.classList.remove('hidden');
        this._renderHero(allGames);
      } else {
        this._stopHeroTimer();
        this.elHero.classList.add('hidden');
      }

      // Filter real games
      let list = allGames.slice();
      if (this.route === 'category' && this.activeCategory) {
        list = list.filter((g) => g.category === this.activeCategory);
      } else if (this.route === 'favorites') {
        list = list.filter((g) => this.state.favorites[g.id]);
      } else if (this.route === 'recent') {
        const order = this.state.recent;
        list = order.map((id) => allGames.find((g) => g.id === id)).filter(Boolean);
      }

      if (this.searchQuery) {
        const q = this.searchQuery.toLowerCase();
        list = list.filter((g) => {
          const hay = [g.title, g.titleZh, g.desc, g.descZh, g.author, g.category, ...(g.tags || [])]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        });
      }

      // Sort
      if (this.route !== 'recent') {
        if (this.sortBy === 'newest') {
          list.sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
        } else if (this.sortBy === 'popular') {
          list.sort((a, b) => (this.state.plays[b.id] || 0) - (this.state.plays[a.id] || 0));
        } else if (this.sortBy === 'az') {
          list.sort((a, b) => this.getGameTitle(a).localeCompare(this.getGameTitle(b)));
        } else {
          list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        }
      }

      // Section Heading
      if (this.searchQuery) {
        this.elSectionTitle.textContent = `${this.t('sectionSearch')}: "${this.searchQuery}"`;
      } else if (this.route === 'category') {
        this.elSectionTitle.textContent = this.getCatLabel(this.activeCategory);
      } else if (this.route === 'favorites') {
        this.elSectionTitle.textContent = this.t('sectionFav');
      } else if (this.route === 'recent') {
        this.elSectionTitle.textContent = this.t('sectionRecent');
      } else if (allGames.length === 0 && this.state.showBlueprint) {
        this.elSectionTitle.textContent = this.t('sectionBlueprint');
      } else {
        this.elSectionTitle.textContent = this.t('sectionDiscover');
      }

      // Decide whether to show Blueprint placeholder slots when 0 real games exist
      const showBlueprintNow =
        allGames.length === 0 &&
        this.state.showBlueprint &&
        (this.route === 'home' || this.route === 'category') &&
        !this.searchQuery;

      if (showBlueprintNow) {
        let slots = BLUEPRINT_SLOTS.slice();
        if (this.route === 'category' && this.activeCategory) {
          slots = slots.filter((s) => s.category === this.activeCategory);
        }
        this.elSectionCount.textContent = `${slots.length} slots`;
        this.elEmpty.classList.add('hidden');
        this.elGrid.classList.remove('hidden');
        this.elGrid.innerHTML = slots.map((s) => this._renderBlueprintCard(s)).join('');
        this._bindBlueprintCardEvents();
        return;
      }

      this.elSectionCount.textContent = String(list.length);

      if (list.length === 0) {
        this.elGrid.classList.add('hidden');
        this.elEmpty.classList.remove('hidden');
        this._renderEmptyState();
      } else {
        this.elEmpty.classList.add('hidden');
        this.elGrid.classList.remove('hidden');
        this.elGrid.innerHTML = list.map((g) => this._renderGameCard(g)).join('');
        this._bindGameCardEvents(this.elGrid);
      }
    }

    _renderHero(allGames) {
      this._stopHeroTimer();
      if (allGames.length === 0) {
        const bgSvg = generateCoverSVG('lime', 'orbits', 'playgrid-hero');
        this.elHero.innerHTML = `
          <div class="hero-card">
            <div>
              <div class="hero-top-row">
                <div class="hero-eyebrow"><span class="pulse-dot"></span>${escapeHtml(this.t('heroReadyBadge'))}</div>
              </div>
              <h1 class="hero-title">${escapeHtml(this.t('heroEmptyTitle'))}</h1>
              <p class="hero-desc">${escapeHtml(this.t('heroEmptyDesc'))}</p>
              <div class="hero-actions">
                <button class="action-pill primary" id="hero-btn-add">＋ ${escapeHtml(this.t('heroAddFirst'))}</button>
                <button class="action-pill ghost" id="hero-btn-preview">▶ ${escapeHtml(this.t('heroPreviewBtn'))}</button>
              </div>
            </div>
            <div class="hero-visual">
              <div class="hero-visual-bg">${bgSvg}</div>
              <div class="hero-stat-grid">
                <div class="hero-stat">
                  <strong>0</strong>
                  <span>${escapeHtml(this.t('statInstalled'))}</span>
                </div>
                <div class="hero-stat">
                  <strong>${CATEGORIES.length}</strong>
                  <span>${escapeHtml(this.t('statCategories'))}</span>
                </div>
                <div class="hero-stat">
                  <strong style="color:var(--lime)">100%</strong>
                  <span>${escapeHtml(this.t('statReady'))}</span>
                </div>
              </div>
            </div>
          </div>`;
        document.getElementById('hero-btn-add').addEventListener('click', () => this._openStudio('drop'));
        document.getElementById('hero-btn-preview').addEventListener('click', () => {
          location.hash = '#/preview/slot-01';
        });
      } else {
        const featured = allGames.filter((g) => g.featured);
        const slides = featured.length ? featured : allGames.slice(0, 5);
        if (this.heroIndex >= slides.length) this.heroIndex = 0;
        const feat = slides[this.heroIndex];
        const art = this.renderCoverArt(feat, this.getGameTitle(feat));
        const tags = (feat.tags || []).slice(0, 4);
        const navHtml = slides.length > 1
          ? `<div class="hero-carousel-nav">
              <button class="hero-nav-btn" id="hero-prev" aria-label="Previous">‹</button>
              <div class="hero-dots">
                ${slides.map((s, idx) => `<button class="hero-dot ${idx === this.heroIndex ? 'active' : ''}" data-hero-dot="${idx}" aria-label="${escapeHtml(this.getGameTitle(s))}"></button>`).join('')}
              </div>
              <button class="hero-nav-btn" id="hero-next" aria-label="Next">›</button>
            </div>`
          : '';

        this.elHero.innerHTML = `
          <div class="hero-card" id="hero-card-wrap">
            <div>
              <div class="hero-top-row">
                <div class="hero-eyebrow"><span class="pulse-dot"></span>${escapeHtml(this.t('heroFeaturedBadge'))} · ${escapeHtml(this.getCatLabel(feat.category))}</div>
                <span class="hero-input-pill">${escapeHtml(this.getInputBadge(feat, true))}</span>
              </div>
              <h1 class="hero-title">${escapeHtml(this.getGameTitle(feat))}</h1>
              <p class="hero-desc">${escapeHtml(this.getGameDesc(feat) || 'Ready to play directly in your browser with zero installs.')}</p>
              ${tags.length ? `<div class="hero-tags">${tags.map((tg) => `<span class="hero-tag">#${escapeHtml(tg)}</span>`).join('')}</div>` : ''}
              <div class="hero-actions">
                <button class="action-pill primary" id="hero-btn-play">▶ ${escapeHtml(this.t('playFeatured'))}</button>
                ${navHtml}
              </div>
            </div>
            <div class="hero-visual" style="cursor:pointer" id="hero-visual-play">
              <div class="hero-visual-bg">${art}</div>
              <div class="hero-visual-scrim"></div>
              <div class="hero-play-pill">▶ ${escapeHtml(this.t('playFeatured'))}</div>
            </div>
          </div>`;

        this._wireImageFallbacks(this.elHero);

        const go = () => {
          location.hash = '#/play/' + encodeURIComponent(feat.id);
        };
        document.getElementById('hero-btn-play').addEventListener('click', go);
        document.getElementById('hero-visual-play').addEventListener('click', go);

        if (slides.length > 1) {
          const wrap = document.getElementById('hero-card-wrap');
          wrap.addEventListener('mouseenter', () => { this.heroPaused = true; });
          wrap.addEventListener('mouseleave', () => { this.heroPaused = false; });

          document.getElementById('hero-prev').addEventListener('click', () => {
            this.heroIndex = (this.heroIndex - 1 + slides.length) % slides.length;
            this._renderHero(allGames);
          });
          document.getElementById('hero-next').addEventListener('click', () => {
            this.heroIndex = (this.heroIndex + 1) % slides.length;
            this._renderHero(allGames);
          });
          this.elHero.querySelectorAll('[data-hero-dot]').forEach((dot) => {
            dot.addEventListener('click', () => {
              this.heroIndex = Number(dot.dataset.heroDot) || 0;
              this._renderHero(allGames);
            });
          });

          this.heroTimer = setInterval(() => {
            if (this.heroPaused || this.route !== 'home' || this.searchQuery) return;
            this.heroIndex = (this.heroIndex + 1) % slides.length;
            this._renderHero(this.getAllGames());
          }, 6500);
        }
      }
    }

    _renderBlueprintCard(slot) {
      const cat = this.getCatMeta(slot.category);
      const sizeClass = slot.size === '2x2' ? 'tile-2x2' : slot.size === '2x1' ? 'tile-2x1' : 'tile-1x1';
      const title = this.state.lang === 'zh' ? slot.zh : slot.en;
      return `
        <article class="game-tile is-blueprint ${sizeClass}" style="--tile-accent:${cat.color}" data-slot="${slot.id}" data-cat="${slot.category}" data-size="${slot.size}">
          <div class="tile-art">${generateCoverSVG(slot.theme, slot.pattern, slot.id)}</div>
          <div class="tile-sheen"></div>
          <div class="tile-scrim"></div>
          <div class="tile-top-bar">
            <span class="tile-pill">SLOT ${slot.slotNum} · ${escapeHtml(this.getCatLabel(slot.category))}</span>
            <button class="slot-cta" data-fill-slot="${slot.id}">${escapeHtml(this.t('slotFill'))}</button>
          </div>
          <div class="tile-body">
            <div>
              <div class="tile-title">${escapeHtml(title)}</div>
              <div class="tile-sub">${escapeHtml(this.t('slotSub'))}</div>
            </div>
            <div class="tile-play-badge">▶</div>
          </div>
        </article>`;
    }

    _bindBlueprintCardEvents() {
      this.elGrid.querySelectorAll('.game-tile.is-blueprint').forEach((card) => {
        card.addEventListener('click', (e) => {
          const fillBtn = e.target.closest('[data-fill-slot]');
          if (fillBtn) {
            e.stopPropagation();
            this._openStudio('drop', card.dataset.cat, card.dataset.size);
            return;
          }
          location.hash = '#/preview/' + card.dataset.slot;
        });
      });
    }

    _renderGameCard(g) {
      const cat = this.getCatMeta(g.category);
      const sizeClass = g.size === '2x2' ? 'tile-2x2' : g.size === '2x1' ? 'tile-2x1' : 'tile-1x1';
      const isFav = !!this.state.favorites[g.id];
      const plays = this.state.plays[g.id] || 0;
      const art = this.renderCoverArt(g, this.getGameTitle(g));
      const highlight = this.getGameHighlight(g);
      const subText = plays > 0 ? `${highlight} · ${plays} ${this.t('playsSuffix')}` : highlight;
      const newBadge = this.isNewGame(g) ? `<span class="tile-badge-new">NEW</span>` : '';

      return `
        <article class="game-tile ${sizeClass}" style="--tile-accent:${cat.color}" data-game-id="${escapeHtml(g.id)}">
          <div class="tile-art">${art}</div>
          <div class="tile-sheen"></div>
          <div class="tile-scrim"></div>
          <div class="tile-top-bar">
            <div class="tile-pill-group">
              <span class="tile-pill">${escapeHtml(this.getCatLabel(g.category))}</span>
              ${newBadge}
            </div>
            <div class="tile-top-right">
              <span class="tile-input-badge">${escapeHtml(this.getInputBadge(g, false))}</span>
              <button class="tile-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${escapeHtml(g.id)}" aria-label="Favorite">${isFav ? '♥' : '♡'}</button>
            </div>
          </div>
          <div class="tile-body">
            <div>
              <div class="tile-title">${escapeHtml(this.getGameTitle(g))}</div>
              <div class="tile-sub">${escapeHtml(subText)}</div>
            </div>
            <div class="tile-play-badge">▶</div>
          </div>
        </article>`;
    }

    _bindGameCardEvents(container) {
      this._wireImageFallbacks(container);
      container.querySelectorAll('.game-tile[data-game-id]').forEach((card) => {
        card.addEventListener('click', (e) => {
          const favBtn = e.target.closest('[data-fav-id]');
          if (favBtn) {
            e.stopPropagation();
            this._toggleFavorite(favBtn.dataset.favId);
            this._renderDiscover();
            return;
          }
          location.hash = '#/play/' + encodeURIComponent(card.dataset.gameId);
        });
      });
    }

    _renderEmptyState() {
      let ico = '✦';
      let title = this.t('emptyNoGamesTitle');
      let desc = this.t('emptyNoGamesDesc');
      if (this.searchQuery) {
        ico = '⌕';
        title = this.t('emptySearchTitle');
        desc = this.t('emptySearchDesc');
      } else if (this.route === 'favorites') {
        ico = '♡';
        title = this.t('emptyFavTitle');
        desc = this.t('emptyFavDesc');
      } else if (this.route === 'recent') {
        ico = '◷';
        title = this.t('emptyRecentTitle');
        desc = this.t('emptyRecentDesc');
      }

      this.elEmpty.innerHTML = `
        <div class="empty-icon">${ico}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(desc)}</p>
        <button class="action-pill primary" id="btn-empty-add">＋ ${escapeHtml(this.t('addGame'))}</button>
      `;
      document.getElementById('btn-empty-add').addEventListener('click', () => this._openStudio('drop'));
    }

    // =========================================================================
    // THEATER GAME PLAYER VIEW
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
      if (!this.elStageLoader) return;
      clearTimeout(this.loaderTimer);
      this.elStageLoader.classList.remove('hidden');
      this.loaderTimer = setTimeout(() => this._hideStageLoader(), 1800);
    }

    _hideStageLoader() {
      clearTimeout(this.loaderTimer);
      if (this.elStageLoader) this.elStageLoader.classList.add('hidden');
    }

    _renderPlayerPreview() {
      const slot = BLUEPRINT_SLOTS.find((s) => s.id === this.previewSlotId) || BLUEPRINT_SLOTS[0];
      const title = this.state.lang === 'zh' ? slot.zh : slot.en;
      this.elIframe.classList.add('hidden');
      this._hideStageLoader();
      this.elPlayCurtain.classList.add('hidden');
      this.elPreviewStage.classList.remove('hidden');

      this.elCrumbCat.textContent = this.getCatLabel(slot.category);
      this.elCrumbTitle.textContent = title;
      this.elDockAvatar.innerHTML = generateCoverSVG(slot.theme, slot.pattern, slot.id);
      this.elDockTitle.textContent = title;
      this.elDockAuthor.textContent = 'PLAYGRID';
      this.elDockPlays.textContent = this.getCatLabel(slot.category);
      this.elBtnFav.classList.remove('active');
      this.elFavHeart.textContent = '♡';
      if (this.elFavLabel) this.elFavLabel.textContent = this.t('favoriteBtn');

      this.elInfoDesc.textContent = this.t('previewDesc');
      this.elInfoTags.innerHTML = ['HTML5', 'Canvas', 'WebGL', 'FullScreen']
        .map((tg) => `<span class="tag-chip">#${escapeHtml(tg)}</span>`)
        .join('');
      this.elInfoControls.innerHTML = ['WASD / Arrows', 'Mouse', 'Space', 'Fullscreen ⛶']
        .map((c) => `<span class="ctrl-pill">${escapeHtml(c)}</span>`)
        .join('');

      // Related rail shows other blueprint slots
      const others = BLUEPRINT_SLOTS.filter((s) => s.id !== slot.id).slice(0, 4);
      this.elRelatedGrid.innerHTML = others.map((s) => this._renderBlueprintCard(s)).join('');
      this.elRelatedGrid.querySelectorAll('.game-tile.is-blueprint').forEach((card) => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('[data-fill-slot]')) {
            e.stopPropagation();
            this._openStudio('drop', card.dataset.cat, card.dataset.size);
            return;
          }
          location.hash = '#/preview/' + card.dataset.slot;
        });
      });
    }

    _renderPlayer() {
      const games = this.getAllGames();
      const game = games.find((g) => g.id === this.activeGameId);
      if (!game) {
        location.hash = '#/';
        return;
      }

      // Track recent & play count
      this.state.plays[game.id] = (this.state.plays[game.id] || 0) + 1;
      this.state.recent = [game.id, ...this.state.recent.filter((id) => id !== game.id)].slice(0, 12);
      this.saveState();

      this.elPreviewStage.classList.add('hidden');
      this.elIframe.classList.remove('hidden');

      const art = this.renderCoverArt(game, this.getGameTitle(game));
      const needsServerWarning = !!game.requiresServer && location.protocol === 'file:';

      this.elCurtainBg.innerHTML = art;
      this._wireImageFallbacks(this.elCurtainBg);
      this.elCurtainTitle.textContent = this.getGameTitle(game);
      if (this.elCurtainServerNote) {
        this.elCurtainServerNote.textContent = needsServerWarning ? this.t('serverRequiredNote') : '';
        this.elCurtainServerNote.classList.toggle('hidden', !needsServerWarning);
      }

      this.elCrumbCat.textContent = this.getCatLabel(game.category);
      this.elCrumbTitle.textContent = this.getGameTitle(game);
      this.elDockAvatar.innerHTML = art;
      this._wireImageFallbacks(this.elDockAvatar);
      this.elDockTitle.textContent = this.getGameTitle(game);
      this.elDockAuthor.textContent = `${this.getCatLabel(game.category)} · ${this.getInputBadge(game, true)}`;

      this._updatePlayerMetaBar();

      this.elInfoDesc.textContent = this.getGameDesc(game) || this.t('previewDesc');
      this.elInfoTags.innerHTML = (game.tags && game.tags.length ? game.tags : [this.getCatLabel(game.category), 'HTML5'])
        .map((tg) => `<span class="tag-chip">#${escapeHtml(tg)}</span>`)
        .join('');
      this.elInfoControls.innerHTML = (game.controls && game.controls.length ? game.controls : ['Keyboard', 'Mouse'])
        .map((c) => `<span class="ctrl-pill">${escapeHtml(c)}</span>`)
        .join('');

      // Related rail (prefer same-category or featured variety)
      const others = games.filter((g) => g.id !== game.id).slice(0, 5);
      if (others.length) {
        this.elRelatedGrid.innerHTML = others.map((g) => this._renderGameCard(g)).join('');
        this._bindGameCardEvents(this.elRelatedGrid);
      } else {
        const slots = BLUEPRINT_SLOTS.slice(0, 3);
        this.elRelatedGrid.innerHTML = slots.map((s) => this._renderBlueprintCard(s)).join('');
        this.elRelatedGrid.querySelectorAll('.game-tile.is-blueprint').forEach((card) => {
          card.addEventListener('click', () => this._openStudio('drop', card.dataset.cat, card.dataset.size));
        });
      }

      // Direct-launch immediately unless local file:// needs server warning
      if (needsServerWarning) {
        this.elPlayCurtain.classList.remove('hidden');
      } else {
        this._launchActiveIframe();
      }
    }

    _updatePlayerMetaBar() {
      const id = this.activeGameId;
      if (!id) return;
      const game = this.getAllGames().find((g) => g.id === id);
      const plays = this.state.plays[id] || 1;
      const fav = !!this.state.favorites[id];
      if (plays >= 2) {
        this.elDockPlays.textContent = this.state.lang === 'zh'
          ? `${this.t('playedHerePrefix')} ${plays} ${this.t('playedHereSuffix')}`
          : `${this.t('playedHerePrefix')} ${plays}${this.t('playedHereSuffix')}`;
      } else {
        this.elDockPlays.textContent = game ? this.getGameHighlight(game) : '';
      }
      this.elBtnFav.classList.toggle('active', fav);
      this.elFavHeart.textContent = fav ? '♥' : '♡';
      if (this.elFavLabel) this.elFavLabel.textContent = this.t(fav ? 'favoritedBtn' : 'favoriteBtn');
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
          const blob = new Blob([html], { type: 'text/html' });
          this.activeBlobUrl = URL.createObjectURL(blob);
          this.elIframe.src = this.activeBlobUrl;
        } else {
          this._hideStageLoader();
        }
      } else {
        this.elIframe.src = game.url;
      }
    }

    _reloadActiveGame() {
      if (this.route !== 'play') return;
      this._launchActiveIframe();
    }

    _requestFullscreen() {
      const el = this.elStageBox;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    }

    _toggleFavorite(id) {
      this.state.favorites[id] = !this.state.favorites[id];
      this.saveState();
      this._renderSidebar();
    }

    // =========================================================================
    // STUDIO MODAL (IMPORT HTML / REGISTER FOLDER / EXPORT CATALOG.JS)
    // =========================================================================
    _openStudio(tab, presetCat, presetSize) {
      this.elStudioModal.classList.remove('hidden');
      this._switchStudioTab(tab || 'drop');
      if (presetCat) {
        document.getElementById('drop-cat').value = presetCat;
        document.getElementById('folder-cat').value = presetCat;
      }
      if (presetSize) {
        document.getElementById('drop-size').value = presetSize;
        document.getElementById('folder-size').value = presetSize;
      }
      this._renderManageList();
    }

    _closeStudio() {
      this.elStudioModal.classList.add('hidden');
    }

    _switchStudioTab(tab) {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('hidden', p.id !== 'tab-' + tab));
      if (tab === 'manage') this._renderManageList();
    }

    _handleDroppedFile(file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.pendingDropFile = file;
        this.pendingDropHtml = String(reader.result || '');
        this.elDropFilePill.textContent = `✓ ${file.name}`;
        this.elDropFilePill.classList.remove('hidden');
        const titleInput = document.getElementById('drop-title');
        if (!titleInput.value.trim()) {
          titleInput.value = file.name.replace(/\.(html|htm)$/i, '');
        }
      };
      reader.readAsText(file);
    }

    _readImageAsDataUrl(file) {
      return new Promise((resolve) => {
        if (!file) return resolve('');
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.onerror = () => resolve('');
        r.readAsDataURL(file);
      });
    }

    async _submitDropGame() {
      if (!this.pendingDropHtml) {
        this.showToast(this.t('toastNoHtml'));
        return;
      }
      const title = document.getElementById('drop-title').value.trim();
      if (!title) return;
      const cat = document.getElementById('drop-cat').value;
      const size = document.getElementById('drop-size').value;
      const author = document.getElementById('drop-author').value.trim() || 'You';
      const desc = document.getElementById('drop-desc').value.trim();
      const controls = document
        .getElementById('drop-controls')
        .value.split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const coverFile = document.getElementById('drop-cover').files[0];
      const cover = await this._readImageAsDataUrl(coverFile);

      const id = slugify(title) + '-' + Date.now().toString(36).slice(-4);
      const catMeta = this.getCatMeta(cat);
      const patterns = ['orbits', 'prisms', 'grid', 'waves', 'blocks', 'rings'];

      await BlobStore.put(id, this.pendingDropHtml);
      this.customGames.unshift({
        id,
        title,
        titleZh: title,
        category: cat,
        url: '',
        size,
        featured: this.customGames.length === 0,
        author,
        desc,
        descZh: desc,
        tags: [this.getCatLabel(cat), 'HTML5'],
        controls,
        cover,
        theme: catMeta.theme,
        pattern: patterns[this.customGames.length % patterns.length],
        addedAt: new Date().toISOString().slice(0, 10),
        _source: 'localHtml'
      });
      this.saveCustomGames();

      // Reset form
      this.pendingDropFile = null;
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
      const size = document.getElementById('folder-size').value;
      const author = document.getElementById('folder-author').value.trim() || 'You';
      const desc = document.getElementById('folder-desc').value.trim();
      const tags = document
        .getElementById('folder-tags')
        .value.split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const controls = document
        .getElementById('folder-controls')
        .value.split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const id = slugify(title);
      const catMeta = this.getCatMeta(cat);
      const patterns = ['orbits', 'prisms', 'grid', 'waves', 'blocks', 'rings'];

      this.customGames = this.customGames.filter((g) => g.id !== id);
      this.customGames.unshift({
        id,
        title,
        titleZh: title,
        category: cat,
        url,
        size,
        featured: this.customGames.length === 0,
        author,
        desc,
        descZh: desc,
        tags,
        controls,
        cover: '',
        theme: catMeta.theme,
        pattern: patterns[this.customGames.length % patterns.length],
        addedAt: new Date().toISOString().slice(0, 10),
        _source: 'folder'
      });
      this.saveCustomGames();
      document.getElementById('form-folder').reset();

      this._closeStudio();
      this.showToast(this.t('toastRegistered'));
      location.hash = '#/play/' + encodeURIComponent(id);
    }

    _renderManageList() {
      const games = this.getAllGames();
      if (!games.length) {
        this.elManageList.innerHTML = `<p class="pane-tip">${escapeHtml(this.t('manageEmpty'))}</p>`;
        return;
      }

      this.elManageList.innerHTML = games
        .map((g) => {
          const badge =
            g._source === 'localHtml'
              ? this.t('badgeLocalHtml')
              : g._source === 'folder'
                ? this.t('badgeFolder')
                : this.t('badgeCatalog');
          const sub = g._source === 'localHtml' ? `${badge} · IndexedDB` : `${badge} · ${g.url}`;
          return `<div class="manage-row">
            <div class="manage-row-info">
              <strong>${escapeHtml(this.getGameTitle(g))}</strong>
              <small>${escapeHtml(sub)}</small>
            </div>
            ${
              g._source !== 'catalog'
                ? `<button class="btn-danger" data-del-id="${escapeHtml(g.id)}">${escapeHtml(this.t('removeBtn'))}</button>`
                : ''
            }
          </div>`;
        })
        .join('');

      this.elManageList.querySelectorAll('[data-del-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.delId;
          this.customGames = this.customGames.filter((g) => g.id !== id);
          this.saveCustomGames();
          await BlobStore.remove(id);
          this.showToast(this.t('toastDeleted'));
          this._renderManageList();
          this._renderAll();
        });
      });
    }

    _getDeployableEntries() {
      return this.getAllGames().filter((g) => g._source !== 'localHtml');
    }

    _downloadCatalog() {
      const code = serializeCatalogJS(this._getDeployableEntries());
      const blob = new Blob([code], { type: 'application/javascript' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'catalog.js';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      this.showToast(this.t('toastDownloaded'));
    }

    async _copyCatalog() {
      const code = serializeCatalogJS(this._getDeployableEntries());
      try {
        await navigator.clipboard.writeText(code);
        this.showToast(this.t('toastCopied'));
      } catch (_) {
        this._downloadCatalog();
      }
    }

    showToast(msg) {
      this.elToast.textContent = msg;
      this.elToast.classList.remove('hidden');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.elToast.classList.add('hidden');
      }, 2800);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.playGridApp = new PlayGridApp();
  });
})(typeof window !== 'undefined' ? window : globalThis);
