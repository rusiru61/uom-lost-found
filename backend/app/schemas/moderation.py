from typing import Annotated

from pydantic import BaseModel, StringConstraints


class BanRequest(BaseModel):
    # Shown to the banned person when they try to log in
    reason: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=200)
    ]