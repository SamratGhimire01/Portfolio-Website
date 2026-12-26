// Main's dots. .dust: a few that drift behind the first screen, HackVerse and contact. .crowd: a crowd that one orange dot leaves. .money: faint card payments behind the first screen. .shops: 400 that fill in as you scroll, 17 of them orange.
// Drawn only while on screen, never over words, and not at all under reduced motion (.shops then shows its finished picture).
(() => {
  const root = document.documentElement, motion = root.classList.contains('motion'), small = innerWidth < 700, TAU = Math.PI * 2;
  const css = getComputedStyle(root), TEXT = css.getPropertyValue('--text').trim(), RED = css.getPropertyValue('--red').trim();
  const rnd = (i, k) => { const r = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return r - Math.floor(r); };
  // where an element's words sit on the canvas; a heading that has not come in yet still stands 46px low (style.css .reveal)
  const spot = (e, c) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), low = motion && e.matches('.reveal:not(.in)') ? 46 : 0; return [b.left - c.left, b.top - c.top - low, b.right - c.left, b.bottom - c.top - low]; };
  // one loop per canvas; draw returns false when it has nothing left to do
  const scene = (cv, measure, draw, sharp = 2, gap = 0) => {
    const g = cv.getContext('2d'); let W = 0, H = 0, on = false, raf = 0;
    const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w === W && h === H) return; W = w; H = h; const d = Math.min(devicePixelRatio || 1, small ? Math.min(sharp, 1.5) : sharp); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); measure(W, H); if (!motion) draw(g, W, H, 0); else if (on && !raf) raf = requestAnimationFrame(loop); };
    let drawn = 0;
    const loop = (now) => { raf = 0; if (!on) return; if (now - drawn < gap) { raf = requestAnimationFrame(loop); return; } drawn = now; if (draw(g, W, H, now) !== false) raf = requestAnimationFrame(loop); };
    new ResizeObserver(size).observe(cv);
    if (motion) new IntersectionObserver(([e]) => { on = e.isIntersecting; cv.style.visibility = on ? '' : 'hidden'; if (on && !raf && W) raf = requestAnimationFrame(loop); }, { rootMargin: '60px' }).observe(cv); // hidden while away: a phone otherwise carries the canvas along as you scroll
  };

  if (motion) document.querySelectorAll('.dust').forEach((cv, k) => {
    const n = small ? 18 : 60; let words = [];
    scene(cv, () => {
      const c = cv.getBoundingClientRect();
      words = [...cv.parentElement.querySelectorAll('h1, h2, p, dl, figcaption, .msg, .email')].map((e) => { return spot(e, c); });
    }, (g, W, H, now) => {
      g.clearRect(0, 0, W, H);
      for (let i = 0; i < n; i++) {
        const deep = rnd(i, k + 1), r = 1.4 + deep * deep * 4.2, t = now / 1000 * (5 + deep * 11), dir = i % 2 ? 1 : -1;
        const x = ((rnd(i, k + 2) * (W + 40) + dir * t) % (W + 40) + W + 40) % (W + 40) - 20, y = H * (.04 + rnd(i, k + 3) * .92) + Math.sin(now / 2600 + i * 1.7) * 14;
        let a = .22 + deep * .5; a *= Math.min(1, x / 40, (W - x) / 40, y / 40, (H - y) / 40); // no hard edge where the canvas ends
        for (const [l, top, rr, b] of words) { const away = Math.max(l - x, x - rr, top - y, y - b) - r; if (away < 26) a *= Math.max(0, (away - 6) / 20); }
        if (a <= .01) continue;
        g.globalAlpha = a; g.fillStyle = i % 9 === 4 ? RED : TEXT; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
    }, 1, 30); // slow and soft, so half the frames at plain sharpness are enough
  });

  // the crowd stands together; as you scroll, the orange one walks out of it
  document.querySelectorAll('.crowd').forEach((cv) => {
    const n = small ? 130 : 260; let far = motion ? 0 : 1;
    scene(cv, () => {}, (g, W, H, now) => {
      if (motion) { const b = cv.getBoundingClientRect(), want = Math.min(1, Math.max(0, (innerHeight * .8 - b.top) / (innerHeight * .5))); far += (want - far) * .12; }
      g.clearRect(0, 0, W, H); const R = Math.min(W * .4, H * .46), cx = W - R - 14, cy = H * .5, go = far * far * (3 - 2 * far);
      for (let i = 1; i <= n; i++) {
        const d = Math.sqrt(i / n) * R, t = i * 2.39996 + rnd(i, 1) * .5, r = (small ? 2 : 2.6) + rnd(i, 2) * (small ? 2 : 3);
        g.globalAlpha = .22 + rnd(i, 3) * .5; g.fillStyle = TEXT; g.beginPath(); g.arc(cx + Math.cos(t) * d + Math.sin(now / 1900 + i) * 3, cy + Math.sin(t) * d + Math.cos(now / 2300 + i * 1.7) * 3, r, 0, TAU); g.fill();
      }
      const x = cx + (Math.max(20, cx - R * 1.45) - cx) * go, y = cy + H * .16 * go, r = small ? 9 : 13;
      g.globalAlpha = 1; g.fillStyle = '#0d0c0b'; g.beginPath(); g.arc(x, y, r + 7, 0, TAU); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }, 1.5, 30);
  });

  // card payments drifting behind the first screen, faint. Each label is drawn once and then only copied
  document.querySelectorAll('.money').forEach((cv) => {
    let items = [], words = []; const list = cv.dataset.list.split('|');
    scene(cv, (W, H) => {
      const rowH = small ? 58 : 66, rows = Math.floor(H / rowH), per = small ? 2 : Math.ceil(W / 330), d = 1.5, c = cv.getBoundingClientRect();
      words = [...cv.parentElement.querySelectorAll('.is, .does, .edge a, a.edge')].map((e) => spot(e, c));
      const p = cv.parentElement.querySelector('.portrait').getBoundingClientRect(), box = (l, t, r, b) => words.push([p.left - c.left + l * p.width, p.top - c.top + t * p.height, p.left - c.left + r * p.width, p.top - c.top + b * p.height]);
      box(.27, 0, .74, .62); box(.02, .58, .98, 1); // the head, the shoulders
      items = Array.from({ length: rows * per }, (_, i) => {
        const text = list[i % list.length], row = i % rows, deep = rnd(row, 2), size = 12 + deep * 5, one = document.createElement('canvas'), o = one.getContext('2d');
        o.font = `500 ${size * d}px Archivo, system-ui, sans-serif`; one.width = o.measureText(text).width + 4; one.height = size * d * 1.5;
        o.font = `500 ${size * d}px Archivo, system-ui, sans-serif`; o.textBaseline = 'middle'; o.fillStyle = TEXT; o.fillText(text, 2, one.height / 2);
        const span = W + 120; return { one, w: one.width / d, h: one.height / d, span, x: (Math.floor(i / rows) + rnd(row, 5) * .9 + rnd(i, 6) * .5) * span / per, y: (row + .5) * rowH, v: (row % 2 ? 1 : -1) * (5 + deep * 9), a: .1 + deep * .14 };
      });
    }, (g, W, H, now) => {
      g.clearRect(0, 0, W, H);
      for (const m of items) {
        const x = ((m.x + now / 1000 * m.v) % m.span + m.span) % m.span - 110, y = m.y - m.h / 2; let a = m.a;
        for (const [l, t, r, b] of words) { const away = Math.max(l - x - m.w, x - r, t - y - m.h, y - b); if (away < 30) a *= Math.max(0, away / 30); }
        if (a > .01) { g.globalAlpha = a; g.drawImage(m.one, x, y, m.w, m.h); }
      }
    }, 1.5, 30);
  });

  const shops = document.querySelector('.shops'); if (!shops) return;
  const COLS = 20, wrong = new Set(); for (let i = 0; wrong.size < 17; i++) wrong.add(Math.floor(rnd(i, 9) * 400)); // where the 17 sit means nothing, only how many
  let far = motion ? 0 : 1, last = -1; // far only grows: scrolling back up does not empty the picture
  scene(shops, () => { last = -1; }, (g, W, H) => {
    if (motion) { const b = shops.getBoundingClientRect(); far = Math.max(far, Math.min(1, (innerHeight * .92 - b.top) / (b.height * .95))); }
    if (far === last) return far < 1; last = far;
    const step = W / COLS, R = step * .36; g.clearRect(0, 0, W, H);
    for (const [part, colour] of [[0, '#262420'], [1, '#8d877a'], [2, RED]]) {
      g.beginPath(); g.fillStyle = colour;
      for (let i = 0; i < 400; i++) {
        const k = Math.min(1, Math.max(0, far * 440 - i) / 40); // each dot grows over 40 dots of scroll
        if (part === 0 ? k === 1 : !k || (part === 2) !== wrong.has(i)) continue;
        const x = (i % COLS + .5) * step, y = (Math.floor(i / COLS) + .5) * step, r = part ? R * k : R;
        g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
      }
      g.fill();
    }
    return far < 1;
  });
})();
