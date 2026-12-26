// Small movement after the demo: card glow, lit sentence, menu out of the way, chess. All optional.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // page glows in the colour of the card; on touch screens the card in the middle wakes up
  const cases = [...document.querySelectorAll('.case')];
  const glow = (c) => { if (c) document.body.style.setProperty('--glow', c.style.getPropertyValue('--c')); document.body.classList.toggle('glow', !!c); };
  if (matchMedia('(hover: hover)').matches) {
    cases.forEach((c) => { c.addEventListener('pointerenter', () => glow(c)); c.addEventListener('pointerleave', () => glow(null)); c.addEventListener('focusin', () => glow(c)); c.addEventListener('focusout', () => glow(null)); });
  } else if ('IntersectionObserver' in window) {
    const mid = new IntersectionObserver((es) => { const hit = es.find((e) => e.isIntersecting); if (hit) { cases.forEach((c) => c.classList.toggle('on', c === hit.target)); glow(hit.target); } }, { rootMargin: '-45% 0px -45% 0px' });
    cases.forEach((c) => mid.observe(c));
    const grid = document.querySelector('.cases, #work');
    if (grid) new IntersectionObserver(([e]) => { if (!e.isIntersecting) glow(null); }).observe(grid);
  }

  // the sentence lights up word by word as you scroll
  const words = [...document.querySelectorAll('.statement span')];
  if (words.length) {
    let waiting = false, near = false, lit = -1;
    const light = () => {
      waiting = false;
      const r = words[0].parentElement.getBoundingClientRect();
      const p = still ? 1 : (innerHeight * 0.88 - r.top) / (r.height + innerHeight * 0.25);
      const n = Math.ceil(Math.min(1, Math.max(0, p)) * words.length); if (n === lit) return; lit = n;
      words.forEach((w, i) => w.classList.toggle('lit', i < n));
    };
    addEventListener('scroll', () => { if (near && !waiting) { waiting = true; requestAnimationFrame(light); } }, { passive: true });
    new IntersectionObserver(([e]) => { near = e.isIntersecting; light(); }, { rootMargin: '100px' }).observe(words[0].parentElement);
  }

  // the menu leaves while you scroll down to read, comes back when you scroll up, and never covers the contact links
  const pill = document.querySelector('.pill'), contact = document.querySelector('#contact .links');
  if (pill) {
    let last = scrollY, down = false, atContact = false;
    const place = () => pill.classList.toggle('away', atContact || (down && !pill.querySelector(':focus-visible')));
    addEventListener('scroll', () => { if (Math.abs(scrollY - last) < 8) return; down = scrollY > last && scrollY > 200; last = scrollY; place(); }, { passive: true });
    if (contact && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => { atContact = e.isIntersecting; place(); }).observe(contact);
  }

  // on a phone the year scrolls sideways: start at the latest months
  const year = document.querySelector('.year');
  if (year) year.scrollLeft = year.scrollWidth;

  // chess: a few well-known openings, played on a loop
  const board = document.querySelector('.board');
  if (!board) return;
  const OPENINGS = [
    ['Italian Game', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6'],
    ['Sicilian Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6'],
    ['Queen’s Gambit Declined', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7'],
    ['Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6'],
    ['King’s Indian Defence', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6'],
    ['Caro-Kann Defence', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5'],
  ];
  const GLYPH = { r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟' };
  const at = {};
  const pos = (sq) => `${(sq.charCodeAt(0) - 97) * 100}% ${(8 - sq[1]) * 100}%`;
  const setup = () => {
    board.textContent = '';
    for (const k in at) delete at[k];
    'rnbqkbnr'.split('').forEach((t, i) => {
      const f = 'abcdefgh'[i];
      for (const [sq, type, side] of [[f + 1, t, 'w'], [f + 2, 'p', 'w'], [f + 7, 'p', 'b'], [f + 8, t, 'b']]) {
        const el = document.createElement('div');
        el.className = `piece ${side}`; el.innerHTML = `<span>${GLYPH[type]}︎</span>`; el.style.translate = pos(sq);
        board.append(el); at[sq] = el;
      }
    });
  };
  const title = document.querySelector('.opening'), list = document.querySelector('.moves');
  let game = 0, ply = 0, seen = false;
  const write = () => { list.textContent = OPENINGS[game][1].split(' ').slice(0, ply).map((m, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + m).join(' '); };
  const move = () => {
    const moves = OPENINGS[game][2].split(' '), [from, to] = [moves[ply].slice(0, 2), moves[ply].slice(2)];
    if (at[to]) at[to].classList.add('gone');
    at[to] = at[from]; delete at[from]; at[to].style.translate = pos(to);
    ply++; write();
  };
  const next = () => { setup(); ply = 0; title.textContent = OPENINGS[game][0]; write(); };
  next();
  if (still) { while (ply < 6) move(); return; }
  let rest = 0;
  setInterval(() => {
    if (!seen || document.hidden) return;
    if (ply < OPENINGS[game][2].split(' ').length) move();
    else if (++rest > 2) { rest = 0; game = (game + 1) % OPENINGS.length; next(); }
  }, 1100);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(board);
})();
