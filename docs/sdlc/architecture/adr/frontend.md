<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-12-14

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Vue
- Svelte

## Decision Outcome

Chosen option: React 19, because Approved stack. Drives the collaborative rich-text editor, folders/tags, home view and responsive layouts for desktop and mobile browsers as a single SPA served from its own origin, reading the API base URL from VITE_API_BASE_URL.

## Consequences

A rich-text editor library (TipTap) is added on top; team must manage SPA routing and token storage client-side since cross-origin cookies are not usable.
<!-- sdlc:auto:end adr -->