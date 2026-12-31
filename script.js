(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Chart: values come from the table on the page. */
  var rows = $$("#values tbody tr").map(function (r) {
    return { q: r.cells[0].textContent, w: parseFloat(r.cells[1].textContent), m: parseFloat(r.cells[2].textContent) };
  });
  var plot = $("#plot"), svgs = $$("svg", plot), at = rows.length - 1;
  plot.tabIndex = 0;
  plot.setAttribute("role", "slider");
  plot.setAttribute("aria-label", "Quarter");
  plot.setAttribute("aria-valuemin", 0);
  plot.setAttribute("aria-valuemax", at);
  function show(i) {
    at = Math.max(0, Math.min(rows.length - 1, i));
    var d = rows[at], w = d.w.toFixed(1) + "%", m = d.m.toFixed(1) + "%";
    $("#rq").textContent = d.q;
    plot.setAttribute("aria-valuenow", at);
    plot.setAttribute("aria-valuetext", d.q + ": women " + w + ", men " + m);
    svgs.forEach(function (s) {
      var g = s.dataset, x = +g.l + at * g.step, y = function (v) { return +g.t + (25 - v) / 25 * g.h; };
      var c = $(".cross", s); c.setAttribute("x1", x); c.setAttribute("x2", x);
      [["women", d.w, w], ["men", d.m, m]].forEach(function (k) {
        var dot = $("circle." + k[0], s), t = $(".val." + k[0], s);
        dot.setAttribute("cx", x); dot.setAttribute("cy", y(k[1]));
        t.setAttribute("x", x); t.setAttribute("y", y(k[1]) - 14); t.textContent = k[2];
      });
    });
  }
  show(at);
  function point(e) {
    var s = svgs.filter(function (v) { return v.getBoundingClientRect().width; })[0], r = s.getBoundingClientRect();
    show(Math.round(((e.clientX - r.left) * s.viewBox.baseVal.width / r.width - s.dataset.l) / s.dataset.step));
  }
  plot.addEventListener("pointermove", point);
  plot.addEventListener("pointerdown", point);
  plot.addEventListener("keydown", function (e) {
    var k = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: rows.length - 1 }[e.key];
    if (k !== undefined) { e.preventDefault(); show(k); }
  });

  /* Projects: filter, and show or hide the five smaller ones. */
  var buttons = $$(".filter button"), items = $$("[data-cat]"), more = $("#more"), toggle = $("#toggle");
  var active = "all", expanded = false;
  function draw() {
    var n = 0;
    more.hidden = active === "all" && !expanded;
    toggle.hidden = active !== "all";
    toggle.setAttribute("aria-expanded", expanded);
    toggle.textContent = expanded ? "Show fewer projects" : "Show more projects";
    items.forEach(function (p) {
      p.hidden = active !== "all" && p.dataset.cat.split(" ").indexOf(active) < 0;
      if (!p.hidden && !(more.hidden && more.contains(p))) n++;
    });
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.f === active); });
    return n;
  }
  function update() { $("#count").textContent = draw() + " projects shown"; }
  buttons.forEach(function (b) { b.addEventListener("click", function () { active = b.dataset.f; update(); }); });
  toggle.addEventListener("click", function () { expanded = !expanded; update(); });
  /* A link to a hidden project brings it back first. */
  function reveal(hash) {
    var t = hash.length > 1 && document.getElementById(hash.slice(1));
    if (!t || !t.dataset.cat) return;
    if (t.hidden) active = "all";
    if (more.contains(t)) expanded = true;
    draw();
    return t;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    /* A highlighted word in the sentence opens Projects with its filter on. */
    if (a.dataset.go) { active = a.dataset.go; update(); } else reveal(a.hash);
  }, true);
  draw();
  var first = reveal(location.hash);
  if (first) first.scrollIntoView();

  /* Contact: copy the address. */
  var copy = $("#copy"), face = copy.lastElementChild, said = $("#copied"), back;
  function tell(ok) {
    face.textContent = ok ? "Copied" : "Failed";
    said.textContent = ok ? "Email address copied" : "Could not copy the email address";
    copy.classList.toggle("done", ok);
    clearTimeout(back);
    back = setTimeout(function () { face.textContent = "Copy"; said.textContent = ""; copy.classList.remove("done"); }, 2000);
  }
  copy.addEventListener("click", function () {
    if (!navigator.clipboard) { tell(false); return; }
    navigator.clipboard.writeText("roaaalhaamad@gmail.com").then(function () { tell(true); }, function () { tell(false); });
  });

  /* Top bar: the menu on small screens. */
  var nav = $("#nav"), menu = $(".menu"), links = $$("a", nav);
  function menuOpen(on) {
    nav.classList.toggle("open", on);
    menu.setAttribute("aria-expanded", on);
    menu.textContent = on ? "Close" : "Menu";
  }
  menu.addEventListener("click", function () { menuOpen(!nav.classList.contains("open")); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { menuOpen(false); menu.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (e.target !== menu && (!nav.contains(e.target) || e.target.closest("a"))) menuOpen(false);
  });

  /* Top bar: mark the current section. A clicked section stays marked until the
     reader scrolls, because the last ones cannot reach the top of the screen. */
  var parts = links.map(function (a) { return document.getElementById(a.hash.slice(1)); }), held = "", queued = false;
  function spot() {
    queued = false;
    var now = held, h = innerHeight;
    /* Near the end of the page the marker line moves down, so short last sections get their turn. */
    var left = Math.min(1, (document.documentElement.scrollHeight - h - scrollY) / h), line = h * (1 - .65 * left);
    if (!now) {
      parts.forEach(function (p) { if (p.getBoundingClientRect().top <= line) now = p.id; });
    }
    links.forEach(function (a) {
      if (a.hash === "#" + now) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  function later() { if (!queued) { queued = true; requestAnimationFrame(spot); } }
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var part = parts.filter(function (p) { return p.contains(document.getElementById(a.hash.slice(1))); })[0];
    held = part ? part.id : "";
    later();
  });
  ["wheel", "touchmove", "keydown", "pointerdown"].forEach(function (n) {
    addEventListener(n, function () { held = ""; }, { passive: true });
  });
  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", later);
  spot();
})();
