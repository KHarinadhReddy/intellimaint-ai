from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.websocket.manager import manager

router = APIRouter()


@router.websocket("/live")
async def live_ws(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive; echo any client ping
            data = await websocket.receive_text()
            await websocket.send_json({"type": "ack", "echo": data})
    except WebSocketDisconnect:
        manager.disconnect(websocket)
