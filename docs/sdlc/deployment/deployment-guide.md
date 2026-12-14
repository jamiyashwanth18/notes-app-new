# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA Host | S3 static hosting + CloudFront (SPA origin) | React 19 production build | CDN edge, static | dev |
| Notes API | ECS Fargate (API origin, separate host from SPA) | FastAPI 0.115 on Python 3.12 / Uvicorn | 1-2 tasks behind an Application Load Balancer (HTTPS/TLS) | dev |
| Background Worker | ECS Fargate | Python 3.12 worker process | 1 task | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | single instance with encryption at rest (KMS), Multi-AZ optional for HA | dev |
| Redis | Amazon ElastiCache for Redis (or redis:7-alpine container) | Redis 7 | single node, used for cache and queue | dev |
| Meilisearch | ECS Fargate container | getmeili/meilisearch:v1.10.3 | single task with persistent volume | dev |
| Attachment Bucket | Amazon S3 | S3 with default SSE encryption at rest | managed | dev |
| SMTP Relay | Corporate SMTP server | external SMTP | external | dev |
| Enterprise SSO | Corporate IdP (OIDC/SAML) | external identity provider | external | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
_Not deployed yet._
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_Web_SPA_Host["Web SPA Host<br/>S3 static hosting + CloudFront (SPA origin)"]
  n_Notes_API["Notes API<br/>ECS Fargate (API origin, separate host from SPA)"]
  n_Background_Worker["Background Worker<br/>ECS Fargate"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16"]
  n_Redis["Redis<br/>Amazon ElastiCache for Redis (or redis:7-alpine container)"]
  n_Meilisearch["Meilisearch<br/>ECS Fargate container"]
  n_Attachment_Bucket["Attachment Bucket<br/>Amazon S3"]
  n_SMTP_Relay["SMTP Relay<br/>Corporate SMTP server"]
  n_Enterprise_SSO["Enterprise SSO<br/>Corporate IdP (OIDC/SAML)"]
  n_Web_SPA_Host -->|"HTTPS"| n_Notes_API
  n_Web_SPA_Host -->|"HTTPS"| n_Enterprise_SSO
  n_Notes_API -->|"TLS/PostgreSQL"| n_PostgreSQL
  n_Notes_API -->|"TLS/Redis"| n_Redis
  n_Notes_API -->|"HTTPS"| n_Meilisearch
  n_Notes_API -->|"HTTPS"| n_Attachment_Bucket
  n_Notes_API -->|"HTTPS"| n_Enterprise_SSO
  n_Background_Worker -->|"TLS/Redis"| n_Redis
  n_Background_Worker -->|"HTTPS"| n_Meilisearch
  n_Background_Worker -->|"SMTP/TLS"| n_SMTP_Relay
```
<!-- sdlc:auto:end topology -->
