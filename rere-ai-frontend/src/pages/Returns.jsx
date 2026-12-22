import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Card from '../components/Card.jsx';
import Table from '../components/Table.jsx';
import Button from '../components/Button.jsx';
import Modal from '../components/Modal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { SkeletonTable } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import { useApi } from '../hooks/useApi.js';
import { listReturns, createReturn, deleteReturn } from '../api/returns.js';
import { getSummary } from '../api/analytics.js';
import { getProducts } from '../api/analytics.js';
import { formatDate, formatNumber, humanMessage } from '../lib/formatters.js';

const EMPTY_FORM = {
  product_name: '',
  product_id: '',
  order_id: '',
  return_date: '',
  quantity: '1',
  raw_reason: '',
};

function validate(form) {
  const errors = {};
  if (!form.product_name.trim()) errors.product_name = 'Enter the product name.';
  if (!form.product_id.trim()) errors.product_id = 'Enter the product ID.';
  if (!form.return_date) errors.return_date = 'Choose the return date.';
  const quantity = Number(form.quantity);
  if (!form.quantity || !Number.isInteger(quantity) || quantity < 1) {
    errors.quantity = 'Quantity must be a whole number of 1 or more.';
  }
  if (!form.raw_reason.trim()) errors.raw_reason = 'Enter the return reason.';
  else if (form.raw_reason.length > 500) errors.raw_reason = 'Keep the reason under 500 characters.';
  return errors;
}

function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

function AddReturnModal({ open, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setErrors({});
      setSubmitError(null);
    }
  }, [open]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validate(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await createReturn({
        product_name: form.product_name.trim(),
        product_id: form.product_id.trim(),
        order_id: form.order_id.trim() || undefined,
        return_date: form.return_date,
        quantity: Number(form.quantity),
        raw_reason: form.raw_reason.trim(),
      });
      toast.success('Return added.');
      onSaved();
      onClose();
    } catch (error) {
      setSubmitError(humanMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a return"
      description="Record a single return by hand."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="add-return-form" loading={submitting}>
            Save return
          </Button>
        </>
      }
    >
      <form id="add-return-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {submitError}
          </p>
        )}

        <Field label="Product name" error={errors.product_name} htmlFor="product_name">
          <input
            id="product_name"
            className="field-input"
            value={form.product_name}
            onChange={(event) => setField('product_name', event.target.value)}
            placeholder="Canvas Tote Bag"
            autoComplete="off"
          />
        </Field>

        <Field label="Product ID" error={errors.product_id} htmlFor="product_id">
          <input
            id="product_id"
            className="field-input"
            value={form.product_id}
            onChange={(event) => setField('product_id', event.target.value)}
            placeholder="P-1001"
            autoComplete="off"
          />
        </Field>

        <Field label="Order ID (optional)" htmlFor="order_id">
          <input
            id="order_id"
            className="field-input"
            value={form.order_id}
            onChange={(event) => setField('order_id', event.target.value)}
            placeholder="ORD-5001"
            autoComplete="off"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Return date" error={errors.return_date} htmlFor="return_date">
            <input
              id="return_date"
              type="date"
              className="field-input"
              value={form.return_date}
              onChange={(event) => setField('return_date', event.target.value)}
            />
          </Field>

          <Field label="Quantity" error={errors.quantity} htmlFor="quantity">
            <input
              id="quantity"
              type="number"
              min="1"
              step="1"
              className="field-input"
              value={form.quantity}
              onChange={(event) => setField('quantity', event.target.value)}
            />
          </Field>
        </div>

        <Field
          label="Reason for the return"
          error={errors.raw_reason}
          htmlFor="raw_reason"
          hint={`${form.raw_reason.length}/500 characters`}
        >
          <textarea
            id="raw_reason"
            rows={4}
            maxLength={500}
            className="field-input resize-y"
            value={form.raw_reason}
            onChange={(event) => setField('raw_reason', event.target.value)}
            placeholder="What did the customer say? e.g. Runs smaller than the size chart"
          />
        </Field>
      </form>
    </Modal>
  );
}

function ConfirmDeleteModal({ row, onClose, onConfirm, busy }) {
  const toast = useToast();

  const handleConfirm = async () => {
    try {
      await onConfirm();
      toast.success('Return deleted.');
    } catch (error) {
      toast.error(humanMessage(error));
    }
  };

  return (
    <Modal
      open={Boolean(row)}
      onClose={onClose}
      title="Delete this return?"
      description="This cannot be undone."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={handleConfirm}>
            Delete return
          </Button>
        </>
      }
    >
      {row && (
        <div className="text-sm text-slate-600 dark:text-slate-300">
          <p>
            <span className="font-medium text-slate-900 dark:text-white">{row.product_name}</span>{' '}
            returned on {formatDate(row.return_date)}.
          </p>
          <p className="mt-2 italic">“{row.raw_reason}”</p>
        </div>
      )}
    </Modal>
  );
}

export default function Returns() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [product, setProduct] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [addOpen, setAddOpen] = useState(searchParams.get('add') === '1');
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce the search box so typing stays smooth.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const summary = useApi(getSummary, []);
  const products = useApi(getProducts, []);

  const rows = useApi(
    () =>
      listReturns({
        page,
        page_size: pageSize,
        search: search || undefined,
        category: category || undefined,
        product_id: product || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      }),
    [page, pageSize, search, category, product, dateFrom, dateTo]
  );

  const categories = summary.data?.categories || [];
  const productOptions = products.data?.items || [];
  const items = rows.data?.items || [];
  const total = rows.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const hasFilters = Boolean(search || category || product || dateFrom || dateTo);

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('');
    setProduct('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteReturn(deleteRow.id);
      setDeleteRow(null);
      rows.reload();
    } finally {
      setDeleting(false);
    }
  };

  const closeAdd = () => {
    setAddOpen(false);
    if (searchParams.get('add')) {
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  };

  const columns = useMemo(
    () => [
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
        key: 'product_name',
        header: 'Product',
        render: (row) => (
          <div className="min-w-[140px]">
            <p className="font-medium text-slate-900 dark:text-slate-100">{row.product_name}</p>
            <p className="text-xs text-slate-400">{row.product_id}</p>
          </div>
        ),
      },
      {
        key: 'raw_reason',
        header: 'Reason',
        render: (row) => (
          <p
            className="max-w-[260px] truncate text-slate-600 dark:text-slate-300"
            title={row.raw_reason}
          >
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
        key: 'actions',
        header: <span className="sr-only">Actions</span>,
        className: 'text-right',
        headerClassName: 'text-right',
        render: (row) => (
          <Button
            variant="ghost"
            size="sm"
            className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            onClick={(event) => {
              event.stopPropagation();
              setDeleteRow(row);
            }}
            aria-label={`Delete return for ${row.product_name} on ${formatDate(row.return_date)}`}
          >
            Delete
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Returns</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Every recorded return, with the reason the customer gave.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>Add return</Button>
      </div>

      <Card className="mb-6 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="xl:col-span-2">
            <label className="field-label" htmlFor="returns-search">
              Search
            </label>
            <input
              id="returns-search"
              type="search"
              className="field-input"
              placeholder="Search product, reason or order"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="returns-category">
              Category
            </label>
            <select
              id="returns-category"
              className="select-input"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item.category} value={item.category}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="returns-product">
              Product
            </label>
            <select
              id="returns-product"
              className="select-input"
              value={product}
              onChange={(event) => {
                setProduct(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All products</option>
              {productOptions.map((item) => (
                <option key={item.product_id} value={item.product_id}>
                  {item.product_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
            <div>
              <label className="field-label" htmlFor="returns-from">
                From
              </label>
              <input
                id="returns-from"
                type="date"
                className="field-input"
                value={dateFrom}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="returns-to">
                To
              </label>
              <input
                id="returns-to"
                type="date"
                className="field-input"
                value={dateTo}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatNumber(total)} matching {total === 1 ? 'return' : 'returns'}
            </p>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </Card>

      {rows.error && <ErrorState error={rows.error} onRetry={rows.reload} />}

      {!rows.error && rows.loading && !rows.data && <SkeletonTable rows={6} cols={6} />}

      {!rows.error && !(rows.loading && !rows.data) && (
        <Card>
          {items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title={hasFilters ? 'No returns match these filters' : 'No returns yet'}
                message={
                  hasFilters
                    ? 'Try widening the date range or clearing the filters.'
                    : 'Add your first return by hand, or upload a CSV of your existing returns.'
                }
                action={
                  hasFilters ? (
                    <Button variant="secondary" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <>
                      <Button onClick={() => setAddOpen(true)}>Add a return</Button>
                      <Link to="/upload">
                        <Button variant="secondary">Upload CSV</Button>
                      </Link>
                    </>
                  )
                }
              />
            </div>
          ) : (
            <>
              <Table
                caption="Returns list"
                columns={columns}
                rows={items}
                rowKey={(row) => row.id}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
                <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <label htmlFor="page-size">Rows</label>
                  <select
                    id="page-size"
                    className="select-input w-20 py-1.5"
                    value={pageSize}
                    onChange={(event) => {
                      setPageSize(Number(event.target.value));
                      setPage(1);
                    }}
                  >
                    {[10, 25, 50].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <span className="hidden sm:inline">
                    {formatNumber(total)} total
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-slate-600 dark:text-slate-300">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      )}

      <AddReturnModal
        open={addOpen}
        onClose={closeAdd}
        onSaved={() => {
          rows.reload();
          summary.reload();
        }}
      />

      <ConfirmDeleteModal
        row={deleteRow}
        busy={deleting}
        onClose={() => setDeleteRow(null)}
        onConfirm={handleDelete}
      />

      <span className="sr-only" aria-live="polite">
        {rows.loading ? 'Loading returns' : ''}
      </span>
    </div>
  );
}
