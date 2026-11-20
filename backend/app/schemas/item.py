from enum import Enum

from pydantic import BaseModel


class ItemStatus(str, Enum):
    LOST = "lost"
    FOUND = "found"
    RESOLVED = "resolved"


class Location(str, Enum):
    EOE = "EOE"
    E1 = "E1"
    E2 = "E2"
    LIBRARY = "Library"
    CANTEEN = "Canteen"
    HOSTEL = "Hostel"


class ItemSort(str, Enum):
    NEWEST = "newest"
    OLDEST = "oldest"



class ItemCreate(BaseModel):
    title: str
    description: str
    category: str
    location: Location
    status: ItemStatus = ItemStatus.LOST


class ItemUpdate(BaseModel):
    title: str
    description: str
    category: str
    location: Location
    status: ItemStatus


class ItemResponse(BaseModel):
    id: str
    title: str
    description: str
    category: str
    location: Location
    status: ItemStatus
    image_url: str | None = None
    created_by: str
    created_at: str