"""Sign-in: an email and a password in, a bearer token out.

Part of the scaffold's test kit, so the seed script, the signed-in test client and the
smoke check have a real login from the first commit. The frontend and the API are on
different origins once deployed, so the token travels in the response body and comes back
as `Authorization: Bearer <token>`, never as a cookie.

JWT_SECRET_KEY signs the tokens. Without it (local runs, tests) a random key is made per
process, so tokens stop working on restart: fine anywhere except a deployed app, where the
platform always sets it.
"""

import hashlib
import os
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from uuid import uuid4

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api_model import ApiModel
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import User, UserSession

ADMIN_ROLE = "admin"
USER_ROLE = "user"
# The three roles US-003 assigns through PUT /admin/users/{id}/role (AC-005): every
# user holds exactly one. ADMIN_ROLE above is also one of them.
SPACE_OWNER_ROLE = "space_owner"
MEMBER_ROLE = "member"
TOKEN_LIFETIME = timedelta(hours=12)
# How long an SSO session (app/models.py's UserSession) survives without a request that
# uses it (AC-004). Each successful resolution slides this window forward from "now", so
# a session in active use never expires, but one left idle longer than this is rejected
# on its next use. SESSION_IDLE_LIFETIME_MINUTES lets a deployment tune it; the default
# matches the story's configured period.
SSO_SESSION_LIFETIME = timedelta(minutes=int(os.getenv("SESSION_IDLE_LIFETIME_MINUTES", "30")))

_ALGORITHM = "HS256"
_SECRET = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(32)
_bearer = HTTPBearer(auto_error=False)
# The users table may come from the approved data model, so its key is read, not assumed:
# an integer key is made by the database, a text key here.
_KEY_COLUMN = User.__mapper__.primary_key[0]
_KEY = User.__mapper__.get_property_by_column(_KEY_COLUMN).key

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(ApiModel):
    email: str
    password: str


class LoginResponse(ApiModel):
    # "token", not "access_token": one word reads the same in camelCase, and it is a name
    # the platform's smoke check looks for.
    token: str


class CurrentUser(ApiModel):
    id: str
    email: str
    role: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:  # not a bcrypt hash
        return False


def find_user(session: Session, email: str) -> User | None:
    return session.scalars(select(User).where(User.email == email)).first()


def ensure_user(session: Session, *, email: str, password: str, role: str) -> bool:
    """Create the user unless one with this email exists. True when it was created."""
    if find_user(session, email) is not None:
        return False
    values: dict[str, Any] = {
        "email": email,
        "password_hash": hash_password(password),
        "role": role,
    }
    if _KEY_COLUMN.type.python_type is str:
        values[_KEY] = str(uuid4())
    session.add(User(**values))
    session.flush()
    return True


def ensure_staff_user(session: Session, *, email: str, role: str) -> bool:
    """Create the authorised-staff user unless one with this email exists already.

    Used for identities the corporate IdP manages (US-001): no password is ever
    stored for them (NFR-004), unlike the scaffold's test-kit users above.
    """
    if find_user(session, email) is not None:
        return False
    values: dict[str, Any] = {"email": email, "password_hash": None, "role": role}
    if _KEY_COLUMN.type.python_type is str:
        values[_KEY] = str(uuid4())
    session.add(User(**values))
    session.flush()
    return True


def issue_token(user: User) -> str:
    now = datetime.now(UTC)
    claims = {
        "sub": str(getattr(user, _KEY)),
        "role": user.role,
        "iat": now,
        "exp": now + TOKEN_LIFETIME,
    }
    return jwt.encode(claims, _SECRET, algorithm=_ALGORITHM)


def _refused() -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Sign in first.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user, from either bearer token this application issues: the
    scaffold's test-kit JWT (POST /auth/login) or an SSO session's opaque token (GET
    /auth/sso/callback, US-001). US-003's admin actions are reached through whichever
    one the caller signed in with, so both must resolve here, not only the JWT.
    Add `Depends(current_user)` to any route that needs a signed-in identity.
    """
    if credentials is None:
        raise _refused()
    try:
        claims = jwt.decode(credentials.credentials, _SECRET, algorithms=[_ALGORITHM])
        key = _KEY_COLUMN.type.python_type(claims["sub"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        user = resolve_sso_session(session, credentials.credentials)
        if user is None:
            raise _refused() from None
        return user
    user = session.get(User, key)
    if user is None or not user.active:
        raise _refused()
    return user


def _hash_token(token: str) -> str:
    """An opaque bearer token is handed to the client; only its hash is ever stored, so
    a leaked sessions row cannot be replayed."""
    return hashlib.sha256(token.encode()).hexdigest()


def create_sso_session(session: Session, user: User) -> str:
    """Create the server-side session a successful SSO callback (US-001, AC-001) must
    create, and return the opaque bearer token the client is given for it."""
    token = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    session.add(
        UserSession(
            id=str(uuid4()),
            user_id=str(getattr(user, _KEY)),
            token_hash=_hash_token(token),
            created_at=now,
            expires_at=now + SSO_SESSION_LIFETIME,
        )
    )
    session.flush()
    return token


def resolve_sso_session(session: Session, token: str) -> User | None:
    """The user a live, unexpired SSO session token belongs to, or None when the token
    is unknown, expired, or does not resolve to a user.

    A session idle longer than SSO_SESSION_LIFETIME is rejected (AC-004). Each successful
    resolution slides the window forward from now, so a session kept in active use never
    expires from inactivity alone.
    """
    row = session.scalars(
        select(UserSession).where(UserSession.token_hash == _hash_token(token))
    ).first()
    if row is None:
        return None
    now = datetime.now(UTC)
    expires_at = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=UTC)
    if expires_at < now:
        return None
    user = session.get(User, row.user_id)
    if user is None or not user.active:
        return None
    row.expires_at = now + SSO_SESSION_LIFETIME
    session.flush()
    return user


def revoke_sso_session(session: Session, token: str) -> bool:
    """Revoke the SSO session this bearer token belongs to (US-002, AC-003). Returns
    True when a live session was found and revoked, False when the token did not
    resolve to one (unknown, expired, or already revoked)."""
    row = session.scalars(
        select(UserSession).where(UserSession.token_hash == _hash_token(token))
    ).first()
    if row is None:
        return False
    now = datetime.now(UTC)
    expires_at = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=UTC)
    if expires_at < now:
        return False
    session.delete(row)
    session.flush()
    return True


def current_sso_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user for an SSO-issued bearer token (GET /me, US-001)."""
    if credentials is None:
        raise HTTPException(*NOT_SIGNED_IN, headers={"WWW-Authenticate": "Bearer"})
    user = resolve_sso_session(session, credentials.credentials)
    if user is None:
        raise HTTPException(*NOT_SIGNED_IN, headers={"WWW-Authenticate": "Bearer"})
    return user


@router.post("/login")
def login(body: LoginRequest, session: Annotated[Session, Depends(get_db)]) -> LoginResponse:
    user = find_user(session, body.email.strip())
    if user is None or not verify_password(body.password, user.password_hash or ""):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password.")
    return LoginResponse(token=issue_token(user))


@router.get("/me")
def me(user: Annotated[User, Depends(current_user)]) -> CurrentUser:
    return CurrentUser(id=str(getattr(user, _KEY)), email=user.email, role=user.role)
