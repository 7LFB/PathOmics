(() => {
  const repository = '7LFB/PathOmics';
  const category = 'Announcements';
  const categoryId = 'DIC_kwDOQZQs-84DMnql';
  const repositoryId = 'R_kgDOQZQs-w';

  document.querySelectorAll('[data-heat-path]').forEach(async (card) => {
    const output = card.querySelector('[data-heat-count]');
    if (!output) return;
    output.textContent = '♡ 读取中';

    const params = new URLSearchParams({
      repo: repository,
      term: card.dataset.heatPath,
      number: '0',
      category,
      categoryId,
      strict: '0',
    });

    try {
      const response = await fetch('https://giscus.app/api/discussions?' + params.toString());
      const data = await response.json();
      const count = Number(data?.discussion?.reactionCount ?? 0);
      output.textContent = '♡ ' + count;
      output.setAttribute('aria-label', '全站点赞 ' + count);
    } catch {
      output.textContent = '♡ 暂不可用';
      output.setAttribute('aria-label', '热度暂不可用');
    }
  });
})();
