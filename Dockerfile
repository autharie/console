# The site is the same on every architecture, so it is built once, natively.
FROM --platform=$BUILDPLATFORM node:24.12-alpine AS build

WORKDIR /usr/local/src/console

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
# config.json is a template: the container fills it in when it starts (see
# docker/40-console-config.sh), so it leaves the site and is served from /tmp.
RUN pnpm build && mv dist/config.json config.json.template

FROM nginxinc/nginx-unprivileged:1.28-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --chmod=755 docker/40-console-config.sh /docker-entrypoint.d/40-console-config.sh
COPY --from=build /usr/local/src/console/config.json.template /usr/share/nginx/config.json.template
COPY --from=build /usr/local/src/console/dist /usr/share/nginx/html

EXPOSE 8080
