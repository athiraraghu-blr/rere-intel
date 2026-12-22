// jsdom environment for the DOM smoke test. Must be imported before React.
import { JSDOM } from 'jsdom';

const dom = new JSDOM(
  '<!doctype html><html><head></head><body><div id="root"></div></body></html>',
  { url: 'http://localhost:5173/', pretendToBeVisual: true }
);

const { window } = dom;

const assign = (key, value) => {
  Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
};

assign('window', window);
assign('document', window.document);
assign('navigator', window.navigator);
assign('localStorage', window.localStorage);
assign('HTMLElement', window.HTMLElement);
assign('HTMLCanvasElement', window.HTMLCanvasElement);
assign('Element', window.Element);
assign('Node', window.Node);
assign('Event', window.Event);
assign('CustomEvent', window.CustomEvent);
assign('getComputedStyle', window.getComputedStyle.bind(window));
assign('requestAnimationFrame', window.requestAnimationFrame.bind(window));
assign('cancelAnimationFrame', window.cancelAnimationFrame.bind(window));
assign('matchMedia', window.matchMedia.bind(window));
assign('devicePixelRatio', 1);
assign('IS_REACT_ACT_ENVIRONMENT', true);

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
assign('ResizeObserver', ResizeObserver);

if (!window.URL.createObjectURL) {
  window.URL.createObjectURL = () => 'blob:mock';
  window.URL.revokeObjectURL = () => {};
}

// Minimal CanvasRenderingContext2D so Chart.js can construct charts.
const makeContext = () => {
  const state = {
    canvas: { width: 300, height: 200, style: {} },
    font: '12px sans-serif',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    lineDashOffset: 0,
    shadowBlur: 0,
    shadowColor: 'transparent',
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    filter: 'none',
    direction: 'ltr',
    imageSmoothingEnabled: true,
  };

  const gradient = { addColorStop() {} };

  const methods = {
    measureText: () => ({ width: 40, actualBoundingBoxAscent: 9, actualBoundingBoxDescent: 3 }),
    getLineDash: () => [],
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => gradient,
    getImageData: () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
    isPointInPath: () => false,
    isPointInStroke: () => false,
    isContextLost: () => false,
  };

  return new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop in methods) return methods[prop];
      return () => undefined;
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
};

const context = makeContext();
window.HTMLCanvasElement.prototype.getContext = function getContext() {
  return context;
};
