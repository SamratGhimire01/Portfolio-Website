// Used by Main and by the preview designs: the message form and the trophy clip.
// the message form: sending, sent, failed (then LinkedIn). What was typed stays put if it fails.
document.querySelectorAll('.msg').forEach((f) => f.addEventListener('submit', async (e) => {
  e.preventDefault(); const b = f.querySelector('button'), s = f.querySelector('.state'); if (b.disabled) return;
  const say = (cls, text) => { f.dataset.state = cls; s.textContent = text; }; b.disabled = true; b.textContent = 'Sending'; say('sending', 'Sending your message.');
  try {
    const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw r;
    f.reset(); say('sent', 'Sent. Thank you.');
  } catch { say('failed', 'That did not send. Please try again, or message me on '); const a = document.createElement('a'); a.href = s.dataset.else; a.textContent = 'LinkedIn'; s.append(a, '.'); }
  b.disabled = false; b.textContent = 'Send message';
}));
// the trophy clip: fetched only when it is close to the screen, plays only while seen. Without motion the still picture stays.
if (document.documentElement.classList.contains('motion')) document.querySelectorAll('.clip').forEach((box) => {
  const still = box.querySelector('img'), v = document.createElement('video'), b = document.createElement('button'); let held = false, seen = false;
  const go = () => { if (seen && !held && v.src) v.play().catch(() => {}); else v.pause(); };
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', poster: still.src }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  b.type = 'button'; b.textContent = 'Pause'; b.setAttribute('aria-label', 'Pause the clip');
  b.onclick = () => { held = !held; go(); b.textContent = held ? 'Play' : 'Pause'; b.setAttribute('aria-label', `${b.textContent} the clip`); };
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); v.src = '/img/win/lift.mp4'; v.addEventListener('playing', () => box.append(b), { once: true }); box.append(v); go(); } }, { rootMargin: '400px 0px' }).observe(box);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }, { threshold: .15 }).observe(box);
});
