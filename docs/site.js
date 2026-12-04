(() => {
  const list = document.querySelector('[data-card-list]');
  if (!list) return;

  const cards = [...list.children];
  const status = document.querySelector('[data-heat-status]');
  const storageKey = 'pathomics-anonymous-voter';
  let history = {};
  let counts = {};
  let liked = new Set();
  let pending = null;
  let endpoint;
  let revision = 0;
  let ready = false;
  let voter;

  function render() {
    const focus = document.activeElement;
    const score = (card) => {
      const id = card.dataset.detail;
      const increment = pending?.id === id ? Number(pending.liked) - Number(liked.has(id)) : 0;
      return (history[id] ?? 0) + (counts[id] ?? 0) + increment;
    };
    const sorted = [...cards].sort((a, b) => score(b) - score(a));
    sorted.forEach((card, index) => {
      if (list.children[index] !== card) list.insertBefore(card, list.children[index]);
      const id = card.dataset.detail;
      const active = pending?.id === id ? pending.liked : liked.has(id);
      const button = card.querySelector('[data-like]');
      button.disabled = !ready;
      button.setAttribute('aria-disabled', String(!ready || Boolean(pending)));
      button.setAttribute('aria-pressed', String(active));
      button.querySelector('[data-like-icon]').textContent = active ? '♥' : '♡';
      button.querySelector('[data-heat-count]').textContent = score(card);
      card.querySelector('[data-card-rank]').textContent = String(index + 1).padStart(2, '0');
    });
    if (focus && list.contains(focus) && document.activeElement !== focus) {
      focus.focus({ preventScroll: true });
    }
  }

  async function read(url, options) {
    const response = await fetch(url, { cache: 'no-store', ...options });
    if (!response.ok) throw new Error('Request failed');
    return response.json();
  }

  async function refresh() {
    const current = ++revision;
    try {
      const data = await read(endpoint, { headers: { 'X-PathOmics-Voter': voter } });
      if (current !== revision || pending) return;
      counts = data.counts;
      liked = new Set(data.liked);
      ready = true;
      status.textContent = '全站点赞 · 无需登录';
      render();
    } catch {
      if (current === revision) status.textContent = '共享热度暂时无法更新';
    }
  }

  for (const card of cards) {
    card.querySelector('[data-like]').addEventListener('click', async () => {
      if (!ready || pending) return;
      const id = card.dataset.detail;
      pending = { id, liked: !liked.has(id) };
      ++revision;
      render();
      try {
        const data = await read(endpoint, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'X-PathOmics-Voter': voter },
          body: JSON.stringify({ card: id, liked: pending.liked }),
        });
        counts = data.counts;
        liked = new Set(data.liked);
        status.textContent = '全站点赞 · 无需登录';
      } catch {
        status.textContent = '点赞未同步，请稍后重试';
      } finally {
        pending = null;
        render();
      }
    });
  }

  render();
  read('heat.json').then((data) => { history = data; render(); }).catch(() => {});
  read('votes-config.json').then(({ endpoint: configured }) => {
    if (!configured) throw new Error('Vote endpoint unavailable');
    endpoint = new URL('/votes', configured).href;
    try {
      voter = localStorage.getItem(storageKey) || crypto.randomUUID();
      localStorage.setItem(storageKey, voter);
    } catch {
      voter ||= crypto.randomUUID();
    }
    refresh();
    setInterval(() => {
      if (!document.hidden && !pending) refresh();
    }, 10000);
  }).catch(() => {
    status.textContent = '共享点赞服务待启用';
  });
})();
