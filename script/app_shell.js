// =============================================================================
// ЦЕНТРАЛНА КОНФИГУРАЦИЯ И ОБЩ ИНТЕРФЕЙС НА ПРИЛОЖЕНИЕТО
// Всички модули (Лекции/Материали, Учебници, Нормативна уредба) се описват
// тук, за да споделят консистентна навигация, тема и странична лента.
// =============================================================================
(function () {
  const I = p => `<svg viewBox="0 0 24 24">${p}</svg>`;

  const SHELL_ICONS = {
    materials: I('<path d="M12 5v14M5 12h14"></path>'),
    books: I('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>'),
    laws: I('<path d="M12 3v18"></path><path d="M5 7h14"></path><path d="M3 14l2-7 2 7a2 2 0 0 1-4 0z"></path><path d="M17 14l2-7 2 7a2 2 0 0 1-4 0z"></path><path d="M8 21h8"></path>'),
    practice: I('<path d="M14 4l6 6-4 4-6-6 4-4z"></path><path d="M11 7L4 14l6 6 7-7"></path><path d="M3 21h18"></path>'),
    cases: I('<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>'),
    pin: I('<path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path>'),
    x: I('<path d="M6 6l12 12M18 6L6 18"></path>'),
    caret: I('<path d="M6 9l6 6 6-6"></path>'),
    sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),
    moon: I('<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>')
  };

  window.LAWLIB_CONFIG = {
    appTitle: 'Правна Библиотека',
    modules: [
      { id: 'materials', label: 'Материали', href: 'index.html?type=materials', icon: 'materials', description: 'Записки и лекции' },
      { id: 'books', label: 'Учебници', href: 'index.html?type=books', icon: 'books', description: 'Правни учебници' },
      { id: 'laws', label: 'Нормативна уредба', href: 'laws.html', icon: 'laws', description: 'Закони, практика и казуси' },
      { id: 'practice', label: 'Съдебна практика', href: 'practice.html', icon: 'practice', description: 'Тълкувателни решения и практика на КС, ВКС и ВАС' },
      { id: 'cases', label: 'Казуси', href: 'cases.html', icon: 'cases', description: 'Правни казуси (в разработка)' }
    ],
    pinned: [
      { id: 'pin-books', label: 'Библиотека учебници', href: 'index.html?type=books' },
      { id: 'pin-krb', label: 'КРБ & Практика на КС', href: 'laws.html#law=krb' },
      { id: 'pin-gpk', label: 'Граждански процес (ГПК)', href: 'laws.html#law=gpk' },
      { id: 'pin-zzd', label: 'Закон за задълженията (ЗЗД)', href: 'laws.html#law=zzd' }
    ]
  };

  window.syncAppTheme = function (theme, save) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    const btn = document.getElementById('themeBtn');
    if (btn) {
      btn.innerHTML = t === 'dark' ? SHELL_ICONS.sun : SHELL_ICONS.moon;
      btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
    if (save) {
      try {
        localStorage.setItem('theme', t);
        localStorage.setItem('krb_pro_theme_v1', t);
      } catch (e) {}
    }
    if (typeof state === 'object' && state && 'theme' in state) {
      state.theme = t;
    }
  };

  const FAV_KEY = 'lawlib_favorites_v1';
  const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function loadFavorites() {
    try {
      const raw = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  function saveFavorites(list) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  window.getLawLibFavorites = loadFavorites;

  window.isLawLibFavorite = function (pageId) {
    if (!pageId) return false;
    return loadFavorites().some(item => item.pageId === pageId);
  };

  window.toggleLawLibFavorite = function (item) {
    if (!item || !item.pageId) return false;
    const list = loadFavorites();
    const idx = list.findIndex(x => x.pageId === item.pageId);
    let added = false;
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.unshift({
        pageId: item.pageId,
        id: item.id ?? '',
        t: item.t || 'Без заглавие',
        type: item.type || 'book',
        href: item.href || `book.html?pageId=${encodeURIComponent(item.pageId)}&type=${item.type === 'material' ? 'materials' : 'books'}`
      });
      added = true;
    }
    saveFavorites(list);
    window.renderPinnedSidebar();
    return added;
  };

  window.renderPinnedSidebar = function () {
    const pinnedEl = document.getElementById('pinned');
    if (!pinnedEl) return;
    const favs = loadFavorites();
    const params = new URLSearchParams(location.search);
    const activePageId = params.get('pageId') || '';

    const itemsHtml = favs.length
      ? favs.map(item => {
          const isOn = activePageId && activePageId === item.pageId;
          return `<div class="pin-item${isOn ? ' on' : ''}">
            <a class="nav pin" href="${escHtml(item.href)}" title="${escHtml(item.t)}">${SHELL_ICONS.pin}<span class="pin-title">${escHtml(item.t)}</span></a>
            <button type="button" class="pin-unpin" data-unpin="${escHtml(item.pageId)}" title="Премахни от любими" aria-label="Премахни от любими">${SHELL_ICONS.x}</button>
          </div>`;
        }).join('')
      : `<p class="pin-empty">Няма закачени любими учебници или материали.</p>`;

    pinnedEl.innerHTML = `<div class="label">${SHELL_ICONS.pin} Закачени</div>${itemsHtml}`;
  };

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-unpin]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const pid = btn.dataset.unpin;
    const list = loadFavorites().filter(x => x.pageId !== pid);
    saveFavorites(list);
    window.renderPinnedSidebar();
    document.dispatchEvent(new CustomEvent('lawlib:favorites-changed', { detail: { pageId: pid } }));
  });

  window.initAppShell = function (activeModuleId) {
    const cfg = window.LAWLIB_CONFIG;
    const navEl = document.getElementById('nav');

    if (navEl) {
      navEl.innerHTML = cfg.modules.map(m => {
        const active = m.id === activeModuleId ? ' on' : '';
        return `<a class="nav${active}" data-nav="${m.id}" href="${m.href}" title="${m.description || m.label}">${SHELL_ICONS[m.icon] || ''}${m.label}</a>`;
      }).join('');
    }

    window.renderPinnedSidebar();

    const currentTheme = document.documentElement.dataset.theme || 'dark';
    window.syncAppTheme(currentTheme, false);
  };
})();
