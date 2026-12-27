// =============================================================================
// СПОДЕЛЕН КОНТРОЛЕР ЗА КАТАЛОГА (Учебници и Материали)
// Конфигурира се чрез window.LIBRARY_CONFIG = { mode, fromParam, rowAction }
// =============================================================================
(function () {
  const CFG = window.LIBRARY_CONFIG || { mode: 'books', typeFilter: '', fromParam: '', rowAction: 'panel' };
  const isMaterials = CFG.mode === 'materials';
  const itemNoun = isMaterials ? 'материал' : 'книга';
  const itemPlural = isMaterials ? 'материали' : 'книги';
  const VISIBLE_BOOKS = CFG.typeFilter
    ? BOOKS.filter(b => b.type === CFG.typeFilter)
    : BOOKS;
  document.title = `${isMaterials ? 'Материали' : 'Учебници'} — Правна библиотека`;

  const I = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
  const ICON = {
    menu: I('<path d="M4 7h16M4 12h16M4 17h10"/>'),
    side: I('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>'),
    back: I('<path d="M15 6l-6 6 6 6"/>'),
    fwd: I('<path d="M9 6l6 6-6 6"/>'),
    caret: I('<path d="M6 9l6 6 6-6"/>'),
    search: I('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    doc: I('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M3 7v12a2 2 0 002 2"/>'),
    bell: I('<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"/>'),
    arrL: I('<path d="M20 12H4M10 6l-6 6 6 6"/>'),
    arrR: I('<path d="M4 12h16M14 6l6 6-6 6"/>'),
    sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),
    moon: I('<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>'),
    x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    pin: I('<path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>'),
    listView: I('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    gridView: I('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    sort: I('<path d="M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4"/>')
  };

  const CAT_PALETTE = ['#5b7cf0', '#9b6cf6', '#3bb08f', '#e0607e', '#e0a93b', '#3f7ccc', '#2f9e7a', '#c9843f'];
  const LEGAL_CATS = [...new Set(VISIBLE_BOOKS.map(b => b.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'bg'));
  const catColor = name => CAT_PALETTE[Math.max(0, LEGAL_CATS.indexOf(name)) % CAT_PALETTE.length];
  const catShort = name => (name || 'П').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

  const STATUS_KEY = 'lawlib_reading_status_v1';
  const loadStatuses = () => { try { return JSON.parse(localStorage.getItem(STATUS_KEY) || '{}'); } catch (e) { return {}; } };
  const saveStatuses = map => { try { localStorage.setItem(STATUS_KEY, JSON.stringify(map)); } catch (e) { } };
  const readingStatusMap = loadStatuses();

  const getReaderPos = pageId => {
    try { return pageId ? JSON.parse(localStorage.getItem(`reader_pos_${pageId}`) || 'null') : null; } catch (e) { return null; }
  };
  const getBookStatus = b => {
    const key = b.pageId || String(b.id);
    if (readingStatusMap[key]) return readingStatusMap[key];
    return getReaderPos(b.pageId) ? 'reading' : 'unread';
  };
  const cycleBookStatus = b => {
    const key = b.pageId || String(b.id);
    const cur = getBookStatus(b);
    const next = cur === 'unread' ? 'reading' : cur === 'reading' ? 'done' : 'unread';
    if (next === 'unread') delete readingStatusMap[key];
    else readingStatusMap[key] = next;
    saveStatuses(readingStatusMap);
  };

  const VIEW_KEY = 'lawlib_catalog_view_v1';
  const loadView = () => {
    try {
      const v = localStorage.getItem(VIEW_KEY);
      return v === 'grid' || v === 'list' ? v : 'list';
    } catch (e) { return 'list'; }
  };
  const saveView = v => { try { localStorage.setItem(VIEW_KEY, v); } catch (e) { } };

  const TABS = [['rec', 'Препоръчани'], ['new', 'Последно добавени']];
  const PANEL_EMPTY = `Изберете ${itemNoun} от списъка, за да видите детайлите тук.`;
  const LOAD_STEP = 12;
  const state = { tab: 'rec', q: '', cat: '', dir: 0, limit: LOAD_STEP, view: loadView(), sel: null };

  const $ = id => document.getElementById(id);
  const fmt = r => `${String(r).replace('.', ',')}<span>/5</span>`;

  const cover = b => `<div class="cv" style="background:${b.bg};color:${b.fg};background-size:cover;"></div>`;
  const bookUrl = b => {
    const extra = CFG.fromParam ? `&type=${encodeURIComponent(CFG.fromParam)}` : '';
    return `book.html?pageId=${encodeURIComponent(b.pageId)}&id=${b.id}${extra}`;
  };
  const card = b => `<article class="bk" data-book="${b.id}" tabindex="0" role="link" aria-label="${b.t}"><a class="bk-link" href="${bookUrl(b)}">${cover(b)}<p class="bt">${b.t}</p><p class="ba">${b.a || ''}</p><p class="br">${fmt(b.r)}</p></a></article>`;

  const status = b => {
    const st = getBookStatus(b);
    const pos = getReaderPos(b.pageId);
    const posHint = pos ? `Глава ${pos.chIdx + 1}, тема ${pos.pgIdx + 1}` : 'Кликни за промяна';
    if (st === 'done') return `<button class="st take" data-cycle-status="${b.id}" title="Промени статус">Прочетена<small>Готово</small></button>`;
    if (st === 'reading') return `<button class="st ret" data-cycle-status="${b.id}" title="Промени статус">В процес<small>${posHint}</small></button>`;
    return `<button class="st ret" style="opacity:.75" data-cycle-status="${b.id}" title="Промени статус">Непрочетена<small>Кликни за статус</small></button>`;
  };

  const isFav = b => typeof window.isLawLibFavorite === 'function' && window.isLawLibFavorite(b.pageId);
  const pinBtn = b => {
    const active = isFav(b);
    return `<button type="button" class="fav-pin-btn${active ? ' active' : ''}" data-toggle-fav="${b.id}" title="${active ? 'Премахни от любими' : 'Закачи в любими'}" aria-label="${active ? 'Премахни от любими' : 'Закачи в любими'}" aria-pressed="${active}">${ICON.pin}</button>`;
  };

  const rowHTML = (b, i) => {
    const catName = b.category || 'Право';
    const color = catColor(catName);
    return `<div class="g row${b.id === state.sel ? ' sel' : ''}" data-row="${b.id}" tabindex="0" style="animation-delay:${i * 35}ms">
      <div class="ti">${cover(b)}<div><p>${b.t}</p><b>${b.a || ''}</b></div></div>
      <div class="rt">${fmt(b.r)}</div>
      <div class="cat"><span class="dot" style="background:${color}33;color:${color}">${catShort(catName)}</span>${catName}</div>
      <div class="status-cell">${status(b)}${pinBtn(b)}</div></div>`;
  };

  const gridCardHTML = (b, i) => {
    const catName = b.category || 'Право';
    const color = catColor(catName);
    return `<article class="lib-gcard${b.id === state.sel ? ' sel' : ''}" data-row="${b.id}" tabindex="0" style="animation-delay:${i * 25}ms">
      <div class="lib-gcard-cover">
        ${cover(b)}
        <div class="lib-gcard-pin">${pinBtn(b)}</div>
      </div>
      <div class="lib-gcard-body">
        <p class="bt">${b.t}</p>
        <p class="ba">${b.a || ''}</p>
        <div class="lib-gcard-meta">
          <span class="rt">${fmt(b.r)}</span>
          <span class="cat" title="${catName}"><span class="dot" style="background:${color}33;color:${color}">${catShort(catName)}</span></span>
        </div>
      </div>
    </article>`;
  };

  //     <div class="ctl"><button class="ib" id="prev" aria-label="Предишни">${ICON.arrL}</button><div class="track"><i id="thumb"></i></div><button class="ib" id="next" aria-label="Следващи">${ICON.arrR}</button></div>

  $('lib').innerHTML = `
    <div class="filters">
      <label class="search"><input id="q" placeholder="Търсене по заглавие или автор" autocomplete="off">${ICON.search}</label>
      <div class="sel"><select id="cat"><option value="">Всички категории</option>${LEGAL_CATS.map(c => `<option value="${c}">${c}</option>`).join('')}</select>${ICON.caret}</div>
      <div class="view-switch" role="group" aria-label="Начин на показване">
        <button type="button" class="vs-btn" data-view="list" title="Списък" aria-label="Списък">${ICON.listView}<span>Списък</span></button>
        <button type="button" class="vs-btn" data-view="grid" title="Грид" aria-label="Грид">${ICON.gridView}<span>Грид</span></button>
      </div>
    </div>
    <div class="tabs" id="tabs"></div>
    <div class="car" id="car"></div>
    <div class="tw" id="listWrap"><div class="tbl">
      <div class="g th"><button data-sort>Заглавие ${ICON.sort}</button><span>Оценка</span><span>Категория</span><span>Статус</span></div>
      <div id="rows"></div>
    </div></div>
    <div class="lib-grid" id="gridWrap" style="display:none;"></div>
    <div class="load-more-bar" id="loadMoreBar"></div>`;

  const matches = b => (!state.cat || b.category === state.cat) && (b.t + ' ' + (b.a || '')).toLowerCase().includes(state.q);
  const drawTabs = () => $('tabs').innerHTML = TABS.map(([k, t]) => `<button class="tab${state.tab === k ? ' on' : ''}" data-tab="${k}">${t}</button>`).join('');
  const thumb = () => {
    const c = $('car'), t = $('thumb'), w = c.scrollWidth || 1;
    t.style.width = Math.min(100, c.clientWidth / w * 100) + '%';
    t.style.left = c.scrollLeft / w * 100 + '%';
  };
  const drawCar = () => {
    const list = VISIBLE_BOOKS.filter(matches);
    $('car').innerHTML = (state.tab === 'new' ? [...list].reverse() : list).map(card).join('') || `<p class="empty">Няма намерени ${itemPlural}</p>`;
    $('car').scrollTo({ left: 0 });
    thumb();
  };
  const syncViewSwitch = () => {
    document.querySelectorAll('[data-view]').forEach(btn => {
      const on = btn.dataset.view === state.view;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  };

  const loadMoreHTML = (shown, total) => {
    if (!total) return '';
    const remaining = Math.max(0, total - shown);
    return `
      <span class="lm-info">Показани <b>${shown}</b> от <b>${total}</b></span>
      ${remaining > 0
        ? `<button type="button" class="lm-btn" data-load-more>Зареди още (${remaining})</button>`
        : `<span class="lm-done">Всички записи са показани</span>`}`;
  };

  const drawItems = () => {
    const list = VISIBLE_BOOKS.filter(matches).sort((a, b) => state.dir * a.t.localeCompare(b.t) || a.id - b.id);
    const slice = list.slice(0, state.limit);
    const isGrid = state.view === 'grid';

    syncViewSwitch();
    $('listWrap').style.display = isGrid ? 'none' : '';
    $('gridWrap').style.display = isGrid ? '' : 'none';

    if (isGrid) {
      $('gridWrap').innerHTML = slice.map(gridCardHTML).join('') || `<p class="empty">Няма намерени ${itemPlural}</p>`;
    } else {
      $('rows').innerHTML = slice.map(rowHTML).join('') || `<p class="empty">Няма намерени ${itemPlural}</p>`;
    }
    $('loadMoreBar').innerHTML = loadMoreHTML(slice.length, list.length);
  };

  const drawRows = drawItems;

  // drawTabs();
  // drawCar();
  drawItems();

  const kv = (k, v) => `<div class="kv"><span>${k}</span><span>${v}</span></div>`;
  const panelHTML = b => {
    const catName = b.category || 'Право';
    const color = catColor(catName);
    return `
      <div class="phead"><span>Детайли</span><button class="ib" data-close aria-label="Затвори">${ICON.x}</button></div>
      <div class="pcover">${cover(b)}</div>
      <h2 class="ptitle">${b.t}</h2><p class="pauthor">${b.a || ''}</p>
      <div class="pmeta"><span class="rt">${fmt(b.r)}</span><span class="cat"><span class="dot" style="background:${color}33;color:${color}">${catShort(catName)}</span>${catName}</span></div>
      <div class="pactions">
        <a class="read-btn" href="${bookUrl(b)}">Отвори за четене</a>
        <button type="button" class="fav-pin-panel-btn${isFav(b) ? ' active' : ''}" data-toggle-fav="${b.id}">
          ${ICON.pin}<span>${isFav(b) ? 'Закачено в любими' : 'Закачи в любими'}</span>
        </button>
      </div>
      <div class="sec"><div class="head">Статус</div>${status(b)}</div>
      <div class="sec"><div class="head">Описание</div><p class="pdesc">${b.desc || `Учебен материал по ${catName}.`}</p></div>
      <div class="sec"><div class="head">Информация</div>
        ${kv('Категория', catName)}${kv('Език', 'Български')}${kv('Page ID', b.pageId ? b.pageId.slice(0, 8) + '…' : '—')}</div>`;
  };

  const drawPanel = () => {
    if (CFG.rowAction !== 'panel') return;
    const b = VISIBLE_BOOKS.find(x => x.id === state.sel);
    $('right').innerHTML = `<div class="rin">${b ? panelHTML(b) : `<div class="phead"><span>Детайли</span><button class="ib" data-close aria-label="Затвори">${ICON.x}</button></div><div class="pempty">${ICON.doc}<p>${PANEL_EMPTY}</p></div>`}</div>`;
  };
  drawPanel();

  const THEME_KEY = 'theme';
  const body = $('body');
  const setTheme = (t, save) => {
    if (typeof window.syncAppTheme === 'function') window.syncAppTheme(t, save);
    else {
      document.documentElement.dataset.theme = t;
      $('themeBtn').innerHTML = t === 'dark' ? ICON.sun : ICON.moon;
      if (save) try { localStorage.setItem(THEME_KEY, t); } catch (e) { }
    }
  };
  setTheme(document.documentElement.dataset.theme || 'dark');

  const wide = () => matchMedia('(min-width:1181px)').matches;
  const setPanel = open => wide() ? body.classList.toggle('no-r', !open) : body.classList.toggle('show-r', open);
  const find = id => VISIBLE_BOOKS.find(b => b.id === +id);

  const handleRowActivate = id => {
    const b = find(id);
    if (!b) return;
    if (CFG.rowAction === 'open') {
      location.href = bookUrl(b);
      return;
    }
    state.sel = id;
    drawPanel();
    setPanel(true);
    document.querySelectorAll('[data-row]').forEach(r => r.classList.toggle('sel', +r.dataset.row === id));
  };

  document.addEventListener('click', e => {
    const t = e.target, hit = s => t.closest(s);
    const act = hit('[data-act]')?.dataset.act;
    if (act === 'left') matchMedia('(max-width:760px)').matches ? body.classList.toggle('show-l') : body.classList.toggle('no-l');
    else if (body.classList.contains('show-l') && !hit('.left')) body.classList.remove('show-l');
    if (act === 'theme') setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
    if (act === 'right') wide() ? body.classList.toggle('no-r') : body.classList.toggle('show-r');
    if (hit('[data-close]')) setPanel(false);
    if (hit('[data-row]') && !hit('button, a')) handleRowActivate(+hit('[data-row]').dataset.row);
    if (hit('[data-view]')) {
      const next = hit('[data-view]').dataset.view;
      if (next !== state.view) {
        state.view = next;
        saveView(next);
        drawItems();
      }
    }
    if (hit('[data-tab]')) { state.tab = hit('[data-tab]').dataset.tab; drawTabs(); drawCar(); }
    if (hit('[data-sort]')) { state.dir = state.dir === 1 ? -1 : 1; state.limit = LOAD_STEP; drawItems(); }
    if (hit('[data-load-more]')) { state.limit += LOAD_STEP; drawItems(); }
    if (hit('#prev')) $('car').scrollBy({ left: -$('car').clientWidth * .8, behavior: 'smooth' });
    if (hit('#next')) $('car').scrollBy({ left: $('car').clientWidth * .8, behavior: 'smooth' });
    if (hit('[data-cycle-status]')) {
      const b = find(hit('[data-cycle-status]').dataset.cycleStatus);
      if (b) { cycleBookStatus(b); drawRows(); drawPanel(); }
    }
    if (hit('[data-toggle-fav]')) {
      const b = find(hit('[data-toggle-fav]').dataset.toggleFav);
      if (b && typeof window.toggleLawLibFavorite === 'function') {
        window.toggleLawLibFavorite({ pageId: b.pageId, id: b.id, t: b.t, type: b.type, href: bookUrl(b) });
        drawRows();
        drawPanel();
      }
    }
  });

  document.addEventListener('lawlib:favorites-changed', () => {
    drawRows();
    drawPanel();
  });

  $('lib').addEventListener('keydown', e => {
    const r = e.target.closest('[data-row]');
    if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleRowActivate(+r.dataset.row);
    }
  });

  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      setPanel(false);
      body.classList.remove('show-l');
    }
  });

  $('car').addEventListener('scroll', thumb, { passive: true });
  addEventListener('resize', thumb);

  $('q').addEventListener('input', e => {
    state.q = e.target.value.trim().toLowerCase();
    state.limit = LOAD_STEP;
    drawCar();
    drawItems();
  });

  $('cat').addEventListener('change', e => {
    state.cat = e.target.value;
    state.limit = LOAD_STEP;
    drawCar();
    drawItems();
  });
})();
