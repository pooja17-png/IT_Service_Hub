"""
Category & Tag endpoints (shared taxonomy).

Reads are open to any authenticated user (browse/filter facets); writes require
the content-management permission, since categories/tags shape the whole corpus.
"""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.api.deps import (
    CurrentUserDep,
    TaxonomyServiceDep,
    require_permission,
)
from app.schemas.common import Envelope, ListParams, MessageResponse, Page
from app.schemas.taxonomy import (
    CategoryCreate,
    CategoryRead,
    CategoryUpdate,
    TagCreate,
    TagRead,
)

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]


# --- Categories -------------------------------------------------------------
@router.get("/categories", response_model=Envelope[Page[CategoryRead]])
async def list_categories(
    _user: CurrentUserDep, service: TaxonomyServiceDep, params: ListParamsDep
) -> Envelope[Page[CategoryRead]]:
    items, total = await service.list_categories(params.to_query())
    page = Page.build([CategoryRead.model_validate(c) for c in items], total, params)
    return Envelope(data=page)


@router.post(
    "/categories",
    response_model=Envelope[CategoryRead],
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("content:manage"))],
)
async def create_category(
    payload: CategoryCreate, user: CurrentUserDep, service: TaxonomyServiceDep
) -> Envelope[CategoryRead]:
    category = await service.create_category(payload, user)
    return Envelope(data=CategoryRead.model_validate(category))


@router.patch(
    "/categories/{category_id}",
    response_model=Envelope[CategoryRead],
    dependencies=[Depends(require_permission("content:manage"))],
)
async def update_category(
    category_id: uuid.UUID,
    payload: CategoryUpdate,
    user: CurrentUserDep,
    service: TaxonomyServiceDep,
) -> Envelope[CategoryRead]:
    category = await service.update_category(category_id, payload, user)
    return Envelope(data=CategoryRead.model_validate(category))


@router.delete(
    "/categories/{category_id}",
    response_model=Envelope[MessageResponse],
    dependencies=[Depends(require_permission("content:manage"))],
)
async def delete_category(
    category_id: uuid.UUID, user: CurrentUserDep, service: TaxonomyServiceDep
) -> Envelope[MessageResponse]:
    await service.delete_category(category_id, user)
    return Envelope(data=MessageResponse(message="Category deleted."))


# --- Tags -------------------------------------------------------------------
@router.get("/tags", response_model=Envelope[Page[TagRead]])
async def list_tags(
    _user: CurrentUserDep, service: TaxonomyServiceDep, params: ListParamsDep
) -> Envelope[Page[TagRead]]:
    items, total = await service.list_tags(params.to_query())
    page = Page.build([TagRead.model_validate(t) for t in items], total, params)
    return Envelope(data=page)


@router.post(
    "/tags",
    response_model=Envelope[TagRead],
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("content:manage"))],
)
async def create_tag(
    payload: TagCreate, user: CurrentUserDep, service: TaxonomyServiceDep
) -> Envelope[TagRead]:
    tag = await service.create_tag(payload, user)
    return Envelope(data=TagRead.model_validate(tag))


@router.delete(
    "/tags/{tag_id}",
    response_model=Envelope[MessageResponse],
    dependencies=[Depends(require_permission("content:manage"))],
)
async def delete_tag(
    tag_id: uuid.UUID, user: CurrentUserDep, service: TaxonomyServiceDep
) -> Envelope[MessageResponse]:
    await service.delete_tag(tag_id, user)
    return Envelope(data=MessageResponse(message="Tag deleted."))
