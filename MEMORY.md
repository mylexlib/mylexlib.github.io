# LawLibUi — Архитектура, особености и бележки

> Цялото съдържание за визуализация на данни се намира в единната папка `@context/` (`books/`, `lectures/`, `laws/`, `cases/`, `covers/`).

---

## 1. Обща концепция и модули

Приложението представлява статичен уеб портал (HTML/CSS/Vanilla JS, без bundler) за работа с правна литература, нормативна уредба, съдебна практика и казуси под общ визуален интерфейс на български език:

1. **Материали и Учебници (`index.html`)** — обединени в една страница с GET филтър:
   - `index.html?type=materials` — записки, лекции и учебни материали (`type === "material"`, 18 записа).
   - `index.html?type=books` — каталог с правни учебници (`type === "book"`, 36 записа, с детайлен панел вдясно).
   - Използва единния каталог `script/index_collection.js` (54 записа; старият `book_collection.js` и `books.html` са премахнати).
2. **Четец (`book.html`)** — четене на учебници и лекции от `@context/books/{pageId}/` или `@context/lectures/{pageId}/` (`script/reader_app.js` + `script/law_bridge.js`).
3. **Нормативна уредба (`laws.html`)** — интегрираният модул `lex-flex/` за работа със закони (в `@context/laws/`), съдебна практика, любими норми, лични бележки и казуси.
4. **Съдебна практика (`practice.html`)** — модул за визуализация и рефериране на тълкувателни решения и актове на **КС**, **ВКС** и **ВАС** (`script/practice_app.js` + `style/practice.css`).
5. **Казуси (`cases.html`)** — начален модул под „Съдебна практика“ в страничната лента (в разработка; предвидена папка: `@context/cases/`).

### Стартиране
Тъй като четецът (`book.html`) зарежда `meta.json` и `.md` файловете чрез `fetch()`, приложението трябва да се отваря през локален или отдалечен HTTP сървър (напр. `python -m http.server 8080`, `npx serve -l 8080` или VS Code Live Server). При липса на HTTP достъп `reader_app.js` поддържа и резервно зареждане през `@context/books/{pageId}/bundle.js` (`window.registerBookContent`).

---

## 2. Споделена обвивка, тема и „Закачени“ (`script/app_shell.js`)

- **`window.LAWLIB_CONFIG`** описва централно модулите (`materials`, `books`, `laws`, `practice`, `cases`) с техните `id`, `label`, `href`, `icon`, `description`.
- **`initAppShell(activeModuleId)`** рендира `#nav` и `#pinned` в лявата странична лента на `index.html`, `laws.html`, `practice.html` и `cases.html` и маркира активния модул.
- **Секция „Закачени“ (любими учебници и материали):**
  - Съхранява се в `localStorage` под ключ `lawlib_favorites_v1` (достъпна на всички страници без зареждане на целия каталог).
  - API: `getLawLibFavorites()`, `isLawLibFavorite(pageId)`, `toggleLawLibFavorite(item)`, `renderPinnedSidebar()` и събитието `lawlib:favorites-changed`.
  - Закачане/премахване работи от таблицата, детайлния панел (`script/library_app.js`), горната лента на четеца (`book.html`) и с бутона `×` при hover в `#pinned`.
- **`syncAppTheme(theme, save)`** синхронизира светлата/тъмната тема (`data-theme="light" | "dark"`) между всички модули чрез `localStorage` ключовете `theme` и `krb_pro_theme_v1`.
- **Ширина на страничната лента:** `.body` използва `grid-template-columns: 300px 1fr 475px;` (`.body.no-r`: `300px 1fr 0;`, `@media (max-width: 1180px)`: `300px 1fr 0;`), а `.left` е с `width: 100%` (без инлайн `width`), така че не припокрива съдържанието и се свива чисто при `.body.no-l` и на мобилни екрани.

---

## 3. Структура на `@context/`

- **`@context/books/{pageId}/`** — учебници (всеки в папка с UUID). Съдържа `meta.json` на ниво книга, `bundle.js` (за офлайн `file://` зареждане) и подпапки за главите (с техен `meta.json` и `.md` файлове).
  - Текущо наличен: `3acae491-ed54-8084-b9dc-fcd9e041e2f0` (11 глави, 67 теми, 161 830 думи, генериран `bundle.js`).
- **`@context/lectures/`** — предвидена за лични записки и лекции (същата структура като `books/`, засега празна с `.gitkeep`).
- **`@context/laws/`** — законодателна уредба и практика, преместени от `lex-flex/`:
  - `pp/` (7 закона), `np/` (3 закона), `gp/` (6 закона).
  - `практика/`: `кс.js` (140 тълкувателни решения), `вкс.js` (шаблон), `вас.js` (шаблон).
- **`@context/cases/`** — предвидена за казусите (засега празна с `.gitkeep`).
- **`@context/covers/`** — корици на учебниците и материалите (реферирани като `url(@context/covers/...)` в `script/index_collection.js`).

---

## 4. Каталог и четец (`script/library_app.js`, `book.html`, `script/reader_app.js`)

### Споделен каталог (`script/library_app.js`)
- Управлява `index.html` чрез `window.LIBRARY_CONFIG = { mode, typeFilter, fromParam, rowAction }`.
- Филтрира `BOOKS` до `VISIBLE_BOOKS` според `typeFilter` (`"book"` или `"material"`), така че категориите (`LEGAL_CATS`), търсенето, табовете, каруселът, таблицата и страницирането отразяват само активния филтър.
- Поддържа постоянен статус на четене в `localStorage` (`lawlib_reading_status_v1`: Непрочетена → В процес → Прочетена, синхронизиран с `reader_pos_{pageId}`) и бутони за закачане в любими.

### Експорт от Notion (`@extractors/`)
- **`@extractors/notion__export_db_into_json/script.js`**: експортира унифициран каталог (`result_data.json` и `result_data.js` като `const BOOKS = [...]`) с пълна схема (`id`, `pageId`, `type`, `t`, `a`, `desc`, `category`, `r`, `fg`, `bg`, `cover`, `c`, `s`, `p`, `ago`, `n`, `lastEdited`), корици с `COVERS_URL_BASE = '@context/covers'` и автоматично определяне на `type` (`book`/`material`).
- **`@extractors/notion__export_database_into_txt/script.js`**: експортира глави/теми в Markdown, унифицирани `meta.json` файлове (с `pageId`, `databaseId`, `generatedAt`, `words` на ниво глава и тема, `id` и `lastEdited`) и автоматичен офлайн `bundle.js`. CLI аргумент: `node script.js [outputDir] [databaseId]`.

### Навигация и четене (`book.html`)
- `reader_app.js` проверява `@context/lectures/{pageId}` и `@context/books/{pageId}` (с приоритет според `?type=materials` / `?from=index` или `?type=books`) както за `fetch()`, така и за `bundle.js`.
- Бутонът „Обратно“ връща към съответния филтър (`index.html?type=materials` или `index.html?type=books`).
- Поддържа дърво от глави и теми, филтър `#tocFilter`, собствен Markdown парсер, навигация с `ArrowLeft` / `ArrowRight`, запазване на прогреса в `localStorage` (`reader_pos_{pageId}`), бутон с пинче `#favBookBtn` в горната лента и дясна лента `#outlinePanel`.

---

## 5. Модул за закони и връзка с книгите (`lex-flex/`, `laws.html`, `script/law_bridge.js`)

- **`lex-flex/manifest.js`** дефинира `window.LEGAL_MANIFEST`:
  - `categories`: `pp`, `np`, `gp`.
  - `laws`: 16 закона (пътища спрямо `LEX_BASE_PATH`).
  - `courts`: `КС`, `ВКС`, `ВАС`.
  - `practice`: `ks-krb` (`практика/кс.js`), `vks-general` (`практика/вкс.js`, `lawId: null`), `vas-general` (`практика/вас.js`, `lawId: null`).
- **Пътища:**
  - В `laws.html`: `window.LEX_BASE_PATH = '@context/laws/';`.
  - В самостоятелния `lex-flex/index.html`: `window.LEX_BASE_PATH = '../@context/laws/';`.
  - В `script/law_bridge.js`: `const LEX_BASE = '@context/laws/';`.
  - В `lex-flex/sw.js`: precache пътищата сочат към `../@context/laws/...`.
- **CSS изолация:** Цялото съдържание на `lex-flex/style.css` е обвито в `@layer lexflex { ... }`, така че не-слоевите правила в `style/styles.css` и `style/laws_theme.css` винаги имат приоритет без конфликти с глобални селектори (`*`, `body`, `header`, `.btn`, модали).
- **Deep links към конкретен член:**
  - `reader_app.js` отваря бутона **„Отвори в Нормативна уредба →“** в **нов таб** (`target="_blank" rel="noopener noreferrer"`) с пълен `art.id` (`laws.html#law=...&art=art-...`).
  - `window.jumpToArticle()` в `lex-flex/scripts/ui-stage.js` нормализира ID-то и работи както с `art=art-292`, така и с `art=292`.

---

## 6. Модул за съдебна практика (`practice.html`, `script/practice_app.js`, `style/practice.css`)

- Зарежда динамично всички записи от `LEGAL_MANIFEST.practice` чрез `@context/laws/`.
- Визуализира решенията по модела на `laws.html`: **Една карта** (`‹` / `›`, клавиши `←` / `→`) или **Списък**.
- Табове по съд (**Всички**, **КС**, **ВКС**, **ВАС**) с брой решения, търсене, филтри по вид (`Тълкувателно решение` / `Решение`), година и статус.
- Поддържа копиране на цитат, копиране на директен линк (`practice.html#court=КС&case=...&id=...`) и препратка към свързаната норма в `laws.html`.

---

## 7. Оставащи задачи и технически дълг

1. **Непълно съдържание в `@context/books/` и `@context/lectures/`**
   - В `@context/books/` към момента има експортирано съдържание само за един `pageId` (`3acae491-ed54-8084-b9dc-fcd9e041e2f0`); останалите записи в `script/index_collection.js` очакват експорт.
   - В `@context/lectures/` и `@context/cases/` все още няма данни.

2. **Съдебна практика на ВКС и ВАС**
   - Файловете `@context/laws/практика/вкс.js` и `@context/laws/практика/вас.js` са празни шаблони и очакват попълване с решения.

3. **Модул „Казуси“ (`cases.html`)**
   - Налична е начална страница; предстои разработка на функционалността и структурата на данните в `@context/cases/`.

4. **Сигурност на екстракторите**
   - В `@extractors/*/script.js` има fallback с директно записан `NOTION_API_KEY`; препоръчително е токенът да се завърти (rotate) в Notion и да се подава само чрез environment променлива.

5. **~~Глобален обхват на `lex-flex/style.css`~~ (Решено)**
   - Изолиран в `@layer lexflex`, а припокриването на страничната лента в `laws.html` е отстранено чрез синхронизиране на `.body` колоната на `300px`.
