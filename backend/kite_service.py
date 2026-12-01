"""
Thin wrapper around kiteconnect for the rest of the app.
"""
from kiteconnect import KiteConnect
from config import get_settings
from token_store import load_token, save_token, is_token_valid_today, clear_token
from datetime import datetime

_kite: KiteConnect | None = None


def get_kite() -> KiteConnect:
    global _kite
    if _kite is None:
        settings = get_settings()
        _kite = KiteConnect(api_key=settings.kite_api_key)
        token_data = load_token()
        if token_data and is_token_valid_today():
            _kite.set_access_token(token_data["access_token"])
    return _kite


def login_url() -> str:
    kite = get_kite()
    return kite.login_url()


def generate_session(request_token: str) -> dict:
    settings = get_settings()
    kite = get_kite()
    data = kite.generate_session(request_token, api_secret=settings.kite_api_secret)
    access_token = data["access_token"]
    kite.set_access_token(access_token)
    save_token(access_token, datetime.now())
    return {
        "access_token": access_token,
        "user_id": data.get("user_id"),
        "user_name": data.get("user_name"),
        "login_time": datetime.now().isoformat(),
    }


def logout() -> None:
    global _kite
    clear_token()
    _kite = None


def is_logged_in() -> bool:
    return is_token_valid_today() and load_token() is not None


def profile() -> dict:
    return get_kite().profile()


def margins() -> dict:
    return get_kite().margins()


def holdings() -> list:
    return get_kite().holdings()


def positions() -> dict:
    return get_kite().positions()


def orders() -> list:
    return get_kite().orders()


def trades() -> list:
    return get_kite().trades()


def instruments(exchange: str | None = None) -> list:
    kite = get_kite()
    if exchange:
        return kite.instruments(exchange)
    return kite.instruments()


def quote(instruments: list[str]) -> dict:
    return get_kite().quote(instruments)


def ltp(instruments: list[str]) -> dict:
    return get_kite().ltp(instruments)


def ohlc(instruments: list[str]) -> dict:
    return get_kite().ohlc(instruments)


def place_order(
    variety: str,
    exchange: str,
    tradingsymbol: str,
    transaction_type: str,
    quantity: int,
    product: str,
    order_type: str,
    price: float | None = None,
    trigger_price: float | None = None,
    validity: str = "DAY",
    disclosed_quantity: int = 0,
    squareoff: float | None = None,
    stoploss: float | None = None,
    trailing_stoploss: float | None = None,
    tag: str | None = None,
) -> str:
    kite = get_kite()
    params = {
        "variety": variety,
        "exchange": exchange,
        "tradingsymbol": tradingsymbol,
        "transaction_type": transaction_type,
        "quantity": quantity,
        "product": product,
        "order_type": order_type,
        "validity": validity,
        "disclosed_quantity": disclosed_quantity,
    }
    if price is not None:
        params["price"] = price
    if trigger_price is not None:
        params["trigger_price"] = trigger_price
    if squareoff is not None:
        params["squareoff"] = squareoff
    if stoploss is not None:
        params["stoploss"] = stoploss
    if trailing_stoploss is not None:
        params["trailing_stoploss"] = trailing_stoploss
    if tag:
        params["tag"] = tag

    return kite.place_order(**params)


def modify_order(order_id: str, **kwargs) -> str:
    return get_kite().modify_order(order_id=order_id, **kwargs)


def cancel_order(variety: str, order_id: str) -> str:
    return get_kite().cancel_order(variety=variety, order_id=order_id)
