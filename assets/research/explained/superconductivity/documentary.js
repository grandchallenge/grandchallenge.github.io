"use strict";
/* Grand Challenge Labs — Superconductivity Documentary Interactive Engine
 * Zero external dependencies. Respects prefers-reduced-motion and dark mode.
 */
(function (root) {
  if (!root.document) return;
  const d = root.document;
  const by = (id) => d.getElementById(id);
  const reducedMotion = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function themeColors() {
    const dark = d.documentElement.classList.contains("dark");
    return dark
      ? {
          bg: "#161d26",
          card: "#1b2430",
          ink: "#eef2f6",
          muted: "#9aa8b8",
          blue: "#6ea8fe",
          blueSoft: "rgba(110,168,254,0.18)",
          ochre: "#e59a5c",
          ochreSoft: "rgba(229,154,92,0.20)",
          teal: "#4ecdc4",
          line: "#2d3a4b",
          grid: "#263241",
          danger: "#f07167",
        }
      : {
          bg: "#fffdf8",
          card: "#f8f7f2",
          ink: "#17212c",
          muted: "#495866",
          blue: "#164c87",
          blueSoft: "rgba(22,76,135,0.13)",
          ochre: "#985320",
          ochreSoft: "rgba(152,83,32,0.14)",
          teal: "#1b7a74",
          line: "#c3c5bf",
          grid: "#dde2e6",
          danger: "#b8332a",
        };
  }

  // ---------------------------------------------------------------------------
  // 0. Reading progress bar, Scroll-Spy TOC, and Dark Mode Toggle
  // ---------------------------------------------------------------------------
  const progressBar = by("read-progress");
  function updateProgress() {
    if (!progressBar) return;
    const h = d.documentElement.scrollHeight - root.innerHeight;
    const pct = h > 0 ? Math.min(100, Math.max(0, (root.scrollY / h) * 100)) : 0;
    progressBar.style.width = pct.toFixed(2) + "%";
  }
  root.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // Scroll-spy for sticky TOC
  const tocLinks = Array.from(d.querySelectorAll(".contents nav a[href^='#']"));
  if ("IntersectionObserver" in root && tocLinks.length) {
    const map = new Map();
    tocLinks.forEach((a) => {
      const target = by(a.getAttribute("href").slice(1));
      if (target) map.set(target, a);
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            tocLinks.forEach((a) => a.classList.remove("active"));
            const link = map.get(entry.target);
            if (link) link.classList.add("active");
          }
        });
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0 }
    );
    map.forEach((_, el) => io.observe(el));
  }

  // Theme toggle
  const redrawCallbacks = [];
  const themeBtn = by("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const dark = d.documentElement.classList.toggle("dark");
      themeBtn.textContent = dark ? "Light paper" : "Dark slate";
      themeBtn.setAttribute("aria-pressed", String(dark));
      redrawCallbacks.forEach((fn) => fn());
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Hero: Interactive Meissner Flux-Expulsion Canvas
  // ---------------------------------------------------------------------------
  function initMeissnerHero() {
    const canvas = by("meissner-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const tSlider = by("meissner-t");
    const tOut = by("meissner-t-val");
    const modeBtn = by("meissner-mode");
    const statusEl = by("meissner-status");
    const Tc = 93;
    let typeII = false;

    function draw() {
      const c = themeColors();
      const W = canvas.width, H = canvas.height;
      const T = Number(tSlider.value);
      tOut.textContent = T + " K";
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      const cx = W * 0.5, cy = H * 0.52, R = Math.min(W, H) * 0.25;
      // Smooth expulsion strength: 0 above Tc, ramps to 1 below Tc
      const s = T >= Tc ? 0 : Math.min(1, (Tc - T) / 28);
      const expulsion = typeII ? s * 0.72 : s;

      // Magnetic field lines (potential flow around a sphere in 2D dipole approximation)
      const nLines = 15;
      for (let i = 0; i < nLines; i++) {
        const y0 = (H * 0.12) + (i / (nLines - 1)) * (H * 0.76);
        const dy0 = y0 - cy;
        const passesThrough = Math.abs(dy0) < R * 0.85;
        ctx.beginPath();
        let started = false;
        for (let x = 24; x <= W - 24; x += 4) {
          const dx = x - cx;
          const r2 = dx * dx + dy0 * dy0;
          const r = Math.sqrt(r2);
          let y = y0;
          if (expulsion > 0) {
            // Dipole deflection pushes field lines cleanly around radius R
            const deflect = expulsion * (R * R * 1.18) * dy0 / Math.max(r2, R * R * 0.42);
            y = y0 + deflect * (1 - Math.exp(-Math.abs(dy0) / 14 + 0.01) * 0.08);
            // Keep outside sphere when full Meissner (Type-I)
            if (!typeII && s > 0.85) {
              const dist = Math.hypot(dx, y - cy);
              if (dist < R + 4) {
                const sign = dy0 >= 0 ? 1 : -1;
                y = cy + sign * Math.sqrt(Math.max(0, (R + 4) * (R + 4) - dx * dx));
              }
            }
          }
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = passesThrough && s > 0.2 && !typeII ? c.blue : c.muted;
        ctx.globalAlpha = passesThrough && s > 0.2 ? 0.85 : 0.42;
        ctx.lineWidth = passesThrough && s > 0.2 ? 2 : 1.35;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Superconducting / normal sphere
      const grad = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
      if (s > 0.05) {
        grad.addColorStop(0, c.blueSoft);
        grad.addColorStop(1, c.card);
      } else {
        grad.addColorStop(0, c.ochreSoft);
        grad.addColorStop(1, c.card);
      }
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = s > 0.05 ? c.blue : c.ochre;
      ctx.stroke();

      // Type-II quantized flux tubes inside sphere
      if (typeII && s > 0.1) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R - 2, 0, Math.PI * 2);
        ctx.clip();
        [-0.45, 0, 0.45].forEach((f) => {
          const fy = cy + f * R;
          ctx.beginPath();
          ctx.moveTo(cx - R, fy);
          ctx.lineTo(cx + R, fy);
          ctx.strokeStyle = c.ochre;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        });
        ctx.restore();
      }

      // Labels
      ctx.fillStyle = c.ink;
      ctx.font = "600 13px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        s === 0 ? "Normal Metal (T ≥ Tc)" : typeII ? "Type-II Mixed State (Flux Vortices)" : "Meissner Phase (B = 0 inside)",
        cx,
        cy + R + 24
      );
      ctx.fillStyle = c.muted;
      ctx.font = "12px Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Applied field B₀ →", 24, 24);
      ctx.textAlign = "right";
      ctx.fillText("Illustrative Tc = 93 K (YBCO scale)", W - 24, 24);

      if (statusEl) {
        statusEl.textContent =
          s === 0
            ? `T = ${T} K (above Tc): magnetic flux penetrates the bulk uniformly.`
            : typeII
            ? `T = ${T} K (Type-II mixed state): bulk expels most flux while quantized vortices thread discrete cores.`
            : `T = ${T} K (Meissner state): screening currents expel magnetic flux from the interior.`;
      }
    }

    tSlider.addEventListener("input", draw);
    modeBtn.addEventListener("click", () => {
      typeII = !typeII;
      modeBtn.textContent = typeII ? "Switch to Type-I Meissner" : "Switch to Type-II Mixed State";
      draw();
    });
    redrawCallbacks.push(draw);
    draw();
  }

  // ---------------------------------------------------------------------------
  // 2. Ch 01: Type-II Vortex Pinning Sandbox
  // ---------------------------------------------------------------------------
  function initVortexSandbox() {
    const canvas = by("vortex-sandbox");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const hSlider = by("vx-h"), jSlider = by("vx-j");
    const hOut = by("vx-h-val"), jOut = by("vx-j-val"), stat = by("vx-stat");

    const pins = [
      { x: 0.22, y: 0.28 }, { x: 0.48, y: 0.24 }, { x: 0.76, y: 0.30 },
      { x: 0.32, y: 0.54 }, { x: 0.62, y: 0.52 },
      { x: 0.20, y: 0.78 }, { x: 0.50, y: 0.78 }, { x: 0.80, y: 0.74 },
    ];
    let vortices = [];
    function syncVortices(count) {
      while (vortices.length < count) {
        const idx = vortices.length;
        const pin = pins[idx % pins.length];
        vortices.push({
          x: pin.x * canvas.width + (idx >= pins.length ? (idx * 37) % 70 - 35 : 0),
          y: pin.y * canvas.height + (idx >= pins.length ? (idx * 23) % 50 - 25 : 0),
          pinned: idx < pins.length,
        });
      }
      if (vortices.length > count) vortices = vortices.slice(0, count);
    }

    let phase = 0;
    function step() {
      const c = themeColors();
      const W = canvas.width, H = canvas.height;
      const hVal = Number(hSlider.value);
      const jVal = Number(jSlider.value);
      hOut.textContent = hVal + " T";
      jOut.textContent = jVal + " A/mm²";
      syncVortices(Math.max(2, Math.round(hVal * 1.2)));

      const pinThreshold = 55;
      const depinned = jVal > pinThreshold;
      const driftSpeed = depinned ? (jVal - pinThreshold) * 0.045 : 0;
      phase += 0.08;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      // Draw defect pinning sites
      pins.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x * W, p.y * H, 10, 0, Math.PI * 2);
        ctx.strokeStyle = c.line;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      });

      let movingCount = 0;
      vortices.forEach((v, i) => {
        const isPinned = i < pins.length && !depinned;
        if (isPinned) {
          const targetX = pins[i].x * W + (jVal / pinThreshold) * 5;
          const targetY = pins[i].y * H + Math.sin(phase + i) * 0.8;
          v.x += (targetX - v.x) * 0.25;
          v.y += (targetY - v.y) * 0.25;
        } else {
          movingCount++;
          const speed = depinned ? driftSpeed : jVal * 0.025;
          v.x += speed;
          if (v.x > W - 12) v.x = 12;
        }

        // Vortex circulation ring
        ctx.beginPath();
        ctx.arc(v.x, v.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = isPinned ? c.blue : c.ochre;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Vortex core
        ctx.beginPath();
        ctx.arc(v.x, v.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = isPinned ? c.blue : c.ochre;
        ctx.fill();
      });

      // Legend
      ctx.fillStyle = c.muted;
      ctx.font = "12px Arial, sans-serif";
      ctx.fillText("Dashed rings: defect pinning sites · Blue: pinned (lossless) · Ochre: drifting (dissipative)", 14, H - 10);

      if (stat) {
        stat.textContent =
          movingCount === 0
            ? `Zero dissipation: all ${vortices.length} flux vortices are locked on pinning defects.`
            : depinned
            ? `Flux-flow dissipation: Lorentz force exceeds pinning threshold — ${movingCount}/${vortices.length} vortices drifting.`
            : `${vortices.length - movingCount} pinned, ${movingCount} interstitial vortex(es) drifting under current J.`;
      }

      if (!reducedMotion) root.requestAnimationFrame(step);
    }

    hSlider.addEventListener("input", () => { if (reducedMotion) step(); });
    jSlider.addEventListener("input", () => { if (reducedMotion) step(); });
    redrawCallbacks.push(() => { if (reducedMotion) step(); });
    step();
  }

  // ---------------------------------------------------------------------------
  // 3. Ch 02: Interactive 1911–2026 Tc Timeline (with Retracted Toggle)
  // ---------------------------------------------------------------------------
  function initTimeline() {
    const svg = by("timeline-svg");
    if (!svg) return;
    const toggleRetracted = by("tl-retracted");
    const detail = by("tl-detail");

    const points = [
      { year: 1911, tc: 4.2, name: "Mercury (Hg)", family: "Conventional", pressure: "Ambient", retracted: false, note: "Kamerlingh Onnes discovers zero resistance at liquid-helium temperature." },
      { year: 1933, tc: 9.3, name: "Niobium (Nb)", family: "Conventional", pressure: "Ambient", retracted: false, note: "Highest-Tc elemental superconductor at ambient pressure; backbone of superconducting RF cavities." },
      { year: 1954, tc: 18.0, name: "Nb₃Sn", family: "Conventional", pressure: "Ambient", retracted: false, note: "A15 alloy enabling high-field accelerator and MRI magnets." },
      { year: 1986, tc: 35.0, name: "La–Ba–Cu–O", family: "Cuprate", pressure: "Ambient", retracted: false, note: "Bednorz & Müller open the high-Tc copper-oxide era." },
      { year: 1987, tc: 93.0, name: "YBa₂Cu₃O₇ (YBCO)", family: "Cuprate", pressure: "Ambient", retracted: false, note: "First ambient-pressure superconductor above liquid nitrogen (77 K); basis of REBCO fusion tape." },
      { year: 1993, tc: 133.0, name: "HgBa₂Ca₂Cu₃O₈", family: "Cuprate", pressure: "Ambient", retracted: false, note: "Established ambient-pressure cuprate benchmark (~133 K)." },
      { year: 2001, tc: 39.0, name: "MgB₂", family: "Conventional", pressure: "Ambient", retracted: false, note: "Two-gap phonon superconductor; benchmark for ab-initio multiband theory." },
      { year: 2008, tc: 26.0, name: "LaFeAsO₁₋ₓFₓ", family: "Iron-based", pressure: "Ambient", retracted: false, note: "Inaugurated iron-based multiband unconventional superconductors." },
      { year: 2015, tc: 203.0, name: "H₃S (~155 GPa)", family: "Polyhydride", pressure: "High pressure", retracted: false, note: "Conventional electron–phonon superconductivity above 200 K under megabar pressure." },
      { year: 2019, tc: 250.0, name: "LaH₁₀ (~170 GPa)", family: "Polyhydride", pressure: "High pressure", retracted: false, note: "250 K at ~1.68 million atmospheres; clathrate hydrogen cage." },
      { year: 2023, tc: 80.0, name: "La₃Ni₂O₇ (~14 GPa)", family: "Nickelate", pressure: "High pressure", retracted: false, note: "Bilayer Ruddlesden–Popper nickelate under moderate pressure." },
      { year: 2025, tc: 40.0, name: "Strained La₃Ni₂O₇ film", family: "Nickelate", pressure: "Ambient", retracted: false, note: "Ambient-pressure superconducting signatures in epitaxially strained thin films." },
      // Retracted / non-replicated layer (explicitly separated)
      { year: 2020, tc: 288.0, name: "C–S–H (Retracted 2022)", family: "Retracted", pressure: "High pressure", retracted: true, note: "Retracted by Nature (2022) due to non-standard magnetic background subtraction." },
      { year: 2023, tc: 294.0, name: "Lu–N–H (Retracted 2023)", family: "Retracted", pressure: "High pressure", retracted: true, note: "Retracted by Nature (2023) over data provenance and sample characterization." },
      { year: 2023.4, tc: 385.0, name: "LK-99 (Non-replicated)", family: "Retracted", pressure: "Ambient", retracted: true, note: "Independent syntheses traced transport drop to Cu₂S impurity phase transition." },
    ];

    function render() {
      const c = themeColors();
      const showRet = toggleRetracted.checked;
      const famColor = {
        Conventional: c.muted,
        Cuprate: c.blue,
        "Iron-based": c.teal,
        Polyhydride: c.ochre,
        Nickelate: "#7b4ea3",
        Retracted: c.danger,
      };
      const W = 680, H = 310, padL = 56, padR = 24, padT = 22, padB = 42;
      const xOf = (yr) => padL + ((yr - 1908) / (2028 - 1908)) * (W - padL - padR);
      const yOf = (tc) => {
        const minL = Math.log10(2), maxL = Math.log10(450);
        return padT + (1 - (Math.log10(tc) - minL) / (maxL - minL)) * (H - padT - padB);
      };

      let out = `<rect x="0" y="0" width="${W}" height="${H}" fill="${c.bg}"/>`;
      // Axes & cryo reference lines
      const refs = [
        { tc: 4.2, label: "LHe 4.2 K" },
        { tc: 20, label: "LH₂ 20 K" },
        { tc: 77, label: "LN₂ 77 K" },
        { tc: 293, label: "Room 293 K" },
      ];
      refs.forEach((r) => {
        const y = yOf(r.tc);
        out += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${c.line}" stroke-dasharray="4 4"/>`;
        out += `<text x="${W - padR - 4}" y="${(y - 4).toFixed(1)}" text-anchor="end" fill="${c.muted}" font-family="Arial,sans-serif" font-size="11">${r.label}</text>`;
        out += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${c.muted}" font-family="Arial,sans-serif" font-size="11">${r.tc}</text>`;
      });
      [1920, 1940, 1960, 1980, 2000, 2020].forEach((yr) => {
        const x = xOf(yr);
        out += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}" stroke="${c.grid}"/>`;
        out += `<text x="${x.toFixed(1)}" y="${H - padB + 18}" text-anchor="middle" fill="${c.muted}" font-family="Arial,sans-serif" font-size="11">${yr}</text>`;
      });
      out += `<path d="M${padL} ${padT} V${H - padB} H${W - padR}" fill="none" stroke="${c.line}" stroke-width="1.5"/>`;
      out += `<text x="${padL}" y="14" fill="${c.muted}" font-family="Arial,sans-serif" font-size="11">Tc (K, log scale) · Solid = ambient pressure · Hollow = high pressure</text>`;

      points.forEach((p, idx) => {
        if (p.retracted && !showRet) return;
        const x = xOf(p.year), y = yOf(p.tc), col = famColor[p.family] || c.blue;
        const fill = p.pressure === "Ambient" && !p.retracted ? col : c.bg;
        out += `<g class="tl-pt" data-idx="${idx}" style="cursor:pointer">`;
        out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.retracted ? 6 : 5.5}" fill="${fill}" stroke="${col}" stroke-width="2.2" ${p.retracted ? 'stroke-dasharray="2 2"' : ""}/>`;
        if (p.retracted) {
          out += `<path d="M${(x - 4).toFixed(1)} ${(y - 4).toFixed(1)} L${(x + 4).toFixed(1)} ${(y + 4).toFixed(1)} M${(x + 4).toFixed(1)} ${(y - 4).toFixed(1)} L${(x - 4).toFixed(1)} ${(y + 4).toFixed(1)}" stroke="${col}" stroke-width="1.5"/>`;
        }
        if (["Mercury (Hg)", "YBa₂Cu₃O₇ (YBCO)", "MgB₂", "LaH₁₀ (~170 GPa)", "Strained La₃Ni₂O₇ film"].includes(p.name)) {
          out += `<text x="${(x - 7).toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="end" fill="${c.ink}" font-family="Arial,sans-serif" font-size="11">${p.name.split(" ")[0]}</text>`;
        }
        out += `</g>`;
      });

      svg.innerHTML = out;
      svg.querySelectorAll(".tl-pt").forEach((g) => {
        const showInfo = () => {
          const p = points[Number(g.dataset.idx)];
          detail.innerHTML = `<strong>${p.name}</strong> (${Math.floor(p.year)}) · <span>${p.tc} K</span> · ${p.family} · ${p.pressure} — ${p.note}`;
        };
        g.addEventListener("mouseenter", showInfo);
        g.addEventListener("click", showInfo);
      });
    }

    toggleRetracted.addEventListener("change", render);
    redrawCallbacks.push(render);
    render();
  }

  // ---------------------------------------------------------------------------
  // 4. Ch 03: Phase-Stiffness Lattice (Ψ = |Ψ|e^{iθ})
  // ---------------------------------------------------------------------------
  function initPhaseLattice() {
    const canvas = by("phase-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const tSlider = by("phase-t"), tOut = by("phase-t-val"), note = by("phase-note");
    const cols = 12, rows = 7;

    function draw() {
      const c = themeColors();
      const W = canvas.width, H = canvas.height;
      const ratio = Number(tSlider.value); // T / T_BKT in [0.1, 1.8]
      tOut.textContent = ratio.toFixed(2) + " × T_BKT";
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      const dx = W / (cols + 1), dy = H / (rows + 1);
      // Vortex-antivortex separation grows with T/T_BKT above 0.85
      const sep = ratio > 0.85 ? Math.min(3.4, (ratio - 0.85) * 3.8) : 0;
      const vx1 = cols * 0.5 - sep, vy1 = rows * 0.5;
      const vx2 = cols * 0.5 + sep, vy2 = rows * 0.5;

      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const x = (col + 1) * dx, y = (r + 1) * dy;
          // Deterministic thermal ripple + vortex-antivortex phase winding
          let theta = ratio * 0.65 * Math.sin(col * 0.9 + r * 0.7) * Math.cos(r * 1.1 - col * 0.4);
          if (sep > 0) {
            theta += Math.atan2(r - vy1 + 0.5, col - vx1 + 0.5) - Math.atan2(r - vy2 + 0.5, col - vx2 + 0.5);
          }
          const len = Math.min(dx, dy) * 0.34; // Constant pairing amplitude |Ψ|!
          const ex = x + Math.cos(theta) * len, ey = y + Math.sin(theta) * len;
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(theta) * len * 0.3, y - Math.sin(theta) * len * 0.3);
          ctx.lineTo(ex, ey);
          ctx.strokeStyle = c.blue;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = c.blue;
          ctx.fill();
        }
      }

      if (sep > 0.3) {
        // Highlight unbound vortex (+) and antivortex (-) cores
        [
          { gx: vx1, gy: vy1, label: "+", col: c.ochre },
          { gx: vx2, gy: vy2, label: "−", col: c.teal },
        ].forEach((v) => {
          const px = (v.gx + 0.5) * dx, py = (v.gy + 0.5) * dy;
          ctx.beginPath();
          ctx.arc(px, py, 14, 0, Math.PI * 2);
          ctx.fillStyle = c.card;
          ctx.fill();
          ctx.strokeStyle = v.col;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.fillStyle = v.col;
          ctx.font = "700 16px Arial, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(v.label, px, py + 1);
        });
      }

      if (note) {
        note.textContent =
          ratio < 0.85
            ? "Below T_BKT: arrows stay nearly aligned (global phase coherence); arrow length |Ψ| is unchanged."
            : "Above T_BKT: vortex (+) and antivortex (−) unbind, scrambling global phase θ even though local pairing amplitude |Ψ| remains nonzero.";
      }
    }

    tSlider.addEventListener("input", draw);
    redrawCallbacks.push(draw);
    draw();
  }

  // ---------------------------------------------------------------------------
  // 5. Ch 05: Filterable Materials Landscape
  // ---------------------------------------------------------------------------
  function initMaterialsFilter() {
    const btns = Array.from(d.querySelectorAll(".mat-filter"));
    const cards = Array.from(d.querySelectorAll("#materials .family[data-tags]"));
    if (!btns.length || !cards.length) return;
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = btn.dataset.filter;
        btns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        cards.forEach((card) => {
          const tags = card.dataset.tags.split(" ");
          const show = tag === "all" || tags.includes(tag);
          card.style.display = show ? "" : "none";
        });
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Ch 06: Interactive Carnot + Real Cryocooler Scrub
  // ---------------------------------------------------------------------------
  function initCarnotInteractive() {
    const slider = by("carnot-t");
    const out = by("carnot-readout");
    const marker = by("carnot-cursor");
    if (!slider || !out || !marker) return;

    function update() {
      const T = Number(slider.value);
      const ideal = 300 / T - 1;
      const realLow = ideal / 0.30; // 30% of Carnot
      const realHigh = ideal / 0.15; // 15% of Carnot
      out.innerHTML = `At <strong>${T} K</strong>: Ideal Carnot W/Q = <strong>${ideal.toFixed(2)}</strong> · Realistic cryocooler (15–30% Carnot): <strong>${realLow.toFixed(1)}–${realHigh.toFixed(1)} W/W</strong>`;
      // Map T in [4, 293] to x in [67, 423]
      const x = 67 + ((T - 4) / (293 - 4)) * (423 - 67);
      marker.setAttribute("x1", x.toFixed(1));
      marker.setAttribute("x2", x.toFixed(1));
    }
    slider.addEventListener("input", update);
    update();
  }

  // ---------------------------------------------------------------------------
  // 7. Ch 07: Decision-Directed Screening Funnel (MATHSOLVE Benchmark)
  // ---------------------------------------------------------------------------
  function initScreeningFunnel() {
    const svg = by("funnel-svg");
    const policyBtns = Array.from(d.querySelectorAll(".funnel-policy"));
    const summary = by("funnel-summary");
    if (!svg || !policyBtns.length) return;

    const policies = {
      dd: {
        name: "Decision-Directed Certificates",
        stages: [
          { label: "Library", n: 400, note: "400 candidates" },
          { label: "After Hull Cert", n: 206, note: "194 excluded (exact)" },
          { label: "After Coherence", n: 113, note: "93 excluded (joint bound)" },
          { label: "High-Fidelity", n: 113, note: "34/34 TP · 0 false excl" },
        ],
        summary: "Compute cost: 11,700 (29.2% of exhaustive — 70.8% savings) · False exclusions: 0 · True positives found: 34/34.",
      },
      unc: {
        name: "Uncertainty-Ranked (50% Budget)",
        stages: [
          { label: "Library", n: 400, note: "400 candidates" },
          { label: "Rank by ±u", n: 400, note: "No certificates" },
          { label: "Top 50% Cut", n: 200, note: "200 dropped uncertified" },
          { label: "High-Fidelity", n: 200, note: "20/34 TP · 14 false excl!" },
        ],
        summary: "Compute cost: 20,400 (51.0% of exhaustive) · False exclusions: 14 missed true positives · Recall: 20/34.",
      },
      exh: {
        name: "Exhaustive Baseline",
        stages: [
          { label: "Library", n: 400, note: "400 candidates" },
          { label: "No Hull Filter", n: 400, note: "0 excluded" },
          { label: "No Coherence", n: 400, note: "0 excluded" },
          { label: "High-Fidelity", n: 400, note: "34/34 TP · 100% cost" },
        ],
        summary: "Compute cost: 40,000 (100.0% baseline) · False exclusions: 0 · True positives found: 34/34.",
      },
    };

    let current = "dd";
    function draw() {
      const c = themeColors();
      const p = policies[current];
      const W = 680, H = 195;
      let html = `<rect x="0" y="0" width="${W}" height="${H}" fill="${c.bg}"/>`;
      const colW = W / 4;
      p.stages.forEach((st, i) => {
        const frac = st.n / 400;
        const barH = Math.max(24, frac * 110);
        const y = 34 + (110 - barH) / 2;
        const x = i * colW + 18;
        const w = colW - 36;
        const fill = i === 3 ? (current === "unc" ? c.ochre : c.blue) : c.blueSoft;
        const stroke = i === 3 ? (current === "unc" ? c.ochre : c.blue) : c.blue;
        html += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${barH.toFixed(1)}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`;
        html += `<text x="${(x + w / 2).toFixed(1)}" y="${(y + barH / 2 + 5).toFixed(1)}" text-anchor="middle" fill="${i === 3 ? "#ffffff" : c.ink}" font-family="Arial,sans-serif" font-size="16" font-weight="700">${st.n}</text>`;
        html += `<text x="${(x + w / 2).toFixed(1)}" y="20" text-anchor="middle" fill="${c.ink}" font-family="Arial,sans-serif" font-size="12" font-weight="700">${st.label}</text>`;
        html += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 16}" text-anchor="middle" fill="${c.muted}" font-family="Arial,sans-serif" font-size="11">${st.note}</text>`;
        if (i < 3) {
          const ax = x + w + 4;
          html += `<path d="M${ax.toFixed(1)} 89 H${(ax + 26).toFixed(1)} M${(ax + 21).toFixed(1)} 84 L${(ax + 26).toFixed(1)} 89 L${(ax + 21).toFixed(1)} 94" fill="none" stroke="${c.muted}" stroke-width="1.6"/>`;
        }
      });
      svg.innerHTML = html;
      summary.textContent = p.summary;
    }

    policyBtns.forEach((b) => {
      b.addEventListener("click", () => {
        current = b.dataset.policy;
        policyBtns.forEach((x) => {
          const act = x === b;
          x.classList.toggle("active", act);
          x.setAttribute("aria-pressed", String(act));
        });
        draw();
      });
    });
    redrawCallbacks.push(draw);
    draw();
  }

  // ---------------------------------------------------------------------------
  // 8. Ch 09: Live Research Snapshot Feed (research_snapshot.json)
  // ---------------------------------------------------------------------------
  function initLiveSnapshot() {
    const body3 = by("snap-3dsc-body");
    const body2 = by("snap-wp2-body");
    const meta = by("snap-meta");
    if (!body3 || !body2 || typeof root.fetch !== "function") return;
    root
      .fetch("/assets/research/explained/superconductivity/research_snapshot.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((snap) => {
        if (!snap || !Array.isArray(snap.wp1_3dsc_heldout)) return;
        if (meta) {
          meta.innerHTML = `Live feed loaded (${snap.generated_at}) · <strong>${snap.dataset_provenance.total_records.toLocaleString()}</strong> real SuperCon × Materials Project entries · <strong>${snap.lean4_theorems_verified}</strong> verified Lean 4 theorems.`;
        }
        body3.innerHTML = snap.wp1_3dsc_heldout
          .map(
            (s) =>
              `<tr><td>${s.split_name}</td><td>${s.n_total}</td><td>${s.n_true_positives}</td><td>${(100 * s.dd_cost_fraction).toFixed(1)}%</td><td>${s.dd_false_exclusions} (${(100 * s.dd_recall).toFixed(1)}%)</td><td>${s.unc50_false_exclusions}</td><td>${s.high_hull_metastable_outliers}</td></tr>`
          )
          .join("");
        const rows = [];
        (snap.wp2_multiband_geometry || []).forEach((m) => {
          rows.push(
            `<tr><td>${m.model_name}</td><td>W = ${m.bandwidth_mev.toFixed(1)} meV</td><td>D_conv = ${m.d_conv_mev.toFixed(2)} · D_geom = ${m.d_geom_mev.toFixed(2)} meV (${(100 * m.geometric_fraction).toFixed(1)}%)</td><td>Fubini–Study M_xx = ${m.integrated_metric_xx.toFixed(3)}</td></tr>`
          );
        });
        if (snap.wp2_la3ni2o7_joint_intervention) {
          const j = snap.wp2_la3ni2o7_joint_intervention;
          rows.push(
            `<tr><td>La₃Ni₂O₇ 2×2 (strain −2% × doping −0.15)</td><td>Q₀₀ = ${j.q00_mev.toFixed(1)} meV</td><td>Q_ab = ${j.qab_mev.toFixed(1)} vs additive ${j.additive_mev.toFixed(1)} meV</td><td>Nonadditivity I_ab = ${j.nonadditivity_iab_mev >= 0 ? "+" : ""}${j.nonadditivity_iab_mev.toFixed(2)} meV</td></tr>`
          );
        }
        (snap.wp2_eliashberg_sensitivity || []).forEach((e) => {
          rows.push(
            `<tr><td>${e.name}</td><td>T* = ${e.t_star_k.toFixed(2)} K</td><td>dT*/dθ = ${e.implicit_dt_dtheta_k.toFixed(2)} K (λ ∈ [${e.enclosure_low.toFixed(5)}, ${e.enclosure_high.toFixed(5)}])</td><td>Implicit vs direct err = ${e.rel_agreement_err.toExponential(2)}</td></tr>`
          );
        });
        body2.innerHTML = rows.join("");
        const pBody = by("snap-pareto-body");
        const pList = Array.isArray(snap.phase5_clean_pareto) ? snap.phase5_clean_pareto : snap.phase3_pareto_frontier;
        if (pBody && Array.isArray(pList)) {
          pBody.innerHTML = pList
            .slice(0, 10)
            .map(
              (p) =>
                `<tr><td>${p.formula} (<code>${p.material_id}</code>)</td><td>${p.sc_class}</td><td>${p.tc_k.toFixed(1)}</td><td>${p.carnot_wq_at_op.toFixed(2)}</td><td>${p.e_above_hull_mev.toFixed(1)}</td><td>${p.practicality_score.toFixed(3)}</td></tr>`
            )
            .join("");
        }
        const iBody = by("snap-interv-body");
        if (iBody && Array.isArray(snap.phase3_joint_interventions)) {
          iBody.innerHTML = snap.phase3_joint_interventions
            .map(
              (x) =>
                `<tr><td>${x.regime} (${x.intervention_a} × ${x.intervention_b})</td><td>${x.observable}</td><td>${x.q00} → ${x.qab} (add ${x.additive})</td><td>${x.nonadditivity_iab >= 0 ? "+" : ""}${x.nonadditivity_iab} (${x.direction})</td></tr>`
            )
            .join("");
        }
        const prBody = by("snap-prereg-body");
        if (prBody && Array.isArray(snap.phase4_preregistrations)) {
          prBody.innerHTML = snap.phase4_preregistrations
            .map(
              (d) =>
                `<tr><td><code>${d.id}</code></td><td>${d.target_system}</td><td>${d.falsification_criterion}</td></tr>`
            )
            .join("");
        }
      })
      .catch(() => {});
  }

  initMeissnerHero();
  initVortexSandbox();
  initPhaseLattice();
  initTimeline();
  initMaterialsFilter();
  initCarnotInteractive();
  initScreeningFunnel();
  initLiveSnapshot();
})(typeof globalThis !== "undefined" ? globalThis : this);
