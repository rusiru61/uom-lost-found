import asyncio

from fakeredis import FakeAsyncRedis, FakeServer

from app.utils.chat_manager import ChatManager


class FakeSocket:
    """Stands in for a browser connection."""

    def __init__(self, broken=False):
        self.sent = []
        self.broken = broken
        self.closed_with = None

    async def close(self, code=1000):
        self.closed_with = code

    async def send_json(self, payload):
        if self.broken:
            raise RuntimeError("connection closed")
        self.sent.append(payload)


async def eventually(check, timeout=2.0):
    loop = asyncio.get_running_loop()
    deadline = loop.time() + timeout

    while not check():
        if loop.time() > deadline:
            raise AssertionError("Timed out waiting for the message to arrive")
        await asyncio.sleep(0.02)


async def start_copy(server):
    """One 'server copy' connected to the shared fake Redis."""
    manager = ChatManager()
    await manager.start(client=FakeAsyncRedis(server=server, decode_responses=True))
    return manager


def test_without_redis_messages_and_presence_stay_in_their_room():
    async def scenario():
        manager = ChatManager()
        alice, bob = FakeSocket(), FakeSocket()
        await manager.join("room1", alice, "alice")
        await manager.join("room2", bob, "bob")

        await manager.broadcast("room1", {"text": "hi"})

        assert alice.sent == [{"text": "hi"}]
        assert bob.sent == []
        assert await manager.is_online("room1", "alice")
        assert not await manager.is_online("room1", "bob")

        await manager.leave("room1", alice)
        assert not await manager.is_online("room1", "alice")

    asyncio.run(scenario())


def test_a_broken_connection_is_dropped_instead_of_failing_the_broadcast():
    async def scenario():
        manager = ChatManager()
        dead, alive = FakeSocket(broken=True), FakeSocket()
        await manager.join("room", dead, "alice")
        await manager.join("room", alive, "bob")

        await manager.broadcast("room", {"text": "hi"})

        assert alive.sent == [{"text": "hi"}]
        assert not await manager.is_online("room", "alice")
        await manager.leave("room", dead)  # cleaning up afterwards doesn't fail

    asyncio.run(scenario())


def test_a_message_sent_through_one_server_reaches_sockets_on_the_other():
    async def scenario():
        server = FakeServer()
        first, second = await start_copy(server), await start_copy(server)
        try:
            on_first, on_second = FakeSocket(), FakeSocket()
            await first.join("room", on_first, "alice")
            await second.join("room", on_second, "bob")

            await second.broadcast("room", {"text": "hi"})

            await eventually(lambda: on_first.sent == [{"text": "hi"}])
            await eventually(lambda: on_second.sent == [{"text": "hi"}])
            await asyncio.sleep(0.1)
            assert on_second.sent == [{"text": "hi"}]  # once, not twice
        finally:
            await first.stop()
            await second.stop()

    asyncio.run(scenario())


def test_presence_is_shared_and_counts_each_connection():
    async def scenario():
        server = FakeServer()
        first, second = await start_copy(server), await start_copy(server)
        try:
            phone, laptop = FakeSocket(), FakeSocket()
            await first.join("room", phone, "alice")
            await first.join("room", laptop, "alice")  # a second tab

            assert await second.is_online("room", "alice")
            assert not await second.is_online("room", "carol")

            await first.leave("room", phone)
            assert await second.is_online("room", "alice")  # the laptop is still there

            await first.leave("room", laptop)
            assert not await second.is_online("room", "alice")
        finally:
            await first.stop()
            await second.stop()

    asyncio.run(scenario())


def test_if_redis_stops_working_messages_still_reach_this_servers_sockets():
    async def scenario():
        server = FakeServer()
        manager = await start_copy(server)
        try:
            socket = FakeSocket()
            await manager.join("room", socket, "alice")

            server.connected = False  # Redis goes down
            await manager.broadcast("room", {"text": "hi"})

            assert socket.sent == [{"text": "hi"}]
        finally:
            server.connected = True
            await manager.stop()

    asyncio.run(scenario())


def test_if_redis_stops_working_joining_and_presence_still_work_locally():
    async def scenario():
        server = FakeServer()
        manager = await start_copy(server)
        try:
            server.connected = False

            socket = FakeSocket()
            await manager.join("room", socket, "alice")  # must not raise

            assert await manager.is_online("room", "alice")  # known locally
            assert not await manager.is_online("room", "bob")  # can't ask Redis
            await manager.leave("room", socket)  # must not raise
        finally:
            server.connected = True
            await manager.stop()

    asyncio.run(scenario())




def test_disconnecting_a_user_closes_only_their_sockets():
    async def scenario():
        manager = ChatManager()
        alice, bob = FakeSocket(), FakeSocket()
        await manager.join("room", alice, "alice")
        await manager.join("room", bob, "bob")

        await manager.disconnect_user("alice")
        await manager.broadcast("room", {"text": "hi"})

        assert alice.closed_with == 4401
        assert alice.sent == []
        assert bob.closed_with is None
        assert bob.sent == [{"text": "hi"}]

    asyncio.run(scenario())


def test_disconnecting_reaches_sockets_on_another_server():
    async def scenario():
        server = FakeServer()
        first, second = await start_copy(server), await start_copy(server)
        try:
            socket = FakeSocket()
            await first.join("room", socket, "alice")

            await second.disconnect_user("alice")

            await eventually(lambda: socket.closed_with == 4401)
        finally:
            await first.stop()
            await second.stop()

    asyncio.run(scenario())