from app.db.database import db


async def create_indexes():
    await db.users.create_index(
        "email",
        unique=True
    )

    await db.items.create_index(
        "created_by"
    )

    await db.items.create_index(
        "location"
    )

    await db.items.create_index(
        "status"
    )

    await db.items.create_index(
        "created_at"
    )

    await db.items.create_index(
        [
            ("title", "text"),
            ("description", "text"),
            ("category", "text")
        ],
        name="item_text_search"
    )

    await db.claims.create_index(
        "item_id"
    )

    await db.claims.create_index(
        "user_id"
    )

    await db.claims.create_index(
        [
            ("item_id", 1),
            ("status", 1)
        ]
    )

    await db.claims.create_index(
        [
            ("item_id", 1),
            ("user_id", 1)
        ],
        unique=True,
        name="unique_claim_per_user_per_item"
    )

    await db.comments.create_index(
        "item_id"
    )

    await db.comments.create_index(
        "created_at"
    )
