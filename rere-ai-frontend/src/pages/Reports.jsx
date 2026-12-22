import { useState } from 'react';
import { Doughnut } from 'react-chartjs-2';
import Card, { CardHeader } from '../components/Card.jsx';
import ChartCard from '../components/ChartCard.jsx';
import Button from '../components/Button.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonCards, SkeletonChart } from '../components/Skeleton.jsx';
import { useApi } from '../hooks/useApi.js';
import { getMonthlyReport, downloadMonthlyPdf } from '../api/reports.js';
import { categoryColor } from '../lib/categories.js';
import { formatMonth, formatNumber, formatPercent } from '../lib/formatters.js';
import { previousMonthKey } from '../lib/dates.js';

function ChangeBadge({ change }) {
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const styles =
    direction === 'up'
      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
      : direction === 'down'
        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  const icon =
    direction === 'up'
      ? 'M5 15l7-7 7 7'
      : direction === 'down'
        ? 'M19 9l-7 7-7-7'
        : 'M5 12h14';
  const text =
    direction === 'flat'
      ? 'No change vs last month'
      : `${Math.abs(change)}% ${direction === 'up' ? 'more' : 'fewer'} than last month`;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${styles}`}>
      <svg
        aria-hidden="true"
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
      </svg>
      {text}
    </span>
  );
}

export default function Reports() {
  const [month, setMonth] = useState(previousMonthKey());
  const { data, loading, error, reload } = useApi(() => getMonthlyReport(month), [month]);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const categories = data?.category_breakdown || [];
  const topProducts = data?.top_products || [];

  const chartData = {
    labels: categories.map((entry) => entry.label),
    datasets: [
      {
        data: categories.map((entry) => entry.count),
        backgroundColor: categories.map((entry, i) => categoryColor(entry.category, i)),
        borderWidth: 0,
        hoverOffset: 8,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, boxWidth: 8, padding: 12, font: { size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const entry = categories[context.dataIndex] || {};
            return ` ${entry.label}: ${formatNumber(entry.count)} returns (${formatPercent(entry.percentage)})`;
          },
        },
      },
    },
  };

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadMonthlyPdf(month);
    } catch (err) {
      setDownloadError(err?.message || 'The PDF could not be downloaded. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const maxProductCount = topProducts[0]?.return_count || 1;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Monthly report</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            One page to share with your team or your accountant.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="field-label" htmlFor="report-month">
              Month
            </label>
            <input
              id="report-month"
              type="month"
              className="field-input"
              value={month}
              onChange={(event) => event.target.value && setMonth(event.target.value)}
            />
          </div>
          <Button
            variant="secondary"
            loading={downloading}
            onClick={handleDownload}
            disabled={!data}
          >
            Download PDF
          </Button>
        </div>
      </div>

      {downloadError && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          {downloadError}
        </p>
      )}

      {error && <ErrorState error={error} onRetry={reload} />}

      {!error && loading && !data && (
        <>
          <SkeletonCards count={3} className="xl:grid-cols-3" />
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card className="p-5"><SkeletonChart /></Card>
            <Card className="p-5"><SkeletonChart /></Card>
          </div>
        </>
      )}

      {!error && !(loading && !data) && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Returns in {formatMonth(data.month)}
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {formatNumber(data.total)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {formatNumber(data.previous_month_total)} the month before
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Change vs last month
              </p>
              <div className="mt-3">
                <ChangeBadge change={data.change_percent} />
              </div>
            </Card>

            <Card className="p-5 sm:col-span-2 xl:col-span-1">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Biggest reason
              </p>
              <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                {categories[0]?.label || '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {categories[0]
                  ? `${formatNumber(categories[0].count)} returns (${formatPercent(categories[0].percentage)})`
                  : 'No returns this month'}
              </p>
            </Card>
          </div>

          {data.total === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No returns in this month"
                message="Pick another month, or upload a CSV to get started."
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <ChartCard
                title="Category breakdown"
                subtitle="Click a legend entry to show or hide a category"
                empty={categories.length === 0}
                emptyMessage="No categories for this month."
              >
                <div className="h-72">
                  <Doughnut data={chartData} options={chartOptions} />
                </div>
              </ChartCard>

              <Card>
                <CardHeader title="Top products" subtitle="Products with the most returns" />
                <div className="p-5">
                  {topProducts.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No products returned this month.
                    </p>
                  ) : (
                    <ol className="space-y-4">
                      {topProducts.map((product, index) => (
                        <li key={product.product_id || index}>
                          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                            <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                              {index + 1}. {product.product_name}
                            </span>
                            <span className="shrink-0 font-semibold text-slate-900 dark:text-white">
                              {formatNumber(product.return_count)}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-brand-600"
                              style={{
                                width: `${Math.max(
                                  8,
                                  (product.return_count / maxProductCount) * 100
                                )}%`,
                              }}
                            />
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </Card>
            </div>
          )}

          <Card className="mt-6">
            <CardHeader title="Summary" subtitle="Written in plain English for sharing" />
            <div className="p-5">
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {data.summary}
              </p>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
