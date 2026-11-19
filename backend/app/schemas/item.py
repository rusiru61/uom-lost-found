from pydantic import BaseModel


class ItemCreate(BaseModel):
    title: str
    description: str
    category: str
    location: str
    status: str