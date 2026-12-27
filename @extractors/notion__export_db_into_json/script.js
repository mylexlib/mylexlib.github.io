const fs = require('fs');
const path = require('path');
const { Client } = require('@notionhq/client');

// Prefer environment variables; fallback keeps local runs working out of the box.
const NOTION_API_KEY = '';
const DATABASE_ID = process.env.DATABASE_ID || process.argv[2] || '3acae491-ed54-8094-bad6-f48eeff35b83';
const OUTPUT_FILE = path.resolve(process.argv[3] || path.join(__dirname, 'result_data.json'));
const COVERS_DIR = path.resolve(process.env.COVERS_DIR || path.join(__dirname, 'covers'));
const COVERS_URL_BASE = '@context/covers';
const COVER_PROPERTY = 'Files & media';
const DESC_PROPERTY = 'Описание';
const PAGE_SIZE = 100;
const FALLBACK_BG = '#1d3557';
const FALLBACK_FG = '#f1faee';
const COVER_FG = '#1b1b1b';
const DEFAULT_CAT = 'Некатегоризирани';
const INVALID_CHARS = /[<>:"/\\|?*\x00-\x1f]/g;
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/avif': '.avif',
};

if (!NOTION_API_KEY) {
  console.error('Error: set the NOTION_API_KEY environment variable.');
  process.exit(1);
}

const notion = new Client({ auth: NOTION_API_KEY });

// ---------- helpers ----------

function joinRichText(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return '';
  return arr.map((item) => item?.plain_text || '').join('').trim();
}

function getPropertyText(prop) {
  if (!prop) return '';
  switch (prop.type) {
    case 'title': return joinRichText(prop.title);
    case 'rich_text': return joinRichText(prop.rich_text);
    case 'select': return prop.select?.name?.trim() || '';
    case 'multi_select': return (prop.multi_select || []).map((s) => s.name).join(', ').trim();
    case 'status': return prop.status?.name?.trim() || '';
    case 'url': return prop.url || '';
    case 'number': return prop.number != null ? String(prop.number) : '';
    case 'formula': {
      const v = prop.formula?.[prop.formula.type];
      return v != null ? String(v).trim() : '';
    }
    default: return '';
  }
}

function getPageTitle(properties, fallbackId) {
  if (properties['Заглавие']) {
    const t = getPropertyText(properties['Заглавие']);
    if (t) return t;
  }
  for (const prop of Object.values(properties || {})) {
    if (prop?.type === 'title') {
      const t = joinRichText(prop.title);
      if (t) return t;
    }
  }
  return fallbackId;
}

// ---------- data fetching ----------

async function getDataSourceIds(databaseId) {
  const db = await notion.databases.retrieve({ database_id: databaseId });
  if (Array.isArray(db.data_sources) && db.data_sources.length > 0) {
    return db.data_sources.map((ds) => ds.id);
  }
  return [databaseId];
}

async function fetchAllDatabasePages(databaseId) {
  const pages = [];
  for (const dataSourceId of await getDataSourceIds(databaseId)) {
    let cursor;
    do {
      const res = await notion.dataSources.query({
        data_source_id: dataSourceId,
        start_cursor: cursor,
        page_size: PAGE_SIZE,
      });
      pages.push(...res.results);
      cursor = res.has_more ? res.next_cursor : undefined;
    } while (cursor);
  }
  return pages;
}

// ---------- covers ----------

// Returns { name, ext, file } or null if no file is attached or download fails.
async function saveCover(page) {
  const prop = page.properties?.[COVER_PROPERTY];
  const f = prop?.files?.[0];
  if (!f) return null;

  try {
    const url = f.type === 'file' ? f.file?.url : f.external?.url;
    if (!url) return null;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const origName = f.name || path.basename(new URL(url).pathname);
    let ext = path.extname(origName).toLowerCase();
    if (!ext) ext = MIME_TO_EXT[res.headers.get('content-type')?.split(';')[0]] || '';

    const base = path.basename(origName, path.extname(origName)).replace(INVALID_CHARS, '_').trim() || 'cover';
    const file = `${base}-${page.id.slice(0, 8)}${ext}`;

    await fs.promises.mkdir(COVERS_DIR, { recursive: true });
    await fs.promises.writeFile(path.join(COVERS_DIR, file), Buffer.from(await res.arrayBuffer()));

    return { name: base, ext, file };
  } catch (err) {
    console.warn(`Warning: cover download failed for page ${page.id}: ${err.message}`);
    return null;
  }
}

// ---------- extraction (unified catalog schema) ----------

function resolveItemType(properties, author) {
  const explicit = getPropertyText(properties['Тип']).toLowerCase();
  if (explicit === 'book' || explicit.includes('учебник') || explicit.includes('книг')) return 'book';
  if (explicit === 'material' || explicit.includes('материал') || explicit.includes('лекц') || explicit.includes('записк')) return 'material';
  if (!author || author.includes('Паисий') || author.includes('ПУ ')) return 'material';
  return 'book';
}

function normalizeRecord(page, index, cover) {
  const el = page.properties || {};
  const title = getPageTitle(el, page.id);
  const author = getPropertyText(el['Автор / Уни']);
  const desc = getPropertyText(el[DESC_PROPERTY]);
  const category = getPropertyText(el['институт']) || DEFAULT_CAT;
  const rating = el['Оценка']?.number;
  const type = resolveItemType(el, author);

  return {
    id: index,
    pageId: page.id,
    type: type,
    t: title,
    a: author,
    desc: desc,
    category: category,
    r: typeof rating === 'number' ? rating : 4.5,
    fg: cover ? COVER_FG : FALLBACK_FG,
    bg: cover ? `url(${COVERS_URL_BASE}/${cover.file})` : FALLBACK_BG,
    cover: cover || null,
    c: 'P',
    s: 'taken',
    p: 'ar',
    ago: '',
    n: 0,
    lastEdited: page.last_edited_time || '',
  };
}

async function extractRecords(collection) {
  const extracted = [];
  for (let i = 0; i < collection.length; i++) {
    const page = collection[i];
    const cover = await saveCover(page);
    extracted.push(normalizeRecord(page, i + 1, cover));
  }
  return extracted;
}

function writeOutputs(records) {
  const json = JSON.stringify(records, null, 2) + '\n';
  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });

  if (OUTPUT_FILE.toLowerCase().endsWith('.js')) {
    fs.writeFileSync(OUTPUT_FILE, `const BOOKS = ${json.trimEnd()};\n`, 'utf8');
  } else {
    fs.writeFileSync(OUTPUT_FILE, json, 'utf8');
    // Also write a drop-in JS collection next to the JSON file.
    const jsPath = OUTPUT_FILE.replace(/\.json$/i, '') + '.js';
    fs.writeFileSync(jsPath, `const BOOKS = ${json.trimEnd()};\n`, 'utf8');
  }
}

async function main() {
  console.log(`Fetching pages from database ${DATABASE_ID} ...`);
  const collection = await fetchAllDatabasePages(DATABASE_ID);
  console.log(`Found ${collection.length} record(s). Extracting unified catalog ...`);

  const result = await extractRecords(collection);
  writeOutputs(result);
  console.log(`Saved ${result.length} record(s) to ${OUTPUT_FILE}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
