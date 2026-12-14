"""Stub routes for endpoints a later story owns (EPIC-006/US-014, per
docs/sdlc/architecture/api/openapi.yaml): the home view, spaces and notes.

Generated the same way every other route in this application starts (app/main.py's
docstring): a typed placeholder, so the service's OpenAPI document is complete and a
signed-in session can already reach these endpoints, before a single handler of their
own story is implemented. In particular, the session rules US-002 and US-003 already
enforce (an expired, revoked, or deactivated-account session is refused) apply to these
endpoints exactly as they do to every other protected route, because they share the
same `current_sso_user` dependency.
"""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.api_model import ApiModel
from app.auth import current_sso_user
from app.errors import NOT_SIGNED_IN
from app.models import User

router = APIRouter(tags=["Stubs"])


class HomeResponse(ApiModel):
    """Placeholder for GET /home (US-014) until spaces and recently viewed notes
    exist to scope it to: an empty home view for the signed-in caller."""

    spaces: list[str] = []
    recent_notes: list[str] = []


class SpaceCreateRequest(ApiModel):
    name: str


class SpaceResponse(ApiModel):
    """Placeholder for a space (US-014) until spaces are a real entity: just the
    identity and name the caller gave it."""

    id: str
    name: str


class NoteResponse(ApiModel):
    """Placeholder for a note (US-014) until notes are a real entity: just its id."""

    id: str


@router.get("/home", responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}})
def home(user: Annotated[User, Depends(current_sso_user)]) -> HomeResponse:
    """Home view scoped to the caller's spaces and recently viewed notes (US-014).

    Not yet implemented beyond the empty placeholder every signed-in caller sees for
    now; refused the same way any other protected route is when the session does not
    resolve (US-002, US-003).
    """
    return HomeResponse()


@router.post("/spaces", responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}})
def create_space(
    body: SpaceCreateRequest, user: Annotated[User, Depends(current_sso_user)]
) -> SpaceResponse:
    """Create a space (US-014). Not yet implemented beyond echoing the caller's
    chosen name back with a generated id; refused when the session does not resolve."""
    return SpaceResponse(id=f"space-{user.id}", name=body.name)


@router.get("/spaces/{id}", responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}})
def get_space(id: str, user: Annotated[User, Depends(current_sso_user)]) -> SpaceResponse:
    """Read a space (US-014). Not yet implemented beyond the placeholder; refused
    when the session does not resolve (US-002, US-003), which is the only behaviour
    this sprint's tests need from it."""
    return SpaceResponse(id=id, name=id)


@router.get("/notes/{id}", responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}})
def get_note(id: str, user: Annotated[User, Depends(current_sso_user)]) -> NoteResponse:
    """Read a note (US-014). Not yet implemented beyond the placeholder; refused
    when the session does not resolve (US-002, US-003), which is the only behaviour
    this sprint's tests need from it."""
    return NoteResponse(id=id)
