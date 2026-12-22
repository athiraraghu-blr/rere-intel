import asyncio
import io
import json
import os
import re
import uuid
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import bcrypt
import pandas as pd
from bson import ObjectId
from dotenv import load_dotenv
from fastapi import (
    BackgroundTasks,
    Depends,
    FastAPI,
    File,
    HTTPException,
    Query,
    Request,
    UploadFile,
)
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

load_dotenv()

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
MONGODB_URI = os.getenv("MONGODB_URI", "")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "rere_ai")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
try:
    MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "5"))
except ValueError:
    MAX_UPLOAD_MB = 5

JWT_SECRET = os.getenv("JWT_SECRET", "change-me-in-production")
JWT_ALGORITHM = "HS256"
try:
    JWT_EXPIRE_DAYS = int(os.getenv("JWT_EXPIRE_DAYS", "30"))
except ValueError:
    JWT_EXPIRE_DAYS = 30

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@rere.ai")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")

# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------
CATEGORIES: List[str] = [
    "incorrect_size",
    "damaged_product",
    "wrong_product",
    "quality_concern",
    "product_not_as_described",
    "delivery_delay",
    "other",
]

CATEGORY_LABELS: Dict[str, str] = {
    "incorrect_size": "Incorrect size",
    "damaged_product": "Damaged product",
    "wrong_product": "Wrong product",
    "quality_concern": "Quality concerns",
    "product_not_as_described": "Not as described",
    "delivery_delay": "Delivery delay",
    "other": "Other",
}

# ---------------------------------------------------------------------------
# Application state
# ---------------------------------------------------------------------------
mongodb_client: Optional[AsyncIOMotorClient] = None
db: Optional[AsyncIOMotorDatabase] = None
db_connected = False

# ---------------------------------------------------------------------------
# Error handling
# ---------------------------------------------------------------------------
STATUS_CODES = {
    400: "bad_request",
    401: "unauthorized",
    404: "not_found",
    409: "conflict",
    413: "payload_too_large",
    415: "unsupported_media_type",
    422: "validation_error",
    503: "database_unavailable",
}


async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    code = STATUS_CODES.get(exc.status_code, "error")
    return JSONResponse(status_code=exc.status_code, content={"error": {"code": code, "message": str(exc.detail)}})


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "validation_error", "message": "Invalid request data."}},
    )


async def require_db() -> None:
    if not db_connected or db is None:
        raise HTTPException(status_code=503, detail="Database unavailable")


# ---------------------------------------------------------------------------
# Auth helpers
# ---------------------------------------------------------------------------
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


def create_token(user_id: str, email: str, role: str) -> str:
    expire = datetime.utcnow() + timedelta(days=JWT_EXPIRE_DAYS)
    return jwt.encode(
        {"sub": user_id, "email": email, "role": role, "exp": expire},
        JWT_SECRET,
        algorithm=JWT_ALGORITHM,
    )


def decode_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    return decode_token(credentials.credentials)


async def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Optional[Dict[str, Any]]:
    if credentials is None:
        return None
    try:
        return decode_token(credentials.credentials)
    except HTTPException:
        return None


def user_filter(current_user: Dict[str, Any]) -> Dict[str, Any]:
    """Return a MongoDB filter that scopes documents to the current user (admin sees all)."""
    if current_user.get("role") == "admin":
        return {}
    return {"user_id": current_user["sub"]}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def now_utc() -> datetime:
    return datetime.utcnow()


def to_datetime(d: Any) -> Any:
    if isinstance(d, datetime):
        return d
    if isinstance(d, date):
        return datetime(d.year, d.month, d.day)
    return d


def normalize_reason(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def category_label(category: str) -> str:
    return CATEGORY_LABELS.get(category, category)


def serialize_value(value: Any) -> Any:
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return value


def record_out(doc: Dict[str, Any]) -> Dict[str, Any]:
    return_date = doc.get("return_date")
    if isinstance(return_date, datetime):
        return_date = return_date.date()
    if isinstance(return_date, date):
        return_date = return_date.isoformat()
    created_at = doc.get("created_at")
    return {
        "id": str(doc["_id"]),
        "product_id": doc.get("product_id"),
        "product_name": doc.get("product_name"),
        "sku": doc.get("sku"),
        "order_id": doc.get("order_id"),
        "return_date": return_date,
        "quantity": doc.get("quantity", 1),
        "raw_reason": doc.get("raw_reason"),
        "category": doc.get("category"),
        "category_label": category_label(doc.get("category")),
        "category_confidence": doc.get("category_confidence", 0.0),
        "source": doc.get("source"),
        "created_at": serialize_value(created_at) if created_at else None,
    }


# ---------------------------------------------------------------------------
# Categorization
# ---------------------------------------------------------------------------
KEYWORD_RULES: List[tuple] = [
    (["small", "tight", "big", "loose", "size", "fit", "fits", "too small", "too big"], "incorrect_size"),
    (["broken", "cracked", "damaged", "defect", "defective", "stopped working", "does not work"], "damaged_product"),
    (["wrong", "not what i ordered", "different", "received the wrong", "wrong item"], "wrong_product"),
    (["quality", "cheap", "poorly made", "poor quality", "low quality"], "quality_concern"),
    (["not as described", "as described", "picture", "photo", "image", "not like the picture"], "product_not_as_described"),
    (["delay", "late", "shipping", "delivery", "arrived late", "delivery late"], "delivery_delay"),
]


def keyword_category(text: str) -> tuple:
    lowered = text.lower()
    for keywords, category in KEYWORD_RULES:
        if any(k in lowered for k in keywords):
            return category, 0.3
    return "other", 0.2


def strip_code_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()


async def gemini_categorize_batch(reasons: List[str]) -> Optional[List[tuple]]:
    if not GEMINI_API_KEY:
        return None
    try:
        from google import genai

        client = genai.Client(api_key=GEMINI_API_KEY)
        numbered = "\n".join(f"{i}. {r}" for i, r in enumerate(reasons))
        allowed = ", ".join(CATEGORIES)
        prompt = (
            "You categorize product return reasons. "
            f"Allowed categories: {allowed}. "
            "Return ONLY a JSON array of objects: "
            '[{"index": 0, "category": "incorrect_size", "confidence": 0.9}, ...]. '
            "One object per input reason, in the same order. "
            "confidence is a number from 0 to 1. No other text.\n"
            "Reasons:\n" + numbered
        )
        response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
        text = strip_code_fences(response.text or "")
        start = text.find("[")
        end = text.rfind("]")
        if start == -1 or end == -1 or end < start:
            return None
        arr = json.loads(text[start : end + 1])
        results: List[tuple] = []
        for item in arr:
            idx = item.get("index")
            cat = item.get("category")
            conf = item.get("confidence", 0.5)
            if not isinstance(idx, int) or cat not in CATEGORIES:
                continue
            try:
                conf = float(conf)
            except (TypeError, ValueError):
                conf = 0.5
            conf = max(0.0, min(1.0, conf))
            results.append((idx, cat, conf))
        return results
    except Exception:
        return None


async def categorize_reasons(reason_list: List[str]) -> Dict[str, Dict[str, Any]]:
    results: Dict[str, Dict[str, Any]] = {}
    if not reason_list:
        return results

    normalized_to_raw: Dict[str, str] = {}
    for raw in reason_list:
        n = normalize_reason(raw)
        normalized_to_raw.setdefault(n, raw)

    unique_norms = list(normalized_to_raw.keys())

    cached: Dict[str, Dict[str, Any]] = {}
    if db is not None:
        cursor = db.reason_cache.find({"normalized_reason": {"$in": unique_norms}})
        async for doc in cursor:
            cached[doc["normalized_reason"]] = {
                "category": doc.get("category", "other"),
                "confidence": doc.get("confidence", 0.5),
            }

    for n in unique_norms:
        if n in cached:
            results[n] = cached[n]

    uncached = [n for n in unique_norms if n not in results]

    if uncached and GEMINI_API_KEY:
        for i in range(0, len(uncached), 30):
            batch = uncached[i : i + 30]
            gemini_results = await gemini_categorize_batch(batch)
            if gemini_results:
                found = set()
                for idx, cat, conf in gemini_results:
                    if 0 <= idx < len(batch):
                        n = batch[idx]
                        results[n] = {"category": cat, "confidence": conf}
                        found.add(n)
                        if db is not None:
                            await db.reason_cache.update_one(
                                {"normalized_reason": n},
                                {"$set": {"category": cat, "confidence": conf}},
                                upsert=True,
                            )
                for n in batch:
                    if n not in found:
                        cat, conf = keyword_category(n)
                        results[n] = {"category": cat, "confidence": conf}
                        if db is not None:
                            await db.reason_cache.update_one(
                                {"normalized_reason": n},
                                {"$set": {"category": cat, "confidence": conf}},
                                upsert=True,
                            )
            else:
                for n in batch:
                    cat, conf = keyword_category(n)
                    results[n] = {"category": cat, "confidence": conf}
                    if db is not None:
                        await db.reason_cache.update_one(
                            {"normalized_reason": n},
                            {"$set": {"category": cat, "confidence": conf}},
                            upsert=True,
                        )
    elif uncached:
        for n in uncached:
            cat, conf = keyword_category(n)
            results[n] = {"category": cat, "confidence": conf}
            if db is not None:
                await db.reason_cache.update_one(
                    {"normalized_reason": n},
                    {"$set": {"category": cat, "confidence": conf}},
                    upsert=True,
                )

    return results


# ---------------------------------------------------------------------------
# Statistics helpers
# ---------------------------------------------------------------------------
async def get_summary_stats(scope_filter: Dict[str, Any]) -> Dict[str, Any]:
    total = await db.returns.count_documents(scope_filter)
    pipeline: List[Dict[str, Any]] = [
        {"$match": scope_filter},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    categories: Dict[str, int] = {}
    async for doc in db.returns.aggregate(pipeline):
        categories[doc["_id"] or "other"] = doc["count"]

    reason_pipeline: List[Dict[str, Any]] = [
        {"$match": scope_filter},
        {"$group": {"_id": "$raw_reason", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10},
    ]
    top_reasons: Dict[str, int] = {}
    async for doc in db.returns.aggregate(reason_pipeline):
        top_reasons[doc["_id"] or ""] = doc["count"]

    return {"total": total, "categories": categories, "top_reasons": top_reasons}


# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await close_db()


app = FastAPI(title="ReRe AI Backend", version="1.0.0", lifespan=lifespan)

app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def connect_db() -> None:
    global mongodb_client, db, db_connected
    try:
        if not MONGODB_URI:
            db_connected = False
            return
        mongodb_client = AsyncIOMotorClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
        await mongodb_client.admin.command("ping")
        db = mongodb_client[MONGODB_DB_NAME]
        await create_indexes()
        await ensure_admin()
        db_connected = True
    except Exception:
        mongodb_client = None
        db = None
        db_connected = False


async def close_db() -> None:
    global mongodb_client, db, db_connected
    if mongodb_client is not None:
        try:
            mongodb_client.close()
        except Exception:
            pass
    mongodb_client = None
    db = None
    db_connected = False


async def create_indexes() -> None:
    if db is None:
        return
    await db.users.create_index("email", unique=True)
    await db.returns.create_index("user_id")
    await db.returns.create_index("product_id")
    await db.returns.create_index("return_date")
    await db.returns.create_index("category")
    await db.upload_jobs.create_index("user_id")
    await db.insights.create_index("user_id")
    await db.reason_cache.create_index("normalized_reason", unique=True)


async def ensure_admin() -> None:
    """Create the admin account on first startup if it does not exist."""
    if db is None:
        return
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if existing:
        return
    await db.users.insert_one(
        {
            "name": "Admin",
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "created_at": now_utc(),
        }
    )


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
class RegisterRequest(BaseModel):
    model_config = ConfigDict(strip_whitespace=True)
    name: str = Field(min_length=2)
    email: EmailStr
    password: str = Field(min_length=6)


class LoginRequest(BaseModel):
    model_config = ConfigDict(strip_whitespace=True)
    email: EmailStr
    password: str = Field(min_length=1)


class ReturnRecordCreate(BaseModel):
    model_config = ConfigDict(strip_whitespace=True)

    product_id: str = Field(min_length=1)
    product_name: str = Field(min_length=1)
    order_id: Optional[str] = None
    sku: Optional[str] = None
    return_date: date
    quantity: int = Field(default=1, ge=1)
    raw_reason: str = Field(min_length=1, max_length=500)


# ---------------------------------------------------------------------------
# Auth routes
# ---------------------------------------------------------------------------
def _session_response(user_doc: Dict[str, Any]) -> Dict[str, Any]:
    uid = str(user_doc["_id"])
    role = user_doc.get("role", "user")
    token = create_token(uid, user_doc["email"], role)
    return {
        "token": token,
        "user": {
            "id": uid,
            "name": user_doc.get("name", ""),
            "email": user_doc["email"],
            "role": role,
        },
    }


@app.post("/api/auth/register", status_code=201)
async def register(payload: RegisterRequest):
    await require_db()
    existing = await db.users.find_one({"email": payload.email.lower()})
    if existing:
        return JSONResponse(
            status_code=409,
            content={"error": {"code": "conflict", "message": "An account with that email already exists."}},
        )
    doc = {
        "name": payload.name,
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": now_utc(),
    }
    result = await db.users.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _session_response(doc)


@app.post("/api/auth/login")
async def login(payload: LoginRequest):
    await require_db()
    user = await db.users.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user["password_hash"]):
        return JSONResponse(
            status_code=401,
            content={"error": {"code": "unauthorized", "message": "Incorrect email or password."}},
        )
    return _session_response(user)


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
@app.get("/api/health")
async def health():
    connected = db_connected
    try:
        if mongodb_client is not None:
            await mongodb_client.admin.command("ping")
            connected = True
    except Exception:
        connected = False
    return {
        "status": "ok",
        "database": "connected" if connected else "disconnected",
        "gemini": "configured" if GEMINI_API_KEY else "not_configured",
    }


# ---------------------------------------------------------------------------
# Upload
# ---------------------------------------------------------------------------
@app.post("/api/returns/upload")
async def upload_returns(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    if not file.filename or not file.filename.lower().endswith(".csv"):
        return JSONResponse(
            status_code=415,
            content={"error": {"code": "unsupported_media_type", "message": "Only .csv files are accepted."}},
        )
    contents = await file.read()
    if len(contents) > MAX_UPLOAD_MB * 1024 * 1024:
        return JSONResponse(
            status_code=413,
            content={"error": {"code": "payload_too_large", "message": f"File exceeds {MAX_UPLOAD_MB} MB limit."}},
        )
    job_id = str(uuid.uuid4())
    user_id = current_user["sub"]
    background_tasks.add_task(process_upload, job_id, contents, file.filename or "upload.csv", user_id)
    return JSONResponse(status_code=202, content={"job_id": job_id})


async def process_upload(job_id: str, contents: bytes, filename: str, user_id: str):
    await db.upload_jobs.insert_one(
        {
            "_id": job_id,
            "user_id": user_id,
            "status": "processing",
            "total_rows": 0,
            "inserted": 0,
            "skipped": 0,
            "errors": [],
            "created_at": now_utc(),
            "categorization_done": False,
        }
    )
    errors: List[Dict[str, Any]] = []
    try:
        df = await asyncio.to_thread(pd.read_csv, io.BytesIO(contents), dtype=str)
        df.columns = [str(c).strip().lower() for c in df.columns]
        total = len(df)
        await db.upload_jobs.update_one({"_id": job_id}, {"$set": {"total_rows": total}})

        required = ["product_id", "product_name", "return_date", "quantity"]
        # accept both "reason" and "raw_reason" as the reason column
        reason_col = None
        if "reason" in df.columns:
            reason_col = "reason"
        elif "raw_reason" in df.columns:
            reason_col = "raw_reason"
        else:
            required.append("reason")  # will trigger missing column error below

        missing = [c for c in required if c not in df.columns]
        records: List[Dict[str, Any]] = []

        if missing:
            msg = "Missing required column(s): " + ", ".join(missing)
            errors = [{"row": i + 2, "message": msg} for i in range(total)]
        else:
            for i, row in df.iterrows():
                row_num = i + 2
                row_errors: List[str] = []

                raw_order_id = row.get("order_id")
                order_id = str(raw_order_id).strip() if pd.notna(raw_order_id) else None
                if order_id == "":
                    order_id = None

                raw_product_id = row.get("product_id")
                product_id = str(raw_product_id).strip() if pd.notna(raw_product_id) else ""
                if product_id == "":
                    row_errors.append("product_id is empty")

                raw_product_name = row.get("product_name")
                product_name = str(raw_product_name).strip() if pd.notna(raw_product_name) else ""
                if product_name == "":
                    row_errors.append("product_name is empty")

                raw_sku = row.get("sku")
                sku = str(raw_sku).strip() if pd.notna(raw_sku) else None
                if sku == "":
                    sku = None

                raw_date = row.get("return_date")
                return_date: Optional[date] = None
                if pd.notna(raw_date):
                    parsed = pd.to_datetime(str(raw_date).strip(), errors="coerce")
                    if pd.isna(parsed):
                        row_errors.append("return_date is not a valid date")
                    else:
                        return_date = parsed.date()
                else:
                    row_errors.append("return_date is empty")

                raw_quantity = row.get("quantity")
                quantity = 1
                if pd.notna(raw_quantity):
                    try:
                        quantity = int(str(raw_quantity).strip())
                    except ValueError:
                        try:
                            f = float(str(raw_quantity).strip())
                            if f.is_integer():
                                quantity = int(f)
                            else:
                                raise ValueError
                        except ValueError:
                            row_errors.append("quantity is not a positive integer")
                            quantity = 1
                    if quantity <= 0:
                        row_errors.append("quantity must be positive")

                raw_reason = row.get(reason_col)
                raw_reason_str = str(raw_reason).strip() if pd.notna(raw_reason) else ""
                if raw_reason_str == "":
                    row_errors.append("reason is empty")
                elif len(raw_reason_str) > 500:
                    row_errors.append("reason exceeds 500 characters")

                if row_errors:
                    errors.append({"row": row_num, "message": "; ".join(row_errors)})
                else:
                    records.append(
                        {
                            "user_id": user_id,
                            "product_id": product_id,
                            "product_name": product_name,
                            "order_id": order_id,
                            "sku": sku,
                            "return_date": to_datetime(return_date),
                            "quantity": quantity,
                            "raw_reason": raw_reason_str,
                            "source": "csv",
                            "created_at": now_utc(),
                        }
                    )

        valid_reasons = [r["raw_reason"] for r in records]
        cat_map = await categorize_reasons(valid_reasons)
        for r in records:
            info = cat_map.get(normalize_reason(r["raw_reason"]), {"category": "other", "confidence": 0.2})
            r["category"] = info["category"]
            r["category_confidence"] = info["confidence"]

        if records:
            await db.returns.insert_many(records)

        await db.upload_jobs.update_one(
            {"_id": job_id},
            {
                "$set": {
                    "status": "complete",
                    "inserted": len(records),
                    "skipped": len(errors),
                    "errors": errors,
                    "categorization_done": True,
                }
            },
        )
    except Exception as exc:
        await db.upload_jobs.update_one(
            {"_id": job_id},
            {
                "$set": {
                    "status": "failed",
                    "inserted": 0,
                    "skipped": 0,
                    "errors": errors + [{"row": 0, "message": str(exc)}],
                    "categorization_done": False,
                }
            },
        )


@app.get("/api/upload/{job_id}/status")
async def upload_status(
    job_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    scope = {} if current_user.get("role") == "admin" else {"user_id": current_user["sub"]}
    job = await db.upload_jobs.find_one({"_id": job_id, **scope})
    if not job:
        return JSONResponse(status_code=404, content={"error": {"code": "not_found", "message": "Upload job not found."}})
    return {
        "job_id": job_id,
        "status": job.get("status"),
        "total_rows": job.get("total_rows", 0),
        "inserted": job.get("inserted", 0),
        "skipped": job.get("skipped", 0),
        "categorization_done": job.get("categorization_done", False),
        "errors": job.get("errors", []),
    }


# ---------------------------------------------------------------------------
# Returns
# ---------------------------------------------------------------------------
@app.post("/api/returns", status_code=201)
async def create_return(
    payload: ReturnRecordCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    info = await categorize_reasons([payload.raw_reason])
    cat_info = info.get(normalize_reason(payload.raw_reason), {"category": "other", "confidence": 0.2})
    doc = {
        "user_id": current_user["sub"],
        "product_id": payload.product_id,
        "product_name": payload.product_name,
        "order_id": payload.order_id,
        "sku": payload.sku,
        "return_date": to_datetime(payload.return_date),
        "quantity": payload.quantity,
        "raw_reason": payload.raw_reason,
        "category": cat_info["category"],
        "category_confidence": cat_info["confidence"],
        "source": "manual",
        "created_at": now_utc(),
    }
    result = await db.returns.insert_one(doc)
    doc["_id"] = result.inserted_id
    return record_out(doc)


@app.get("/api/returns")
async def list_returns(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    product_id: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    filter_query: Dict[str, Any] = user_filter(current_user)
    if product_id:
        filter_query["product_id"] = product_id
    if category:
        if category not in CATEGORIES:
            return JSONResponse(status_code=400, content={"error": {"code": "bad_request", "message": "Invalid category."}})
        filter_query["category"] = category
    if date_from or date_to:
        date_filter: Dict[str, Any] = {}
        if date_from:
            try:
                date_filter["$gte"] = datetime.strptime(date_from, "%Y-%m-%d")
            except ValueError:
                return JSONResponse(status_code=400, content={"error": {"code": "bad_request", "message": "Invalid date_from format. Use YYYY-MM-DD."}})
        if date_to:
            try:
                date_filter["$lte"] = datetime.strptime(date_to, "%Y-%m-%d")
            except ValueError:
                return JSONResponse(status_code=400, content={"error": {"code": "bad_request", "message": "Invalid date_to format. Use YYYY-MM-DD."}})
        filter_query["return_date"] = date_filter
    if search:
        regex = {"$regex": search, "$options": "i"}
        filter_query["$or"] = [
            {"product_name": regex},
            {"raw_reason": regex},
            {"sku": regex},
            {"product_id": regex},
        ]

    total = await db.returns.count_documents(filter_query)
    cursor = db.returns.find(filter_query).skip((page - 1) * page_size).limit(page_size).sort("created_at", -1)
    items = [record_out(doc) async for doc in cursor]
    return {"items": items, "page": page, "page_size": page_size, "total": total}


@app.delete("/api/returns/{record_id}", status_code=204)
async def delete_return(
    record_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    try:
        oid = ObjectId(record_id)
    except Exception:
        return JSONResponse(status_code=404, content={"error": {"code": "not_found", "message": "Return record not found."}})
    scope = user_filter(current_user)
    result = await db.returns.delete_one({"_id": oid, **scope})
    if result.deleted_count == 0:
        return JSONResponse(status_code=404, content={"error": {"code": "not_found", "message": "Return record not found."}})
    return JSONResponse(status_code=204, content={})


# ---------------------------------------------------------------------------
# Analytics
# ---------------------------------------------------------------------------
@app.get("/api/analytics/summary")
async def analytics_summary(current_user: Dict[str, Any] = Depends(get_current_user)):
    await require_db()
    scope = user_filter(current_user)
    total = await db.returns.count_documents(scope)

    cat_pipeline: List[Dict[str, Any]] = [
        {"$match": scope},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    categories_out: List[Dict[str, Any]] = []
    async for doc in db.returns.aggregate(cat_pipeline):
        cat = doc["_id"] or "other"
        count = doc["count"]
        categories_out.append(
            {
                "category": cat,
                "label": category_label(cat),
                "count": count,
                "percentage": round((count / total * 100) if total else 0, 2),
            }
        )

    reason_pipeline: List[Dict[str, Any]] = [
        {"$match": scope},
        {"$group": {"_id": "$raw_reason", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5},
    ]
    top_reasons_out: List[Dict[str, Any]] = []
    async for doc in db.returns.aggregate(reason_pipeline):
        top_reasons_out.append(
            {
                "category": doc.get("_id") or "other",
                "label": category_label("other"),
                "count": doc["count"],
                "percentage": round((doc["count"] / total * 100) if total else 0, 2),
            }
        )

    products_affected = len(await db.returns.distinct("product_id", scope))

    now = now_utc()
    month_start = datetime(now.year, now.month, 1)
    returns_this_month = await db.returns.count_documents({**scope, "return_date": {"$gte": month_start}})

    return {
        "total_returns": total,
        "categories": categories_out,
        "top_reasons": top_reasons_out,
        "products_affected": products_affected,
        "returns_this_month": returns_this_month,
    }


@app.get("/api/analytics/products")
async def analytics_products(current_user: Dict[str, Any] = Depends(get_current_user)):
    await require_db()
    scope = user_filter(current_user)
    pipeline: List[Dict[str, Any]] = [
        {"$match": scope},
        {
            "$group": {
                "_id": {"product_id": "$product_id", "product_name": "$product_name"},
                "return_count": {"$sum": 1},
                "categories": {"$push": "$category"},
            }
        },
        {"$sort": {"return_count": -1}},
    ]
    items_out: List[Dict[str, Any]] = []
    async for doc in db.returns.aggregate(pipeline):
        key = doc["_id"]
        cat_list = doc["categories"]
        dominant = max(set(cat_list), key=cat_list.count) if cat_list else "other"
        items_out.append(
            {
                "product_id": key.get("product_id"),
                "product_name": key.get("product_name"),
                "return_count": doc["return_count"],
                "dominant_category": dominant,
                "dominant_label": category_label(dominant),
            }
        )
    return {"items": items_out}


@app.get("/api/analytics/trends")
async def analytics_trends(
    split_by_category: bool = Query(False),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    scope = user_filter(current_user)
    now = now_utc()
    months: List[str] = []
    for i in range(11, -1, -1):
        year = now.year
        month = now.month - i
        while month <= 0:
            month += 12
            year -= 1
        months.append(f"{year}-{month:02d}")

    total_by_month: Dict[str, int] = {m: 0 for m in months}
    by_category: Dict[str, Dict[str, int]] = {c: {m: 0 for m in months} for c in CATEGORIES}

    pipeline: List[Dict[str, Any]] = [
        {"$match": scope},
        {
            "$group": {
                "_id": {"y": {"$year": "$return_date"}, "m": {"$month": "$return_date"}},
                "count": {"$sum": 1},
                "cats": {"$push": "$category"},
            }
        },
    ]
    async for doc in db.returns.aggregate(pipeline):
        key = doc["_id"]
        month = f"{key['y']}-{key['m']:02d}"
        if month in total_by_month:
            total_by_month[month] = doc["count"]
            for cat in doc["cats"]:
                if cat in by_category:
                    by_category[cat][month] = by_category[cat].get(month, 0) + 1

    response: Dict[str, Any] = {
        "months": months,
        "total": [total_by_month[m] for m in months],
    }
    if split_by_category:
        response["by_category"] = {c: [by_category[c][m] for m in months] for c in CATEGORIES}
    return response


# ---------------------------------------------------------------------------
# Insights
# ---------------------------------------------------------------------------
async def generate_insights_content(scope_filter: Dict[str, Any], user_id: str, force: bool = False) -> Dict[str, Any]:
    count = await db.returns.count_documents(scope_filter)
    generated_at = now_utc()

    if count == 0:
        doc = {
            "user_id": user_id,
            "items": [],
            "generated_at": generated_at,
            "based_on_count": 0,
            "status": "empty",
        }
        await db.insights.replace_one({"user_id": user_id}, doc, upsert=True)
        return {"items": [], "generated_at": generated_at.isoformat(), "status": "empty"}

    existing = None if force else await db.insights.find_one({"user_id": user_id}, sort=[("generated_at", -1)])
    if existing and existing.get("based_on_count") == count:
        return {
            "items": existing.get("items", []),
            "generated_at": serialize_value(existing.get("generated_at")),
            "status": existing.get("status", "ok"),
        }

    stats = await get_summary_stats(scope_filter)
    if not GEMINI_API_KEY:
        items = [
            "Gemini is not configured. Set GEMINI_API_KEY to enable AI-generated insights.",
            f"Categorization is currently using keyword rules for {count} return records.",
        ]
        status = "not_configured"
    else:
        try:
            from google import genai

            client = genai.Client(api_key=GEMINI_API_KEY)
            prompt = (
                "You are an e-commerce returns analyst. Based on the following return statistics, "
                "suggest 3 to 5 short, plain-English actions the seller should take. "
                "Phrase each as a full sentence like: 'Incorrect sizing is the most frequently reported "
                "return reason. Consider reviewing the product sizing information.'\n"
                "Return only the actions, one per line, no bullets, no numbering, no extra text.\n\n"
                f"Statistics: {json.dumps(stats)}"
            )
            response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
            text = response.text or ""
            lines = [l.strip() for l in text.splitlines() if l.strip()]
            items = lines[:5] if lines else ["No clear insights could be generated from the current return data."]
            status = "ok"
        except Exception:
            items = [
                "Gemini could not be reached. Insights below are based on keyword categorization only.",
                f"Total returns analyzed: {count}.",
            ]
            status = "ok"

    doc = {
        "user_id": user_id,
        "items": items,
        "generated_at": generated_at,
        "based_on_count": count,
        "status": status,
    }
    await db.insights.replace_one({"user_id": user_id}, doc, upsert=True)
    return {
        "items": items,
        "generated_at": generated_at.isoformat(),
        "status": status,
    }


@app.get("/api/insights")
async def get_insights(current_user: Dict[str, Any] = Depends(get_current_user)):
    await require_db()
    scope = user_filter(current_user)
    return await generate_insights_content(scope, current_user["sub"], force=False)


@app.post("/api/insights/refresh")
async def refresh_insights(current_user: Dict[str, Any] = Depends(get_current_user)):
    await require_db()
    scope = user_filter(current_user)
    return await generate_insights_content(scope, current_user["sub"], force=True)


# ---------------------------------------------------------------------------
# Monthly reports
# ---------------------------------------------------------------------------
def parse_month(month: str) -> tuple:
    try:
        y, m = month.split("-")
        return int(y), int(m)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid month format. Use YYYY-MM.")


def month_bounds(y: int, m: int):
    start = datetime(y, m, 1)
    if m == 12:
        end = datetime(y + 1, 1, 1)
    else:
        end = datetime(y, m + 1, 1)
    return start, end


@app.get("/api/reports/monthly")
async def monthly_report(
    month: str = Query(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    scope = user_filter(current_user)
    y, m = parse_month(month)
    start, end = month_bounds(y, m)

    date_scope = {**scope, "return_date": {"$gte": start, "$lt": end}}
    total = await db.returns.count_documents(date_scope)

    prev_start, prev_end = month_bounds(y, m - 1) if m > 1 else month_bounds(y - 1, 12)
    prev_total = await db.returns.count_documents({**scope, "return_date": {"$gte": prev_start, "$lt": prev_end}})
    change_percent = round(((total - prev_total) / prev_total * 100) if prev_total else 0, 2)

    cat_pipeline: List[Dict[str, Any]] = [
        {"$match": date_scope},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
    ]
    category_breakdown: List[Dict[str, Any]] = []
    async for doc in db.returns.aggregate(cat_pipeline):
        cat = doc["_id"] or "other"
        category_breakdown.append({"category": cat, "label": category_label(cat), "count": doc["count"]})

    top_products_pipeline: List[Dict[str, Any]] = [
        {"$match": date_scope},
        {
            "$group": {
                "_id": {"product_id": "$product_id", "product_name": "$product_name"},
                "count": {"$sum": 1},
            }
        },
        {"$sort": {"count": -1}},
        {"$limit": 5},
    ]
    top_products: List[Dict[str, Any]] = []
    async for doc in db.returns.aggregate(top_products_pipeline):
        key = doc["_id"]
        top_products.append(
            {"product_id": key.get("product_id"), "product_name": key.get("product_name"), "return_count": doc["count"]}
        )

    if GEMINI_API_KEY:
        try:
            from google import genai

            client = genai.Client(api_key=GEMINI_API_KEY)
            prompt = (
                "Write one short plain-English paragraph summarizing this monthly returns report "
                "for a small online seller. Use business language. No bullet points.\n\n"
                f"Month: {month}\nTotal returns: {total}\nPrevious month: {prev_total}\n"
                f"Change: {change_percent}%\nCategory breakdown: {json.dumps(category_breakdown)}\n"
                f"Top products: {json.dumps(top_products)}"
            )
            response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
            summary = (response.text or "").strip()
        except Exception:
            summary = None
    else:
        summary = None

    if not summary:
        summary = (
            f"In {month}, there were {total} product returns"
            + (f", compared to {prev_total} the previous month ({change_percent:+}%)." if prev_total else ".")
            + f" The most common return categories were {', '.join(c['label'] for c in category_breakdown[:3]) or 'none reported'}."
        )

    return {
        "month": month,
        "total": total,
        "previous_month_total": prev_total,
        "change_percent": change_percent,
        "category_breakdown": category_breakdown,
        "top_products": top_products,
        "summary": summary,
    }


@app.get("/api/reports/monthly/pdf")
async def monthly_report_pdf(
    month: str = Query(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    await require_db()
    scope = user_filter(current_user)
    y, m = parse_month(month)
    start, end = month_bounds(y, m)

    date_scope = {**scope, "return_date": {"$gte": start, "$lt": end}}
    total = await db.returns.count_documents(date_scope)

    prev_start, prev_end = month_bounds(y, m - 1) if m > 1 else month_bounds(y - 1, 12)
    prev_total = await db.returns.count_documents({**scope, "return_date": {"$gte": prev_start, "$lt": prev_end}})
    change_percent = round(((total - prev_total) / prev_total * 100) if prev_total else 0, 2)

    cat_pipeline: List[Dict[str, Any]] = [
        {"$match": date_scope},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    category_breakdown: List[Dict[str, Any]] = []
    async for doc in db.returns.aggregate(cat_pipeline):
        cat = doc["_id"] or "other"
        category_breakdown.append({"category": cat, "label": category_label(cat), "count": doc["count"]})

    top_products_pipeline: List[Dict[str, Any]] = [
        {"$match": date_scope},
        {
            "$group": {
                "_id": {"product_id": "$product_id", "product_name": "$product_name"},
                "count": {"$sum": 1},
            }
        },
        {"$sort": {"count": -1}},
        {"$limit": 5},
    ]
    top_products: List[Dict[str, Any]] = []
    async for doc in db.returns.aggregate(top_products_pipeline):
        key = doc["_id"]
        top_products.append(
            {"product_id": key.get("product_id"), "product_name": key.get("product_name"), "return_count": doc["count"]}
        )

    if GEMINI_API_KEY:
        try:
            from google import genai

            client = genai.Client(api_key=GEMINI_API_KEY)
            prompt = (
                "Write one short plain-English paragraph summarizing this monthly returns report "
                "for a small online seller. Use business language. No bullet points.\n\n"
                f"Month: {month}\nTotal returns: {total}\nPrevious month: {prev_total}\n"
                f"Change: {change_percent}%\nCategory breakdown: {json.dumps(category_breakdown)}\n"
                f"Top products: {json.dumps(top_products)}"
            )
            response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
            summary = (response.text or "").strip()
        except Exception:
            summary = None
    else:
        summary = None

    if not summary:
        summary = (
            f"In {month}, there were {total} product returns"
            + (f", compared to {prev_total} the previous month ({change_percent:+}%)." if prev_total else ".")
            + f" The most common return categories were {', '.join(c['label'] for c in category_breakdown[:3]) or 'none reported'}."
        )

    buffer = io.BytesIO()
    doc_pdf = SimpleDocTemplate(buffer, pagesize=letter, leftMargin=0.9 * inch, rightMargin=0.9 * inch)
    styles = getSampleStyleSheet()
    elements = []
    elements.append(Paragraph(f"Monthly Returns Report - {month}", styles["Title"]))
    elements.append(Spacer(1, 12))
    elements.append(Paragraph(f"Total returns: {total}", styles["Normal"]))
    elements.append(Paragraph(f"Previous month total: {prev_total}", styles["Normal"]))
    elements.append(Paragraph(f"Change: {change_percent:+}%", styles["Normal"]))
    elements.append(Spacer(1, 12))
    elements.append(Paragraph("Category breakdown", styles["Heading2"]))
    table_data = [["Category", "Count"]]
    for c in category_breakdown:
        table_data.append([c["label"], str(c["count"])])
    table = Table(table_data, colWidths=[3.5 * inch, 1.5 * inch])
    table.setStyle(
        TableStyle(
            [
                ("BOX", (0, 0), (-1, -1), 0.5, colors.grey),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
            ]
        )
    )
    elements.append(table)
    elements.append(Spacer(1, 12))
    elements.append(Paragraph("Top products", styles["Heading2"]))
    table_data2 = [["Product", "Returns"]]
    for p in top_products:
        table_data2.append([p.get("product_name", ""), str(p.get("return_count", 0))])
    table2 = Table(table_data2, colWidths=[4 * inch, 1.5 * inch])
    table2.setStyle(
        TableStyle(
            [
                ("BOX", (0, 0), (-1, -1), 0.5, colors.grey),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
            ]
        )
    )
    elements.append(table2)
    elements.append(Spacer(1, 12))
    elements.append(Paragraph("Summary", styles["Heading2"]))
    elements.append(Paragraph(summary, styles["Normal"]))
    doc_pdf.build(elements)
    buffer.seek(0)

    return StreamingResponse(
        io.BytesIO(buffer.read()),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="rere-ai-{month}.pdf"'},
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
