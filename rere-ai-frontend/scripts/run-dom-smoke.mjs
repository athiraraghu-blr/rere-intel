// Bundles scripts/dom-smoke.jsx with mock mode forced on (regardless of .env,
// so the tests are deterministic while the app itself talks to the real backend)
// and runs it under node.
import { execSync } from 'node:child_process';

process.env.VITE_USE_MOCKS = 'true';

execSync('npx vite build --ssr scripts/dom-smoke.jsx --outDir .smoke --logLevel warn', {
  stdio: 'inherit',
});
execSync('node .smoke/dom-smoke.js', { stdio: 'inherit' });
