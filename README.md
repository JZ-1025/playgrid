# PLAYGRID — 独立网页小游戏聚合平台

类似 **Poki / CrazyGames** 的纯静态小游戏大厅（零依赖、支持本地运行、随时一键部署成公网网址）。

## 本地打开方式

1. **最简单方式**：直接双击打开 `index.html`。
2. **推荐开发方式（本地服务器）**：在终端进入本文件夹并运行：
   ```bash
   python3 -m http.server 8080
   ```
   然后浏览器打开 `http://localhost:8080`（加载多文件小游戏 / WebGL 时更稳定）。

## 以后如何添加新游戏？

### 方法 A：单文件 `.html` 游戏（最快）
点击网站右上角 **`＋ 添加游戏`** → 把 `.html` 文件直接拖进去，立刻就能在大厅里开玩！

### 方法 B：多文件游戏目录（适合部署上线）
1. 把游戏文件夹放进 `games/` 目录，例如 `games/my-game/index.html`。
2. 在 `catalog.js` 中新增一条记录（或者在网站右上角 **`＋ 添加游戏` → `登记本地游戏目录`** 填写后导出新的 `catalog.js`）。

## 免费上线成公网网址（任选其一）
- **Cloudflare Pages / Netlify**：把整个 `playgrid` 文件夹直接拖到控制台即可自动生成公网 HTTPS 网址。
- **GitHub Pages**：把本文件夹推送到 GitHub 仓库，在 Settings → Pages 开启部署即可。
- **Vercel**：直接导入仓库或部署静态目录，无需任何构建命令。
