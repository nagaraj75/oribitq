# ORBITQ — The Agent Universe

A responsive, static homepage showcase for independently built AI agent products.

## Run locally

Open `index.html` in a browser. No build step, backend, API key, or package install is required.

## Deploy to GitHub Pages

1. Create a GitHub repository (for example `orbitq-agent-universe`).
2. Upload `index.html`, `styles.css`, and `script.js` to the repository root.
3. In **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
4. GitHub Pages will provide a public URL after deployment.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import the repository in Vercel.
3. Select **Other** as the framework preset; leave build command and output directory blank/default for static files.
4. Deploy. You can add a custom domain from Vercel project settings.

## Update an agent

Edit the `agents` array in `script.js`. Each record contains the display name, destination URL, collection, tags, capability domains, icon, accent color, and short description. The page filters the catalog in the browser.

## Notes

- All agent launch links open in a new tab.
- This is a static showcase; it does not embed or authenticate into the individual agent apps.
- Google Fonts is used for typography; system fonts remain as fallback if unavailable.
- ORBITQ is a working brand concept. Check trademark and domain availability before commercial use.
