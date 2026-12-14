<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-14

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Azure
- GCP

## Decision Outcome

Chosen option: AWS, because Approved stack. Provides regional hosting to meet data-residency needs across EU/UK and North America, KMS-backed encryption, Multi-AZ RDS for standard HA, and S3 for attachments adjacent to the app.

## Consequences

Region pinning and KMS key management must be configured deliberately to honour NERC CIP / NIS2 residency expectations.
<!-- sdlc:auto:end adr -->