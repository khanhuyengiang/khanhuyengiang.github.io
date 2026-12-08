(function () {
  "use strict";
  var DATA = window.RULERS, REG = window.REGIONS;
  var RING = { eu: "--r-eu", med: "--r-med", me: "--r-me", as: "--r-as", af: "--r-af", am: "--r-am" };
  var TAGCOL = { documented: "mint", disputed: "yellow", legend: "rose" };
  var plot = document.getElementById("plot"), card = document.getElementById("card"), tray = document.getElementById("trayfaces");
  var state = { region: "all", q: "", sel: null };
  var byId = {}, faces = {}, pos = {}, dragged = false, pix = false;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function initials(n) { var w = n.replace(/^(The|Emperor|Crown Prince|Queen|King|Duke|Nobles of the)\s+/i, "").split(/[\s,]+/); return (w[0][0] + (w[1] ? w[1][0] : "")).toUpperCase(); }
  function year(s) { var m = /(\d+)/.exec(s), y = m ? +m[1] : 0; return /BC/.test(s) ? -y : y; }
  function band(v) { return Math.min(4, Math.floor(v / 20)) * 20 + 10; }   // the semi-ranking: five coarse bands per axis

  DATA.forEach(function (d) { byId[d.id] = d; d.placed = false; d.year = year(d.died); d.semi = { drama: band(d.drama), funny: band(d.funny) }; });
  var ORDER = DATA.slice().sort(function (a, b) { return a.year - b.year; });   // the tray is in date order, so it gives nothing away

  /* ---------- compass: two axes, four quadrants ---------- */
  ["q-tl", "q-tr", "q-bl", "q-br", "ax-x", "ax-y"].forEach(function (c) { plot.appendChild(el("div", "q " + c)); });
  var tip = el("div", "tip"); tip.hidden = true; plot.appendChild(tip);

  /* ---------- faces ---------- */
  DATA.forEach(function (d) {
    var b = el("button", "face intray"); b.type = "button"; b.dataset.id = d.id; b.title = d.name;
    b.style.setProperty("--ring", "var(" + RING[d.region] + ")");
    b.setAttribute("aria-label", d.name + ", died " + d.died);
    if (d.img) { var im = new Image(); im.src = d.img; im.alt = ""; im.decoding = "async"; im.draggable = false; b.style.setProperty("--pos", d.pos); b.appendChild(im); }
    else b.appendChild(el("span", "ini", esc(initials(d.name))));
    faces[d.id] = b;
    b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") showTip(d); });
    b.addEventListener("pointerleave", hideTip);
    b.addEventListener("focus", function () { showTip(d); });
    b.addEventListener("blur", hideTip);
    b.addEventListener("click", function () { if (!dragged) select(d.id); });
  });
  function showTip(d) {
    var p = pos[d.id]; if (!d.placed || !p) return;
    tip.textContent = d.name; tip.hidden = false;
    tip.style.left = Math.min(Math.max(p.x, 70), plot.clientWidth - 70) + "px"; tip.style.top = (p.y - p.r) + "px";
  }
  function hideTip() { tip.hidden = true; }

  /* ---------- the tray ---------- */
  function refillTray() {
    var n = 0;
    ORDER.forEach(function (d) { if (!d.placed) { tray.appendChild(faces[d.id]); n++; } });
    document.getElementById("traycount").textContent = n ? "(" + n + ")" : "(all placed)";
  }

  /* ---------- layout: placed faces sit where they were put, overlapping ones are pushed apart ---------- */
  function faceDiameter() { var W = plot.clientWidth; return Math.max(32, Math.min(W * (W < 520 ? .1 : .062), 60)); }
  function layout(pinned) {
    var W = plot.clientWidth, H = plot.clientHeight, d = faceDiameter(), r = d / 2, m = r + 6;
    document.documentElement.style.setProperty("--d", d + "px");
    var P = [];
    ORDER.forEach(function (it, i) {
      if (!it.placed) return;
      var hx = m + it.drama / 100 * (W - 2 * m), hy = m + (1 - it.funny / 100) * (H - 2 * m);
      P.push({ id: it.id, hx: hx, hy: hy, x: hx + ((i * 37) % 11 - 5) * .3, y: hy + ((i * 53) % 11 - 5) * .3 });
    });
    var gap = d * 1.06;
    for (var k = 0; k < 200; k++) {
      for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) {
        var a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, dist = Math.sqrt(dx * dx + dy * dy) || .01;
        if (dist < gap) {
          var push = (gap - dist) / 2, ux = dx / dist, uy = dy / dist;
          var wa = a.id === pinned ? 0 : 1, wb = b.id === pinned ? 0 : 1, wt = wa + wb || 1;
          a.x -= ux * push * 2 * wa / wt; a.y -= uy * push * 2 * wa / wt;
          b.x += ux * push * 2 * wb / wt; b.y += uy * push * 2 * wb / wt;
        }
      }
      P.forEach(function (p) {
        if (p.id !== pinned) { p.x += (p.hx - p.x) * .015; p.y += (p.hy - p.y) * .015; }
        p.x = Math.min(W - m, Math.max(m, p.x)); p.y = Math.min(H - m, Math.max(m, p.y));
      });
    }
    P.forEach(function (p) {
      pos[p.id] = { x: p.x, y: p.y, r: r };
      faces[p.id].style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px)";
    });
  }

  function putOnPlot(d, drama, funny) {
    d.placed = true; d.drama = drama; d.funny = funny;
    var f = faces[d.id]; f.classList.remove("intray"); f.title = ""; plot.appendChild(f);
  }
  function putInTray(d) {
    d.placed = false; var f = faces[d.id]; f.classList.add("intray"); f.title = d.name; f.style.transform = ""; delete pos[d.id];
  }
  function pct(e) {   // pointer position -> compass values
    var rc = plot.getBoundingClientRect(), r = faceDiameter() / 2, m = r + 6;
    var x = Math.min(Math.max(e.clientX - rc.left, m), rc.width - m), y = Math.min(Math.max(e.clientY - rc.top, m), rc.height - m);
    return { drama: (x - m) / (rc.width - 2 * m) * 100, funny: (1 - (y - m) / (rc.height - 2 * m)) * 100 };
  }

  /* ---------- selection and filters ---------- */
  function select(id, fromHash) {
    state.sel = id;
    Object.keys(faces).forEach(function (k) { faces[k].classList.toggle("sel", k === id); });
    var d = byId[id];
    if (!d) { card.innerHTML = '<p class="empty muted">Click a face to see how they died.</p>'; return; }
    var face = d.img
      ? '<img src="' + (pix ? d.px : d.img) + '" alt="" style="--pos:' + d.pos + ';--ring:var(' + RING[d.region] + ')">'
      : '<span class="ph" style="--ring:var(' + RING[d.region] + ')">' + esc(initials(d.name)) + '</span>';
    var tagText = { documented: "Documented", disputed: "Disputed", legend: "Legend" }[d.cert];
    card.innerHTML =
      '<div class="who">' + face + '<div><h3>' + esc(d.name) + '</h3><p class="meta">Died ' + esc(d.died) + ' · ' + esc(REG[d.region]) + '</p></div></div>' +
      '<p class="whoami">' + esc(d.who) + '</p>' +
      '<p class="story"><b>How they died.</b> ' + esc(d.blurb) + '</p>' +
      '<div class="chips"><span class="chip ' + TAGCOL[d.cert] + '">' + tagText + '</span></div>' +
      '<p class="links2"><a href="' + d.wiki + '" target="_blank" rel="noopener">Read more on Wikipedia</a></p>';
    if (!fromHash) { try { history.replaceState(null, "", "#" + id); } catch (e) {} }
  }
  function applyFilter() {
    var q = state.q.trim().toLowerCase();
    DATA.forEach(function (d) {
      var ok = (state.region === "all" || d.region === state.region) && (!q || d.name.toLowerCase().indexOf(q) >= 0);
      faces[d.id].classList.toggle("dim", !ok);
    });
  }
  var chips = document.getElementById("chips");
  [["all", "All"]].concat(Object.keys(REG).map(function (k) { return [k, REG[k]]; })).forEach(function (r) {
    var b = el("button", "btn small", (r[0] === "all" ? "" : '<i style="--dot:var(' + RING[r[0]] + ')"></i>') + esc(r[1]));
    b.type = "button"; b.setAttribute("aria-pressed", r[0] === "all"); b.dataset.r = r[0];
    b.addEventListener("click", function () {
      state.region = r[0];
      Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute("aria-pressed", c.dataset.r === r[0]); });
      applyFilter();
    });
    chips.appendChild(b);
  });
  document.getElementById("q").addEventListener("input", function (e) { state.q = e.target.value; applyFilter(); });

  /* ---------- rankings: only from what has been placed ---------- */
  function top(listId, key) {
    var ol = document.getElementById(listId); ol.innerHTML = "";
    var placed = DATA.filter(function (d) { return d.placed; });
    if (!placed.length) { ol.appendChild(el("li", "muted", "Place some faces first.")); ol.style.listStyle = "none"; ol.style.paddingLeft = "0"; return; }
    ol.style.listStyle = ""; ol.style.paddingLeft = "";
    placed.sort(function (a, b) { return b[key] - a[key]; }).slice(0, 8).forEach(function (d) {
      var li = el("li"), b = el("button", null, esc(d.name) + ' <small>' + esc(d.died) + '</small>');
      b.type = "button"; b.addEventListener("click", function () { select(d.id); }); li.appendChild(b); ol.appendChild(li);
    });
  }
  function ranks() { top("top-funny", "funny"); top("top-drama", "drama"); }

  /* ---------- credits ---------- */
  var cr = document.getElementById("credits");
  DATA.forEach(function (d) {
    if (!d.credit) return;
    var c = d.credit, li = el("li");
    li.innerHTML = esc(d.name) + ': <a href="' + esc(c.page || "#") + '" target="_blank" rel="noopener">' + esc(String(c.file || "file").replace(/_/g, " ")) + '</a>' +
      (c.artist ? ', ' + esc(c.artist) : "") + (c.license ? ', ' + esc(c.license) : "");
    cr.appendChild(li);
  });

  /* ---------- pixel faces ---------- */
  var pxbtn = document.getElementById("pxbtn");
  function setPix(on) {
    pix = on; document.body.classList.toggle("pixfaces", on); pxbtn.setAttribute("aria-pressed", on);
    DATA.forEach(function (d) { var im = d.img && faces[d.id].querySelector("img"); if (im) im.src = on ? d.px : d.img; });
    if (state.sel) select(state.sel, true);
    try { localStorage.setItem("royal-pixel", on ? "1" : "0"); } catch (e) {}
  }
  pxbtn.addEventListener("click", function () { setPix(!pix); });

  /* ---------- dragging: tray to compass, compass to compass, compass back to the tray ---------- */
  var drag = null;
  document.addEventListener("pointerdown", function (e) {
    var f = e.target.closest && e.target.closest(".face"); if (!f || (e.button && e.button > 0)) return;
    drag = { id: f.dataset.id, moved: false, x: e.clientX, y: e.clientY };
    f.setPointerCapture(e.pointerId); e.preventDefault();
  });
  document.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var f = faces[drag.id];
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      drag.moved = true; dragged = true; hideTip();
      document.documentElement.style.setProperty("--d", faceDiameter() + "px");
      f.classList.add("flying");
    }
    f.style.left = e.clientX + "px"; f.style.top = e.clientY + "px";
  });
  function end(e) {
    if (!drag) return;
    var d = byId[drag.id], f = faces[d.id], was = drag.moved; drag = null;
    if (was) {
      f.classList.remove("flying"); f.style.left = f.style.top = "";
      var rc = plot.getBoundingClientRect();
      var inside = e.clientX >= rc.left && e.clientX <= rc.right && e.clientY >= rc.top && e.clientY <= rc.bottom;
      if (inside) { var v = pct(e); putOnPlot(d, v.drama, v.funny); layout(d.id); } else { putInTray(d); layout(); }
      refillTray(); ranks();
      setTimeout(function () { dragged = false; }, 0);
    }
  }
  document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);

  /* ---------- the demo buttons ---------- */
  document.getElementById("semi").addEventListener("click", function () {
    var from = {}, plotRc;
    DATA.forEach(function (d) { if (!d.placed) { var rc = faces[d.id].getBoundingClientRect(); from[d.id] = { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }; } });
    DATA.forEach(function (d) { putOnPlot(d, d.semi.drama, d.semi.funny); });
    layout(); refillTray(); ranks();
    plotRc = plot.getBoundingClientRect();
    DATA.forEach(function (d) {
      var f = faces[d.id], s = from[d.id], p = pos[d.id]; if (!s || !p) return;
      var fin = f.style.transform;
      f.style.transition = "none"; f.style.transform = "translate(" + (s.x - plotRc.left).toFixed(1) + "px," + (s.y - plotRc.top).toFixed(1) + "px)";
      void f.offsetWidth;
      f.style.transition = ""; f.style.transitionDelay = (Math.random() * .7).toFixed(2) + "s"; f.style.transform = fin;
      setTimeout(function () { f.style.transitionDelay = ""; }, 1800);
    });
  });
  document.getElementById("clear").addEventListener("click", function () {
    DATA.forEach(function (d) { putInTray(d); }); refillTray(); ranks(); layout();
  });
  document.getElementById("copy").addEventListener("click", function () {
    var o = {}; DATA.forEach(function (d) { if (d.placed) o[d.id] = [Math.round(d.drama * 10) / 10, Math.round(d.funny * 10) / 10]; });
    var text = JSON.stringify(o), msg = document.getElementById("copied");
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
      function () { msg.textContent = "Copied the layout of " + Object.keys(o).length + " faces."; },
      function () { msg.textContent = "Copy failed."; });
  });

  /* ---------- start ---------- */
  refillTray(); ranks(); applyFilter(); layout();
  try { if (localStorage.getItem("royal-pixel") === "1") setPix(true); } catch (e) {}
  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { layout(); }, 80); });
  var h = location.hash.slice(1); if (h && byId[h]) select(h, true);
  addEventListener("hashchange", function () { var h2 = location.hash.slice(1); if (h2 && byId[h2]) select(h2, true); });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(plot);
})();
