# WeightLess

WeightLess is a lightweight, browser-based weight and activity tracker. The original application was built as a small personal fitness tool and is now maintained as the legacy reference for **WeightLess 2.0**.

This document describes the existing application as it currently works. It does not describe the planned mobile rewrite.

## Current application

- **Type:** Static client-side web application / Progressive Web App (PWA)
- **Frontend:** HTML, CSS utility classes from Tailwind CSS CDN, and vanilla JavaScript
- **Charts:** Chart.js loaded from a CDN
- **Persistence:** Browser `localStorage`
- **Backend:** None
- **Build system:** No frontend build pipeline or package manager is required
- **Primary entry point:** `index.html`
- **Main application logic:** `js/app.js`
- **PWA files:** `manifest.json` and `sw.js`

The interface is a single-page dashboard. Application state and UI updates are managed directly in JavaScript using global variables, DOM queries, and event listeners.

## Existing features

### Weight tracking

- Add weight measurements with a date and optional notes.
- Display current and starting weight, total change, and weight history.
- Delete individual entries or clear the stored history.
- View progress in a Chart.js chart over selectable time ranges.
- Calculate weekly and monthly averages and display trend information.
- Generate simple weight projections from recent entries.

### Activity tracking

- Start, pause, resume, and stop an activity.
- Use the browser Geolocation API to collect location updates.
- Calculate distance using the Haversine formula.
- Display elapsed time, speed, distance, steps, and estimated calories.
- Use device motion events as a basic accelerometer-based step estimate.
- Store activity snapshots in a local activity queue.

### Health metrics and profile

- Store height, age, gender, and activity level.
- Calculate BMI and display a BMI category.
- Estimate daily energy expenditure (TDEE) using the Mifflin-St Jeor equation and an activity multiplier.
- Display weekly reports, trend charts, and weight projections.

### PWA behaviour

- A web app manifest provides the application name, display mode, theme information, and icon references.
- A service worker is present in `sw.js` and defines an application-shell cache and fetch handling.
- The interface includes an install prompt flow.
- The application uses browser capabilities, so availability and behaviour vary by browser and device.

## How the current application works

### Data storage

The application stores data in the browser's `localStorage`:

| Key | Purpose |
| --- | --- |
| `weightData` | Weight entries |
| `userProfile` | Height, age, gender, and activity level |
| `activityQueue` | Locally queued activity snapshots |
| `lastNotificationTime` | Reminder timing state |

Data is tied to the browser origin and browser profile. It is not automatically available on another device, browser, or installation. Clearing site data can remove it.

There is no server-side account, database, API, or cloud backup. The existing `syncData()` function saves and refreshes local browser data; it is not remote synchronization.

### Activity calculations

- GPS distance uses the Haversine formula with an Earth radius of 6,371 km.
- Location updates are filtered using an accuracy threshold of 20 metres.
- The current implementation smooths distance increments using a rolling buffer of up to five readings.
- Speed is derived from the distance and elapsed time between readings, with a configured maximum speed of 60 km/h.
- Step estimates use device-motion acceleration thresholds and a debounce interval.
- Calories are estimated using a speed-to-MET lookup and the user's latest recorded weight, falling back to 70 kg when no weight is available.

These are prototype-level estimates, not validated clinical or fitness measurements.

## Known limitations and correctness issues

The legacy implementation is useful as a product reference, but its calculations and persistence logic should not be reused without correction.

1. **Exercise changes recorded body weight automatically.** When an activity stops, the application converts estimated exercise calories into a theoretical weight change using 7,700 kcal/kg and writes that result as a new weight entry. Exercise expenditure is not a body-weight measurement. Weight history should contain actual measurements only.
2. **Activity queue totals can be inflated.** The queue stores cumulative snapshots, while restoration adds every snapshot together as if each were an independent activity.
3. **GPS smoothing distorts cumulative distance.** Averaging recent distance increments and then adding the average to the running total does not produce a reliable cumulative distance.
4. **Browser tracking is not dependable in the background.** Browser geolocation and JavaScript timers are subject to browser suspension and operating-system lifecycle restrictions.
5. **Step counting is approximate.** The device-motion threshold algorithm is not a dependable replacement for a native step counter.
6. **Calorie estimates are coarse.** A speed-based MET value is applied to total elapsed activity duration rather than integrating changing intensity over time.
7. **Weight predictions assume regular sampling.** Recent entry-to-entry changes are treated as daily changes even when measurements may be separated by irregular intervals.
8. **Weekly summaries are not strictly calendar-week calculations.** Some summaries compare the latest seven records rather than records within a defined seven-day window.
9. **Profile formula handling is incomplete.** The profile accepts an `other` gender value, but the current BMR calculation routes every non-`male` value through the same alternative equation.
10. **Offline support is partial.** The service worker caches a small set of local assets, while important dependencies such as Tailwind CSS and Chart.js are loaded from external CDNs.

## Running the legacy application locally

No compilation step is required. Serve the repository root over HTTP rather than opening `index.html` directly, so browser APIs and PWA behaviour can work in a supported secure context.

For example, with Python installed:

```bash
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

Location access requires browser permission. Geolocation generally requires HTTPS or localhost. Device-motion support and PWA installation depend on the browser and operating system.

## Repository map

```text
.
├── index.html          # Single-page application interface
├── js/
│   └── app.js          # Application state, calculations, tracking, and UI logic
├── manifest.json       # PWA metadata and icon declarations
├── sw.js               # Service worker and cache handling
└── assets/             # Referenced icons and other static assets, where present
```

The repository may contain additional static assets and supporting files. The list above highlights the main application files.

## WeightLess 2.0 direction

WeightLess 2.0 will evolve the product into an **Android-only mobile application** with a native-capable frontend and a Go backend.

The planned architecture is:

- React Native, Expo, and TypeScript for the Android application.
- SQLite for offline-first local persistence.
- Android-native location and sensor capabilities for activity tracking.
- A Go REST API for authentication, user data, activity records, analytics, and synchronization.
- PostgreSQL for server-side persistence.
- Explicit synchronization and conflict handling instead of treating local storage as cloud sync.

The rewrite will be developed separately on the `rewrite/weightless-2.0` branch. The existing application remains available as a reference until the new implementation is complete and ready to merge.

## Legacy data migration

Existing measurements and profile data live in each user's browser storage, not in this Git repository. Anyone who needs to preserve historical data should export it from the browser before clearing site data or retiring the old deployment.

A migration/import utility should be designed as part of WeightLess 2.0. It should validate imported records and must not convert estimated exercise calories into measured weight entries.

## Project status

The current web application is a legacy prototype. WeightLess 2.0 is the active modernization effort and should not be considered production-ready until its tracking accuracy, data integrity, permissions, privacy, synchronization, and Android background behaviour have been tested.
