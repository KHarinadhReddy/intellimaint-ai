"""
IntelliMaint AI - WebSocket Connection Manager
Broadcasts live sensor readings, predictions, and alerts to connected frontend clients.

The simulation service runs in a background thread, so broadcasts are scheduled onto
the FastAPI event loop with run_coroutine_threadsafe.
"""
from __future__ import annotations

import asyncio
import json
from datetime import date, datetime
from typing import List, Optional

from fastapi import WebSocket


def _json_default(obj):
    """Convert non-JSON-serializable objects (e.g. datetime) for WebSocket payloads."""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, (set, tuple)):
        return list(obj)
    try:
        return obj.__dict__
    except Exception:
        return str(obj)


class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self._loop: Optional[asyncio.AbstractEventLoop] = None

    def set_loop(self, loop: asyncio.AbstractEventLoop):
        """Capture the running event loop so worker threads can schedule broadcasts."""
        self._loop = loop

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def _broadcast_async(self, message: dict):
        if not self.active_connections:
            return
        try:
            payload = json.dumps(message, default=_json_default)
        except Exception as exc:
            print(f"[WS] serialization failed: {exc}")
            return
        dead = []
        for ws in list(self.active_connections):
            try:
                await ws.send_text(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)

    def broadcast(self, message: dict):
        """Thread-safe fire-and-forget broadcast to all connected clients."""
        loop = self._loop
        if loop is None or loop.is_closed():
            return
        try:
            asyncio.run_coroutine_threadsafe(self._broadcast_async(message), loop)
        except RuntimeError:
            pass

    async def send_personal(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)


manager = ConnectionManager()
