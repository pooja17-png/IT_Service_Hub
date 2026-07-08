"""
Pydantic schemas package (request/response models).

Grouped by concern (``common``, ``auth``, ``user``, ``rbac``). API code imports
from the submodules; the most common cross-cutting types are re-exported here.
"""

from app.schemas.auth import (
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    TokenClaims,
    TokenPair,
)
from app.schemas.common import (
    AppModel,
    Envelope,
    ErrorBody,
    ErrorDetail,
    ErrorResponse,
    ListParams,
    MessageResponse,
    Page,
    PageParams,
    ResponseMeta,
)
from app.schemas.rbac import PermissionRead, RoleRead
from app.schemas.search import SearchHit, SearchResults
from app.schemas.taxonomy import (
    CategoryCreate,
    CategoryRead,
    CategoryUpdate,
    TagCreate,
    TagRead,
)
from app.schemas.user import CurrentUser, UserCreate, UserRead, UserUpdate

__all__ = [
    # common
    "AppModel",
    "Envelope",
    "Page",
    "PageParams",
    "ListParams",
    "ResponseMeta",
    "ErrorBody",
    "ErrorDetail",
    "ErrorResponse",
    "MessageResponse",
    # auth
    "LoginRequest",
    "RefreshRequest",
    "LogoutRequest",
    "TokenPair",
    "TokenClaims",
    # user / rbac
    "UserCreate",
    "UserRead",
    "UserUpdate",
    "CurrentUser",
    "RoleRead",
    "PermissionRead",
    # taxonomy
    "CategoryCreate",
    "CategoryUpdate",
    "CategoryRead",
    "TagCreate",
    "TagRead",
    # search
    "SearchHit",
    "SearchResults",
]
