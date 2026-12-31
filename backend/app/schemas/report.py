from enum import Enum
from typing import Annotated

from pydantic import BaseModel, StringConstraints


class ReportTarget(str, Enum):
    ITEM = "item"
    COMMENT = "comment"
    LISTING = "listing"
    MESSAGE = "message"


class ReportReason(str, Enum):
    SPAM = "spam"
    INAPPROPRIATE = "inappropriate"
    SCAM = "scam"
    OTHER = "other"


class ReportStatus(str, Enum):
    OPEN = "open"
    DISMISSED = "dismissed"
    ACTIONED = "actioned"


class ReportCreate(BaseModel):
    reason: ReportReason
    details: (
        Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)] | None
    ) = None


class ReportTargetPreview(BaseModel):
    title: str | None = None
    text: str | None = None
    image_url: str | None = None
    item_status: str | None = None
    # Who posted it, so an admin can ban them from the report
    owner_id: str | None = None
    # Hidden by reports, so it can be restored
    hidden: bool = False


class AdminReport(BaseModel):
    id: str
    target_type: ReportTarget
    target_id: str
    item_id: str
    reason: ReportReason
    details: str | None = None
    status: ReportStatus
    created_at: str
    reporter_name: str | None = None
    # None when the reported content has already been removed
    target: ReportTargetPreview | None = None