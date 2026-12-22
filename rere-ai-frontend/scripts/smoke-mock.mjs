// Quick smoke test for the mock API layer (run with: node scripts/smoke-mock.mjs)
import { handleMock, createMockReturn } from '../src/lib/mockData.js';

const results = [];
function check(name, fn) {
  try {
    const out = fn();
    results.push([name, 'ok', typeof out === 'object' && out !== null ? JSON.stringify(out).slice(0, 160) : String(out)]);
  } catch (error) {
    results.push([name, 'FAIL', error.message]);
  }
}

check('health', () => handleMock('GET', '/health'));
check('returns list', () => handleMock('GET', '/returns?page=1&page_size=5'));
check('returns filter search', () => handleMock('GET', '/returns?search=bottle&page_size=5'));
check('returns filter category', () => handleMock('GET', '/returns?category=SIZE_FIT&page_size=5'));
check('returns filter dates', () => handleMock('GET', '/returns?date_from=2026-06-01&date_to=2026-06-30'));
check('create return', () => createMockReturn({ product_id: 'P-1', product_name: 'X', return_date: '2026-08-01', quantity: 1, raw_reason: 'test' }));
check('summary', () => handleMock('GET', '/analytics/summary'));
check('products', () => handleMock('GET', '/analytics/products'));
check('trends total', () => handleMock('GET', '/analytics/trends?split_by_category=false'));
check('trends split', () => handleMock('GET', '/analytics/trends?split_by_category=true'));
check('insights', () => handleMock('GET', '/insights'));
check('insights refresh', () => handleMock('POST', '/insights/refresh'));
check('report', () => handleMock('GET', '/reports/monthly?month=2026-11'));
check('report pdf', async () => {});
const pdf = handleMock('GET', '/reports/monthly/pdf?month=2026-11');
results.push(['pdf', pdf && typeof pdf.size === 'number' ? 'ok' : 'FAIL', `blob size ${pdf?.size}`]);
const job = handleMock('POST', '/returns/upload');
results.push(['upload', job.job_id ? 'ok' : 'FAIL', JSON.stringify(job)]);
const s1 = handleMock('GET', `/upload/${job.job_id}/status`);
results.push(['status 1', s1.categorization_done === false ? 'ok' : 'FAIL', JSON.stringify(s1)]);

// deleted row
const list = handleMock('GET', '/returns?page_size=1');
handleMock('DELETE', `/returns/${list.items[0].id}`);
const after = handleMock('GET', '/returns?page_size=1');
results.push(['delete', after.total === list.total - 1 ? 'ok' : 'FAIL', `${list.total} -> ${after.total}`]);

console.log(results.map((r) => `${r[1] === 'ok' ? 'PASS' : 'FAIL'}  ${r[0]}  ${r[2]}`).join('\n'));

const summary = handleMock('GET', '/analytics/summary');
console.log('\nsummary categories:', summary.categories.map((c) => `${c.label}=${c.count}(${c.percentage}%)`).join(', '));
console.log('months:', handleMock('GET', '/analytics/trends').months.join(','));
