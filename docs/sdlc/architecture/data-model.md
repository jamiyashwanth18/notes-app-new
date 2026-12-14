# Data Model

<!-- sdlc:auto:start entities -->
### users

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| external_subject | varchar | False | — | False |
| email | varchar | False | — | False |
| display_name | varchar | False | — | True |
| role | varchar | False | — | False |
| is_active | boolean | False | — | False |
| created_at | timestamptz | False | — | False |

### sessions

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| user_id | uuid | False | users.id | False |
| token_hash | varchar | False | — | False |
| created_at | timestamptz | False | — | False |
| expires_at | timestamptz | False | — | False |
| revoked_at | timestamptz | False | — | True |

### spaces

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| name | varchar | False | — | False |
| owner_id | uuid | False | users.id | False |
| created_at | timestamptz | False | — | False |

### space_memberships

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| space_id | uuid | False | spaces.id | False |
| user_id | uuid | False | users.id | False |
| space_role | varchar | False | — | False |
| created_at | timestamptz | False | — | False |

### folders

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| space_id | uuid | False | spaces.id | False |
| parent_folder_id | uuid | False | folders.id | True |
| name | varchar | False | — | False |
| created_at | timestamptz | False | — | False |

### notes

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| space_id | uuid | False | spaces.id | False |
| folder_id | uuid | False | folders.id | True |
| title | varchar | False | — | False |
| content | jsonb | False | — | False |
| created_by | uuid | False | users.id | False |
| created_at | timestamptz | False | — | False |
| updated_at | timestamptz | False | — | False |

### tags

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| space_id | uuid | False | spaces.id | False |
| name | varchar | False | — | False |

### note_tags

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| note_id | uuid | True | notes.id | False |
| tag_id | uuid | True | tags.id | False |

### attachments

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| note_id | uuid | False | notes.id | False |
| s3_key | varchar | False | — | False |
| filename | varchar | False | — | False |
| content_type | varchar | False | — | False |
| size_bytes | bigint | False | — | False |
| uploaded_by | uuid | False | users.id | False |
| created_at | timestamptz | False | — | False |

### note_views

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| user_id | uuid | False | users.id | False |
| note_id | uuid | False | notes.id | False |
| viewed_at | timestamptz | False | — | False |
<!-- sdlc:auto:end entities -->

<!-- sdlc:auto:start relationships -->
| Source | Target | Type |
|---|---|---|
| users | sessions | one-to-many |
| users | spaces | one-to-many |
| spaces | space_memberships | one-to-many |
| users | space_memberships | one-to-many |
| spaces | folders | one-to-many |
| folders | folders | one-to-many |
| spaces | notes | one-to-many |
| folders | notes | one-to-many |
| spaces | tags | one-to-many |
| notes | note_tags | one-to-many |
| tags | note_tags | one-to-many |
| notes | attachments | one-to-many |
| users | note_views | one-to-many |
| notes | note_views | one-to-many |
<!-- sdlc:auto:end relationships -->

<!-- sdlc:auto:start er-diagram -->
```mermaid
erDiagram
  users {
    uuid id PK
    varchar external_subject
    varchar email
    varchar display_name
    varchar role
    boolean is_active
    timestamptz created_at
  }
  sessions {
    uuid id PK
    uuid user_id FK
    varchar token_hash
    timestamptz created_at
    timestamptz expires_at
    timestamptz revoked_at
  }
  spaces {
    uuid id PK
    varchar name
    uuid owner_id FK
    timestamptz created_at
  }
  space_memberships {
    uuid id PK
    uuid space_id FK
    uuid user_id FK
    varchar space_role
    timestamptz created_at
  }
  folders {
    uuid id PK
    uuid space_id FK
    uuid parent_folder_id FK
    varchar name
    timestamptz created_at
  }
  notes {
    uuid id PK
    uuid space_id FK
    uuid folder_id FK
    varchar title
    jsonb content
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
  }
  tags {
    uuid id PK
    uuid space_id FK
    varchar name
  }
  note_tags {
    uuid note_id PK,FK
    uuid tag_id PK,FK
  }
  attachments {
    uuid id PK
    uuid note_id FK
    varchar s3_key
    varchar filename
    varchar content_type
    bigint size_bytes
    uuid uploaded_by FK
    timestamptz created_at
  }
  note_views {
    uuid id PK
    uuid user_id FK
    uuid note_id FK
    timestamptz viewed_at
  }
  users ||--o{ sessions : "one-to-many"
  users ||--o{ spaces : "one-to-many"
  spaces ||--o{ space_memberships : "one-to-many"
  users ||--o{ space_memberships : "one-to-many"
  spaces ||--o{ folders : "one-to-many"
  folders ||--o{ folders : "one-to-many"
  spaces ||--o{ notes : "one-to-many"
  folders ||--o{ notes : "one-to-many"
  spaces ||--o{ tags : "one-to-many"
  notes ||--o{ note_tags : "one-to-many"
  tags ||--o{ note_tags : "one-to-many"
  notes ||--o{ attachments : "one-to-many"
  users ||--o{ note_views : "one-to-many"
  notes ||--o{ note_views : "one-to-many"
```
<!-- sdlc:auto:end er-diagram -->
