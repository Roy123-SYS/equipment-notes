/* ==========================================================================
   设备手记 · 静态文章页交互（无依赖，纯静态）
   ========================================================================== */
(function () {
  "use strict";
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const plainIndex = Object.fromEntries(ARTICLES.map(a => [a.id, String(a.body || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")]));
  const SYNONYMS = {
    "料花": ["银丝", "气泡", "流痕", "夹气", "背压"],
    "气泡": ["料花", "银丝", "水解", "干燥", "夹气"],
    "流痕": ["料花", "熔接痕", "冷料", "喷射"],
    "缩水": ["保压", "补缩", "V-P切换"],
    "飞边": ["溢胶", "锁模力", "分型面"],
    "黑点": ["碳化", "降解", "清料", "热历史"],
    "温度": ["热历史", "停留时间", "料筒", "降解"]
  };
  function searchArticles(kw) {
    const q = kw.trim().toLowerCase();
    if (!q) return [];
    const terms = [q];
    for (const [k, vals] of Object.entries(SYNONYMS)) {
      if (q.includes(k.toLowerCase()) || k.toLowerCase().includes(q)) terms.push(...vals.map(v => v.toLowerCase()));
    }
    return ARTICLES.filter(a => {
      const full = ([a.title, a.subtitle, a.excerpt, ...a.tags, catMap[a.category].name].join(" ") + " " + plainIndex[a.id]).toLowerCase();
      return terms.some(t => full.includes(t));
    });
  }
  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = "已复制 ✓";
      setTimeout(() => { btn.textContent = old; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallback(text, done));
    } else fallback(text, done);
  }
  function fallback(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } finally { ta.remove(); }
  }

  /* 主题与年份 */
  if (localStorage.getItem("notes-theme") === "dark") document.documentElement.dataset.theme = "dark";
  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("notes-theme", next);
  });
  const menuToggle = $("#menuToggle"), mainNav = $("#mainNav");
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  /* 目录滚动 */
  $$("[data-scroll]").forEach(el => el.addEventListener("click", e => {
    e.preventDefault();
    const target = document.getElementById(el.dataset.scroll);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }));

  /* 复制 / 打印 */
  $$("[data-copy-link]").forEach(btn => btn.addEventListener("click", () => copyText(location.href, btn)));
  $$("[data-copy-wechat]").forEach(btn => btn.addEventListener("click", () => copyText(SITE.wechat, btn)));
  $$("[data-print]").forEach(btn => btn.addEventListener("click", () => window.print()));

  /* 全局搜索 */
  const overlay = $("#searchOverlay"), input = $("#searchInput"), results = $("#searchResults");
  function updateSearch() {
    const kw = input.value.trim();
    if (!kw) {
      results.innerHTML = '<div class="search-hint">支持全文检索与同义词联想，例如「料花」「背压」「V-P切换」「5Why」</div>';
      return;
    }
    const hits = searchArticles(kw);
    results.innerHTML = hits.length ? hits.slice(0, 12).map(a => `
      <a class="search-item" href="../articles/${a.id}.html">
        <strong>${esc(a.title)}</strong>
        <span>${esc(catMap[a.category].name)} · ${esc(a.excerpt.slice(0, 56))}…</span>
      </a>`).join("") : '<div class="search-hint">没有找到相关文章</div>';
  }
  function openSearch() { overlay.hidden = false; input.value = ""; updateSearch(); setTimeout(() => input.focus(), 0); }
  function closeSearch() { overlay.hidden = true; }
  $("#searchTrigger").addEventListener("click", openSearch);
  $("#searchClose").addEventListener("click", closeSearch);
  overlay.addEventListener("click", e => { if (e.target === overlay) closeSearch(); });
  input.addEventListener("input", updateSearch);
  results.addEventListener("click", e => { if (e.target.closest(".search-item")) closeSearch(); });
  document.addEventListener("keydown", e => {
    if ((e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault(); openSearch();
    }
    if (e.key === "Escape" && !overlay.hidden) closeSearch();
  });

  /* 阅读进度 */
  const progressEl = $("#readingProgress");
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressEl.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + "%";
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("../sw.js").catch(() => {});
  }
})();
