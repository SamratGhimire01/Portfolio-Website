// Main only: "Right now" goes away when it is old; the chess numbers keep themselves up to date.
(() => {
  const now = document.querySelector('[data-until]');
  if (now && Date.now() > Date.parse(now.dataset.until)) now.remove();

  const me = document.querySelector('.scores'); if (!me) return;
  const day = (t) => Math.floor((t / 6e4 + 345) / 1440), streak = me.querySelector('.streak'); // Nepal is 345 minutes ahead of UTC
  streak.querySelector('dd').firstChild.data = `${+me.dataset.days + Math.max(0, day(Date.now()) - day(Date.parse(me.dataset.on)))} days`;
  // only when the visitor gets near; if Chess.com does not answer, the numbers from the last build stay
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return; io.disconnect();
    const get = (p) => fetch(`https://api.chess.com/pub/player/samrat0111${p}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
    get('/stats').then((s) => me.querySelectorAll('[data-r]').forEach((d) => { const n = s[`chess_${d.dataset.r}`]?.last?.rating; if (n) d.textContent = n; })).catch(() => {});
    get('').then((p) => { if (Date.now() / 1000 - p.last_online > 3 * 86400) streak.hidden = true; }).catch(() => {}); // three days away: the streak is over, so do not claim it
  }, { rootMargin: '800px' }).observe(me);
})();
