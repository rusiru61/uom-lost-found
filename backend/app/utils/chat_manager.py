import asyncio
import json
import logging
from collections import defaultdict

from fastapi import WebSocket

logger = logging.getLogger(__name__)

CHANNEL = "uom:chat"
PRESENCE_PREFIX = "uom:presence:"
PRESENCE_TTL_SECONDS = 3600
RETRY_SECONDS = 2
CLOSE_NOT_ALLOWED = 4401


class ChatManager:
    """Tracks which sockets are connected to which chat room.

    On its own it keeps everything in this server's memory. Given a Redis, several
    server copies share chat delivery (publish and subscribe) and who is online
    (counters), and each copy still hands messages to its own sockets only.
    """

    def __init__(self) -> None:
        self._rooms: dict[str, list[tuple[WebSocket, str]]] = defaultdict(list)
        self._members: dict[WebSocket, tuple[str, str]] = {}  # socket -> (room, user)
        self._redis = None
        self._listener: asyncio.Task | None = None
        self._ready = asyncio.Event()

    # --- life cycle -----------------------------------------------------

    async def start(self, redis_url: str | None = None, client=None) -> None:
        if client is None and redis_url:
            from redis.asyncio import Redis

            client = Redis.from_url(redis_url, decode_responses=True)
        if client is None:
            return

        self._redis = client
        self._ready = asyncio.Event()
        self._listener = asyncio.create_task(self._listen())

        try:
            await asyncio.wait_for(self._ready.wait(), timeout=5)
        except asyncio.TimeoutError:
            logger.warning("Redis isn't reachable yet; chat works per server until it is")

    async def stop(self) -> None:
        if self._listener:
            self._listener.cancel()
            try:
                await self._listener
            except (asyncio.CancelledError, Exception):
                pass
            self._listener = None

        if self._redis:
            try:
                await self._redis.aclose()
            except Exception:
                pass
            self._redis = None

    async def _listen(self) -> None:
        """Hand every message published by any server copy to our own sockets."""
        while True:
            pubsub = self._redis.pubsub()
            try:
                await pubsub.subscribe(CHANNEL)
                self._ready.set()

                async for message in pubsub.listen():
                    if message.get("type") != "message":
                        continue
                    try:
                        envelope = json.loads(message["data"])
                        if "disconnect" in envelope:
                            await self._close_user(envelope["disconnect"])
                        else:
                            await self._deliver(envelope["room"], envelope["payload"])
                    except (ValueError, KeyError):
                        logger.warning("Ignoring a malformed chat message from Redis")
            except asyncio.CancelledError:
                raise
            except Exception:
                logger.exception("Lost the Redis connection; retrying")
                await asyncio.sleep(RETRY_SECONDS)
            finally:
                try:
                    await pubsub.aclose()
                except Exception:
                    pass

    # --- sockets --------------------------------------------------------

    def _drop(self, room: str, socket: WebSocket) -> None:
        remaining = [c for c in self._rooms.get(room, []) if c[0] is not socket]
        if remaining:
            self._rooms[room] = remaining
        else:
            self._rooms.pop(room, None)

    async def join(self, room: str, socket: WebSocket, user_id: str) -> None:
        self._rooms[room].append((socket, user_id))
        self._members[socket] = (room, user_id)
        await self._count(room, user_id, +1)

    async def leave(self, room: str, socket: WebSocket) -> None:
        self._drop(room, socket)
        member = self._members.pop(socket, None)
        if member:
            await self._count(member[0], member[1], -1)

    async def touch(self, room: str) -> None:
        """Keep the room's online counters alive while someone is still connected."""
        if not self._redis:
            return
        try:
            await self._redis.expire(PRESENCE_PREFIX + room, PRESENCE_TTL_SECONDS)
        except Exception:
            logger.warning("Couldn't refresh chat presence in Redis", exc_info=True)

    async def _count(self, room: str, user_id: str, change: int) -> None:
        if not self._redis:
            return

        key = PRESENCE_PREFIX + room
        try:
            count = await self._redis.hincrby(key, user_id, change)
            if count <= 0:
                await self._redis.hdel(key, user_id)
            await self._redis.expire(key, PRESENCE_TTL_SECONDS)
        except Exception:
            logger.warning("Couldn't update chat presence in Redis", exc_info=True)

    # --- what the rest of the app uses ----------------------------------

    async def is_online(self, room: str, user_id: str) -> bool:
        if any(uid == user_id for _, uid in self._rooms.get(room, [])):
            return True
        if not self._redis:
            return False

        try:
            return int(await self._redis.hget(PRESENCE_PREFIX + room, user_id) or 0) > 0
        except Exception:
            logger.warning("Couldn't check chat presence in Redis", exc_info=True)
            return False

    async def broadcast(self, room: str, payload: dict) -> None:
        if self._redis:
            try:
                message = json.dumps({"room": room, "payload": payload})
                await self._redis.publish(CHANNEL, message)
                return  # our own subscription delivers it, so it isn't sent twice
            except Exception:
                logger.warning("Redis publish failed; delivering on this server only", exc_info=True)

        await self._deliver(room, payload)

    async def disconnect_user(self, user_id: str) -> None:
        """Close every chat connection this person has, on every server copy."""
        if self._redis:
            try:
                await self._redis.publish(CHANNEL, json.dumps({"disconnect": user_id}))
                return
            except Exception:
                logger.warning("Redis publish failed; disconnecting on this server only", exc_info=True)

        await self._close_user(user_id)

    async def _close_user(self, user_id: str) -> None:
        for socket, (room, member) in list(self._members.items()):
            if member != user_id:
                continue
            self._drop(room, socket)  # nothing more gets delivered to it
            try:
                await socket.close(code=CLOSE_NOT_ALLOWED)
            except Exception:
                pass

    async def _deliver(self, room: str, payload: dict) -> None:
        for socket, _ in list(self._rooms.get(room, [])):
            try:
                await socket.send_json(payload)
            except Exception:
                self._drop(room, socket)


chat_manager = ChatManager()