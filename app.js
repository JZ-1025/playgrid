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
    lime: { bg1: '#111b10', bg2: '#090d14', a: '#ccff29', b: '#45f29c', amb: ['#ccff29', '#10b981', '#38e8ff'] },
    coral: { bg1: '#23101a', bg2: '#0c0d16', a: '#ff5c7c', b: '#ff9654', amb: ['#ff5c7c', '#f97316', '#a78bfa'] },
    cyan: { bg1: '#0d1d29', bg2: '#090d18', a: '#38e8ff', b: '#6c8bff', amb: ['#38e8ff', '#6366f1', '#2ef2a3'] },
    amber: { bg1: '#231a0d', bg2: '#0c0e17', a: '#ffb830', b: '#ff6f4c', amb: ['#ffb830', '#f43f5e', '#38e8ff'] },
    violet: { bg1: '#1a132c', bg2: '#0a0c16', a: '#a78bfa', b: '#f472b6', amb: ['#a78bfa', '#ec4899', '#38e8ff'] },
    mint: { bg1: '#0d221c', bg2: '#090d16', a: '#2ef2a3', b: '#38e8ff', amb: ['#2ef2a3', '#06b6d4', '#a78bfa'] }
  };

  const BG_MODES = [
    { id: 'arcade', ico: '🌌', zh: '霓虹街机', en: 'Neon Arcade' },
    { id: 'cyber', ico: '⚡', zh: '赛博空间', en: 'Cyber Grid' },
    { id: 'nebula', ico: '✨', zh: '星云漫游', en: 'Starlight' },
    { id: 'minimal', ico: '🌑', zh: '极简深空', en: 'Minimal' }
  ];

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
      bgModeTip: '切换动态背景氛围',
      toastBgMode: '背景氛围已切换：',
      sfxTip: '切换主机交互音效',
      toastSfxOn: '已开启主机交互微音效 🔊',
      toastSfxOff: '已关闭界面微音效 🔇',
      profileTip: '玩家档案与成就徽章',
      profileTitle: '玩家档案与成就',
      shelfActionEye: 'SIGNATURE ACTION',
      shelfActionTitle: '招牌动作 · FPS 专区',
      shelfCreativeEye: 'MIND-BENDING MECHANICS',
      shelfCreativeTitle: '脑洞机制 · 创意必玩',
      shelfTouchEye: 'TOUCH & MOUSE READY',
      shelfTouchTitle: '鼠标 / 触控轻松玩',
      shelfMore: '查看全部 →',
      statExplored: '已探索游戏',
      statSessions: '累计游玩',
      statSaved: '收藏精选',
      statRecords: '跨游戏战绩',
      savesHeading: '跨游戏本地战绩（实时读取存档）',
      savesEmpty: '开始游玩任意游戏，你的星级、最高波次和通关记录会自动汇聚在这里！',
      achHeading: 'PLAYGRID 成就徽章',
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
      bgModeTip: 'Switch Dynamic Backdrop',
      toastBgMode: 'Backdrop: ',
      sfxTip: 'Toggle Console UI Sound',
      toastSfxOn: 'Console UI sound ON 🔊',
      toastSfxOff: 'Console UI sound muted 🔇',
      profileTip: 'Player Passport & Achievements',
      profileTitle: 'Player Passport & Achievements',
      shelfActionEye: 'SIGNATURE ACTION',
      shelfActionTitle: 'Signature Action & FPS',
      shelfCreativeEye: 'MIND-BENDING MECHANICS',
      shelfCreativeTitle: 'Mind-Bending Mechanics',
      shelfTouchEye: 'TOUCH & MOUSE READY',
      shelfTouchTitle: 'Mouse & Touch Ready',
      shelfMore: 'Browse All →',
      statExplored: 'Games Explored',
      statSessions: 'Total Sessions',
      statSaved: 'Saved Favorites',
      statRecords: 'Cross-Game Records',
      savesHeading: 'Cross-Game Save Highlights (Live from localStorage)',
      savesEmpty: 'Launch any game to earn stars, waves, and puzzle clears — they aggregate here automatically!',
      achHeading: 'PLAYGRID Achievements',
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
  // DYNAMIC LIVING ARCADE BACKDROP ENGINE (Zero-dependency Canvas 2D)
  // =========================================================================
  function hexToRgb(hex) {
    const h = String(hex || '#38e8ff').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16) || 0x38e8ff;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  class ArcadeBackdrop {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.mode = 'arcade';
      this.paused = false;
      this.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.w = 1280;
      this.h = 720;
      this.dpr = 1;
      this.t = 0;
      this.lastTs = 0;
      this.rafId = null;

      this.mx = 0.5;
      this.my = 0.35;
      this.tmx = 0.5;
      this.tmy = 0.35;
      this.mouseActive = false;

      // Smoothly interpolated RGB theme colors
      this.curA = hexToRgb('#38e8ff');
      this.curB = hexToRgb('#7c3aed');
      this.curC = hexToRgb('#ccff29');
      this.tgtA = this.curA.slice();
      this.tgtB = this.curB.slice();
      this.tgtC = this.curC.slice();

      this.stars = [];
      this.shapes = [];
      this.comets = [];

      if (!this.ctx) return;
      this._initEntities();
      this._resize();
      window.addEventListener('resize', () => this._resize());
      window.addEventListener('pointermove', (e) => {
        this.tmx = e.clientX / Math.max(1, window.innerWidth);
        this.tmy = e.clientY / Math.max(1, window.innerHeight);
        this.mouseActive = true;
      }, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !this.paused && !this.reduced) this._startLoop();
      });

      this._drawFrame(0.016);
      if (!this.reduced) this._startLoop();
    }

    _initEntities() {
      // Deterministic pleasant spread of starfield + floating arcade glyphs
      let seed = 42197;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      this.stars = [];
      for (let i = 0; i < 88; i++) {
        this.stars.push({
          x: rand(),
          y: rand(),
          z: 0.25 + rand() * 0.95,
          r: 0.7 + rand() * 1.7,
          tw: rand() * Math.PI * 2,
          twSpd: 0.8 + rand() * 1.8,
          ci: i % 3
        });
      }

      const kinds = ['tri', 'dia', 'hex', 'plus', 'ring'];
      this.shapes = [];
      for (let i = 0; i < 24; i++) {
        this.shapes.push({
          x: rand(),
          y: rand(),
          vx: (rand() - 0.5) * 0.012,
          vy: -(0.008 + rand() * 0.018),
          size: 7 + rand() * 15,
          rot: rand() * Math.PI * 2,
          vr: (rand() - 0.5) * 0.45,
          kind: kinds[i % kinds.length],
          ci: i % 3,
          alpha: 0.14 + rand() * 0.22,
          depth: 0.4 + rand() * 0.9
        });
      }

      this.comets = [
        { x: 0.18, y: 0.12, vx: 0.26, vy: 0.11, life: 0.4, max: 1.0, wait: 1.2 },
        { x: 0.72, y: 0.06, vx: -0.22, vy: 0.13, life: 0, max: 1.0, wait: 4.5 }
      ];
    }

    _resize() {
      if (!this.canvas) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.w = Math.max(320, window.innerWidth);
      this.h = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.paused || this.reduced) this._drawFrame(0);
    }

    setMode(modeId) {
      this.mode = modeId || 'arcade';
      document.body.dataset.bgMode = this.mode;
      this._drawFrame(0);
    }

    setTheme(themeName) {
      const th = THEMES[themeName] || THEMES.cyan;
      const amb = th.amb || [th.a, th.b, '#ccff29'];
      document.documentElement.style.setProperty('--amb-a', amb[0]);
      document.documentElement.style.setProperty('--amb-b', amb[1]);
      document.documentElement.style.setProperty('--amb-c', amb[2]);
      this.tgtA = hexToRgb(amb[0]);
      this.tgtB = hexToRgb(amb[1]);
      this.tgtC = hexToRgb(amb[2]);
      if (this.paused || this.reduced) {
        this.curA = this.tgtA.slice();
        this.curB = this.tgtB.slice();
        this.curC = this.tgtC.slice();
        this._drawFrame(0);
      }
    }

    setPaused(flag) {
      const next = !!flag;
      if (this.paused === next) return;
      this.paused = next;
      if (this.paused) {
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        // Render one crisp ambient static frame behind player
        this._drawFrame(0);
      } else if (!this.reduced) {
        this.lastTs = 0;
        this._startLoop();
      }
    }

    _startLoop() {
      if (this.rafId) return;
      const tick = (ts) => {
        if (this.paused || document.hidden || this.reduced) {
          this.rafId = null;
          return;
        }
        const dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 0.016;
        this.lastTs = ts;
        this._drawFrame(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _rgba(rgb, a) {
      return `rgba(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])},${a.toFixed(3)})`;
    }

    _drawFrame(dt) {
      const ctx = this.ctx;
      if (!ctx) return;
      const w = this.w;
      const h = this.h;
      this.t += dt;

      // Smooth pointer & color lerps
      const lf = Math.min(1, dt * 3.8 + 0.02);
      this.mx += (this.tmx - this.mx) * lf;
      this.my += (this.tmy - this.my) * lf;
      for (let i = 0; i < 3; i++) {
        this.curA[i] += (this.tgtA[i] - this.curA[i]) * lf;
        this.curB[i] += (this.tgtB[i] - this.curB[i]) * lf;
        this.curC[i] += (this.tgtC[i] - this.curC[i]) * lf;
      }

      const pal = [this.curA, this.curB, this.curC];
      ctx.clearRect(0, 0, w, h);

      // 1. Soft interactive cursor spotlight
      const cx = this.mx * w;
      const cy = this.my * h;
      if (this.mode !== 'minimal') {
        const rad = this.mode === 'cyber' ? 420 : 380;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, this._rgba(this.curA, this.mouseActive ? 0.14 : 0.08));
        g.addColorStop(0.5, this._rgba(this.curB, 0.05));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Perspective Neon Horizon Floor Grid (Arcade & Cyber modes)
      if (this.mode === 'arcade' || this.mode === 'cyber') {
        const horizonY = h * (this.mode === 'cyber' ? 0.54 : 0.55);
        const vpX = w * 0.56 + (this.mx - 0.5) * 95;
        const floorH = h - horizonY;
        const boost = this.mode === 'cyber' ? 1.55 : 1.32;

        // Subtle luminous arcade portal halo centered at vanishing point
        const haloR = Math.min(w, h) * 0.28;
        const halo = ctx.createRadialGradient(vpX, horizonY, 0, vpX, horizonY, haloR);
        halo.addColorStop(0, this._rgba(this.curC, 0.16 * boost));
        halo.addColorStop(0.4, this._rgba(this.curA, 0.14 * boost));
        halo.addColorStop(0.75, this._rgba(this.curB, 0.08 * boost));
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(vpX - haloR, horizonY - haloR, haloR * 2, haloR * 2);

        // Horizon atmospheric glow band
        const hg = ctx.createLinearGradient(0, horizonY - 100, 0, horizonY + 120);
        hg.addColorStop(0, 'rgba(0,0,0,0)');
        hg.addColorStop(0.46, this._rgba(this.curA, 0.18 * boost));
        hg.addColorStop(0.56, this._rgba(this.curB, 0.15 * boost));
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(0, horizonY - 100, w, 220);

        // Crisp luminous horizon hairline
        const hl = ctx.createLinearGradient(w * 0.05, 0, w * 0.96, 0);
        hl.addColorStop(0, 'rgba(0,0,0,0)');
        hl.addColorStop(0.28, this._rgba(this.curA, 0.42 * boost));
        hl.addColorStop(0.55, this._rgba(this.curC, 0.36 * boost));
        hl.addColorStop(0.82, this._rgba(this.curB, 0.36 * boost));
        hl.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = hl;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(w * 0.04, horizonY);
        ctx.lineTo(w * 0.96, horizonY);
        ctx.stroke();

        // Perspective receding vertical lines
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, w, floorH);
        ctx.clip();

        const cols = 18;
        for (let i = -cols; i <= cols; i++) {
          const spread = i / cols;
          const bx = vpX + spread * w * 1.65;
          const fade = Math.max(0, 1 - Math.abs(spread) * 0.9);
          ctx.strokeStyle = this._rgba(i % 2 === 0 ? this.curA : this.curB, (0.16 * fade + 0.025) * boost);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(vpX + spread * 34, horizonY);
          ctx.lineTo(bx, h + 10);
          ctx.stroke();
        }

        // Scrolling horizontal depth lines (exponential perspective spacing)
        const speed = this.mode === 'cyber' ? 0.55 : 0.32;
        const phase = (this.t * speed) % 1;
        const rows = 14;
        for (let j = 0; j < rows; j++) {
          const p = (j + phase) / rows;
          const depth = p * p * p;
          const y = horizonY + depth * floorH;
          const a = Math.min(0.38, (0.05 + p * 0.28) * boost);
          ctx.strokeStyle = this._rgba(this.curA, a);
          ctx.lineWidth = 0.85 + p * 0.85;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Orbital Celestial Arcs (Arcade & Nebula modes)
      if (this.mode === 'arcade' || this.mode === 'nebula') {
        const ox = w * 0.78 + (this.mx - 0.5) * -28;
        const oy = h * 0.26 + (this.my - 0.5) * -22;
        const baseA = this.mode === 'nebula' ? 0.16 : 0.1;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(this.t * 0.04);
        ctx.strokeStyle = this._rgba(this.curA, baseA);
        ctx.lineWidth = 1;
        ctx.setLineDash([12, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w, h) * 0.24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-this.t * 0.09);
        ctx.strokeStyle = this._rgba(this.curB, baseA * 1.1);
        ctx.setLineDash([4, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w, h) * 0.34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 4. Twinkling Starfield + Stardust
      const starScale = this.mode === 'nebula' ? 1.55 : this.mode === 'minimal' ? 0.7 : 1.0;
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        s.tw += dt * s.twSpd;
        const px = ((s.x * w + (this.mx - 0.5) * -26 * s.z) % w + w) % w;
        const py = ((s.y * h + (this.my - 0.5) * -18 * s.z) % h + h) % h;
        const alpha = (0.18 + 0.55 * (0.5 + 0.5 * Math.sin(s.tw))) * Math.min(1, starScale);
        ctx.fillStyle = s.ci === 0 ? `rgba(255,255,255,${alpha.toFixed(3)})` : this._rgba(pal[s.ci], alpha * 0.85);
        ctx.beginPath();
        ctx.arc(px, py, s.r * (this.mode === 'nebula' ? 1.15 : 0.9), 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Shooting Star Comets (Nebula & Arcade modes)
      if (this.mode === 'nebula' || this.mode === 'arcade') {
        for (let i = 0; i < this.comets.length; i++) {
          const c = this.comets[i];
          if (c.wait > 0) {
            c.wait -= dt;
            continue;
          }
          c.life += dt * 0.75;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          if (c.life >= c.max) {
            c.life = 0;
            c.wait = this.mode === 'nebula' ? (2.2 + i * 2.1) : (5.0 + i * 3.5);
            c.x = i === 0 ? 0.14 + (this.t % 0.4) : 0.86 - (this.t % 0.3);
            c.y = 0.04 + ((this.t * 0.13) % 0.18);
            continue;
          }
          const env = Math.sin((c.life / c.max) * Math.PI);
          const x1 = c.x * w;
          const y1 = c.y * h;
          const x0 = x1 - c.vx * w * 0.22;
          const y0 = y1 - c.vy * h * 0.22;
          const cg = ctx.createLinearGradient(x0, y0, x1, y1);
          cg.addColorStop(0, 'rgba(255,255,255,0)');
          cg.addColorStop(0.7, this._rgba(this.curA, 0.45 * env));
          cg.addColorStop(1, `rgba(255,255,255,${(0.85 * env).toFixed(3)})`);
          ctx.strokeStyle = cg;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      // 6. Floating Geometric Arcade Glyphs + Interactive Constellation Links
      if (this.mode !== 'minimal') {
        const pts = [];
        for (let i = 0; i < this.shapes.length; i++) {
          const sh = this.shapes[i];
          sh.x = (sh.x + sh.vx * dt + 1) % 1;
          sh.y = (sh.y + sh.vy * dt + 1) % 1;
          sh.rot += sh.vr * dt;
          const sx = sh.x * w + (this.mx - 0.5) * -36 * sh.depth;
          const sy = sh.y * h + (this.my - 0.5) * -28 * sh.depth;
          pts.push({ x: sx, y: sy, col: pal[sh.ci], sh });

          const distM = Math.hypot(sx - cx, sy - cy);
          const boost = distM < 240 ? (1 - distM / 240) * 0.42 : 0;
          const col = pal[sh.ci];
          const a = Math.min(0.72, sh.alpha + boost);

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(sh.rot);
          ctx.strokeStyle = this._rgba(col, a);
          ctx.lineWidth = 1.25;

          const r = sh.size * (this.mode === 'cyber' ? 1.08 : 0.96);
          if (sh.kind === 'tri') {
            ctx.beginPath();
            for (let k = 0; k < 3; k++) {
              const ang = (k * Math.PI * 2) / 3 - Math.PI / 2;
              const px = Math.cos(ang) * r;
              const py = Math.sin(ang) * r;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          } else if (sh.kind === 'dia') {
            ctx.beginPath();
            ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, 0);
            ctx.closePath();
            ctx.stroke();
          } else if (sh.kind === 'hex') {
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const ang = (k * Math.PI) / 3;
              const px = Math.cos(ang) * r * 0.85;
              const py = Math.sin(ang) * r * 0.85;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          } else if (sh.kind === 'plus') {
            ctx.beginPath();
            ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0);
            ctx.moveTo(0, -r * 0.55); ctx.lineTo(0, r * 0.55);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Draw subtle energy links between nodes close to each other / cursor
        ctx.lineWidth = 1;
        for (let i = 0; i < pts.length; i++) {
          const p1 = pts[i];
          const dm = Math.hypot(p1.x - cx, p1.y - cy);
          if (dm < 210) {
            ctx.strokeStyle = this._rgba(this.curA, (1 - dm / 210) * 0.2);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(cx, cy);
            ctx.stroke();
          }
          for (let j = i + 1; j < pts.length; j++) {
            const p2 = pts[j];
            const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
            if (d < 165) {
              ctx.strokeStyle = this._rgba(p1.col, (1 - d / 165) * 0.13);
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // SUBTLE CONSOLE UI SOUND ENGINE (PS5 / Switch inspired Web Audio API)
  // =========================================================================
  class ConsoleSFX {
    constructor(enabled) {
      this.enabled = enabled !== false;
      this.ctx = null;
      this.lastHover = 0;
    }

    _ensure() {
      if (!this.enabled) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        try { this.ctx = new AC(); } catch (_) { return null; }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    hover() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const nowMs = Date.now();
      if (nowMs - this.lastHover < 60) return;
      this.lastHover = nowMs;
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(380, t + 0.022);
      gain.gain.setValueAtTime(0.016, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.026);
    }

    click() {
      const ctx = this._ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(290, t + 0.036);
      gain.gain.setValueAtTime(0.032, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.042);
    }

    launch() {
      const ctx = this._ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      [440, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + idx * 0.045);
        gain.gain.setValueAtTime(0.0001, t + idx * 0.045);
        gain.gain.linearRampToValueAtTime(0.036, t + idx * 0.045 + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.045 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t + idx * 0.045);
        osc.stop(t + idx * 0.045 + 0.22);
      });
    }

    fav(isOn) {
      const ctx = this._ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isOn ? 587.3 : 523.2, t);
      osc.frequency.exponentialRampToValueAtTime(isOn ? 880 : 392, t + 0.09);
      gain.gain.setValueAtTime(0.032, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    }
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
        bgMode: savedState.bgMode || 'arcade',
        bgModesSeen: savedState.bgModesSeen || { [savedState.bgMode || 'arcade']: true },
        sfx: savedState.sfx !== undefined ? !!savedState.sfx : true,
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
      this.sfx = new ConsoleSFX(this.state.sfx);
      this.backdrop = new ArcadeBackdrop(document.getElementById('bg-canvas'));
      this.backdrop.setMode(this.state.bgMode);
      this._populateSelects();
      this._bindEvents();
      this._applySidebarState();
      this._applyI18n();
      this._updateBgModeBtn();
      this._updateSfxBtn();
      this._updateProfilePill();
      this._handleHashChange();
    }

    _cacheEls() {
      this.elShell = document.getElementById('shell');
      this.elCatNav = document.getElementById('category-nav');
      this.elChipStrip = document.getElementById('chip-strip');
      this.elHero = document.getElementById('hero-slot');
      this.elShelves = document.getElementById('curated-shelves');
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
      this.elStageAmbient = document.getElementById('stage-ambient-glow');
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
      this.elProfileModal = document.getElementById('profile-modal');
      this.elProfileBody = document.getElementById('profile-body');
      this.elProfilePillText = document.getElementById('profile-pill-text');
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

    splitGameTitle(g) {
      const main = g.title || g.titleZh || '';
      if (this.state.lang !== 'zh') {
        return { main, sub: '' };
      }
      const rawZh = g.titleZh || '';
      const parts = rawZh.split(/\s*·\s*/);
      if (parts.length >= 2) {
        return { main: parts[0], sub: parts.slice(1).join(' · ') };
      }
      return { main, sub: rawZh !== main ? rawZh : '' };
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
      const immersiveCollapse = this.route === 'play' || this.route === 'preview';
      this.elShell.classList.toggle('collapsed', immersiveCollapse || this.state.collapsed);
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
          if (this.elProfileModal && !this.elProfileModal.classList.contains('hidden')) {
            this._closeProfile();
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
        this.sfx.click();
        this.state.lang = this.state.lang === 'zh' ? 'en' : 'zh';
        this.saveState();
        this._applyI18n();
        this._updateBgModeBtn();
        this._updateProfilePill();
        this._renderAll();
      });

      const btnBgMode = document.getElementById('btn-bg-mode');
      if (btnBgMode) {
        btnBgMode.addEventListener('click', () => {
          this.sfx.click();
          const idx = BG_MODES.findIndex((m) => m.id === this.state.bgMode);
          const next = BG_MODES[(idx + 1) % BG_MODES.length];
          this.state.bgMode = next.id;
          this.state.bgModesSeen = this.state.bgModesSeen || {};
          this.state.bgModesSeen[next.id] = true;
          this.saveState();
          this.backdrop.setMode(next.id);
          this._updateBgModeBtn();
          this._updateProfilePill();
          const label = this.state.lang === 'zh' ? next.zh : next.en;
          this.showToast(`${this.t('toastBgMode')}${next.ico} ${label}`);
        });
      }

      const btnSfx = document.getElementById('btn-sfx');
      if (btnSfx) {
        btnSfx.addEventListener('click', () => {
          this.state.sfx = !this.state.sfx;
          this.sfx.enabled = this.state.sfx;
          this.saveState();
          this._updateSfxBtn();
          if (this.state.sfx) this.sfx.click();
          this.showToast(this.t(this.state.sfx ? 'toastSfxOn' : 'toastSfxOff'));
        });
      }

      const btnProfile = document.getElementById('btn-profile');
      if (btnProfile) {
        btnProfile.addEventListener('click', () => {
          this.sfx.click();
          this._openProfile();
        });
      }
      const btnCloseProfile = document.getElementById('btn-close-profile');
      if (btnCloseProfile) btnCloseProfile.addEventListener('click', () => this._closeProfile());
      const profileBackdrop = document.getElementById('profile-backdrop');
      if (profileBackdrop) profileBackdrop.addEventListener('click', () => this._closeProfile());

      document.getElementById('btn-random').addEventListener('click', () => {
        this.sfx.launch();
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

    _updateBgModeBtn() {
      const meta = BG_MODES.find((m) => m.id === this.state.bgMode) || BG_MODES[0];
      const ico = document.getElementById('bg-mode-ico');
      const lbl = document.getElementById('bg-mode-label');
      if (ico) ico.textContent = meta.ico;
      if (lbl) lbl.textContent = this.state.lang === 'zh' ? meta.zh : meta.en;
    }

    _updateSfxBtn() {
      const btn = document.getElementById('btn-sfx');
      const ico = document.getElementById('sfx-ico');
      if (btn) btn.classList.toggle('muted', !this.state.sfx);
      if (ico) ico.textContent = this.state.sfx ? '🔊' : '🔇';
    }

    _syncBackdropTheme(gameOrTheme) {
      if (!this.backdrop) return;
      if (typeof gameOrTheme === 'string') {
        this.backdrop.setTheme(gameOrTheme);
        return;
      }
      if (gameOrTheme) {
        const cat = this.getCatMeta(gameOrTheme.category);
        this.backdrop.setTheme(gameOrTheme.theme || cat.theme);
      }
    }

    _stopHeroTimer() {
      if (this.heroTimer) {
        clearInterval(this.heroTimer);
        this.heroTimer = null;
      }
    }

    _renderAll() {
      this._renderSidebar();
      this._applySidebarState();
      this._updateProfilePill();
      const inPlayer = this.route === 'play' || this.route === 'preview';
      document.body.classList.toggle('player-immersion', inPlayer);
      if (inPlayer) {
        this._stopHeroTimer();
        if (this.backdrop) this.backdrop.setPaused(true);
        this.elViewDiscover.classList.add('hidden');
        this.elViewPlayer.classList.remove('hidden');
        if (this.route === 'play') this._renderPlayer();
        else this._renderPlayerPreview();
      } else {
        if (this.backdrop) this.backdrop.setPaused(false);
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

      // Hero banner + Curated Shelves only on clean Home (without active search)
      if (this.route === 'home' && !this.searchQuery && allGames.length > 0) {
        this.elHero.classList.remove('hidden');
        this._renderHero(allGames);
        if (this.elShelves) {
          this.elShelves.classList.remove('hidden');
          this._renderCuratedShelves(allGames);
        }
      } else if (this.route === 'home' && !this.searchQuery) {
        this.elHero.classList.remove('hidden');
        this._renderHero(allGames);
        if (this.elShelves) this.elShelves.classList.add('hidden');
      } else {
        this._stopHeroTimer();
        this.elHero.classList.add('hidden');
        if (this.elShelves) this.elShelves.classList.add('hidden');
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
        this._syncBackdropTheme(feat);
        const art = this.renderCoverArt(feat, this.getGameTitle(feat));
        const sp = this.splitGameTitle(feat);
        const tags = (feat.tags || []).slice(0, 4);
        const thumbRail = slides.length > 1
          ? `<div class="hero-rail-thumbs">
              ${slides.map((s, idx) => `<button class="hero-thumb-btn ${idx === this.heroIndex ? 'active' : ''}" data-hero-dot="${idx}" title="${escapeHtml(this.getGameTitle(s))}" aria-label="${escapeHtml(this.getGameTitle(s))}">
                ${this.renderCoverArt(s, this.getGameTitle(s))}
                <span class="hero-thumb-progress"></span>
              </button>`).join('')}
            </div>`
          : '';

        this.elHero.innerHTML = `
          <div class="hero-cinema ${this.heroPaused ? 'is-paused' : ''}" id="hero-card-wrap">
            <div class="hero-cinema-media">${art}</div>
            <div class="hero-cinema-scrim"></div>
            <div class="hero-cinema-content">
              <div class="hero-cinema-copy">
                <div class="hero-top-row">
                  <div class="hero-eyebrow"><span class="pulse-dot"></span>${escapeHtml(this.t('heroFeaturedBadge'))} · ${escapeHtml(this.getCatLabel(feat.category))}</div>
                  <span class="hero-input-pill">${escapeHtml(this.getInputBadge(feat, true))}</span>
                </div>
                <h1 class="hero-title-main">${escapeHtml(sp.main)}</h1>
                ${sp.sub ? `<div class="hero-title-sub">${escapeHtml(sp.sub)}</div>` : '<div style="height:10px"></div>'}
                <p class="hero-desc">${escapeHtml(this.getGameDesc(feat) || 'Ready to play directly in your browser with zero installs.')}</p>
                ${tags.length ? `<div class="hero-tags">${tags.map((tg) => `<span class="hero-tag">#${escapeHtml(tg)}</span>`).join('')}</div>` : ''}
                <div class="hero-actions">
                  <button class="action-pill primary" id="hero-btn-play">▶ ${escapeHtml(this.t('playFeatured'))}</button>
                  ${slides.length > 1 ? `<button class="hero-nav-btn" id="hero-prev" aria-label="Previous">‹</button><button class="hero-nav-btn" id="hero-next" aria-label="Next">›</button>` : ''}
                </div>
              </div>
              ${thumbRail}
            </div>
          </div>`;

        this._wireImageFallbacks(this.elHero);

        const go = () => {
          this.sfx.launch();
          location.hash = '#/play/' + encodeURIComponent(feat.id);
        };
        document.getElementById('hero-btn-play').addEventListener('click', go);

        if (slides.length > 1) {
          const wrap = document.getElementById('hero-card-wrap');
          wrap.addEventListener('mouseenter', () => {
            this.heroPaused = true;
            wrap.classList.add('is-paused');
          });
          wrap.addEventListener('mouseleave', () => {
            this.heroPaused = false;
            wrap.classList.remove('is-paused');
          });

          document.getElementById('hero-prev').addEventListener('click', () => {
            this.sfx.click();
            this.heroIndex = (this.heroIndex - 1 + slides.length) % slides.length;
            this._renderHero(allGames);
          });
          document.getElementById('hero-next').addEventListener('click', () => {
            this.sfx.click();
            this.heroIndex = (this.heroIndex + 1) % slides.length;
            this._renderHero(allGames);
          });
          this.elHero.querySelectorAll('[data-hero-dot]').forEach((dot) => {
            dot.addEventListener('click', () => {
              this.sfx.click();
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

    _renderCuratedShelves(allGames) {
      if (!this.elShelves) return;
      const byId = (ids) => ids.map((id) => allGames.find((g) => g.id === id)).filter(Boolean);
      const shelves = [
        {
          eye: this.t('shelfActionEye'),
          title: this.t('shelfActionTitle'),
          hash: '#/category/action',
          games: byId(['mirrorlock', 'swapshot', 'void-runner', 'skyvault', 'ricochet-ronin'])
        },
        {
          eye: this.t('shelfCreativeEye'),
          title: this.t('shelfCreativeTitle'),
          hash: '#/category/experimental',
          games: byId(['encore', 'sandflow', 'foldline', 'umbra', 'the-hours-we-leave'])
        },
        {
          eye: this.t('shelfTouchEye'),
          title: this.t('shelfTouchTitle'),
          hash: '#/category/chill',
          games: byId(['astral-putt', 'vector-rally', 'microbe-wars', 'hex-bloom', 'cloud-harbor'])
        }
      ].filter((s) => s.games.length >= 3);

      this.elShelves.innerHTML = shelves.map((sh) => `
        <div class="shelf-block">
          <div class="shelf-head">
            <div>
              <div class="shelf-eyebrow">${escapeHtml(sh.eye)}</div>
              <h3 class="shelf-title">${escapeHtml(sh.title)}</h3>
            </div>
            <button class="shelf-more" data-shelf-hash="${escapeHtml(sh.hash)}">${escapeHtml(this.t('shelfMore'))}</button>
          </div>
          <div class="shelf-row">
            ${sh.games.map((g) => this._renderGameCard(g, true)).join('')}
          </div>
        </div>
      `).join('');

      this.elShelves.querySelectorAll('[data-shelf-hash]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sfx.click();
          location.hash = btn.dataset.shelfHash;
        });
      });
      this._bindGameCardEvents(this.elShelves);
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

    _renderGameCard(g, compact) {
      const cat = this.getCatMeta(g.category);
      const sizeClass = compact ? 'tile-1x1' : (g.size === '2x2' ? 'tile-2x2' : g.size === '2x1' ? 'tile-2x1' : 'tile-1x1');
      const isFav = !!this.state.favorites[g.id];
      const plays = this.state.plays[g.id] || 0;
      const art = this.renderCoverArt(g, this.getGameTitle(g));
      const sp = this.splitGameTitle(g);
      const highlight = this.getGameHighlight(g);
      const subText = plays > 0 ? `${highlight} · ${plays} ${this.t('playsSuffix')}` : highlight;
      const newBadge = this.isNewGame(g) ? `<span class="tile-badge-new">NEW</span>` : '';

      return `
        <article class="game-tile ${sizeClass}" style="--tile-accent:${cat.color}" data-game-id="${escapeHtml(g.id)}">
          <div class="tile-art">${art}</div>
          <div class="tile-spotlight"></div>
          <div class="tile-sheen"></div>
          <div class="tile-scrim"></div>
          <div class="tile-top-bar">
            <div class="tile-pill-group">
              ${newBadge}
              <span class="tile-pill">${escapeHtml(this.getCatLabel(g.category))}</span>
            </div>
            <div class="tile-top-right">
              <span class="tile-input-badge">${escapeHtml(this.getInputBadge(g, false))}</span>
              <button class="tile-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${escapeHtml(g.id)}" aria-label="Favorite">${isFav ? '♥' : '♡'}</button>
            </div>
          </div>
          <div class="tile-body">
            <div>
              <div class="tile-title-en">${escapeHtml(sp.main)}</div>
              ${sp.sub ? `<div class="tile-title-zh">${escapeHtml(sp.sub)}</div>` : ''}
              <div class="tile-sub">${escapeHtml(subText)}</div>
            </div>
            <div class="tile-play-badge">▶</div>
          </div>
        </article>`;
    }

    _bindGameCardEvents(container) {
      this._wireImageFallbacks(container);
      const allGames = this.getAllGames();
      const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      container.querySelectorAll('.game-tile[data-game-id]').forEach((card) => {
        card.addEventListener('mouseenter', () => {
          this.sfx.hover();
          if (this.route === 'play') return;
          const g = allGames.find((x) => x.id === card.dataset.gameId);
          if (g) this._syncBackdropTheme(g);
        });
        if (!reduceMotion) {
          card.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch') return;
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / Math.max(1, r.width);
            const py = (e.clientY - r.top) / Math.max(1, r.height);
            card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
            card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
            const rx = ((0.5 - py) * 7.5).toFixed(2);
            const ry = ((px - 0.5) * 7.5).toFixed(2);
            card.style.setProperty('--rx', `${rx}deg`);
            card.style.setProperty('--ry', `${ry}deg`);
          });
          card.addEventListener('pointerleave', () => {
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
          });
        }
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
      this._updateProfilePill();
      this._syncBackdropTheme(game);

      this.elPreviewStage.classList.add('hidden');
      this.elIframe.classList.remove('hidden');

      const art = this.renderCoverArt(game, this.getGameTitle(game));
      const needsServerWarning = !!game.requiresServer && location.protocol === 'file:';

      if (this.elStageAmbient) {
        this.elStageAmbient.innerHTML = art;
        this._wireImageFallbacks(this.elStageAmbient);
      }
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
      this.sfx.fav(!!this.state.favorites[id]);
      this.saveState();
      this._renderSidebar();
      this._updateProfilePill();
    }

    // =========================================================================
    // CROSS-GAME PLAYER PASSPORT & ACHIEVEMENTS
    // =========================================================================
    _scanCrossGameSaves() {
      const specs = [
        { id: 'mirrorlock', key: 'mirrorlock_save_v1', label: 'Mirrorlock' },
        { id: 'swapshot', key: 'swapshot_records_v1', label: 'Swapshot' },
        { id: 'encore', key: 'encore_save_v1', label: 'ENCORE' },
        { id: 'skyvault', key: 'skyvault_save_v1', label: 'Skyvault' },
        { id: 'sandflow', key: 'sandflow_progress_v1', label: 'Sandflow' },
        { id: 'foldline', key: 'foldline_save_v1', label: 'Foldline' },
        { id: 'microbe-wars', key: 'microbe_wars_save_v1', label: 'Microbe Wars' },
        { id: 'astral-putt', key: 'astral_putt_progress_v1', label: 'Astral Putt' },
        { id: 'ricochet-ronin', key: 'ricochet_ronin_save_v1', label: 'Ricochet Ronin' },
        { id: 'hex-bloom', key: 'hex_bloom_save_v1', label: 'Hex Bloom' },
        { id: 'prism-weaver', key: 'prism_weaver_save_v1', label: 'Prism Weaver' },
        { id: 'magnetic-monks', key: 'magnetic_monks_save_v1', label: 'Magnetic Monks' },
        { id: 'umbra', key: 'umbra_save_v1', label: 'UMBRA' },
        { id: 'the-hours-we-leave', key: 'hours-we-leave-v1', label: 'The Hours We Leave' }
      ];
      const highlights = [];
      let totalRecords = 0;

      specs.forEach((sp) => {
        const data = readJson(sp.key, null);
        if (!data || typeof data !== 'object') return;
        let summary = '';
        if (typeof data.bestWave === 'number' && data.bestWave > 0) {
          summary = `Wave ${data.bestWave}` + (data.bestScore ? ` · ${data.bestScore} pts` : '');
          totalRecords += data.bestWave;
        } else if (typeof data.bestScore === 'number' && data.bestScore > 0) {
          summary = `${data.bestScore} pts`;
          totalRecords += 1;
        } else if (data.stars && typeof data.stars === 'object') {
          const st = Object.values(data.stars).reduce((a, b) => a + (Number(b) || 0), 0);
          if (st > 0) { summary = `${st} ★`; totalRecords += st; }
        } else if (data.completed && typeof data.completed === 'object') {
          const cnt = Array.isArray(data.completed) ? data.completed.length : Object.values(data.completed).filter(Boolean).length;
          if (cnt > 0) { summary = `${cnt} cleared`; totalRecords += cnt; }
        } else if (data.cleared && typeof data.cleared === 'object') {
          const cnt = Array.isArray(data.cleared) ? data.cleared.length : Object.values(data.cleared).filter(Boolean).length;
          if (cnt > 0) { summary = `${cnt} cleared`; totalRecords += cnt; }
        } else if (data.rooms && typeof data.rooms === 'object') {
          const vals = Object.values(data.rooms);
          const st = vals.reduce((a, r) => a + (r && Number(r.stars) ? Number(r.stars) : 0), 0);
          const clr = vals.filter((r) => r && (r.cleared || r.bestTime || r.stars > 0)).length;
          if (st > 0) { summary = `${st} ★`; totalRecords += st; }
          else if (clr > 0) { summary = `${clr} cleared`; totalRecords += clr; }
        } else if (data.courses && typeof data.courses === 'object') {
          const clr = Object.values(data.courses).filter((c) => c && (c.bestTime || c.medal)).length;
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
      const playedGenres = new Set(playedIds.map((id) => {
        const g = games.find((x) => x.id === id);
        return g ? g.category : '';
      }).filter(Boolean));
      const fpsPlayed = ['mirrorlock', 'swapshot', 'void-runner'].some((id) => (this.state.plays[id] || 0) > 0);
      const bgCount = Object.keys(this.state.bgModesSeen || {}).length;
      const cross = this._scanCrossGameSaves();

      const badges = [
        { id: 'first', ico: '🚀', zh: '初次登陆', en: 'First Contact', dZh: '游玩任意 1 款游戏', dEn: 'Play your first game', ok: playedIds.length >= 1 },
        { id: 'fps', ico: '🎯', zh: '神枪手', en: 'Sharpshooter', dZh: '体验任意一款 3D FPS', dEn: 'Play any 3D FPS game', ok: fpsPlayed },
        { id: 'hopper', ico: '🧭', zh: '全能玩家', en: 'Genre Hopper', dZh: '游玩 3 个不同分类', dEn: 'Play 3+ distinct genres', ok: playedGenres.size >= 3 },
        { id: 'curator', ico: '♥', zh: '私人策展人', en: 'Curator', dZh: '收藏 3 款以上心仪游戏', dEn: 'Favorite 3+ games', ok: favCount >= 3 },
        { id: 'explorer', ico: '⚡', zh: '大厅探险家', en: 'Arcade Explorer', dZh: '体验 5 款以上游戏', dEn: 'Explore 5+ games', ok: playedIds.length >= 5 },
        { id: 'marathon', ico: '🔥', zh: '街机常客', en: 'Arcade Regular', dZh: '累计启动游戏 10 次', dEn: 'Reach 10+ total play sessions', ok: totalSessions >= 10 },
        { id: 'vibe', ico: '🌌', zh: '氛围大师', en: 'Vibe Architect', dZh: '切换体验 2 种以上动态背景', dEn: 'Try 2+ dynamic backdrops', ok: bgCount >= 2 },
        { id: 'pro', ico: '🏆', zh: '破纪录者', en: 'Record Holder', dZh: '在任意游戏内留下过关/高分存档', dEn: 'Earn a star, wave, or clear record', ok: cross.highlights.length >= 1 }
      ];

      const unlocked = badges.filter((b) => b.ok).length;
      const xp = playedIds.length * 40 + totalSessions * 12 + unlocked * 75 + cross.totalRecords * 15;
      const level = Math.min(20, 1 + Math.floor(xp / 140));
      const xpInLevel = xp % 140;
      const ranksZh = ['街机新人', '霓虹挑战者', '星环游侠', '高玩策展人', 'PLAYGRID 传奇'];
      const ranksEn = ['Arcade Rookie', 'Neon Challenger', 'Grid Voyager', 'Master Curator', 'PLAYGRID Legend'];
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
        xpPct: Math.round((xpInLevel / 140) * 100),
        rankTitle: this.state.lang === 'zh' ? ranksZh[rIdx] : ranksEn[rIdx]
      };
    }

    _updateProfilePill() {
      if (!this.elProfilePillText) return;
      const p = this._computePassport();
      this.elProfilePillText.textContent = `Lv.${p.level} · ${p.playedCount}/${p.totalGames}`;
    }

    _openProfile() {
      if (!this.elProfileModal || !this.elProfileBody) return;
      const p = this._computePassport();
      const zh = this.state.lang === 'zh';
      const savesHtml = p.cross.highlights.length
        ? p.cross.highlights.map((h) => `<span class="save-chip"><span>${escapeHtml(h.label)}</span><strong>${escapeHtml(h.summary)}</strong></span>`).join('')
        : `<p class="pane-tip">${escapeHtml(this.t('savesEmpty'))}</p>`;

      this.elProfileBody.innerHTML = `
        <div class="passport-hero">
          <div class="passport-rank-left">
            <div class="passport-emblem">${p.level >= 7 ? '👑' : p.level >= 4 ? '⚡' : '✦'}</div>
            <div>
              <div class="passport-rank-title">Lv.${p.level} · ${escapeHtml(p.rankTitle)}</div>
              <div class="passport-rank-sub">${p.unlocked}/${p.badges.length} ${zh ? '成就已解锁' : 'achievements unlocked'} · ${p.xp} XP</div>
            </div>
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
                <div class="ach-ico">${b.ico}</div>
                <div>
                  <div class="ach-name">${escapeHtml(zh ? b.zh : b.en)} ${b.ok ? '✓' : ''}</div>
                  <div class="ach-desc">${escapeHtml(zh ? b.dZh : b.dEn)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      this.elProfileModal.classList.remove('hidden');
    }

    _closeProfile() {
      if (this.elProfileModal) this.elProfileModal.classList.add('hidden');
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
