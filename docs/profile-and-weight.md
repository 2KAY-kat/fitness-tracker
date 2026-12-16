# Profile and Weight Tracking API

All routes require an access token:

`Authorization: Bearer <access_token>`

## Profile

- `GET /api/v1/profile` returns the signed-in user's profile, creating an empty profile on first read.
- `PUT /api/v1/profile` replaces the editable profile fields.

Request:

```json
{
  "display_name": "Kelvin",
  "height_cm": 175,
  "preferred_unit": "kg"
}
```

`height_cm` may be null. It must be between 50 and 250 when supplied. `preferred_unit` is `kg` or `lb`. Height and display name are profile metadata; weight values are always stored and returned in kilograms.

## Weight entries

- `POST /api/v1/weight-entries` records a measurement.
- `GET /api/v1/weight-entries?limit=20&offset=0` returns newest-first history and pagination metadata.
- `PATCH /api/v1/weight-entries/{id}` updates one measurement.
- `DELETE /api/v1/weight-entries/{id}` soft-deletes one measurement.

Create request:

```json
{
  "weight_kg": 72.4,
  "measured_at": "2026-12-16T16:30:00Z",
  "notes": "Evening measurement"
}
```

`measured_at` is optional and defaults to the server's current UTC time. Measurements must be greater than 0 and no more than 500 kg. Future timestamps more than five minutes ahead are rejected. Notes are optional and limited to 500 characters.

Update requests may include any combination of `weight_kg`, `measured_at`, and `notes`; at least one field is required. An empty notes string clears the notes. Deleted entries are excluded from history and cannot be updated or deleted again.

The server scopes every profile and weight-entry query to the authenticated user. Entry IDs belonging to another account are reported as not found. Weight is stored in kilograms regardless of the user's display preference; unit conversion belongs in the client presentation layer.

## Migration

Apply migration `000003_profiles_weight_entries` after the authentication migration:

```sh
migrate -path migrations -database "$DATABASE_URL" up
```
