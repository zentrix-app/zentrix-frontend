#!/usr/bin/env bash
# Exits 0 when page $1 answers 200, 1 when it keeps failing.
# A Cloudflare challenge says nothing about the app, so it only prints a warning.
set -euo pipefail

url="${1:?usage: smoke_check.sh URL}"
attempts="${SMOKE_ATTEMPTS:-6}"
interval="${SMOKE_INTERVAL_SECONDS:-5}"
# Cloudflare challenges curl's default user agent when it comes from a GitHub runner
user_agent='zentrix-deploy-smoke/1.0 (+https://github.com/zentrix-app/zentrix-frontend)'

headers="$(mktemp)"
trap 'rm -f "$headers"' EXIT

for ((attempt = 1; attempt <= attempts; attempt++)); do
  : >"$headers"
  status="$(curl -sS -A "$user_agent" -D "$headers" -o /dev/null -w '%{http_code}' --max-time 15 "$url")" || true
  echo "Attempt ${attempt}/${attempts}: ${url} returned ${status}"
  [ "$status" = 200 ] && exit 0
  if [ "$attempt" -lt "$attempts" ]; then sleep "$interval"; fi
done

if grep -qi '^cf-mitigated: *challenge' "$headers"; then
  echo "::warning::Cloudflare challenged the smoke check, so ${url} was not verified. Open it by hand."
  exit 0
fi
echo "::error::${url} still returns ${status} after the deployment. Check the site and roll back if needed."
exit 1
