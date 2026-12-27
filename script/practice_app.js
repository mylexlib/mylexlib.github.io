// =============================================================================
// СЪДЕБНА ПРАКТИКА — КОНТРОЛЕР (КС, ВКС, ВАС)
// Визуализира тълкувателни решения и съдебна практика по модела на laws.html
// (единична карта с навигация или списък) и поддържа директно рефериране
// чрез URL hash: practice.html#court=КС&case=к.д.%20№%207/2022%20г.
// =============================================================================
(function () {
  window.PRACTICE_REGISTRY = window.PRACTICE_REGISTRY || {};
  if (typeof window.registerPractice !== 'function') {
    window.registerPractice = function (id, payload) {
      window.PRACTICE_REGISTRY[id] = payload;
    };
  }

  const LEX_BASE = '@context/laws/';
  const MANIFEST = window.LEGAL_MANIFEST || { courts: [], laws: [], practice: [] };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = id => document.getElementById(id);

  const loadedScripts = {};
  function loadScriptOnce(relPath) {
    const src = LEX_BASE + relPath;
    if (loadedScripts[src]) return loadedScripts[src];
    loadedScripts[src] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(src);
      s.onerror = () => {
        delete loadedScripts[src];
        reject(new Error(`Неуспешно зареждане: ${src}`));
      };
      document.head.appendChild(s);
    });
    return loadedScripts[src];
  }

  const state = {
    decisions: [],
    court: 'all',
    kind: 'all',
    status: 'all',
    year: 'all',
    q: '',
    view: 'single', // 'single' | 'list'
    index: 0,
    highlightId: ''
  };

  function showToast(msg) {
    const el = $('prToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function courtClass(court) {
    if (court === 'КС') return 'court-ks';
    if (court === 'ВКС') return 'court-vks';
    if (court === 'ВАС') return 'court-vas';
    return '';
  }

  function statusClass(status) {
    const s = String(status || '').toLowerCase();
    if (!s || s.includes('действа')) return 'status-ok';
    return 'status-warn';
  }

  function lawMetaById(lawId) {
    if (!lawId) return null;
    return (MANIFEST.laws || []).find(l => l.id === lawId) || null;
  }

  function makeDecisionUid(sourceId, artId, idx, dec) {
    const clean = String(dec.caseNumber || dec.decision || idx).toLowerCase().replace(/[^a-zа-я0-9]+/gi, '-').replace(/^-|-$/g, '');
    return `${sourceId}-${artId || 'gen'}-${idx}-${clean}`.slice(0, 96);
  }

  function flattenDecisions() {
    const list = [];
    for (const entry of MANIFEST.practice || []) {
      const reg = window.PRACTICE_REGISTRY[entry.id];
      if (!reg) continue;
      const court = entry.court || reg.meta?.court || 'КС';
      const lawId = entry.lawId || reg.meta?.lawId || null;
      const defaultKind = entry.kind || 'Тълкувателно решение';
      const portalFallback = reg.meta?.officialPortal || '';

      for (const artGroup of reg.articles || []) {
        const artId = artGroup.articleId || '';
        const artLabel = artGroup.article || '';
        (artGroup.decisions || []).forEach((d, idx) => {
          const itemLawId = d.lawId || lawId;
          const kind = d.kind || (court === 'КС' ? 'Тълкувателно решение' : (String(d.decision || '').toLowerCase().includes('тълкувателн') ? 'Тълкувателно решение' : defaultKind));
          list.push({
            uid: d.id || makeDecisionUid(entry.id, artId, idx + 1, d),
            sourceId: entry.id,
            court,
            kind,
            lawId: itemLawId,
            lawMeta: lawMetaById(itemLawId),
            articleId: artId,
            article: artLabel,
            paragraph: d.paragraph || '',
            decision: d.decision || 'Решение',
            caseNumber: d.caseNumber || '',
            year: d.year || '',
            status: d.status || 'действащо',
            ruling: d.ruling || '',
            portalUrl: d.portalUrl || portalFallback,
            searchUrl: d.searchUrl || ''
          });
        });
      }
    }

    // Най-новите първи
    list.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || a.decision.localeCompare(b.decision, 'bg', { numeric: true }));
    state.decisions = list;
  }

  function parseHash() {
    const raw = location.hash.replace(/^#/, '');
    if (!raw) return;
    const p = new URLSearchParams(raw);
    const court = p.get('court');
    const kind = p.get('kind');
    const q = p.get('q');
    const targetCase = p.get('case');
    const targetId = p.get('id');
    const view = p.get('view');

    if (court) state.court = court;
    if (kind) state.kind = kind;
    if (q) state.q = q;
    if (view === 'single' || view === 'list') state.view = view;

    if (targetId || targetCase) {
      const list = getFiltered();
      const idx = list.findIndex(d =>
        (targetId && d.uid === targetId) ||
        (targetCase && d.caseNumber.toLowerCase() === targetCase.toLowerCase())
      );
      if (idx >= 0) {
        state.index = idx;
        state.highlightId = list[idx].uid;
        state.view = 'single';
      }
    }
  }

  function buildShareUrl(d) {
    const url = new URL(location.href);
    const hashParams = new URLSearchParams();
    hashParams.set('court', d.court);
    if (d.caseNumber) hashParams.set('case', d.caseNumber);
    hashParams.set('id', d.uid);
    url.hash = hashParams.toString();
    return url.toString();
  }

  function getFiltered() {
    const q = state.q.trim().toLowerCase();
    return state.decisions.filter(d => {
      if (state.court !== 'all' && d.court !== state.court) return false;
      if (state.kind !== 'all' && d.kind !== state.kind) return false;
      if (state.status !== 'all' && d.status !== state.status) return false;
      if (state.year !== 'all' && String(d.year) !== String(state.year)) return false;
      if (q) {
        const hay = `${d.court} ${d.kind} ${d.decision} ${d.caseNumber} ${d.year} ${d.article} ${d.paragraph} ${d.ruling} ${d.lawMeta?.abbr || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderCard(d, isHighlight) {
    const artClean = String(d.articleId || '').replace(/^art-/i, '');
    const normHref = d.lawMeta && artClean ? `laws.html#law=${encodeURIComponent(d.lawMeta.id)}&art=${encodeURIComponent(artClean)}` : '';
    const normText = d.lawMeta
      ? `${d.lawMeta.abbr} — ${d.article}${d.paragraph ? `, ${d.paragraph}` : ''}`
      : (d.article ? `${d.article}${d.paragraph ? `, ${d.paragraph}` : ''}` : '');

    return `
      <article class="pr-card${isHighlight ? ' highlight' : ''}" data-uid="${esc(d.uid)}">
        <div class="pr-card-top">
          <div class="pr-badges">
            <span class="pr-badge ${courtClass(d.court)}">${esc(d.court)}</span>
            <span class="pr-badge">${esc(d.kind)}</span>
            ${d.year ? `<span class="pr-badge">${esc(d.year)} г.</span>` : ''}
            ${d.status ? `<span class="pr-badge ${statusClass(d.status)}">${esc(d.status)}</span>` : ''}
          </div>
          ${d.caseNumber ? `<span class="pr-case-num">${esc(d.caseNumber)}</span>` : ''}
        </div>

        <h2 class="pr-card-title">${esc(d.decision)}</h2>

        ${normText ? (normHref
          ? `<a class="pr-norm-ref" href="${normHref}" title="Отвори нормата в Нормативна уредба">⚖ ${esc(normText)} →</a>`
          : `<span class="pr-norm-ref">⚖ ${esc(normText)}</span>`) : ''}

        <p class="pr-ruling">${esc(d.ruling || 'Няма въведено резюме на мотивите/диспозитива.')}</p>

        <div class="pr-card-footer">
          <div class="pr-actions">
            <button type="button" class="pr-btn" data-copy-ref="${esc(d.uid)}">Копирай цитат</button>
            <button type="button" class="pr-btn" data-copy-link="${esc(d.uid)}">Копирай линк</button>
          </div>
          <div class="pr-actions">
            ${d.portalUrl ? `<a class="pr-btn" href="${esc(d.portalUrl)}" target="_blank" rel="noopener noreferrer">Портал ↗</a>` : ''}
            ${d.searchUrl ? `<a class="pr-btn" href="${esc(d.searchUrl)}" target="_blank" rel="noopener noreferrer">Търси ↗</a>` : ''}
          </div>
        </div>
      </article>`;
  }

  function renderShell() {
    const courts = MANIFEST.courts || [
      { id: 'КС', name: 'КС' },
      { id: 'ВКС', name: 'ВКС' },
      { id: 'ВАС', name: 'ВАС' }
    ];
    const counts = { all: state.decisions.length };
    for (const c of courts) counts[c.id] = state.decisions.filter(d => d.court === c.id).length;

    const statuses = [...new Set(state.decisions.map(d => d.status).filter(Boolean))];
    const years = [...new Set(state.decisions.map(d => d.year).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
    const filtered = getFiltered();
    if (state.index >= filtered.length) state.index = Math.max(0, filtered.length - 1);

    let stageHtml = '';
    if (!filtered.length) {
      const courtInfo = courts.find(c => c.id === state.court);
      const hint = courtInfo && (counts[courtInfo.id] || 0) === 0
        ? `Все още няма добавени решения за ${esc(courtInfo.name)}. Добавете ги в @context/laws/практика/${courtInfo.id === 'ВКС' ? 'вкс.js' : courtInfo.id === 'ВАС' ? 'вас.js' : 'кс.js'}.`
        : 'Променете филтрите или текста за търсене.';
      stageHtml = `<div class="pr-empty"><h3>Няма намерени решения</h3><p>${hint}</p></div>`;
    } else if (state.view === 'single') {
      const cur = filtered[state.index];
      stageHtml = `
        <div class="pr-stage">
          <button type="button" class="pr-nav-arrow" id="prPrev" ${state.index <= 0 ? 'disabled' : ''} aria-label="Предишно решение">‹</button>
          <div>${renderCard(cur, cur.uid === state.highlightId)}</div>
          <button type="button" class="pr-nav-arrow" id="prNext" ${state.index >= filtered.length - 1 ? 'disabled' : ''} aria-label="Следващо решение">›</button>
        </div>`;
    } else {
      stageHtml = `<div class="pr-list">${filtered.map(d => renderCard(d, d.uid === state.highlightId)).join('')}</div>`;
    }

    $('practiceApp').innerHTML = `
      <div class="pr-subbar">
        <div class="pr-brand">
          <h1>Съдебна практика</h1>
          <p>Тълкувателни решения и актове на КС, ВКС и ВАС</p>
        </div>

        <div class="pr-seg" role="tablist" aria-label="Режим на преглед">
          <button type="button" class="${state.view === 'single' ? 'active' : ''}" data-view="single">Една карта</button>
          <button type="button" class="${state.view === 'list' ? 'active' : ''}" data-view="list">Списък</button>
        </div>
      </div>

      <div class="pr-court-tabs" role="tablist">
        <button type="button" class="pr-court-tab${state.court === 'all' ? ' active' : ''}" data-court="all">
          Всички <span class="pr-court-count">${counts.all}</span>
        </button>
        ${courts.map(c => `
          <button type="button" class="pr-court-tab${state.court === c.id ? ' active' : ''}" data-court="${esc(c.id)}" title="${esc(c.fullName || c.name)}">
            ${esc(c.id)} <span class="pr-court-count">${counts[c.id] || 0}</span>
          </button>`).join('')}
      </div>

      <div class="pr-toolbar">
        <label class="pr-search">
          <input id="prSearch" type="text" placeholder="Търси решение, дело №, член или мотиви..." value="${esc(state.q)}" autocomplete="off" />
        </label>

        <select id="prKind" class="pr-select" aria-label="Вид акт">
          <option value="all"${state.kind === 'all' ? ' selected' : ''}>Всички видове</option>
          <option value="Тълкувателно решение"${state.kind === 'Тълкувателно решение' ? ' selected' : ''}>Тълкувателни решения</option>
          <option value="Решение"${state.kind === 'Решение' ? ' selected' : ''}>Решения</option>
        </select>

        <select id="prYear" class="pr-select" aria-label="Година">
          <option value="all">Всички години</option>
          ${years.map(y => `<option value="${esc(y)}"${String(state.year) === String(y) ? ' selected' : ''}>${esc(y)}</option>`).join('')}
        </select>

        <select id="prStatus" class="pr-select" aria-label="Статус">
          <option value="all">Всички статуси</option>
          ${statuses.map(s => `<option value="${esc(s)}"${state.status === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
      </div>

      <div class="pr-meta-row">
        <span>${filtered.length ? (state.view === 'single' ? `Решение ${state.index + 1} от ${filtered.length}` : `Показани: ${filtered.length} решения`) : '0 резултата'}</span>
        <span>${state.view === 'single' && filtered.length > 1 ? 'Клавиши ← / → за навигация' : ''}</span>
      </div>

      ${stageHtml}
    `;

    bindEvents(filtered);
  }

  function bindEvents(filtered) {
    const app = $('practiceApp');
    const searchEl = $('prSearch');
    if (searchEl) {
      searchEl.addEventListener('input', e => {
        const pos = e.target.selectionStart;
        state.q = e.target.value;
        state.index = 0;
        renderShell();
        const nextSearch = $('prSearch');
        if (nextSearch) {
          nextSearch.focus();
          nextSearch.setSelectionRange(pos, pos);
        }
      });
    }

    $('prKind')?.addEventListener('change', e => { state.kind = e.target.value; state.index = 0; renderShell(); });
    $('prYear')?.addEventListener('change', e => { state.year = e.target.value; state.index = 0; renderShell(); });
    $('prStatus')?.addEventListener('change', e => { state.status = e.target.value; state.index = 0; renderShell(); });

    $('prPrev')?.addEventListener('click', () => {
      if (state.index > 0) { state.index--; renderShell(); }
    });
    $('prNext')?.addEventListener('click', () => {
      if (state.index < filtered.length - 1) { state.index++; renderShell(); }
    });

    app.onclick = async e => {
      const courtBtn = e.target.closest('[data-court]');
      if (courtBtn) {
        state.court = courtBtn.dataset.court;
        state.index = 0;
        state.highlightId = '';
        renderShell();
        return;
      }

      const viewBtn = e.target.closest('[data-view]');
      if (viewBtn) {
        state.view = viewBtn.dataset.view;
        renderShell();
        return;
      }

      const copyRef = e.target.closest('[data-copy-ref]');
      if (copyRef) {
        const d = state.decisions.find(x => x.uid === copyRef.dataset.copyRef);
        if (d) {
          const text = `${d.court}, ${d.decision}${d.caseNumber ? ` (${d.caseNumber})` : ''}${d.article ? ` — ${d.lawMeta ? d.lawMeta.abbr + ', ' : ''}${d.article}` : ''}`;
          try { await navigator.clipboard.writeText(text); showToast('Цитатът е копиран.'); }
          catch { showToast('Копирането не е разрешено от браузъра.'); }
        }
        return;
      }

      const copyLink = e.target.closest('[data-copy-link]');
      if (copyLink) {
        const d = state.decisions.find(x => x.uid === copyLink.dataset.copyLink);
        if (d) {
          const url = buildShareUrl(d);
          try { await navigator.clipboard.writeText(url); showToast('Линкът към решението е копиран.'); }
          catch { showToast('Копирането не е разрешено от браузъра.'); }
        }
      }
    };
  }

  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (state.view !== 'single') return;
    const filtered = getFiltered();
    if (e.key === 'ArrowLeft' && state.index > 0) {
      state.index--;
      renderShell();
    } else if (e.key === 'ArrowRight' && state.index < filtered.length - 1) {
      state.index++;
      renderShell();
    }
  });

  async function init() {
    const app = $('practiceApp');
    app.innerHTML = '<div class="pr-empty"><p>Зареждане на съдебната практика…</p></div>';
    const tasks = (MANIFEST.practice || []).filter(p => p.file).map(p => loadScriptOnce(p.file).catch(() => null));
    await Promise.all(tasks);
    flattenDecisions();
    parseHash();
    renderShell();
  }

  window.PRACTICE_VIEWER = { getFiltered, buildShareUrl };
  init();
})();
