<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-14

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- MySQL
- MongoDB

## Decision Outcome

Chosen option: PostgreSQL 16, because Approved stack. Reliably enforces the users/spaces/memberships/notes relationships that access control depends on, stores rich-text content as JSONB, and supports encryption at rest for personal and consumption-sensitive data.

## Consequences

Full-text search is handled by the approved Meilisearch service rather than Postgres FTS, per the approved stack.
<!-- sdlc:auto:end adr -->