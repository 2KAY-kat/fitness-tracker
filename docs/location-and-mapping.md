# WeightLess 2.0 — Malawi location and mapping

## District dataset

The mobile app consumes the published `malawi-districts` npm package (MIT), maintained at [2KAY-kat/malawi-districts](https://github.com/2KAY-kat/malawi-districts).

The package exports `all`, `getDistricts()`, `getCapital()`, `getByPovertyLevel(level)`, `getTotalPopulation(region?)`, `getNeighbors(name)`, and `search(query)`. Each district record includes its name, region, centroid latitude/longitude, type, urban/rural class, capital flag, poverty metric, population, and neighbor names.

WeightLess imports the package through `src/features/location/districts.ts`. Do not duplicate the district list in application code.

## Dataset limitations

The package supplies centroid coordinates and socioeconomic attributes. It does not currently ship district boundary polygons, a reverse-geocoding HTTP endpoint, map tiles, or a hosted geocoding API.

The mobile helper can identify the nearest published centroid, but that is only a proximity suggestion. It is not proof that a coordinate lies inside that district. The app must label it as an estimate and allow manual district selection. Exact automatic district assignment requires a separate licensed boundary dataset and point-in-polygon lookup, or a documented geocoding provider.

## Live location

- Use `expo-location` for foreground device location.
- Ask for permission only after a user initiates a location-dependent action.
- Capture route samples only during an explicitly started activity.
- Keep timestamp and reported GPS accuracy with each accepted sample.
- Keep raw route points local by default; do not continuously upload them.
- Background tracking requires a separate foreground-service implementation and physical Android device testing.

## Map provider and configuration

The activity screen uses `react-native-maps` with Google Maps on Android. Google Maps provides basemap tiles; `malawi-districts` provides offline district metadata and centroid references. They are separate concerns.

Set `GOOGLE_MAPS_API_KEY` in the mobile app environment before creating a native development build. Enable **Maps SDK for Android** in Google Cloud and restrict the key to Android package `com.dambwedesigns.weightless`, the app signing certificate SHA-1, and Maps SDK for Android.

The key is read by `app.config.ts`; never commit the real key. Changing native map configuration requires a new development build. Expo Go is not sufficient to validate the native map integration.

## Backend boundary

The Go API remains the system of record for user-owned profile and activity records. District metadata is bundled in the mobile app for offline selection. Store a selected district name or normalized identifier on a user's profile; do not upload the entire district dataset.

A future API contract may store an activity's selected district and optional route summary/points under explicit privacy and retention rules. Raw GPS points remain local unless the user explicitly enables route backup.
