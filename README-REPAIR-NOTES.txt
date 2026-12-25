ORBITQ intro controls/audio repair package

Changes in this package:
- Intro Skip and Sound controls are forced to compact, horizontal pill buttons with intrinsic width/height and no flex stretching. Mobile layout keeps them in one row at the upper right.
- Intro JavaScript now attempts to start the supplied WAV soundtrack when the intro begins. Browsers may block audible autoplay; if blocked, the sound control changes to “Tap for sound” and a user tap starts playback. Sound loops during the intro and stops when skipped/finished.
- Existing catalog markup, agent links, filters, homepage sections, and supplied scene assets were not intentionally changed.

Validation performed:
- script.js passed `node --check`.
- Supplied WAV is valid PCM stereo, 44.1 kHz, 9.2 seconds.

Not performed:
- No browser visual QA, private-window test, or live Vercel deployment was performed here. Please test this local source/package before deployment; this is not a claim that the live website is fixed.
