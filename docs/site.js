(() => {
  const list = document.querySelector('[data-card-list]');
  if (!list) return;

  const cards = [...list.children];
  const storageKey = 'pathomics-card-likes-v1';
  const sharedCounts = new Map();
  let likes = readLikes();

  function readLikes() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return new Set(Array.isArray(saved) ? saved : []);
    } catch {
      return new Set();
    }
  }

  function score(card) {
    return (sharedCounts.get(card.dataset.detail) ?? 0) + Number(likes.has(card.dataset.detail));
  }

  function render() {
    const focused = document.activeElement;
    const sorted = [...cards].sort((a, b) => score(b) - score(a));
    sorted.forEach((card, index) => {
      const liked = likes.has(card.dataset.detail);
      const button = card.querySelector('[data-like]');
      if (list.children[index] !== card) list.insertBefore(card, list.children[index]);
      card.querySelector('[data-card-rank]').textContent = index + 1;
      button.setAttribute('aria-pressed', String(liked));
      button.querySelector('[data-like-icon]').textContent = liked ? '♥' : '♡';
      button.querySelector('[data-heat-count]').textContent = score(card);
      button.querySelector('[data-like-text]').textContent = liked ? '已赞' : '点赞';
    });
    if (focused && list.contains(focused) && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
    }
  }

  for (const card of cards) {
    card.querySelector('[data-like]').addEventListener('click', () => {
      const detail = card.dataset.detail;
      if (likes.has(detail)) likes.delete(detail);
      else likes.add(detail);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...likes]));
      } catch {
        // The vote still applies for the current page when storage is unavailable.
      }
      render();
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) {
      likes = readLikes();
      render();
    }
  });

  render();
  fetch('heat.json', { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error('Heat data unavailable');
      return response.json();
    })
    .then((heat) => {
      for (const card of cards) {
        const detail = card.dataset.detail;
        if (Number.isInteger(heat[detail]) && heat[detail] >= 0) sharedCounts.set(detail, heat[detail]);
      }
      render();
    })
    .catch(() => {
      document.querySelector('[data-heat-status]').textContent = '全站热度暂不可用；当前仅显示本浏览器的点赞';
    });
})();
