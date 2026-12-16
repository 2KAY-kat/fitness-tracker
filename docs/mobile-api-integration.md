# Mobile API integration

The Android app uses the WeightLess API for account authentication, profile settings, and weight measurements.

## API URL

Copy `.env.example` to `.env` in `apps/mobile` and configure `EXPO_PUBLIC_API_URL`:

- Android emulator: `http://10.0.2.2:8080`
- Physical Android device: use the development computer's LAN IP, for example `http://192.168.x.x:8080`. The phone and computer must be on the same network.

The Go API must be running and reachable from the device. Do not use `localhost` as the API host on a physical phone or Android emulator.

## Authentication

The app supports registration and sign-in with an email address or E.164 phone number. Access and refresh tokens are stored using Expo SecureStore. The API client rotates refresh tokens after an access token expires. Signing out revokes the refresh token when the API is reachable and clears local credentials.

Email and phone verification, password recovery, and adding a second verified contact are not implemented yet. Accounts should not be treated as verified identities.

## Profile and weight data

Profile settings are loaded from and saved to `/api/v1/profile`. Weight entries are sent to and loaded from `/api/v1/weight-entries`. The server stores weights in kilograms; the app converts values for display and entry when the account preference is pounds.

The current integration requires network access for profile and weight operations. SQLite is initialized locally, but offline weight-entry queuing and conflict-aware background synchronisation are still future work.

## Run and validate

From `apps/mobile`:

```sh
cp .env.example .env
# Edit .env and set EXPO_PUBLIC_API_URL
npm install
npx expo start --lan
npm run typecheck
```
