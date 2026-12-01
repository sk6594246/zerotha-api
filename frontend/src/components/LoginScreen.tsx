import { useState } from "react";
import { api } from "../api";
import { Zap, ExternalLink } from "lucide-react";

interface Props {
  onLoginSuccess: () => void;
  autoLoginEnabled?: boolean;
  error?: string | null;
}

export default function LoginScreen({ onLoginSuccess, autoLoginEnabled, error }: Props) {
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(error || null);
  const [autoLogin, setAutoLogin] = useState(!!autoLoginEnabled);

  const handleLogin = async () => {
    setLoading(true);
    setLocalError(null);
    try {
      const { login_url } = await api.loginUrl();
      window.location.href = login_url;
    } catch (e: any) {
      setLocalError(e.message || "Could not get login URL. Check API key in backend .env");
      setLoading(false);
    }
  };

  const toggleAutoLogin = async (enabled: boolean) => {
    setAutoLogin(enabled);
    try {
      await api.setAutoLogin(enabled);
    } catch {
      // ignore
    }
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <Zap size={36} />
          <h1>zerotha-api</h1>
          <p>Zerodha Kite Connect Interface</p>
        </div>

        {localError && <div className="error-banner">{localError}</div>}

        <button className="btn-primary login-btn" onClick={handleLogin} disabled={loading}>
          {loading ? "Redirecting…" : (
            <>
              Login with Zerodha <ExternalLink size={16} />
            </>
          )}
        </button>

        <label className="auto-login-toggle">
          <input
            type="checkbox"
            checked={autoLogin}
            onChange={(e) => toggleAutoLogin(e.target.checked)}
          />
          <span>Enable auto-login (reuse token for the day)</span>
        </label>

        <p className="hint">
          You will be redirected to Zerodha. After successful login you will return here.
          <br />
          Token is stored securely and is valid only for the current trading day.
        </p>
      </div>
    </div>
  );
}
