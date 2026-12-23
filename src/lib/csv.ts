import Papa from 'papaparse';
import type { StoreKey } from '../types';

export interface UploadRow {
  row: number;
  date: string;
  product: string;
  qty: number;
  price: number;
  cost: number;
  stock: number;
  category: string;
}

export type IssueField = 'date' | 'product' | 'qty' | 'price' | 'cost' | 'stock';
export type IssueCode = 'missingValue' | 'badDate' | 'badNumber' | 'negative';

export interface RowIssue {
  row: number;
  field: IssueField;
  code: IssueCode;
}

export interface ParseResult {
  rows: UploadRow[];
  issues: RowIssue[];
  /** Data rows found in the file, valid or not. */
  total: number;
  /** Columns that are absent. Analysis is blocked while this is not empty. */
  missing: string[];
  /** Number of different dates with at least one valid row. */
  days: number;
  /** Another business type that matches the product mix better, if any. */
  hint: StoreKey | null;
}

export const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 50000;
/** Below this many days the forecast is not useful. */
export const MIN_HISTORY_DAYS = 14;
/** Below this many days we warn that the forecast can be weak. */
export const WARN_HISTORY_DAYS = 30;

type Canonical = 'date' | 'product' | 'qty' | 'price' | 'cost' | 'stock' | 'category';

const COLUMNS: Canonical[] = ['date', 'product', 'qty', 'price', 'cost', 'stock', 'category'];

// All templates use these columns. A few common names are accepted too.
const ALIASES: Record<Canonical, string[]> = {
  date: ['date'],
  product: ['product', 'product_name', 'item'],
  qty: ['qty', 'quantity', 'sold'],
  price: ['price', 'unit_price'],
  cost: ['cost'],
  stock: ['stock', 'closing_stock'],
  category: ['category'],
};

// A product mix that has no word of the selected type but two words of another
// type is probably a file for that type. This is only a nudge, never an error.
const HINTS: Record<StoreKey, string[]> = {
  supershop: ['rice', 'oil', 'milk', 'egg', 'snack'],
  'online-seller': ['lipstick', 'kurti', 'jeans', 'cable', 'earbud'],
  'small-store': ['singara', 'paracetamol', 'stationery', 'pharmacy'],
  clothing: ['panjabi', 'saree', 'kurti', 'shirt', 'sweater', 'hijab'],
};

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

function normalizeDate(value: string): string | null {
  const v = value.trim();
  let iso: string | null = null;
  if (ISO_RE.test(v)) {
    iso = v;
  } else {
    const m = DMY_RE.exec(v);
    if (!m) return null;
    iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  const d = new Date(iso + 'T00:00:00Z');
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

/** Number, 'bad' when it is not a number, or null when the cell is empty. */
function toNumber(raw: string): number | 'bad' | null {
  if (!raw) return null;
  const n = Number(raw.replace(/[,\s৳$]/g, ''));
  return Number.isFinite(n) ? n : 'bad';
}

function hintFor(rows: UploadRow[], selected: StoreKey): StoreKey | null {
  const text = rows.map((r) => `${r.product} ${r.category}`).join(' ').toLowerCase();
  const scores = (Object.keys(HINTS) as StoreKey[]).map((key) => ({
    key,
    hits: HINTS[key].filter((word) => text.includes(word)).length,
  }));
  const best = scores.reduce((a, b) => (b.hits > a.hits ? b : a));
  return best.key !== selected && best.hits >= 2 ? best.key : null;
}

/** One parser for all three templates. Reads UTF-8 with or without a BOM. */
export function parseCsv(text: string, selected: StoreKey = 'supershop'): ParseResult {
  const result: ParseResult = { rows: [], issues: [], total: 0, missing: [], days: 0, hint: null };
  const clean = text.replace(/^\uFEFF/, '').trim();
  if (!clean) return result;

  const table = Papa.parse<string[]>(clean, { skipEmptyLines: 'greedy' }).data.filter((row) => Array.isArray(row));
  const head = (table[0] ?? []).map((h) => String(h ?? '').trim().toLowerCase());
  const col = {} as Record<Canonical, number>;
  for (const key of COLUMNS) {
    const idx = head.findIndex((h) => ALIASES[key].includes(h));
    if (idx >= 0) col[key] = idx;
  }
  result.missing = COLUMNS.filter((key) => col[key] === undefined);
  if (result.missing.length) return result;

  const data = table.slice(1, MAX_ROWS + 1);
  result.total = data.length;

  data.forEach((cells, i) => {
    const rowNo = i + 2; // line 1 is the header
    const value = (key: Canonical) => String(cells[col[key]] ?? '').trim();
    const issue = (field: IssueField, code: IssueCode) => result.issues.push({ row: rowNo, field, code });
    if (!cells.some((c) => String(c ?? '').trim())) return;

    const product = value('product');
    if (!product) return issue('product', 'missingValue');

    const dateRaw = value('date');
    const date = normalizeDate(dateRaw);
    if (!date) return issue('date', dateRaw ? 'badDate' : 'missingValue');

    const read = (field: 'qty' | 'price' | 'cost' | 'stock'): number | null => {
      const n = toNumber(value(field));
      if (n === null) {
        issue(field, 'missingValue');
        return null;
      }
      if (n === 'bad') {
        issue(field, 'badNumber');
        return null;
      }
      if (n < 0) {
        issue(field, 'negative');
        return null;
      }
      return n;
    };

    const qty = read('qty');
    const price = read('price');
    const cost = read('cost');
    const stock = read('stock');
    if (qty === null || price === null || cost === null || stock === null) return;

    result.rows.push({ row: rowNo, date, product, qty, price, cost, stock, category: value('category') });
  });

  result.days = new Set(result.rows.map((r) => r.date)).size;
  result.hint = hintFor(result.rows, selected);
  return result;
}

const SAMPLE_FILES: Record<StoreKey, string> = {
  supershop: '/samples/demandiq-supershop.csv',
  'online-seller': '/samples/demandiq-online-seller.csv',
  'small-store': '/samples/demandiq-small-store.csv',
  clothing: '/samples/demandiq-clothing.csv',
};

export function sampleUrl(storeType: StoreKey): string {
  return SAMPLE_FILES[storeType] ?? SAMPLE_FILES.supershop;
}

export function downloadSampleCsv(storeType: StoreKey): void {
  const a = document.createElement('a');
  a.href = sampleUrl(storeType);
  a.download = `demandiq-${storeType}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
