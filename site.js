/* =========================================================
   Hetansh Bhuta — flight engine
   One continuous 3D space; scroll = altitude + forward flight.
   ========================================================= */
(function () {
  "use strict";
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* ---------------------------------------------------------
     DATA — easy to edit & grow
  --------------------------------------------------------- */
  var STOPS = [
    { year: "2023 – 2025", org: "University of South Florida", role: "Tampa, FL · B.S. Computer Science",
      note: "Built the foundational knowledge for backend architecture, multi-phase database design, and data structures. Transitioned from core academic concepts to engineering scalable software.",
      stack: "Java, C++, SQL, PostgreSQL" },
    { year: "2024", org: "CyberWeb Hotels", role: "Machine Learning & AI Intern",
      note: "Engineered NLP-driven automation tools and AI chatbots deployed across 15+ properties. Focused on processing natural language data to automate customer service workflows and reduce manual data entry.",
      stack: "Python, NLP, Data Extraction APIs" },
    { year: "2025", org: "Moffitt Cancer Center", role: "Tampa, FL · Undergraduate Researcher",
      note: "Developed reinforcement learning agents to detect and correct model drift in mammography algorithms. Optimized performance and maintained accuracy across a pipeline of over 1 million medical records.",
      stack: "PyTorch, Python, Statistical Process Control" },
    { year: "2026 – Present", org: "Raymond James", role: "Tampa, FL · Software Developer (RCS)",
      note: "Architecting AI-driven microservices to enhance internal financial products. Integrating Large Language Models (LLMs) into enterprise software pipelines with a strict focus on system reliability, automation, and data security.",
      stack: "Python, LLMs, Enterprise APIs, Microservices" },
    { year: "2026 – Present", org: "Georgia Tech", role: "Atlanta, GA · M.S. Computer Science",
      note: "Pursuing advanced coursework in Artificial Intelligence. Focused on designing autonomous AI agents, implementing complex search algorithms, and mastering scalable machine learning concepts.",
      stack: "Advanced AI, Minimax Algorithms, Search Heuristics" }
  ];

  var PROJECTS = [
    {
      name: "Agnix", tag: "AUTOMATED PPC", status: "IN DEVELOPMENT",
      desc: "An automation layer for pay-per-click advertising. Agnix watches your campaigns around the clock — adjusting bids and budgets, catching waste, and surfacing what's actually working — so marketers stop babysitting dashboards and start trusting the numbers.",
      chips: [],
      link: "https://www.agnixads.com/", glyph: "radar"
    }
  ];

  // Gallery — drop new images in assets/photos/ and add a row here.
  var GALLERY = [
    { src: "assets/photos/lighthouse.jpg", thumb: "assets/photos/lighthouse-med.jpg", cap: "Ponce Inlet, FL", geo: "29.08°N 80.93°W · GOLDEN HOUR", badge: "01" },
    { src: "assets/photos/oregon.jpg", thumb: "assets/photos/oregon-med.jpg", cap: "Cape Cove, Oregon", geo: "44.13°N 124.12°W · PACIFIC NW", badge: "02" },
    { src: "assets/photos/rockies.jpg", thumb: "assets/photos/rockies-med.jpg", cap: "Blue hour, high country", geo: "COLORADO ROCKIES · DUSK", badge: "03" },
    { src: "assets/photos/manhattan.jpg", thumb: "assets/photos/manhattan-med.jpg", cap: "Manhattan after dark", geo: "40.76°N 73.98°W · NEW YORK", badge: "04" },
    { src: "assets/photos/dji1.jpg", thumb: "assets/photos/dji1-med.jpg", cap: "Bean Point, Anna Maria Island", geo: "27.538°N 82.748°W · GOLDEN HOUR · ALT 38M", badge: "05" },
    { src: "assets/photos/dji2.jpg", thumb: "assets/photos/dji2-med.jpg", cap: "Pistol River, Oregon", geo: "42.192°N 124.371°W · GOLD BEACH · ALT 92M", badge: "06" },
    { src: "assets/photos/dji3.jpg", thumb: "assets/photos/dji3-med.jpg", cap: "Indian Rocks Beach, FL", geo: "27.735°N 82.752°W · SUNSET · ALT 40M", badge: "07" }
  ];
  // How many "awaiting upload" slots to show as an invitation to add more.
  var EMPTY_SLOTS = 0;

  /* ---------------------------------------------------------
     INJECT — Journey stops
  --------------------------------------------------------- */
  var legsEl = document.getElementById("legs");
  var legbase = document.getElementById("legbase");
  var legfill = document.getElementById("legfill");
  var legtrack = document.getElementById("legtrack");
  var legstrip = document.getElementById("legstrip");
  var leghint = document.getElementById("leghint");
  var legNodes = [];
  STOPS.forEach(function (s, i) {
    var el = document.createElement("div");
    el.className = "leg " + (i % 2 === 0 ? "up" : "down");
    el.innerHTML =
      '<span class="leg-tick"></span>' +
      '<span class="leg-node"></span>' +
      '<div class="leg-card">' +
        '<div class="leg-year">' + s.year + '</div>' +
        '<div class="leg-city">' + s.org + '</div>' +
        '<div class="leg-role">' + s.role + '</div>' +
        '<div class="leg-note">' + s.note + '</div>' +
        '<div class="leg-coord"><b>Tech Stack:</b> ' + s.stack + '</div>' +
      '</div>';
    legsEl.appendChild(el);
    legNodes.push(el);
  });

  // layout recomputed on load + resize so the strip scales to any leg count
  var JLAYOUT = { legW: 0, track: 0, first: 0, last: 0, travel: 0, centers: [] };
  function layoutJourney() {
    var n = STOPS.length;
    var vw = legstrip.clientWidth || window.innerWidth;
    var legW = vw < 760 ? vw * 0.86 : Math.max(320, Math.min(vw * 0.6, 520));
    JLAYOUT.legW = legW;
    JLAYOUT.track = legW * n;
    JLAYOUT.centers = [];
    for (var i = 0; i < n; i++) JLAYOUT.centers.push(i * legW + legW / 2);
    JLAYOUT.first = JLAYOUT.centers[0];
    JLAYOUT.last = JLAYOUT.centers[n - 1];
    JLAYOUT.travel = JLAYOUT.last - JLAYOUT.first;
    legNodes.forEach(function (el) { el.style.width = legW + "px"; });
    legbase.style.width = JLAYOUT.track + "px";
    journey.style.height = (window.innerHeight + JLAYOUT.travel + window.innerHeight * 0.25) + "px";
  }

  /* ---------------------------------------------------------
     INJECT — Projects
  --------------------------------------------------------- */
  var glyphs = {
    radar: '<svg viewBox="0 0 200 200" fill="none">' +
      '<circle cx="100" cy="100" r="78" stroke="#ff8a3c" stroke-width="1.2" opacity=".5"/>' +
      '<circle cx="100" cy="100" r="52" stroke="#ff8a3c" stroke-width="1.2" opacity=".4"/>' +
      '<circle cx="100" cy="100" r="26" stroke="#ff8a3c" stroke-width="1.2" opacity=".3"/>' +
      '<line x1="22" y1="100" x2="178" y2="100" stroke="#ff8a3c" stroke-width="1" opacity=".25"/>' +
      '<line x1="100" y1="22" x2="100" y2="178" stroke="#ff8a3c" stroke-width="1" opacity=".25"/>' +
      '<g class="radar-sweep">' +
        '<path d="M100 100 L178 100 A78 78 0 0 0 139 32 Z" fill="url(#sweepG)"/>' +
        '<line x1="100" y1="100" x2="178" y2="100" stroke="#ffb070" stroke-width="1.6"/>' +
      '</g>' +
      '<circle cx="64" cy="132" r="2.5" fill="#5fb3bd"/>' +
      '<circle cx="120" cy="150" r="2" fill="#f4ead8"/>' +
      '<a class="radar-blip" href="https://www.agnixads.com/" target="_blank" rel="noopener">' +
        '<title>Open Agnix \u2192 agnixads.com</title>' +
        '<circle class="blip-ring" cx="148" cy="72"/>' +
        '<circle class="blip-core" cx="148" cy="72" r="4.5"/>' +
        '<circle class="blip-hit" cx="148" cy="72" r="20"/>' +
      '</a>' +
      '<defs><radialGradient id="sweepG" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(100 100) scale(78)"><stop offset="0" stop-color="#ff8a3c" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a3c" stop-opacity="0"/></radialGradient></defs>' +
    '</svg>'
  };
  var ICON_LINK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="8 7 17 7 17 16"/></svg>';
  var projList = document.getElementById("projList");
  PROJECTS.forEach(function (p) {
    var el = document.createElement("article");
    el.className = "proj"; el.setAttribute("data-tilt", "");
    var linkHtml = p.link
      ? '<a class="proj-link" href="' + p.link + '" target="_blank" rel="noopener">VISIT PROJECT <span>→</span></a>'
      : '<a class="proj-link" href="#contact"><span>●</span> BUILDING NOW — ASK ME ABOUT IT</a>';
    var iconHref = p.link || "#contact";
    var iconAttrs = p.link ? ' target="_blank" rel="noopener"' : '';
    var iconTitle = p.link ? ("Open " + p.name) : ("Link coming soon \u2014 ask me");
    el.innerHTML =
      '<div class="proj-body">' +
        '<div class="proj-status"><i></i>' + p.status + '</div>' +
        '<div class="proj-head">' +
          '<div>' +
            '<div class="proj-name">' + p.name + '</div>' +
            '<div class="proj-tag">' + p.tag + '</div>' +
          '</div>' +
          '<a class="proj-iconlink" href="' + iconHref + '"' + iconAttrs + ' aria-label="' + iconTitle + '" title="' + iconTitle + '">' + ICON_LINK + '</a>' +
        '</div>' +
        '<div class="proj-desc">' + p.desc + '</div>' +
        (p.chips && p.chips.length ? '<div class="proj-meta">' + p.chips.map(function (c) { return '<span class="chip">' + c + '</span>'; }).join("") + '</div>' : '') +
        linkHtml +
      '</div>' +
      '<div class="proj-visual coming"><div class="proj-glyph">' + (glyphs[p.glyph] || "") + '</div></div>';
    projList.appendChild(el);
  });
  // "more coming" tile
  var add = document.createElement("article");
  add.className = "proj add";
  add.innerHTML = '<div class="proj-body"><div class="proj-status"><i></i>MORE INBOUND</div><div class="proj-name">More projects taxiing to the runway.</div></div>';
  projList.appendChild(add);

  /* ---------------------------------------------------------
     INJECT — Gallery
  --------------------------------------------------------- */
  var galTrack = document.getElementById("galTrack");
  // swap a .jpg/.png path for its .webp sibling (we ship both)
  function webp(p) { return p.replace(/\.(jpe?g|png)$/i, ".webp"); }
  function frameSize() {
    // every frame is the SAME block: one landscape size, bounded to viewport
    var w = Math.min(720, Math.round(window.innerWidth * 0.82));
    var h = Math.min(Math.round(w * 0.66), Math.round(window.innerHeight * 0.62));
    return { w: w, h: h };
  }
  GALLERY.forEach(function (g) {
    var sz = frameSize();
    var el = document.createElement("figure");
    el.className = "frame"; el.setAttribute("data-tilt", "");
    el.style.width = sz.w + "px"; el.style.height = sz.h + "px";
    el.setAttribute("data-full", g.src);
    el.setAttribute("data-cap", g.cap + "  ·  " + g.geo);
    el.innerHTML =
      (g.badge ? '<span class="badge">FRAME ' + g.badge + '</span>' : '') +
      '<picture>' +
        '<source srcset="' + webp(g.thumb || g.src) + '" type="image/webp" />' +
        '<img src="' + (g.thumb || g.src) + '" alt="' + g.cap + '" loading="lazy" />' +
      '</picture>' +
      '<figcaption class="meta"><span class="cap">' + g.cap + '</span><span class="geo">' + g.geo + '</span></figcaption>';
    galTrack.appendChild(el);
  });
  for (var e = 0; e < EMPTY_SLOTS; e++) {
    var em = document.createElement("figure");
    var s2 = frameSize();
    em.className = "frame empty";
    em.style.width = s2.w + "px"; em.style.height = s2.h + "px";
    em.innerHTML = '<span class="plus"><b>+</b>AWAITING UPLOAD</span>';
    galTrack.appendChild(em);
  }

  /* ---------------------------------------------------------
     LIGHTBOX
  --------------------------------------------------------- */
  var lb = document.getElementById("lightbox"),
      lbImg = document.getElementById("lbImg"),
      lbCap = document.getElementById("lbCap"),
      lbClose = document.getElementById("lbClose");
  galTrack.addEventListener("click", function (ev) {
    var f = ev.target.closest(".frame");
    if (!f || f.classList.contains("empty")) return;
    var full = f.getAttribute("data-full");
    lbImg.onerror = function () { lbImg.onerror = null; lbImg.src = full; }; // fall back to JPEG
    lbImg.src = webp(full);
    lbCap.textContent = f.getAttribute("data-cap");
    lb.classList.add("on"); lb.setAttribute("aria-hidden", "false");
  });
  function closeLb() { lb.classList.remove("on"); lb.setAttribute("aria-hidden", "true"); }
  lbClose.addEventListener("click", closeLb);
  lb.addEventListener("click", function (ev) { if (ev.target === lb || ev.target.tagName === "FIGURE") closeLb(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLb(); });

  /* ---------------------------------------------------------
     REVEAL on scroll (scroll-driven; no IntersectionObserver)
  --------------------------------------------------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll("[data-r]"));
  function revealCheck() {
    var trigger = window.innerHeight * 0.9;
    for (var i = revealEls.length - 1; i >= 0; i--) {
      var el = revealEls[i];
      if (el.getBoundingClientRect().top < trigger) {
        el.classList.add("in");
        revealEls.splice(i, 1);
      }
    }
  }

  /* ---------------------------------------------------------
     HUD — active scene → place / coord
  --------------------------------------------------------- */
  var placeEl = document.getElementById("place"),
      coordEl = document.getElementById("coord"),
      altEl = document.getElementById("alt"),
      tcEl = document.getElementById("tc"),
      barFill = document.getElementById("flightbar-fill");
  var scenes = Array.prototype.slice.call(document.querySelectorAll(".scene"));
  var lastScene = -1;
  function updateActiveScene() {
    var mid = window.scrollY + window.innerHeight * 0.5;
    var idx = 0;
    for (var i = 0; i < scenes.length; i++) { if (scenes[i].offsetTop <= mid) idx = i; }
    if (idx !== lastScene) {
      lastScene = idx;
      var el = scenes[idx];
      placeEl.innerHTML = el.getAttribute("data-place") || "—";
      coordEl.innerHTML = el.getAttribute("data-coord") || "—";
    }
  }

  // CONTACT button — animated descent to the touchdown section
  var contactBtn = document.getElementById("contactBtn");
  var descent = document.getElementById("descent");
  var flying = false;
  function flyToContact() {
    if (flying) return; flying = true;
    var target = document.getElementById("contact");
    var startY = window.scrollY;
    var endY = target.offsetTop;
    var dist = endY - startY;
    if (Math.abs(dist) < 4) { flying = false; return; }
    if (descent) descent.classList.add("on");
    if (REDUCED) {
      window.scrollTo(0, endY);
      setTimeout(function () { if (descent) descent.classList.remove("on"); flying = false; }, 200);
      return;
    }
    var dur = 1300, t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, startY + dist * e);
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(function () { if (descent) descent.classList.remove("on"); flying = false; }, 350);
    }
    requestAnimationFrame(step);
  }
  if (contactBtn) contactBtn.addEventListener("click", flyToContact);

  // timecode
  var t0 = Date.now();
  setInterval(function () {
    var s = Math.floor((Date.now() - t0) / 1000);
    var hh = String(Math.floor(s / 3600)).padStart(2, "0");
    var mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    var ss = String(s % 60).padStart(2, "0");
    tcEl.textContent = hh + ":" + mm + ":" + ss;
  }, 1000);

  /* ---------------------------------------------------------
     SCROLL ENGINE
  --------------------------------------------------------- */
  var hero = document.getElementById("hero"),
      heroWorld = document.getElementById("heroWorld"),
      heroCopy = document.getElementById("heroCopy"),
      journey = document.getElementById("journey"),
      sky = document.getElementById("sky");
  var skyLayers = {
    dawn: sky.querySelector(".s-dawn"), day: sky.querySelector(".s-day"),
    golden: sky.querySelector(".s-golden"), dusk: sky.querySelector(".s-dusk"),
    night: sky.querySelector(".s-night")
  };
  // time-of-day arc: center position + fog color [r,g,b 0..1]
  var PHASES = [
    { k: "dawn",   c: 0.04, fog: [0.14, 0.10, 0.07] },
    { k: "day",    c: 0.27, fog: [0.20, 0.28, 0.38] },
    { k: "golden", c: 0.50, fog: [0.20, 0.12, 0.07] },
    { k: "dusk",   c: 0.72, fog: [0.14, 0.09, 0.13] },
    { k: "night",  c: 0.96, fog: [0.03, 0.04, 0.09] }
  ];
  var SPREAD = 0.28;
  var vh = window.innerHeight;
  var state = { progress: 0, camZ: 40, camY: 6, alt: 0, fog: [0.08, 0.05, 0.035] };
  var target = { camZ: 40, camY: 6 };

  function sceneProgress(el) {
    var top = el.offsetTop, h = el.offsetHeight;
    return clamp((window.scrollY - top) / Math.max(1, (h - vh)), 0, 1);
  }

  function onScroll() {
    var sy = window.scrollY;
    revealCheck();
    updateActiveScene();
    var max = document.documentElement.scrollHeight - vh;
    var g = clamp(sy / Math.max(1, max), 0, 1);
    state.progress = g;
    barFill.style.width = (g * 100) + "%";

    // HERO lift-off parallax
    var hp = sceneProgress(hero);
    var he = ease(hp);
    heroWorld.style.transform = "scale(" + (1 + he * 0.22) + ") translateY(" + (-he * 12) + "%)";
    heroWorld.style.opacity = String(1 - hp * 0.9);
    heroCopy.style.transform = "translateY(" + (-he * 140) + "px)";
    heroCopy.style.opacity = String(1 - clamp(hp * 1.4, 0, 1));

    // ALTITUDE telemetry: climb through hero, cruise, descend at contact
    var alt;
    if (g < 0.18) alt = lerp(0, 165, ease(g / 0.18));
    else if (g > 0.9) alt = lerp(165, 0, ease((g - 0.9) / 0.1));
    else alt = 165 + Math.sin(g * 9) * 8;
    state.alt = alt;
    altEl.textContent = String(Math.round(alt)).padStart(3, "0");

    // EVOLVING SKY — fly from dawn → day → golden → dusk → night
    var sum = 0, w = [];
    PHASES.forEach(function (p, i) {
      var ww = Math.max(0, 1 - Math.abs(g - p.c) / SPREAD);
      ww = ww * ww * (3 - 2 * ww); // smoothstep
      w[i] = ww; sum += ww;
    });
    if (sum <= 0) { w[0] = 1; sum = 1; }
    var fog = [0, 0, 0];
    PHASES.forEach(function (p, i) {
      var o = w[i] / sum;
      skyLayers[p.k].style.opacity = o.toFixed(3);
      fog[0] += p.fog[0] * o; fog[1] += p.fog[1] * o; fog[2] += p.fog[2] * o;
    });
    state.fog = fog;

    // JOURNEY — fly the strip past a centered drone (scales to any leg count)
    var jp = sceneProgress(journey);
    var vc = (legstrip.clientWidth || window.innerWidth) / 2;
    var centeredX = JLAYOUT.first + jp * JLAYOUT.travel;
    legtrack.style.transform = "translateX(" + (vc - centeredX) + "px)";
    legfill.style.width = Math.max(0, centeredX) + "px";
    JLAYOUT.centers.forEach(function (cx, i) {
      legNodes[i].classList.toggle("active", Math.abs(cx - centeredX) < JLAYOUT.legW * 0.5);
    });
    if (leghint) leghint.style.opacity = jp > 0.03 ? "0" : "0.85";

    // 3D camera targets — fly forward + match altitude
    target.camZ = 40 - g * 780;
    target.camY = 6 + (state.alt / 165) * 26 - g * 4;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { vh = window.innerHeight; layoutJourney(); onScroll(); });

  /* ---------------------------------------------------------
     TILT (projects + frames) — pointer 3D
  --------------------------------------------------------- */
  if (!REDUCED && window.matchMedia("(pointer:fine)").matches) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "perspective(1000px) rotateY(" + (px * 7) + "deg) rotateX(" + (-py * 7) + "deg) translateZ(8px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }

  /* ---------------------------------------------------------
     WEBGL FLIGHT FIELD
  --------------------------------------------------------- */
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", function (e) {
    mouse.tx = (e.clientX / window.innerWidth - 0.5);
    mouse.ty = (e.clientY / window.innerHeight - 0.5);
  });

  function initGL() {
    if (typeof THREE === "undefined") return false;
    var canvas = document.getElementById("gl");
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch (err) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x140d09, 0.0019);
    var camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1400);
    camera.position.set(0, 6, 40);

    // round soft sprite
    function discTex() {
      var c = document.createElement("canvas"); c.width = c.height = 64;
      var g = c.getContext("2d");
      var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, "rgba(255,255,255,1)");
      grd.addColorStop(0.4, "rgba(255,235,210,0.7)");
      grd.addColorStop(1, "rgba(255,200,150,0)");
      g.fillStyle = grd; g.beginPath(); g.arc(32, 32, 32, 0, 7); g.fill();
      var t = new THREE.CanvasTexture(c); return t;
    }
    var sprite = discTex();

    // ---- TERRAIN: glowing point grid far below ----
    var GX = 70, GZ = 120, gap = 26;
    var tg = new THREE.BufferGeometry();
    var tpos = new Float32Array(GX * GZ * 3);
    var tcol = new Float32Array(GX * GZ * 3);
    var ci = new THREE.Color();
    var k = 0;
    for (var ix = 0; ix < GX; ix++) {
      for (var iz = 0; iz < GZ; iz++) {
        var x = (ix - GX / 2) * gap + (Math.random() - 0.5) * 8;
        var z = (iz - GZ / 2) * gap;
        var ridge = Math.sin(ix * 0.4) * Math.cos(iz * 0.3) * 10 + Math.sin(iz * 0.12) * 16;
        var y = -52 + ridge + (Math.random() - 0.5) * 3;
        tpos[k * 3] = x; tpos[k * 3 + 1] = y; tpos[k * 3 + 2] = z;
        var warm = 0.5 + Math.random() * 0.5;
        ci.setHSL(0.07 + Math.random() * 0.04, 0.85, 0.32 + warm * 0.22);
        tcol[k * 3] = ci.r; tcol[k * 3 + 1] = ci.g; tcol[k * 3 + 2] = ci.b;
        k++;
      }
    }
    tg.setAttribute("position", new THREE.BufferAttribute(tpos, 3));
    tg.setAttribute("color", new THREE.BufferAttribute(tcol, 3));
    var tmat = new THREE.PointsMaterial({ size: 2.4, map: sprite, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    var terrain = new THREE.Points(tg, tmat);
    scene.add(terrain);

    // ---- DUST: warm motes filling the corridor ----
    var N = window.innerWidth < 700 ? 700 : 1500;
    var dg = new THREE.BufferGeometry();
    var dpos = new Float32Array(N * 3);
    var dcol = new Float32Array(N * 3);
    var seed = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      dpos[i * 3] = (Math.random() - 0.5) * 600;
      dpos[i * 3 + 1] = (Math.random() - 0.5) * 280 + 20;
      dpos[i * 3 + 2] = -820 + Math.random() * 880;
      var h = Math.random();
      ci.setHSL(0.06 + h * 0.05, 0.9, 0.55 + Math.random() * 0.3);
      dcol[i * 3] = ci.r; dcol[i * 3 + 1] = ci.g; dcol[i * 3 + 2] = ci.b;
      seed[i] = Math.random() * 6.28;
    }
    dg.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
    dg.setAttribute("color", new THREE.BufferAttribute(dcol, 3));
    var dmat = new THREE.PointsMaterial({ size: 3.2, map: sprite, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    var dust = new THREE.Points(dg, dmat);
    scene.add(dust);

    // ---- WAYPOINT rings you fly through ----
    var rings = [];
    for (var r = 0; r < 7; r++) {
      var geo = new THREE.RingGeometry(36, 36.6, 64);
      var mat = new THREE.MeshBasicMaterial({ color: 0xff8a3c, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      var ring = new THREE.Mesh(geo, mat);
      ring.position.set((Math.random() - 0.5) * 60, 8 + (Math.random() - 0.5) * 30, -60 - r * 110);
      ring.rotation.z = Math.random() * 3;
      scene.add(ring); rings.push(ring);
    }

    function resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener("resize", resize);

    var clock = 0, paused = false;
    document.addEventListener("visibilitychange", function () { paused = document.hidden; });

    function frame() {
      requestAnimationFrame(frame);
      if (paused) return;
      clock += 0.016;
      // ease camera toward scroll targets
      state.camZ = lerp(state.camZ, target.camZ, 0.06);
      state.camY = lerp(state.camY, target.camY, 0.06);
      camera.position.z = state.camZ;
      camera.position.y = state.camY;
      // mouse parallax look
      mouse.x = lerp(mouse.x, mouse.tx, 0.05);
      mouse.y = lerp(mouse.y, mouse.ty, 0.05);
      camera.rotation.y = -mouse.x * 0.18;
      camera.rotation.x = mouse.y * 0.12 - 0.04;
      camera.position.x = mouse.x * 22;
      // gentle drift
      var dp = dust.geometry.attributes.position.array;
      for (var i = 0; i < N; i++) {
        dp[i * 3 + 1] += Math.sin(clock * 0.5 + seed[i]) * 0.02;
      }
      dust.geometry.attributes.position.needsUpdate = true;
      rings.forEach(function (rg, idx) { rg.rotation.z += 0.0015 + idx * 0.0004; });
      terrain.rotation.z = Math.sin(clock * 0.05) * 0.01;
      // fog follows the time-of-day arc
      scene.fog.color.setRGB(
        lerp(scene.fog.color.r, state.fog[0], 0.04),
        lerp(scene.fog.color.g, state.fog[1], 0.04),
        lerp(scene.fog.color.b, state.fog[2], 0.04)
      );
      renderer.render(scene, camera);
    }
    if (REDUCED) { renderer.render(scene, camera); } else { frame(); }
    return true;
  }

  /* ---------------------------------------------------------
     BOOT
  --------------------------------------------------------- */
  var heroCopyEl = document.querySelector(".hero-copy");
  heroCopy.parentElement.classList.add("lift");
  function arm() {
    heroCopy.parentElement.classList.remove("lift");
    heroCopy.parentElement.classList.add("armed");
    var k = heroCopy.querySelector(".kicker");
    if (k) setTimeout(function () { k.innerHTML = '<span class="dot"></span>AIRBORNE — TAMPA, FL'; }, 2600);
  }

  window.addEventListener("load", function () {
    layoutJourney();
    onScroll();
    if (REDUCED) { heroCopy.parentElement.classList.remove("lift"); }
    else { setTimeout(arm, 250); }
    initGL();
  });
  // also run once immediately so layout-dependent positions settle
  layoutJourney();
  onScroll();
})();
