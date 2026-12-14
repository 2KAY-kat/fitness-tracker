# WeightLess 2.0 Development

This guide covers the initial mobile/API skeleton on the `rewrite/weightless-2.0` branch.

## Requirements

- Node.js 22.13 or newer and npm (or pnpm)
- Go 1.24 or newer
- Docker Engine with Docker Compose
- Android Studio and Android SDK for emulator/device builds
- Expo development build support for native capability testing

## Repository layout

- `apps/mobile`: Expo + React Native Android client
- `services/api`: Go HTTP API
- `services/api/migrations`: PostgreSQL schema migrations
- `docker-compose.yml`: local PostgreSQL service

## Start PostgreSQL

From the repository root:

```bash
docker compose up -d postgres
docker compose ps
```

The development database is available at `localhost:5432`. Credentials are local-only defaults. Never reuse them in a deployed environment.

## Run the Go API

```bash
cd services/api
cp .env.example .env
go mod tidy
set -a && source .env && set +a
go run ./cmd/api
```

Check the health endpoint:

```bash
curl -i http://localhost:8080/health
```

The API starts in degraded mode if PostgreSQL is not configured or unavailable. When connected, the health response reports the database connection state.

## Apply database migrations

Install the `migrate` CLI, then run from the repository root:

```bash
migrate -path services/api/migrations \
  -database "postgres://weightless:weightless_dev@localhost:5432/weightless?sslmode=disable" up
```

Rollback the latest migration:

```bash
migrate -path services/api/migrations \
  -database "postgres://weightless:weightless_dev@localhost:5432/weightless?sslmode=disable" down 1
```

Do not run destructive migration commands against shared or production databases without a reviewed backup and migration plan.

## Run the Android app

```bash
cd apps/mobile
cp .env.example .env
npm install
npx expo install --fix
npx expo-doctor
npx expo start
```

Press `a` to open an available Android emulator, or use the development build workflow for a physical device.

For a physical Android device, `localhost` refers to the phone itself, not the development computer. Set `EXPO_PUBLIC_API_URL` to the development computer's LAN IP and ensure both devices are on a reachable network. Android emulator networking may use `10.0.2.2` to reach the host machine.

Native background location and sensor work must be tested in a development build on physical Android hardware; Expo Go is not a substitute.

## Current skeleton status

Implemented:

- Expo Router entry point and starter screen.
- SDK 57 dependency baseline with Expo's compatibility check in the setup workflow.
- SQLite database initialization on app startup.
- Go HTTP server with graceful shutdown.
- `GET /health` endpoint with PostgreSQL connectivity reporting.
- PostgreSQL Docker Compose service.
- Initial reversible database migration.
- Example environment files.

Not implemented yet:

- Authentication and account recovery.
- Weight entry and profile features.
- Activity tracking and background location.
- Step counter integration.
- Sync engine and conflict handling.
- OpenAPI specification and generated client types.
- sqlc query generation.
- Automated test suites and CI.

## Environment and security

- Copy example environment files for local development.
- Never commit real `.env` files, credentials, signing keys, or production database URLs.
- The Compose database password is a local development default only.
- The health endpoint is diagnostic, not an authenticated application endpoint.
- Do not expose the development PostgreSQL port or API directly to the public internet.
