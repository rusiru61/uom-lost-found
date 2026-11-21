from motor.motor_asyncio import AsyncIOMotorClient
from app.config import MONGO_URL, DATABASE_NAME

client: AsyncIOMotorClient | None = None
db = None

def init_db():
    global client, db
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DATABASE_NAME]

class _DBProxy:
    def __getattr__(self, name):
        if db is None:
            raise RuntimeError("DB not initialized")
        return getattr(db, name)
db = _DBProxy()

_current_db = None


def init_db():
    global client, _current_db

    client = AsyncIOMotorClient(MONGO_URL)
    _current_db = client[DATABASE_NAME]


class _DBProxy:
    def __getattr__(self, name):
        if _current_db is None:
            raise RuntimeError(
                "DB not initialized"
            )

        return getattr(
            _current_db,
            name
        )


db = _DBProxy()


def close_db():
    global client, _current_db

    if client is not None:
        client.close()
        client = None

    _current_db = None