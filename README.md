[https://www.leehosanganson.dev](https://www.leehosanganson.dev)

## How it works

A one-page Astro site. At build time it pulls experience and education from [cv-latex](https://github.com/leehosanganson/cv-latex), recent posts from the Medium RSS feed and `src/data/linkedin.json`, and recent commits from public GitHub repos. GitHub and Medium fail soft (the section is hidden); a CV fetch failure fails the build so the previous image keeps serving. The CV PDF link (`/anson-lee-cv.pdf`) is not built in: nginx fetches it live from cv-latex (`nginx/default.conf.template`), so a CV push shows up within about 5 minutes.

CI (`.github/workflows/build-main.yaml`) builds on every push to `main`, on manual dispatch, and daily. The daily run only pushes a new image when the built page differs from the `site-hash` label on `latest`.

```sh
npm ci && npm run dev               # local dev server
npm run build && docker compose up  # serve the built site on :3000
```
