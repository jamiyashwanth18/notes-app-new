"""SQLAlchemy models: one class per entity in the approved data model."""

from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    # Nullable: an identity the corporate IdP signs in (US-001) is never given a local
    # password (NFR-004). Only the scaffold's test-kit users (app/auth.py) set one.
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    # Whether the account can sign in or be used at all (US-003, AC-007). An
    # administrator deactivating a user sets this false and revokes every one of
    # their sessions in the same action, so they can no longer sign in or reach any
    # space or note.
    active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default="true"
    )


class Space(Base):
    """A team space (US-004): a named, shared place a team organises its notes in.
    Created with a name (AC-008); its creator becomes its owner through a
    SpaceMembership row made in the same action."""

    __tablename__ = "spaces"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)


class SpaceMembership(Base):
    """Which users belong to which space, and their role in it (US-004). The space's
    creator gets a row with role "owner" (AC-008)."""

    __tablename__ = "space_memberships"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    space_id: Mapped[str] = mapped_column(String(36), ForeignKey("spaces.id"), nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False)


class Note(Base):
    """A note that belongs to one space (US-006): visible only to the members of
    that space (NFR-001). Created in a folder and/or tagged for later filtering
    (GET /spaces/{id}/notes); its content is readable and editable according to the
    caller's role in the space (AC-013)."""

    __tablename__ = "notes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    space_id: Mapped[str] = mapped_column(String(36), ForeignKey("spaces.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False, default="")
    folder: Mapped[str | None] = mapped_column(String(255), nullable=True)
    tags: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)


class UserSession(Base):
    """A server-side SSO session (US-001): created once the IdP's assertion/code is
    validated and the identity is an authorised member of staff. Its bearer token is
    never stored, only a hash of it, so a leaked row cannot be replayed as a token."""

    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
