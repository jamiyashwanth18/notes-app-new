"""US-003: Role-based permissions.

An administrator assigns one of the roles admin, space_owner or member to a user
(AC-005), and can deactivate a user's account, which revokes that user's active
sessions immediately (AC-007). Both actions are administrator-only: a caller holding
only the member role is refused with ADMIN_ONLY and told they do not have permission
(AC-006).
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import ADMIN_ONLY, INVALID_ROLE, NOT_SIGNED_IN, USER_NOT_FOUND
from app.models import User
from app.schemas import DeactivateUserResponse, RoleAssignmentRequest, UserRoleResponse
from app.services import assign_role, deactivate_account, require_admin

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.put(
    "/users/{id}/role",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        ADMIN_ONLY[0]: {"description": ADMIN_ONLY[1]},
        INVALID_ROLE[0]: {"description": INVALID_ROLE[1]},
        USER_NOT_FOUND[0]: {"description": USER_NOT_FOUND[1]},
    },
)
def assign_user_role(
    id: str,
    body: RoleAssignmentRequest,
    caller: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> UserRoleResponse:
    """Assign a user the admin, space_owner or member role (AC-005).

    Fails with ADMIN_ONLY when the caller is not an administrator (AC-006), with
    INVALID_ROLE when `body.role` is none of the three, and with USER_NOT_FOUND when
    {id} does not name a user.
    """
    require_admin(caller)
    target = assign_role(session, id, body.role)
    session.commit()
    return UserRoleResponse(id=target.id, email=target.email, role=target.role)


@router.post(
    "/users/{id}/deactivate",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        ADMIN_ONLY[0]: {"description": ADMIN_ONLY[1]},
        USER_NOT_FOUND[0]: {"description": USER_NOT_FOUND[1]},
    },
)
def deactivate_user(
    id: str,
    caller: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> DeactivateUserResponse:
    """Deactivate a user's account, revoking their active sessions immediately so they
    can no longer sign in or reach any space or note (AC-007).

    Fails with ADMIN_ONLY when the caller is not an administrator (AC-006) and with
    USER_NOT_FOUND when {id} does not name a user.
    """
    require_admin(caller)
    target = deactivate_account(session, id)
    session.commit()
    return DeactivateUserResponse(id=target.id, email=target.email, active=target.active)
