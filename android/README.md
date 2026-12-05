# Estudio for Android

Native Kotlin app. Same account and data as the web app: sign in with your Estudio email and everything syncs through Supabase.

**Stack:** Jetpack Compose (Material 3) · Room · WorkManager · DataStore · Ktor · kotlinx.serialization · MVVM.

## Build

Requires JDK 17+ and the Android SDK (platform 37.2, build-tools 37).

```bash
cd android
./gradlew testDebugUnitTest lintDebug assembleDebug
```

The APK lands in `app/build/outputs/apk/debug/`. CI builds it on every PR (artifact `estudio-debug-apk`).

## How it works

| Layer | Files | Notes |
|---|---|---|
| UI | `ui/*.kt` | Home, Tasks, Habits, Account. Compose, dark/light like the web. |
| State | `ui/ViewModels.kt` | `StateFlow`s from Room; actions mark rows dirty. |
| Data | `data/Repository.kt` | Offline first. Push dirty rows, then pull since last pull − 10 min. |
| Local | `data/local/Database.kt` | One `items` table mirroring Supabase. |
| Remote | `data/remote/SupabaseApi.kt` | Auth + REST over HTTPS only. |
| Session | `data/auth/SessionStore.kt` | Tokens encrypted with an Android Keystore AES-GCM key. |
| Background | `data/SyncWorker.kt` | Syncs every 30 min on any network. |

Conflict rule: local unpushed edits win; otherwise the newer `updated_at` wins. See [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).
