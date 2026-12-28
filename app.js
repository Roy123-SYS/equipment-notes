/* ==========================================================================
   设备手记 · 交互逻辑（无依赖，纯静态）
   ========================================================================== */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const articleMap = Object.fromEntries(ARTICLES.map(a => [a.id, a]));
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const articleUrl = id => "articles/" + id + ".html";
  const plainText = html => String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const plainIndex = Object.fromEntries(ARTICLES.map(a => [a.id, plainText(a.body)]));
  const SYNONYMS = {
    "料花": ["银丝", "气泡", "流痕", "夹气", "背压"],
    "气泡": ["料花", "银丝", "水解", "干燥", "夹气"],
    "流痕": ["料花", "熔接痕", "冷料", "喷射"],
    "冲线": ["包胶", "TPU", "V-P切换", "分段"],
    "缩水": ["保压", "补缩", "V-P切换"],
    "飞边": ["溢胶", "锁模力", "分型面"],
    "黑点": ["碳化", "降解", "清料", "热历史"],
    "温度": ["热历史", "停留时间", "料筒", "降解"],
    "5why": ["5Why", "根因", "故障闭环"],
    "vp": ["V-P切换", "转保压", "保压"]
  };
  function searchArticles(kw) {
    const q = kw.trim().toLowerCase();
    if (!q) return [];
    const terms = [q];
    for (const [key, vals] of Object.entries(SYNONYMS)) {
      if (q.includes(key.toLowerCase()) || key.toLowerCase().includes(q)) terms.push(...vals.map(v => v.toLowerCase()));
    }
    return ARTICLES.filter(a => {
      const meta = [a.title, a.subtitle, a.excerpt, ...a.tags, catMap[a.category].name].join(" ").toLowerCase();
      const full = (meta + " " + plainIndex[a.id]).toLowerCase();
      return terms.some(t => full.includes(t));
    });
  }

  /* ---------------------------- 主题与年份 ---------------------------- */
  const savedTheme = localStorage.getItem("notes-theme");
  if (savedTheme === "dark") document.documentElement.dataset.theme = "dark";
  $("#year").textContent = new Date().getFullYear();

  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("notes-theme", next);
  });

  const menuToggle = $("#menuToggle");
  const mainNav = $("#mainNav");
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  $$("#mainNav a").forEach(a => a.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));

  /* ---------------------------- 可复用组件 ---------------------------- */
  function articleCard(a) {
    const cat = catMap[a.category];
    return `
      <article class="article-card" style="--cat-color:${cat.color}">
        <div class="card-top">
          <span class="badge">${cat.name}</span>
          <span class="read-time">${a.readTime}</span>
        </div>
        <h3><a href="${articleUrl(a.id)}">${esc(a.title)}</a></h3>
        <p class="excerpt">${esc(a.excerpt)}</p>
        <div class="tag-row">${a.tags.slice(0, 3).map(t => `<span class="tag"># ${esc(t)}</span>`).join("")}</div>
        <div class="card-meta"><span>${a.date}</span><a class="more" href="${articleUrl(a.id)}">阅读全文 →</a></div>
      </article>`;
  }

  function renderHomeStatic() {
    $("#heroStats").innerHTML = `
      <div class="hero-stat"><strong>${CATEGORIES.length}</strong><span>知识领域</span></div>
      <div class="hero-stat"><strong>${ARTICLES.length}</strong><span>原创笔记</span></div>
      <div class="hero-stat"><strong>${TOOLS.length}</strong><span>现场计算工具</span></div>`;

    $("#domainGrid").innerHTML = CATEGORIES.map(c => {
      const count = ARTICLES.filter(a => a.category === c.id).length;
      return `
        <a class="domain-card" style="--cat-color:${c.color}" href="#/library?cat=${c.id}">
          <div class="domain-icon">${c.icon}</div>
          <h3>${c.name}</h3>
          <p>${c.desc}</p>
          <div class="domain-footer">
            <span>${count} 篇笔记 · ${c.topics[0]} / ${c.topics[1]}</span>
            <span class="domain-arrow">→</span>
          </div>
        </a>`;
    }).join("");

    const featured = ARTICLES.slice(0, 6);
    $("#featuredGrid").innerHTML = featured.map(articleCard).join("");
    $("#toolPreviewGrid").innerHTML = TOOLS.map(t => `
      <a class="tool-preview" href="#/tools">
        <span class="tool-glyph">${t.glyph}</span>
        <div><h3>${t.title}</h3><p>${t.desc}</p></div>
      </a>`).join("");
  }

  /* ------------------------------ 知识库页 ---------------------------- */
  let libCategory = "all";
  let libKeyword = "";
  const SCENARIOS = [
    { label: "料花 / 气泡 / 银丝", kw: "料花", cat: "injection" },
    { label: "流痕 / 熔接痕 / 冷料", kw: "流痕", cat: "injection" },
    { label: "缩水 / 缺料 / 保压", kw: "缩水", cat: "injection" },
    { label: "飞边 / 溢胶 / 锁模", kw: "飞边", cat: "injection" },
    { label: "黑点 / 发黄 / 降解", kw: "降解", cat: "injection" },
    { label: "故障停机 / OEE", kw: "故障", cat: "equipment" }
  ];

  function renderLibrary() {
    const hits = searchArticles(libKeyword);
    const hitSet = new Set(hits.map(a => a.id));
    const list = ARTICLES.filter(a => (libCategory === "all" || a.category === libCategory) && (!libKeyword.trim() || hitSet.has(a.id)));
    const chips = [{ id: "all", name: "全部" }, ...CATEGORIES].map(c => `
      <button type="button" class="filter-chip ${libCategory === c.id ? "active" : ""}" data-cat="${c.id}">${c.name}</button>`).join("");
    $("#view").innerHTML = `
      <section class="page-header"><div class="container">
        <span class="section-kicker">KNOWLEDGE LIBRARY</span>
        <h1>知识库</h1>
        <p>按主题筛选或直接搜索关键词。所有文章按设备管理、注塑技术、AI 应用与个人经验分类整理。</p>
      </div></section>
      <section class="section"><div class="container">
        <div class="filter-bar">
          ${chips}
          <label class="filter-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input id="libSearch" type="search" placeholder="筛选标题、标签…" value="${esc(libKeyword)}" />
          </label>
        </div>
        <div class="scenario-block">
          <span class="scenario-title">按现场症状快速定位</span>
          <div class="scenario-list">
            ${SCENARIOS.map(s => `<button type="button" class="scenario-chip" data-kw="${esc(s.kw)}" data-cat="${s.cat}">${esc(s.label)} →</button>`).join("")}
          </div>
        </div>
        <p class="result-count">共 ${list.length} 篇文章</p>
        <div class="article-grid">${list.length ? list.map(articleCard).join("") : '<div class="empty-state" style="grid-column:1/-1">没有找到匹配的文章，换个关键词试试。</div>'}</div>
      </div></section>`;

    $$(".filter-chip", $("#view")).forEach(btn => btn.addEventListener("click", () => {
      libCategory = btn.dataset.cat;
      renderLibrary();
    }));
    $$(".scenario-chip", $("#view")).forEach(btn => btn.addEventListener("click", () => {
      libKeyword = btn.dataset.kw;
      libCategory = btn.dataset.cat;
      renderLibrary();
    }));
    const input = $("#libSearch");
    input.addEventListener("input", e => {
      libKeyword = e.target.value;
      const pos = input.selectionStart;
      renderLibrary();
      const next = $("#libSearch");
      next.focus();
      next.setSelectionRange(pos, pos);
    });
  }

  /* ---------------------------- 文章详情页 --------------------------- */
  function renderArticle(id) {
    const a = articleMap[id];
    if (!a) {
      $("#view").innerHTML = `<section class="section"><div class="container"><div class="empty-state">文章不存在，<a class="text-link" href="#/library">返回知识库</a>。</div></div></section>`;
      return;
    }
    const cat = catMap[a.category];
    const headings = Array.from(a.body.matchAll(/<h2>(.*?)<\/h2>/g)).map((m, i) => ({ id: "sec-" + i, text: m[1] }));
    let bodyHtml = a.body;
    headings.forEach((h, i) => {
      bodyHtml = bodyHtml.replace(`<h2>${h.text}</h2>`, `<h2 id="${h.id}">${h.text}</h2>`);
    });
    const related = ARTICLES
      .filter(x => x.id !== a.id)
      .map(x => ({ x, score: (x.category === a.category ? 2 : 0) + x.tags.filter(t => a.tags.includes(t)).length }))
      .sort((p, q) => q.score - p.score || q.x.date.localeCompare(p.x.date))
      .slice(0, 4)
      .map(p => p.x);
    const idx = ARTICLES.findIndex(x => x.id === a.id);
    const prev = ARTICLES[idx + 1] || null;
    const next = ARTICLES[idx - 1] || null;

    $("#view").innerHTML = `
      <div class="article-page" style="--cat-color:${cat.color}">
        <div class="container">
          <nav class="breadcrumb" aria-label="面包屑">
            <a href="#/">首页</a><span>/</span><a href="#/library">知识库</a><span>/</span>
            <a href="#/library?cat=${cat.id}">${cat.name}</a><span>/</span><span>正文</span>
          </nav>
          <div class="article-shell">
            <article class="article-main">
              <header class="article-header">
                <span class="badge">${cat.name}</span>
                <h1>${esc(a.title)}</h1>
                <p class="article-subtitle">${esc(a.subtitle)}</p>
                <div class="article-meta-line">
                  <span>发布于 ${a.date}</span><span>约 ${a.readTime}</span><span>设备手记</span>
                </div>
              </header>
              <div class="prose">${bodyHtml}</div>
              <div class="article-tags">
                <span class="label">标签：</span>${a.tags.map(t => `<span class="tag"># ${esc(t)}</span>`).join("")}
              </div>
              <div class="article-actions">
                <button type="button" class="action-btn" data-copy-link>复制本文链接</button>
                <button type="button" class="action-btn" data-print>打印 / 存 PDF</button>
                <a class="action-btn" href="mailto:467513166@qq.com?subject=${encodeURIComponent("设备手记纠错：" + a.title)}">发现错误？联系作者</a>
              </div>
              <nav class="article-pager" aria-label="上下篇">
                ${prev ? `<a class="pager-item" href="${articleUrl(prev.id)}"><small>← 上一篇</small><span>${esc(prev.title)}</span></a>` : '<span></span>'}
                ${next ? `<a class="pager-item pager-next" href="${articleUrl(next.id)}"><small>下一篇 →</small><span>${esc(next.title)}</span></a>` : '<span></span>'}
              </nav>
              <div class="article-contact">
                <strong>关于本文 · 交流或纠错</strong>
                <p>文中参数均标注适用条件，具体请以设备厂家手册与现场实测为准。欢迎补充现场案例或指出错误：邮箱 <a href="mailto:467513166@qq.com">467513166@qq.com</a> · 手机 / 微信同号 <button type="button" class="inline-copy" data-copy-wechat>17666200715</button></p>
              </div>
            </article>
            <aside class="article-aside">
              <div class="aside-box">
                <h3>本文目录</h3>
                <ul class="toc-list">${headings.map(h => `<li><a href="#${h.id}" data-scroll="${h.id}">${esc(h.text)}</a></li>`).join("")}</ul>
              </div>
              <div class="aside-box">
                <h3>相关笔记</h3>
                <ul class="related-list">${related.map(r => `<li><a href="${articleUrl(r.id)}">${esc(r.title)}</a><small>${r.date} · ${r.readTime}</small></li>`).join("")}</ul>
              </div>
            </aside>
          </div>
        </div>
      </div>`;
    $$("[data-scroll]").forEach(el => el.addEventListener("click", e => {
      e.preventDefault();
      const target = document.getElementById(el.dataset.scroll);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    bindArticleActions($("#view"));
  }

  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = "已复制 ✓";
      setTimeout(() => { btn.textContent = old; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } finally { ta.remove(); }
  }
  function bindArticleActions(root) {
    const r = root || document;
    $$("[data-copy-link]", r).forEach(btn => btn.addEventListener("click", () => copyText(location.href, btn)));
    $$("[data-copy-wechat]", r).forEach(btn => btn.addEventListener("click", () => copyText(SITE.wechat, btn)));
    $$("[data-print]", r).forEach(btn => btn.addEventListener("click", () => window.print()));
  }

  /* ------------------------------ 实用工具页 -------------------------- */
  function renderTools() {
    $("#view").innerHTML = `
      <section class="page-header"><div class="container">
        <span class="section-kicker">FIELD TOOLKIT</span>
        <h1>现场实用工具</h1>
        <p>把设备管理与注塑现场最常用的计算做成即填即算的小工具。结果仅供现场快速估算，正式选型与安全校核请以厂家手册为准。</p>
      </div></section>
      <section class="section"><div class="container">
        <div class="tool-grid">
          <div class="tool-card">
            <div class="tool-card-head"><span class="section-kicker">TOOL 01</span><h2>OEE 与损失分析</h2><p class="desc">输入计划时间、停机、实际产量与良品数，拆解三大因子与损失时间。</p></div>
            <div class="form-grid">
              <div class="field"><label>计划生产时间</label><div class="input-wrap"><input id="oeePlan" type="number" min="1" step="1" value="480" class="has-unit" /><span class="unit">分钟</span></div></div>
              <div class="field"><label>停机时间（含故障/换型）</label><div class="input-wrap"><input id="oeeDown" type="number" min="0" step="1" value="45" class="has-unit" /><span class="unit">分钟</span></div></div>
              <div class="field"><label>理想节拍</label><div class="input-wrap"><input id="oeeCycle" type="number" min="0.1" step="0.1" value="12" class="has-unit" /><span class="unit">秒/件</span></div></div>
              <div class="field"><label>实际总产量</label><div class="input-wrap"><input id="oeeTotal" type="number" min="0" step="1" value="2000" class="has-unit" /><span class="unit">件</span></div></div>
              <div class="field"><label>良品数</label><div class="input-wrap"><input id="oeeGood" type="number" min="0" step="1" value="1960" class="has-unit" /><span class="unit">件</span></div></div>
            </div>
            <div class="result-panel" id="oeeResult"></div>
            <p class="formula-note">OEE = (运行时间/计划时间) × (理想节拍×总产量/60/运行时间) × (良品数/总产量)</p>
            <p class="tool-related">相关笔记：<a href="articles/tpm-three-steps.html">TPM 落地三个台阶</a> · <a href="articles/fault-statistics-coding.html">故障分类编码</a> · <a href="articles/clear-six-sources.html">清除六源</a></p>
          </div>

          <div class="tool-card">
            <div class="tool-card-head"><span class="section-kicker">TOOL 02</span><h2>注塑锁模力估算</h2><p class="desc">按分型面投影面积与模腔平均压力估算所需锁模力，并推荐机台吨位档位。</p></div>
            <div class="form-grid">
              <div class="field"><label>制品 + 流道投影面积</label><div class="input-wrap"><input id="clampArea" type="number" min="1" step="1" value="180" class="has-unit" /><span class="unit">cm²</span></div></div>
              <div class="field"><label>模腔平均压力</label><div class="input-wrap"><input id="clampPress" type="number" min="5" step="1" value="35" class="has-unit" /><span class="unit">MPa</span></div></div>
              <div class="field"><label>安全系数</label><div class="input-wrap"><input id="clampFactor" type="number" min="1" max="2" step="0.05" value="1.2" class="has-unit" /><span class="unit">倍</span></div></div>
            </div>
            <div class="result-panel" id="clampResult"></div>
            <p class="formula-note">F(ton) ≈ 面积(cm²) × 压力(MPa) × 0.0102 × 安全系数；常用模腔压力 20~50 MPa</p>
            <p class="tool-related">相关笔记：<a href="articles/scientific-injection-verification.html">科学注塑落地三步</a> · <a href="articles/injection-five-elements.html">注塑工艺五要素</a> · <a href="articles/injection-defects.html">注塑缺陷速查</a></p>
          </div>

          <div class="tool-card full">
            <div class="tool-card-head"><span class="section-kicker">TOOL 03</span><h2>MTBF / MTTR / 设备可用率</h2><p class="desc">根据统计期计划小时数、故障次数与维修总工时，反推可靠性与维修响应效率。</p></div>
            <div class="form-grid">
              <div class="field"><label>统计期计划总时间</label><div class="input-wrap"><input id="mPlan" type="number" min="1" step="1" value="720" class="has-unit" /><span class="unit">小时</span></div></div>
              <div class="field"><label>故障停机次数</label><div class="input-wrap"><input id="mCount" type="number" min="1" step="1" value="6" class="has-unit" /><span class="unit">次</span></div></div>
              <div class="field"><label>故障维修总时长</label><div class="input-wrap"><input id="mRepair" type="number" min="0" step="0.1" value="5.4" class="has-unit" /><span class="unit">小时</span></div></div>
            </div>
            <div class="result-panel" id="mResult"></div>
            <p class="formula-note">运行时间 = 计划总时间 − 维修时长；MTBF = 运行时间 / 故障次数；MTTR = 维修时长 / 故障次数；可用率 = 运行时间 / 计划总时间</p>
            <p class="tool-related">相关笔记：<a href="articles/fault-statistics-coding.html">故障分类编码</a> · <a href="articles/fault-closure.html">故障分析与改善闭环</a> · <a href="articles/spare-and-acceptance.html">备件管理与选型验收</a></p>
          </div>
        </div>
      </div></section>`;

    const validate = inputs => inputs.every(i => Number.isFinite(Number(i.value)) && Number(i.value) >= 0);
    const calcAll = () => {
      /* OEE */
      const p = Number($("#oeePlan").value), d = Number($("#oeeDown").value),
        c = Number($("#oeeCycle").value), t = Number($("#oeeTotal").value), g = Number($("#oeeGood").value);
      if (validate([$("#oeePlan"), $("#oeeDown"), $("#oeeCycle"), $("#oeeTotal"), $("#oeeGood")]) && p > 0 && c > 0 && t >= g && d <= p) {
        const run = Math.max(p - d, 0);
        const a = run / p;
        const perf = run > 0 ? (c * t / 60) / run : 0;
        const q = t > 0 ? g / t : 0;
        $("#oeeResult").innerHTML = `
          <div><div class="r-label">综合设备效率 OEE</div><div class="r-value">${(a * perf * q * 100).toFixed(1)}%</div><div class="r-note">运行时间 ${run} 分钟 · 良品 ${g} 件</div></div>
          <div class="result-subgrid">
            <div>时间开动率 <strong>${(a * 100).toFixed(1)}%</strong></div>
            <div>性能开动率 <strong>${(perf * 100).toFixed(1)}%</strong></div>
            <div>合格品率 <strong>${(q * 100).toFixed(1)}%</strong></div>
            <div>停机损失 <strong>${d} 分钟</strong></div>
          </div>`;
      } else {
        $("#oeeResult").innerHTML = '<div class="r-label">请检查输入：停机时间不得大于计划时间，良品数不得大于总产量。</div>';
      }

      /* Clamp force */
      const area = Number($("#clampArea").value), press = Number($("#clampPress").value), f = Number($("#clampFactor").value);
      if (validate([$("#clampArea"), $("#clampPress"), $("#clampFactor")]) && area > 0 && press > 0 && f > 0) {
        const ton = area * press * 0.0102 * f;
        const kn = ton * 9.80665;
        const tiers = [50, 80, 100, 130, 160, 200, 250, 300, 400, 500, 650, 800, 1000, 1300, 1600, 2000];
        const rec = tiers.find(x => x >= ton) || Math.ceil(ton / 100) * 100;
        $("#clampResult").innerHTML = `
          <div><div class="r-label">所需锁模力（含安全系数）</div><div class="r-value">${ton.toFixed(1)} ton</div><div class="r-note">约 ${kn.toFixed(0)} kN · 建议选用 ≥ ${rec} ton 机台</div></div>
          <div class="result-subgrid">
            <div>理论锁模力 <strong>${(ton / f).toFixed(1)} ton</strong></div>
            <div>安全余量 <strong>${((f - 1) * 100).toFixed(0)}%</strong></div>
            <div>投影面积 <strong>${area} cm²</strong></div>
          </div>`;
      } else {
        $("#clampResult").innerHTML = '<div class="r-label">请输入大于 0 的面积、压力与安全系数。</div>';
      }

      /* MTBF / MTTR */
      const mp = Number($("#mPlan").value), mc = Number($("#mCount").value), mr = Number($("#mRepair").value);
      if (validate([$("#mPlan"), $("#mCount"), $("#mRepair")]) && mp > 0 && mc > 0 && mr <= mp) {
        const runH = mp - mr;
        const mtbf = runH / mc, mttr = mr / mc, avail = runH / mp;
        $("#mResult").innerHTML = `
          <div><div class="r-label">平均无故障工作时间 MTBF</div><div class="r-value">${mtbf.toFixed(1)} h</div><div class="r-note">按 ${mc} 次故障 / ${mp} 小时统计期估算</div></div>
          <div class="result-subgrid">
            <div>MTTR <strong>${mttr.toFixed(2)} h/次</strong></div>
            <div>设备可用率 <strong>${(avail * 100).toFixed(2)}%</strong></div>
            <div>有效运行时间 <strong>${runH.toFixed(1)} h</strong></div>
          </div>`;
      } else {
        $("#mResult").innerHTML = '<div class="r-label">请检查输入：维修总时长不得大于计划总时间，故障次数需大于 0。</div>';
      }
    };
    $$(".tool-card input").forEach(i => { i.addEventListener("input", calcAll); i.addEventListener("change", calcAll); });
    calcAll();
  }

  /* ------------------------------ 关于页 ----------------------------- */
  function renderAbout() {
    const focusAreas = [
      ["核心主攻", ["设备保全体系与 TPM 推进", "注塑工艺与缺陷诊断"]],
      ["熟练应用", ["机械 / 液压 / 电气综合排障", "备件、成本与项目管理"]],
      ["持续深化", ["AI 工具与数据化应用", "现场知识沉淀与团队带教"]]
    ];
    $("#view").innerHTML = `
      <section class="page-header"><div class="container">
        <span class="section-kicker">ABOUT ME</span>
        <h1>关于我</h1>
        <p>${esc(SITE.owner)} · 长期扎根制造现场，记录设备、工艺与数字工具交叉地带的真实经验。</p>
      </div></section>
      <section class="section"><div class="container">
        <div class="about-grid">
          <div class="about-card">
         
            <p>从事设备管理与技术改善工作，主要覆盖注塑、连接器与精密五金制造行业的自动化设备及周边设备。历经设备维修员、设备组长、设备TPM 工程师，从单机维修保养逐步扩展到设备体系搭建、TPM 推进与数字化工具建设，从技术走向管理。</p>
            <p>我的核心主张是<strong>让管理跑在故障前面</strong>：用计划驱动执行、用预警替代救火、用数据支撑决策，并把要求固化为可勾选、可确认、可核对的标准与机制。建这个站，是把排查逻辑、参数依据和失败教训写成可检索的笔记，既作复盘，也希望能给同行省一点弯路。</p>
            <h2 style="margin-top:26px">职业资质与培训</h2>
            <ul class="value-list">
              ${SITE.credentials.map(c => `<li>${esc(c)}</li>`).join("")}
            </ul>
            <h2 style="margin-top:26px">这个站分享什么</h2>
            <ul class="value-list">
              <li>设备管理：TPM、点检保养基准、故障统计与改善回归标准</li>
              <li>注塑技术：科学注塑、工艺参数逻辑、缺陷排查与螺杆保养</li>
              <li>AI 应用：维修知识库、文档提效、数据治理与预测性维护落地</li>
              <li>个人经验：能力成长路径、知识沉淀习惯与现场管理心得</li>
            </ul>
            ${SITE.contact ? `<div class="contact-box">
              <strong>交流、纠错与合作</strong>
              欢迎就设备管理、注塑工艺改善或 AI 落地实践交流讨论，也欢迎指出文中参数或结论的适用边界。<br />
              <div class="contact-lines">
                <span>邮箱：<a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></span>
                <span>手机 / 微信同号：<button type="button" class="inline-copy" data-copy-wechat>${esc(SITE.wechat)}</button></span>
              </div>
            </div>` : ""}
          </div>
          <div class="about-card">
            <h2>能力侧重</h2>
            <div class="focus-list">
              ${focusAreas.map(([level, items]) => `
                <div class="focus-group">
                  <span class="focus-level">${level}</span>
                  <div class="focus-tags">${items.map(i => `<span>${esc(i)}</span>`).join("")}</div>
                </div>`).join("")}
            </div>
            <h2 style="margin-top:28px">分享原则</h2>
            <ul class="value-list">
              <li>讲清「为什么」，而不只给一个参数结论</li>
              <li>所有数值标注适用条件，不冒充通用标准</li>
              <li>重视安全边界：断电、泄压、挂牌上锁永远优先</li>
              <li>持续修订，允许被纠错</li>
            </ul>
          </div>
        </div>
      </div></section>`;
    bindArticleActions($("#view"));
  }

  /* ------------------------------ 全局搜索 --------------------------- */
  const overlay = $("#searchOverlay");
  const searchInput = $("#searchInput");
  const searchResults = $("#searchResults");

  function updateSearch() {
    const kw = searchInput.value.trim().toLowerCase();
    if (!kw) {
      searchResults.innerHTML = `<div class="search-hint">支持全文检索与同义词联想，例如「料花」「背压」「V-P切换」「5Why」</div>`;
      return;
    }
    const hits = searchArticles(kw);
    searchResults.innerHTML = hits.length ? hits.slice(0, 12).map(a => `
      <a class="search-item" href="${articleUrl(a.id)}">
        <strong>${esc(a.title)}</strong>
        <span>${catMap[a.category].name} · ${esc(a.excerpt.slice(0, 56))}…</span>
      </a>`).join("") : '<div class="search-hint">没有找到相关文章</div>';
  }
  function openSearch() {
    overlay.hidden = false;
    searchInput.value = "";
    updateSearch();
    setTimeout(() => searchInput.focus(), 0);
  }
  function closeSearch() { overlay.hidden = true; }

  $("#searchTrigger").addEventListener("click", openSearch);
  $("#searchClose").addEventListener("click", closeSearch);
  overlay.addEventListener("click", e => { if (e.target === overlay) closeSearch(); });
  searchInput.addEventListener("input", updateSearch);
  searchResults.addEventListener("click", e => { if (e.target.closest(".search-item")) closeSearch(); });
  document.addEventListener("keydown", e => {
    if ((e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault(); openSearch();
    }
    if (e.key === "Escape" && !overlay.hidden) closeSearch();
  });

  /* ------------------------------ 路由分发 --------------------------- */
  function route() {
    const raw = location.hash.replace(/^#/, "") || "/";
    const [path, query] = raw.split("?");
    const params = new URLSearchParams(query || "");
    const isHome = path === "/" || path === "";
    $("#heroSection").hidden = !isHome;
    $("#domainsSection").hidden = !isHome;
    $("#featuredSection").hidden = !isHome;
    $("#toolsPreviewSection").hidden = !isHome;
    $("#closingBanner").hidden = !isHome;

    const navKey = isHome ? "home" : path.split("/")[1] || "home";
    $$("#mainNav a").forEach(a => a.classList.toggle("active", a.dataset.nav === navKey));

    if (isHome) {
      renderHomeStatic();
      $("#view").innerHTML = "";
      document.title = "设备手记｜设备管理、注塑工艺与 AI 应用实践";
    } else if (path === "/library") {
      libCategory = params.get("cat") || "all";
      if (!catMap[libCategory]) libCategory = "all";
      libKeyword = "";
      renderLibrary();
      document.title = "知识库 · 设备手记";
    } else if (path.startsWith("/article/")) {
      const id = path.slice("/article/".length);
      renderArticle(id);
      document.title = articleMap[id] ? articleMap[id].title + " · 设备手记" : "文章未找到 · 设备手记";
    } else if (path === "/tools") {
      renderTools();
      document.title = "现场实用工具 · 设备手记";
    } else if (path === "/about") {
      renderAbout();
      document.title = "关于我 · 设备手记";
    } else {
      location.hash = "#/";
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.addEventListener("hashchange", route);
  renderHomeStatic();
  route();

  /* ---------------------------- 阅读进度与离线缓存 -------------------- */
  const progressEl = $("#readingProgress");
  if (progressEl) {
    const updateProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progressEl.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + "%";
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
  }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
