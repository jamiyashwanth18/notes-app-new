<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-12-14

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Django REST Framework
- Flask

## Decision Outcome

Chosen option: FastAPI 0.115, because Approved stack. Makes the per-space membership, role enforcement and access-scoped queries explicit and testable on every read/edit, and issues/revokes opaque session tokens, supporting the GDPR/NIS2 and NERC CIP access-control expectations.

## Consequences

Background indexing and email are offloaded to a separate worker process consuming the Redis queue, adding one deployable unit.
<!-- sdlc:auto:end adr -->