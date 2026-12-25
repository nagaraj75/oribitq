# ORBITQ consolidated homepage + cinematic intro

This is a consolidated static website project based on the uploaded Archive.zip.

## Included
- Existing ORBITQ homepage structure, copy, collections, search/filtering and 13 agent destinations retained from the source.
- Cinematic 13-scene image intro using `intro-scenes/scene01.webp` through `scene13.webp`.
- Original intro audio WAV, user-controlled Sound on/off button (browser autoplay restrictions mean sound starts only after visitor click).
- Skip Intro button.
- Intro is shown once per browser session; after dismissing/finishing it, refreshes in that session go straight to the homepage.
- Motion CSS is scoped to `.hero-art` only: existing right-side ORBITQ orbital visualization animates; homepage copy and catalog are not restyled.
- Reduced-motion fallback.

## Test
Serve this folder as a static site or deploy it as the project root on Vercel. Do not upload only the overlay files; deploy the complete folder.
