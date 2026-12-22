import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Card, { CardHeader } from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Table from '../components/Table.jsx';
import { useToast } from '../components/Toast.jsx';
import { usePolling } from '../hooks/usePolling.js';
import { uploadReturnsFile, getUploadStatus } from '../api/uploads.js';
import { formatNumber, humanMessage } from '../lib/formatters.js';

const MAX_SIZE_MB = 5;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

function validateFile(file) {
  if (!file) return 'Choose a file first.';
  if (!file.name.toLowerCase().endsWith('.csv')) {
    return 'Only .csv files can be uploaded. Export your returns as CSV and try again.';
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `That file is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The limit is ${MAX_SIZE_MB} MB — try splitting it into smaller parts.`;
  }
  return null;
}

function ProgressBar({ value, label }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
        <span>{label}</span>
        <span>{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default function Upload() {
  const toast = useToast();
  const inputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState('idle'); // idle | uploading | processing | done | error
  const [uploadError, setUploadError] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [status, setStatus] = useState(null);
  const [pollError, setPollError] = useState(null);

  const chooseFile = (nextFile) => {
    const error = validateFile(nextFile);
    setFileError(error);
    setFile(error ? null : nextFile);
    if (!error) toast.info(`${nextFile.name} ready to upload.`);
  };

  const startUpload = async () => {
    if (!file || fileError) return;
    setStage('uploading');
    setUploadError(null);
    setPollError(null);
    setStatus(null);
    try {
      const result = await uploadReturnsFile(file);
      setJobId(result.job_id);
      setStage('processing');
    } catch (error) {
      setUploadError(error);
      setStage('error');
    }
  };

  // Poll the job status every 2 seconds until categorization is done.
  usePolling(
    async () => {
      try {
        const next = await getUploadStatus(jobId);
        setStatus(next);
        setPollError(null);
        if (next.categorization_done) {
          setStage('done');
          toast.success('Upload finished and reasons were sorted.');
          return false;
        }
      } catch (error) {
        setPollError(error);
      }
      return undefined;
    },
    2000,
    { enabled: stage === 'processing' && Boolean(jobId), immediate: true }
  );

  const reset = () => {
    setFile(null);
    setFileError(null);
    setStage('idle');
    setUploadError(null);
    setJobId(null);
    setStatus(null);
    setPollError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const processed = (status?.inserted ?? 0) + (status?.skipped ?? 0);
  const totalRows = status?.total_rows ?? 0;
  const progressValue =
    stage === 'uploading' ? 40 : totalRows > 0 ? Math.min(100, (processed / totalRows) * 100) : 10;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Upload returns</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Upload a CSV of your returns and ReRe AI will sort every reason into a category for you.
        </p>
      </div>

      {stage === 'idle' && (
        <Card>
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              chooseFile(event.dataTransfer.files?.[0]);
            }}
            className={`m-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${
              dragging
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40'
            }`}
          >
            <svg
              aria-hidden="true"
              className="mb-4 h-10 w-10 text-brand-500"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Drag your CSV here
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              .csv files only, up to {MAX_SIZE_MB} MB
            </p>

            <input
              ref={inputRef}
              id="returns-file"
              type="file"
              accept=".csv"
              className="sr-only"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            <Button className="mt-4" variant="secondary" onClick={() => inputRef.current?.click()}>
              Choose a file
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5">
            <a
              href="/sample-returns.csv"
              download
              className="text-sm font-medium text-brand-600 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400"
            >
              Download sample CSV
            </a>
            {fileError ? (
              <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                {fileError}
              </p>
            ) : file ? (
              <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                <span className="font-medium">{file.name}</span>
                <span className="text-slate-400">{(file.size / 1024).toFixed(0)} KB</span>
                <Button size="sm" onClick={startUpload}>
                  Upload
                </Button>
              </div>
            ) : (
              <p className="text-sm text-slate-400">Nothing selected yet.</p>
            )}
          </div>
        </Card>
      )}

      {(stage === 'uploading' || stage === 'processing') && (
        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {stage === 'uploading' ? 'Uploading your file…' : 'Sorting the return reasons…'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {stage === 'uploading'
              ? 'Keep this tab open for a moment.'
              : `${formatNumber(processed)} of ${formatNumber(totalRows)} rows processed.`}
          </p>
          <div className="mt-4">
            <ProgressBar
              value={progressValue}
              label={stage === 'uploading' ? 'Uploading' : 'Processing rows'}
            />
          </div>
          {pollError && (
            <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">{humanMessage(pollError)}</p>
          )}
        </Card>
      )}

      {stage === 'error' && (
        <ErrorState
          title="The upload did not go through"
          error={uploadError}
          onRetry={startUpload}
          className="bg-white dark:bg-slate-900"
        />
      )}

      {stage === 'done' && status && (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Upload complete
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Your returns are ready to explore.
                </p>
              </div>
              <div className="flex gap-2">
                <Link to="/dashboard">
                  <Button variant="secondary" size="sm">
                    View dashboard
                  </Button>
                </Link>
                <Button size="sm" onClick={reset}>
                  Upload another file
                </Button>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              {[
                { label: 'Rows in file', value: status.total_rows },
                { label: 'Added', value: status.inserted },
                { label: 'Skipped', value: status.skipped },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60"
                >
                  <dt className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</dt>
                  <dd className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                    {formatNumber(stat.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Rows that were skipped"
              subtitle="Fix these lines in your file and upload them again."
            />
            {status.errors && status.errors.length > 0 ? (
              <Table
                caption="Rows with problems"
                columns={[
                  {
                    key: 'row',
                    header: 'Row',
                    render: (row) => (
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {row.row}
                      </span>
                    ),
                  },
                  { key: 'message', header: 'What went wrong' },
                ]}
                rows={status.errors}
                rowKey={(row, index) => `${row.row}-${index}`}
              />
            ) : (
              <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                Every row was added successfully.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
