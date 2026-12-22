import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { JSDOM } from "jsdom";
import { createContext, useState, useRef, useCallback, useMemo, useContext, useEffect } from "react";
import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import { Link, NavLink, useLocation, Outlet, useNavigate, useSearchParams, useParams, Routes, Route, Navigate, MemoryRouter } from "react-router-dom";
import { Doughnut, Line } from "react-chartjs-2";
import { createPortal } from "react-dom";
import { Chart, ArcElement, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler } from "chart.js";
const dom = new JSDOM(
  '<!doctype html><html><head></head><body><div id="root"></div></body></html>',
  { url: "http://localhost:5173/", pretendToBeVisual: true }
);
const { window: window$1 } = dom;
const assign = (key, value) => {
  Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
};
assign("window", window$1);
assign("document", window$1.document);
assign("navigator", window$1.navigator);
assign("localStorage", window$1.localStorage);
assign("HTMLElement", window$1.HTMLElement);
assign("HTMLCanvasElement", window$1.HTMLCanvasElement);
assign("Element", window$1.Element);
assign("Node", window$1.Node);
assign("Event", window$1.Event);
assign("CustomEvent", window$1.CustomEvent);
assign("getComputedStyle", window$1.getComputedStyle.bind(window$1));
assign("requestAnimationFrame", window$1.requestAnimationFrame.bind(window$1));
assign("cancelAnimationFrame", window$1.cancelAnimationFrame.bind(window$1));
assign("matchMedia", window$1.matchMedia.bind(window$1));
assign("devicePixelRatio", 1);
assign("IS_REACT_ACT_ENVIRONMENT", true);
class ResizeObserver {
  observe() {
  }
  unobserve() {
  }
  disconnect() {
  }
}
assign("ResizeObserver", ResizeObserver);
if (!window$1.URL.createObjectURL) {
  window$1.URL.createObjectURL = () => "blob:mock";
  window$1.URL.revokeObjectURL = () => {
  };
}
const makeContext = () => {
  const state = {
    canvas: { width: 300, height: 200, style: {} },
    font: "12px sans-serif",
    textAlign: "start",
    textBaseline: "alphabetic",
    fillStyle: "#000",
    strokeStyle: "#000",
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    lineCap: "butt",
    lineJoin: "miter",
    miterLimit: 10,
    lineDashOffset: 0,
    shadowBlur: 0,
    shadowColor: "transparent",
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    filter: "none",
    direction: "ltr",
    imageSmoothingEnabled: true
  };
  const gradient = { addColorStop() {
  } };
  const methods = {
    measureText: () => ({ width: 40, actualBoundingBoxAscent: 9, actualBoundingBoxDescent: 3 }),
    getLineDash: () => [],
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => gradient,
    getImageData: () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
    isPointInPath: () => false,
    isPointInStroke: () => false,
    isContextLost: () => false
  };
  return new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop in methods) return methods[prop];
      return () => void 0;
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    }
  });
};
const context = makeContext();
window$1.HTMLCanvasElement.prototype.getContext = function getContext() {
  return context;
};
const ToastContext = createContext(null);
const STYLES = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100",
  error: "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100",
  info: "border-brand-200 bg-brand-50 text-brand-900 dark:border-brand-800 dark:bg-brand-950 dark:text-brand-100"
};
const ICONS = {
  success: "M5 13l4 4L19 7",
  error: "M6 18L18 6M6 6l12 12",
  info: "M13 16h-1v-4h-1m1-4h.01"
};
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);
  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);
  const show = useCallback(
    (message, type = "info") => {
      counter.current += 1;
      const id = counter.current;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismiss(id), 4500);
      return id;
    },
    [dismiss]
  );
  const value = useMemo(
    () => ({
      show,
      success: (message) => show(message, "success"),
      error: (message) => show(message, "error"),
      info: (message) => show(message, "info"),
      dismiss
    }),
    [show, dismiss]
  );
  return /* @__PURE__ */ jsxs(ToastContext.Provider, { value, children: [
    children,
    /* @__PURE__ */ jsx(
      "div",
      {
        "aria-live": "polite",
        "aria-atomic": "false",
        className: "pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end",
        children: toasts.map((toast) => /* @__PURE__ */ jsxs(
          "div",
          {
            className: `pointer-events-auto flex max-w-sm animate-fade-in items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${STYLES[toast.type]}`,
            children: [
              /* @__PURE__ */ jsx(
                "svg",
                {
                  "aria-hidden": "true",
                  className: "mt-0.5 h-4 w-4 shrink-0",
                  viewBox: "0 0 24 24",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: "2",
                  children: /* @__PURE__ */ jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: ICONS[toast.type] })
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "flex-1", children: toast.message }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => dismiss(toast.id),
                  "aria-label": "Dismiss notification",
                  className: "rounded p-0.5 opacity-60 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current",
                  children: /* @__PURE__ */ jsx("svg", { "aria-hidden": "true", className: "h-4 w-4", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ jsx("path", { strokeLinecap: "round", d: "M6 18L18 6M6 6l12 12" }) })
                }
              )
            ]
          },
          toast.id
        ))
      }
    )
  ] });
}
function useToast() {
  const context2 = useContext(ToastContext);
  if (!context2) throw new Error("useToast must be used inside a ToastProvider");
  return context2;
}
const logo = "/assets/logo-DnTB1_ar.png";
const NAV_ITEMS = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
      }
    )
  },
  {
    to: "/returns",
    label: "Returns",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3"
      }
    )
  },
  {
    to: "/upload",
    label: "Upload",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
      }
    )
  },
  {
    to: "/products",
    label: "Products",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"
      }
    )
  },
  {
    to: "/reports",
    label: "Reports",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
      }
    )
  }
];
function Sidebar() {
  return /* @__PURE__ */ jsxs("aside", { className: "fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex", children: [
    /* @__PURE__ */ jsx("div", { className: "flex h-16 items-center px-4", children: /* @__PURE__ */ jsx(
      Link,
      {
        to: "/",
        className: "rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
        "aria-label": "ReRe AI home",
        children: /* @__PURE__ */ jsx("img", { src: logo, alt: "ReRe AI", className: "h-10 w-auto rounded-lg" })
      }
    ) }),
    /* @__PURE__ */ jsx("nav", { "aria-label": "Main navigation", className: "flex-1 space-y-1 px-3 py-4", children: NAV_ITEMS.map((item) => /* @__PURE__ */ jsxs(
      NavLink,
      {
        to: item.to,
        className: ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${isActive ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"}`,
        children: [
          /* @__PURE__ */ jsx(
            "svg",
            {
              "aria-hidden": "true",
              className: "h-5 w-5 shrink-0",
              viewBox: "0 0 24 24",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.7",
              children: item.icon
            }
          ),
          item.label
        ]
      },
      item.to
    )) }),
    /* @__PURE__ */ jsx("div", { className: "border-t border-slate-200 px-4 py-4 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500", children: "ReRe AI — understand your returns" })
  ] });
}
function BottomNav() {
  return /* @__PURE__ */ jsx(
    "nav",
    {
      "aria-label": "Main navigation",
      className: "fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-800 dark:bg-slate-900 lg:hidden",
      children: NAV_ITEMS.map((item) => /* @__PURE__ */ jsxs(
        NavLink,
        {
          to: item.to,
          className: ({ isActive }) => `flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 ${isActive ? "text-brand-600 dark:text-brand-400" : "text-slate-500 dark:text-slate-400"}`,
          children: [
            /* @__PURE__ */ jsx(
              "svg",
              {
                "aria-hidden": "true",
                className: "h-5 w-5",
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "1.7",
                children: item.icon
              }
            ),
            /* @__PURE__ */ jsx("span", { children: item.label })
          ]
        },
        item.to
      ))
    }
  );
}
function Banner({ visible, message, onRetry }) {
  if (!visible) return null;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      role: "alert",
      className: "relative z-40 flex flex-wrap items-center justify-center gap-3 bg-accent-600 px-4 py-2 text-center text-sm font-medium text-white",
      children: [
        /* @__PURE__ */ jsx("span", { children: message }),
        onRetry && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: onRetry,
            className: "rounded-md border border-white/40 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
            children: "Check again"
          }
        )
      ]
    }
  );
}
class ApiError extends Error {
  constructor(message, { code = "unknown", status = 0 } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}
const NETWORK_MESSAGE = "Can't reach the ReRe AI server. Check that it is running.";
function toApiError(error) {
  if (error instanceof ApiError) return error;
  if (error && error.name === "TypeError") {
    return new ApiError(NETWORK_MESSAGE, { code: "network", status: 0 });
  }
  return new ApiError(
    error && error.message || "Something went wrong. Please try again.",
    { code: "unknown", status: 0 }
  );
}
const baseUrl = String("http://localhost:8000/api").replace(
  /\/+$/,
  ""
);
const mockMode = String("true").toLowerCase() === "true";
const SERVER_STATUS_EVENT = "rere:server-status";
function emitServerStatus(reachable) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(SERVER_STATUS_EVENT, { detail: { reachable } })
  );
}
function onServerStatus(listener) {
  const handler = (event) => listener(event.detail.reachable);
  window.addEventListener(SERVER_STATUS_EVENT, handler);
  return () => window.removeEventListener(SERVER_STATUS_EVENT, handler);
}
function apiUrl(path) {
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
function withQuery(path, query) {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === void 0 || value === null || value === "") return;
    params.append(key, String(value));
  });
  const qs = params.toString();
  return qs ? `${path}${path.includes("?") ? "&" : "?"}${qs}` : path;
}
async function readErrorBody(response) {
  try {
    const body = await response.json();
    if (body && body.error && body.error.message) {
      return new ApiError(body.error.message, {
        code: body.error.code || "error",
        status: response.status
      });
    }
  } catch {
  }
  if (response.status >= 500) {
    return new ApiError("The server had a problem. Please try again in a moment.", {
      code: "server_error",
      status: response.status
    });
  }
  return new ApiError("That request could not be completed. Please try again.", {
    code: "request_failed",
    status: response.status
  });
}
async function request(path, options = {}) {
  var _a;
  const { method = "GET", query, body, formData, signal, raw = false } = options;
  const fullPath = withQuery(path, query);
  if (mockMode) {
    const { handleMock } = await import("./assets/mockData-D7S5Hyfw.js");
    return handleMock(method, fullPath, { body, raw });
  }
  let response;
  try {
    const headers = {};
    let payload;
    if (formData) {
      payload = formData;
    } else if (body !== void 0) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    response = await fetch(apiUrl(fullPath), {
      method,
      headers,
      body: payload,
      signal
    });
  } catch (error) {
    emitServerStatus(false);
    if (error && error.name === "AbortError") throw error;
    throw new ApiError(NETWORK_MESSAGE, { code: "network", status: 0 });
  }
  emitServerStatus(true);
  if (raw) return response;
  if (response.status === 204) return null;
  if (!response.ok) throw await readErrorBody(response);
  if ((_a = response.headers.get("content-type")) == null ? void 0 : _a.includes("application/json")) {
    return response.json();
  }
  return response.text();
}
const get = (path, options = {}) => request(path, { ...options, method: "GET" });
const post = (path, options = {}) => request(path, { ...options, method: "POST" });
const del = (path, options = {}) => request(path, { ...options, method: "DELETE" });
async function getBlob(path, options = {}) {
  const fullPath = withQuery(path, options.query);
  if (mockMode) {
    const { handleMock } = await import("./assets/mockData-D7S5Hyfw.js");
    return handleMock("GET", fullPath);
  }
  let response;
  try {
    response = await fetch(apiUrl(fullPath));
  } catch {
    emitServerStatus(false);
    throw new ApiError(NETWORK_MESSAGE, { code: "network", status: 0 });
  }
  emitServerStatus(true);
  if (!response.ok) throw await readErrorBody(response);
  return response.blob();
}
function checkHealth() {
  return get("/health");
}
const STORAGE_KEY = "rere-theme";
function getStoredTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
function storeTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
  }
}
function applyTheme(theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}
function initialTheme() {
  if (typeof window === "undefined") return "light";
  const stored = getStoredTheme();
  if (stored === "dark" || stored === "light") return stored;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
const UNREACHABLE_MESSAGE = "Can't reach the ReRe AI server. Check that it is running.";
function Layout() {
  const [theme, setTheme] = useState(initialTheme);
  const [reachable, setReachable] = useState(true);
  const location = useLocation();
  useEffect(() => {
    applyTheme(theme);
    storeTheme(theme);
  }, [theme]);
  useEffect(() => {
    if (mockMode) return void 0;
    const unsubscribe = onServerStatus(setReachable);
    let alive = true;
    const check = async () => {
      try {
        await checkHealth();
        if (alive) setReachable(true);
      } catch (error) {
        if (alive && error && error.code === "network") setReachable(false);
        else if (alive) setReachable(true);
      }
    };
    check();
    const timer = setInterval(check, 3e4);
    return () => {
      alive = false;
      unsubscribe();
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);
  const toggleTheme = () => setTheme((prev) => prev === "dark" ? "light" : "dark");
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-200", children: [
    /* @__PURE__ */ jsx(
      "a",
      {
        href: "#main-content",
        className: "sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-brand-700 focus:shadow-lg",
        children: "Skip to main content"
      }
    ),
    /* @__PURE__ */ jsx(Banner, { visible: !reachable, message: UNREACHABLE_MESSAGE, onRetry: () => checkHealth().catch(() => {
    }) }),
    /* @__PURE__ */ jsx(Sidebar, {}),
    /* @__PURE__ */ jsxs("div", { className: "lg:pl-64", children: [
      /* @__PURE__ */ jsxs("header", { className: "sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90", children: [
        /* @__PURE__ */ jsx(
          Link,
          {
            to: "/",
            className: "flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:hidden",
            "aria-label": "ReRe AI home",
            children: /* @__PURE__ */ jsx("img", { src: logo, alt: "ReRe AI", className: "h-9 w-auto rounded-md" })
          }
        ),
        /* @__PURE__ */ jsx("p", { className: "hidden text-sm text-slate-500 dark:text-slate-400 lg:block", children: "Small changes, fewer returns." }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: toggleTheme,
            "aria-label": theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
            className: "rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
            children: theme === "dark" ? /* @__PURE__ */ jsx("svg", { "aria-hidden": "true", className: "h-5 w-5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", children: /* @__PURE__ */ jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" }) }) : /* @__PURE__ */ jsx("svg", { "aria-hidden": "true", className: "h-5 w-5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", children: /* @__PURE__ */ jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" }) })
          }
        )
      ] }),
      /* @__PURE__ */ jsx(
        "main",
        {
          id: "main-content",
          className: "mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12",
          children: /* @__PURE__ */ jsx(Outlet, {})
        }
      )
    ] }),
    /* @__PURE__ */ jsx(BottomNav, {})
  ] });
}
const FEATURES = [
  {
    title: "Upload a CSV",
    body: "Drop in the export from your shop and every row is read in seconds — no manual typing.",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
      }
    )
  },
  {
    title: "Reasons sorted for you",
    body: "Return reasons are grouped into clear categories automatically, so patterns show up right away.",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"
      }
    )
  },
  {
    title: "Insights in plain English",
    body: "Short, practical notes tell you what is driving returns this month — no jargon, just what to fix.",
    icon: /* @__PURE__ */ jsx(
      "path",
      {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
      }
    )
  }
];
function Landing() {
  return /* @__PURE__ */ jsxs("div", { className: "flex min-h-screen flex-col bg-slate-950 text-slate-100", children: [
    /* @__PURE__ */ jsxs("header", { className: "mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6", children: [
      /* @__PURE__ */ jsx("img", { src: logo, alt: "ReRe AI", className: "h-11 w-auto rounded-lg" }),
      /* @__PURE__ */ jsx(
        Link,
        {
          to: "/dashboard",
          className: "rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
          children: "Open app"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("main", { className: "mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxs("section", { className: "flex flex-col items-center py-16 text-center sm:py-24", children: [
        /* @__PURE__ */ jsx("p", { className: "mb-4 rounded-full border border-brand-500/40 bg-brand-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-300", children: "For small online sellers" }),
        /* @__PURE__ */ jsx("h1", { className: "max-w-3xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl", children: "Know exactly why your products come back." }),
        /* @__PURE__ */ jsx("p", { className: "mt-5 max-w-xl text-base text-slate-400 sm:text-lg", children: "ReRe AI turns your return reasons into clear categories and plain-English advice, so you can fix the cause instead of guessing." }),
        /* @__PURE__ */ jsxs("div", { className: "mt-8 flex flex-wrap items-center justify-center gap-4", children: [
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/dashboard",
              className: "rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
              children: "Get started"
            }
          ),
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/upload",
              className: "rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
              children: "Upload a CSV"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("section", { "aria-labelledby": "features-heading", className: "pb-20", children: [
        /* @__PURE__ */ jsx("h2", { id: "features-heading", className: "sr-only", children: "What ReRe AI does" }),
        /* @__PURE__ */ jsx("div", { className: "grid gap-6 sm:grid-cols-3", children: FEATURES.map((feature) => /* @__PURE__ */ jsxs(
          "div",
          {
            className: "rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-left transition hover:border-brand-600/60",
            children: [
              /* @__PURE__ */ jsx("div", { className: "mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600/20 text-brand-400", children: /* @__PURE__ */ jsx(
                "svg",
                {
                  "aria-hidden": "true",
                  className: "h-6 w-6",
                  viewBox: "0 0 24 24",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: "1.7",
                  children: feature.icon
                }
              ) }),
              /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold text-white", children: feature.title }),
              /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-relaxed text-slate-400", children: feature.body })
            ]
          },
          feature.title
        )) })
      ] })
    ] }),
    /* @__PURE__ */ jsx("footer", { className: "border-t border-slate-900", children: /* @__PURE__ */ jsxs("div", { className: "mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6", children: [
      /* @__PURE__ */ jsxs("p", { children: [
        "© ",
        (/* @__PURE__ */ new Date()).getFullYear(),
        " ReRe AI. Understand your returns, reduce them."
      ] }),
      /* @__PURE__ */ jsxs("nav", { "aria-label": "Footer", className: "flex gap-5", children: [
        /* @__PURE__ */ jsx(Link, { to: "/dashboard", className: "transition hover:text-slate-300", children: "Dashboard" }),
        /* @__PURE__ */ jsx(Link, { to: "/upload", className: "transition hover:text-slate-300", children: "Upload" }),
        /* @__PURE__ */ jsx(Link, { to: "/reports", className: "transition hover:text-slate-300", children: "Reports" })
      ] })
    ] }) })
  ] });
}
function Card({ className = "", children, ...props }) {
  return /* @__PURE__ */ jsx(
    "div",
    {
      className: `rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`,
      ...props,
      children
    }
  );
}
function CardHeader({ title, subtitle, actions, id }) {
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800", children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("h2", { id, className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: title }),
      subtitle && /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-sm text-slate-500 dark:text-slate-400", children: subtitle })
    ] }),
    actions && /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2", children: actions })
  ] });
}
const VARIANTS = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-brand-500 shadow-sm",
  secondary: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600 dark:hover:bg-slate-700 focus-visible:ring-slate-400",
  ghost: "bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus-visible:ring-slate-400",
  danger: "bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500 shadow-sm"
};
const SIZES = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base"
};
function Spinner({ className = "" }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className: `h-4 w-4 animate-spin ${className}`,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ jsx("circle", { className: "opacity-25", cx: "12", cy: "12", r: "10", stroke: "currentColor", strokeWidth: "4" }),
        /* @__PURE__ */ jsx("path", { className: "opacity-75", fill: "currentColor", d: "M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" })
      ]
    }
  );
}
function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  children,
  type = "button",
  disabled,
  ...props
}) {
  return /* @__PURE__ */ jsxs(
    "button",
    {
      type,
      disabled: disabled || loading,
      "aria-busy": loading || void 0,
      className: `inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`,
      ...props,
      children: [
        loading && /* @__PURE__ */ jsx(Spinner, {}),
        children
      ]
    }
  );
}
function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-US");
}
function formatPercent(value, decimals = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0%";
  return `${n.toFixed(decimals).replace(/\.0$/, "")}%`;
}
function formatDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return String(iso);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec"
  ];
  return `${d} ${months[m - 1]} ${y}`;
}
function formatMonth(month) {
  if (!month) return "—";
  const [y, m] = String(month).split("-").map(Number);
  if (!y || !m) return String(month);
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
  ];
  return `${months[m - 1]} ${y}`;
}
function shortMonth(month) {
  if (!month) return "";
  const [y, m] = String(month).split("-").map(Number);
  if (!m) return String(month);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[m - 1]} ${String(y).slice(2)}`;
}
function topReasonLabel(item) {
  if (!item) return "—";
  if (typeof item === "string") return item;
  return item.label || item.reason || item.raw_reason || item.name || "—";
}
function topReasonCount(item) {
  if (!item || typeof item === "string") return null;
  const value = item.count ?? item.total ?? item.quantity;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}
function humanMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  return error.message || fallback;
}
function ErrorState({
  error,
  title = "We could not load this",
  onRetry,
  className = ""
}) {
  return /* @__PURE__ */ jsxs(
    "div",
    {
      role: "alert",
      className: `flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-6 py-10 text-center dark:border-rose-900/60 dark:bg-rose-950/30 ${className}`,
      children: [
        /* @__PURE__ */ jsx(
          "svg",
          {
            "aria-hidden": "true",
            className: "mb-3 h-8 w-8 text-rose-500",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "1.8",
            children: /* @__PURE__ */ jsx(
              "path",
              {
                strokeLinecap: "round",
                strokeLinejoin: "round",
                d: "M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              }
            )
          }
        ),
        /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: title }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 max-w-md text-sm text-slate-700 dark:text-slate-300", children: humanMessage(error) }),
        onRetry && /* @__PURE__ */ jsx(Button, { variant: "secondary", className: "mt-4", onClick: onRetry, children: "Try again" })
      ]
    }
  );
}
function Skeleton({ className = "", rounded = "rounded-lg" }) {
  return /* @__PURE__ */ jsx(
    "div",
    {
      "aria-hidden": "true",
      className: `animate-pulse bg-slate-200 dark:bg-slate-800 ${rounded} ${className}`
    }
  );
}
function SkeletonText({ lines = 3, className = "" }) {
  return /* @__PURE__ */ jsx("div", { className: `space-y-2 ${className}`, "aria-hidden": "true", children: Array.from({ length: lines }).map((_, i) => /* @__PURE__ */ jsx(
    Skeleton,
    {
      className: `h-4 ${i === lines - 1 ? "w-2/3" : "w-full"}`,
      rounded: "rounded"
    },
    i
  )) });
}
function SkeletonCard({ className = "" }) {
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: `rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 ${className}`,
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-24", rounded: "rounded" }),
        /* @__PURE__ */ jsx(Skeleton, { className: "mt-3 h-8 w-32" }),
        /* @__PURE__ */ jsx(Skeleton, { className: "mt-3 h-3 w-40", rounded: "rounded" })
      ]
    }
  );
}
function SkeletonCards({ count = 4, className = "" }) {
  return /* @__PURE__ */ jsx("div", { className: `grid gap-4 sm:grid-cols-2 xl:grid-cols-4 ${className}`, children: Array.from({ length: count }).map((_, i) => /* @__PURE__ */ jsx(SkeletonCard, {}, i)) });
}
function SkeletonTable({ rows = 6, cols = 5, className = "" }) {
  return /* @__PURE__ */ jsxs("div", { className: `space-y-3 ${className}`, "aria-hidden": "true", children: [
    /* @__PURE__ */ jsx(Skeleton, { className: "h-8 w-full" }),
    Array.from({ length: rows }).map((_, r) => /* @__PURE__ */ jsx("div", { className: "flex gap-4", children: Array.from({ length: cols }).map((__, c) => /* @__PURE__ */ jsx(Skeleton, { className: "h-5 flex-1", rounded: "rounded" }, c)) }, r))
  ] });
}
function SkeletonChart({ className = "" }) {
  return /* @__PURE__ */ jsxs("div", { className: `space-y-4 ${className}`, "aria-hidden": "true", children: [
    /* @__PURE__ */ jsx(Skeleton, { className: "h-5 w-48", rounded: "rounded" }),
    /* @__PURE__ */ jsx(Skeleton, { className: "h-56 w-full" }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
      /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-16", rounded: "rounded" }),
      /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-16", rounded: "rounded" }),
      /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-16", rounded: "rounded" })
    ] })
  ] });
}
function ChartCard({
  title,
  subtitle,
  actions,
  loading,
  error,
  onRetry,
  empty = false,
  emptyMessage = "No data to chart yet.",
  children,
  className = ""
}) {
  return /* @__PURE__ */ jsxs(Card, { className, children: [
    /* @__PURE__ */ jsx(CardHeader, { title, subtitle, actions }),
    /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
      loading && /* @__PURE__ */ jsx(SkeletonChart, {}),
      !loading && error && /* @__PURE__ */ jsx(ErrorState, { error, onRetry, className: "border-0 bg-transparent p-4 dark:bg-transparent" }),
      !loading && !error && empty && /* @__PURE__ */ jsx("p", { className: "py-10 text-center text-sm text-slate-500 dark:text-slate-400", children: emptyMessage }),
      !loading && !error && !empty && children
    ] })
  ] });
}
function EmptyState({
  title = "Nothing here yet",
  message,
  action,
  icon,
  className = ""
}) {
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: `flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-800/40 ${className}`,
      children: [
        icon && /* @__PURE__ */ jsx(
          "div",
          {
            "aria-hidden": "true",
            className: "mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm dark:bg-slate-900 dark:text-brand-400",
            children: icon
          }
        ),
        /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: title }),
        message && /* @__PURE__ */ jsx("p", { className: "mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400", children: message }),
        action && /* @__PURE__ */ jsx("div", { className: "mt-4 flex flex-wrap justify-center gap-3", children: action })
      ]
    }
  );
}
function useApi(fetcher, deps = [], options = {}) {
  const { enabled = true, immediate = true, keepPreviousData = false } = options;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled && immediate);
  const [error, setError] = useState(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!enabled) return null;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const result = await fetcherRef.current();
        if (aliveRef.current) {
          setData(result);
          if (!silent) setLoading(false);
        }
        return result;
      } catch (err) {
        if (aliveRef.current) {
          setError(toApiError(err));
          if (!silent) setLoading(false);
        }
        return null;
      }
    },
    [enabled]
  );
  const reload = useCallback(() => load({ silent: false }), [load]);
  const refresh = useCallback(() => load({ silent: true }), [load]);
  useEffect(() => {
    if (!enabled || !immediate) return;
    let cancelled = false;
    (async () => {
      if (cancelled) return;
      await load();
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, immediate, load, ...deps]);
  const setDataPublic = useCallback((updater) => {
    setData((prev) => typeof updater === "function" ? updater(prev) : updater);
  }, []);
  return {
    data,
    loading: loading && (!keepPreviousData || data === null),
    error,
    reload,
    refresh,
    setData: setDataPublic
  };
}
function getSummary() {
  return get("/analytics/summary");
}
function getProducts() {
  return get("/analytics/products");
}
function getTrends(splitByCategory = false) {
  return get("/analytics/trends", { query: { split_by_category: splitByCategory } });
}
function getInsights() {
  return get("/insights");
}
function refreshInsights() {
  return post("/insights/refresh");
}
const PALETTE = [
  "#2563eb",
  // brand blue
  "#0ea5e9",
  "#14b8a6",
  "#8b5cf6",
  "#f59e0b",
  // accent
  "#ef4444",
  "#22c55e",
  "#64748b",
  "#ec4899",
  "#84cc16"
];
function categoryColor(category, index = 0) {
  const key = String(category || "");
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = hash * 31 + key.charCodeAt(i) >>> 0;
  }
  if (key) return PALETTE[hash % PALETTE.length];
  return PALETTE[index % PALETTE.length];
}
function tallyCategories(rows = []) {
  const counts = /* @__PURE__ */ new Map();
  rows.forEach((row) => {
    const key = row.category || "other";
    const entry = counts.get(key) || { category: key, label: row.category_label || row.label || key, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  });
  return Array.from(counts.values()).sort((a, b) => b.count - a.count);
}
function SummaryCard({ label, value, hint, loading }) {
  return /* @__PURE__ */ jsxs(Card, { className: "p-5", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-slate-500 dark:text-slate-400", children: label }),
    loading ? /* @__PURE__ */ jsx("div", { className: "mt-3 h-8 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" }) : /* @__PURE__ */ jsx("p", { className: "mt-2 truncate text-2xl font-bold text-slate-900 dark:text-white", title: String(value), children: value }),
    /* @__PURE__ */ jsx("p", { className: "mt-1 truncate text-xs text-slate-400 dark:text-slate-500", children: hint })
  ] });
}
function InsightsPanel({ summary, onAddReturn }) {
  var _a;
  const { data, loading, error, reload, setData } = useApi(getInsights);
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const result = await refreshInsights();
      setData(result);
    } catch {
      reload();
    } finally {
      setRefreshing(false);
    }
  };
  const status = data == null ? void 0 : data.status;
  const items = ((data == null ? void 0 : data.items) || []).slice(0, 5);
  return /* @__PURE__ */ jsxs(Card, { className: "h-full", children: [
    /* @__PURE__ */ jsx(
      CardHeader,
      {
        title: "AI insights",
        subtitle: (data == null ? void 0 : data.generated_at) ? `Last updated ${formatDate(String(data.generated_at).slice(0, 10))}` : "Plain-English notes about your returns",
        actions: /* @__PURE__ */ jsx(
          Button,
          {
            variant: "secondary",
            size: "sm",
            loading: refreshing,
            onClick: handleRefresh,
            disabled: status === "not_configured",
            children: "Refresh insights"
          }
        )
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
      loading && /* @__PURE__ */ jsx(SkeletonText, { lines: 4 }),
      !loading && error && /* @__PURE__ */ jsx(ErrorState, { error, onRetry: reload }),
      !loading && !error && status === "not_configured" && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-accent-300 bg-accent-50 p-4 text-sm text-accent-700 dark:border-accent-700/60 dark:bg-accent-700/10 dark:text-accent-300", children: [
        /* @__PURE__ */ jsx("p", { className: "font-semibold", children: "AI insights need a Gemini API key" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1", children: "Add the key to the ReRe AI server and insights will appear here. Your numbers below are still up to date:" }),
        /* @__PURE__ */ jsxs("ul", { className: "mt-3 space-y-1.5 text-slate-700 dark:text-slate-300", children: [
          /* @__PURE__ */ jsxs("li", { children: [
            "Total returns: ",
            /* @__PURE__ */ jsx("strong", { children: formatNumber(summary == null ? void 0 : summary.total_returns) })
          ] }),
          /* @__PURE__ */ jsxs("li", { children: [
            "Top reason: ",
            /* @__PURE__ */ jsx("strong", { children: topReasonLabel((_a = summary == null ? void 0 : summary.top_reasons) == null ? void 0 : _a[0]) })
          ] }),
          /* @__PURE__ */ jsxs("li", { children: [
            "Products affected: ",
            /* @__PURE__ */ jsx("strong", { children: formatNumber(summary == null ? void 0 : summary.products_affected) })
          ] }),
          /* @__PURE__ */ jsxs("li", { children: [
            "Returns this month: ",
            /* @__PURE__ */ jsx("strong", { children: formatNumber(summary == null ? void 0 : summary.returns_this_month) })
          ] })
        ] })
      ] }),
      !loading && !error && status === "empty" && /* @__PURE__ */ jsxs("div", { className: "rounded-lg bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300", children: [
        /* @__PURE__ */ jsx("p", { className: "font-medium", children: "No insights yet" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1", children: "Once a few returns are recorded, insights will be written here." }),
        /* @__PURE__ */ jsx(Button, { size: "sm", className: "mt-3", onClick: onAddReturn, children: "Add a return" })
      ] }),
      !loading && !error && status !== "not_configured" && status !== "empty" && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("ul", { className: "space-y-3", children: items.map((item, index) => /* @__PURE__ */ jsxs("li", { className: "flex gap-3 text-sm text-slate-700 dark:text-slate-300", children: [
          /* @__PURE__ */ jsx(
            "span",
            {
              "aria-hidden": "true",
              className: "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500"
            }
          ),
          /* @__PURE__ */ jsx("span", { children: item })
        ] }, index)) }),
        /* @__PURE__ */ jsxs("div", { className: "mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500", children: [
          /* @__PURE__ */ jsxs("span", { children: [
            items.length,
            " insights"
          ] }),
          /* @__PURE__ */ jsx(Link, { to: "/reports", className: "font-medium text-brand-600 hover:underline dark:text-brand-400", children: "See the monthly report" })
        ] })
      ] })
    ] })
  ] });
}
function Dashboard() {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i;
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("");
  const summary = useApi(getSummary);
  const trends = useApi(() => getTrends(Boolean(selectedCategory)), [selectedCategory]);
  const data = summary.data;
  const loading = summary.loading;
  const error = summary.error;
  const categories = (data == null ? void 0 : data.categories) || [];
  const totalReturns = (data == null ? void 0 : data.total_returns) ?? 0;
  const isEmpty = !loading && !error && totalReturns === 0;
  const donutData = {
    labels: categories.map((c) => c.label),
    datasets: [
      {
        data: categories.map((c) => c.count),
        backgroundColor: categories.map((c, i) => categoryColor(c.category, i)),
        borderWidth: 0,
        hoverOffset: 8
      }
    ]
  };
  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "64%",
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 11 } }
      },
      tooltip: {
        callbacks: {
          label: (context2) => {
            const category = categories[context2.dataIndex] || {};
            return ` ${category.label}: ${formatNumber(category.count)} returns (${formatPercent(
              category.percentage
            )})`;
          }
        }
      }
    }
  };
  const trendLabels = (((_a = trends.data) == null ? void 0 : _a.months) || []).map(shortMonth);
  const selectedLabel = ((_b = categories.find((c) => c.category === selectedCategory)) == null ? void 0 : _b.label) || "All returns";
  const series = selectedCategory ? ((_d = (_c = trends.data) == null ? void 0 : _c.by_category) == null ? void 0 : _d[selectedCategory]) || [] : ((_e = trends.data) == null ? void 0 : _e.total) || [];
  const lineData = {
    labels: trendLabels,
    datasets: [
      {
        label: selectedCategory ? selectedLabel : "All returns",
        data: series,
        borderColor: selectedCategory ? categoryColor(selectedCategory) : "#2563eb",
        backgroundColor: selectedCategory ? `${categoryColor(selectedCategory)}22` : "#2563eb22",
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: 2
      }
    ]
  };
  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 11 } }
      },
      tooltip: {
        callbacks: {
          label: (context2) => ` ${context2.dataset.label}: ${formatNumber(context2.parsed.y)} returns`
        }
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 }, maxRotation: 0 } },
      y: {
        beginAtZero: true,
        ticks: { precision: 0, font: { size: 11 } },
        grid: { color: "rgba(148, 163, 184, 0.15)" }
      }
    }
  };
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-6 flex flex-wrap items-end justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-2xl font-bold text-slate-900 dark:text-white", children: "Dashboard" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: "A quick look at what is driving your returns." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
        /* @__PURE__ */ jsx(Link, { to: "/upload", children: /* @__PURE__ */ jsx(Button, { variant: "secondary", size: "sm", children: "Upload CSV" }) }),
        /* @__PURE__ */ jsx(Button, { size: "sm", onClick: () => navigate("/returns?add=1"), children: "Add a return" })
      ] })
    ] }),
    error && /* @__PURE__ */ jsx(ErrorState, { error, onRetry: summary.reload }),
    !error && /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-2 xl:grid-cols-4", children: [
        /* @__PURE__ */ jsx(
          SummaryCard,
          {
            label: "Total returns",
            loading,
            value: formatNumber(totalReturns),
            hint: "All time"
          }
        ),
        /* @__PURE__ */ jsx(
          SummaryCard,
          {
            label: "Top reason",
            loading,
            value: topReasonLabel((_f = data == null ? void 0 : data.top_reasons) == null ? void 0 : _f[0]),
            hint: topReasonCount((_g = data == null ? void 0 : data.top_reasons) == null ? void 0 : _g[0]) !== null ? `${formatNumber(topReasonCount((_h = data == null ? void 0 : data.top_reasons) == null ? void 0 : _h[0]))} returns` : "Most common reason"
          }
        ),
        /* @__PURE__ */ jsx(
          SummaryCard,
          {
            label: "Products affected",
            loading,
            value: formatNumber(data == null ? void 0 : data.products_affected),
            hint: "With at least one return"
          }
        ),
        /* @__PURE__ */ jsx(
          SummaryCard,
          {
            label: "Returns this month",
            loading,
            value: formatNumber(data == null ? void 0 : data.returns_this_month),
            hint: "So far this month"
          }
        )
      ] }),
      loading && /* @__PURE__ */ jsxs("div", { className: "mt-6 grid gap-6 lg:grid-cols-2", children: [
        /* @__PURE__ */ jsx(Card, { className: "p-5", children: /* @__PURE__ */ jsx(SkeletonChart, {}) }),
        /* @__PURE__ */ jsx(Card, { className: "p-5", children: /* @__PURE__ */ jsx(SkeletonChart, {}) })
      ] }),
      isEmpty && /* @__PURE__ */ jsx("div", { className: "mt-6", children: /* @__PURE__ */ jsx(
        EmptyState,
        {
          title: "No returns recorded yet",
          message: "Upload a CSV of your returns or add one by hand — your charts and insights will appear here right away.",
          action: /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(Link, { to: "/upload", children: /* @__PURE__ */ jsx(Button, { children: "Upload a CSV" }) }),
            /* @__PURE__ */ jsx(Button, { variant: "secondary", onClick: () => navigate("/returns?add=1"), children: "Add a return" })
          ] })
        }
      ) }),
      !loading && !isEmpty && /* @__PURE__ */ jsxs("div", { className: "mt-6 grid gap-6 lg:grid-cols-2", children: [
        /* @__PURE__ */ jsx(
          ChartCard,
          {
            title: "Returns by category",
            subtitle: "Click a legend entry to show or hide a category",
            empty: categories.length === 0,
            emptyMessage: "No categories to show yet.",
            children: /* @__PURE__ */ jsx("div", { className: "h-72", children: /* @__PURE__ */ jsx(Doughnut, { data: donutData, options: donutOptions }) })
          }
        ),
        /* @__PURE__ */ jsx(
          ChartCard,
          {
            title: "Returns per month",
            subtitle: "Last 12 months",
            actions: /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-sm", children: [
              /* @__PURE__ */ jsx("span", { className: "sr-only sm:not-sr-only sm:text-slate-500 dark:sm:text-slate-400", children: "Category" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: selectedCategory,
                  onChange: (event) => setSelectedCategory(event.target.value),
                  className: "select-input py-1.5 text-sm",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "", children: "All categories" }),
                    categories.map((category) => /* @__PURE__ */ jsx("option", { value: category.category, children: category.label }, category.category))
                  ]
                }
              )
            ] }),
            loading: trends.loading,
            error: trends.error,
            onRetry: trends.reload,
            empty: (((_i = trends.data) == null ? void 0 : _i.months) || []).length === 0,
            emptyMessage: "No monthly data yet.",
            children: /* @__PURE__ */ jsx("div", { className: "h-72", children: /* @__PURE__ */ jsx(Line, { data: lineData, options: lineOptions }) })
          }
        )
      ] }),
      !loading && /* @__PURE__ */ jsx("div", { className: "mt-6", children: /* @__PURE__ */ jsx(InsightsPanel, { summary: data, onAddReturn: () => navigate("/returns?add=1") }) })
    ] })
  ] });
}
function Table({
  columns = [],
  rows = [],
  rowKey = (row, index) => row.id ?? index,
  onRowClick,
  caption,
  className = "",
  cellClassName = ""
}) {
  const interactive = Boolean(onRowClick);
  return /* @__PURE__ */ jsx("div", { className: `overflow-x-auto ${className}`, children: /* @__PURE__ */ jsxs("table", { className: "w-full min-w-[560px] border-collapse text-left text-sm", children: [
    caption && /* @__PURE__ */ jsx("caption", { className: "sr-only", children: caption }),
    /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { className: "border-b border-slate-200 dark:border-slate-700", children: columns.map((column) => /* @__PURE__ */ jsx(
      "th",
      {
        scope: "col",
        className: `whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 ${column.headerClassName || ""}`,
        children: column.header
      },
      column.key
    )) }) }),
    /* @__PURE__ */ jsx("tbody", { children: rows.map((row, index) => /* @__PURE__ */ jsx(
      "tr",
      {
        onClick: interactive ? () => onRowClick(row) : void 0,
        onKeyDown: interactive ? (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onRowClick(row);
          }
        } : void 0,
        tabIndex: interactive ? 0 : void 0,
        className: `border-b border-slate-100 text-slate-700 last:border-0 dark:border-slate-800 dark:text-slate-300 ${interactive ? "cursor-pointer transition hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 dark:hover:bg-slate-800/60 dark:focus-visible:bg-slate-800/60" : ""}`,
        children: columns.map((column) => /* @__PURE__ */ jsx(
          "td",
          {
            className: `px-4 py-3 align-middle ${cellClassName} ${column.className || ""}`,
            children: column.render ? column.render(row, index) : row[column.key]
          },
          column.key
        ))
      },
      rowKey(row, index)
    )) })
  ] }) });
}
function Modal({ open, onClose, title, description, children, footer, size = "md" }) {
  const panelRef = useRef(null);
  const previouslyFocused = useRef(null);
  useEffect(() => {
    var _a;
    if (!open) return void 0;
    previouslyFocused.current = document.activeElement;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTarget = (_a = panelRef.current) == null ? void 0 : _a.querySelector(
      'input:not([type="hidden"]), textarea, select, button'
    );
    focusTarget == null ? void 0 : focusTarget.focus();
    return () => {
      var _a2, _b;
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      (_b = (_a2 = previouslyFocused.current) == null ? void 0 : _a2.focus) == null ? void 0 : _b.call(_a2);
    };
  }, [open, onClose]);
  if (!open) return null;
  const width = size === "lg" ? "max-w-2xl" : "max-w-md";
  return createPortal(
    /* @__PURE__ */ jsx(
      "div",
      {
        className: "fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4",
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) onClose();
        },
        children: /* @__PURE__ */ jsxs(
          "div",
          {
            ref: panelRef,
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "modal-title",
            "aria-describedby": description ? "modal-description" : void 0,
            className: `flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl ${width} animate-fade-in`,
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800", children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("h2", { id: "modal-title", className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: title }),
                  description && /* @__PURE__ */ jsx("p", { id: "modal-description", className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: description })
                ] }),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onClose,
                    "aria-label": "Close dialog",
                    className: "rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-slate-800 dark:hover:text-slate-200",
                    children: /* @__PURE__ */ jsx("svg", { "aria-hidden": "true", className: "h-5 w-5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ jsx("path", { strokeLinecap: "round", d: "M6 18L18 6M6 6l12 12" }) })
                  }
                )
              ] }),
              /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto px-5 py-4", children }),
              footer && /* @__PURE__ */ jsx("div", { className: "flex flex-wrap justify-end gap-3 border-t border-slate-100 px-5 py-4 dark:border-slate-800", children: footer })
            ]
          }
        )
      }
    ),
    document.body
  );
}
function listReturns(params = {}) {
  return get("/returns", {
    query: {
      page: params.page,
      page_size: params.page_size,
      product_id: params.product_id,
      category: params.category,
      date_from: params.date_from,
      date_to: params.date_to,
      search: params.search
    }
  });
}
function createReturn(payload) {
  return post("/returns", { body: payload });
}
function deleteReturn(id) {
  return del(`/returns/${encodeURIComponent(id)}`);
}
const EMPTY_FORM = {
  product_name: "",
  product_id: "",
  order_id: "",
  return_date: "",
  quantity: "1",
  raw_reason: ""
};
function validate(form) {
  const errors = {};
  if (!form.product_name.trim()) errors.product_name = "Enter the product name.";
  if (!form.product_id.trim()) errors.product_id = "Enter the product ID.";
  if (!form.return_date) errors.return_date = "Choose the return date.";
  const quantity = Number(form.quantity);
  if (!form.quantity || !Number.isInteger(quantity) || quantity < 1) {
    errors.quantity = "Quantity must be a whole number of 1 or more.";
  }
  if (!form.raw_reason.trim()) errors.raw_reason = "Enter the return reason.";
  else if (form.raw_reason.length > 500) errors.raw_reason = "Keep the reason under 500 characters.";
  return errors;
}
function Field({ label, error, hint, children, htmlFor }) {
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsx("label", { className: "field-label", htmlFor, children: label }),
    children,
    error ? /* @__PURE__ */ jsx("p", { className: "field-error", role: "alert", children: error }) : hint ? /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-400", children: hint }) : null
  ] });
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
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: void 0 }));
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
        order_id: form.order_id.trim() || void 0,
        return_date: form.return_date,
        quantity: Number(form.quantity),
        raw_reason: form.raw_reason.trim()
      });
      toast.success("Return added.");
      onSaved();
      onClose();
    } catch (error) {
      setSubmitError(humanMessage(error));
    } finally {
      setSubmitting(false);
    }
  };
  return /* @__PURE__ */ jsx(
    Modal,
    {
      open,
      onClose,
      title: "Add a return",
      description: "Record a single return by hand.",
      footer: /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Button, { variant: "secondary", onClick: onClose, disabled: submitting, children: "Cancel" }),
        /* @__PURE__ */ jsx(Button, { type: "submit", form: "add-return-form", loading: submitting, children: "Save return" })
      ] }),
      children: /* @__PURE__ */ jsxs("form", { id: "add-return-form", onSubmit: handleSubmit, noValidate: true, className: "space-y-4", children: [
        submitError && /* @__PURE__ */ jsx("p", { role: "alert", className: "rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300", children: submitError }),
        /* @__PURE__ */ jsx(Field, { label: "Product name", error: errors.product_name, htmlFor: "product_name", children: /* @__PURE__ */ jsx(
          "input",
          {
            id: "product_name",
            className: "field-input",
            value: form.product_name,
            onChange: (event) => setField("product_name", event.target.value),
            placeholder: "Canvas Tote Bag",
            autoComplete: "off"
          }
        ) }),
        /* @__PURE__ */ jsx(Field, { label: "Product ID", error: errors.product_id, htmlFor: "product_id", children: /* @__PURE__ */ jsx(
          "input",
          {
            id: "product_id",
            className: "field-input",
            value: form.product_id,
            onChange: (event) => setField("product_id", event.target.value),
            placeholder: "P-1001",
            autoComplete: "off"
          }
        ) }),
        /* @__PURE__ */ jsx(Field, { label: "Order ID (optional)", htmlFor: "order_id", children: /* @__PURE__ */ jsx(
          "input",
          {
            id: "order_id",
            className: "field-input",
            value: form.order_id,
            onChange: (event) => setField("order_id", event.target.value),
            placeholder: "ORD-5001",
            autoComplete: "off"
          }
        ) }),
        /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsx(Field, { label: "Return date", error: errors.return_date, htmlFor: "return_date", children: /* @__PURE__ */ jsx(
            "input",
            {
              id: "return_date",
              type: "date",
              className: "field-input",
              value: form.return_date,
              onChange: (event) => setField("return_date", event.target.value)
            }
          ) }),
          /* @__PURE__ */ jsx(Field, { label: "Quantity", error: errors.quantity, htmlFor: "quantity", children: /* @__PURE__ */ jsx(
            "input",
            {
              id: "quantity",
              type: "number",
              min: "1",
              step: "1",
              className: "field-input",
              value: form.quantity,
              onChange: (event) => setField("quantity", event.target.value)
            }
          ) })
        ] }),
        /* @__PURE__ */ jsx(
          Field,
          {
            label: "Reason for the return",
            error: errors.raw_reason,
            htmlFor: "raw_reason",
            hint: `${form.raw_reason.length}/500 characters`,
            children: /* @__PURE__ */ jsx(
              "textarea",
              {
                id: "raw_reason",
                rows: 4,
                maxLength: 500,
                className: "field-input resize-y",
                value: form.raw_reason,
                onChange: (event) => setField("raw_reason", event.target.value),
                placeholder: "What did the customer say? e.g. Runs smaller than the size chart"
              }
            )
          }
        )
      ] })
    }
  );
}
function ConfirmDeleteModal({ row, onClose, onConfirm, busy }) {
  const toast = useToast();
  const handleConfirm = async () => {
    try {
      await onConfirm();
      toast.success("Return deleted.");
    } catch (error) {
      toast.error(humanMessage(error));
    }
  };
  return /* @__PURE__ */ jsx(
    Modal,
    {
      open: Boolean(row),
      onClose,
      title: "Delete this return?",
      description: "This cannot be undone.",
      footer: /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Button, { variant: "secondary", onClick: onClose, disabled: busy, children: "Cancel" }),
        /* @__PURE__ */ jsx(Button, { variant: "danger", loading: busy, onClick: handleConfirm, children: "Delete return" })
      ] }),
      children: row && /* @__PURE__ */ jsxs("div", { className: "text-sm text-slate-600 dark:text-slate-300", children: [
        /* @__PURE__ */ jsxs("p", { children: [
          /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900 dark:text-white", children: row.product_name }),
          " ",
          "returned on ",
          formatDate(row.return_date),
          "."
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "mt-2 italic", children: [
          "“",
          row.raw_reason,
          "”"
        ] })
      ] })
    }
  );
}
function Returns() {
  var _a, _b, _c, _d;
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [product, setProduct] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [addOpen, setAddOpen] = useState(searchParams.get("add") === "1");
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleting, setDeleting] = useState(false);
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
    () => listReturns({
      page,
      page_size: pageSize,
      search: search || void 0,
      category: category || void 0,
      product_id: product || void 0,
      date_from: dateFrom || void 0,
      date_to: dateTo || void 0
    }),
    [page, pageSize, search, category, product, dateFrom, dateTo]
  );
  const categories = ((_a = summary.data) == null ? void 0 : _a.categories) || [];
  const productOptions = ((_b = products.data) == null ? void 0 : _b.items) || [];
  const items = ((_c = rows.data) == null ? void 0 : _c.items) || [];
  const total = ((_d = rows.data) == null ? void 0 : _d.total) ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters = Boolean(search || category || product || dateFrom || dateTo);
  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setProduct("");
    setDateFrom("");
    setDateTo("");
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
    if (searchParams.get("add")) {
      const next = new URLSearchParams(searchParams);
      next.delete("add");
      setSearchParams(next, { replace: true });
    }
  };
  const columns = useMemo(
    () => [
      {
        key: "return_date",
        header: "Date",
        render: (row) => /* @__PURE__ */ jsx("span", { className: "whitespace-nowrap text-slate-900 dark:text-slate-100", children: formatDate(row.return_date) })
      },
      {
        key: "product_name",
        header: "Product",
        render: (row) => /* @__PURE__ */ jsxs("div", { className: "min-w-[140px]", children: [
          /* @__PURE__ */ jsx("p", { className: "font-medium text-slate-900 dark:text-slate-100", children: row.product_name }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-400", children: row.product_id })
        ] })
      },
      {
        key: "raw_reason",
        header: "Reason",
        render: (row) => /* @__PURE__ */ jsx(
          "p",
          {
            className: "max-w-[260px] truncate text-slate-600 dark:text-slate-300",
            title: row.raw_reason,
            children: row.raw_reason
          }
        )
      },
      {
        key: "category",
        header: "Category",
        render: (row) => /* @__PURE__ */ jsx("span", { className: "inline-flex whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300", children: row.label || row.category })
      },
      {
        key: "quantity",
        header: "Qty",
        className: "text-center",
        render: (row) => /* @__PURE__ */ jsx("span", { className: "font-medium", children: row.quantity })
      },
      {
        key: "actions",
        header: /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Actions" }),
        className: "text-right",
        headerClassName: "text-right",
        render: (row) => /* @__PURE__ */ jsx(
          Button,
          {
            variant: "ghost",
            size: "sm",
            className: "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40",
            onClick: (event) => {
              event.stopPropagation();
              setDeleteRow(row);
            },
            "aria-label": `Delete return for ${row.product_name} on ${formatDate(row.return_date)}`,
            children: "Delete"
          }
        )
      }
    ],
    []
  );
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-6 flex flex-wrap items-end justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-2xl font-bold text-slate-900 dark:text-white", children: "Returns" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: "Every recorded return, with the reason the customer gave." })
      ] }),
      /* @__PURE__ */ jsx(Button, { onClick: () => setAddOpen(true), children: "Add return" })
    ] }),
    /* @__PURE__ */ jsxs(Card, { className: "mb-6 p-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "grid gap-3 md:grid-cols-2 xl:grid-cols-5", children: [
        /* @__PURE__ */ jsxs("div", { className: "xl:col-span-2", children: [
          /* @__PURE__ */ jsx("label", { className: "field-label", htmlFor: "returns-search", children: "Search" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              id: "returns-search",
              type: "search",
              className: "field-input",
              placeholder: "Search product, reason or order",
              value: searchInput,
              onChange: (event) => setSearchInput(event.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "field-label", htmlFor: "returns-category", children: "Category" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              id: "returns-category",
              className: "select-input",
              value: category,
              onChange: (event) => {
                setCategory(event.target.value);
                setPage(1);
              },
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "All categories" }),
                categories.map((item) => /* @__PURE__ */ jsx("option", { value: item.category, children: item.label }, item.category))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "field-label", htmlFor: "returns-product", children: "Product" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              id: "returns-product",
              className: "select-input",
              value: product,
              onChange: (event) => {
                setProduct(event.target.value);
                setPage(1);
              },
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "All products" }),
                productOptions.map((item) => /* @__PURE__ */ jsx("option", { value: item.product_id, children: item.product_name }, item.product_id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2 xl:grid-cols-1", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "field-label", htmlFor: "returns-from", children: "From" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                id: "returns-from",
                type: "date",
                className: "field-input",
                value: dateFrom,
                onChange: (event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "field-label", htmlFor: "returns-to", children: "To" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                id: "returns-to",
                type: "date",
                className: "field-input",
                value: dateTo,
                onChange: (event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }
              }
            )
          ] })
        ] })
      ] }),
      hasFilters && /* @__PURE__ */ jsxs("div", { className: "mt-3 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 dark:text-slate-400", children: [
          formatNumber(total),
          " matching ",
          total === 1 ? "return" : "returns"
        ] }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: resetFilters, children: "Clear filters" })
      ] })
    ] }),
    rows.error && /* @__PURE__ */ jsx(ErrorState, { error: rows.error, onRetry: rows.reload }),
    !rows.error && rows.loading && !rows.data && /* @__PURE__ */ jsx(SkeletonTable, { rows: 6, cols: 6 }),
    !rows.error && !(rows.loading && !rows.data) && /* @__PURE__ */ jsx(Card, { children: items.length === 0 ? /* @__PURE__ */ jsx("div", { className: "p-5", children: /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: hasFilters ? "No returns match these filters" : "No returns yet",
        message: hasFilters ? "Try widening the date range or clearing the filters." : "Add your first return by hand, or upload a CSV of your existing returns.",
        action: hasFilters ? /* @__PURE__ */ jsx(Button, { variant: "secondary", onClick: resetFilters, children: "Clear filters" }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(Button, { onClick: () => setAddOpen(true), children: "Add a return" }),
          /* @__PURE__ */ jsx(Link, { to: "/upload", children: /* @__PURE__ */ jsx(Button, { variant: "secondary", children: "Upload CSV" }) })
        ] })
      }
    ) }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(
        Table,
        {
          caption: "Returns list",
          columns,
          rows: items,
          rowKey: (row) => row.id
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400", children: [
          /* @__PURE__ */ jsx("label", { htmlFor: "page-size", children: "Rows" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              id: "page-size",
              className: "select-input w-20 py-1.5",
              value: pageSize,
              onChange: (event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              },
              children: [10, 25, 50].map((size) => /* @__PURE__ */ jsx("option", { value: size, children: size }, size))
            }
          ),
          /* @__PURE__ */ jsxs("span", { className: "hidden sm:inline", children: [
            formatNumber(total),
            " total"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            Button,
            {
              variant: "secondary",
              size: "sm",
              disabled: page <= 1,
              onClick: () => setPage((prev) => Math.max(1, prev - 1)),
              children: "Previous"
            }
          ),
          /* @__PURE__ */ jsxs("span", { className: "text-sm text-slate-600 dark:text-slate-300", children: [
            "Page ",
            page,
            " of ",
            totalPages
          ] }),
          /* @__PURE__ */ jsx(
            Button,
            {
              variant: "secondary",
              size: "sm",
              disabled: page >= totalPages,
              onClick: () => setPage((prev) => Math.min(totalPages, prev + 1)),
              children: "Next"
            }
          )
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ jsx(
      AddReturnModal,
      {
        open: addOpen,
        onClose: closeAdd,
        onSaved: () => {
          rows.reload();
          summary.reload();
        }
      }
    ),
    /* @__PURE__ */ jsx(
      ConfirmDeleteModal,
      {
        row: deleteRow,
        busy: deleting,
        onClose: () => setDeleteRow(null),
        onConfirm: handleDelete
      }
    ),
    /* @__PURE__ */ jsx("span", { className: "sr-only", "aria-live": "polite", children: rows.loading ? "Loading returns" : "" })
  ] });
}
function usePolling(callback, intervalMs, options = {}) {
  const { enabled = true, immediate = true } = options;
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  const runningRef = useRef(false);
  useEffect(() => {
    if (!enabled) return void 0;
    let stopped = false;
    let timer = null;
    const tick = async () => {
      if (stopped || runningRef.current) return;
      runningRef.current = true;
      try {
        const result = await callbackRef.current();
        if (result === false) {
          stopped = true;
          if (timer) clearInterval(timer);
        }
      } catch {
      } finally {
        runningRef.current = false;
      }
    };
    if (immediate) tick();
    timer = setInterval(tick, intervalMs);
    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
    };
  }, [enabled, immediate, intervalMs]);
}
function uploadReturnsFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/returns/upload", { method: "POST", formData });
}
function getUploadStatus(jobId) {
  return get(`/upload/${encodeURIComponent(jobId)}/status`);
}
const MAX_SIZE_MB = 5;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
function validateFile(file) {
  if (!file) return "Choose a file first.";
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return "Only .csv files can be uploaded. Export your returns as CSV and try again.";
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `That file is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The limit is ${MAX_SIZE_MB} MB — try splitting it into smaller parts.`;
  }
  return null;
}
function ProgressBar({ value, label }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-1.5 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300", children: [
      /* @__PURE__ */ jsx("span", { children: label }),
      /* @__PURE__ */ jsxs("span", { children: [
        percent,
        "%"
      ] })
    ] }),
    /* @__PURE__ */ jsx(
      "div",
      {
        role: "progressbar",
        "aria-valuenow": percent,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-label": label,
        className: "h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800",
        children: /* @__PURE__ */ jsx(
          "div",
          {
            className: "h-full rounded-full bg-brand-600 transition-all duration-500",
            style: { width: `${percent}%` }
          }
        )
      }
    )
  ] });
}
function Upload() {
  const toast = useToast();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState("idle");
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
    setStage("uploading");
    setUploadError(null);
    setPollError(null);
    setStatus(null);
    try {
      const result = await uploadReturnsFile(file);
      setJobId(result.job_id);
      setStage("processing");
    } catch (error) {
      setUploadError(error);
      setStage("error");
    }
  };
  usePolling(
    async () => {
      try {
        const next = await getUploadStatus(jobId);
        setStatus(next);
        setPollError(null);
        if (next.categorization_done) {
          setStage("done");
          toast.success("Upload finished and reasons were sorted.");
          return false;
        }
      } catch (error) {
        setPollError(error);
      }
      return void 0;
    },
    2e3,
    { enabled: stage === "processing" && Boolean(jobId), immediate: true }
  );
  const reset = () => {
    setFile(null);
    setFileError(null);
    setStage("idle");
    setUploadError(null);
    setJobId(null);
    setStatus(null);
    setPollError(null);
    if (inputRef.current) inputRef.current.value = "";
  };
  const processed = ((status == null ? void 0 : status.inserted) ?? 0) + ((status == null ? void 0 : status.skipped) ?? 0);
  const totalRows = (status == null ? void 0 : status.total_rows) ?? 0;
  const progressValue = stage === "uploading" ? 40 : totalRows > 0 ? Math.min(100, processed / totalRows * 100) : 10;
  return /* @__PURE__ */ jsxs("div", { className: "mx-auto max-w-3xl", children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-6", children: [
      /* @__PURE__ */ jsx("h1", { className: "text-2xl font-bold text-slate-900 dark:text-white", children: "Upload returns" }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: "Upload a CSV of your returns and ReRe AI will sort every reason into a category for you." })
    ] }),
    stage === "idle" && /* @__PURE__ */ jsxs(Card, { children: [
      /* @__PURE__ */ jsxs(
        "div",
        {
          onDragOver: (event) => {
            event.preventDefault();
            setDragging(true);
          },
          onDragLeave: () => setDragging(false),
          onDrop: (event) => {
            var _a;
            event.preventDefault();
            setDragging(false);
            chooseFile((_a = event.dataTransfer.files) == null ? void 0 : _a[0]);
          },
          className: `m-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${dragging ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20" : "border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40"}`,
          children: [
            /* @__PURE__ */ jsx(
              "svg",
              {
                "aria-hidden": "true",
                className: "mb-4 h-10 w-10 text-brand-500",
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "1.6",
                children: /* @__PURE__ */ jsx(
                  "path",
                  {
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    d: "M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                  }
                )
              }
            ),
            /* @__PURE__ */ jsx("p", { className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: "Drag your CSV here" }),
            /* @__PURE__ */ jsxs("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: [
              ".csv files only, up to ",
              MAX_SIZE_MB,
              " MB"
            ] }),
            /* @__PURE__ */ jsx(
              "input",
              {
                ref: inputRef,
                id: "returns-file",
                type: "file",
                accept: ".csv",
                className: "sr-only",
                onChange: (event) => {
                  var _a;
                  return chooseFile((_a = event.target.files) == null ? void 0 : _a[0]);
                }
              }
            ),
            /* @__PURE__ */ jsx(Button, { className: "mt-4", variant: "secondary", onClick: () => {
              var _a;
              return (_a = inputRef.current) == null ? void 0 : _a.click();
            }, children: "Choose a file" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3 px-5 pb-5", children: [
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "/sample-returns.csv",
            download: true,
            className: "text-sm font-medium text-brand-600 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400",
            children: "Download sample CSV"
          }
        ),
        fileError ? /* @__PURE__ */ jsx("p", { role: "alert", className: "text-sm font-medium text-rose-600 dark:text-rose-400", children: fileError }) : file ? /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300", children: [
          /* @__PURE__ */ jsx("span", { className: "font-medium", children: file.name }),
          /* @__PURE__ */ jsxs("span", { className: "text-slate-400", children: [
            (file.size / 1024).toFixed(0),
            " KB"
          ] }),
          /* @__PURE__ */ jsx(Button, { size: "sm", onClick: startUpload, children: "Upload" })
        ] }) : /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-400", children: "Nothing selected yet." })
      ] })
    ] }),
    (stage === "uploading" || stage === "processing") && /* @__PURE__ */ jsxs(Card, { className: "p-5", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: stage === "uploading" ? "Uploading your file…" : "Sorting the return reasons…" }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: stage === "uploading" ? "Keep this tab open for a moment." : `${formatNumber(processed)} of ${formatNumber(totalRows)} rows processed.` }),
      /* @__PURE__ */ jsx("div", { className: "mt-4", children: /* @__PURE__ */ jsx(
        ProgressBar,
        {
          value: progressValue,
          label: stage === "uploading" ? "Uploading" : "Processing rows"
        }
      ) }),
      pollError && /* @__PURE__ */ jsx("p", { className: "mt-3 text-sm text-rose-600 dark:text-rose-400", children: humanMessage(pollError) })
    ] }),
    stage === "error" && /* @__PURE__ */ jsx(
      ErrorState,
      {
        title: "The upload did not go through",
        error: uploadError,
        onRetry: startUpload,
        className: "bg-white dark:bg-slate-900"
      }
    ),
    stage === "done" && status && /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
      /* @__PURE__ */ jsxs(Card, { className: "p-5", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h2", { className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: "Upload complete" }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: "Your returns are ready to explore." })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
            /* @__PURE__ */ jsx(Link, { to: "/dashboard", children: /* @__PURE__ */ jsx(Button, { variant: "secondary", size: "sm", children: "View dashboard" }) }),
            /* @__PURE__ */ jsx(Button, { size: "sm", onClick: reset, children: "Upload another file" })
          ] })
        ] }),
        /* @__PURE__ */ jsx("dl", { className: "mt-5 grid gap-4 sm:grid-cols-3", children: [
          { label: "Rows in file", value: status.total_rows },
          { label: "Added", value: status.inserted },
          { label: "Skipped", value: status.skipped }
        ].map((stat) => /* @__PURE__ */ jsxs(
          "div",
          {
            className: "rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60",
            children: [
              /* @__PURE__ */ jsx("dt", { className: "text-sm text-slate-500 dark:text-slate-400", children: stat.label }),
              /* @__PURE__ */ jsx("dd", { className: "mt-1 text-2xl font-bold text-slate-900 dark:text-white", children: formatNumber(stat.value) })
            ]
          },
          stat.label
        )) })
      ] }),
      /* @__PURE__ */ jsxs(Card, { children: [
        /* @__PURE__ */ jsx(
          CardHeader,
          {
            title: "Rows that were skipped",
            subtitle: "Fix these lines in your file and upload them again."
          }
        ),
        status.errors && status.errors.length > 0 ? /* @__PURE__ */ jsx(
          Table,
          {
            caption: "Rows with problems",
            columns: [
              {
                key: "row",
                header: "Row",
                render: (row) => /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900 dark:text-slate-100", children: row.row })
              },
              { key: "message", header: "What went wrong" }
            ],
            rows: status.errors,
            rowKey: (row, index) => `${row.row}-${index}`
          }
        ) : /* @__PURE__ */ jsx("p", { className: "p-5 text-sm text-slate-500 dark:text-slate-400", children: "Every row was added successfully." })
      ] })
    ] })
  ] });
}
function Products() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi(getProducts);
  const items = (data == null ? void 0 : data.items) || [];
  const columns = [
    {
      key: "product_name",
      header: "Product",
      render: (row) => /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "font-medium text-slate-900 dark:text-slate-100", children: row.product_name }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-400", children: row.product_id })
      ] })
    },
    {
      key: "return_count",
      header: "Returns",
      render: (row) => /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 dark:text-slate-100", children: formatNumber(row.return_count) })
    },
    {
      key: "dominant_label",
      header: "Main reason",
      render: (row) => /* @__PURE__ */ jsx("span", { className: "inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300", children: row.dominant_label || row.dominant_category || "—" })
    },
    {
      key: "open",
      header: /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Open" }),
      className: "text-right",
      headerClassName: "text-right",
      render: () => /* @__PURE__ */ jsx("span", { className: "text-sm font-medium text-brand-600 dark:text-brand-400", children: "View returns →" })
    }
  ];
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-6", children: [
      /* @__PURE__ */ jsx("h1", { className: "text-2xl font-bold text-slate-900 dark:text-white", children: "Products" }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: "Which products come back most, and the main reason why." })
    ] }),
    error && /* @__PURE__ */ jsx(ErrorState, { error, onRetry: reload }),
    !error && loading && !data && /* @__PURE__ */ jsx(SkeletonTable, { rows: 6, cols: 4 }),
    !error && !(loading && !data) && /* @__PURE__ */ jsx(Card, { children: items.length === 0 ? /* @__PURE__ */ jsx("div", { className: "p-5", children: /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No products yet",
        message: "Once returns are recorded, each product will appear here with its main return reason."
      }
    ) }) : /* @__PURE__ */ jsx(
      Table,
      {
        caption: "Products by number of returns",
        columns,
        rows: items,
        rowKey: (row) => row.product_id,
        onRowClick: (row) => navigate(`/products/${encodeURIComponent(row.product_id)}`)
      }
    ) })
  ] });
}
function ProductDetail() {
  var _a, _b, _c, _d;
  const { productId } = useParams();
  const products = useApi(getProducts);
  const returns = useApi(
    () => listReturns({ product_id: productId, page_size: 100 }),
    [productId]
  );
  const product = (((_a = products.data) == null ? void 0 : _a.items) || []).find((item) => item.product_id === productId) || null;
  const items = ((_b = returns.data) == null ? void 0 : _b.items) || [];
  const productName = (product == null ? void 0 : product.product_name) || ((_c = items[0]) == null ? void 0 : _c.product_name) || productId;
  const categoryTotals = tallyCategories(items);
  const totalReturns = (product == null ? void 0 : product.return_count) ?? ((_d = returns.data) == null ? void 0 : _d.total) ?? items.length;
  const chartData = {
    labels: categoryTotals.map((entry) => entry.label),
    datasets: [
      {
        data: categoryTotals.map((entry) => entry.count),
        backgroundColor: categoryTotals.map((entry, i) => categoryColor(entry.category, i)),
        borderWidth: 0,
        hoverOffset: 6
      }
    ]
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "60%",
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, boxWidth: 8, padding: 12, font: { size: 11 } }
      },
      tooltip: {
        callbacks: {
          label: (context2) => {
            const entry = categoryTotals[context2.dataIndex] || {};
            return ` ${entry.label}: ${formatNumber(entry.count)} returns (${formatPercent(
              totalReturns > 0 ? entry.count / totalReturns * 100 : 0
            )})`;
          }
        }
      }
    }
  };
  const columns = [
    {
      key: "return_date",
      header: "Date",
      render: (row) => /* @__PURE__ */ jsx("span", { className: "whitespace-nowrap text-slate-900 dark:text-slate-100", children: formatDate(row.return_date) })
    },
    {
      key: "raw_reason",
      header: "Reason",
      render: (row) => /* @__PURE__ */ jsx("p", { className: "max-w-[320px] truncate text-slate-600 dark:text-slate-300", title: row.raw_reason, children: row.raw_reason })
    },
    {
      key: "category",
      header: "Category",
      render: (row) => /* @__PURE__ */ jsx("span", { className: "inline-flex whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300", children: row.label || row.category })
    },
    {
      key: "quantity",
      header: "Qty",
      className: "text-center",
      render: (row) => /* @__PURE__ */ jsx("span", { className: "font-medium", children: row.quantity })
    },
    {
      key: "order",
      header: "Order",
      render: (row) => /* @__PURE__ */ jsx("span", { className: "text-slate-500 dark:text-slate-400", children: row.order_id || "—" })
    }
  ];
  const loading = returns.loading && !returns.data;
  const error = returns.error;
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-6 flex flex-wrap items-end justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx(
          Link,
          {
            to: "/products",
            className: "text-sm font-medium text-brand-600 hover:underline dark:text-brand-400",
            children: "← All products"
          }
        ),
        /* @__PURE__ */ jsx("h1", { className: "mt-2 text-2xl font-bold text-slate-900 dark:text-white", children: productName }),
        /* @__PURE__ */ jsxs("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: [
          formatNumber(totalReturns),
          " recorded",
          " ",
          totalReturns === 1 ? "return" : "returns",
          " · Product ID ",
          productId
        ] })
      ] }),
      /* @__PURE__ */ jsx(Link, { to: "/returns", children: /* @__PURE__ */ jsx(Button, { variant: "secondary", size: "sm", children: "Open in returns list" }) })
    ] }),
    error && /* @__PURE__ */ jsx(ErrorState, { error, onRetry: returns.reload }),
    !error && /* @__PURE__ */ jsxs("div", { className: "grid gap-6 lg:grid-cols-3", children: [
      /* @__PURE__ */ jsx("div", { className: "lg:col-span-2", children: /* @__PURE__ */ jsxs(Card, { children: [
        /* @__PURE__ */ jsx(CardHeader, { title: "Returns for this product", subtitle: "Most recent first" }),
        loading ? /* @__PURE__ */ jsx("div", { className: "p-5", children: /* @__PURE__ */ jsx(SkeletonTable, { rows: 5, cols: 5 }) }) : items.length === 0 ? /* @__PURE__ */ jsx("div", { className: "p-5", children: /* @__PURE__ */ jsx(
          EmptyState,
          {
            title: "No returns for this product",
            message: "Nothing has come back for this product yet."
          }
        ) }) : /* @__PURE__ */ jsx(
          Table,
          {
            caption: `Returns for ${productName}`,
            columns,
            rows: items,
            rowKey: (row) => row.id
          }
        )
      ] }) }),
      /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs(Card, { children: [
        /* @__PURE__ */ jsx(
          CardHeader,
          {
            title: "Why it comes back",
            subtitle: "Share of returns by category"
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
          loading && /* @__PURE__ */ jsx(SkeletonChart, {}),
          !loading && categoryTotals.length === 0 && /* @__PURE__ */ jsx("p", { className: "py-8 text-center text-sm text-slate-500 dark:text-slate-400", children: "Nothing to chart yet." }),
          !loading && categoryTotals.length > 0 && /* @__PURE__ */ jsx("div", { className: "h-64", children: /* @__PURE__ */ jsx(Doughnut, { data: chartData, options: chartOptions }) })
        ] })
      ] }) })
    ] })
  ] });
}
function getMonthlyReport(month) {
  return get("/reports/monthly", { query: { month } });
}
async function downloadMonthlyPdf(month) {
  const blob = await getBlob("/reports/monthly/pdf", { query: { month } });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `rere-ai-report-${month}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function monthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}
function currentMonthKey() {
  return monthKey(/* @__PURE__ */ new Date());
}
function previousMonthKey() {
  const d = /* @__PURE__ */ new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return monthKey(d);
}
function lastMonths(count = 12) {
  const out = [];
  const d = /* @__PURE__ */ new Date();
  d.setDate(1);
  for (let i = count - 1; i >= 0; i -= 1) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(monthKey(m));
  }
  return out;
}
function ChangeBadge({ change }) {
  const direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
  const styles = direction === "up" ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300" : direction === "down" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
  const icon = direction === "up" ? "M5 15l7-7 7 7" : direction === "down" ? "M19 9l-7 7-7-7" : "M5 12h14";
  const text = direction === "flat" ? "No change vs last month" : `${Math.abs(change)}% ${direction === "up" ? "more" : "fewer"} than last month`;
  return /* @__PURE__ */ jsxs("span", { className: `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${styles}`, children: [
    /* @__PURE__ */ jsx(
      "svg",
      {
        "aria-hidden": "true",
        className: "h-4 w-4",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2.2",
        children: /* @__PURE__ */ jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: icon })
      }
    ),
    text
  ] });
}
function Reports() {
  var _a, _b;
  const [month, setMonth] = useState(previousMonthKey());
  const { data, loading, error, reload } = useApi(() => getMonthlyReport(month), [month]);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);
  const categories = (data == null ? void 0 : data.category_breakdown) || [];
  const topProducts = (data == null ? void 0 : data.top_products) || [];
  const chartData = {
    labels: categories.map((entry) => entry.label),
    datasets: [
      {
        data: categories.map((entry) => entry.count),
        backgroundColor: categories.map((entry, i) => categoryColor(entry.category, i)),
        borderWidth: 0,
        hoverOffset: 8
      }
    ]
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "62%",
    plugins: {
      legend: {
        position: "bottom",
        labels: { usePointStyle: true, boxWidth: 8, padding: 12, font: { size: 11 } }
      },
      tooltip: {
        callbacks: {
          label: (context2) => {
            const entry = categories[context2.dataIndex] || {};
            return ` ${entry.label}: ${formatNumber(entry.count)} returns (${formatPercent(entry.percentage)})`;
          }
        }
      }
    }
  };
  const handleDownload = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadMonthlyPdf(month);
    } catch (err) {
      setDownloadError((err == null ? void 0 : err.message) || "The PDF could not be downloaded. Please try again.");
    } finally {
      setDownloading(false);
    }
  };
  const maxProductCount = ((_a = topProducts[0]) == null ? void 0 : _a.return_count) || 1;
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-6 flex flex-wrap items-end justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-2xl font-bold text-slate-900 dark:text-white", children: "Monthly report" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500 dark:text-slate-400", children: "One page to share with your team or your accountant." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "field-label", htmlFor: "report-month", children: "Month" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              id: "report-month",
              type: "month",
              className: "field-input",
              value: month,
              onChange: (event) => event.target.value && setMonth(event.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ jsx(
          Button,
          {
            variant: "secondary",
            loading: downloading,
            onClick: handleDownload,
            disabled: !data,
            children: "Download PDF"
          }
        )
      ] })
    ] }),
    downloadError && /* @__PURE__ */ jsx("p", { role: "alert", className: "mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300", children: downloadError }),
    error && /* @__PURE__ */ jsx(ErrorState, { error, onRetry: reload }),
    !error && loading && !data && /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(SkeletonCards, { count: 3, className: "xl:grid-cols-3" }),
      /* @__PURE__ */ jsxs("div", { className: "mt-6 grid gap-6 lg:grid-cols-2", children: [
        /* @__PURE__ */ jsx(Card, { className: "p-5", children: /* @__PURE__ */ jsx(SkeletonChart, {}) }),
        /* @__PURE__ */ jsx(Card, { className: "p-5", children: /* @__PURE__ */ jsx(SkeletonChart, {}) })
      ] })
    ] }),
    !error && !(loading && !data) && data && /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-2 xl:grid-cols-3", children: [
        /* @__PURE__ */ jsxs(Card, { className: "p-5", children: [
          /* @__PURE__ */ jsxs("p", { className: "text-sm font-medium text-slate-500 dark:text-slate-400", children: [
            "Returns in ",
            formatMonth(data.month)
          ] }),
          /* @__PURE__ */ jsx("p", { className: "mt-2 text-3xl font-bold text-slate-900 dark:text-white", children: formatNumber(data.total) }),
          /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs text-slate-400", children: [
            formatNumber(data.previous_month_total),
            " the month before"
          ] })
        ] }),
        /* @__PURE__ */ jsxs(Card, { className: "p-5", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-slate-500 dark:text-slate-400", children: "Change vs last month" }),
          /* @__PURE__ */ jsx("div", { className: "mt-3", children: /* @__PURE__ */ jsx(ChangeBadge, { change: data.change_percent }) })
        ] }),
        /* @__PURE__ */ jsxs(Card, { className: "p-5 sm:col-span-2 xl:col-span-1", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-slate-500 dark:text-slate-400", children: "Biggest reason" }),
          /* @__PURE__ */ jsx("p", { className: "mt-2 text-lg font-semibold text-slate-900 dark:text-white", children: ((_b = categories[0]) == null ? void 0 : _b.label) || "—" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-400", children: categories[0] ? `${formatNumber(categories[0].count)} returns (${formatPercent(categories[0].percentage)})` : "No returns this month" })
        ] })
      ] }),
      data.total === 0 ? /* @__PURE__ */ jsx("div", { className: "mt-6", children: /* @__PURE__ */ jsx(
        EmptyState,
        {
          title: "No returns in this month",
          message: "Pick another month, or upload a CSV to get started."
        }
      ) }) : /* @__PURE__ */ jsxs("div", { className: "mt-6 grid gap-6 lg:grid-cols-2", children: [
        /* @__PURE__ */ jsx(
          ChartCard,
          {
            title: "Category breakdown",
            subtitle: "Click a legend entry to show or hide a category",
            empty: categories.length === 0,
            emptyMessage: "No categories for this month.",
            children: /* @__PURE__ */ jsx("div", { className: "h-72", children: /* @__PURE__ */ jsx(Doughnut, { data: chartData, options: chartOptions }) })
          }
        ),
        /* @__PURE__ */ jsxs(Card, { children: [
          /* @__PURE__ */ jsx(CardHeader, { title: "Top products", subtitle: "Products with the most returns" }),
          /* @__PURE__ */ jsx("div", { className: "p-5", children: topProducts.length === 0 ? /* @__PURE__ */ jsx("p", { className: "py-8 text-center text-sm text-slate-500 dark:text-slate-400", children: "No products returned this month." }) : /* @__PURE__ */ jsx("ol", { className: "space-y-4", children: topProducts.map((product, index) => /* @__PURE__ */ jsxs("li", { children: [
            /* @__PURE__ */ jsxs("div", { className: "mb-1.5 flex items-center justify-between gap-3 text-sm", children: [
              /* @__PURE__ */ jsxs("span", { className: "truncate font-medium text-slate-800 dark:text-slate-200", children: [
                index + 1,
                ". ",
                product.product_name
              ] }),
              /* @__PURE__ */ jsx("span", { className: "shrink-0 font-semibold text-slate-900 dark:text-white", children: formatNumber(product.return_count) })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800", children: /* @__PURE__ */ jsx(
              "div",
              {
                className: "h-full rounded-full bg-brand-600",
                style: {
                  width: `${Math.max(
                    8,
                    product.return_count / maxProductCount * 100
                  )}%`
                }
              }
            ) })
          ] }, product.product_id || index)) }) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs(Card, { className: "mt-6", children: [
        /* @__PURE__ */ jsx(CardHeader, { title: "Summary", subtitle: "Written in plain English for sharing" }),
        /* @__PURE__ */ jsx("div", { className: "p-5", children: /* @__PURE__ */ jsx("p", { className: "text-sm leading-relaxed text-slate-700 dark:text-slate-300", children: data.summary }) })
      ] })
    ] })
  ] });
}
function App() {
  return /* @__PURE__ */ jsxs(Routes, { children: [
    /* @__PURE__ */ jsx(Route, { path: "/", element: /* @__PURE__ */ jsx(Landing, {}) }),
    /* @__PURE__ */ jsxs(Route, { element: /* @__PURE__ */ jsx(Layout, {}), children: [
      /* @__PURE__ */ jsx(Route, { path: "/dashboard", element: /* @__PURE__ */ jsx(Dashboard, {}) }),
      /* @__PURE__ */ jsx(Route, { path: "/returns", element: /* @__PURE__ */ jsx(Returns, {}) }),
      /* @__PURE__ */ jsx(Route, { path: "/upload", element: /* @__PURE__ */ jsx(Upload, {}) }),
      /* @__PURE__ */ jsx(Route, { path: "/products", element: /* @__PURE__ */ jsx(Products, {}) }),
      /* @__PURE__ */ jsx(Route, { path: "/products/:productId", element: /* @__PURE__ */ jsx(ProductDetail, {}) }),
      /* @__PURE__ */ jsx(Route, { path: "/reports", element: /* @__PURE__ */ jsx(Reports, {}) }),
      /* @__PURE__ */ jsx(Route, { path: "*", element: /* @__PURE__ */ jsx(Navigate, { to: "/dashboard", replace: true }) })
    ] })
  ] });
}
Chart.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);
Chart.defaults.font.family = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
Chart.defaults.color = "#64748b";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
console.log("DEBUG typeof window at app start:", typeof window, "| document:", typeof document);
const capturedErrors = [];
const originalError = console.error;
console.error = (...args) => {
  capturedErrors.push(args.map(String).join(" "));
};
async function renderRoute(route) {
  const container = document.getElementById("root");
  container.innerHTML = "";
  const root = createRoot(container);
  await act(async () => {
    root.render(
      /* @__PURE__ */ jsx(MemoryRouter, { initialEntries: [route], children: /* @__PURE__ */ jsx(ToastProvider, { children: /* @__PURE__ */ jsx(App, {}) }) })
    );
  });
  await act(async () => {
    await sleep(400);
  });
  const text = container.textContent || "";
  const html = container.innerHTML;
  await act(async () => {
    root.unmount();
  });
  return { text, html };
}
const checks = [
  ["/", ["Know exactly why your products come back", "Get started"]],
  ["/dashboard", ["Total returns", "Products affected", "Returns this month", "AI insights", "Returns per month"]],
  ["/returns", ["Add return", "Page 1 of", "Date"]],
  ["/upload", ["Drag your CSV here", "Download sample CSV"]],
  ["/products", ["Main reason", "Returns"]],
  ["/products/P-1001", ["Returns for this product"]],
  ["/reports", ["Monthly report", "Download PDF", "Summary"]]
];
function setValue(input, value) {
  var _a;
  const setter = (_a = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(input),
    "value"
  )) == null ? void 0 : _a.set;
  if (setter) setter.call(input, value);
  else input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
function findByText(root, selector, text) {
  return Array.from(root.querySelectorAll(selector)).find(
    (el) => (el.textContent || "").trim().includes(text)
  );
}
async function testAddReturnFlow() {
  var _a;
  const container = document.getElementById("root");
  container.innerHTML = "";
  const root = createRoot(container);
  await act(async () => {
    root.render(
      /* @__PURE__ */ jsx(MemoryRouter, { initialEntries: ["/returns"], children: /* @__PURE__ */ jsx(ToastProvider, { children: /* @__PURE__ */ jsx(App, {}) }) })
    );
  });
  await act(async () => {
    await sleep(400);
  });
  await act(async () => {
    setValue(document.querySelector("#returns-search"), "bottle");
  });
  await act(async () => {
    await sleep(600);
  });
  console.log(
    "DEBUG page input change handled:",
    document.body.textContent.includes("matching"),
    "| search value:",
    document.querySelector("#returns-search").value
  );
  const openButton = findByText(container, "button", "Add return");
  if (!openButton) throw new Error("Add return button not found");
  const dialog = () => document.querySelector('[role="dialog"]');
  await act(async () => {
    openButton.click();
  });
  if (!dialog()) {
    throw new Error("Add return dialog did not open");
  }
  await act(async () => {
    setValue(document.querySelector("#raw_reason"), "typed text");
  });
  console.log(
    "DEBUG counter after typing:",
    (document.body.textContent.match(/\d+\/500 characters/) || ["none"])[0]
  );
  const submit = document.querySelector("#add-return-form");
  await act(async () => {
    submit.requestSubmit ? submit.requestSubmit() : submit.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await sleep(50);
  });
  const errorText = document.body.textContent;
  if (!errorText.includes("Enter the product name.")) {
    throw new Error("Validation message missing after empty submit");
  }
  if (!dialog()) {
    throw new Error("Dialog closed despite validation errors");
  }
  const fill = (id, value) => {
    const input = document.querySelector(`#${id}`);
    if (!input) throw new Error(`Missing field #${id}`);
    setValue(input, value);
    console.log(`DEBUG filled #${id} -> "${input.value}"`);
  };
  await act(async () => {
    fill("product_name", "Test Product");
    fill("product_id", "P-9999");
    fill("return_date", "2026-12-01");
    fill("quantity", "2");
    fill("raw_reason", "Customer said the color was different");
  });
  console.log("DEBUG hint:", (document.body.textContent.match(/\d+\/500 characters/) || ["none"])[0]);
  console.log("DEBUG errors:", (document.body.textContent.match(/Enter the [a-z ]+/g) || []).join("|"));
  const inputNode = document.querySelector("#product_name");
  console.log(
    "DEBUG own value prop:",
    Object.prototype.hasOwnProperty.call(inputNode, "value"),
    "proto desc set:",
    Boolean((_a = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(inputNode), "value")) == null ? void 0 : _a.set)
  );
  const heard = [];
  document.addEventListener("input", () => heard.push("doc"), true);
  document.getElementById("root").addEventListener("input", () => heard.push("root"));
  document.querySelector('[role="dialog"]').addEventListener("input", () => heard.push("dialog"));
  await act(async () => {
    setValue(document.querySelector("#product_name"), "Probe");
  });
  console.log("DEBUG events heard:", heard.join(",") || "none");
  console.log(
    "DEBUG product_name now:",
    document.querySelector("#product_name").value,
    "| dialog has Probe:",
    document.body.textContent.includes("Probe")
  );
  await act(async () => {
    submit.requestSubmit ? submit.requestSubmit() : submit.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await sleep(300);
  });
  const afterText = document.body.textContent;
  if (dialog()) {
    const dialogText = (dialog().textContent || "").slice(0, 400);
    throw new Error(`Dialog stayed open after a valid save. Dialog said: ${dialogText}`);
  }
  if (!afterText.includes("Return added.")) {
    throw new Error("Success toast missing after save");
  }
  if (!afterText.includes("Test Product")) {
    throw new Error("Saved return did not appear in the table");
  }
  await act(async () => {
    root.unmount();
  });
  console.log("PASS  /returns add-return flow (validation, save, toast)");
}
async function probeControlledInput() {
  var _a;
  const container = document.getElementById("root");
  container.innerHTML = "";
  const root = createRoot(container);
  const Probe = () => {
    const [value, setValueState] = useState("");
    return /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx(
        "input",
        {
          id: "probe-input",
          value,
          onChange: (event) => {
            window.__probeChange = (window.__probeChange || 0) + 1;
            window.__probeLastValue = event.target.value;
            setValueState(event.target.value);
          },
          onMouseDown: () => {
            window.__probeMouseDown = (window.__probeMouseDown || 0) + 1;
          },
          onFocus: () => {
            window.__probeFocus = (window.__probeFocus || 0) + 1;
          }
        }
      ),
      /* @__PURE__ */ jsx("span", { id: "probe-value", children: value })
    ] });
  };
  await act(async () => {
    root.render(/* @__PURE__ */ jsx(Probe, {}));
  });
  const probeInput = document.querySelector("#probe-input");
  const nativeSetter = (_a = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(probeInput),
    "value"
  )) == null ? void 0 : _a.set;
  const attempt = async (label, fn) => {
    const trackerBefore = probeInput._valueTracker ? probeInput._valueTracker.getValue() : "<none>";
    await act(async () => {
      fn();
    });
    const seen2 = document.querySelector("#probe-value").textContent;
    console.log(
      `DEBUG attempt ${label} -> ${JSON.stringify(seen2)} | tracker before: ${JSON.stringify(
        trackerBefore
      )} after: ${JSON.stringify(
        probeInput._valueTracker ? probeInput._valueTracker.getValue() : "<none>"
      )} | dom value: ${JSON.stringify(probeInput.value)}`
    );
    await act(async () => {
      nativeSetter.call(probeInput, "");
      probeInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
  };
  await attempt("proto-setter + input", () => {
    nativeSetter.call(probeInput, "hello");
    probeInput.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await attempt("instance-setter + input", () => {
    probeInput.value = "world";
    probeInput.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await attempt("proto-setter + change", () => {
    nativeSetter.call(probeInput, "again");
    probeInput.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  await attempt("proto-setter + input + isTrusted-ish", () => {
    nativeSetter.call(probeInput, "last");
    const evt = new window.Event("input", { bubbles: true, cancelable: true });
    probeInput.dispatchEvent(evt);
  });
  await attempt("proto-setter + click", () => {
    nativeSetter.call(probeInput, "clicked");
    probeInput.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  console.log(
    "DEBUG onChange fired:",
    window.__probeChange || 0,
    "| last seen value:",
    window.__probeLastValue
  );
  const probeDiv = document.createElement("div");
  probeDiv.setAttribute("oninput", "return;");
  console.log(
    "DEBUG isEventSupported(input):",
    "oninput" in document || typeof probeDiv.oninput === "function",
    "| oninput in document:",
    "oninput" in document,
    "| div.oninput type:",
    typeof probeDiv.oninput
  );
  await act(async () => {
    probeInput.dispatchEvent(new window.MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    probeInput.dispatchEvent(new window.FocusEvent("focus", { bubbles: false }));
  });
  console.log(
    "DEBUG other handlers on input -> mousedown:",
    window.__probeMouseDown || 0,
    "focus:",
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
    const broke = text.includes("We could not load");
    if (missing.length || broke) {
      failures.push(`${route}: missing [${missing.join(", ")}]${broke ? " + error state shown" : ""}`);
      console.log(`FAIL  ${route}  ${missing.join(", ")}${broke ? " ERROR-STATE" : ""}`);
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
  const suspicious = capturedErrors.filter(
    (line) => /Warning:|Error:|TypeError|is not a function|undefined/.test(line)
  );
  if (suspicious.length) {
    console.log(`
console.error captured (${suspicious.length}):`);
    suspicious.slice(0, 10).forEach((line) => console.log(`  ${line.slice(0, 300)}`));
  }
  console.error = originalError;
  if (failures.length) {
    console.log(`
${failures.length} page check(s) failed`);
    process.exit(1);
  }
  console.log("\nAll page checks passed.");
}
main().catch((error) => {
  console.error = originalError;
  console.log(`SMOKE FAILED: ${error.stack || error.message}`);
  process.exit(1);
});
export {
  ApiError as A,
  currentMonthKey as c,
  lastMonths as l
};
