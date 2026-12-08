from collections import defaultdict

from fastapi import WebSocket


class ChatManager:
    def __init__(self) -> None:
        # item id -> [(socket, user id)]
        self._rooms: dict[str, list[tuple[WebSocket, str]]] = defaultdict(list)

    def join(self, item_id: str, socket: WebSocket, user_id: str) -> None:
        self._rooms[item_id].append((socket, user_id))

    def leave(self, item_id: str, socket: WebSocket) -> None:
        remaining = [c for c in self._rooms.get(item_id, []) if c[0] is not socket]
        if remaining:
            self._rooms[item_id] = remaining
        else:
            self._rooms.pop(item_id, None)

    def is_online(self, item_id: str, user_id: str) -> bool:
        return any(uid == user_id for _, uid in self._rooms.get(item_id, []))

    async def broadcast(self, item_id: str, payload: dict) -> None:
        for socket, _ in list(self._rooms.get(item_id, [])):
            try:
                await socket.send_json(payload)
            except Exception:
                self.leave(item_id, socket)


chat_manager = ChatManager()