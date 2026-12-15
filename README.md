# GetFitHome — Mobile-First PWA Workout Planner & Tracker

GetFitHome is a mobile-first workout planning and session tracking web application built with **React + TypeScript + Tailwind CSS + Vite** on the frontend and **Spring Boot + PostgreSQL** on the backend. It supports mobile installation as a Progressive Web App (PWA), offline workout tracking, and automatic synchronization with PostgreSQL once connectivity returns.

---

## Key Features

### 1. Progressive Web App (PWA) & Mobile Installation
GetFitHome is configured as an installable standalone mobile web app:

- **Web App Manifest (`frontend/public/manifest.webmanifest`)**
  - Defines `name`, `short_name`, `start_url: "/"`, `display: "standalone"`, `orientation: "portrait"`, dark theme/background colors (`#0b0f14`), and PNG app icons (`192x192`, `512x512` `any` + `maskable`).
- **Apple iOS Support (`frontend/index.html`)**
  - Includes `apple-touch-icon.png` (`180x180`), `apple-mobile-web-app-capable="yes"`, `apple-mobile-web-app-status-bar-style="black-translucent"`, and `apple-mobile-web-app-title`.
- **Service Worker & Precache Manifest (`frontend/public/sw.js` + `frontend/vite.config.ts`)**
  - Registered on load via `registerServiceWorker()` in `frontend/src/lib/pwa.ts`.
  - During `vite build`, a custom Vite plugin (`injectSwPrecacheManifest`) scans `dist/assets/*` and injects all hashed JS/CSS bundle URLs into `dist/sw.js` alongside the core shell (`/`, `/index.html`, `/manifest.webmanifest`, icons).
  - **Caching strategy**:
    - **App navigation (`mode === "navigate"`)**: Network-first, falling back to cached `/index.html` when offline.
    - **Static assets**: Cache-first with background refresh when online.
    - **API & OAuth routes (`/api/*`, `/oauth2/*`, `/login/*`)**: Excluded from Service Worker caching so auth cookies and dynamic data are never stale-served by the SW.
- **In-App Install Prompts (`frontend/src/lib/pwa.ts`, `AppHeader.tsx`, `ProfilePage.tsx`)**
  - Captures the browser `beforeinstallprompt` event on Android/Chrome/Edge and exposes an **Install** button in the header and Profile page.
  - On iOS Safari (where `beforeinstallprompt` is unsupported), Profile displays a guided **Share -> Add to Home Screen** install option when not already running in standalone mode.

---

### 2. Offline Workout Tracking
Once you have signed in and opened the app online at least once, you can track workouts in the gym with zero network connection:

1. **Cached Auth & Active Plan (`frontend/src/lib/offlineSync.ts`)**
   - `App.tsx` caches the signed-in user in `localStorage` (`getfithome_cached_user`). If `/api/auth/me` fails due to being offline, the app restores the cached user instead of redirecting to login. (Explicit logout or `401 Unauthorized` clears the cache.)
   - `WorkoutPlansPage.tsx` caches the active 7-day workout plan (`getfithome_cached_active_plan`) whenever fetched online and falls back to it when offline.
2. **Offline Session Logging (`WorkoutPlansPage.tsx`)**
   - You can view today's scheduled exercises, expand instructions, run the workout timer, log reps for each set, and finish/stop a session offline.
   - Completed sessions are saved immediately to `localStorage` under `getfithome_completed_workouts_<YYYY-MM-DD>` with `syncStatus: "pending"`.
   - Exercises completed in at least one session on the current day stay highlighted in green across reloads and subsequent sessions.

---

### 3. Automatic & Idempotent Database Sync
Offline workouts are queued locally and persisted to PostgreSQL as soon as the device is online:

1. **Client Sync Queue (`frontend/src/lib/offlineSync.ts`)**
   - When a session finishes, `enqueueSessionForSync()` appends a `CreateWorkoutSessionPayload` (containing a unique `clientSessionId`, `workoutDayId`, `scheduledDate`, `startedAt`, `completedAt`, `durationSeconds`, and `exercises` with per-set `actualReps`) to `getfithome_pending_session_sync`.
2. **Sync Triggers (`App.tsx` & `WorkoutPlansPage.tsx`)**
   - **Immediate**: If `navigator.onLine` is true when a session finishes, `syncPendingWorkoutSessions()` runs right away.
   - **Reconnect**: Window `online` event listener automatically triggers `syncPendingWorkoutSessions()` when connectivity returns.
   - **Startup / Manual**: Syncs on authenticated app startup and via the **Sync now** button in the status banner if any sessions remain queued.
3. **Backend Persistence & Idempotency**
   - Endpoint: `POST /api/workout-sessions/sync` (and `POST /api/workout-sessions`, `GET /api/workout-sessions?date=YYYY-MM-DD`) in `WorkoutSessionController.java`.
   - Service: `WorkoutSessionServiceImpl.java` checks `findByUserIdAndClientSessionId(userId, clientSessionId)` before saving. If a network retry sends the same `clientSessionId` again, the backend returns the existing record without creating duplicate rows.
   - Database tables: `workout_sessions`, `session_exercises`, and `exercise_set_logs` (`WorkoutSession.java`, `SessionExercise.java`, `ExerciseSetLog.java`).
4. **Unified History (`WorkoutHistoryPage.tsx` & `WorkoutPlansPage.tsx`)**
   - When online, the app fetches synced sessions from `GET /api/workout-sessions` and merges them with any local `pending` sessions (deduplicated by `sessionId`), updating local records from `Pending sync` to `Synced`.

---

## Project Structure

```text
getfithome/
├── backend/                  # Spring Boot 4 / Java 21 REST API + PostgreSQL JPA entities
│   └── src/main/java/io/github/getfithome/
│       ├── controller/       # Auth, Exercise, WorkoutPlan, WorkoutExercise, WorkoutSession, Profile
│       ├── entity/           # User, Exercise, WorkoutPlan, WorkoutDay, WorkoutExercise, WorkoutSession, ...
│       ├── service/          # Business logic & idempotent session sync
│       └── security/         # Google OAuth2 + HTTP-only JWT cookie authentication
├── frontend/                 # React 19 + TypeScript + Vite + Tailwind CSS v4 PWA
│   ├── public/
│   │   ├── manifest.webmanifest
│   │   ├── sw.js             # App-shell & static-asset service worker
│   │   └── pwa-*.png         # Installable app icons
│   └── src/
│       ├── lib/pwa.ts        # Service worker registration & install prompt hook
│       ├── lib/offlineSync.ts# Local cache, pending sync queue, & DB sync engine
│       └── components/       # Mobile-first pages (Workout, Exercises, My Plans, History, Profile)
└── README.md
```

---

## Running Locally

### Backend
```bash
cd backend
./mvnw spring-boot:run
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

> **Note:** To test full Service Worker precaching and offline cold-start behavior locally, run a production build and preview server (`npm run build && npm run preview`) over `localhost` or HTTPS.
