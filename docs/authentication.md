# Authentication API

The initial account model requires exactly one login identifier at registration: an email address or an international-format phone number (`+265...`). Email and phone are unique across accounts. The second contact can be added after sign-in in a future verified-contact flow.

## Routes

All endpoints are under `/api/v1`.

### Register

`POST /auth/register`

```json
{
  "identifier": "person@example.com",
  "password": "a-long-unique-password"
}
```

The identifier may instead be a phone number such as `+265991234567`. Password length is 12–128 characters.

### Login

`POST /auth/login`

Uses the same request shape as registration.

### Refresh

`POST /auth/refresh`

```json
{ "refresh_token": "..." }
```

Refresh tokens are opaque random values, stored as SHA-256 hashes, and rotated on use. Access tokens are HS256-signed and expire after 15 minutes. Refresh tokens expire after 30 days.

### Logout

`POST /auth/logout`

```json
{ "refresh_token": "..." }
```

Revokes the supplied refresh token.

### Current account

`GET /me`

Requires `Authorization: Bearer <access_token>`.

## Configuration

Set `AUTH_TOKEN_SECRET` to a cryptographically random value of at least 32 bytes. Generate one with:

```sh
openssl rand -base64 48
```

Never commit this value or use the same secret in production and development.

## Important limitations

Registration records `email_verified` or `phone_verified` as false. Email/SMS delivery and verification, password reset, contact-change verification, rate limiting, refresh-token reuse detection, and account deletion are not implemented yet. Do not use an unverified contact for account recovery. This implementation is a development foundation and must not be exposed as a public sign-up service until those controls are completed.
