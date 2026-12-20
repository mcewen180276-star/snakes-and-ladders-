# Serpent Summit — Android V1.2.0
Two original board games, playable offline, over local Wi-Fi or remotely online.

## Install V1.2
1. Extract this complete source ZIP into your existing GitHub repository, **mcewen180276-star/snakes-and-ladders-**. Upload/replace files at the repository root. Keep the hidden `.github` folder, `app`, `docs`, Gradle files and `firebase.rules.json`.
2. Open **Actions → Build Android APK → Run workflow** (a push to main/master also starts a build).
3. When the run is green, download the Serpent-Summit-V1.2.0 artifact, extract its APK, and install it over your current app. If the APK cannot install as an update, do not immediately uninstall (this can lose saves); check the signing certificate.
4. The workflow also attempts to publish a GitHub Release. If this step fails, the APK artifact is still available. Give GitHub Actions repository Contents read/write (Settings → Actions → General → Workflow permissions) if necessary.

## What's new
- Both Snakes & Ladders and English draughts have network rooms. Snakes supports 2–6 players; draughts requires 2. TV spectators do not take a player slot.
- Room codes, invitation links, player names, synchronized board, turn and result; host starts the match and validates requests. Random snakes/ladders, all six themed counters, exact/bounce/reach rules and movement animation. Network draughts validates mandatory captures, multiple jumps, crowns and draws.
- Large TV display, view-only spectator links, fullscreen. Phones remain the controllers.
- All the previous offline modes and their saved games remain in the existing Android app.
- Check for updates within the app (palette / settings, or Multiplayer → Updates). A check is also attempted at most daily on app launch; an available update prompts to open the GitHub APK download in your browser. Android confirms installation.

## Local Wi-Fi (no Firebase, account, server subscription or internet needed)
1. On your Android host, connect to the same Wi-Fi as everyone else, start Serpent Summit, select **Multiplayer → Local Wi-Fi → Host a room**.
2. Pick game, theme and rules, and create the room. Choose Player if also playing, or TV / spectator if the host only manages the game.
3. Guests on the same Wi-Fi can open the displayed player link in a browser (or choose Local Wi-Fi → Join a room inside the Android app and enter the host address, port and room code; the app opens the host's browser page).
4. For a Samsung/LG smart TV, open its internet browser and type the short host address displayed in the lobby, including the port, e.g. `http://192.168.1.12:8765`. Choose **Join a room**, enter room code, select **TV / spectator**, then Join. A TV invite link can also be opened directly. Each phone joins as a player.
5. Tap Start game from the host. The host must stay open and connected, since its device is the local server. The TV is an independent synchronized browser display, not screen mirroring or Chromecast.
6. If devices cannot connect, ensure guest isolation / client isolation is off on the Wi-Fi (some workplace or guest Wi-Fi blocks connections). The app uses port 8765 when available; its actual IP and port are shown. Do not port-forward this local server to the internet. Use only a trusted local network; LAN traffic uses HTTP. Router traffic restrictions, older TV browsers and Android local-network restrictions can affect connectivity.

## Remote online (one-time free Firebase setup)
The online implementation uses Firebase Authentication and Realtime Database REST through HTTPS. No paid Cloud Functions, paid servers, subscription, or billing setup is required for the free Spark tier (subject to Firebase quotas). Never use any service-account key or private credential in this app.

1. Go to https://console.firebase.google.com/ and create a new **Serpent Summit** project on **Spark (free)**. Skip Analytics if you don't need it.
2. In Build → Authentication → Get started → Sign-in method, enable **Anonymous** sign-in.
3. In Build → Realtime Database → Create Database, select a nearby location and locked mode. Copy its full HTTPS database URL.
4. In Realtime Database → Rules, replace the rules with the complete contents of the included **firebase.rules.json** and Publish. Do not replace them with public/test mode rules. Only authenticated users who know a room code may read its session, the host controls game state, and other members post their own requests. Rooms are readable for 24 hours from creation. Hosts should use Leave to close/delete the room; expired rooms left behind can be removed from the Firebase console. This is a trusted-friends game, not a hardened competitive server.
5. Project settings → General → Your apps → Add web app. Register it, then copy the **apiKey** from the web configuration. This is a public app configuration value; it is not a service-account secret.
6. In Serpent Summit, select Multiplayer → Online. Enter Database URL and web API key, enter your name, choose a game, and host a room. The app stores these configuration values locally for next time. The host's player and TV links include the public config automatically. Keep the host room open for validating moves; if the Android host is closed or killed, play pauses until the host reconnects.
7. For browser and TV guests away from your Wi-Fi, make the companion page available (below). Android phones can alternatively paste the same Firebase settings and room code into the app. Online room links do not contain authentication tokens or signing credentials.
8. Firebase Spark quotas apply; polling is modest but long or numerous sessions may exhaust free usage. If quotas are exceeded, wait for them to reset rather than adding billing. Close unused rooms.

### Publish the companion website
In the existing GitHub repo, go to **Settings → Pages → Deploy from a branch → main (or master) → /docs → Save**. Wait for Pages deployment. The default URL used by invite links is:
https://mcewen180276-star.github.io/snakes-and-ladders-/multiplayer.html

Pages generally requires a public repository on GitHub Free. The app's updater also expects the above repository's public Releases API. If you use another repository, edit the companion URL in both copies of `multiplayer.js` and the GitHub release URLs in MainActivity/entry.js. If your repository is private, local play and direct Android online joining still work, but public invites and the updater need a public deployment/release.

Optional convenience: edit `docs/firebase-config.js` with your web API key and database URL so TV users can open the short Pages URL, select Online → Join a room → TV / spectator, and type only the eight-character room code, without entering those long Firebase values. To prefill the configuration in Android builds too, edit the identical file in `app/src/main/assets/game/`. Never put account passwords, refresh tokens, keys for server/service accounts or keystores in those files.

## Updating without losing saved games
Retained Android application ID: **com.mcewen.serpentsummit**. New versionCode: **3**. New versionName: **1.2.0**.
The existing repository-specific cached debug signing key and optional release signing secrets are maintained. Your APK must be signed with the same certificate as the installed APK. GitHub cache may expire; for guaranteed future updates, keep a private backup of the exact original signing keystore. Do not switch signing keys for an existing installation. If you used a release key, retain its existing GitHub Actions secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_SIGNING_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Never commit private signing material.
Builds automatically upload their APK to a matching versioned GitHub Release, allowing installed versions to discover updates (public repo required). Increment versionCode and versionName in app/build.gradle for future releases. Release asset is downloaded through the browser; Android, rather than this app, controls the installation and certificate verification.

## Development checks
Run `node tests/network-rules.test.js` for shared rule regression tests. Android uses JDK 17, Gradle 8.10.2, AGP 8.7.3, compile/target SDK 35, min SDK 26, and the SDK setup action from V1.1. The shared JS engine has been tested locally; actual APK build, Firebase deployment and device/TV networking must be verified on real devices.
