from app.db.database import db


from pymongo import TEXT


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
            ("location", 1),
            ("status", 1),
            ("created_at", -1)
        ],
        name="item_feed_index"
    )

    await db.items.create_index(
        [
            ("title", TEXT),
            ("description", TEXT),
            ("category", TEXT),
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
            ("created_at", -1)
        ],
        name="claim_pagination_index"
    )

    await db.claims.create_index(
        [
            ("item_id", 1),
            ("user_id", 1)
        ],
        unique=True,
        name="unique_user_claim_per_item"
    )

    await db.comments.create_index(
        "item_id"
    )

    await db.comments.create_index(
        "created_at"
    )

    await db.comments.create_index(
        [
            ("item_id", 1),
            ("created_at", 1)
        ],
        name="comment_pagination_index"
    )

    await db.comments.create_index(
        [
            ("item_id", 1),
            ("user_id", 1),
            ("message", 1)
        ],
        name="comment_duplicate_detection"
    )

    # Database-level guarantee: at most one approved claim per item
    await db.claims.create_index(
        [("item_id", 1), ("status", -1)],
        unique=True,
        partialFilterExpression={"status": "approved"},
        name="one_approved_claim_per_item",
    )

    await db.items.create_index(
        [("created_by", 1), ("created_at", -1)],
        name="my_items_index",
    )

    await db.claims.create_index(
        [("user_id", 1), ("created_at", -1)],
        name="my_claims_index",
    )

    await db.email_tokens.create_index("token_hash", unique=True)
    await db.email_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.email_tokens.create_index([("user_id", 1), ("purpose", 1)])

    await db.messages.create_index(
        [("item_id", 1), ("_id", -1)],
        name="chat_history_index",
    )

    await db.reports.create_index(
        [("reporter_id", 1), ("target_type", 1), ("target_id", 1)],
        unique=True,
        name="one_report_per_user_per_target",
    )
    await db.reports.create_index(
        [("status", 1), ("created_at", -1)],
        name="report_queue_index",
    )
    await db.reports.create_index("item_id")
    await db.reports.create_index(
        [("target_type", 1), ("target_id", 1), ("status", 1)],
        name="reports_by_target",
    )
    await db.admin_actions.create_index([("created_at", -1)], name="admin_log")

    await db.listings.create_index(
        [("title", TEXT), ("description", TEXT)],
        name="listing_text_search",
    )
    await db.listings.create_index(
        [("status", 1), ("category", 1), ("created_at", -1)],
        name="listing_feed_index",
    )
    await db.listings.create_index(
        [("seller_id", 1), ("created_at", -1)],
        name="my_listings_index",
    )

    await db.conversations.create_index(
        [("listing_id", 1), ("buyer_id", 1)],
        unique=True,
        name="one_conversation_per_buyer_per_listing",
    )
    await db.conversations.create_index(
        [("buyer_id", 1), ("last_message_at", -1)], name="buyer_inbox_index"
    )
    await db.conversations.create_index(
        [("seller_id", 1), ("last_message_at", -1)], name="seller_inbox_index"
    )
    await db.messages.create_index(
        [("conversation_id", 1), ("_id", -1)], name="conversation_history_index"
    )

    await db.items.create_index(
        [("category", 1), ("created_at", -1)], name="item_category_index"
    )
    await db.items.create_index([("occurred_on", -1)], name="item_date_index")

    await db.read_receipts.create_index(
        [("room", 1), ("user_id", 1)], unique=True, name="one_receipt_per_reader"
    )

    await db.loans.create_index(
        [("listing_id", 1)],
        unique=True,
        partialFilterExpression={"active": True},
        name="one_active_loan",
    )
    await db.loans.create_index(
        [("listing_id", 1), ("borrower_id", 1)],
        unique=True,
        partialFilterExpression={"open": True},
        name="one_open_request",
    )

    await db.sessions.create_index("token_hash", unique=True)
    await db.sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.sessions.create_index("family_id")
    await db.sessions.create_index("user_id")

    await db.saved_searches.create_index(
        [
            ("user_id", 1),
            ("query", 1),
            ("category", 1),
            ("location", 1),
            ("status", 1),
        ],
        unique=True,
        name="one_saved_search_per_filter_set",
    )
    await db.saved_searches.create_index(
        [("category", 1), ("location", 1), ("status", 1)], name="saved_search_matching"
    )
    await db.alerts.create_index(
        [("user_id", 1), ("item_id", 1)], unique=True, name="one_alert_per_item_per_user"
    )
    await db.alerts.create_index([("user_id", 1), ("created_at", -1)], name="alert_feed")
    await db.alerts.create_index([("user_id", 1), ("read_at", 1)], name="alert_unread")
    await db.alerts.create_index("item_id")

    await db.push_subscriptions.create_index(
        "endpoint", unique=True, name="one_record_per_browser_address"
    )
    await db.push_subscriptions.create_index(
        [("user_id", 1), ("created_at", -1)], name="devices_of_a_user"
    )