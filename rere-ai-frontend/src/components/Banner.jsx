export default function Banner({ visible, message, onRetry }) {
  if (!visible) return null;
  return (
    <div
      role="alert"
      className="relative z-40 flex flex-wrap items-center justify-center gap-3 bg-accent-600 px-4 py-2 text-center text-sm font-medium text-white"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-white/40 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Check again
        </button>
      )}
    </div>
  );
}
