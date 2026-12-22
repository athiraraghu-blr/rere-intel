// DOM smoke test: renders every page with the mock API and checks that real
// data reaches the screen.   node scripts/run-dom-smoke.mjs
import './setup-dom.mjs';
import React, { useState } from 'react';
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../src/components/Toast.jsx';
import App from '../src/App.jsx';
import '../src/lib/chart.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
console.log('DEBUG typeof window at app start:', typeof window, '| document:', typeof document);

const capturedErrors = [];
const originalError = console.error;
console.error = (...args) => {
  capturedErrors.push(args.map(String).join(' '));
};

async function renderRoute(route) {
  const container = document.getElementById('root');
  container.innerHTML = '';
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </MemoryRouter>
    );
  });
  await act(async () => {
    await sleep(400);
  });
  const text = container.textContent || '';
  const html = container.innerHTML;
  await act(async () => {
    root.unmount();
  });
  return { text, html };
}

const checks = [
  ['/', ['Know exactly why your products come back', 'Get started']],
  ['/dashboard', ['Total returns', 'Products affected', 'Returns this month', 'AI insights', 'Returns per month']],
  ['/returns', ['Add return', 'Page 1 of', 'Date']],
  ['/upload', ['Drag your CSV here', 'Download sample CSV']],
  ['/products', ['Main reason', 'Returns']],
  ['/products/P-1001', ['Returns for this product']],
  ['/reports', ['Monthly report', 'Download PDF', 'Summary']],
];

function setValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(input),
    'value'
  )?.set;
  if (setter) setter.call(input, value);
  else input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function findByText(root, selector, text) {
  return Array.from(root.querySelectorAll(selector)).find((el) =>
    (el.textContent || '').trim().includes(text)
  );
}

async function testAddReturnFlow() {
  const container = document.getElementById('root');
  container.innerHTML = '';
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={['/returns']}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </MemoryRouter>
    );
  });
  await act(async () => {
    await sleep(400);
  });

  // Probe 1: controlled search input on the page (not portalled).
  await act(async () => {
    setValue(document.querySelector('#returns-search'), 'bottle');
  });
  await act(async () => {
    await sleep(600);
  });
  console.log(
    'DEBUG page input change handled:',
    document.body.textContent.includes('matching'),
    '| search value:',
    document.querySelector('#returns-search').value
  );

  const openButton = findByText(container, 'button', 'Add return');
  if (!openButton) throw new Error('Add return button not found');
  // The dialog is portalled to document.body, not the React container.
  const dialog = () => document.querySelector('[role="dialog"]');

  await act(async () => {
    openButton.click();
  });

  if (!dialog()) {
    throw new Error('Add return dialog did not open');
  }

  // Probe: type into the reason textarea on a clean dialog — the character
  // counter only updates if React's onChange ran.
  await act(async () => {
    setValue(document.querySelector('#raw_reason'), 'typed text');
  });
  console.log(
    'DEBUG counter after typing:',
    (document.body.textContent.match(/\d+\/500 characters/) || ['none'])[0]
  );

  // Submit the empty form: inline validation should block it.
  const submit = document.querySelector('#add-return-form');
  await act(async () => {
    submit.requestSubmit
      ? submit.requestSubmit()
      : submit.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await sleep(50);
  });

  const errorText = document.body.textContent;
  if (!errorText.includes('Enter the product name.')) {
    throw new Error('Validation message missing after empty submit');
  }
  if (!dialog()) {
    throw new Error('Dialog closed despite validation errors');
  }

  // Fill the form the way a user would and submit again.
  const fill = (id, value) => {
    const input = document.querySelector(`#${id}`);
    if (!input) throw new Error(`Missing field #${id}`);
    setValue(input, value);
    console.log(`DEBUG filled #${id} -> "${input.value}"`);
  };
  await act(async () => {
    fill('product_name', 'Test Product');
    fill('product_id', 'P-9999');
    fill('return_date', '2026-12-01');
    fill('quantity', '2');
    fill('raw_reason', 'Customer said the color was different');
  });
  console.log('DEBUG hint:', (document.body.textContent.match(/\d+\/500 characters/) || ['none'])[0]);
  console.log('DEBUG errors:', (document.body.textContent.match(/Enter the [a-z ]+/g) || []).join('|'));
  const inputNode = document.querySelector('#product_name');
  console.log(
    'DEBUG own value prop:',
    Object.prototype.hasOwnProperty.call(inputNode, 'value'),
    'proto desc set:',
    Boolean(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(inputNode), 'value')?.set)
  );
  const heard = [];
  document.addEventListener('input', () => heard.push('doc'), true);
  document.getElementById('root').addEventListener('input', () => heard.push('root'));
  document.querySelector('[role="dialog"]').addEventListener('input', () => heard.push('dialog'));
  await act(async () => {
    setValue(document.querySelector('#product_name'), 'Probe');
  });
  console.log('DEBUG events heard:', heard.join(',') || 'none');
  console.log(
    'DEBUG product_name now:',
    document.querySelector('#product_name').value,
    '| dialog has Probe:',
    document.body.textContent.includes('Probe')
  );

  await act(async () => {
    submit.requestSubmit
      ? submit.requestSubmit()
      : submit.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await sleep(300);
  });

  const afterText = document.body.textContent;
  if (dialog()) {
    const dialogText = (dialog().textContent || '').slice(0, 400);
    throw new Error(`Dialog stayed open after a valid save. Dialog said: ${dialogText}`);
  }
  if (!afterText.includes('Return added.')) {
    throw new Error('Success toast missing after save');
  }
  if (!afterText.includes('Test Product')) {
    throw new Error('Saved return did not appear in the table');
  }

  await act(async () => {
    root.unmount();
  });
  console.log('PASS  /returns add-return flow (validation, save, toast)');
}

async function probeControlledInput() {
  const container = document.getElementById('root');
  container.innerHTML = '';
  const root = createRoot(container);
  const Probe = () => {
    const [value, setValueState] = useState('');
    return (
      <div>
        <input
          id="probe-input"
          value={value}
          onChange={(event) => {
            window.__probeChange = (window.__probeChange || 0) + 1;
            window.__probeLastValue = event.target.value;
            setValueState(event.target.value);
          }}
          onMouseDown={() => {
            window.__probeMouseDown = (window.__probeMouseDown || 0) + 1;
          }}
          onFocus={() => {
            window.__probeFocus = (window.__probeFocus || 0) + 1;
          }}
        />
        <span id="probe-value">{value}</span>
      </div>
    );
  };
  await act(async () => {
    root.render(<Probe />);
  });

  const probeInput = document.querySelector('#probe-input');
  const nativeSetter = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(probeInput),
    'value'
  )?.set;

  const attempt = async (label, fn) => {
    const trackerBefore = probeInput._valueTracker
      ? probeInput._valueTracker.getValue()
      : '<none>';
    await act(async () => {
      fn();
    });
    const seen = document.querySelector('#probe-value').textContent;
    console.log(
      `DEBUG attempt ${label} -> ${JSON.stringify(seen)} | tracker before: ${JSON.stringify(
        trackerBefore
      )} after: ${JSON.stringify(
        probeInput._valueTracker ? probeInput._valueTracker.getValue() : '<none>'
      )} | dom value: ${JSON.stringify(probeInput.value)}`
    );
    await act(async () => {
      nativeSetter.call(probeInput, '');
      probeInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };

  await attempt('proto-setter + input', () => {
    nativeSetter.call(probeInput, 'hello');
    probeInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await attempt('instance-setter + input', () => {
    probeInput.value = 'world';
    probeInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await attempt('proto-setter + change', () => {
    nativeSetter.call(probeInput, 'again');
    probeInput.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
  await attempt('proto-setter + input + isTrusted-ish', () => {
    nativeSetter.call(probeInput, 'last');
    const evt = new window.Event('input', { bubbles: true, cancelable: true });
    probeInput.dispatchEvent(evt);
  });
  await attempt('proto-setter + click', () => {
    nativeSetter.call(probeInput, 'clicked');
    probeInput.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  console.log(
    'DEBUG onChange fired:',
    window.__probeChange || 0,
    '| last seen value:',
    window.__probeLastValue
  );
  const probeDiv = document.createElement('div');
  probeDiv.setAttribute('oninput', 'return;');
  console.log(
    'DEBUG isEventSupported(input):',
    'oninput' in document || typeof probeDiv.oninput === 'function',
    '| oninput in document:',
    'oninput' in document,
    '| div.oninput type:',
    typeof probeDiv.oninput
  );
  await act(async () => {
    probeInput.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    probeInput.dispatchEvent(new window.FocusEvent('focus', { bubbles: false }));
  });
  console.log(
    'DEBUG other handlers on input -> mousedown:',
    window.__probeMouseDown || 0,
    'focus:',
    window.__probeFocus || 0
  );
  await act(async () => {
    root.unmount();
  });
  return seen;
}

async function main() {
  await probeControlledInput();
  const failures = [];
  for (const [route, expected] of checks) {
    const { text } = await renderRoute(route);
    const missing = expected.filter((needle) => !text.includes(needle));
    const broke = text.includes('We could not load');
    if (missing.length || broke) {
      failures.push(`${route}: missing [${missing.join(', ')}]${broke ? ' + error state shown' : ''}`);
      console.log(`FAIL  ${route}  ${missing.join(', ')}${broke ? ' ERROR-STATE' : ''}`);
    } else {
      console.log(`PASS  ${route}`);
    }
  }

  try {
    await testAddReturnFlow();
  } catch (error) {
    failures.push(`add-return flow: ${error.message}`);
    console.log(`FAIL  add-return flow  ${error.message}`);
  }

  const suspicious = capturedErrors.filter((line) =>
    /Warning:|Error:|TypeError|is not a function|undefined/.test(line)
  );
  if (suspicious.length) {
    console.log(`\nconsole.error captured (${suspicious.length}):`);
    suspicious.slice(0, 10).forEach((line) => console.log(`  ${line.slice(0, 300)}`));
  }

  console.error = originalError;

  if (failures.length) {
    console.log(`\n${failures.length} page check(s) failed`);
    process.exit(1);
  }
  console.log('\nAll page checks passed.');
}

main().catch((error) => {
  console.error = originalError;
  console.log(`SMOKE FAILED: ${error.stack || error.message}`);
  process.exit(1);
});
