"""US-004: Create a team space.

A signed-in member of staff creates a space by giving it a name; they become its
owner and it appears in their list of spaces (AC-008). Submitting no name creates
nothing and prompts for one (AC-009).
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import current_sso_user
from app.database import get_db
from app.errors import NAME_REQUIRED, NOT_SIGNED_IN
from app.models import User
from app.schemas import SpaceCreateRequest, SpaceListResponse, SpaceResponse
from app.services import create_space as create_space_service
from app.services import list_spaces as list_spaces_service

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
    user: Annotated[User, Depends(current_sso_user)],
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
    user: Annotated[User, Depends(current_sso_user)], db: Annotated[Session, Depends(get_db)]
) -> SpaceListResponse:
    """List the spaces the caller belongs to (AC-008), including one just created."""
    rows = list_spaces_service(db, user)
    return SpaceListResponse(
        spaces=[SpaceResponse(id=space.id, name=space.name, role=role) for space, role in rows]
    )
