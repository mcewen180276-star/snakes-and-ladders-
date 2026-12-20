# Serpent Summit — Android V1.1.0

Standalone offline Android edition of the original 3D Snakes & Ladders web game.
Native Android shell + local bundled HTML, CSS and JavaScript; no network permissions or sign-in needed.

## What's new — V1.1
- Two games in one app: Snakes & Ladders and King's Crossing (English draughts).
- Use the top-right game switch icon to change games; both games save separately.
- Snakes & Ladders generates fresh positions for seven snakes and seven ladders on every new random game. Choose Classic board for a fixed layout. Existing saves retain their original board.
- Three finish rules: exact (overshoot stays put), bounce-back (99 + 4 → 100 → 99 → 98 → 97), or reach/pass 100.
- Draughts: local two-player or computer (Easy, Normal, Hard), legal move highlights, mandatory captures, multiple jumps, promotion to kings, four board styles, flip or flatten board, move history, autosave and win/draw detection.
- The prior Android package ID and signing configuration are retained; use the same GitHub repository and signing key.

## Play
- 100 squares, animated dice/pieces, ladder climbs and snake slides.
- Up to six people on one device, or one human with computer opponents.
- Six themes with actual themed counters: Lost Temple (explorers), Frost Peak (snowmen), Twilight Ruins (magic crystals), Christmas Village (presents), Cosmic Outpost (rockets), Desert Pharaoh (pyramids).
- Palette button changes board and counters during play; player colours and positions remain.
- Drag to rotate or tilt, pinch/plus/minus to zoom, reset the camera.
- Portrait or landscape, fullscreen toggle. Autosave at the end of each turn; interrupted turns resume from the last completed turn.
- The current web version is unchanged; TV/remote phone controllers are not yet implemented.

## Build the APK in GitHub
1. Create a repository for this new game, e.g. **serpent-summit-android**.
2. Extract this ZIP and upload all contents at the repository root, including the hidden `.github` folder. The root should show `app`, `settings.gradle`, `build.gradle`, and `.github`.
3. Open **Actions → Build Android APK → Run workflow** (the first push to main/master may start it automatically).
4. When green, open the run, download the **Serpent-Summit-V1.1.0** artifact, extract it, and install the APK on your Android phone/tablet.

## Stable signing for upgrades
Package ID: `com.mcewen.serpentsummit`, versionCode 2, versionName 1.1.0. Future updates must keep the same package ID, increase versionCode and use the same signing certificate.

Without signing secrets, the workflow builds a debug APK with a repository-specific cached debug key. GitHub cache can expire/evict, so this is convenient for testing but **not guaranteed** for long-term in-place upgrades. For long-term install retention, create and privately back up a release keystore, encode it as base64 and add GitHub Actions secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_SIGNING_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` before your first installation. The workflow then produces the release-signed APK. Never commit the keystore or its password to the repo. Changing signing keys after installing may require uninstalling and lose local game state.

## Local Android Studio build
Open the project and use JDK 17, Gradle 8.10.2, Android Gradle Plugin 8.7.3 and Android SDK 35. Min Android 8.0 (API 26). Build > Build APK(s).

## Web-only preview (both games)
Open `app/src/main/assets/game/index.html` in a modern browser. No libraries or CDN dependencies are required.
