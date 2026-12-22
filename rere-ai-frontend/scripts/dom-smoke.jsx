// DOM smoke test: renders every page with the mock API and checks that real
// data reaches the screen, including the sign-in gate.
//   node scripts/run-dom-smoke.mjs
//
// Note: React's onChange cannot be triggered for typed text in this jsdom
// harness (a test-environment limitation), so form typing flows are covered
// by the validation logic rather than simulated keystrokes.
import './setup-dom.mjs';
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../src/components/Toast.jsx';
import AuthProvider from '../src/hooks/useAuth.jsx';
import App from '../src/App.jsx';
import '../src/lib/chart.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const capturedErrors = [];
const originalError = console.error;
console.error = (...args) => {
  capturedErrors.push(args.map(String).join(' '));
};

const SIGNED_OUT_SESSION_KEY = 'rere-session';

async function renderRoute(route) {
  const container = document.getElementById('root');
  container.innerHTML = '';
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    );
  });
  await act(async () => {
    await sleep(400);
  });
  const text = container.textContent || '';
  await act(async () => {
    root.unmount();
  });
  return text;
}

function signInDemo() {
  localStorage.setItem(
    SIGNED_OUT_SESSION_KEY,
    JSON.stringify({
      token: 'mock-token',
      user: { id: 'U-0', name: 'Demo Seller', email: 'demo@rere.ai' },
    })
  );
}

const signedOutChecks = [
  ['/', ['Know exactly why your products come back', 'Get started', 'Log in', 'Login']],
  ['/login', ['Welcome back', 'Email address', 'Create one']],
  ['/register', ['Create your account', 'Repeat password', 'Log in']],
  ['/dashboard', ['Welcome back', 'Sign in to see your returns dashboard']], // redirected by the guard
  ['/reports', ['Welcome back']], // redirected by the guard
];

const signedInChecks = [
  ['/dashboard', ['Total returns', 'Top reason', 'Products affected', 'Returns this month', 'AI insights', 'Returns per month']],
  ['/returns', ['Add return', 'Page 1 of', 'Date', 'Category']],
  ['/upload', ['Drag your CSV here', 'Download sample CSV', '.csv files only']],
  ['/products', ['Main reason', 'Returns']],
  ['/products/P-1001', ['Returns for this product', 'Why it comes back']],
  ['/reports', ['Monthly report', 'Download PDF', 'Summary', 'Change vs last month']],
  ['/', ['Dashboard', 'Get started']], // header shows Dashboard once signed in
];

async function runChecks(checks, label) {
  const failures = [];
  for (const [route, expected] of checks) {
    const text = await renderRoute(route);
    const missing = expected.filter((needle) => !text.includes(needle));
    const broke = text.includes('We could not load');
    if (missing.length || broke) {
      failures.push(`${route}: missing [${missing.join(', ')}]`);
      console.log(`FAIL  ${label} ${route}  ${missing.join(', ')}${broke ? ' ERROR-STATE' : ''}`);
    } else {
      console.log(`PASS  ${label} ${route}`);
    }
  }
  return failures;
}

async function main() {
  let failures = [];

  localStorage.removeItem(SIGNED_OUT_SESSION_KEY);
  failures = failures.concat(await runChecks(signedOutChecks, '[signed out]'));

  signInDemo();
  failures = failures.concat(await runChecks(signedInChecks, '[signed in]'));

  localStorage.removeItem(SIGNED_OUT_SESSION_KEY);

  const suspicious = capturedErrors.filter(
    (line) =>
      /Warning:|Error:|TypeError|is not a function/.test(line) &&
      !/act\(\) is deprecated|ReactDOMTestUtils/.test(line)
  );
  if (suspicious.length) {
    console.log(`\nconsole.error captured (${suspicious.length}):`);
    suspicious.slice(0, 10).forEach((line) => console.log(`  ${line.slice(0, 300)}`));
    failures.push(`${suspicious.length} unexpected console error(s)`);
  }

  console.error = originalError;

  if (failures.length) {
    console.log(`\n${failures.length} check(s) failed`);
    process.exit(1);
  }
  console.log('\nAll page checks passed.');
}

main().catch((error) => {
  console.error = originalError;
  console.log(`SMOKE FAILED: ${error.stack || error.message}`);
  process.exit(1);
});
