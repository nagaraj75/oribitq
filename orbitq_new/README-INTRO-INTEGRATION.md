# ORBITQ Intro — Step 1: Scene-by-scene cinematic module

Includes all 13 supplied scene images, a standalone HTML/CSS/JS intro overlay, and an original 9.2-second stereo cinematic ambience/whoosh WAV.

## Scope
Intro only. The homepage source is included as a reference baseline; this overlay module does not redesign the catalog, navigation, filters, cards, hero, or the right-side Agent Universe visualization. This package does not deploy or modify the live Vercel site.

## Sound behavior
Browsers commonly block audio autoplay. The visual intro begins automatically, while a clearly visible **Sound off / Sound on** control lets visitors enable the sound intentionally. Sound is stopped when the intro ends or is skipped.

## Integration
Copy `intro-scenes/` to the site's public root, insert `intro-overlay.html` markup immediately after `<body>`, add `intro-overlay.css` to the stylesheet, and load `intro-overlay.js` after the markup. Validate against the exact current site source before deployment.

## Intro sequence
Scene 01–13 in order, with crossfades, gentle zoom, captions, skip button, progress bar, image preloading, sound control, and reduced-motion fallback.
