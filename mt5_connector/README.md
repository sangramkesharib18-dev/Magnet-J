# Magnet Journal — MT5 Local Connector & Deployment Guide

## Why a Local Connector Is Required
MetaTrader 5 terminals run locally on Windows and expose their IPC bridge only on the local Windows machine (`MetaTrader5` Python API or MQL5 Expert Advisors). Cloud web servers cannot connect directly to your local Windows terminal. This connector bridges your running MT5 terminal securely (read-only) to Magnet Journal over HTTPS + WebSockets.

## Option A: Python MT5 Bridge (Recommended)
1. Install Python 3.10+ on the Windows machine running MetaTrader 5.
2. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
3. Add your MT5 account in **Magnet Journal → Account Settings** and copy your per-account `MAGNET_BRIDGE_TOKEN` (`mt5_...`).
4. Set environment variables and start the bridge:
   ```powershell
   $env:MAGNET_API_URL="https://YOUR_APP_URL"
   $env:MAGNET_BRIDGE_TOKEN="mt5_your_token_here"
   python mt5_bridge.py
   ```
   Optional (if MT5 terminal is not already logged in):
   ```powershell
   $env:MT5_LOGIN="12345678"
   $env:MT5_PASSWORD="your_investor_readonly_password"
   $env:MT5_SERVER="ICMarketsSC-Demo"
   ```

## Option B: MQL5 Expert Advisor Bridge
1. Copy `MagnetJournalBridge.mq5` into `MQL5/Experts/`.
2. Compile in MetaEditor (`F7`).
3. In MetaTrader 5: **Tools → Options → Expert Advisors → Allow WebRequest for listed URL** and add your Magnet Journal URL.
4. Drag `MagnetJournalBridge` onto any chart and paste your per-account Bridge Token into `InpBridgeToken`.

## Environment Variables & Database Migrations
- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` — PostgreSQL runtime pool credentials.
- `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Drizzle Kit migration credentials (`npx drizzle-kit push --config=src/db/drizzle.config.ts`).
- `MT5_ENCRYPTION_KEY` — 32-byte key for encrypting stored read-only investor passwords at rest.
- `APP_URL` — Deployed Cloud Run / Node server URL.

## Production Deployment
- Build frontend bundle: `npm run build`
- Start Node.js + WebSocket server on port `3000`: `npm run start`
