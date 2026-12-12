# Serves the prebuilt static site. Build it first with `npm ci && npm run build`;
# CI does this so it can skip pushing an image when the page has not changed.
# alpine-slim is ~5 MB compressed versus ~20 MB for nginx:alpine.
FROM nginx:alpine-slim

COPY dist/ /usr/share/nginx/html/

EXPOSE 80
