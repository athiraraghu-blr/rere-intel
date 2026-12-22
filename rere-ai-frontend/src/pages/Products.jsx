import { useNavigate } from 'react-router-dom';
import Card from '../components/Card.jsx';
import Table from '../components/Table.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { SkeletonTable } from '../components/Skeleton.jsx';
import { useApi } from '../hooks/useApi.js';
import { getProducts } from '../api/analytics.js';
import { formatNumber } from '../lib/formatters.js';

export default function Products() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi(getProducts);

  const items = data?.items || [];

  const columns = [
    {
      key: 'product_name',
      header: 'Product',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{row.product_name}</p>
          <p className="text-xs text-slate-400">{row.product_id}</p>
        </div>
      ),
    },
    {
      key: 'return_count',
      header: 'Returns',
      render: (row) => (
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          {formatNumber(row.return_count)}
        </span>
      ),
    },
    {
      key: 'dominant_label',
      header: 'Main reason',
      render: (row) => (
        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {row.dominant_label || row.dominant_category || '—'}
        </span>
      ),
    },
    {
      key: 'open',
      header: <span className="sr-only">Open</span>,
      className: 'text-right',
      headerClassName: 'text-right',
      render: () => (
        <span className="text-sm font-medium text-brand-600 dark:text-brand-400">View returns →</span>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Products</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Which products come back most, and the main reason why.
        </p>
      </div>

      {error && <ErrorState error={error} onRetry={reload} />}

      {!error && loading && !data && <SkeletonTable rows={6} cols={4} />}

      {!error && !(loading && !data) && (
        <Card>
          {items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No products yet"
                message="Once returns are recorded, each product will appear here with its main return reason."
              />
            </div>
          ) : (
            <Table
              caption="Products by number of returns"
              columns={columns}
              rows={items}
              rowKey={(row) => row.product_id}
              onRowClick={(row) => navigate(`/products/${encodeURIComponent(row.product_id)}`)}
            />
          )}
        </Card>
      )}
    </div>
  );
}
