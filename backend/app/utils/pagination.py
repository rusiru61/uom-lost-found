from math import ceil

from app.schemas.pagination import PaginatedResponse


def build_page(items: list, *, page: int, page_size: int, total: int):
    total_pages = max(1, ceil(total / page_size))
    has_next = page < total_pages
    has_previous = page > 1

    return PaginatedResponse(
        items=items,
        page=page,
        page_size=page_size,
        total=total,
        total_pages=total_pages,
        has_next=has_next,
        has_previous=has_previous,
        first_page=1,
        last_page=total_pages,
        next_page=page + 1 if has_next else None,
        previous_page=page - 1 if has_previous else None,
    )