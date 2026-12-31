/* PathOmics Academic Deck Engine — navigation, interactive views, ECharts & PPTX export */
(() => {
  const DECK = window.DECK;
  if (!DECK) return;

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  function safe(s) { return String(s == null ? '' : s); }
  function esc(s) {
    return safe(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function stripHTML(s) {
    const div = document.createElement('div');
    div.innerHTML = safe(s);
    return (div.textContent || div.innerText || '').trim();
  }

  function renderSlideHTML(t) {
    if (t.type === 'custom') return t.html;
    if (t.type === 'table') {
      return `
        <header class="slide-head rv">
          <h2>${esc(t.title)}</h2>
          ${t.meta ? `<span class="head-meta">${esc(t.meta)}</span>` : ''}
        </header>
        <div class="table-wrap rv d1">
          <table>
            <thead><tr>${t.headers.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>
            <tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>`;
    }
    if (t.type === 'benchmark') {
      const views = t.views;
      const metrics = t.metrics;
      return `
        <header class="slide-head rv">
          <h2>${esc(t.title)}</h2>
          <div class="seg-switch" role="tablist" aria-label="图表视图切换">
            ${views.map((v, i) => `<button class="seg-btn${i === 0 ? ' active' : ''}" type="button" role="tab" aria-selected="${i === 0}" data-chart-tab="${t._i}" data-view="${i}">${esc(v.tab)}</button>`).join('')}
          </div>
        </header>
        <div class="metric-hero-row rv d1">
          <div class="metric-main">
            <div class="m-val">${esc(metrics[0].n)}</div>
            <div class="m-label">${esc(metrics[0].l)}</div>
            ${metrics[0].s ? `<div class="m-sub">${esc(metrics[0].s)}</div>` : ''}
          </div>
          ${metrics.slice(1).map(m => `
            <div class="metric-sub">
              <div class="m-val">${esc(m.n)}</div>
              <div class="m-label">${esc(m.l)}</div>
            </div>`).join('')}
        </div>
        <div class="rv d2">
          <div id="chart_${t._i}" class="chart-box"></div>
          <p class="chart-cap" id="chart_cap_${t._i}">${esc(views[0].cap || '')}</p>
        </div>`;
    }
    if (t.type === 'giscus') {
      return `
        <header class="slide-head centered rv">
          <h2>${esc(t.title)}</h2>
        </header>
        <div class="discussion-wrap rv d1" id="interest">
          <p class="discussion-prompt">${esc(t.prompt || '')}</p>
          <div class="giscus"></div>
          <div class="discussion-footer">
            <a href="../projects.html">← 返回项目列表</a>
            <a href="../index.html">实验室首页</a>
          </div>
        </div>`;
    }
    return '';
  }

  function renderDeck() {
    const deck = document.getElementById('deck');
    deck.innerHTML = '';

    const cover = el(`<section class="slide in-view" id="s-cover"><div class="slide-inner title-slide">
      <h1 class="rv">${esc(DECK.title)}</h1>
      <div class="sub rv d1">${esc(DECK.subtitle)}</div>
      <div class="title-rule rv d1"></div>
      <div class="title-meta rv d2"><b>${esc(DECK.author)}</b>${DECK.date ? ` · ${esc(DECK.date)}` : ''}</div>
      ${DECK.note ? `<div class="title-note rv d2">${esc(DECK.note)}</div>` : ''}
    </div></section>`);
    deck.appendChild(cover);

    DECK.slides.forEach((t, i) => {
      t._i = i;
      const s = el(`<section class="slide" id="s-${i}"><div class="slide-inner">${renderSlideHTML(t)}</div></section>`);
      deck.appendChild(s);
    });

    const brand = document.getElementById('brand');
    if (brand) brand.textContent = DECK.brand || DECK.title;

    const dots = document.getElementById('dots');
    dots.innerHTML = '';
    const all = [...deck.querySelectorAll('.slide')];
    all.forEach((s, i) => {
      const d = document.createElement('button');
      d.className = 'dot';
      d.type = 'button';
      d.title = `${i + 1} / ${all.length}`;
      d.setAttribute('aria-label', `跳转到第 ${i + 1} 页`);
      d.addEventListener('click', () => goTo(i));
      dots.appendChild(d);
    });
    return all;
  }

  function pad(n) { return String(n + 1).padStart(2, '0'); }

  let slides = [];
  let cur = 0;

  function setActive(i) {
    cur = i;
    const dots = document.getElementById('dots').children;
    [...dots].forEach((d, j) => d.classList.toggle('active', j === i));
    document.getElementById('counter').textContent = `${pad(i)} / ${pad(slides.length - 1)}`;
    document.getElementById('progress').style.width = `${slides.length > 1 ? (i / (slides.length - 1)) * 100 : 100}%`;
  }

  function goTo(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides[i].classList.add('in-view');
    document.getElementById('deck').scrollTo({ top: slides[i].offsetTop, behavior: 'smooth' });
    setActive(i);
    initCharts(slides[i]);
  }

  function bindInteractions() {
    /* Conceptual architecture train/inference visual toggle */
    document.querySelectorAll('[data-arch-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const stage = btn.closest('[data-arch-stage]');
        if (!stage) return;
        const mode = btn.dataset.archMode;
        stage.dataset.mode = mode;
        stage.querySelectorAll('[data-arch-mode]').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        const summary = stage.querySelector('[data-arch-summary]');
        if (summary && btn.dataset.summary) summary.textContent = btn.dataset.summary;
      });
    });

    /* Architecture figure tabs (a / b / c) */
    document.querySelectorAll('[data-fig-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const stage = btn.closest('[data-fig-stage]');
        if (!stage) return;
        const target = btn.dataset.figTab;
        stage.querySelectorAll('[data-fig-tab]').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        stage.querySelectorAll('[data-fig-panel]').forEach(p => {
          p.classList.toggle('active', p.dataset.figPanel === target);
        });
      });
    });

    /* Click-to-zoom lightbox on figures */
    let lb = document.getElementById('deck-lightbox');
    if (!lb) {
      lb = el('<div class="lightbox" id="deck-lightbox" role="dialog" aria-label="放大查看架构图"><img alt=""></div>');
      document.body.appendChild(lb);
      lb.addEventListener('click', () => lb.classList.remove('open'));
    }
    document.querySelectorAll('[data-zoom]').forEach(img => {
      img.addEventListener('click', () => {
        const target = lb.querySelector('img');
        target.src = img.currentSrc || img.src;
        target.alt = img.alt || '';
        lb.classList.add('open');
      });
    });
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && lb.classList.contains('open')) lb.classList.remove('open');
    });

    /* Benchmark chart view tabs */
    document.querySelectorAll('[data-chart-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const slideIdx = Number(btn.dataset.chartTab);
        const viewIdx = Number(btn.dataset.view);
        const t = DECK.slides.find(x => x._i === slideIdx);
        if (!t || !t.views[viewIdx]) return;
        t._activeView = viewIdx;
        btn.parentElement.querySelectorAll('[data-chart-tab]').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        const cap = document.getElementById(`chart_cap_${slideIdx}`);
        if (cap) cap.textContent = t.views[viewIdx].cap || '';
        if (echartsReady) renderBenchmarkChart(t, viewIdx);
      });
    });
  }

  function initDeck() {
    slides = renderDeck();
    bindInteractions();
    setActive(0);
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in-view');
          setActive(slides.indexOf(e.target));
          initCharts(e.target);
        }
      });
    }, { root: document.getElementById('deck'), threshold: 0.35 });
    slides.forEach(s => io.observe(s));
  }

  document.getElementById('prevBtn').addEventListener('click', () => goTo(cur - 1));
  document.getElementById('nextBtn').addEventListener('click', () => goTo(cur + 1));
  window.addEventListener('keydown', e => {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); goTo(cur + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); goTo(cur - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(slides.length - 1); }
  });

  /* ECharts on-demand loader */
  const chartMap = {};
  let echartsReady = false;

  function loadEcharts() {
    if (window.echarts) return Promise.resolve();
    const urls = [
      'https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js',
      'https://cdn.bootcdn.net/ajax/libs/echarts/5.5.1/echarts.min.js',
      'https://unpkg.com/echarts@5.5.1/dist/echarts.min.js'
    ];
    return urls.reduce((p, src) => p.catch(() => new Promise((r, j) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = r;
      s.onerror = j;
      document.head.appendChild(s);
    })), Promise.reject());
  }

  function renderBenchmarkChart(t, viewIdx = 0) {
    const id = 'chart_' + t._i;
    const dom = document.getElementById(id);
    if (!dom || !window.echarts) return;
    const cfg = t.views[viewIdx];
    const inst = chartMap[id] || echarts.init(dom);
    chartMap[id] = inst;
    const horizontal = Boolean(cfg.horizontal);
    const data = cfg.values.map((v, i) => ({
      value: v,
      itemStyle: {
        color: (cfg.colors && cfg.colors[i]) || '#1a4a8a',
        borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]
      }
    }));

    const option = horizontal
      ? {
          animationDuration: 300,
          grid: { left: 16, right: 32, top: 16, bottom: 40, containLabel: true },
          tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#c4ccd6', textStyle: { color: '#1c2530' } },
          xAxis: {
            type: 'value',
            min: cfg.min ?? null,
            max: cfg.max ?? null,
            name: cfg.unit || '',
            nameLocation: 'middle',
            nameGap: 26,
            nameTextStyle: { color: '#55616f', fontSize: 11.5 },
            splitLine: { lineStyle: { color: '#eef2f6' } },
            axisLabel: { color: '#55616f' }
          },
          yAxis: {
            type: 'category',
            data: cfg.labels,
            axisLine: { lineStyle: { color: '#c4ccd6' } },
            axisLabel: { color: '#1c2530', fontSize: 12.5 }
          },
          series: [{
            type: 'bar',
            barWidth: 26,
            data,
            label: {
              show: true,
              position: 'left',
              formatter: p => `${p.value > 0 ? '+' : ''}${p.value} pp`,
              color: '#1c2530',
              fontWeight: 700,
              fontSize: 12
            }
          }]
        }
      : {
          animationDuration: 300,
          grid: { left: 12, right: 16, top: 34, bottom: 10, containLabel: true },
          tooltip: { trigger: 'axis', backgroundColor: '#fff', borderColor: '#c4ccd6', textStyle: { color: '#1c2530' } },
          xAxis: {
            type: 'category',
            data: cfg.labels,
            axisLine: { lineStyle: { color: '#c4ccd6' } },
            axisLabel: { color: '#55616f', interval: 0, fontSize: 12, lineHeight: 17 }
          },
          yAxis: {
            type: 'value',
            min: cfg.min ?? null,
            max: cfg.max ?? null,
            name: cfg.unit || '',
            nameTextStyle: { color: '#55616f', fontSize: 11 },
            splitLine: { lineStyle: { color: '#eef2f6' } },
            axisLabel: { color: '#55616f' }
          },
          series: [{
            type: 'bar',
            barWidth: '44%',
            data,
            label: { show: true, position: 'top', color: '#1c2530', fontWeight: 700, fontSize: 12 }
          }]
        };
    inst.setOption(option, true);
  }

  function initCharts(slide) {
    if (!slide || !slide.id.startsWith('s-')) return;
    const idx = parseInt(slide.id.replace('s-', ''), 10);
    const t = DECK.slides.find(x => x._i === idx);
    if (t && t.type === 'benchmark' && !t.__done && echartsReady) {
      renderBenchmarkChart(t, t._activeView || 0);
      t.__done = true;
    }
  }

  function initAllCharts() {
    DECK.slides.forEach(t => {
      if (t.type === 'benchmark' && !t.__done && echartsReady) {
        renderBenchmarkChart(t, t._activeView || 0);
        t.__done = true;
      }
    });
  }

  function markChartFallback() {
    DECK.slides.forEach((t, i) => {
      const b = document.getElementById('chart_' + i);
      if (b && t.type === 'benchmark' && !b.firstChild) {
        b.innerHTML = '<div class="chart-fallback">当前处于离线环境，暂无法拉取 ECharts，联网刷新即可查看交互图表。</div>';
      }
    });
  }

  /* PPTX Export */
  function imageToDataURL(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null);
      if (/^data:/.test(src)) return resolve(src);
      fetch(src)
        .then(r => r.blob())
        .then(b => {
          const fr = new FileReader();
          fr.onload = () => resolve(fr.result);
          fr.onerror = () => resolve(null);
          fr.readAsDataURL(b);
        })
        .catch(() => resolve(null));
    });
  }

  function loadPptx() {
    if (window.PptxGenJS) return Promise.resolve();
    const urls = [
      'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
      'https://cdn.bootcdn.net/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js'
    ];
    return urls.reduce((p, src) => p.catch(() => new Promise((r, j) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = r;
      s.onerror = j;
      document.head.appendChild(s);
    })), Promise.reject()).catch(() => { throw new Error('PPT 导出库需要联网加载'); });
  }

  async function exportPPT() {
    const btn = document.getElementById('exportBtn');
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = '生成中…';
    try {
      await loadPptx();
      try { await loadEcharts(); echartsReady = true; initAllCharts(); } catch {}
      const pptx = new window.PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE';

      const cover = pptx.addSlide();
      cover.background = { color: 'FFFFFF' };
      cover.addText(DECK.title, { x: 0.6, y: 2.2, w: 12.1, h: 1.0, fontSize: 34, bold: true, color: '1A4A8A', fontFace: 'Arial', align: 'center' });
      cover.addText(DECK.subtitle, { x: 0.8, y: 3.3, w: 11.7, h: 0.7, fontSize: 16, color: '55616F', fontFace: 'Arial', align: 'center' });
      cover.addText([DECK.author, DECK.date].filter(Boolean).join(' · '), { x: 0.8, y: 4.3, w: 11.7, h: 0.45, fontSize: 12.5, color: '7F8C9A', fontFace: 'Arial', align: 'center' });

      let page = 1;
      for (const t of DECK.slides) {
        if (t.type === 'giscus') continue;
        if (t.pptFigures && t.pptFigures.length) {
          for (const fig of t.pptFigures) {
            const fs = pptx.addSlide();
            fs.background = { color: 'FFFFFF' };
            fs.addText(fig.title || t.title, { x: 0.5, y: 0.3, w: 12.3, h: 0.6, fontSize: 21, bold: true, color: '1A4A8A', fontFace: 'Arial' });
            fs.addShape(pptx.ShapeType.rect, { x: 0.5, y: 0.98, w: 2.0, h: 0.04, fill: { color: '2F6FB2' } });
            const dataUrl = await imageToDataURL(fig.src);
            if (dataUrl) {
              fs.addImage({ data: dataUrl, x: 0.5, y: 1.2, w: 12.3, h: 5.5, sizing: { type: 'contain', w: 12.3, h: 5.5 } });
            }
            fs.addText(String(page++), { x: 12.7, y: 7.0, w: 0.5, h: 0.3, fontSize: 9, color: '7F8C9A', align: 'right' });
          }
          continue;
        }
        const s = pptx.addSlide();
        s.background = { color: 'FFFFFF' };
        s.addText(t.title, { x: 0.5, y: 0.35, w: 12.3, h: 0.65, fontSize: 23, bold: true, color: '1A4A8A', fontFace: 'Arial' });
        s.addShape(pptx.ShapeType.rect, { x: 0.5, y: 1.08, w: 2.2, h: 0.04, fill: { color: '2F6FB2' } });
        if (t.type === 'table') {
          const headers = t.headers.map(stripHTML);
          const rows = t.rows.map(r => r.map(stripHTML));
          const cw = [2.6, 9.7].slice(0, headers.length);
          const colW = headers.length === 2 ? cw : Array(headers.length).fill(12.3 / headers.length);
          s.addTable([headers, ...rows], { x: 0.5, y: 1.4, w: 12.3, colW, fontSize: 10.5, color: '1C2530', border: { pt: 0.5, color: 'C4CCD6' }, autoPage: false });
        } else if (t.type === 'benchmark') {
          const c = chartMap['chart_' + t._i];
          if (c) s.addImage({ data: c.getDataURL({ pixelRatio: 2, backgroundColor: '#fff' }), x: 0.5, y: 1.45, w: 12.3, h: 4.6 });
        } else if (t.pptLines) {
          s.addText(t.pptLines.map(x => '• ' + x).join('\n'), { x: 0.6, y: 1.4, w: 12.1, h: 5.2, fontSize: 12.5, color: '1C2530', lineSpacingMultiple: 1.4 });
        }
        s.addText(String(page++), { x: 12.7, y: 7.0, w: 0.5, h: 0.3, fontSize: 9, color: '7F8C9A', align: 'right' });
      }
      await pptx.writeFile({ fileName: `${DECK.title || '项目拆解'}.pptx` });
    } catch (e) {
      alert('导出失败：' + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  document.getElementById('exportBtn').addEventListener('click', exportPPT);
  window.addEventListener('resize', () => {
    Object.values(chartMap).forEach(c => { try { c.resize(); } catch {} });
  });

  initDeck();
  loadEcharts()
    .then(() => { echartsReady = true; initAllCharts(); })
    .catch(() => markChartFallback());
})();
