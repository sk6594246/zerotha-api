import { useEffect, useState, useCallback } from "react";
import { api } from "../api";
import { RefreshCw, TrendingUp, TrendingDown } from "lucide-react";

interface Props {
  config: any;
  onConfigChange: (cfg: any) => void;
}

export default function Dashboard({ config }: Props) {
  const [holdings, setHoldings] = useState<any[]>([]);
  const [positions, setPositions] = useState<any>({ net: [], day: [] });
  const [orders, setOrders] = useState<any[]>([]);
  const [margins, setMargins] = useState<any>(null);
  const [quotes, setQuotes] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const watchlist: string[] = config?.watchlist || [];
  const refreshMs = config?.ui?.refresh_interval_ms || 3000;
  const showHoldings = config?.ui?.show_holdings !== false;
  const showPositions = config?.ui?.show_positions !== false;
  const showOrders = config?.ui?.show_orders !== false;

  const load = useCallback(async () => {
    try {
      const promises: Promise<any>[] = [];
      if (showHoldings) promises.push(api.holdings().then(setHoldings));
      if (showPositions) promises.push(api.positions().then(setPositions));
      if (showOrders) promises.push(api.orders().then(setOrders));
      promises.push(api.margins().then(setMargins));

      if (watchlist.length > 0) {
        promises.push(
          api.ltp(watchlist).then((data) => setQuotes(data || {}))
        );
      }

      await Promise.all(promises);
      setLastUpdate(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [showHoldings, showPositions, showOrders, watchlist]);

  useEffect(() => {
    load();
    const id = setInterval(load, refreshMs);
    return () => clearInterval(id);
  }, [load, refreshMs]);

  const equity = margins?.equity;
  const net = positions?.net || [];

  return (
    <div className="dashboard">
      <div className="dash-header">
        <h2>Dashboard</h2>
        <div className="dash-meta">
          {lastUpdate && (
            <span className="last-update">
              Updated {lastUpdate.toLocaleTimeString()}
            </span>
          )}
          <button className="btn-ghost" onClick={load} title="Refresh now">
            <RefreshCw size={16} className={loading ? "spin" : ""} />
          </button>
        </div>
      </div>

      {equity && (
        <div className="cards-row">
          <div className="card metric">
            <span className="label">Available Cash</span>
            <span className="value">
              ₹{Number(equity.available?.cash || 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="card metric">
            <span className="label">Used Margin</span>
            <span className="value">
              ₹{Number(equity.utilised?.debits || 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="card metric">
            <span className="label">Net</span>
            <span className="value">
              ₹{Number(equity.net || 0).toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      )}

      {watchlist.length > 0 && (
        <section className="section">
          <h3>Watchlist</h3>
          <div className="watchlist-grid">
            {watchlist.map((inst) => {
              const q = quotes[inst];
              const ltp = q?.last_price ?? "—";
              const change = q?.net_change ?? 0;
              const pct = q?.ohlc ? ((ltp - q.ohlc.close) / q.ohlc.close) * 100 : 0;
              const up = change >= 0;
              return (
                <div key={inst} className="watch-item">
                  <span className="sym">{inst.split(":")[1] || inst}</span>
                  <span className="ltp">₹{typeof ltp === "number" ? ltp.toFixed(2) : ltp}</span>
                  <span className={`chg ${up ? "up" : "down"}`}>
                    {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {typeof change === "number" ? change.toFixed(2) : "—"}
                    {typeof pct === "number" && !isNaN(pct) ? ` (${pct.toFixed(2)}%)` : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {showPositions && (
        <section className="section">
          <h3>Positions ({net.length})</h3>
          {net.length === 0 ? (
            <p className="empty">No open positions</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Qty</th>
                    <th>Avg</th>
                    <th>LTP</th>
                    <th>P&L</th>
                    <th>Product</th>
                  </tr>
                </thead>
                <tbody>
                  {net.map((p: any) => (
                    <tr key={p.tradingsymbol + p.product}>
                      <td>{p.tradingsymbol}</td>
                      <td className={p.quantity > 0 ? "up" : p.quantity < 0 ? "down" : ""}>
                        {p.quantity}
                      </td>
                      <td>{Number(p.average_price).toFixed(2)}</td>
                      <td>{Number(p.last_price).toFixed(2)}</td>
                      <td className={p.pnl >= 0 ? "up" : "down"}>
                        {Number(p.pnl).toFixed(2)}
                      </td>
                      <td>{p.product}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showHoldings && (
        <section className="section">
          <h3>Holdings ({holdings.length})</h3>
          {holdings.length === 0 ? (
            <p className="empty">No holdings</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Qty</th>
                    <th>Avg</th>
                    <th>LTP</th>
                    <th>P&L</th>
                    <th>Day Chg</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((h: any) => (
                    <tr key={h.tradingsymbol}>
                      <td>{h.tradingsymbol}</td>
                      <td>{h.quantity}</td>
                      <td>{Number(h.average_price).toFixed(2)}</td>
                      <td>{Number(h.last_price).toFixed(2)}</td>
                      <td className={h.pnl >= 0 ? "up" : "down"}>
                        {Number(h.pnl).toFixed(2)}
                      </td>
                      <td className={h.day_change >= 0 ? "up" : "down"}>
                        {Number(h.day_change).toFixed(2)} ({Number(h.day_change_percentage).toFixed(2)}%)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showOrders && (
        <section className="section">
          <h3>Orders (today)</h3>
          {orders.length === 0 ? (
            <p className="empty">No orders today</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Symbol</th>
                    <th>Type</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Product</th>
                  </tr>
                </thead>
                <tbody>
                  {[...orders].reverse().slice(0, 30).map((o: any) => (
                    <tr key={o.order_id}>
                      <td>{o.order_timestamp?.split(" ")[1] || "—"}</td>
                      <td>{o.tradingsymbol}</td>
                      <td className={o.transaction_type === "BUY" ? "up" : "down"}>
                        {o.transaction_type}
                      </td>
                      <td>{o.quantity}</td>
                      <td>{o.price || o.average_price || "—"}</td>
                      <td>
                        <span className={`badge status-${o.status?.toLowerCase()}`}>
                          {o.status}
                        </span>
                      </td>
                      <td>{o.product}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
