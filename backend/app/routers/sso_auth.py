"""US-001: Sign in through corporate SSO.

Authentication is delegated entirely to the organisation's enterprise identity provider
(SAML/OIDC, NFR-004): the application never collects or stores a password. GET
/auth/sso/login sends the browser to the IdP to start the exchange. GET
/auth/sso/callback validates what the IdP returns (app/services.py) and, only once that
succeeds and the identity is an authorised member of staff, creates a server-side session
(app/auth.py) and hands back an opaque bearer token; on any failure no session is
created. GET /me reads that token and reports who is signed in.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.auth import create_sso_session, current_sso_user, resolve_sso_session, revoke_sso_session
from app.database import get_db
from app.errors import NOT_SIGNED_IN, SSO_SIGN_IN_FAILED
from app.models import User
from app.schemas import CurrentUserResponse, LogoutResponse, SsoCallbackResponse
from app.services import authenticate_sso

_bearer = HTTPBearer(auto_error=False)

# Where GET /auth/sso/login sends the browser to begin the exchange. A placeholder: a
# real deployment points this at the organisation's actual IdP (NFR-004).
IDP_AUTHORIZE_URL = "https://idp.example.com/sso/authorize"

router = APIRouter(tags=["Auth"])


@router.get("/auth/sso/login")
def sso_login() -> RedirectResponse:
    """Redirect the browser to the corporate identity provider to begin SSO sign-in."""
    return RedirectResponse(url=IDP_AUTHORIZE_URL, status_code=302)


@router.get(
    "/auth/sso/callback",
    responses={SSO_SIGN_IN_FAILED[0]: {"description": SSO_SIGN_IN_FAILED[1]}},
)
def sso_callback(
    session: Annotated[Session, Depends(get_db)],
    assertion: str | None = None,
    code: str | None = None,
) -> SsoCallbackResponse:
    """Validate the IdP's assertion/code, create a session and return its bearer token.

    Fails with SSO_SIGN_IN_FAILED, creating no session, when the IdP rejects the
    assertion/code or the identity it confirms is not an authorised member of staff.
    """
    user = authenticate_sso(session, assertion, code)
    token = create_sso_session(session, user)
    session.commit()
    return SsoCallbackResponse(token=token)


@router.get(
    "/me",
    responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}},
)
def me(user: Annotated[User, Depends(current_sso_user)]) -> CurrentUserResponse:
    """Return the signed-in user's identity and global role, read from their session."""
    return CurrentUserResponse(id=user.id, email=user.email, role=user.role)


@router.post(
    "/auth/logout",
    responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}},
)
def logout(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> LogoutResponse:
    """Revoke the current session token server-side (US-002, AC-003).

    Fails with NOT_SIGNED_IN when the bearer token does not resolve to a live
    session: there is no active session left to revoke, whether because it was
    never valid or because it was already revoked by an earlier call.
    """
    if credentials is None or resolve_sso_session(session, credentials.credentials) is None:
        raise HTTPException(*NOT_SIGNED_IN, headers={"WWW-Authenticate": "Bearer"})
    revoke_sso_session(session, credentials.credentials)
    session.commit()
    return LogoutResponse()
