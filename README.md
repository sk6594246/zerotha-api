# zerotha-api

Fast, responsive web interface for **Zerodha Kite Connect**.

- Fetch holdings, positions, orders, margins, live LTP
- Place all order types (Market, Limit, SL, SL-M, Bracket, Cover, AMO…)
- Fully configurable from the GUI (watchlist, risk, UI, strategy flags)
- Login once per day + optional auto-login (token reused for the trading day)

## Stack

| Layer    | Tech                          |
|----------|-------------------------------|
| Backend  | FastAPI + kiteconnect         |
| Frontend | React 19 + Vite + TypeScript  |
| Storage  | Encrypted local token + JSON config |

## Quick Start

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env → put your KITE_API_KEY and KITE_API_SECRET
# Redirect URL must be: http://localhost:8000/api/auth/callback
# (register the same URL in Kite developer console)

uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

### 3. Login flow

1. Click **Login with Zerodha**
2. You are redirected to Zerodha → login / approve
3. Zerodha redirects back to the backend callback → token is stored encrypted
4. You land on the Dashboard

Token is valid only for the current trading day. Enable **Auto-login** in Config (or on the login screen) so the next time you open the app the same day it skips the redirect.

## Project structure

```
zerotha-api/
├── backend/
│   ├── main.py           # FastAPI routes
│   ├── kite_service.py   # KiteConnect wrapper
│   ├── token_store.py    # Encrypted token persistence
│   ├── config.py
│   ├── models.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api.ts
│   │   └── components/
│   │       ├── LoginScreen.tsx
│   │       ├── Dashboard.tsx
│   │       ├── OrderPanel.tsx
│   │       └── ConfigPanel.tsx
│   └── package.json
├── zerotha-api_Handshake.txt
├── zerotha-api_Featurelist.txt
└── README.md
```

## Important notes

- Never commit your real `.env` or the `data/token.enc` file.
- The redirect URL in Kite app settings **must** match `KITE_REDIRECT_URL`.
- This is a local single-user tool. Do not expose the backend to the public internet without additional auth.
- Strategy auto-execution is prepared (config flag) but not yet running rules — that will be the next iteration.
