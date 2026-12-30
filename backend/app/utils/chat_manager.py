class ChatManager:
    """Live delivery is switched off on this branch; chats work by polling."""

    async def start(self, redis_url: str | None = None, client=None) -> None:
        return None

    async def stop(self) -> None:
        return None

    async def is_online(self, room: str, user_id: str) -> bool:
        return False

    async def broadcast(self, room: str, payload: dict) -> None:
        return None

    async def disconnect_user(self, user_id: str) -> None:
        return None


chat_manager = ChatManager()