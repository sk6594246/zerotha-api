"""
zerotha-api – FastAPI backend for Zerodha Kite Connect
"""
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, JSONResponse
from contextlib import asynccontextmanager
import json
from pathlib import Path

from config import get_settings
from models import (
    LoginStatus, OrderRequest, OrderResponse,
    QuoteRequest, ConfigUpdate, AutoLoginToggle
)
import kite_service as kite
from token_store import load_token, is_token_valid_today

CONFIG_FILE = Path("./data/app_config.json")

DEFAULT_CONFIG = {
    "auto_login": False,
    "watchlist": ["NSE:RELIANCE", "NSE:INFY", "NSE:TCS", "NSE:HDFCBANK"],
    "risk": {
        "max_loss_per_day": 5000,
        "max_position_size": 100000,
        "default_stoploss_pct": 1.5,
        "max_open_orders": 10,
    },
    "strategy": {
        "enabled": False,
        "name": "manual",
        "rules": [],
    },
    "ui": {
        "refresh_interval_ms": 2000,
        "show_holdings": True,
        "show_positions": True,
        "show_orders": True,
        "default_product": "CNC",
        "default_order_type": "MARKET",
    },
}


def load_config() -> dict:
    if CONFIG_FILE.exists():
        try:
            return json.loads(CONFIG_FILE.read_text())
        except Exception:
            pass
    return DEFAULT_CONFIG.copy()


def save_config(cfg: dict) -> None:
    CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
    CONFIG_FILE.write_text(json.dumps(cfg, indent=2))


@asynccontextmanager
async def lifespan(app: FastAPI):
    get_settings().data_dir.mkdir(parents=True, exist_ok=True)
    if not CONFIG_FILE.exists():
        save_config(DEFAULT_CONFIG)
    yield


app = FastAPI(
    title="zerotha-api",
    description="Zerodha Kite Connect interface with configurable trading logic",
    version="0.1.0",
    lifespan=lifespan,
)

settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/auth/status", response_model=LoginStatus)
def auth_status():
    cfg = load_config()
    if not kite.is_logged_in():
        return LoginStatus(logged_in=False, auto_login_enabled=cfg.get("auto_login", False))

    token = load_token()
    try:
        profile = kite.profile()
        return LoginStatus(
            logged_in=True,
            user_id=profile.get("user_id"),
            user_name=profile.get("user_name"),
            login_time=token.get("login_time") if token else None,
            auto_login_enabled=cfg.get("auto_login", False),
        )
    except Exception:
        return LoginStatus(logged_in=False, auto_login_enabled=cfg.get("auto_login", False))


@app.get("/api/auth/login-url")
def get_login_url():
    if not settings.kite_api_key or not settings.kite_api_secret:
        raise HTTPException(400, "KITE_API_KEY and KITE_API_SECRET not configured in .env")
    return {"login_url": kite.login_url()}


@app.get("/api/auth/callback")
def auth_callback(request_token: str = Query(...), status: str = Query("success")):
    if status != "success":
        return RedirectResponse(f"{settings.frontend_origin}/?login=failed")

    try:
        session = kite.generate_session(request_token)
        return RedirectResponse(f"{settings.frontend_origin}/?login=success")
    except Exception as e:
        return RedirectResponse(f"{settings.frontend_origin}/?login=error&msg={str(e)}")


@app.post("/api/auth/logout")
def auth_logout():
    kite.logout()
    return {"status": "logged_out"}


@app.post("/api/auth/auto-login")
def toggle_auto_login(body: AutoLoginToggle):
    cfg = load_config()
    cfg["auto_login"] = body.enabled
    save_config(cfg)
    return {"auto_login": body.enabled}


@app.get("/api/profile")
def get_profile():
    _require_login()
    return kite.profile()


@app.get("/api/margins")
def get_margins():
    _require_login()
    return kite.margins()


@app.get("/api/holdings")
def get_holdings():
    _require_login()
    return kite.holdings()


@app.get("/api/positions")
def get_positions():
    _require_login()
    return kite.positions()


@app.get("/api/orders")
def get_orders():
    _require_login()
    return kite.orders()


@app.get("/api/trades")
def get_trades():
    _require_login()
    return kite.trades()


@app.get("/api/instruments")
def get_instruments(exchange: str | None = None):
    _require_login()
    return kite.instruments(exchange)


@app.post("/api/quote")
def get_quote(body: QuoteRequest):
    _require_login()
    return kite.quote(body.instruments)


@app.post("/api/ltp")
def get_ltp(body: QuoteRequest):
    _require_login()
    return kite.ltp(body.instruments)


@app.post("/api/ohlc")
def get_ohlc(body: QuoteRequest):
    _require_login()
    return kite.ohlc(body.instruments)


@app.post("/api/order", response_model=OrderResponse)
def place_order(body: OrderRequest):
    _require_login()
    try:
        order_id = kite.place_order(
            variety=body.variety,
            exchange=body.exchange,
            tradingsymbol=body.tradingsymbol,
            transaction_type=body.transaction_type,
            quantity=body.quantity,
            product=body.product,
            order_type=body.order_type,
            price=body.price,
            trigger_price=body.trigger_price,
            validity=body.validity,
            disclosed_quantity=body.disclosed_quantity,
            squareoff=body.squareoff,
            stoploss=body.stoploss,
            trailing_stoploss=body.trailing_stoploss,
            tag=body.tag,
        )
        return OrderResponse(order_id=str(order_id), message="Order placed successfully")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/api/order/{variety}/{order_id}")
def cancel_order(variety: str, order_id: str):
    _require_login()
    try:
        result = kite.cancel_order(variety=variety, order_id=order_id)
        return {"order_id": result, "status": "cancelled"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/config")
def get_config():
    return load_config()


@app.put("/api/config")
def update_config(body: ConfigUpdate):
    cfg = load_config()
    for k, v in body.data.items():
        if isinstance(v, dict) and k in cfg and isinstance(cfg[k], dict):
            cfg[k].update(v)
        else:
            cfg[k] = v
    save_config(cfg)
    return cfg


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "logged_in": kite.is_logged_in(),
        "token_valid_today": is_token_valid_today(),
    }


def _require_login():
    if not kite.is_logged_in():
        raise HTTPException(status_code=401, detail="Not logged in. Please login with Zerodha first.")
