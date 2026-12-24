"""Fill the database with demo accounts and realistic sample data.

Run from the backend/ folder:

    python -m scripts.seed                       # first time
    python -m scripts.seed --reset               # replace existing demo data
    python -m scripts.seed --images ./seed_images   # also upload photos (optional)

Everything it creates is marked with demo=True, so --reset removes only that.
"""

import argparse
import asyncio
import sys
from collections import Counter
from datetime import UTC, datetime, timedelta
from pathlib import Path

import cloudinary.uploader

import app.utils.cloudinary  # noqa: F401  (configures Cloudinary on import)
from app.config import DATABASE_NAME
from app.db.database import close_db, db, init_db
from app.db.indexes import create_indexes
from app.utils.security import hash_password

DEMO_PASSWORD = "DemoPass123"
NOW = datetime.now(UTC)
COUNTS: Counter = Counter()

COLLECTIONS = [
    "users",
    "items",
    "claims",
    "comments",
    "messages",
    "listings",
    "conversations",
    "reports",
    "saved_searches",
    "alerts",
]

USERS = {
    "finder": ("Nimal Perera", "demo.finder@example.com"),
    "owner": ("Kasun Silva", "demo.owner@example.com"),
    "admin": ("Demo Admin", "demo.admin@example.com"),
    "promo": ("Promo Bot", "demo.promo@example.com"),
}

# --- Lost and found posts ---------------------------------------------------

ITEMS = [
    {
        "key": "id_card", "by": "finder", "status": "found", "hours": 5,
        "title": "Student ID card (Faculty of Engineering)",
        "description": "Found on a bench outside Lecture Hall 2 this morning. I'm keeping it safe until the owner shows up.",
        "category": "ID card", "location": "EOE",
        "question": "What is the index number on the card?",
    },
    {
        "key": "calculator", "by": "finder", "status": "resolved", "hours": 30,
        "title": "Casio fx-991EX calculator",
        "description": "Black scientific calculator left on a desk in E1 after the evening lecture. The cover is a little scratched.",
        "category": "Calculator", "location": "E1",
        "question": "What is written on the back cover?",
        "image": "calculator.jpg",
    },
    {
        "key": "charger", "by": "owner", "status": "lost", "hours": 8,
        "title": "Black Dell laptop charger",
        "description": "Lost my 65W Dell charger somewhere on the second floor of the library. The cable has a bit of tape near the plug.",
        "category": "Charger", "location": "Library",
        "image": "charger.jpg",
    },
    {
        "key": "bottle", "by": "finder", "status": "found", "hours": 20,
        "title": "Blue steel water bottle",
        "description": "Left at the canteen counter after lunch. Has a small dent near the bottom and a sticker on the lid.",
        "category": "Other", "location": "Canteen",
        "image": "bottle.jpg",
    },
    {
        "key": "hoodie", "by": "owner", "status": "lost", "hours": 52,
        "title": "Navy hoodie with UoM logo",
        "description": "Size M, lost somewhere around the hostel common room. Name written inside the collar.",
        "category": "Other", "location": "Hostel",
    },
    {
        "key": "keys", "by": "admin", "status": "found", "hours": 12,
        "title": "Set of keys with a red keychain",
        "description": "Found near the E2 staircase. A few keys and a small red keychain.",
        "category": "Keys", "location": "E2",
        "question": "How many keys are on the ring?",
        "image": "keys.jpg",
    },
    {
        "key": "drawing", "by": "finder", "status": "lost", "hours": 70,
        "title": "Engineering drawing set in a blue tube",
        "description": "Lost after the drawing lab. The tube has my initials on the cap.",
        "category": "Other", "location": "EOE",
    },
    {
        "key": "earphones", "by": "owner", "status": "found", "hours": 26,
        "title": "White wired earphones",
        "description": "Found on a table at the canteen. Still tangled, so probably dropped in a hurry.",
        "category": "Other", "location": "Canteen",
    },
    {
        "key": "backpack", "by": "owner", "status": "lost", "hours": 100,
        "title": "Grey backpack with a laptop sleeve",
        "description": "Lost near the library entrance. Contains notebooks, no valuables.",
        "category": "Bag", "location": "Library",
    },
    {
        "key": "wallet", "by": "finder", "status": "found", "hours": 3,
        "title": "Brown leather wallet",
        "description": "Found near the E1 entrance. No cash, a few cards inside.",
        "category": "Other", "location": "E1",
        "question": "Which store's loyalty card is in the front slot?",
        "image": "wallet.jpg",
    },
]

CLAIMS = [
    {
        "item": "id_card", "by": "owner", "status": "pending", "hours": 3,
        "proof": "It's my card. I lost it after the Thermodynamics lecture. The photo is slightly blurry because of a bubble in the lamination.",
        "answer": "Index number 220123X",
    },
    {
        "item": "calculator", "by": "admin", "status": "rejected", "hours": 29,
        "proof": "I think this is mine, I lost a calculator around then.",
        "answer": "Not sure, maybe a name?",
    },
    {
        "item": "calculator", "by": "owner", "status": "approved", "hours": 28,
        "proof": "Black fx-991EX with my initials KS scratched near the solar panel.",
        "answer": "K. Silva written in marker",
    },
]

# Claim chat between the finder and the approved claimant (the owner)
CLAIM_CHAT = [
    ("calculator", "finder", "Hi Kasun, glad the claim matched. Where are you free to meet?", 26),
    ("calculator", "owner", "Thank you so much! I'm at E1 tomorrow at 1pm, near the canteen.", 25),
    ("calculator", "finder", "Perfect, see you at the E1 canteen entrance.", 24),
]

COMMENTS = [
    {"item": "charger", "by": "finder", "hours": 6,
     "text": "I saw a black Dell charger near the second floor study desks yesterday. Check with the library desk."},
    {"item": "charger", "by": "owner", "hours": 5,
     "text": "Thanks! I'll ask at the desk now."},
    {"item": "bottle", "by": "finder", "hours": 18,
     "text": "Still here at the canteen counter."},
    {"item": "bottle", "by": "promo", "hours": 10,
     "text": "Cheap followers and likes, DM me for prices!!",
     "reported_by": "owner", "reason": "spam", "details": "Advertising, nothing to do with the bottle."},
]

# --- Marketplace ------------------------------------------------------------

LISTINGS = [
    {"key": "stroud", "by": "finder", "hours": 60, "title": "Engineering Mathematics textbook",
     "description": "Lightly used, no highlighting. Covers the first two years.",
     "category": "Books", "condition": "good", "price": 1500, "location": "Hostel", "image": "book.jpg"},
    {"key": "casio", "by": "owner", "hours": 48, "title": "Casio fx-991ES Plus calculator",
     "description": "Works perfectly, includes the cover. Selling because I upgraded.",
     "category": "Calculators", "condition": "like_new", "price": 3500, "location": "E1", "image": "casio.jpg"},
    {"key": "charger", "by": "finder", "hours": 40, "title": "USB-C fast charger 65W",
     "description": "Charges laptops and phones. Cable included.",
     "category": "Electronics", "condition": "good", "price": 2500, "location": "Hostel"},
    {"key": "lamp", "by": "owner", "hours": 36, "title": "Study desk lamp",
     "description": "Adjustable arm, warm light. Bulb included.",
     "category": "Hostel items", "condition": "good", "price": 800, "location": "Hostel", "image": "lamp.jpg"},
    {"key": "notes", "by": "owner", "hours": 30, "title": "Circuit analysis notes (free)",
     "description": "A full bundle of handwritten notes and past paper answers. Free to a good home.",
     "category": "Books", "condition": "good", "price": 0, "location": "EOE"},
    {"key": "board", "by": "finder", "hours": 24, "title": "A3 drawing board with T-square",
     "description": "Used for first-year drawing. Some wear on the corners.",
     "category": "Stationery", "condition": "fair", "price": 1200, "location": "E2"},
    {"key": "hoodie", "by": "owner", "hours": 18, "title": "Hostel hoodie, size M",
     "description": "Warm and clean, worn a handful of times.",
     "category": "Clothing", "condition": "good", "price": 1000, "location": "Hostel", "image": "hoodie.jpg"},
    {"key": "calc_sold", "by": "finder", "hours": 90, "status": "sold",
     "title": "Casio fx-82 calculator",
     "description": "Sold to a batchmate.",
     "category": "Calculators", "condition": "good", "price": 2800, "location": "Library"},
    {"key": "cpp", "by": "finder", "hours": 12, "title": "C++ programming textbook",
     "description": "Second edition, clean pages.",
     "category": "Books", "condition": "good", "price": 2200, "location": "Library"},
]

# Each buyer starts a conversation about one listing. The last message in each
# is unread by the other person, so both demo users see an unread dot.
CONVERSATIONS = [
    {"listing": "stroud", "buyer": "owner", "messages": [
        ("owner", "Hi, is this still available?", 20),
        ("finder", "Yes it is! I can meet you at the hostel gate.", 19),
        ("owner", "Great, would tomorrow at 5pm work?", 2),
    ]},
    {"listing": "casio", "buyer": "finder", "messages": [
        ("finder", "Hi, is the price negotiable?", 15),
        ("owner", "Rs 3,200 is the lowest I can go.", 14),
        ("finder", "Deal! Can I pick it up at E1 on Friday?", 1),
    ]},
]


def ago(hours: float) -> datetime:
    return NOW - timedelta(hours=hours)


async def add(collection: str, doc: dict) -> str:
    result = await getattr(db, collection).insert_one({**doc, "demo": True})
    COUNTS[collection] += 1
    return str(result.inserted_id)


def upload_photo(images_dir: Path | None, filename: str | None) -> str | None:
    if not images_dir or not filename:
        return None

    path = images_dir / filename
    if not path.is_file():
        print(f"  no photo at {path}, skipping")
        return None

    result = cloudinary.uploader.upload(
        str(path), folder="uom-lost-found-demo", resource_type="image"
    )
    return result["secure_url"]


async def seed_users() -> dict[str, str]:
    password = hash_password(DEMO_PASSWORD)
    ids = {}

    for key, (name, email) in USERS.items():
        ids[key] = await add(
            "users",
            {
                "name": name,
                "email": email,
                "password": password,
                "email_verified": True,
                # These addresses don't exist, so never try to email them
                "email_notifications": False,
                "created_at": ago(200),
            },
        )

    return ids


async def seed_items(users: dict, images_dir: Path | None) -> dict[str, str]:
    ids = {}

    for item in ITEMS:
        doc = {
            "title": item["title"],
            "description": item["description"],
            "category": item["category"],
            "location": item["location"],
            "status": item["status"],
            "image_url": upload_photo(images_dir, item.get("image")),
            "created_by": users[item["by"]],
            "created_at": ago(item["hours"]),
            "occurred_on": ago(item["hours"]).date().isoformat(),
        }
        if item.get("question"):
            doc["verification_question"] = item["question"]

        ids[item["key"]] = await add("items", doc)

    return ids


async def seed_claims(users: dict, items: dict) -> None:
    for claim in CLAIMS:
        await add(
            "claims",
            {
                "item_id": items[claim["item"]],
                "user_id": users[claim["by"]],
                "proof": claim["proof"],
                "answer": claim["answer"],
                "status": claim["status"],
                "created_at": ago(claim["hours"]),
            },
        )

    for item_key, sender, text, hours in CLAIM_CHAT:
        await add(
            "messages",
            {
                "item_id": items[item_key],
                "sender_id": users[sender],
                "text": text,
                "created_at": ago(hours),
            },
        )


async def seed_comments(users: dict, items: dict) -> None:
    for comment in COMMENTS:
        comment_id = await add(
            "comments",
            {
                "item_id": items[comment["item"]],
                "user_id": users[comment["by"]],
                "message": comment["text"],
                "created_at": ago(comment["hours"]),
            },
        )

        if comment.get("reported_by"):
            await add(
                "reports",
                {
                    "target_type": "comment",
                    "target_id": comment_id,
                    "item_id": items[comment["item"]],
                    "reporter_id": users[comment["reported_by"]],
                    "reason": comment["reason"],
                    "details": comment["details"],
                    "status": "open",
                    "created_at": ago(comment["hours"] - 1),
                },
            )


async def seed_listings(users: dict, images_dir: Path | None) -> tuple[dict, dict]:
    ids, sellers = {}, {}

    for listing in LISTINGS:
        ids[listing["key"]] = await add(
            "listings",
            {
                "title": listing["title"],
                "description": listing["description"],
                "category": listing["category"],
                "condition": listing["condition"],
                "price": listing["price"],
                "location": listing["location"],
                "status": listing.get("status", "active"),
                "image_url": upload_photo(images_dir, listing.get("image")),
                "seller_id": users[listing["by"]],
                "created_at": ago(listing["hours"]),
            },
        )
        sellers[listing["key"]] = listing["by"]

    return ids, sellers


async def seed_conversations(users: dict, listings: dict, sellers: dict) -> None:
    for convo in CONVERSATIONS:
        messages = convo["messages"]
        last_sender, last_text, last_hours = messages[-1]

        # Each person has read up to the last message they wrote themselves
        read_at = {users[sender]: ago(hours) for sender, _, hours in messages}

        conversation_id = await add(
            "conversations",
            {
                "listing_id": listings[convo["listing"]],
                "buyer_id": users[convo["buyer"]],
                "seller_id": users[sellers[convo["listing"]]],
                "created_at": ago(messages[0][2]),
                "last_message_at": ago(last_hours),
                "last_message_sender": users[last_sender],
                "last_message_text": last_text,
                "read_at": read_at,
            },
        )

        for sender, text, hours in messages:
            await add(
                "messages",
                {
                    "conversation_id": conversation_id,
                    "sender_id": users[sender],
                    "text": text,
                    "created_at": ago(hours),
                },
            )


async def seed_alerts(users: dict, items: dict) -> None:
    label = '"charger" · Charger · lost'

    search_id = await add(
        "saved_searches",
        {
            "user_id": users["finder"],
            "query": "charger",
            "category": "Charger",
            "location": None,
            "status": "lost",
            "label": label,
            "created_at": ago(40),
        },
    )
    await add(
        "alerts",
        {
            "user_id": users["finder"],
            "item_id": items["charger"],
            "search_id": search_id,
            "search_label": label,
            "created_at": ago(8),
            "read_at": None,
            "emailed_at": None,
        },
    )

async def seed(images_dir: Path | None, reset: bool) -> None:
    await create_indexes()

    if reset:
        for name in COLLECTIONS:
            result = await getattr(db, name).delete_many({"demo": True})
            print(f"removed {result.deleted_count} demo documents from {name}")
    elif await db.users.find_one(
        {"email": {"$in": [email for _, email in USERS.values()]}}
    ):
        sys.exit("Demo accounts already exist. Run again with --reset to replace them.")

    users = await seed_users()
    items = await seed_items(users, images_dir)
    await seed_claims(users, items)
    await seed_alerts(users, items)
    await seed_comments(users, items)
    listings, sellers = await seed_listings(users, images_dir)
    await seed_conversations(users, listings, sellers)

    print("\nDemo data ready:")
    for name in COLLECTIONS:
        print(f"  {COUNTS[name]:>3} {name}")

    print(f"\nPassword for every demo account: {DEMO_PASSWORD}")
    for key in ("finder", "owner", "admin"):
        name, email = USERS[key]
        print(f"  {key:<7} {email}  ({name})")
    print("The admin account only gets moderation access if ADMIN_EMAILS includes it.")


def confirm() -> None:
    print(f'This writes demo data into the database "{DATABASE_NAME}".')
    if input("Type the database name to continue: ").strip() != DATABASE_NAME:
        sys.exit("Cancelled.")


async def run(args: argparse.Namespace) -> None:
    init_db()
    try:
        await seed(args.images, args.reset)
    finally:
        close_db()


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--reset", action="store_true", help="remove existing demo data first")
    parser.add_argument("--images", type=Path, help="folder of photos to upload (optional)")
    parser.add_argument("--yes", action="store_true", help="skip the confirmation question")
    args = parser.parse_args()

    if not args.yes:
        confirm()

    asyncio.run(run(args))


if __name__ == "__main__":
    main()