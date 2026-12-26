# Final KlassMate branding

The launcher and startup assets reuse `KlassMate — Native Shapes.png`, the existing 1254×1254 source supplied in the owner's original brand documents. An unchanged copy and its SHA-256 provenance are kept in `assets/brand/klassmate-original.png` and `provenance.json`. No substitute logo was designed. `npm run brand:prepare` reproducibly converts the original artwork into required platform assets with the existing Expo image utilities.

## Launcher

The standard 1024×1024 icon uses the original mark on the approved pale bluish-green background. The Android adaptive foreground is transparent with the mark contained in a 480×480 area on a 1024×1024 canvas. Every visible pixel lies inside Android's 66 dp circular safe zone; circle, squircle and rounded-square launchers retain the full silhouette. The monochrome asset preserves the foreground alpha exactly, allowing Android themed icons to use their system colour. The background is opaque; the source mark's original teal/gold geometry is preserved.

`app.json` points standard, iOS, adaptive foreground/background/monochrome and web favicon at the official assets. The existing unused template component exports now display KlassMate or no badge. Unused starter artwork is excluded from the EAS archive. An automatic approval review rejected filesystem removal of unused starter files as “blocked by policy”; references and upload rules were updated instead, leaving those historical files unreferenced.

## Startup

The native splash uses the transparent mark with generous padding so Android's system splash mask cannot crop the logo/wordmark together. The React Native layer shows that same centred mark plus the original wordmark below the circular region. Light/dark assets preserve the silhouette and use the approved theme background; there is no opaque rectangular or circular image matte.

Fonts and saved-session/preferences load in parallel. The native splash is hidden only after routing is ready, fonts have loaded or failed with a fallback, the overlay is laid out and the current theme's images have decoded. The one-time React Native transition fades/scales the brand for 140 ms, then fades the background for 80 ms. It adds no timer-based hold. Removing the startup branding before revealing the underlying screen avoids a second visible authentication logo. Reduced motion skips the transition; a change to reduced motion during animation finishes it immediately. Lifetime cleanup avoids stranding the overlay on auth/theme changes or effect replay.

Native splash chooses the operating-system appearance before JavaScript can read a learner's device preferences. The React Native layer then uses restored per-user appearance. An explicit app theme different from the OS can therefore cause a native-to-app theme change; no claim is made that native Android can read AsyncStorage before launch.

## Verification

Asset tests validate opaque launcher backgrounds, dimensions, transparent lockups, the circular safe zone and exact foreground/monochrome alpha. Expo config introspection, Android JS export, lint and TypeScript are checked as recorded in `MVP-FINAL-CHECKPOINT.md`. The approved consolidated signed APK is now finished; see [download and acceptance checks](ANDROID-ACCEPTANCE-TESTING.md). Native launcher shapes, cold-start animation and reduced-motion behaviour still require owner confirmation using that APK. The owner's prior UI/UX approval applies to the previous accepted build; these final branding changes have not yet been tested on their phone.
