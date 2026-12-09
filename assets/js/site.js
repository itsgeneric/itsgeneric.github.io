/* anirudhr.me: progressive enhancements. Every page is fully readable without JavaScript,
   and all motion is skipped when the visitor prefers reduced motion. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;

  /* ---------- theme toggle (auto -> light/dark override, remembered) ---------- */
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  var themeListeners = [];
  var toggle = document.querySelector(".theme-toggle");
  function paint() {
    if (toggle) {
      var dark = isDark();
      toggle.innerHTML = dark ? SUN : MOON;
      toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      toggle.title = toggle.getAttribute("aria-label");
    }
    themeListeners.forEach(function (f) { f(); });
  }
  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      paint();
    });
  }
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(paint);
  }
  paint();

  /* ---------- mobile menu ---------- */
  var nav = document.querySelector(".nav");
  var menuBtn = document.querySelector(".menu-btn");
  if (nav && menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    nav.querySelectorAll("ul a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.setAttribute("aria-label", "Open menu");
      });
    });
  }

  /* ---------- header shadow + reading progress ---------- */
  var header = document.querySelector(".site-header");
  var bar = document.querySelector(".progress");
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- scroll reveal ---------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (reduce || !hasIO) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); rio.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { rio.observe(el); });
  }

  /* ---------- count-up numbers ---------- */
  var counters = document.querySelectorAll("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    var t0 = null, dur = 1400;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec) + suffix;
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  if (!reduce && hasIO && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- spotlight that follows the pointer on feature cards ---------- */
  document.querySelectorAll(".feature").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- hero: drifting knowledge-graph network ---------- */
  var canvas = document.querySelector(".hero-net");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var hero = canvas.parentElement;
    var W = 0, H = 0, dpr = 1, nodes = [], running = false, visible = true, mouse = { x: -9999, y: -9999 };
    var col = { line: "", node: "", acc: "" };
    function readColours() {
      var cs = getComputedStyle(root);
      col.node = cs.getPropertyValue("--text-3").trim() || "#888";
      col.acc = cs.getPropertyValue("--accent").trim() || "#1b5fc4";
    }
    function hexA(hex, a) {
      var h = hex.replace("#", "");
      if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
      var n = parseInt(h, 16);
      return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
    }
    function resize() {
      var r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(70, Math.max(26, (W * H) / 16000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.6 + 1.4, acc: Math.random() < 0.18
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var maxD = Math.min(150, Math.max(110, W / 10));
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          var dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < maxD) {
            var alpha = (1 - d / maxD) * 0.32;
            var both = a.acc && b.acc;
            ctx.strokeStyle = both ? hexA(col.acc, alpha * 1.6) : hexA(col.node, alpha);
            ctx.lineWidth = both ? 1.2 : 0.8;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (var k = 0; k < nodes.length; k++) {
        var n = nodes[k];
        var md = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        var near = md < 140 ? 1 - md / 140 : 0;
        ctx.fillStyle = n.acc ? hexA(col.acc, 0.75 + near * 0.25) : hexA(col.node, 0.45 + near * 0.5);
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + near * 2, 0, Math.PI * 2); ctx.fill();
        if (near > 0) {
          ctx.strokeStyle = hexA(col.acc, near * 0.35); ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }
    function tick() {
      if (!running) return;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx; n.y += n.vy;
        if (n.x < -20) n.x = W + 20; if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20; if (n.y > H + 20) n.y = -20;
      }
      draw();
      window.requestAnimationFrame(tick);
    }
    function start() { if (!running && visible && !document.hidden && !reduce) { running = true; window.requestAnimationFrame(tick); } }
    function stop() { running = false; }
    readColours(); resize(); draw();
    themeListeners.push(function () { readColours(); draw(); });
    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { resize(); draw(); }, 150); });
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (reduce) draw();
    });
    hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; if (reduce) draw(); });
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
    if (hasIO) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
    }
    start();
  }

  /* ---------- summary / BibTeX panels ---------- */
  document.querySelectorAll("[data-panel]").forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute("data-panel"));
    if (!panel) return;
    btn.setAttribute("aria-controls", panel.id);
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      var group = btn.closest(".btns");
      if (group) group.querySelectorAll("[data-panel]").forEach(function (b) {
        if (b !== btn) {
          b.setAttribute("aria-expanded", "false");
          var p = document.getElementById(b.getAttribute("data-panel"));
          if (p) p.hidden = true;
        }
      });
      btn.setAttribute("aria-expanded", String(!open));
      panel.hidden = open;
    });
  });

  /* ---------- copy BibTeX ---------- */
  document.querySelectorAll(".bib").forEach(function (box) {
    var pre = box.querySelector("pre");
    if (!pre || !navigator.clipboard) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "copy"; b.textContent = "Copy";
    b.addEventListener("click", function () {
      navigator.clipboard.writeText(pre.textContent.trim()).then(function () {
        b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500);
      });
    });
    box.appendChild(b);
  });

  /* ---------- publication filter ---------- */
  var filters = document.querySelector(".filters");
  if (filters) {
    filters.hidden = false;
    var pubs = document.querySelectorAll(".pub[data-kind]");
    filters.querySelectorAll("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-filter");
        filters.querySelectorAll("[data-filter]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        pubs.forEach(function (p) {
          p.hidden = !(f === "all" || p.getAttribute("data-kind") === f);
          p.classList.add("in");
        });
      });
    });
  }

  /* ---------- news: show older ---------- */
  document.querySelectorAll("[data-more]").forEach(function (btn) {
    var target = document.getElementById(btn.getAttribute("data-more"));
    if (!target) return;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var show = target.hidden;
      target.hidden = !show;
      btn.textContent = show ? "Show fewer" : btn.getAttribute("data-label");
      btn.setAttribute("aria-expanded", String(show));
    });
  });

  /* ---------- bar charts ----------
     <figure class="chart" data-chart='{"max":100,"unit":"%","ticks":[0,25,50,75,100],
        "bars":[{"label":"...","value":76.67,"hl":true,"tip":"..."}, {"label":"...","from":14,"value":21}]}'>
     The figure already contains a caption and a data table (the no-JS fallback); JS inserts the plot. */
  var tip = null;
  function showTip(text, x, y) {
    if (!tip) { tip = document.createElement("div"); tip.className = "tooltip"; tip.setAttribute("role", "status"); document.body.appendChild(tip); }
    tip.textContent = text;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(Math.max(8, x + 12), window.innerWidth - w - 8);
    var top = y - h - 12 < 8 ? y + 16 : y - h - 12;
    tip.style.left = left + "px"; tip.style.top = top + "px";
    tip.classList.add("on");
  }
  function hideTip() { if (tip) tip.classList.remove("on"); }
  function fmt(v, spec) {
    var d = spec.decimals != null ? spec.decimals : (Math.round(v) === v ? 0 : 2);
    return v.toFixed(d) + (spec.unit || "");
  }

  var chartIO = (!reduce && hasIO) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var fig = en.target;
      fig.classList.remove("c-pending");
      fig.querySelectorAll(".c-bar").forEach(function (b) { b.style.width = b.getAttribute("data-w"); });
      chartIO.unobserve(fig);
    });
  }, { threshold: 0.35 }) : null;

  document.querySelectorAll("figure.chart[data-chart]").forEach(function (fig) {
    var spec;
    try { spec = JSON.parse(fig.getAttribute("data-chart")); } catch (e) { return; }
    var max = spec.max, min = spec.min || 0;
    var pct = function (v) { return ((v - min) / (max - min)) * 100; };
    var rows = document.createElement("div");
    rows.className = "c-rows";
    rows.setAttribute("role", "img");
    rows.setAttribute("aria-label", spec.alt || "Bar chart; the data table below lists every value.");
    spec.bars.forEach(function (b) {
      var row = document.createElement("div");
      row.className = "c-row" + (b.hl ? " hl" : "");
      var label = document.createElement("div");
      label.className = "c-label"; label.textContent = b.label;
      var track = document.createElement("div");
      track.className = "c-track";
      var barEl = document.createElement("div");
      var isRange = b.from != null;
      barEl.className = "c-bar" + (isRange ? " range" : "");
      var start = isRange ? pct(b.from) : 0;
      var w = Math.max(0, pct(b.value) - start) + "%";
      barEl.style.left = start + "%";
      barEl.setAttribute("data-w", w);
      barEl.style.width = chartIO ? "0%" : w;
      var val = document.createElement("span");
      val.className = "c-val";
      val.textContent = isRange ? (fmt(b.from, spec).replace(spec.unit || "", "") + "–" + fmt(b.value, spec)) : fmt(b.value, spec);
      if (pct(b.value) > 78 && isRange) {
        // near the right edge: put the label just left of the range bar so it never overflows
        val.style.right = (100 - start) + "%";
        val.style.paddingLeft = "0"; val.style.paddingRight = ".45rem";
      } else {
        val.style.left = pct(b.value) + "%";
      }
      var hit = document.createElement("div");
      hit.className = "c-hit";
      var text = b.label + ": " + val.textContent + (b.tip ? " · " + b.tip : "");
      hit.addEventListener("mousemove", function (e) { showTip(text, e.clientX, e.clientY); });
      hit.addEventListener("mouseleave", hideTip);
      hit.addEventListener("touchstart", function (e) { var t = e.touches[0]; showTip(text, t.clientX, t.clientY); }, { passive: true });
      track.appendChild(barEl); track.appendChild(val); track.appendChild(hit);
      row.appendChild(label); row.appendChild(track);
      rows.appendChild(row);
    });
    var axis = document.createElement("div");
    axis.className = "c-axis"; axis.setAttribute("aria-hidden", "true");
    var ticks = document.createElement("div");
    ticks.className = "c-ticks";
    (spec.ticks || [min, max]).forEach(function (t) {
      var s = document.createElement("span");
      s.style.left = pct(t) + "%";
      s.textContent = t + (spec.tickUnit != null ? spec.tickUnit : (spec.unit || ""));
      ticks.appendChild(s);
    });
    axis.appendChild(document.createElement("div"));
    axis.appendChild(ticks);
    var cap = fig.querySelector("figcaption");
    var anchor = cap ? cap.nextSibling : fig.firstChild;
    fig.insertBefore(axis, anchor);
    fig.insertBefore(rows, axis);
    if (spec.note) {
      var n = document.createElement("div");
      n.className = "c-note"; n.textContent = spec.note;
      fig.insertBefore(n, axis.nextSibling);
    }
    if (chartIO) { fig.classList.add("c-pending"); chartIO.observe(fig); }
  });
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------- research pages: table of contents from the article's h2s ---------- */
  var toc = document.querySelector(".toc");
  var article = document.querySelector(".article-grid article");
  var tocLinks = [];
  if (toc && article) {
    var hs = article.querySelectorAll("h2");
    if (hs.length > 2) {
      var ol = document.createElement("ol");
      hs.forEach(function (h, i) {
        if (!h.id) h.id = "s-" + (h.textContent || "section").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "s" + i;
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = "#" + h.id; a.textContent = h.textContent;
        li.appendChild(a); ol.appendChild(li); tocLinks.push(a);
      });
      var label = document.createElement("b"); label.textContent = "On this page";
      toc.appendChild(label); toc.appendChild(ol);
      toc.hidden = false;
    }
  }

  /* ---------- current section highlight (home nav and research TOC) ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav ul a[href^="#"]')).concat(tocLinks);
  if (navLinks.length && hasIO) {
    var map = {};
    navLinks.forEach(function (a) { var id = a.getAttribute("href").slice(1); (map[id] = map[id] || []).push(a); });
    var current = null;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          if (current) current.forEach(function (a) { a.removeAttribute("aria-current"); });
          current = map[en.target.id];
          current.forEach(function (a) { a.setAttribute("aria-current", "true"); });
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el); });
  }
})();
