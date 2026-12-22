import { Link, useParams } from 'react-router-dom';
import { Doughnut } from 'react-chartjs-2';
import Card, { CardHeader } from '../components/Card.jsx';
import Table from '../components/Table.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { SkeletonChart, SkeletonTable } from '../components/Skeleton.jsx';
import { useApi } from '../hooks/useApi.js';
import { listReturns } from '../api/returns.js';
import { getProducts } from '../api/analytics.js';
import { tallyCategories, categoryColor } from '../lib/categories.js';
import { formatDate, formatNumber, formatPercent } from '../lib/formatters.js';

export default function ProductDetail() {
  const { productId } = useParams();

  const products = useApi(getProducts);
  const returns = useApi(
    () => listReturns({ product_id: productId, page_size: 100 }),
    [productId]
  );

  const product =
    (products.data?.items || []).find((item) => item.product_id === productId) || null;
  const items = returns.data?.items || [];
  const productName = product?.product_name || items[0]?.product_name || productId;

  const categoryTotals = tallyCategories(items);
  const totalReturns = product?.return_count ?? returns.data?.total ?? items.length;

  const chartData = {
    labels: categoryTotals.map((entry) => entry.label),
    datasets: [
      {
        data: categoryTotals.map((entry) => entry.count),
        backgroundColor: categoryTotals.map((entry, i) => categoryColor(entry.category, i)),
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '60%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, boxWidth: 8, padding: 12, font: { size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const entry = categoryTotals[context.dataIndex] || {};
            return ` ${entry.label}: ${formatNumber(entry.count)} returns (${formatPercent(
              totalReturns > 0 ? (entry.count / totalReturns) * 100 : 0
            )})`;
          },
        },
      },
    },
  };

  const columns = [
    {
      key: 'return_date',
      header: 'Date',
      render: (row) => (
        <span className="whitespace-nowrap text-slate-900 dark:text-slate-100">
          {formatDate(row.return_date)}
        </span>
      ),
    },
    {
      key: 'raw_reason',
      header: 'Reason',
      render: (row) => (
        <p className="max-w-[320px] truncate text-slate-600 dark:text-slate-300" title={row.raw_reason}>
          {row.raw_reason}
        </p>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <span className="inline-flex whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
          {row.label || row.category}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'Qty',
      className: 'text-center',
      render: (row) => <span className="font-medium">{row.quantity}</span>,
    },
    {
      key: 'order',
      header: 'Order',
      render: (row) => <span className="text-slate-500 dark:text-slate-400">{row.order_id || '—'}</span>,
    },
  ];

  const loading = returns.loading && !returns.data;
  const error = returns.error;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            to="/products"
            className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
          >
            ← All products
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{productName}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {formatNumber(totalReturns)} recorded{' '}
            {totalReturns === 1 ? 'return' : 'returns'} · Product ID {productId}
          </p>
        </div>
        <Link to="/returns">
          <Button variant="secondary" size="sm">
            Open in returns list
          </Button>
        </Link>
      </div>

      {error && <ErrorState error={error} onRetry={returns.reload} />}

      {!error && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader title="Returns for this product" subtitle="Most recent first" />
              {loading ? (
                <div className="p-5">
                  <SkeletonTable rows={5} cols={5} />
                </div>
              ) : items.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No returns for this product"
                    message="Nothing has come back for this product yet."
                  />
                </div>
              ) : (
                <Table
                  caption={`Returns for ${productName}`}
                  columns={columns}
                  rows={items}
                  rowKey={(row) => row.id}
                />
              )}
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader
                title="Why it comes back"
                subtitle="Share of returns by category"
              />
              <div className="p-5">
                {loading && <SkeletonChart />}
                {!loading && categoryTotals.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Nothing to chart yet.
                  </p>
                )}
                {!loading && categoryTotals.length > 0 && (
                  <div className="h-64">
                    <Doughnut data={chartData} options={chartOptions} />
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
