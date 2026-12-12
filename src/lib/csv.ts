import Papa from 'papaparse';

export interface UploadRow {
  row: number;
  date: string;
  product: string;
  qty: number;
  price?: number;
  cost?: number;
  stock?: number;
  category?: string;
}

export interface RowError {
  row: number;
  field: 'date' | 'product' | 'qty' | 'price' | 'cost' | 'stock';
}

export interface ParseResult {
  rows: UploadRow[];
  errors: RowError[];
  total: number;
}

export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_ROWS = 50000;
export const MIN_HISTORY_DAYS = 56;

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const DMY_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export function normalizeDate(value: string): string | null {
  const v = value.trim();
  if (ISO_RE.test(v)) {
    const d = new Date(v + 'T00:00:00Z');
    return Number.isNaN(d.getTime()) ? null : v;
  }
  const m = DMY_RE.exec(v);
  if (m) {
    const [, dd, mm, yyyy] = m;
    const iso = `${yyyy}-${mm}-${dd}`;
    const d = new Date(iso + 'T00:00:00Z');
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10) === iso ? iso : null;
  }
  return null;
}

const num = (v: string | undefined): number | undefined => {
  if (v === undefined || v.trim() === '') return undefined;
  const n = Number(v.trim());
  return Number.isFinite(n) && n >= 0 ? n : Number.NaN;
};

export function parseCsv(text: string): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const rows: UploadRow[] = [];
  const errors: RowError[] = [];
  const data = parsed.data.slice(0, MAX_ROWS);

  data.forEach((raw, i) => {
    const rowNo = i + 2; // header is row 1
    const date = normalizeDate(raw.date ?? '');
    if (!date) {
      errors.push({ row: rowNo, field: 'date' });
      return;
    }
    const product = (raw.product ?? '').trim();
    if (!product || product.length > 120) {
      errors.push({ row: rowNo, field: 'product' });
      return;
    }
    const qtyRaw = (raw.qty ?? '').trim();
    const qty = Number(qtyRaw);
    if (qtyRaw === '' || !Number.isInteger(qty) || qty < 0) {
      errors.push({ row: rowNo, field: 'qty' });
      return;
    }
    const price = num(raw.price);
    const cost = num(raw.cost);
    const stock = raw.stock !== undefined && raw.stock.trim() !== '' ? Number(raw.stock) : undefined;
    if (price !== undefined && Number.isNaN(price)) {
      errors.push({ row: rowNo, field: 'price' });
      return;
    }
    if (cost !== undefined && Number.isNaN(cost)) {
      errors.push({ row: rowNo, field: 'cost' });
      return;
    }
    if (stock !== undefined && (!Number.isFinite(stock) || stock < 0)) {
      errors.push({ row: rowNo, field: 'stock' });
      return;
    }
    rows.push({
      row: rowNo,
      date,
      product,
      qty,
      price,
      cost,
      stock,
      category: (raw.category ?? '').trim() || 'সাধারণ',
    });
  });

  return { rows, errors, total: data.length };
}

export const SAMPLE_CSV = `date,product,qty,price,cost,stock,category
2026-11-01,চিনি,18,120,100,40,মুদি
2026-11-02,চিনি,14,120,100,26,মুদি
2026-11-01,সয়াবিন তেল,9,185,170,60,তেল
2026-11-02,সয়াবিন তেল,11,185,170,49,তেল
2026-11-01,মসুর ডাল,7,140,118,70,মুদি
2026-11-02,মসুর ডাল,9,140,118,61,মুদি
2026-11-01,ডিম,24,150,130,30,দুধ ও ডিম
2026-11-02,ডিম,26,150,130,4,দুধ ও ডিম
2026-11-01,বিস্কুট,21,60,48,80,স্ন্যাকস
2026-11-02,বিস্কুট,25,60,48,55,স্ন্যাকস
`;

export function downloadSampleCsv(): void {
  const blob = new Blob([`\uFEFF${SAMPLE_CSV}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'demandiq-sample.csv';
  a.click();
  URL.revokeObjectURL(url);
}
