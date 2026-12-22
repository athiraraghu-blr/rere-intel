# ReRe AI — Frontend

The web app that helps small online sellers understand why their products are returned.
This is the frontend only; it talks to the ReRe AI backend (FastAPI) over its API.

## Requirements

- Node.js 18 or newer
- The ReRe AI backend running on **port 8000**

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
copy .env.example .env        # on macOS/Linux: cp .env.example .env

# 3. Start the dev server
npm run dev
```

Then open **http://localhost:5173** in your browser.

The backend must be running on **http://localhost:8000** (it serves the API under `/api`).
If it is not running, the app shows a banner: *"Can't reach the ReRe AI server. Check that it is running."*

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api` | Base URL of the backend API |
| `VITE_USE_MOCKS` | `false` | Set to `true` to review the UI with sample data, no backend needed |

## Accounts (register and log in)

The login and register pages talk to the backend so credentials are stored and
checked in the database. The frontend expects these two routes (all other API
paths live in `src/api/`, and auth paths are only in `src/api/auth.js`):

```
POST /api/auth/register
  body:    {"name": "...", "email": "...", "password": "..."}
  201:     {"token": "...", "user": {"id": "...", "name": "...", "email": "..."}}
           (an "access_token" key is accepted instead of "token")

POST /api/auth/login
  body:    {"email": "...", "password": "..."}
  200:     {"token": "...", "user": {...}}

errors:    {"error": {"code": "...", "message": "..."}}
           e.g. wrong password -> 401 with a friendly message
```

The token is stored in the browser and sent as `Authorization: Bearer <token>`
on every later request. If the server does not have these routes yet, the pages
show: *"Accounts are not available on this server yet…"*.

In mock mode (`VITE_USE_MOCKS=true`) accounts are kept in memory, and there is a
ready-made account: **demo@rere.ai / demo1234** — or register a new one.

## Mock mode

To look around without the backend:

```bash
# in .env
VITE_USE_MOCKS=true
npm run dev
```

Sample data is served from `src/lib/mockData.js`, including a fake upload progress
flow and a downloadable report.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server on port 5173 |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build |

## Project structure

```
src/
  api/          One module per API area — all requests go through client.js
  components/   Shared UI (layout, cards, tables, charts, toasts, ...)
  pages/        Landing, Dashboard, Returns, Upload, Products, ProductDetail, Reports
  hooks/        useApi (loading / error / retry), usePolling (upload status)
  lib/          Formatters, date helpers, category helpers, mock data
  assets/       The ReRe AI logo
public/
  logo.png              Favicon
  sample-returns.csv    Sample file for the upload page
```

All API paths live in `src/api/`, and the only place the server address appears
is `VITE_API_BASE_URL` — so serving the frontend from the backend later only
requires changing that one value.
