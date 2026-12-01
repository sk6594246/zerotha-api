from pydantic import BaseModel, Field
from typing import Optional, Literal, Any


class LoginStatus(BaseModel):
    logged_in: bool
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    login_time: Optional[str] = None
    auto_login_enabled: bool = False


class OrderRequest(BaseModel):
    variety: Literal["regular", "amo", "co", "iceberg", "auction"] = "regular"
    exchange: str = Field(..., examples=["NSE", "BSE", "NFO", "CDS", "MCX"])
    tradingsymbol: str
    transaction_type: Literal["BUY", "SELL"]
    quantity: int = Field(..., gt=0)
    product: Literal["CNC", "NRML", "MIS", "BO", "CO"] = "CNC"
    order_type: Literal["MARKET", "LIMIT", "SL", "SL-M"] = "MARKET"
    price: Optional[float] = None
    trigger_price: Optional[float] = None
    validity: Literal["DAY", "IOC", "TTL"] = "DAY"
    disclosed_quantity: int = 0
    squareoff: Optional[float] = None
    stoploss: Optional[float] = None
    trailing_stoploss: Optional[float] = None
    tag: Optional[str] = None


class OrderResponse(BaseModel):
    order_id: str
    status: str = "success"
    message: str = "Order placed"


class QuoteRequest(BaseModel):
    instruments: list[str] = Field(..., examples=[["NSE:RELIANCE", "NSE:INFY"]])


class ConfigUpdate(BaseModel):
    data: dict[str, Any]


class AutoLoginToggle(BaseModel):
    enabled: bool
