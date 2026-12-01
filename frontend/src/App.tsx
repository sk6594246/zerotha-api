import { useEffect, useState, useCallback } from "react";
import { api } from "./api";
import LoginScreen from "./components/LoginScreen";
import Dashboard from "./components/Dashboard";
import OrderPanel from "./components/OrderPanel";
import ConfigPanel from "./components/ConfigPanel";
import { Activity, Settings, LogOut, Zap } from "lucide-react";
import "./App.css";

type Tab = "dashboard" | "order" | "config";

function App() {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [config, setConfig] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const s = await api.status();
      setStatus(s);
      if (s.logged_in) {
        const cfg = await api.getConfig();
        setConfig(cfg);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const login = params.get("login");
    if (login === "success") {
      window.history.replaceState({}, "", "/");
      refreshStatus();
    } else if (login === "failed" || login === "error") {
      setError("Login failed. Please try again.");
      window.history.replaceState({}, "", "/");
      setLoading(false);
    } else {
      refreshStatus();
    }
  }, [refreshStatus]);

  const handleLogout = async () => {
    await api.logout();
    setStatus({ logged_in: false });
    setTab("dashboard");
  };

  if (loading) {
    return (
      <div className="app loading">
        <div className="spinner" />
        <p>Connecting…</p>
      </div>
    );
  }

  if (!status?.logged_in) {
    return (
      <LoginScreen
        onLoginSuccess={refreshStatus}
        autoLoginEnabled={status?.auto_login_enabled}
        error={error}
      />
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <Zap size={22} className="brand-icon" />
          <span>zerotha-api</span>
        </div>

        <nav className="nav">
          <button
            className={tab === "dashboard" ? "active" : ""}
            onClick={() => setTab("dashboard")}
          >
            <Activity size={16} /> Dashboard
          </button>
          <button
            className={tab === "order" ? "active" : ""}
            onClick={() => setTab("order")}
          >
            Place Order
          </button>
          <button
            className={tab === "config" ? "active" : ""}
            onClick={() => setTab("config")}
          >
            <Settings size={16} /> Config
          </button>
        </nav>

        <div className="user">
          <span className="user-name">{status.user_name || status.user_id}</span>
          <button className="btn-ghost" onClick={handleLogout} title="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="main">
        {tab === "dashboard" && (
          <Dashboard config={config} onConfigChange={setConfig} />
        )}
        {tab === "order" && <OrderPanel config={config} />}
        {tab === "config" && (
          <ConfigPanel config={config} onSave={setConfig} />
        )}
      </main>
    </div>
  );
}

export default App;
