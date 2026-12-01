const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  status: () => request<any>("/api/auth/status"),
  loginUrl: () => request<{ login_url: string }>("/api/auth/login-url"),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  setAutoLogin: (enabled: boolean) =>
    request("/api/auth/auto-login", {
      method: "POST",
      body: JSON.stringify({ enabled }),
    }),

  profile: () => request<any>("/api/profile"),
  margins: () => request<any>("/api/margins"),
  holdings: () => request<any[]>("/api/holdings"),
  positions: () => request<any>("/api/positions"),
  orders: () => request<any[]>("/api/orders"),
  trades: () => request<any[]>("/api/trades"),
  quote: (instruments: string[]) =>
    request<any>("/api/quote", {
      method: "POST",
      body: JSON.stringify({ instruments }),
    }),
  ltp: (instruments: string[]) =>
    request<any>("/api/ltp", {
      method: "POST",
      body: JSON.stringify({ instruments }),
    }),

  placeOrder: (order: any) =>
    request<{ order_id: string; message: string }>("/api/order", {
      method: "POST",
      body: JSON.stringify(order),
    }),
  cancelOrder: (variety: string, orderId: string) =>
    request(`/api/order/${variety}/${orderId}`, { method: "DELETE" }),

  getConfig: () => request<any>("/api/config"),
  updateConfig: (data: any) =>
    request("/api/config", {
      method: "PUT",
      body: JSON.stringify({ data }),
    }),
};
