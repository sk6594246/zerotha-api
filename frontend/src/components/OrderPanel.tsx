import { useState } from "react";
import { api } from "../api";

interface Props {
  config: any;
}

const EXCHANGES = ["NSE", "BSE", "NFO", "CDS", "MCX", "BCD"];
const PRODUCTS = ["CNC", "NRML", "MIS", "BO", "CO"];
const ORDER_TYPES = ["MARKET", "LIMIT", "SL", "SL-M"];
const VARIETIES = ["regular", "amo", "co", "iceberg"];

export default function OrderPanel({ config }: Props) {
  const defaults = config?.ui || {};
  const [form, setForm] = useState({
    variety: "regular",
    exchange: "NSE",
    tradingsymbol: "",
    transaction_type: "BUY" as "BUY" | "SELL",
    quantity: 1,
    product: defaults.default_product || "CNC",
    order_type: defaults.default_order_type || "MARKET",
    price: "" as string | number,
    trigger_price: "" as string | number,
    validity: "DAY",
    disclosed_quantity: 0,
    squareoff: "" as string | number,
    stoploss: "" as string | number,
    tag: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const update = (key: string, value: any) => {
    setForm((f) => ({ ...f, [key]: value }));
    setResult(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    const payload: any = {
      variety: form.variety,
      exchange: form.exchange,
      tradingsymbol: form.tradingsymbol.toUpperCase().trim(),
      transaction_type: form.transaction_type,
      quantity: Number(form.quantity),
      product: form.product,
      order_type: form.order_type,
      validity: form.validity,
      disclosed_quantity: Number(form.disclosed_quantity) || 0,
    };

    if (form.order_type === "LIMIT" || form.order_type === "SL") {
      payload.price = Number(form.price);
    }
    if (form.order_type === "SL" || form.order_type === "SL-M") {
      payload.trigger_price = Number(form.trigger_price);
    }
    if (form.product === "BO" || form.variety === "co") {
      if (form.squareoff !== "") payload.squareoff = Number(form.squareoff);
      if (form.stoploss !== "") payload.stoploss = Number(form.stoploss);
    }
    if (form.tag) payload.tag = form.tag;

    try {
      const res = await api.placeOrder(payload);
      setResult({ ok: true, msg: `Order placed • ID: ${res.order_id}` });
    } catch (err: any) {
      setResult({ ok: false, msg: err.message || "Order failed" });
    } finally {
      setSubmitting(false);
    }
  };

  const needsPrice = form.order_type === "LIMIT" || form.order_type === "SL";
  const needsTrigger = form.order_type === "SL" || form.order_type === "SL-M";
  const needsBracket = form.product === "BO" || form.variety === "co";

  return (
    <div className="order-panel">
      <h2>Place Order</h2>

      <form onSubmit={handleSubmit} className="order-form">
        <div className="form-row">
          <label>
            Side
            <div className="side-toggle">
              <button
                type="button"
                className={form.transaction_type === "BUY" ? "buy active" : "buy"}
                onClick={() => update("transaction_type", "BUY")}
              >
                BUY
              </button>
              <button
                type="button"
                className={form.transaction_type === "SELL" ? "sell active" : "sell"}
                onClick={() => update("transaction_type", "SELL")}
              >
                SELL
              </button>
            </div>
          </label>

          <label>
            Exchange
            <select value={form.exchange} onChange={(e) => update("exchange", e.target.value)}>
              {EXCHANGES.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label className="grow">
            Trading Symbol
            <input
              type="text"
              placeholder="RELIANCE"
              value={form.tradingsymbol}
              onChange={(e) => update("tradingsymbol", e.target.value)}
              required
            />
          </label>

          <label>
            Quantity
            <input
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => update("quantity", e.target.value)}
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Product
            <select value={form.product} onChange={(e) => update("product", e.target.value)}>
              {PRODUCTS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>

          <label>
            Order Type
            <select value={form.order_type} onChange={(e) => update("order_type", e.target.value)}>
              {ORDER_TYPES.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </label>

          <label>
            Variety
            <select value={form.variety} onChange={(e) => update("variety", e.target.value)}>
              {VARIETIES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>

        {(needsPrice || needsTrigger) && (
          <div className="form-row">
            {needsPrice && (
              <label>
                Price
                <input
                  type="number"
                  step="0.05"
                  value={form.price}
                  onChange={(e) => update("price", e.target.value)}
                  required={needsPrice}
                />
              </label>
            )}
            {needsTrigger && (
              <label>
                Trigger Price
                <input
                  type="number"
                  step="0.05"
                  value={form.trigger_price}
                  onChange={(e) => update("trigger_price", e.target.value)}
                  required={needsTrigger}
                />
              </label>
            )}
          </div>
        )}

        {needsBracket && (
          <div className="form-row">
            <label>
              Square-off
              <input
                type="number"
                step="0.05"
                value={form.squareoff}
                onChange={(e) => update("squareoff", e.target.value)}
              />
            </label>
            <label>
              Stoploss
              <input
                type="number"
                step="0.05"
                value={form.stoploss}
                onChange={(e) => update("stoploss", e.target.value)}
              />
            </label>
          </div>
        )}

        <div className="form-row">
          <label>
            Tag (optional)
            <input
              type="text"
              maxLength={20}
              value={form.tag}
              onChange={(e) => update("tag", e.target.value)}
              placeholder="my-strategy"
            />
          </label>
        </div>

        <button
          type="submit"
          className={`btn-submit ${form.transaction_type.toLowerCase()}`}
          disabled={submitting || !form.tradingsymbol}
        >
          {submitting ? "Placing…" : `${form.transaction_type} ${form.tradingsymbol || "…"}`}
        </button>

        {result && (
          <div className={`result ${result.ok ? "ok" : "err"}`}>
            {result.msg}
          </div>
        )}
      </form>
    </div>
  );
}
