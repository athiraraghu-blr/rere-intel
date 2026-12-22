// Bundles scripts/dom-smoke.jsx with the real env (.env has VITE_USE_MOCKS=true)
// and runs it under node.
import { execSync } from 'node:child_process';

execSync('npx vite build --ssr scripts/dom-smoke.jsx --outDir .smoke --logLevel warn', {
  stdio: 'inherit',
});
execSync('node .smoke/dom-smoke.js', { stdio: 'inherit' });
