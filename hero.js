// First screen: real payments stream past behind the name. One screen of scroll sorts them by score, one turns red, and the big line comes in.
// Text stays in the HTML; this file only draws the canvas and fades the words. The older previews (data-short) stop at the first picture.
(() => {
  const root = document.documentElement, hero = document.querySelector('.hero'), dataEl = document.getElementById('payments');
  if (!root.classList.contains('motion') || !hero || !dataEl) return;
  const data = JSON.parse(dataEl.textContent);
  const canvas = hero.querySelector('canvas'), g = canvas.getContext('2d');
  const title = hero.querySelector('.title'), beat = hero.querySelector('.beat'), face = hero.querySelector('.sketch'), fade = hero.querySelector('.fade');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const span = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const css = getComputedStyle(root), TEXT = css.getPropertyValue('--text').trim(), RED = css.getPropertyValue('--red').trim();
  let W, H, dpr, recs = [], flagged, keep = [], quiet = 0, side = 18, right, base, tall, offset = 0, last = 0, eased = 0, visible = true, raf = 0, drawn = -1, atlas;

  // every label is drawn once into one shared picture (the atlas); a frame only copies pieces of it
  const pen = document.createElement('canvas').getContext('2d');
  const fontOf = (size) => `500 ${size * dpr}px Archivo, system-ui, sans-serif`;
  const sprite = (text, size, blur, colour) => { pen.font = fontOf(size); return { text, size, blur, colour, width: Math.ceil(pen.measureText(text).width + 12 * dpr), height: Math.ceil(size * dpr * 1.8) }; };
  const pack = (list) => {
    const wide = 2048; let x = 0, y = 0, row = 0;
    for (const s of list) { if (x + s.width > wide) { x = 0; y += row; row = 0; } s.sx = x; s.sy = y; x += s.width; row = Math.max(row, s.height); }
    atlas = document.createElement('canvas'); atlas.width = wide; atlas.height = y + row; const a = atlas.getContext('2d');
    const one = document.createElement('canvas'), o = one.getContext('2d'); // a blur on the big picture is slow, so each label is made on its own first
    for (const s of list) {
      one.width = s.width; one.height = s.height; o.font = fontOf(s.size); o.fontVariantNumeric = 'tabular-nums'; o.textBaseline = 'middle'; o.fillStyle = s.colour;
      if (s.blur && 'filter' in o) o.filter = `blur(${s.blur * dpr}px)`;
      o.fillText(s.text, 6 * dpr, s.height / 2); a.drawImage(one, s.sx, s.sy);
    }
  };
  const stamp = (s, x, y) => g.drawImage(atlas, s.sx, s.sy, s.width, s.height, Math.round(x), Math.round(y), s.width, s.height);
  const styles = new Map(), set = (el, key, v) => { const id = styles.get(el) ?? styles.set(el, {}).get(el); if (id[key] !== v) { id[key] = v; el.style[key] = v; } }; // touch the page only when a value changes

  function layout() {
    const small = innerWidth < 700;
    dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!small) dpr = Math.min(dpr, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); // big sharp screens: cap the pixels drawn per frame
    canvas.width = W * dpr; canvas.height = H * dpr;
    const list = [data.flagged, ...data.payments].slice(0, small ? 90 : 200);
    const rowH = small ? 30 : 36, rows = Math.ceil(H / rowH), colW = small ? 250 : 330;
    const cols = Math.ceil(list.length / rows);
    recs = list.map(([time, amount, score], i) => {
      const row = i % rows, z = [0.35, 0.7, 1][(row * 5 + 1) % 3];  // three depths, one per row
      const size = (small ? 9 : 10) + z * 5;
      const label = `${time}   €${amount.toFixed(2).padStart(8, ' ')}`;
      return {
        score, z, row, x: Math.floor(i / rows) * colW + ((row * 97) % colW), y: row * rowH + rowH / 2, loop: Math.max(cols * colW, W + colW),
        text: sprite(label, size, small ? 0 : (1 - z) * 1.6, TEXT), tag: sprite(score.toFixed(3), size, small ? 0 : (1 - z) * 1.2, score > 0.5 ? RED : TEXT),
      };
    });
    pack(recs.flatMap((r) => [r.text, r.tag])); flagged = recs[0]; drawn = -1;
    [...recs].sort((a, b) => a.score - b.score).forEach((r, i) => { r.rank = i / (recs.length - 1); });
    const box = title.getBoundingClientRect(), top = canvas.getBoundingClientRect().top;
    keep = [...title.children].map((el) => el.getBoundingClientRect()).map((r) => [r.left - 16, r.top - top - 8, r.right + 16, r.bottom - top + 8]);
    if (!box.width) keep = [];
    // the sorted curve stands beside the sketch on a wide screen and just above it on a phone
    quiet = beat.offsetTop + beat.offsetHeight + 20; side = small ? 18 : title.firstElementChild.getBoundingClientRect().left;
    const wide = innerWidth > 900, f = face && { left: face.offsetLeft, top: face.offsetTop, size: face.offsetWidth };
    right = wide && f ? f.left + f.size * .02 - 6 : W - side; base = wide || !f ? H * .86 : f.top + f.size * .008; tall = Math.max(30, Math.min(H * .34, base - quiet - 10));
  }

  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const r = hero.getBoundingClientRect();
    const target = 'short' in hero.dataset ? 0 : clamp(-r.top / Math.max(1, r.height - innerHeight));
    eased += (target - eased) * Math.min(1, dt * 20);   // follows the finger closely, just enough to round off jumps
    if (Math.abs(target - eased) < 0.0004) eased = target;
    const p = eased;
    if (p > 0.9 && p === drawn) return; // sorted and standing still: nothing to redraw
    drawn = p;
    offset += dt * 46 * (1 - 0.92 * span(0.02, 0.3, p));

    const scored = span(0.04, 0.2, p), sorted = span(0.16, 0.76, p), red = span(0.76, 0.9, p), out = span(0.06, 0.34, p), say = span(0.36, 0.56, p);
    const small = W < 700;
    set(title, 'opacity', (1 - out).toFixed(3)); set(title, 'transform', `translateY(${(-50 * out).toFixed(1)}px)`); set(title, 'visibility', out === 1 ? 'hidden' : ''); if (fade) set(fade, 'opacity', out.toFixed(3));
    set(beat, 'opacity', say.toFixed(3)); set(beat, 'visibility', say ? 'visible' : 'hidden'); set(beat, 'transform', `translateY(${((1 - say) * 30).toFixed(1)}px)`);

    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    for (const it of recs) {
      const w = it.text.width / dpr, h = it.text.height / dpr;
      let x = ((it.x - offset * (0.4 + it.z)) % it.loop + it.loop) % it.loop - w, y = it.y - h / 2;
      if (!sorted && x > W) continue; // off screen
      let alpha = 0.14 + 0.62 * it.z * it.z;
      if (p < 0.34 && keep.some(([l, t, rr, b]) => x < rr && x + w > l && y < b && y + h > t)) alpha *= 0.12 + 0.88 * out;
      if (y < quiet) alpha *= 1 - 0.9 * span(0.26, 0.42, p); // faint behind the big line
      // sorting: each record leaves on its own beat, lowest first
      const s = span(it.rank * 0.45, it.rank * 0.45 + 0.55, sorted);
      const level = clamp((Math.log10(it.score + 1e-6) + 6) / 6);
      const tx = side + it.rank * (right - side), th = 6 + level * level * tall;
      x += (tx - x) * s; y += (base - th - y) * s;
      const isFlag = it === flagged, dim = 1 - red * (isFlag ? 0 : 0.7);
      const textAlpha = alpha * (1 - s);
      if (textAlpha > 0.01) {
        g.globalAlpha = textAlpha; stamp(it.text, x * dpr, y * dpr);
        if (scored) { g.globalAlpha = textAlpha * scored; stamp(it.tag, (x + w) * dpr, y * dpr); }
      }
      if (s > 0.01) {
        const lift = isFlag ? red : 0, bw = (small ? 2 : 3) + lift * 7;
        g.globalAlpha = s * (0.35 + 0.6 * it.rank) * dim;
        if (lift) g.globalAlpha = Math.max(g.globalAlpha, lift);
        g.fillStyle = lift > 0.05 ? RED : TEXT;
        g.fillRect((x - bw / 2) * dpr, y * dpr, bw * dpr, (th * s + 2 + lift * 24) * dpr);
      }
    }
    g.globalAlpha = 1;
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; canvas.style.visibility = visible ? '' : 'hidden'; if (visible && !raf && atlas) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(hero);
  // a phone fires resize when its address bar slides away: the labels stay as they are, only a new width rebuilds them
  let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (canvas.clientWidth !== W || Math.abs(canvas.clientHeight - H) > H * .2) layout(); else if (canvas.clientHeight !== H) { H = canvas.clientHeight; canvas.height = H * dpr; drawn = -1; } }, 150); });
  (document.fonts?.ready ?? Promise.resolve()).then(() => { layout(); raf = requestAnimationFrame(frame); });
})();
