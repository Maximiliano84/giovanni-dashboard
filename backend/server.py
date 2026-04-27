from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta, date as date_type
from collections import defaultdict


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")


# ---------- MODELS ----------
def now_iso():
    return datetime.now(timezone.utc).isoformat()

def today_str():
    return datetime.now(timezone.utc).date().isoformat()


class Variety(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    price: float
    created_at: str = Field(default_factory=now_iso)


class VarietyCreate(BaseModel):
    name: str
    price: float


class VarietyUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None


class ExpenseCategory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    created_at: str = Field(default_factory=now_iso)


class ExpenseCategoryCreate(BaseModel):
    name: str


class ExpenseCategoryUpdate(BaseModel):
    name: str


class Sale(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    variety_id: str
    variety_name: str
    unit_price: float
    quantity: int
    total: float
    date: str  # YYYY-MM-DD
    created_at: str = Field(default_factory=now_iso)


class SaleCreate(BaseModel):
    variety_id: str
    quantity: int
    date: Optional[str] = None


class Expense(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category_id: str
    category_name: str
    amount: float
    description: str = ""
    date: str
    created_at: str = Field(default_factory=now_iso)


class ExpenseCreate(BaseModel):
    category_id: str
    amount: float
    description: str = ""
    date: Optional[str] = None


# ---------- VARIETIES ----------
@api_router.get("/varieties", response_model=List[Variety])
async def list_varieties():
    items = await db.varieties.find({}, {"_id": 0}).sort("name", 1).to_list(1000)
    return items


@api_router.post("/varieties", response_model=Variety)
async def create_variety(payload: VarietyCreate):
    obj = Variety(name=payload.name.strip(), price=payload.price)
    await db.varieties.insert_one(obj.model_dump())
    return obj


@api_router.put("/varieties/{variety_id}", response_model=Variety)
async def update_variety(variety_id: str, payload: VarietyUpdate):
    existing = await db.varieties.find_one({"id": variety_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Variedad no encontrada")
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if update:
        if "name" in update:
            update["name"] = update["name"].strip()
        await db.varieties.update_one({"id": variety_id}, {"$set": update})
        # also update name in past sales for consistency
        if "name" in update:
            await db.sales.update_many({"variety_id": variety_id}, {"$set": {"variety_name": update["name"]}})
    updated = await db.varieties.find_one({"id": variety_id}, {"_id": 0})
    return updated


@api_router.delete("/varieties/{variety_id}")
async def delete_variety(variety_id: str):
    res = await db.varieties.delete_one({"id": variety_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Variedad no encontrada")
    return {"ok": True}


# ---------- EXPENSE CATEGORIES ----------
@api_router.get("/expense-categories", response_model=List[ExpenseCategory])
async def list_categories():
    items = await db.expense_categories.find({}, {"_id": 0}).sort("name", 1).to_list(1000)
    return items


@api_router.post("/expense-categories", response_model=ExpenseCategory)
async def create_category(payload: ExpenseCategoryCreate):
    obj = ExpenseCategory(name=payload.name.strip())
    await db.expense_categories.insert_one(obj.model_dump())
    return obj


@api_router.put("/expense-categories/{cat_id}", response_model=ExpenseCategory)
async def update_category(cat_id: str, payload: ExpenseCategoryUpdate):
    existing = await db.expense_categories.find_one({"id": cat_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    new_name = payload.name.strip()
    await db.expense_categories.update_one({"id": cat_id}, {"$set": {"name": new_name}})
    await db.expenses.update_many({"category_id": cat_id}, {"$set": {"category_name": new_name}})
    updated = await db.expense_categories.find_one({"id": cat_id}, {"_id": 0})
    return updated


@api_router.delete("/expense-categories/{cat_id}")
async def delete_category(cat_id: str):
    res = await db.expense_categories.delete_one({"id": cat_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    return {"ok": True}


# ---------- SALES ----------
@api_router.get("/sales", response_model=List[Sale])
async def list_sales(start: Optional[str] = None, end: Optional[str] = None, limit: int = 500):
    q = {}
    if start or end:
        q["date"] = {}
        if start:
            q["date"]["$gte"] = start
        if end:
            q["date"]["$lte"] = end
    items = await db.sales.find(q, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return items


@api_router.post("/sales", response_model=Sale)
async def create_sale(payload: SaleCreate):
    variety = await db.varieties.find_one({"id": payload.variety_id}, {"_id": 0})
    if not variety:
        raise HTTPException(status_code=404, detail="Variedad no encontrada")
    if payload.quantity <= 0:
        raise HTTPException(status_code=400, detail="La cantidad debe ser mayor a 0")
    sale = Sale(
        variety_id=variety["id"],
        variety_name=variety["name"],
        unit_price=variety["price"],
        quantity=payload.quantity,
        total=variety["price"] * payload.quantity,
        date=payload.date or today_str(),
    )
    await db.sales.insert_one(sale.model_dump())
    return sale


@api_router.delete("/sales/{sale_id}")
async def delete_sale(sale_id: str):
    res = await db.sales.delete_one({"id": sale_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Venta no encontrada")
    return {"ok": True}


# ---------- EXPENSES ----------
@api_router.get("/expenses", response_model=List[Expense])
async def list_expenses(start: Optional[str] = None, end: Optional[str] = None, limit: int = 500):
    q = {}
    if start or end:
        q["date"] = {}
        if start:
            q["date"]["$gte"] = start
        if end:
            q["date"]["$lte"] = end
    items = await db.expenses.find(q, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return items


@api_router.post("/expenses", response_model=Expense)
async def create_expense(payload: ExpenseCreate):
    cat = await db.expense_categories.find_one({"id": payload.category_id}, {"_id": 0})
    if not cat:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="El monto debe ser mayor a 0")
    exp = Expense(
        category_id=cat["id"],
        category_name=cat["name"],
        amount=payload.amount,
        description=payload.description.strip(),
        date=payload.date or today_str(),
    )
    await db.expenses.insert_one(exp.model_dump())
    return exp


@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str):
    res = await db.expenses.delete_one({"id": expense_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Gasto no encontrado")
    return {"ok": True}


# ---------- SETTINGS ----------
class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    whatsapp_number: str = ""


SETTINGS_KEY = "global"


@api_router.get("/settings", response_model=Settings)
async def get_settings():
    doc = await db.settings.find_one({"key": SETTINGS_KEY}, {"_id": 0, "key": 0})
    return Settings(**(doc or {}))


@api_router.put("/settings", response_model=Settings)
async def update_settings(payload: Settings):
    cleaned = "".join(ch for ch in payload.whatsapp_number if ch.isdigit())
    data = {"whatsapp_number": cleaned}
    await db.settings.update_one(
        {"key": SETTINGS_KEY},
        {"$set": data},
        upsert=True,
    )
    return Settings(**data)


# ---------- STATS ----------
def date_range_for(period: str):
    today = datetime.now(timezone.utc).date()
    if period == "today":
        return today.isoformat(), today.isoformat()
    if period == "week":
        start = today - timedelta(days=today.weekday())  # Monday
        return start.isoformat(), today.isoformat()
    if period == "month":
        start = today.replace(day=1)
        return start.isoformat(), today.isoformat()
    if period == "year":
        start = today.replace(month=1, day=1)
        return start.isoformat(), today.isoformat()
    raise HTTPException(status_code=400, detail="Periodo inválido")


async def aggregate_period(period: str):
    start, end = date_range_for(period)
    sales = await db.sales.find({"date": {"$gte": start, "$lte": end}}, {"_id": 0, "total": 1, "quantity": 1}).to_list(10000)
    expenses = await db.expenses.find({"date": {"$gte": start, "$lte": end}}, {"_id": 0, "amount": 1}).to_list(10000)
    total_sales = sum(s["total"] for s in sales)
    total_expenses = sum(e["amount"] for e in expenses)
    qty_sold = sum(s["quantity"] for s in sales)
    return {
        "period": period,
        "start": start,
        "end": end,
        "total_sales": total_sales,
        "total_expenses": total_expenses,
        "profit": total_sales - total_expenses,
        "quantity_sold": qty_sold,
        "sales_count": len(sales),
        "expenses_count": len(expenses),
    }


@api_router.get("/stats/summary")
async def stats_summary():
    return {
        "today": await aggregate_period("today"),
        "week": await aggregate_period("week"),
        "month": await aggregate_period("month"),
        "year": await aggregate_period("year"),
    }


@api_router.get("/stats/trends")
async def stats_trends(days: int = 30):
    today = datetime.now(timezone.utc).date()
    start = today - timedelta(days=days - 1)
    start_str = start.isoformat()
    end_str = today.isoformat()

    sales = await db.sales.find({"date": {"$gte": start_str, "$lte": end_str}}, {"_id": 0, "date": 1, "total": 1, "quantity": 1}).to_list(10000)
    expenses = await db.expenses.find({"date": {"$gte": start_str, "$lte": end_str}}, {"_id": 0, "date": 1, "amount": 1}).to_list(10000)

    by_day = {}
    for i in range(days):
        d = (start + timedelta(days=i)).isoformat()
        by_day[d] = {"date": d, "sales": 0.0, "expenses": 0.0, "profit": 0.0, "quantity": 0}

    for s in sales:
        d = s["date"]
        if d in by_day:
            by_day[d]["sales"] += s["total"]
            by_day[d]["quantity"] += s["quantity"]
    for e in expenses:
        d = e["date"]
        if d in by_day:
            by_day[d]["expenses"] += e["amount"]
    for d in by_day:
        by_day[d]["profit"] = by_day[d]["sales"] - by_day[d]["expenses"]

    return sorted(by_day.values(), key=lambda x: x["date"])


@api_router.get("/stats/top-varieties")
async def stats_top_varieties(limit: int = 5, period: str = "month"):
    start, end = date_range_for(period)
    sales = await db.sales.find({"date": {"$gte": start, "$lte": end}}, {"_id": 0, "variety_id": 1, "variety_name": 1, "quantity": 1, "total": 1}).to_list(10000)
    agg = defaultdict(lambda: {"variety_id": None, "variety_name": "", "quantity": 0, "revenue": 0.0})
    for s in sales:
        key = s["variety_id"]
        agg[key]["variety_id"] = key
        agg[key]["variety_name"] = s["variety_name"]
        agg[key]["quantity"] += s["quantity"]
        agg[key]["revenue"] += s["total"]
    items = sorted(agg.values(), key=lambda x: x["quantity"], reverse=True)[:limit]
    return items


def historical_range(date_str: str, period: str):
    try:
        d = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Fecha inválida (formato YYYY-MM-DD)")
    if period == "day":
        return d.isoformat(), d.isoformat()
    if period == "week":
        start = d - timedelta(days=d.weekday())  # Monday
        end = start + timedelta(days=6)
        return start.isoformat(), end.isoformat()
    if period == "month":
        start = d.replace(day=1)
        # last day of month
        if start.month == 12:
            next_month = start.replace(year=start.year + 1, month=1)
        else:
            next_month = start.replace(month=start.month + 1)
        end = next_month - timedelta(days=1)
        return start.isoformat(), end.isoformat()
    raise HTTPException(status_code=400, detail="Periodo inválido (day/week/month)")


@api_router.get("/stats/historical")
async def stats_historical(date: str, period: str = "day"):
    start, end = historical_range(date, period)
    sales = await db.sales.find({"date": {"$gte": start, "$lte": end}}, {"_id": 0}).sort("created_at", -1).to_list(10000)
    expenses = await db.expenses.find({"date": {"$gte": start, "$lte": end}}, {"_id": 0}).sort("created_at", -1).to_list(10000)

    return {
        "period": period,
        "start": start,
        "end": end,
        "total_sales": sum(s["total"] for s in sales),
        "total_expenses": sum(e["amount"] for e in expenses),
        "profit": sum(s["total"] for s in sales) - sum(e["amount"] for e in expenses),
        "quantity_sold": sum(s["quantity"] for s in sales),
        "sales_count": len(sales),
        "expenses_count": len(expenses),
        "top_varieties": _aggregate_top_varieties(sales)[:5],
        "expenses_breakdown": _aggregate_expenses_by_category(expenses),
        "daily": _aggregate_daily(sales, expenses, start, end),
        "sales": sales,
        "expenses": expenses,
    }


def _aggregate_top_varieties(sales):
    agg = defaultdict(lambda: {"variety_id": None, "variety_name": "", "quantity": 0, "revenue": 0.0})
    for s in sales:
        k = s["variety_id"]
        agg[k]["variety_id"] = k
        agg[k]["variety_name"] = s["variety_name"]
        agg[k]["quantity"] += s["quantity"]
        agg[k]["revenue"] += s["total"]
    return sorted(agg.values(), key=lambda x: x["quantity"], reverse=True)


def _aggregate_expenses_by_category(expenses):
    agg = defaultdict(lambda: {"category_id": None, "category_name": "", "amount": 0.0, "count": 0})
    for e in expenses:
        k = e["category_id"]
        agg[k]["category_id"] = k
        agg[k]["category_name"] = e["category_name"]
        agg[k]["amount"] += e["amount"]
        agg[k]["count"] += 1
    return sorted(agg.values(), key=lambda x: x["amount"], reverse=True)


def _aggregate_daily(sales, expenses, start, end):
    s_date = datetime.strptime(start, "%Y-%m-%d").date()
    e_date = datetime.strptime(end, "%Y-%m-%d").date()
    daily = {}
    cur = s_date
    while cur <= e_date:
        daily[cur.isoformat()] = {"date": cur.isoformat(), "sales": 0.0, "expenses": 0.0, "profit": 0.0, "quantity": 0}
        cur += timedelta(days=1)
    for s in sales:
        if s["date"] in daily:
            daily[s["date"]]["sales"] += s["total"]
            daily[s["date"]]["quantity"] += s["quantity"]
    for e in expenses:
        if e["date"] in daily:
            daily[e["date"]]["expenses"] += e["amount"]
    for k in daily:
        daily[k]["profit"] = daily[k]["sales"] - daily[k]["expenses"]
    return sorted(daily.values(), key=lambda x: x["date"])


@api_router.get("/stats/expenses-breakdown")
async def stats_expenses_breakdown(period: str = "month"):
    start, end = date_range_for(period)
    expenses = await db.expenses.find({"date": {"$gte": start, "$lte": end}}, {"_id": 0, "category_id": 1, "category_name": 1, "amount": 1}).to_list(10000)
    agg = defaultdict(lambda: {"category_id": None, "category_name": "", "amount": 0.0, "count": 0})
    for e in expenses:
        key = e["category_id"]
        agg[key]["category_id"] = key
        agg[key]["category_name"] = e["category_name"]
        agg[key]["amount"] += e["amount"]
        agg[key]["count"] += 1
    return sorted(agg.values(), key=lambda x: x["amount"], reverse=True)


@api_router.get("/")
async def root():
    return {"app": "Pizzería Manager", "status": "ok"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
