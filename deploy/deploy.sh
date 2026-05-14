#!/usr/bin/env bash
# Run from project root: src/flying-dachshund-game/
set -euo pipefail
source "$(dirname "$0")/config.env"

PROFILE_ARG=()
[[ -n "$AWS_PROFILE" ]] && PROFILE_ARG=(--profile "$AWS_PROFILE")

if [[ -z "${DISTRIBUTION_ID:-}" ]]; then
  echo "Error: DISTRIBUTION_ID is not set in deploy/config.env" >&2
  exit 1
fi

# index.html: no-cache — must always be fresh so ?v=N version bumps propagate
aws s3 cp index.html "s3://${BUCKET_NAME}/index.html" \
  --cache-control "no-cache" \
  --content-type "text/html" \
  ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"}

# JS source files: immutable, versioned via ?v=N query strings
aws s3 sync src/ "s3://${BUCKET_NAME}/src/" \
  --cache-control "max-age=31536000, immutable" \
  ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"}

# Concept image: 30-day TTL (not versioned)
aws s3 sync concept/ "s3://${BUCKET_NAME}/concept/" \
  --cache-control "max-age=2592000" \
  ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"}

# Invalidate CloudFront — /* counts as 1 path; first 1,000/month are free
aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/*" \
  ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"}

echo "Deployed. Live at: https://$(aws cloudfront get-distribution \
  --id "$DISTRIBUTION_ID" \
  --query 'Distribution.DomainName' \
  --output text \
  ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"})"
