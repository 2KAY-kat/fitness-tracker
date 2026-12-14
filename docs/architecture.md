# WeightLess 2.0 Architecture

**Status:** Proposed implementation baseline  
**Target platform:** Android  
**Backend language:** Go  
**Repository:** `2KAY-kat/fitness-tracker`  
**Development branch:** `rewrite/weightless-2.0`

This document defines the architecture for the WeightLess 2.0 rewrite. It is the implementation reference for the mobile application, backend API, persistence, activity tracking, and synchronization.

The legacy web application remains on `main` as a historical reference. The rewrite is developed independently on `rewrite/weightless-2.0` and will replace the legacy implementation only when it is complete and verified.

## 1. Product and engineering goals

WeightLess 2.0 will be an Android-first personal health and activity tracking application.

The rewrite should:

- Provide a reliable native-feeling Android experience.
- Work offline for core tracking and data entry.
- Use Android capabilities for background location and device sensors where supported.
- Keep recorded measurements distinct from estimates and derived metrics.
- Synchronize user data with a backend when connectivity is available.
- Support secure accounts and recovery across devices.
- Make data ownership, export, and deletion explicit.
- Be testable, maintainable, and deployable without unnecessary infrastructure.

### Non-goals for the initial release

- iOS support.
- Microservices.
- Real-time social feeds, followers, or leaderboards.
- Mandatory cloud connectivity for basic tracking.
- Continuous high-frequency upload of GPS coordinates.
- A machine-learning-based coaching system.
- Integrations with wearables or third-party health platforms until the core app is stable.

## 2. High-level architecture

The system has two deployable applications:

1. **Android client:** React Native + Expo + TypeScript.
2. **Backend API:** Go REST service backed by PostgreSQL.

SQLite is the mobile source of truth for locally captured data. PostgreSQL stores the synchronized server copy. The client remains usable when offline and reconciles changes with the API later.

```text
┌──────────────────────────────────────────────────────────┐
│                    Android application                   │
│                                                          │
│  Expo / React Native / TypeScript                        │
│  ┌──────────────┐  ┌───────────────┐  ┌────────────────┐ │
│  │ UI / Routes  │  │ Domain logic  │  │ Native adapters│ │
│  └──────────────┘  └───────────────┘  └───────┬────────┘ │
│                                               │          │
│  ┌─────────────────────┐       ┌─────────────▼────────┐ │
│  │ SQLite local store  │◄─────►│ Location / sensors   │ │
│  └──────────┬──────────┘       └──────────────────────┘ │
│             │                                            │
│  ┌──────────▼──────────┐                                 │
│  │ Sync engine + queue │                                 │
│  └──────────┬──────────┘                                 │
└─────────────┼────────────────────────────────────────────┘
              │ HTTPS / JSON REST
              ▼
┌──────────────────────────────────────────────────────────┐
│                         Go API                            │
│                                                          │
│  HTTP router → middleware → handlers → services          │
│                                  │                       │
│                           repositories                    │
│                                  │                       │
│                         PostgreSQL                        │
└──────────────────────────────────────────────────────────┘
```

The diagram represents logical boundaries, not a requirement to split the application into multiple services.

## 3. Technology choices

### Android client

| Concern | Choice | Responsibility |
| --- | --- | --- |
| Runtime | React Native + Expo | Android application runtime and native integration |
| Language | TypeScript | UI, application logic, and API types |
| Navigation | Expo Router | File-based navigation and route organisation |
| Local database | SQLite via Expo SQLite | Durable offline records and sync state |
| Server data | Typed API client | Requests to the Go API |
| Forms and validation | React Hook Form + Zod | Form state and input validation |
| Background tasks | Expo TaskManager + Expo Location | Background location task integration |
| Secure credentials | Expo SecureStore | Refresh credentials and other secrets |
| Tests | Jest / React Native Testing Library | Unit and component tests |
| Builds | EAS Build | Android development and release builds |

Native capabilities must be tested on physical Android devices. Expo Go is not the final validation environment for background location, permissions, or other native integrations. Use development builds for those workflows.

Do not introduce a global state library by default. Keep server state, local persisted state, and transient UI state separate. Add a state library only when a demonstrated requirement justifies it.

### Backend

| Concern | Choice | Responsibility |
| --- | --- | --- |
| Language | Go | API implementation |
| HTTP router | Chi | Routing and middleware |
| Database | PostgreSQL | Server-side durable data |
| PostgreSQL driver | pgx | Database connectivity |
| Query generation | sqlc | Type-safe database access |
| Migrations | golang-migrate | Versioned schema changes |
| API contract | OpenAPI | Documented client/server contract |
| Logging | Structured standard-library logging initially | Request and application diagnostics |
| Tests | Go testing package | Unit, integration, and API tests |

Keep the backend as a modular monolith. Package boundaries should reflect domain responsibilities, not deployment boundaries.

## 4. Repository structure

The target repository structure is:

```text
.
├── apps/
│   └── mobile/
│       ├── app/
│       │   ├── (auth)/
│       │   ├── (tabs)/
│       │   └── settings/
│       ├── src/
│       │   ├── features/
│       │   │   ├── activity/
│       │   │   ├── analytics/
│       │   │   ├── profile/
│       │   │   ├── weight/
│       │   │   └── health/
│       │   ├── database/
│       │   ├── native/
│       │   │   ├── location/
│       │   │   ├── sensors/
│       │   │   └── notifications/
│       │   ├── sync/
│       │   ├── api/
│       │   └── shared/
│       ├── assets/
│       └── app.config.ts
├── services/
│   └── api/
│       ├── cmd/
│       │   └── api/
│       ├── internal/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── profile/
│       │   ├── weight/
│       │   ├── activity/
│       │   ├── analytics/
│       │   ├── sync/
│       │   ├── database/
│       │   └── platform/
│       ├── migrations/
│       ├── sql/
│       └── go.mod
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   ├── api-contract.md
│   └── decisions/
└── README.md
```

This is the target structure, not a claim that these directories already exist. Keep mobile and API dependencies independent. A root-level workspace or task runner can be introduced when it provides concrete value; it should not couple the Go and JavaScript build systems.

## 5. Mobile application boundaries

Organise mobile code by feature and keep platform integration behind adapters.

- **Screens and components:** render state and collect user input.
- **Feature/domain layer:** owns business rules and calculations.
- **Database layer:** owns SQLite schema, queries, and transactions.
- **Native adapters:** wrap location, sensors, permissions, and notifications.
- **API layer:** serializes requests and handles API responses.
- **Sync layer:** detects pending local changes, uploads them, and applies server changes.

UI components must not issue SQL directly or calculate domain metrics inline. Native APIs should not be called throughout the component tree; feature services should use the adapters.

## 6. Core domain model

The first version should support these logical entities.

### User

Represents the account and authentication identity.

- `id`
- `email` or verified phone identifier, depending on the final authentication decision
- `password_hash` or external identity reference
- `created_at`
- `updated_at`

Credentials and password hashes are never stored in the mobile database.

### UserProfile

Stores the information needed for personal metrics.

- `user_id`
- `date_of_birth` or age input, subject to product/privacy decision
- `height_cm`
- `sex_for_equation`, optional and explicitly explained where relevant
- `activity_level`
- `preferred_units`
- `created_at`
- `updated_at`

Collect only information that is required for a feature. Do not force a user to provide sensitive profile fields to use basic weight or activity tracking.

### WeightEntry

Represents a measurement the user actually recorded.

- `id`
- `user_id`
- `weight_kg`
- `measured_at`
- `notes`, optional
- `created_at`
- `updated_at`
- `deleted_at`, nullable for synchronization-safe deletion

A WeightEntry must never be generated from exercise calories, predicted weight loss, BMI, or any other estimate. Derived values are displayed separately and must be labelled as estimates.

### Activity

Represents one walking, running, cycling, or other supported session.

- `id`
- `user_id`
- `activity_type`
- `started_at`
- `ended_at`
- `duration_seconds`
- `distance_meters`
- `steps`, nullable
- `estimated_calories_kcal`, nullable
- `average_speed_mps`, nullable
- `status`
- `created_at`
- `updated_at`
- `deleted_at`, nullable

Store the source and assumptions for estimates where necessary. Do not imply that estimated calories are measured energy expenditure.

### ActivityPoint

Represents a location sample associated with an activity.

- `id`
- `activity_id`
- `recorded_at`
- `latitude`
- `longitude`
- `accuracy_meters`
- `altitude_meters`, nullable
- `speed_mps`, nullable

Activity points are sensitive location data. Retention and upload behaviour must be explicit and configurable. Do not upload every GPS point by default if a summary is sufficient for the user's needs.

### DailyMetric

Optional derived daily aggregates, such as steps or activity duration. These can be computed from source records initially; add persisted aggregates only when query or performance needs justify them. Derived values must be reproducible from their source data.

### Sync metadata

Each locally synchronized record needs stable identity and synchronization metadata, including:

- A globally unique record ID generated on the client.
- `updated_at` or a monotonic server revision.
- A sync state such as pending, synced, or failed.
- A deletion marker for tombstones.
- An idempotency key for retried write operations.

The exact schema and indexes will be defined in `database-schema.md` before implementation of persistence.

## 7. Offline-first data flow

SQLite is the immediate persistence layer for user-created records. The application must save a measurement or activity locally before showing it as successfully saved.

Typical write flow:

1. User records a weight entry or starts an activity.
2. The mobile domain layer validates the input.
3. The local database commits the record.
4. The UI reflects the committed local state.
5. The sync engine marks or queues the change for upload.
6. When connectivity is available, the client sends pending changes to the API.
7. The API validates ownership and data, commits to PostgreSQL, and returns the canonical record/version.
8. The client updates sync metadata and applies any server-side changes.

A network failure must not discard a successfully saved local record.

### Conflict handling

Use stable IDs and explicit update metadata. The initial policy should be:

- Independent records merge by ID.
- New records are idempotent on retry.
- Updates use a server version or conditional update to detect stale writes.
- Deletions use tombstones so an offline device cannot accidentally resurrect deleted data.
- Conflicts that cannot be resolved safely are surfaced for reconciliation rather than silently overwriting data.

Do not implement a complex distributed conflict-resolution algorithm before real multi-device behaviour requires it.

## 8. Activity tracking and Android lifecycle

Activity tracking is a core native capability and needs its own reliability workstream.

### Session lifecycle

Use an explicit state machine:

```text
IDLE → RUNNING ↔ PAUSED → COMPLETED
                    ↘
                     DISCARDED
```

Persist state transitions and samples locally. A process death, app restart, or device reboot must not silently convert an incomplete session into a completed one.

### Location capture

- Request foreground location permission when the user starts a location-based feature.
- Request background location permission only when the feature genuinely needs it, with a clear explanation.
- Configure an Android foreground service and persistent notification for supported background tracking.
- Respect Android permission revocation, battery restrictions, and OS lifecycle behaviour.
- Record timestamps and reported accuracy for every accepted sample.
- Reject invalid coordinates and implausible jumps.
- Calculate segment distance between accepted points; do not smooth cumulative distance by repeatedly adding averaged increments.
- Keep raw GPS samples local unless route backup or cross-device access is an explicit feature.
- Test screen-off, app backgrounding, process termination, permission denial, low accuracy, and poor connectivity on real devices.

Background execution is not guaranteed by the operating system. The app must communicate limitations honestly and recover safely from interrupted sessions.

### Steps

Prefer a native Android step counter or detector when hardware and permissions support it. Provide a clear unavailable state when the device does not expose a usable sensor. Do not treat a generic accelerometer threshold algorithm as an accurate universal pedometer.

### Calories

Calories are estimates, not direct measurements. Use a documented model with explicit inputs and assumptions. Distinguish active calories from total/gross energy if both are ever shown. Never feed estimated calories back into measured weight history.

## 9. Backend API boundaries

The API is versioned under `/api/v1`.

Initial resource groups:

| Area | Example endpoints |
| --- | --- |
| Health | `GET /health` |
| Authentication | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` |
| Profile | `GET /api/v1/profile`, `PUT /api/v1/profile` |
| Weight | `GET /api/v1/weight-entries`, `POST /api/v1/weight-entries`, `PATCH /api/v1/weight-entries/{id}`, `DELETE /api/v1/weight-entries/{id}` |
| Activities | `GET /api/v1/activities`, `POST /api/v1/activities`, `GET /api/v1/activities/{id}`, `PATCH /api/v1/activities/{id}` |
| Sync | `POST /api/v1/sync/push`, `GET /api/v1/sync/pull` |

These routes are an initial contract proposal. Request/response schemas, pagination, error formats, and authentication details must be specified in `api-contract.md` before client integration.

Every user-owned query must enforce ownership at the service or repository boundary. Never trust a client-supplied user ID as authorization.

## 10. Authentication and security

- Use HTTPS for all production API traffic.
- Hash passwords with a modern password hashing algorithm such as Argon2id.
- Use short-lived access tokens and rotating refresh tokens.
- Store refresh credentials in Android secure storage, not SQLite or ordinary preferences.
- Revoke refresh tokens on logout and suspected compromise.
- Rate-limit authentication and other abuse-sensitive endpoints.
- Validate all inputs on the server, even when the client also validates them.
- Use parameterized SQL through sqlc/pgx.
- Avoid logging passwords, tokens, precise coordinates, or sensitive profile data.
- Apply least-privilege database credentials.
- Keep secrets in environment/secret management, never in source control.
- Define account deletion and data export behaviour before public release.

The final token format, lifetimes, recovery flows, and account identifier will be decided in the authentication design before implementation.

## 11. Privacy and data retention

Weight and location information are sensitive personal data.

- Explain why location permission is needed before requesting it.
- Track location only during an explicitly started activity.
- Show a persistent notification during background tracking where Android requires it.
- Keep raw route data local by default.
- Provide a way to delete an activity and its associated route points.
- Define server retention and account deletion semantics.
- Do not collect contacts, advertising identifiers, or unrelated device data.
- Do not use health or activity records for advertising.
- Ensure analytics do not expose personally identifiable or precise location data.

## 12. Testing strategy

### Mobile

- Unit tests for calculations, validation, state transitions, and sync decisions.
- Component tests for forms, history, empty states, and error states.
- Database tests for migrations, transactions, and persistence.
- Device tests for location permissions, background sessions, sensor availability, and process interruption.
- Offline tests for creating, editing, deleting, and later synchronizing records.

### Backend

- Unit tests for domain services and validation.
- Repository integration tests against PostgreSQL.
- API tests for authentication, authorization, pagination, and error responses.
- Migration tests from an empty database to the latest schema.
- Sync tests for retries, duplicate requests, stale updates, and tombstones.

### Critical correctness invariants

1. A weight entry is always a user-recorded measurement.
2. Retrying a sync request cannot duplicate an activity or weight entry.
3. A user cannot read or modify another user's records.
4. Local records survive app restarts and temporary network failure.
5. A completed activity has internally consistent start, end, duration, and distance values.
6. Cumulative distance is derived from accepted GPS segments, not from smoothed totals added repeatedly.
7. Deleted records do not reappear after synchronization.
8. Derived analytics can be recalculated from source records.

## 13. Delivery plan

Work should be delivered in small, testable milestones on `rewrite/weightless-2.0`.

### Milestone 1 — Architecture and repository foundation

- [x] Document the legacy application in the root README.
- [x] Create the rewrite branch.
- [x] Record the target architecture.
- [ ] Add the mobile application skeleton.
- [ ] Add the Go API skeleton.
- [ ] Add development instructions and environment examples.

### Milestone 2 — Mobile foundation

- Establish Expo app configuration and navigation.
- Establish feature/module boundaries.
- Configure SQLite and the initial migration.
- Add local profile and weight entry flows.
- Add automated tests for domain calculations and persistence.

### Milestone 3 — Backend foundation

- Establish the Go service and health endpoint.
- Configure PostgreSQL and migrations.
- Add repository/service/handler boundaries.
- Publish the first OpenAPI contract.
- Add authentication and authorization.

### Milestone 4 — Core tracking

- Implement weight history and profile.
- Implement activity session state machine.
- Add native location and step sensor adapters.
- Persist sessions and samples locally.
- Validate Android background behaviour on physical devices.

### Milestone 5 — Synchronization and analytics

- Implement idempotent push and pull.
- Handle edits, deletions, and conflict detection.
- Add server-backed history and analytics.
- Verify offline-to-online recovery and multi-device behaviour.

### Milestone 6 — Release readiness

- Security and privacy review.
- Performance and battery testing.
- Data export and account deletion.
- Production deployment and Android release builds.
- End-to-end testing before merging into `main`.

## 14. Architecture decisions to preserve

- Android is the only initial mobile target.
- The mobile client is offline-first.
- SQLite is the local persistence layer.
- Go and PostgreSQL form the backend.
- The backend is a modular monolith, not microservices.
- REST with an OpenAPI contract is the initial API approach.
- GPS points are not uploaded continuously by default.
- Measured weight and estimated energy/weight trends are separate concepts.
- The legacy app is not incrementally refactored into the new architecture.
- The rewrite is merged into `main` only after implementation and verification are complete.

## 15. Open decisions before feature implementation

The following choices need explicit decisions as the relevant milestone begins:

- Account identifier and recovery method: email, phone, or both.
- Whether the first release supports multiple activity types or walking/running only.
- Whether route points are backed up to the server, and the retention period.
- Whether users can edit completed activity summaries and how that affects route data.
- Which optional profile fields are needed for calorie estimates.
- Exact API pagination and sync cursor/version format.
- Production hosting, database backups, monitoring, and deployment process.

Do not block the initial mobile skeleton on decisions that do not affect its setup. Record decisions when they become necessary and update this document when the architecture changes.
