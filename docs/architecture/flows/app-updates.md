# Over-the-air app updates

The wallet app's screens are JavaScript. GenzPay can ship a new JavaScript bundle, with its images, from its own server. Phones download it in the background and switch to it, with no App Store or Play Store release. Native code (camera, Razorpay SDK, Keychain, the update loader itself) still needs a store build.

What changes where:

| Change | How it reaches phones |
| --- | --- |
| Turn a feature on or off | Feature flag in the admin console, within a minute |
| Home covers, strips and their order | Banners in the admin console, within a minute |
| Any screen, copy, layout, colour or flow written in JavaScript | App update (this flow), on the next open |
| A new native library or permission | Store release |

## Publishing an update

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant CLI as publish-update script
    participant API as Backend (appupdate)
    participant DB as Postgres

    Dev->>CLI: npm run publish-update -- --platform android --message "..." [--mandatory]
    CLI->>CLI: react-native bundle, then hermesc to bytecode
    CLI->>CLI: sha256 of the bundle and every asset
    CLI->>API: POST /auth/login (admin from .env)
    CLI->>API: POST /admin/app-releases {platform, runtimeVersion, files[path, sha256, size]}
    API->>DB: insert app_releases DRAFT and app_release_files
    API-->>CLI: missingFiles = hashes not yet in app_update_blobs
    loop each missing hash
        CLI->>API: PUT /admin/app-update-blobs/{sha256} (raw bytes)
        API->>API: recompute sha256, refuse on mismatch
        API->>DB: insert app_update_blobs
    end
    CLI->>API: POST /admin/app-releases/{id}/publish
    API->>DB: pg_advisory_xact_lock(platform/runtime), label = max + 1, status ACTIVE
    API-->>CLI: update N is live
```

Files are stored by their SHA-256, so an update that only changes the bundle uploads one file and reuses every image. Every write carries an `Idempotency-Key`, like the rest of the API. Labels are given out under an advisory lock, so two publishes at the same moment still get distinct numbers (`AppUpdatesIT` proves it).

## Downloading and switching on the phone

```mermaid
sequenceDiagram
    autonumber
    participant N as Native loader (UpdateBoot)
    participant JS as App JavaScript (useAppUpdates)
    participant FS as Documents/ota
    participant API as Backend

    N->>FS: read state.json
    alt same app version and same installed binary, a release is pending or current
        N->>FS: pendingAttempts = 1 when booting a pending release
        N->>N: load ota/releases/{id}/index.android.bundle or main.jsbundle
    else
        N->>N: load the bundle built into the app
    end
    JS->>N: launchInfo()
    JS->>FS: pending launched fine, so it becomes current, unused folders deleted
    JS->>API: GET /app-updates/latest?platform&runtimeVersion&currentLabel (no sign-in)
    alt a release this phone has not seen
        loop each file
            JS->>API: GET /app-updates/blobs/{sha256} (immutable cache)
            JS->>FS: write under ota/releases/{id}/, check sha256
        end
        JS->>FS: state.pending = release
        opt mandatory, or skips a mandatory release
            JS->>JS: sheet "A new version of GenzPay is ready", Restart now
            JS->>N: restart(), the host reloads and the loader picks the pending bundle
        end
    else no live release
        JS->>FS: clear current and pending, the next open uses the built-in bundle
    end
```

The check runs when the app starts and again when it returns to the foreground, at most every ten minutes. It is off in debug builds, which load from Metro.

## Safety

- **Bad bundle.** A pending release gets one launch. If it never reports in (it crashed before the first screen), the next launch adds it to `failed`, goes back to the previous release, and never downloads it again.
- **Rollback from the console.** Rolling back the newest release makes `latest` return the one before it. Phones move to it on their next open, or to the built-in bundle when none is left.
- **New store build.** State records the app version and a stamp of the installed binary (Android `lastUpdateTime`, iOS executable date). A new install ignores older downloads.
- **Integrity.** Every file is checked against its SHA-256 before the release is staged. A failed or partial download deletes its folder.
- **Scope.** Only `PLATFORM_ADMIN` can publish or roll back. Phones read `latest` and blobs without a token.
