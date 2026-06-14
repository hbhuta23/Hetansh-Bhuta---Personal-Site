# Hetansh Bhuta — Personal Site

A single-page, scroll-driven "drone flight" portfolio. Pure static site — HTML, CSS,
and vanilla JS with a Three.js WebGL background (loaded from a CDN). No build step.

## Structure

```
index.html        # Entry point (served at /)
site.css          # All styles + @font-face declarations
site.js           # Flight engine, scroll choreography, content data, WebGL field
assets/
  photos/         # Gallery + hero images (full-res + -med thumbnails)
  fonts/          # Self-hosted fonts referenced by site.css
vercel.json       # Static hosting config (cache headers, clean URLs)
```

Content (journey stops, projects, gallery) is defined as plain arrays near the top of
`site.js` — edit `STOPS`, `PROJECTS`, and `GALLERY` to update the site.

## Run locally

Any static server works. For example:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy to Vercel

This is a static site, so there's no framework or build command to configure.

**Option A — Vercel CLI (fastest):**

```bash
npm i -g vercel      # once
vercel               # preview deploy; follow the prompts
vercel --prod        # promote to production
```

When asked for settings, accept the defaults: no build command, output directory is
the project root.

**Option B — Git + Vercel dashboard:**

1. Push this folder to a GitHub/GitLab/Bitbucket repo.
2. In the Vercel dashboard: **Add New → Project** and import the repo.
3. Framework Preset: **Other**. Leave Build Command empty and Output Directory as the
   root. Deploy.

## Notes

- The hero/contact social links in `index.html` currently point to generic
  `https://github.com/` and `https://www.linkedin.com/` — update them to your profiles.
- `vercel.json` sets long cache lifetimes for `assets/*` (immutable) and a short cache
  for `site.css` / `site.js`.
- `.vercelignore` keeps design-tool scaffolding and the large raw `uploads/` out of the
  deployment.
