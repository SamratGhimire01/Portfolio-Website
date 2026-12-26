// Threshold slider: counts come from the unseen 30% of the data, worked out by scripts/train_demo.py
(() => {
  const box = document.getElementById('demo'), dataEl = document.getElementById('table');
  if (!box || !dataEl) return;
  const { table, frauds } = JSON.parse(dataEl.textContent);
  const slider = box.querySelector('input'), out = (k) => box.querySelector(`[data-out="${k}"]`);
  const show = () => {
    const [t, caught, blocked] = table[slider.value];
    out('t').textContent = t; out('caught').textContent = caught; out('missed').textContent = frauds - caught;
    out('blocked').textContent = blocked.toLocaleString('en-US');
    slider.setAttribute('aria-valuetext', `flag above a score of ${t}`);
  };
  slider.addEventListener('input', show);
  box.classList.add('live'); show();
})();
