import { get, getBlob } from './client.js';

/** GET /api/reports/monthly?month=YYYY-MM */
export function getMonthlyReport(month) {
  return get('/reports/monthly', { query: { month } });
}

/**
 * GET /api/reports/monthly/pdf?month=YYYY-MM — opens the file as a download.
 */
export async function downloadMonthlyPdf(month) {
  const blob = await getBlob('/reports/monthly/pdf', { query: { month } });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rere-ai-report-${month}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
