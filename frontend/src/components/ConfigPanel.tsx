import { useState, useEffect } from "react";
import { api } from "../api";
import { Save, Plus, Trash2 } from "lucide-react";

interface Props {
  config: any;
  onSave: (cfg: any) => void;
}

export default function ConfigPanel({ config, onSave }: Props) {
  const [cfg, setCfg] = useState<any>(config || {});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [newSymbol, setNewSymbol] = useState("");

  useEffect(() => {
    setCfg(config || {});
  }, [config]);

  const update = (path: string, value: any) => {
    setCfg((prev: any) => {
      const next = structuredClone(prev);
      const keys = path.split(".");
      let cur = next;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!cur[keys[i]]) cur[keys[i]] = {};
        cur = cur[keys[i]];
      }
      cur[keys[keys.length - 1]] = value;
      return next;
    });
    setMsg(null);
  };

  const addToWatchlist = () => {
    const sym = newSymbol.trim().toUpperCase();
    if (!sym) return;
    const list = cfg.watchlist || [];
    if (list.includes(sym)) return;
    const full = sym.includes(":") ? sym : `NSE:${sym}`;
    update("watchlist", [...list, full]);
    setNewSymbol("");
  };

  const removeFromWatchlist = (sym: string) => {
    update(
      "watchlist",
      (cfg.watchlist || []).filter((s: string) => s !== sym)
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const saved = await api.updateConfig(cfg);
      onSave(saved);
      setMsg("Configuration saved");
    } catch (e: any) {
      setMsg("Error: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const risk = cfg.risk || {};
  const ui = cfg.ui || {};
  const strategy = cfg.strategy || {};

  return (
    <div className="config-panel">
      <div className="config-header">
        <h2>Configuration</h2>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={16} /> {saving ? "Saving…" : "Save All"}
        </button>
      </div>

      {msg && <div className={`result ${msg.startsWith("Error") ? "err" : "ok"}`}>{msg}</div>}

      <section className="section">
        <h3>Watchlist</h3>
        <div className="watchlist-edit">
          {(cfg.watchlist || []).map((s: string) => (
            <div key={s} className="chip">
              {s}
              <button type="button" onClick={() => removeFromWatchlist(s)}>
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
        <div className="add-row">
          <input
            type="text"
            placeholder="NSE:RELIANCE or RELIANCE"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addToWatchlist()}
          />
          <button type="button" className="btn-ghost" onClick={addToWatchlist}>
            <Plus size={16} /> Add
          </button>
        </div>
      </section>

      <section className="section">
        <h3>Risk Parameters</h3>
        <div className="form-grid">
          <label>
            Max Loss / Day (₹)
            <input
              type="number"
              value={risk.max_loss_per_day ?? 5000}
              onChange={(e) => update("risk.max_loss_per_day", Number(e.target.value))}
            />
          </label>
          <label>
            Max Position Size (₹)
            <input
              type="number"
              value={risk.max_position_size ?? 100000}
              onChange={(e) => update("risk.max_position_size", Number(e.target.value))}
            />
          </label>
          <label>
            Default Stoploss %
            <input
              type="number"
              step="0.1"
              value={risk.default_stoploss_pct ?? 1.5}
              onChange={(e) => update("risk.default_stoploss_pct", Number(e.target.value))}
            />
          </label>
          <label>
            Max Open Orders
            <input
              type="number"
              value={risk.max_open_orders ?? 10}
              onChange={(e) => update("risk.max_open_orders", Number(e.target.value))}
            />
          </label>
        </div>
      </section>

      <section className="section">
        <h3>UI & Data Display</h3>
        <div className="form-grid">
          <label>
            Refresh Interval (ms)
            <input
              type="number"
              min={1000}
              step={500}
              value={ui.refresh_interval_ms ?? 2000}
              onChange={(e) => update("ui.refresh_interval_ms", Number(e.target.value))}
            />
          </label>
          <label>
            Default Product
            <select
              value={ui.default_product || "CNC"}
              onChange={(e) => update("ui.default_product", e.target.value)}
            >
              <option value="CNC">CNC</option>
              <option value="NRML">NRML</option>
              <option value="MIS">MIS</option>
            </select>
          </label>
          <label>
            Default Order Type
            <select
              value={ui.default_order_type || "MARKET"}
              onChange={(e) => update("ui.default_order_type", e.target.value)}
            >
              <option value="MARKET">MARKET</option>
              <option value="LIMIT">LIMIT</option>
              <option value="SL">SL</option>
              <option value="SL-M">SL-M</option>
            </select>
          </label>
        </div>

        <div className="checks">
          <label>
            <input
              type="checkbox"
              checked={ui.show_holdings !== false}
              onChange={(e) => update("ui.show_holdings", e.target.checked)}
            />
            Show Holdings
          </label>
          <label>
            <input
              type="checkbox"
              checked={ui.show_positions !== false}
              onChange={(e) => update("ui.show_positions", e.target.checked)}
            />
            Show Positions
          </label>
          <label>
            <input
              type="checkbox"
              checked={ui.show_orders !== false}
              onChange={(e) => update("ui.show_orders", e.target.checked)}
            />
            Show Orders
          </label>
        </div>
      </section>

      <section className="section">
        <h3>Strategy / Auto Rules</h3>
        <p className="hint">
          Strategy engine is prepared. You can enable it and later add rule definitions
          (entry/exit conditions, indicators). Currently runs in manual mode.
        </p>
        <label className="checks">
          <input
            type="checkbox"
            checked={!!strategy.enabled}
            onChange={(e) => update("strategy.enabled", e.target.checked)}
          />
          Enable strategy engine (future auto execution)
        </label>
        <label>
          Strategy Name
          <input
            type="text"
            value={strategy.name || "manual"}
            onChange={(e) => update("strategy.name", e.target.value)}
          />
        </label>
      </section>

      <section className="section">
        <h3>Login Behaviour</h3>
        <label className="checks">
          <input
            type="checkbox"
            checked={!!cfg.auto_login}
            onChange={(e) => update("auto_login", e.target.checked)}
          />
          Auto-login (reuse access token for the trading day)
        </label>
      </section>
    </div>
  );
}
