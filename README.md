# Serpent Summit — Android V1.5.0
Three original board games plus Pontoon / 21, with local Wi-Fi and remote online multiplayer.

## Install V1.5.0
1. Extract this complete source ZIP into your existing GitHub repository, **mcewen180276-star/snakes-and-ladders-**. Upload/replace files at the repository root. Keep the hidden `.github` folder, `app`, `docs`, Gradle files and `firebase.rules.json`.
2. Open **Actions → Build Android APK → Run workflow** (a push to main/master also starts a build).
3. When the run is green, download the Serpent-Summit-V1.5.0 artifact, extract its APK, and install it over your current app. If the APK cannot install as an update, do not immediately uninstall (this can lose saves); check the signing certificate.
4. The workflow also attempts to publish a GitHub Release. If this step fails, the APK artifact is still available. Give GitHub Actions repository Contents read/write (Settings → Actions → General → Workflow permissions) if necessary.

## V1.5.0 — Pontoon / 21 and Cast to TV
- Choose Pontoon in the game picker or multiplayer game selector. Host a room with 2–6 players; the host may also be a non-playing spectator. Friends join using the existing links. The card game is multiplayer-only in this release.
- Preset each player's starting balance, minimum bet and maximum bet (whole virtual chips). Defaults: 500 chips, minimum 5, maximum 50. Settings are remembered for the next room. Chips are purely pretend, with no money, deposits, purchases, prizes or cash-out.
- Simplified 21: players place bets in turn, then twist (hit) or stick (stand). Aces count as 1 or 11; dealer automatically draws to 17. Going over 21 busts. A higher non-bust total beats the dealer; wins pay even money and ties refund the bet. No splits, doubling, buying cards, five-card trick or special natural payout in this first version.
- Opponents and TV spectators see only public balances, bets, card backs and turn status until settlement, then all hands reveal. Selecting Next hand preserves chip balances; players below the minimum sit out. Return to lobby resets balances for a new session. Host must stay active.
- Private card values and the shuffled deck are stored separately from the public room; only the trusted host can access the complete authoritative state, and each authenticated player can retrieve their own hand. The Android LAN server serves each player only their own card view. This is a trusted-friends game, not a competitive anti-cheat server. LAN HTTP is not encrypted, so use a trusted Wi-Fi network. Never mirror a private controller; use an independent viewer.
- **Cast to TV** in the room lobby, match and options menu opens an independent public spectator display if Android exposes a compatible presentation display. Otherwise it opens Android Cast settings (or prompts to use Smart View / Cast in Quick Settings). Connect a TV, return and tap Cast again to try an independent display. Availability depends on phone, TV and Android. This is not a registered Google Cast receiver and does not guarantee a direct Chromecast session.
- Pontoon switches to public TV mode before opening system mirroring. Android applies secure-window protection while displaying players' private cards. If the TV only mirrors the device, use a dedicated spectator phone/tablet for casting or the TV browser invite; a mirrored player cannot simultaneously show different private and public pictures. Do not mirror a player's web browser. The independent Android TV display and browser TV viewer only show public table data.
- **Online update required:** publish the included V1.5 `firebase.rules.json` in Realtime Database → Rules before playing Pontoon online. Its separate private-data subtree grants host-only administration and per-player hand access. The host clears the private subtree on lobby reset/room closure. If rooms are abandoned, remove expired room and corresponding private subtree in Firebase console. Upload all files to the same GitHub repository, deploy updated `docs` to Pages and install the new APK. No new Firebase project or paid backend required.
- Retained V1.4 chat, live notifications, previous games, package, signing, saved data and updater.

## V1.4.0 — Chat and quicker multiplayer
- A small Chat button on the bottom right opens a drawer in the room lobby or during any of the three games. Close it to return to the board; an unread counter shows incoming messages. Chat is independent of turns.
- Players in local Wi-Fi and online rooms can exchange messages (240 characters maximum). TV spectators can read but cannot send; chat is displayed only when they open the drawer. The interface shows the latest 40 messages. Local rooms automatically cap chat at 40; the online host also removes older messages. Chat belongs to the room and is deleted when the host closes the room. As before, expired online rooms can be removed from the Firebase console.
- Online rooms listen for Firebase REST live change notifications, then refresh the authoritative room state, with faster polling as a fallback for older browsers or interrupted live streams. Local Wi-Fi polling is also quicker. ONLINE · LIVE indicates notifications are arriving; actual speed depends on the connection and the host staying active. Chat works regardless of whose turn it is.
- **Existing Firebase users:** Open Realtime Database → Rules, replace the entire rules editor with the included `firebase.rules.json`, and Publish. This permits player-only message creation with sender and message validation. Do not enable test/public mode. No new Firebase project or paid service is required. Then upload the whole ZIP to the same GitHub repository and install the new APK. GitHub Pages must deploy the refreshed `/docs` files so web guests have chat too.
- Existing app identity, signing setup, offline games, saves, invite links, and update mechanism are retained. A room is accessible to authenticated people who know its code; do not use room chat for sensitive information.

## V1.3.1 — Multiplayer navigation fix
- Mobile toolbar uses dedicated Back, compact title, options menu, and visible Leave controls with no overlapping text. Fullscreen, updates, and TV view live in the options menu.
- Room player count and Start game are above the invite controls. The invite panel is compact.
- Android's suppressed browser confirm no longer blocks leaving or returning to the lobby. A solo host leaves immediately; when others are connected, a visible in-app confirmation protects their match.
- Leave and Android Back return to the selected offline game. Local host room removal is native and immediate, with a bounded fallback for slow online connections. Guests can leave even during play; their host can then return to the lobby and start again.
- Existing games, saved data, app identity, signing, update checking, and Firebase rules are retained.

## What's new in V1.3
- **Four in a Row**: an original themed 7×6 disc-drop strategy game. Play against three AI difficulties, locally with two players, or in Wi-Fi and online rooms. Horizontal, vertical and diagonal wins, draws, falling discs, four themes, and independent autosave. TV mode is also supported.
- **Share invitation**: host a room and press Share player invite to use Android's share sheet (WhatsApp, messages, email, etc.). The recipient opens the link in their browser, enters their name, and taps Join game. No APK installation, room-code typing, or Firebase configuration required for a linked guest. Local Wi-Fi guests must use the same network. Copy link is another option.
- **TV invitation**: Share TV invite opens a separate, read-only synchronized room directly when clicked. On a TV with a browser, type the short host address and room code if you cannot open a shared link. TV role does not take a player slot.
- **Paste an invite**: Multiplayer → Join a room → paste the complete link → Use link. This supports both Wi-Fi and online links. Native Android opens a LAN guest session in the browser on the host's IP.
- **Draughts 3D camera**: drag to rotate/tilt, pinch or mouse wheel to zoom, rotate/zoom/flat/reset buttons. Click/tap to select a piece as normal; drag does not select. Works in offline and multiplayer draughts.
- Compact game selector is available in each game. Multiplayer opens with the current game preselected.
- For existing online users, replace Firebase Realtime Database rules with the new included **firebase.rules.json** (supports the third game). Publish the updated GitHub Pages `/docs` version for remote browser guests.
- All original offline saves, package identity, signing, and GitHub release update setup remain unchanged.

## Multiplayer features
- All four games have network rooms. Snakes and Pontoon support 2–6 players; draughts and Four in a Row require 2. TV spectators do not take a player slot.
- Room codes, invitation links, player names, synchronized board, turn and result; host starts the match and validates requests. Random snakes/ladders, all six themed counters, exact/bounce/reach rules and movement animation. Network draughts validates mandatory captures, multiple jumps, crowns and draws.
- Large TV display, view-only spectator links, fullscreen. Phones remain the controllers.
- All the previous offline modes and their saved games remain in the existing Android app.
- Check for updates within the app (palette / settings, or Multiplayer → Updates). A check is also attempted at most daily on app launch; an available update prompts to open the GitHub APK download in your browser. Android confirms installation.

## Local Wi-Fi (no Firebase, account, server subscription or internet needed)
1. On your Android host, connect to the same Wi-Fi as everyone else, start Serpent Summit, select **Multiplayer → Local Wi-Fi → Host a room**.
2. Pick game, theme and rules, and create the room. Choose Player if also playing, or TV / spectator if the host only manages the game.
3. Tap **Share player invite** to send a link to guests on the same Wi-Fi. They open the link in any modern browser, enter their name, and tap Join game. Alternatively, use Copy link, or paste the invite inside Multiplayer → Join a room → Use link. The manual host-address and room-code option is still available.
4. For a Samsung/LG smart TV, open its internet browser and type the short host address displayed in the lobby, including the port, e.g. `http://192.168.1.12:8765`. Choose **Join a room**, enter room code, select **TV / spectator**, then Join. A TV invite link can also be opened directly. Each phone joins as a player.
5. Tap Start game from the host after players have joined. The host must stay open and connected, since its device is the local server. The TV is an independent synchronized browser display, not screen mirroring or Chromecast.
6. If devices cannot connect, ensure guest isolation / client isolation is off on the Wi-Fi (some workplace or guest Wi-Fi blocks connections). The app uses port 8765 when available; its actual IP and port are shown. Do not port-forward this local server to the internet. Use only a trusted local network; LAN traffic uses HTTP. Router traffic restrictions, older TV browsers and Android local-network restrictions can affect connectivity.

## Remote online (one-time free Firebase setup)
The online implementation uses Firebase Authentication and Realtime Database REST through HTTPS. No paid Cloud Functions, paid servers, subscription, or billing setup is required for the free Spark tier (subject to Firebase quotas). Never use any service-account key or private credential in this app.

1. Go to https://console.firebase.google.com/ and create a new **Serpent Summit** project on **Spark (free)**. Skip Analytics if you don't need it.
2. In Build → Authentication → Get started → Sign-in method, enable **Anonymous** sign-in.
3. In Build → Realtime Database → Create Database, select a nearby location and locked mode. Copy its full HTTPS database URL.
4. In Realtime Database → Rules, replace the rules with the complete contents of the included **firebase.rules.json** and Publish. Do not replace them with public/test mode rules. Only authenticated users who know a room code may read its session, the host controls game state, and other members post their own requests. Rooms are readable for 24 hours from creation. Hosts should use Leave to close/delete the room; expired rooms left behind can be removed from the Firebase console. This is a trusted-friends game, not a hardened competitive server.
5. Project settings → General → Your apps → Add web app. Register it, then copy the **apiKey** from the web configuration. This is a public app configuration value; it is not a service-account secret.
6. In Serpent Summit, select Multiplayer → Online. Enter Database URL and web API key, enter your name, choose a game, and host a room. The app stores these configuration values locally for next time. The host's player and TV links include the public config automatically, and invite recipients only see a short name/join screen. Keep the host room open for validating moves; if the Android host is closed or killed, play pauses until the host reconnects.
7. For browser and TV guests away from your Wi-Fi, make the companion page available (below). Android phones can alternatively paste the same Firebase settings and room code into the app. Online room links do not contain authentication tokens or signing credentials.
8. Firebase Spark quotas apply; live notifications and fallback polling consume bandwidth; long or numerous sessions may exhaust free usage. If quotas are exceeded, wait for them to reset rather than adding billing. Close unused rooms.

### Publish the companion website
In the existing GitHub repo, go to **Settings → Pages → Deploy from a branch → main (or master) → /docs → Save**. Wait for Pages deployment. The default URL used by invite links is:
https://mcewen180276-star.github.io/snakes-and-ladders-/multiplayer.html

Pages generally requires a public repository on GitHub Free. The app's updater also expects the above repository's public Releases API. If you use another repository, edit the companion URL in both copies of `multiplayer.js` and the GitHub release URLs in MainActivity/entry.js. If your repository is private, local play and direct Android online joining still work, but public invites and the updater need a public deployment/release.

Optional convenience: edit `docs/firebase-config.js` with your web API key and database URL so TV users can open the short Pages URL, select Online → Join a room → TV / spectator, and type only the eight-character room code, without entering those long Firebase values. To prefill the configuration in Android builds too, edit the identical file in `app/src/main/assets/game/`. Never put account passwords, refresh tokens, keys for server/service accounts or keystores in those files.

## Updating without losing saved games
Retained Android application ID: **com.mcewen.serpentsummit**. New versionCode: **7**. New versionName: **1.5.0**.
The existing repository-specific cached debug signing key and optional release signing secrets are maintained. Your APK must be signed with the same certificate as the installed APK. GitHub cache may expire; for guaranteed future updates, keep a private backup of the exact original signing keystore. Do not switch signing keys for an existing installation. If you used a release key, retain its existing GitHub Actions secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_SIGNING_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Never commit private signing material.
Builds automatically upload their APK to a matching versioned GitHub Release, allowing installed versions to discover updates (public repo required). Increment versionCode and versionName in app/build.gradle for future releases. Release asset is downloaded through the browser; Android, rather than this app, controls the installation and certificate verification.

## Development checks
Run `node tests/network-rules.test.js` for shared rule regression tests. Android uses JDK 17, Gradle 8.10.2, AGP 8.7.3, compile/target SDK 35, min SDK 26, and the SDK setup action from V1.1. Run `node tests/pontoon.test.js`, `node tests/four-engine.test.js`, `node tests/camera.test.js`, and `node tests/invite-flow.test.js` as well. The game engines, camera logic and simulated LAN and Firebase REST/live-notification invitation, chat, Pontoon card privacy, betting and turn exchanges have passed locally; the actual Android APK build, Android share sheet, Firebase deployment, appearance/gestures and device/TV networking must still be verified on real devices.
