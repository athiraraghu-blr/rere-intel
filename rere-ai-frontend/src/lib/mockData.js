import { ApiError } from '../api/errors.js';
import { lastMonths, currentMonthKey } from './dates.js';

/**
 * Sample data used when VITE_USE_MOCKS=true, so the UI can be reviewed
 * without a running backend. Shapes mirror the real API contract.
 */

const CATEGORY_DEFS = [
  { category: 'SIZE_FIT', label: 'Size or fit' },
  { category: 'DAMAGED', label: 'Arrived damaged' },
  { category: 'NOT_AS_DESCRIBED', label: 'Not as described' },
  { category: 'WRONG_ITEM', label: 'Wrong item sent' },
  { category: 'QUALITY', label: 'Quality below expectation' },
  { category: 'LATE', label: 'Arrived too late' },
  { category: 'OTHER', label: 'Other' },
];

const PRODUCTS = [
  { product_id: 'P-1001', product_name: 'Canvas Tote Bag', sku: 'TOTE-BLU' },
  { product_id: 'P-1002', product_name: 'Stainless Steel Bottle', sku: 'BTL-750' },
  { product_id: 'P-1003', product_name: 'Wireless Earbuds', sku: 'EAR-BLK' },
  { product_id: 'P-1004', product_name: 'Linen Shirt', sku: 'SHRT-LIN-M' },
  { product_id: 'P-1005', product_name: 'Yoga Mat', sku: 'MAT-GRN' },
  { product_id: 'P-1006', product_name: 'Ceramic Mug Set', sku: 'MUG-SET4' },
  { product_id: 'P-1007', product_name: 'Desk Lamp', sku: 'LMP-WHT' },
  { product_id: 'P-1008', product_name: 'Wool Blanket', sku: 'BLK-GRY' },
];

const REASONS = [
  { category: 'SIZE_FIT', reason: 'Size too small', raw: 'Runs smaller than the size chart, ordered my usual size' },
  { category: 'SIZE_FIT', reason: 'Size too large', raw: 'Much bigger than expected, sized down and still loose' },
  { category: 'DAMAGED', reason: 'Arrived damaged', raw: 'Box was crushed and the product was dented on arrival' },
  { category: 'DAMAGED', reason: 'Broken in transit', raw: 'Item arrived broken into pieces, packaging was torn' },
  { category: 'NOT_AS_DESCRIBED', reason: 'Color differs from photos', raw: 'Color looks different on screen than in the listing photos' },
  { category: 'NOT_AS_DESCRIBED', reason: 'Material feels cheap', raw: 'Fabric feels much thinner than described in the listing' },
  { category: 'WRONG_ITEM', reason: 'Wrong item received', raw: 'Received a different product than the one I ordered' },
  { category: 'QUALITY', reason: 'Stopped working', raw: 'Product stopped working after two days of normal use' },
  { category: 'QUALITY', reason: 'Poor stitching', raw: 'Seams came apart after the first wash' },
  { category: 'LATE', reason: 'Arrived after the event', raw: 'Delivery arrived after the date I needed it for' },
  { category: 'OTHER', reason: 'Changed my mind', raw: 'No longer needed it, changed my mind after ordering' },
];

function mulberry32(seed) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildReturns() {
  const random = mulberry32(20260517);
  const months = lastMonths(12);
  const rows = [];
  let id = 1000;

  months.forEach((month, monthIndex) => {
    const [y, m] = month.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const growth = 6 + monthIndex * 1.4;
    const count = Math.round(growth + random() * 7);
    for (let i = 0; i < count; i += 1) {
      const product = PRODUCTS[Math.floor(random() * PRODUCTS.length)];
      const reason = REASONS[Math.floor(random() * REASONS.length)];
      const day = 1 + Math.floor(random() * daysInMonth);
      const categoryDef = CATEGORY_DEFS.find((c) => c.category === reason.category);
      id += 1;
      rows.push({
        id: `R-${id}`,
        product_id: product.product_id,
        product_name: product.product_name,
        order_id: `ORD-${5000 + id}`,
        sku: product.sku,
        return_date: `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        quantity: random() > 0.85 ? 2 : 1,
        reason: reason.reason,
        raw_reason: reason.raw,
        category: categoryDef.category,
        label: categoryDef.label,
      });
    }
  });

  return rows.sort((a, b) => (a.return_date < b.return_date ? 1 : -1));
}

const RETURNS = buildReturns();
let nextReturnId = 9000;
let nextJobId = 1;
const jobs = new Map();

// Accounts known to the mock server (register adds to this list).
const USERS = new Map([
  ['demo@rere.ai', { id: 'U-0', name: 'Demo Seller', email: 'demo@rere.ai', password: 'demo1234' }],
]);

function labelOf(category) {
  const found = CATEGORY_DEFS.find((c) => c.category === category);
  return found ? found.label : category;
}

function totalsByCategory(rows) {
  const map = new Map();
  rows.forEach((row) => {
    const key = row.category || 'OTHER';
    const entry = map.get(key) || { category: key, label: row.label || labelOf(key), count: 0 };
    entry.count += 1;
    map.set(key, entry);
  });
  const total = rows.length || 1;
  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      percentage: Math.round((entry.count / total) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count);
}

function topReasons(rows) {
  const map = new Map();
  rows.forEach((row) => {
    const key = row.reason || row.raw_reason || 'Other';
    map.set(key, (map.get(key) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([reason, count]) => ({ label: reason, reason, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

function filterReturns(query) {
  const {
    product_id: productId,
    category,
    date_from: dateFrom,
    date_to: dateTo,
    search,
  } = query;
  const term = (search || '').trim().toLowerCase();
  return RETURNS.filter((row) => {
    if (productId && row.product_id !== productId) return false;
    if (category && row.category !== category) return false;
    if (dateFrom && row.return_date < dateFrom) return false;
    if (dateTo && row.return_date > dateTo) return false;
    if (term) {
      const haystack = [row.product_name, row.raw_reason, row.reason, row.product_id, row.order_id, row.sku]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });
}

function monthlyReport(month) {
  const [y, m] = month.split('-').map(Number);
  const prevDate = new Date(y, m - 2, 1);
  const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  const inMonth = (key) => RETURNS.filter((r) => r.return_date.startsWith(key));
  const rows = inMonth(month);
  const prevRows = inMonth(prevKey);
  const total = rows.length;
  const previous = prevRows.length;
  const change = previous === 0 ? (total > 0 ? 100 : 0) : Math.round(((total - previous) / previous) * 1000) / 10;

  const byProduct = new Map();
  rows.forEach((row) => {
    const entry = byProduct.get(row.product_id) || {
      product_id: row.product_id,
      product_name: row.product_name,
      return_count: 0,
    };
    entry.return_count += 1;
    byProduct.set(row.product_id, entry);
  });

  const breakdown = totalsByCategory(rows);
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const summary =
    total === 0
      ? `No returns were recorded in ${month}, compared with ${previous} in ${prevKey}.`
      : `You recorded ${total} returns in ${month}, ${
          direction === 'up'
            ? `${change}% more`
            : direction === 'down'
              ? `${Math.abs(change)}% fewer`
              : 'the same number'
        } than in ${prevKey} (${previous}). ${
          breakdown[0] ? `"${breakdown[0].label}" was the biggest reason with ${breakdown[0].count} returns.` : ''
        } ${
          Array.from(byProduct.values()).sort((a, b) => b.return_count - a.return_count)[0]
            ? `The most affected product was "${Array.from(byProduct.values()).sort((a, b) => b.return_count - a.return_count)[0].product_name}".`
            : ''
        }`;

  return {
    month,
    total,
    previous_month_total: previous,
    change_percent: change,
    category_breakdown: breakdown,
    top_products: Array.from(byProduct.values())
      .sort((a, b) => b.return_count - a.return_count)
      .slice(0, 5),
    summary,
  };
}

const MOCK_INSIGHTS = [
  'Size-related returns are rising: check whether your size chart matches what customers expect.',
  'Most damaged items come from a single product — stronger packaging could prevent these returns.',
  'Wireless Earbuds account for a large share of returns this quarter, mostly connection problems.',
  'Returns peak in the second week of the month, right after payday promotions end.',
  'Listing photos and the real product color differ on three popular items — updating photos could help.',
];

function minimalPdf(lines) {
  const esc = (s) => String(s).replace(/([()\\])/g, '\\$1');
  const content = [
    'BT /F1 16 Tf 60 780 Td (ReRe AI - monthly report) Tj ET',
    'BT /F1 11 Tf 60 750 Td (Sample report generated in mock mode.) Tj ET',
    ...lines.map((line, i) => `BT /F1 11 Tf 60 ${720 - i * 18} Td (${esc(line)}) Tj ET`),
  ].join('\n');

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}

function notFound(path) {
  return new ApiError(`Unknown mock route: ${path}`, { code: 'not_found', status: 404 });
}

/** Route the mocked request. Mirrors the real backend contract. */
export function handleMock(method, fullPath, { body } = {}) {
  const [path, qs] = fullPath.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs || ''));
  const route = `${method} ${path}`;

  if (route === 'GET /health') {
    return { status: 'ok', database: 'connected', gemini: 'configured' };
  }

  // Accounts (register / sign in) — validated against the in-memory list.
  if (route === 'POST /auth/register') {
    const { name, email, password } = body || {};
    if (!name || !email || !password) {
      throw new ApiError('Fill in every field to create an account.', {
        code: 'validation',
        status: 400,
      });
    }
    const key = String(email).trim().toLowerCase();
    if (USERS.has(key)) {
      throw new ApiError('An account with that email already exists. Try logging in instead.', {
        code: 'email_taken',
        status: 409,
      });
    }
    if (String(password).length < 6) {
      throw new ApiError('Use at least 6 characters for the password.', {
        code: 'validation',
        status: 400,
      });
    }
    const user = { id: `U-${USERS.size + 1}`, name: String(name).trim(), email: key, password };
    USERS.set(key, user);
    return { token: `mock-token-${Date.now()}`, user: { id: user.id, name: user.name, email: user.email } };
  }

  if (route === 'POST /auth/login') {
    const { email, password } = body || {};
    const key = String(email || '').trim().toLowerCase();
    const user = USERS.get(key);
    if (!user || user.password !== String(password)) {
      throw new ApiError('That email and password do not match an account.', {
        code: 'invalid_credentials',
        status: 401,
      });
    }
    return {
      token: `mock-token-${Date.now()}`,
      user: { id: user.id, name: user.name, email: user.email },
    };
  }

  if (route === 'GET /returns') {
    const filtered = filterReturns(query);
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.max(1, Number(query.page_size) || 10);
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      page,
      page_size: pageSize,
      total: filtered.length,
    };
  }

  if (route === 'POST /returns') {
    return createMockReturn(body || {});
  }

  if (route.startsWith('DELETE /returns/')) {
    const id = path.replace('/returns/', '');
    const index = RETURNS.findIndex((r) => r.id === id);
    if (index === -1) throw new ApiError('That return no longer exists.', { code: 'not_found', status: 404 });
    RETURNS.splice(index, 1);
    return null;
  }

  if (route === 'POST /returns/upload') {
    const jobId = `mock-job-${nextJobId++}`;
    jobs.set(jobId, { started: Date.now(), rows: 20, skipped: 2 });
    return { job_id: jobId, status: 202 };
  }

  if (route.startsWith('GET /upload/') && path.endsWith('/status')) {
    const jobId = path.split('/')[2];
    const job = jobs.get(jobId);
    if (!job) throw new ApiError('Upload job not found.', { code: 'not_found', status: 404 });
    const elapsed = Date.now() - job.started;
    if (elapsed < 2500) {
      return {
        job_id: jobId,
        status: 'processing',
        total_rows: job.rows,
        inserted: 0,
        skipped: 0,
        categorization_done: false,
        errors: [],
      };
    }
    if (elapsed < 5000) {
      return {
        job_id: jobId,
        status: 'processing',
        total_rows: job.rows,
        inserted: Math.round(job.rows / 2),
        skipped: 0,
        categorization_done: false,
        errors: [],
      };
    }
    return {
      job_id: jobId,
      status: 'done',
      total_rows: job.rows,
      inserted: job.rows - job.skipped,
      skipped: job.skipped,
      categorization_done: true,
      errors: [
        { row: 7, message: 'Return date could not be read.' },
        { row: 14, message: 'Quantity must be a whole number.' },
      ],
    };
  }

  if (route === 'GET /analytics/summary') {
    const categories = totalsByCategory(RETURNS);
    const affected = new Set(RETURNS.map((r) => r.product_id));
    const thisMonth = RETURNS.filter((r) => r.return_date.startsWith(currentMonthKey())).length;
    return {
      total_returns: RETURNS.length,
      categories,
      top_reasons: topReasons(RETURNS),
      products_affected: affected.size,
      returns_this_month: thisMonth,
    };
  }

  if (route === 'GET /analytics/products') {
    const map = new Map();
    RETURNS.forEach((row) => {
      const entry = map.get(row.product_id) || {
        product_id: row.product_id,
        product_name: row.product_name,
        return_count: 0,
        counts: new Map(),
      };
      entry.return_count += 1;
      entry.counts.set(row.category, (entry.counts.get(row.category) || 0) + 1);
      map.set(row.product_id, entry);
    });
    const items = Array.from(map.values())
      .map((entry) => {
        let dominant = null;
        let best = 0;
        entry.counts.forEach((count, category) => {
          if (count > best) {
            best = count;
            dominant = category;
          }
        });
        return {
          product_id: entry.product_id,
          product_name: entry.product_name,
          return_count: entry.return_count,
          dominant_category: dominant,
          dominant_label: dominant ? labelOf(dominant) : '—',
        };
      })
      .sort((a, b) => b.return_count - a.return_count);
    return { items };
  }

  if (route === 'GET /analytics/trends') {
    const months = lastMonths(12);
    const split = String(query.split_by_category) === 'true';
    const total = months.map(
      (month) => RETURNS.filter((r) => r.return_date.startsWith(month)).length
    );
    const result = { months, total };
    if (split) {
      const byCategory = {};
      CATEGORY_DEFS.forEach((def) => {
        byCategory[def.category] = months.map(
          (month) =>
            RETURNS.filter((r) => r.return_date.startsWith(month) && r.category === def.category).length
        );
      });
      result.by_category = byCategory;
    }
    return result;
  }

  if (route === 'GET /insights') {
    return {
      items: MOCK_INSIGHTS,
      generated_at: new Date().toISOString(),
      status: 'ok',
    };
  }

  if (route === 'POST /insights/refresh') {
    const shuffled = [...MOCK_INSIGHTS].sort(() => Math.random() - 0.5);
    return {
      items: shuffled.slice(0, 4),
      generated_at: new Date().toISOString(),
      status: 'ok',
    };
  }

  if (route === 'GET /reports/monthly/pdf') {
    const month = query.month || currentMonthKey();
    const report = monthlyReport(month);
    const lines = [
      `Month: ${month}`,
      `Total returns: ${report.total}`,
      `Previous month: ${report.previous_month_total}`,
      `Change: ${report.change_percent}%`,
      ...report.category_breakdown.map((c) => `${c.label}: ${c.count} (${c.percentage}%)`),
    ];
    return new Blob([minimalPdf(lines)], { type: 'application/pdf' });
  }

  if (route === 'GET /reports/monthly') {
    const month = query.month || currentMonthKey();
    return monthlyReport(month);
  }

  throw notFound(route);
}

/**
 * Mock mode also needs to see the request body (create return) and return
 * blobs for the PDF, so the client passes them through here.
 */
export function createMockReturn(body) {
  nextReturnId += 1;
  const record = {
    id: `R-${nextReturnId}`,
    product_id: body.product_id,
    product_name: body.product_name,
    order_id: body.order_id || '',
    sku: body.sku || '',
    return_date: body.return_date,
    quantity: Number(body.quantity) || 1,
    reason: String(body.raw_reason || '').slice(0, 60),
    raw_reason: body.raw_reason,
    category: 'OTHER',
    label: labelOf('OTHER'),
  };
  RETURNS.unshift(record);
  return record;
}
