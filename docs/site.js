(async () => {
  const cards = document.querySelectorAll('[data-heat-path]');
  try {
    const response = await fetch('heat.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Heat data is unavailable');
    const heat = await response.json();
    cards.forEach((card) => {
      const output = card.querySelector('[data-heat-count]');
      if (!output) return;
      const count = Number(heat[card.dataset.heatPath] ?? 0);
      output.textContent = '♡ ' + count;
      output.setAttribute('aria-label', '全站点赞 ' + count);
    });
  } catch {
    cards.forEach((card) => {
      const output = card.querySelector('[data-heat-count]');
      if (!output) return;
      output.textContent = '♡ 热度暂不可用';
      output.setAttribute('aria-label', '热度暂不可用');
    });
  }
})();
