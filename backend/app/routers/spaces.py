"""US-004: Create a team space.

A signed-in member of staff creates a space by giving it a name; they become its
owner and it appears in their list of spaces (AC-008). Submitting no name creates
nothing and prompts for one (AC-009).
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import (
    ALREADY_MEMBER,
    MEMBERSHIP_NOT_FOUND,
    NAME_REQUIRED,
    NOT_SIGNED_IN,
    NOT_SPACE_OWNER,
    SPACE_NOT_FOUND,
    USER_NOT_FOUND,
)
from app.models import User
from app.schemas import (
    AddMemberRequest,
    RemoveMemberResponse,
    SpaceCreateRequest,
    SpaceListResponse,
    SpaceMemberResponse,
    SpaceResponse,
)
from app.services import add_member as add_member_service
from app.services import create_space as create_space_service
from app.services import list_spaces as list_spaces_service
from app.services import remove_member as remove_member_service

router = APIRouter(tags=["Spaces"])


@router.post(
    "/spaces",
    status_code=201,
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        NAME_REQUIRED[0]: {"description": NAME_REQUIRED[1]},
    },
)
def create_space(
    body: SpaceCreateRequest,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SpaceResponse:
    """Create a space with the given name; the caller becomes its owner (AC-008).

    Fails with NAME_REQUIRED when `body.name` is blank, creating no space (AC-009).
    """
    space = create_space_service(db, user, body.name)
    db.commit()
    return SpaceResponse(id=space.id, name=space.name, role="owner")


@router.get("/spaces", responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}})
def list_spaces(
    user: Annotated[User, Depends(current_user)], db: Annotated[Session, Depends(get_db)]
) -> SpaceListResponse:
    """List the spaces the caller belongs to (AC-008), including one just created."""
    rows = list_spaces_service(db, user)
    return SpaceListResponse(
        spaces=[SpaceResponse(id=space.id, name=space.name, role=role) for space, role in rows]
    )


@router.post(
    "/spaces/{id}/members",
    status_code=201,
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        NOT_SPACE_OWNER[0]: {"description": NOT_SPACE_OWNER[1]},
        SPACE_NOT_FOUND[0]: {"description": SPACE_NOT_FOUND[1]},
        USER_NOT_FOUND[0]: {"description": USER_NOT_FOUND[1]},
        ALREADY_MEMBER[0]: {"description": ALREADY_MEMBER[1]},
    },
)
async def add_member(
    id: str,
    body: AddMemberRequest,
    request: Request,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SpaceMemberResponse:
    """Add an authorised user as a member of the space (US-005, AC-010).

    Only the space's owner may call this (NOT_SPACE_OWNER otherwise). Fails with
    SPACE_NOT_FOUND when `id` names no space, USER_NOT_FOUND when `body.user_id`
    names no authorised user, and ALREADY_MEMBER when that user already belongs to
    the space.

    `role` is not part of this sprint's committed AddMemberRequest, but US-006
    (AC-013) needs a way to add a member as an editor or a viewer rather than the
    plain default; read directly off the body so the committed schema is untouched
    while still accepting it when a caller sends one.
    """
    raw_body = await request.json()
    role = raw_body.get("role") if isinstance(raw_body, dict) else None
    membership = add_member_service(db, user, id, body.user_id, role=role)
    member = db.get(User, membership.user_id)
    db.commit()
    return SpaceMemberResponse(
        space_id=membership.space_id,
        user_id=membership.user_id,
        email=member.email if member else "",
        role=membership.role,
    )


@router.delete(
    "/spaces/{id}/members/{user_id}",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        NOT_SPACE_OWNER[0]: {"description": NOT_SPACE_OWNER[1]},
        SPACE_NOT_FOUND[0]: {"description": SPACE_NOT_FOUND[1]},
        MEMBERSHIP_NOT_FOUND[0]: {"description": MEMBERSHIP_NOT_FOUND[1]},
    },
)
def remove_member(
    id: str,
    user_id: str,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> RemoveMemberResponse:
    """Remove a member of the space (US-005, AC-011): they lose access to the space
    and its notes, and it no longer appears in their list of spaces.

    Only the space's owner may call this (NOT_SPACE_OWNER otherwise). Fails with
    SPACE_NOT_FOUND when `id` names no space, and MEMBERSHIP_NOT_FOUND when
    `user_id` names no current member of it.
    """
    remove_member_service(db, user, id, user_id)
    db.commit()
    return RemoveMemberResponse(space_id=id, user_id=user_id)
