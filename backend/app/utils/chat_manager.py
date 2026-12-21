class ChatManager:
    """Live delivery is switched off on this branch; chats work by polling."""

    def is_online(self, room: str, user_id: str) -> bool:
        return False

    async def broadcast(self, room: str, payload: dict) -> None:
        return None


chat_manager = ChatManager()