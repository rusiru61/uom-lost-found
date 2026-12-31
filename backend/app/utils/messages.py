"""Shared by the handover chat and marketplace messages."""

REMOVED_TEXT = "Message removed"


def message_content(doc: dict) -> dict:
    removed = doc.get("removed", False)
    return {"text": REMOVED_TEXT if removed else doc["text"], "removed": removed}