from collections import defaultdict

from fastapi import WebSocket


class ChatManager:
    """Tracks which sockets are connected to which chat room."""

    def __init__(self) -> None:
        # room key -> [(socket, user id)]
        self._rooms: dict[str, list[tuple[WebSocket, str]]] = defaultdict(list)

    def join(self, room: str, socket: WebSocket, user_id: str) -> None:
        self._rooms[room].append((socket, user_id))

    def leave(self, room: str, socket: WebSocket) -> None:
        remaining = [c for c in self._rooms.get(room, []) if c[0] is not socket]
        if remaining:
            self._rooms[room] = remaining
        else:
            self._rooms.pop(room, None)

    def is_online(self, room: str, user_id: str) -> bool:
        return any(uid == user_id for _, uid in self._rooms.get(room, []))

    async def broadcast(self, room: str, payload: dict) -> None:
        for socket, _ in list(self._rooms.get(room, [])):
            try:
                await socket.send_json(payload)
            except Exception:
                self.leave(room, socket)


chat_manager = ChatManager()