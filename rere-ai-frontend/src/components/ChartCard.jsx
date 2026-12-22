import Card, { CardHeader } from './Card.jsx';
import ErrorState from './ErrorState.jsx';
import { SkeletonChart } from './Skeleton.jsx';

/**
 * Panel that hosts a chart with title, subtitle, actions and the three
 * states every data view needs (loading / error / empty).
 * Chart legends are clickable to show or hide a series.
 */
export default function ChartCard({
  title,
  subtitle,
  actions,
  loading,
  error,
  onRetry,
  empty = false,
  emptyMessage = 'No data to chart yet.',
  children,
  className = '',
}) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} actions={actions} />
      <div className="p-5">
        {loading && <SkeletonChart />}
        {!loading && error && <ErrorState error={error} onRetry={onRetry} className="border-0 bg-transparent p-4 dark:bg-transparent" />}
        {!loading && !error && empty && (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">{emptyMessage}</p>
        )}
        {!loading && !error && !empty && children}
      </div>
    </Card>
  );
}
