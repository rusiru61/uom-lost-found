from app.schemas.claim import ClaimResponse


def map_claim(claim: dict) -> ClaimResponse:
    return ClaimResponse(
        id=str(claim["_id"]),
        item_id=claim["item_id"],
        user_id=claim["user_id"],
        proof=claim["proof"],
        status=claim["status"],
        created_at=claim["created_at"].isoformat(),
        answer=claim.get("answer")
    )