# ReRe AI Backend

Backend API that helps small online sellers analyze why their products are returned. Sellers upload return records as CSV or enter them manually. The API categorizes return reasons with Google Gemini (with a keyword fallback), stores them in MongoDB, and provides analytics, AI insights, and monthly reports.

## Tech stack

- Python 3.11+
- FastAPI and Uvicorn
- Motor (async MongoDB driver) with MongoDB Atlas
- Pandas for CSV parsing and aggregation
- google-genai SDK for Gemini
- Pydantic v2 for models
- python-dotenv for configuration
- reportlab for PDF reports
- pytest and httpx for tests

## Getting started

1. Create a virtual environment:

```bash
python -m venv venv
venv\Scripts\activate      # Windows
# or
source venv/bin/activate   # macOS / Linux
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Copy the example config and add your credentials:

```bash
copy .env.example .env     # Windows
# or
cp .env.example .env       # macOS / Linux
```

Edit `.env` and set `MONGODB_URI` (your MongoDB Atlas connection string) and optionally `GEMINI_API_KEY`.

4. Run the server:

```bash
uvicorn app:app --reload --port 8000
```

5. Open the interactive API docs:

```
http://localhost:8000/docs
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| MONGODB_URI | (required) | MongoDB Atlas connection string |
| MONGODB_DB_NAME | rere_ai | Database name |
| GEMINI_API_KEY | (optional) | Google Gemini API key |
| GEMINI_MODEL | gemini-2.0-flash | Gemini model to use |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated allowed origins |
| MAX_UPLOAD_MB | 5 | Max CSV upload size in MB |

If `GEMINI_API_KEY` is missing, categorization uses a keyword fallback and insights report "Gemini not configured".

## API

All routes are prefixed with `/api`. Every error returns:

```json
{ "error": { "code": "string", "message": "string" } }
```

- `GET /api/health` — service, database, and Gemini status
- `POST /api/returns/upload` — upload a CSV (multipart field `file`), returns `202 { job_id }`
- `GET /api/upload/{job_id}/status` — upload job status
- `POST /api/returns` — create a single return record (201)
- `GET /api/returns` — paginated list with filters
- `DELETE /api/returns/{id}` — delete a record (204)
- `GET /api/analytics/summary` — returns summary
- `GET /api/analytics/products` — returns by product
- `GET /api/analytics/trends` — monthly trends
- `GET /api/insights` — AI-generated action items
- `POST /api/insights/refresh` — regenerate insights
- `GET /api/reports/monthly?month=YYYY-MM` — monthly report
- `GET /api/reports/monthly/pdf?month=YYYY-MM` — monthly report as PDF

## Tests

```bash
pytest
```

Tests use `mongomock-motor` and do not require a live MongoDB or Gemini key.
