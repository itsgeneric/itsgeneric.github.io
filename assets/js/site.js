/* anirudhr.me: small progressive enhancements. Every page is fully readable without JavaScript. */
(function () {
  "use strict";
  var root = document.documentElement;

  /* ---------- theme toggle (auto -> light/dark override, remembered) ---------- */
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  var toggle = document.querySelector(".theme-toggle");
  function paint() {
    if (!toggle) return;
    var dark = isDark();
    toggle.innerHTML = dark ? SUN : MOON;
    toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    toggle.title = toggle.getAttribute("aria-label");
  }
  if (toggle) {
    toggle.hidden = false;
    paint();
    toggle.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      paint();
    });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(paint);
    }
  }

  /* ---------- abstract / BibTeX / details panels ---------- */
  document.querySelectorAll("[data-panel]").forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute("data-panel"));
    if (!panel) return;
    btn.setAttribute("aria-controls", panel.id);
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      // close sibling panels of the same publication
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
      var bar = document.createElement("div");
      var isRange = b.from != null;
      bar.className = "c-bar" + (isRange ? " range" : "");
      var start = isRange ? pct(b.from) : 0;
      bar.style.left = start + "%";
      bar.style.width = Math.max(0, pct(b.value) - start) + "%";
      var val = document.createElement("span");
      val.className = "c-val";
      val.textContent = isRange ? (fmt(b.from, spec).replace(spec.unit || "", "") + "–" + fmt(b.value, spec)) : fmt(b.value, spec);
      if (pct(b.value) > 78 && isRange) {
        // near the right edge: put the label just left of the range bar so it never overflows
        val.style.right = (100 - start) + "%";
        val.style.paddingLeft = "0"; val.style.paddingRight = ".4rem";
      } else {
        val.style.left = pct(b.value) + "%";
      }
      var hit = document.createElement("div");
      hit.className = "c-hit";
      var text = b.label + ": " + val.textContent + (b.tip ? " · " + b.tip : "");
      hit.addEventListener("mousemove", function (e) { showTip(text, e.clientX, e.clientY); });
      hit.addEventListener("mouseleave", hideTip);
      hit.addEventListener("touchstart", function (e) { var t = e.touches[0]; showTip(text, t.clientX, t.clientY); }, { passive: true });
      track.appendChild(bar); track.appendChild(val); track.appendChild(hit);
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
  });
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------- current section highlight in nav (home page) ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav ul a[href^="#"]'));
  if (links.length && "IntersectionObserver" in window) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.removeAttribute("aria-current"); });
          map[en.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el); });
  }
})();
