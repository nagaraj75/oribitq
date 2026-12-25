# ORBITQ Intro + Homepage Motion Recovery

This update is based on the user's uploaded `ORBITQ-Intro-and-Homepage-Motion-Actual-Source(1).zip`.

## Changes made
- Intro now crossfades between two stacked/preloaded scene images, with longer scene holds and continuous slow camera-like movement rather than fading one image out before the next appears.
- Added subtle animated energy rings and traveling light particles over the scene sequence to give the transitions a continuous cinematic layer.
- Sound control is clearly labeled **Enable sound**. Audio begins only after the visitor clicks it (browser autoplay policy), loops while the intro is active, and stops on Skip or automatic completion.
- Skip button and Escape key end the intro; watchdog removes the overlay if the timeline stalls; reduced-motion preference is respected.
- Homepage motion is scoped to the existing `.hero-art` elements. Orbit geometry is not rotated or replaced; movement is limited to gentle glow breathing, core pulse, subtle node float and slow star-grid drift.
- Removed the previous conspicuous whole-orbit rotation treatment.
- Existing homepage HTML structure, agent catalog data, links, filters, collections, nav, footer and responsive styles were preserved.

## Files changed
- `index.html`
- `script.js`
- `styles.css`

## Checks performed
- `node --check script.js` passed.
- Confirmed 13 scene assets and the WAV audio are present.
- Confirmed intro controls and homepage catalog code remain in source.
- Confirmed the motion selectors are scoped to the intro overlay or existing `.hero-art`.

## Not yet verified
This package has not been visually tested in a real browser, across mobile breakpoints, or deployed to Vercel. It is a source-level repair package, not a claim that the live website has changed.

## Deploy
Back up the current deployment, then deploy the extracted project root with `index.html`, `styles.css`, `script.js`, and `intro-scenes/` together. Keep asset paths relative and test the intro, sound opt-in, Skip/Escape, catalog filters and agent links before publishing.
