# WeightLess 2.0 Development

Development instructions for the Android client and Go API on the `rewrite/weightless-2.0` branch.

## Requirements

- Node.js 22.13+ and npm
- Go 1.24+
- Docker Engine and Docker Compose
- Android device or emulator

## Start PostgreSQL

From the repository root:

```bash
docker compose up -d postgres
docker compose ps
```

The Compose database is exposed on `localhost:5433` (container port 5432). Credentials are local-only defaults.

## Configure and migrate the API

```bash
cd services/api
cp .env.example .env
```

Generate a private signing secret and put it in `.env` as `AUTH_TOKEN_SECRET`:

```bash
openssl rand -base64 48
```

Keep the secret private. Do not commit `.env`.

Load the environment before running migrations, then install dependencies and migrate:

```bash
cd /mnt/projects/2KAY/fitness-tracker/services/api
set -a && source .env && set +a
go mod tidy
migrate -path migrations -database "$DATABASE_URL" up
go test ./...
go run ./cmd/api
```

Check the API:

```bash
curl -i http://localhost:8080/health
```

## Authentication API

The first auth implementation supports registering and logging in with either an email address or an international-format phone number. The second contact can be added in a later verified-contact workflow.

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/me` (Bearer access token)

See [authentication.md](authentication.md) for request shapes and security limitations.\n\n## Profile and weight tracking\n\nAuthenticated profile and weight-entry endpoints are available under `/api/v1`. See [profile-and-weight.md](profile-and-weight.md) for request formats, validation rules, pagination, and ownership behavior.

## Android client

For a physical phone, set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` to the computer's LAN IP, for example `http://192.168.0.132:8080`. The phone and computer must be on the same reachable network. Restart Expo after changing environment variables.

Background location and other native integrations require a development build and physical-device testing; Expo Go is only for initial UI/API testing.

## Security notes

- Never commit environment files, passwords, database URLs, or signing keys.
- The local PostgreSQL credentials are not production credentials.
- Use HTTPS in production.
- Do not expose PostgreSQL to the public internet.
- Authentication currently has no email/SMS verification, password reset, or rate limiting. It is a development foundation, not ready for public account sign-up.
