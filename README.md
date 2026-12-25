# 设备手记 · 个人知识分享网站

一个**纯静态、零依赖、零构建**的个人知识站，用于对外分享：设备管理、注塑技术、AI 应用、个人经验四大领域的内容。
内置文章系统、全文搜索、标签筛选、深浅色主题、3 个现场计算工具，适配手机/平板/电脑。

---

## 一、本地预览

任选一种：

```bash
# 方式 1：Python
python3 -m http.server 8000

# 方式 2：Node
npx serve .
```

浏览器打开 `http://localhost:8000` 即可。**无需 npm install、无需打包。**

---

## 二、部署到公网（免费，三选一）

本站是纯静态文件，任何静态托管都能直接跑。**把整个文件夹上传即可。**

### 方案 A：GitHub Pages（推荐，最适合长期维护）
1. 注册/登录 GitHub，新建一个仓库（如 `equipment-notes`）。
2. 把本文件夹所有文件上传到仓库根目录。
3. 仓库 → **Settings → Pages** → Source 选 `Deploy from a branch` → 分支选 `main`、目录选 `/root` → Save。
4. 等 1～2 分钟，访问 `https://<你的用户名>.github.io/equipment-notes/`。

> 之后每次改内容，只要 `git push`，网站自动更新。

### 方案 B：Vercel / Netlify（拖拽即部署，最快）
- **Vercel**：vercel.com → 登录后 New Project → 导入该 GitHub 仓库，或直接用 CLI：在文件夹内运行 `npx vercel`，一路回车。
- **Netlify**：netlify.com → 把整个文件夹**直接拖到**部署区，几秒出公网链接。
- 两者都免费、自带 HTTPS、支持自定义域名。

### 方案 C：国内可访问（腾讯云 COS / 阿里云 OSS / Gitee Pages）
若主要面向国内读者，可把静态文件传到对象存储并开启“静态网站”功能，或用 Gitee Pages。备案域名访问更稳。

---

## 三、如何添加 / 修改文章

**只改 `data.js` 和 `data-extra.js` 两个文件，不用碰页面代码。**

在 `ARTICLES`（或 `EXTRA_ARTICLES`）数组里加一个对象：

```js
{
  id: "my-first-post",          // 唯一英文 id，别和已有的重复
  category: "equipment",        // 领域：equipment 设备管理 / injection 注塑技术 / ai AI应用 / experience 个人经验
  title: "文章标题",
  subtitle: "一句话副标题（可选）",
  date: "2026-12-25",
  readTime: "6 分钟",
  tags: ["标签1", "标签2"],
  excerpt: "列表页显示的摘要，一两句话。",
  body: `
    <p>正文，直接写 HTML。</p>
    <h2>小标题</h2>
    <p>支持 <code>代码</code>、表格、列表等。</p>
    <table>
      <thead><tr><th>列1</th><th>列2</th></tr></thead>
      <tbody><tr><td>a</td><td>b</td></tr></tbody>
    </table>
    <div class="callout">
      <div class="callout-title">现场经验</div>
      <p>重点提示框。</p>
    </div>
  `
}
```

保存后刷新页面即可看到。**文章顺序 = 数组顺序**，首页“精选”取前 6 篇。

### 修改站点信息
`data.js` 顶部的 `SITE` 对象：站名、站长、简介、资质等。
`CATEGORIES` 可改四大领域的名称、颜色、描述、图标。
`TOOLS` 与 `app.js` 中的计算逻辑对应，可增删现场工具。

---

## 四、文件结构

```
index.html        页面骨架（首页各区块 + 搜索弹层）
style.css         全部样式（含深浅色主题变量）
app.js            路由、渲染、搜索、3个计算工具
data.js           站点信息 + 四领域 + 工具 + 核心文章
data-extra.js     补充文章集
README.md          本说明
```

---

## 五、小提示
- 想换配色：改 `style.css` 顶部的 CSS 变量（`:root` 与 `[data-theme]`）。
- 想加自定义域名：在托管平台绑定即可，均免费支持 HTTPS。
- 内容以工程经验整理，参数请以设备厂家手册与现场条件为准。
