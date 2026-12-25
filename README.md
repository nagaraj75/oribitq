# ORBITQ Consolidated Recovery Build

Based on uploaded Archive.zip. Existing homepage markup, agent catalog, navigation, filters, collections, cards and orbital hero artwork are retained. Repair is limited to intro behavior and safety.

## Intro repair
- Intro overlay is removed after 8.6 seconds plus fade.
- Skip Intro button and Escape key skip immediately.
- Sound is user-enabled with Sound On/Off; autoplay restrictions are respected.
- Sound stops on skip or completion.
- Watchdog and hard DOM removal avoid trapping visitors if CSS transitions fail.
- Reduced-motion preference shortens the intro. Homepage remains underneath.

## Deploy
1. Back up current Vercel deployment/source.
2. Extract and deploy the project root containing index.html, styles.css, script.js, and intro-scenes/.
3. Keep all assets at their relative paths; do not upload only index.html.
4. Test skip, automatic completion, filters and all agent links.
5. This source package has not been deployed to your Vercel account.

No agent names, descriptions, URLs, filter logic, homepage sections or layout markup were intentionally changed.
