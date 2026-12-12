"""
Magnet Journal - Local MetaTrader 5 Read-Only Connector (Windows)
-----------------------------------------------------------------
Reads open positions, account telemetry, and closed historical deals
from a running Windows MetaTrader 5 terminal (read-only; never places orders)
and streams updates securely to your Magnet Journal backend.
"""

import asyncio
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone

import MetaTrader5 as mt5
import requests
import websockets

API_BASE_URL = os.getenv("MAGNET_API_URL", "http://localhost:3000").rstrip("/")
BRIDGE_TOKEN = os.getenv("MAGNET_BRIDGE_TOKEN", "").strip()
MT5_LOGIN = os.getenv("MT5_LOGIN", "").strip()
MT5_PASSWORD = os.getenv("MT5_PASSWORD", "").strip()
MT5_SERVER = os.getenv("MT5_SERVER", "").strip()
HISTORY_DAYS = int(os.getenv("MT5_HISTORY_DAYS", "365"))
POLL_SECONDS = float(os.getenv("MT5_POLL_SECONDS", "1.0"))
HISTORY_SYNC_INTERVAL = int(os.getenv("MT5_HISTORY_SYNC_INTERVAL", "15"))


def ensure_mt5_connected() -> bool:
    kwargs = {}
    if MT5_LOGIN and MT5_PASSWORD and MT5_SERVER:
        kwargs = {
            "login": int(MT5_LOGIN),
            "password": MT5_PASSWORD,
            "server": MT5_SERVER,
        }
    if not mt5.initialize(**kwargs):
        print(f"[MT5] Initialize failed: {mt5.last_error()}")
        return False
    info = mt5.terminal_info()
    if info is None or not info.connected:
        print("[MT5] Terminal is not connected to broker server.")
        return False
    return True


def collect_account_stats() -> dict:
    acc = mt5.account_info()
    if acc is None:
        return {}
    return {
        "balance": round(float(acc.balance), 2),
        "equity": round(float(acc.equity), 2),
        "margin": round(float(acc.margin), 2),
        "freeMargin": round(float(acc.margin_free), 2),
        "marginLevel": round(float(acc.margin_level), 2),
        "leverage": int(acc.leverage),
        "currency": str(acc.currency),
    }


def collect_open_positions() -> list[dict]:
    positions = mt5.positions_get()
    if positions is None:
        return []
    result = []
    for p in positions:
        result.append(
            {
                "externalTicket": str(p.ticket),
                "symbol": str(p.symbol),
                "side": "SELL" if p.type == mt5.POSITION_TYPE_SELL else "BUY",
                "volume": float(p.volume),
                "entryPrice": float(p.price_open),
                "currentPrice": float(p.price_current),
                "stopLoss": float(p.sl) if p.sl > 0 else None,
                "takeProfit": float(p.tp) if p.tp > 0 else None,
                "floatingProfit": round(float(p.profit), 2),
                "swap": round(float(p.swap), 2),
                "commission": 0.0,
                "openTime": datetime.fromtimestamp(p.time, tz=timezone.utc).isoformat(),
                "comment": str(p.comment) if p.comment else None,
            }
        )
    return result


def collect_closed_trades(days: int) -> list[dict]:
    utc_to = datetime.now(timezone.utc) + timedelta(days=1)
    utc_from = datetime.now(timezone.utc) - timedelta(days=days)
    deals = mt5.history_deals_get(utc_from, utc_to)
    if deals is None:
        return []

    by_position: dict[int, list] = {}
    for d in deals:
        if d.type not in (mt5.DEAL_TYPE_BUY, mt5.DEAL_TYPE_SELL):
            continue
        by_position.setdefault(int(d.position_id), []).append(d)

    closed_trades = []
    for pos_id, pos_deals in by_position.items():
        pos_deals.sort(key=lambda x: x.time)
        entries = [d for d in pos_deals if d.entry == mt5.DEAL_ENTRY_IN]
        exits = [d for d in pos_deals if d.entry in (mt5.DEAL_ENTRY_OUT, mt5.DEAL_ENTRY_OUT_BY)]
        if not entries or not exits:
            continue

        open_deal = entries[0]
        is_partial = len(exits) > 1
        side = "SELL" if open_deal.type == mt5.DEAL_TYPE_SELL else "BUY"
        entry_comm = sum(float(d.commission) for d in entries)

        for idx, out_deal in enumerate(exits):
            # Each exit deal receives a unique ticket so partial closes remain tracked
            ticket_id = str(out_deal.ticket)
            closed_trades.append(
                {
                    "externalTicket": ticket_id,
                    "positionId": str(pos_id),
                    "symbol": str(out_deal.symbol),
                    "side": side,
                    "volume": float(out_deal.volume),
                    "entryPrice": float(open_deal.price),
                    "exitPrice": float(out_deal.price),
                    "stopLoss": None,
                    "takeProfit": None,
                    "grossProfit": round(float(out_deal.profit), 2),
                    "commission": round(float(out_deal.commission) + (entry_comm if idx == 0 else 0.0), 2),
                    "swap": round(float(out_deal.swap), 2),
                    "fee": round(float(getattr(out_deal, "fee", 0.0)), 2),
                    "openTime": datetime.fromtimestamp(open_deal.time, tz=timezone.utc).isoformat(),
                    "closeTime": datetime.fromtimestamp(out_deal.time, tz=timezone.utc).isoformat(),
                    "isPartialClose": is_partial,
                    "dealCount": len(pos_deals),
                    "comment": str(out_deal.comment or open_deal.comment or ""),
                }
            )
    return closed_trades


def sync_history_rest() -> None:
    trades = collect_closed_trades(HISTORY_DAYS)
    stats = collect_account_stats()
    resp = requests.post(
        f"{API_BASE_URL}/api/mt5/bridge/sync-history",
        headers={
            "X-Bridge-Token": BRIDGE_TOKEN,
            "Content-Type": "application/json",
        },
        json={"trades": trades, "accountStats": stats},
        timeout=20,
    )
    resp.raise_for_status()
    data = resp.json()
    print(
        f"[History Sync] imported={data.get('importedCount', 0)}, duplicatesSkipped={data.get('duplicatesSkipped', 0)}"
    )


async def stream_loop() -> None:
    ws_url = API_BASE_URL.replace("https://", "wss://").replace("http://", "ws://") + "/ws"
    last_history_sync = 0.0

    while True:
        try:
            if not ensure_mt5_connected():
                await asyncio.sleep(5)
                continue

            async with websockets.connect(ws_url, ping_interval=20, ping_timeout=20) as ws:
                await ws.send(json.dumps({"type": "bridge_auth", "bridgeToken": BRIDGE_TOKEN}))
                auth_reply = json.loads(await ws.recv())
                if auth_reply.get("event") != "bridge:ready":
                    print(f"[Bridge Auth Error] {auth_reply}")
                    await asyncio.sleep(10)
                    continue

                print(f"[Connected] Streaming live MT5 data to {ws_url}")
                while True:
                    if not mt5.terminal_info() or not mt5.terminal_info().connected:
                        raise ConnectionError("MT5 terminal disconnected")

                    now = time.time()
                    if now - last_history_sync >= HISTORY_SYNC_INTERVAL:
                        try:
                            sync_history_rest()
                            last_history_sync = now
                        except Exception as exc:
                            print(f"[History Sync Warning] {exc}")

                    payload = {
                        "type": "positions_tick",
                        "positions": collect_open_positions(),
                        "accountStats": collect_account_stats(),
                    }
                    await ws.send(json.dumps(payload))
                    await asyncio.sleep(POLL_SECONDS)
        except Exception as exc:
            print(f"[Reconnect] Bridge connection interrupted ({exc}). Retrying in 5s...")
            mt5.shutdown()
            await asyncio.sleep(5)


if __name__ == "__main__":
    if not BRIDGE_TOKEN.startswith("mt5_"):
        print("Error: Set MAGNET_BRIDGE_TOKEN to your account bridge token (starts with mt5_).")
        sys.exit(1)
    asyncio.run(stream_loop())
