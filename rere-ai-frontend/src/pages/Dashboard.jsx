import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Doughnut, Line } from 'react-chartjs-2';
import Card, { CardHeader } from '../components/Card.jsx';
import ChartCard from '../components/ChartCard.jsx';
import Button from '../components/Button.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonCards, SkeletonChart, SkeletonText } from '../components/Skeleton.jsx';
import { useApi } from '../hooks/useApi.js';
import { getSummary, getTrends } from '../api/analytics.js';
import { getInsights, refreshInsights } from '../api/insights.js';
import { categoryColor } from '../lib/categories.js';
import {
  formatNumber,
  formatPercent,
  topReasonLabel,
  topReasonCount,
  formatDate,
  shortMonth,
} from '../lib/formatters.js';

function SummaryCard({ label, value, hint, loading }) {
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      {loading ? (
        <div className="mt-3 h-8 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      ) : (
        <p className="mt-2 truncate text-2xl font-bold text-slate-900 dark:text-white" title={String(value)}>
          {value}
        </p>
      )}
      <p className="mt-1 truncate text-xs text-slate-400 dark:text-slate-500">{hint}</p>
    </Card>
  );
}

function InsightsPanel({ summary, onAddReturn }) {
  const { data, loading, error, reload, setData } = useApi(getInsights);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const result = await refreshInsights();
      setData(result);
    } catch {
      reload();
    } finally {
      setRefreshing(false);
    }
  };

  const status = data?.status;
  const items = (data?.items || []).slice(0, 5);

  return (
    <Card className="h-full">
      <CardHeader
        title="AI insights"
        subtitle={
          data?.generated_at ? `Last updated ${formatDate(String(data.generated_at).slice(0, 10))}` : 'Plain-English notes about your returns'
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            loading={refreshing}
            onClick={handleRefresh}
            disabled={status === 'not_configured'}
          >
            Refresh insights
          </Button>
        }
      />
      <div className="p-5">
        {loading && <SkeletonText lines={4} />}

        {!loading && error && <ErrorState error={error} onRetry={reload} />}

        {!loading && !error && status === 'not_configured' && (
          <div className="rounded-lg border border-accent-300 bg-accent-50 p-4 text-sm text-accent-700 dark:border-accent-700/60 dark:bg-accent-700/10 dark:text-accent-300">
            <p className="font-semibold">AI insights need a Gemini API key</p>
            <p className="mt-1">
              Add the key to the ReRe AI server and insights will appear here. Your numbers below are
              still up to date:
            </p>
            <ul className="mt-3 space-y-1.5 text-slate-700 dark:text-slate-300">
              <li>Total returns: <strong>{formatNumber(summary?.total_returns)}</strong></li>
              <li>Top reason: <strong>{topReasonLabel(summary?.top_reasons?.[0])}</strong></li>
              <li>Products affected: <strong>{formatNumber(summary?.products_affected)}</strong></li>
              <li>Returns this month: <strong>{formatNumber(summary?.returns_this_month)}</strong></li>
            </ul>
          </div>
        )}

        {!loading && !error && status === 'empty' && (
          <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="font-medium">No insights yet</p>
            <p className="mt-1">Once a few returns are recorded, insights will be written here.</p>
            <Button size="sm" className="mt-3" onClick={onAddReturn}>
              Add a return
            </Button>
          </div>
        )}

        {!loading && !error && status !== 'not_configured' && status !== 'empty' && (
          <>
            <ul className="space-y-3">
              {items.map((item, index) => (
                <li key={index} className="flex gap-3 text-sm text-slate-700 dark:text-slate-300">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
              <span>{items.length} insights</span>
              <Link to="/reports" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
                See the monthly report
              </Link>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('');

  const summary = useApi(getSummary);
  const trends = useApi(() => getTrends(Boolean(selectedCategory)), [selectedCategory]);
  const data = summary.data;
  const loading = summary.loading;
  const error = summary.error;

  const categories = data?.categories || [];
  const totalReturns = data?.total_returns ?? 0;
  const isEmpty = !loading && !error && totalReturns === 0;

  const donutData = {
    labels: categories.map((c) => c.label),
    datasets: [
      {
        data: categories.map((c) => c.count),
        backgroundColor: categories.map((c, i) => categoryColor(c.category, i)),
        borderWidth: 0,
        hoverOffset: 8,
      },
    ],
  };

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '64%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const category = categories[context.dataIndex] || {};
            return ` ${category.label}: ${formatNumber(category.count)} returns (${formatPercent(
              category.percentage
            )})`;
          },
        },
      },
    },
  };

  const trendLabels = (trends.data?.months || []).map(shortMonth);
  const selectedLabel =
    categories.find((c) => c.category === selectedCategory)?.label || 'All returns';
  const series = selectedCategory
    ? trends.data?.by_category?.[selectedCategory] || []
    : trends.data?.total || [];

  const lineData = {
    labels: trendLabels,
    datasets: [
      {
        label: selectedCategory ? selectedLabel : 'All returns',
        data: series,
        borderColor: selectedCategory ? categoryColor(selectedCategory) : '#2563eb',
        backgroundColor: selectedCategory ? `${categoryColor(selectedCategory)}22` : '#2563eb22',
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: 2,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (context) => ` ${context.dataset.label}: ${formatNumber(context.parsed.y)} returns`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 }, maxRotation: 0 } },
      y: {
        beginAtZero: true,
        ticks: { precision: 0, font: { size: 11 } },
        grid: { color: 'rgba(148, 163, 184, 0.15)' },
      },
    },
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            A quick look at what is driving your returns.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/upload">
            <Button variant="secondary" size="sm">Upload CSV</Button>
          </Link>
          <Button size="sm" onClick={() => navigate('/returns?add=1')}>
            Add a return
          </Button>
        </div>
      </div>

      {error && <ErrorState error={error} onRetry={summary.reload} />}

      {!error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Total returns"
              loading={loading}
              value={formatNumber(totalReturns)}
              hint="All time"
            />
            <SummaryCard
              label="Top reason"
              loading={loading}
              value={topReasonLabel(data?.top_reasons?.[0])}
              hint={
                topReasonCount(data?.top_reasons?.[0]) !== null
                  ? `${formatNumber(topReasonCount(data?.top_reasons?.[0]))} returns`
                  : 'Most common reason'
              }
            />
            <SummaryCard
              label="Products affected"
              loading={loading}
              value={formatNumber(data?.products_affected)}
              hint="With at least one return"
            />
            <SummaryCard
              label="Returns this month"
              loading={loading}
              value={formatNumber(data?.returns_this_month)}
              hint="So far this month"
            />
          </div>

          {loading && (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <Card className="p-5"><SkeletonChart /></Card>
              <Card className="p-5"><SkeletonChart /></Card>
            </div>
          )}

          {isEmpty && (
            <div className="mt-6">
              <EmptyState
                title="No returns recorded yet"
                message="Upload a CSV of your returns or add one by hand — your charts and insights will appear here right away."
                action={
                  <>
                    <Link to="/upload">
                      <Button>Upload a CSV</Button>
                    </Link>
                    <Button variant="secondary" onClick={() => navigate('/returns?add=1')}>
                      Add a return
                    </Button>
                  </>
                }
              />
            </div>
          )}

          {!loading && !isEmpty && (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <ChartCard
                title="Returns by category"
                subtitle="Click a legend entry to show or hide a category"
                empty={categories.length === 0}
                emptyMessage="No categories to show yet."
              >
                <div className="h-72">
                  <Doughnut data={donutData} options={donutOptions} />
                </div>
              </ChartCard>

              <ChartCard
                title="Returns per month"
                subtitle="Last 12 months"
                actions={
                  <label className="flex items-center gap-2 text-sm">
                    <span className="sr-only sm:not-sr-only sm:text-slate-500 dark:sm:text-slate-400">
                      Category
                    </span>
                    <select
                      value={selectedCategory}
                      onChange={(event) => setSelectedCategory(event.target.value)}
                      className="select-input py-1.5 text-sm"
                    >
                      <option value="">All categories</option>
                      {categories.map((category) => (
                        <option key={category.category} value={category.category}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </label>
                }
                loading={trends.loading}
                error={trends.error}
                onRetry={trends.reload}
                empty={(trends.data?.months || []).length === 0}
                emptyMessage="No monthly data yet."
              >
                <div className="h-72">
                  <Line data={lineData} options={lineOptions} />
                </div>
              </ChartCard>
            </div>
          )}

          {!loading && (
            <div className="mt-6">
              <InsightsPanel summary={data} onAddReturn={() => navigate('/returns?add=1')} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
