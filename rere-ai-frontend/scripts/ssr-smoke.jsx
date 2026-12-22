// Renders every route to a string so obvious runtime errors show up
// without a browser:  npx vite build --ssr scripts/ssr-smoke.jsx --outDir .smoke
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../src/components/Toast.jsx';
import App from '../src/App.jsx';
import '../src/lib/chart.js';

const routes = [
  '/',
  '/dashboard',
  '/returns',
  '/upload',
  '/products',
  '/products/P-1001',
  '/reports',
  '/nope',
];

let failed = false;
routes.forEach((route) => {
  try {
    const html = renderToString(
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </MemoryRouter>
    );
    if (!html || html.length < 200) throw new Error('suspiciously short output');
    console.log(`PASS  ${route}  (${html.length} chars)`);
  } catch (error) {
    failed = true;
    console.log(`FAIL  ${route}  ${error.message}`);
  }
});

if (failed) process.exit(1);
