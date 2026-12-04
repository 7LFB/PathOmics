(() => {
  const list = document.querySelector('[data-card-list]');
  if (!list) return;

  const cards = [...list.children];
  const counts = new Map();
  const widgets = new Map();
  const giscus = 'https://giscus.app';
  const sessionKey = 'giscus-session';
  const page = new URL(location.href);
  const returnedSession = page.searchParams.get('giscus');
  page.searchParams.delete('giscus');
  page.hash = '';
  let session = returnedSession || '';

  try {
    if (returnedSession) localStorage.setItem(sessionKey, JSON.stringify(returnedSession));
    else session = JSON.parse(localStorage.getItem(sessionKey)) || '';
  } catch {
    // The current page can still use a session returned from GitHub.
  }
  if (returnedSession) history.replaceState(null, '', page.href + location.hash);

  function rankCards() {
    const focused = document.activeElement;
    const sorted = [...cards].sort((a, b) => (counts.get(b) ?? -1) - (counts.get(a) ?? -1));
    sorted.forEach((card, index) => {
      if (list.children[index] !== card) {
        if (list.moveBefore) list.moveBefore(card, list.children[index]);
        else list.insertBefore(card, list.children[index]);
      }
      card.querySelector('[data-card-rank]').textContent = index + 1;
      card.querySelector('[data-heat-count]').textContent = counts.get(card) ?? '—';
    });
    if (focused && list.contains(focused) && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
    }
  }

  function openWidget(card, panel, origin) {
    const detail = new URL(card.dataset.detail, page);
    const term = detail.pathname.slice(1).replace(/\.html$/, '');
    const params = new URLSearchParams({
      origin, session, term,
      backLink: detail.href,
      repo: '7LFB/PathOmics',
      repoId: 'R_kgDOQZQs-w',
      category: 'Announcements',
      categoryId: 'DIC_kwDOQZQs-84DMnql',
      strict: '0',
      reactionsEnabled: '1',
      emitMetadata: '1',
      inputPosition: 'bottom',
      theme: 'light',
    });
    const frame = document.createElement('iframe');
    frame.className = 'reaction-frame';
    frame.title = card.querySelector('h3').textContent + ' · 点赞与讨论';
    frame.src = giscus + '/zh-CN/widget?' + params;
    panel.replaceChildren(frame);
    widgets.set(card, { frame, params });
  }

  for (const card of cards) {
    const control = card.querySelector('details');
    const panel = card.querySelector('[data-reaction-panel]');
    const slug = card.dataset.detail.split('/').pop().replace(/\.html$/, '');
    control.id = 'react-' + slug;
    const origin = page.href + '#' + control.id;
    control.addEventListener('toggle', () => {
      if (control.open && !widgets.has(card)) openWidget(card, panel, origin);
    });
    if (location.hash === '#' + control.id) control.open = true;
  }

  window.addEventListener('message', (event) => {
    const message = event.data?.giscus;
    if (event.origin !== giscus || !message) return;
    for (const [card, widget] of widgets) {
      if (widget.frame.contentWindow !== event.source) continue;
      if (Number.isFinite(message.resizeHeight) && message.resizeHeight > 0) {
        widget.frame.style.height = message.resizeHeight + 'px';
      }
      const count = message.discussion?.reactionCount;
      if (Number.isInteger(count) && count >= 0 && counts.get(card) !== count) {
        counts.set(card, count);
        rankCards();
      }
      if (session && (message.signOut || /Bad credentials|Invalid state value|State has expired/.test(message.error || ''))) {
        session = '';
        try {
          localStorage.removeItem(sessionKey);
        } catch {
          // Storage can be disabled by the browser.
        }
        for (const { frame, params } of widgets.values()) {
          params.delete('session');
          frame.src = giscus + '/zh-CN/widget?' + params;
        }
      }
      break;
    }
  });

  rankCards();
  fetch('heat.json', { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error('Heat data unavailable');
      return response.json();
    })
    .then((heat) => {
      for (const card of cards) {
        if (counts.has(card)) continue;
        const count = heat[card.dataset.detail];
        if (Number.isInteger(count) && count >= 0) counts.set(card, count);
      }
      rankCards();
    })
    .catch(() => {
      document.querySelector('[data-heat-status]').textContent = '全站热度暂不可用，可展开卡片点赞';
    });
})();
