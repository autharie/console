#!/bin/sh
# Writes the console's runtime configuration from the container's environment.
# Only these variables are substituted: anything else that looks like ${VAR}
# in the template stays as it is.
set -eu

: "${API_URL:?API_URL is required}"
: "${OIDC_ISSUER_URL:?OIDC_ISSUER_URL is required}"
: "${OIDC_CLIENT_ID:?OIDC_CLIENT_ID is required}"

envsubst '${API_URL} ${OIDC_ISSUER_URL} ${OIDC_CLIENT_ID}' \
  < /usr/share/nginx/config.json.template > /tmp/config.json
