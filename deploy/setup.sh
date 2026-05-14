#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/config.env"

# Build --profile arg array; empty when AWS_PROFILE unset so CLI uses default credential chain
# ${arr[@]+"${arr[@]}"} is the bash 3.x safe idiom for expanding an empty array with set -u
PROFILE_ARG=()
[[ -n "$AWS_PROFILE" ]] && PROFILE_ARG=(--profile "$AWS_PROFILE")

# 1. Create bucket (LocationConstraint required for all regions except us-east-1)
aws s3api create-bucket \
  --bucket "$BUCKET_NAME" \
  --region "$AWS_REGION" \
  --create-bucket-configuration LocationConstraint="$AWS_REGION" \
  ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"}

# 2. Block all public access
aws s3api put-public-access-block \
  --bucket "$BUCKET_NAME" \
  --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true" \
  ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"}

# 3. Get AWS account ID (needed for bucket policy ARN)
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"})

# 4. Create OAC
OAC_ID=$(aws cloudfront create-origin-access-control \
  --origin-access-control-config '{
    "Name": "flying-dachshund-oac",
    "Description": "",
    "SigningProtocol": "sigv4",
    "SigningBehavior": "always",
    "OriginAccessControlOriginType": "s3"
  }' \
  --query 'OriginAccessControl.Id' --output text ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"})

# 5. Create CloudFront distribution
#    - Origin domain: S3 REST endpoint (not website endpoint)
#    - DefaultRootObject: "index.html" — required, otherwise / returns 403
#    - Two cache behaviors: /index.html (TTL=0) and /* default (TTL=1yr)
#    - ForwardedValues QueryString: true so ?v=N is part of cache key
#    - PriceClass_100: US/EU/Israel edges — cheapest tier
DIST_OUTPUT=$(aws cloudfront create-distribution \
  --distribution-config "$(cat <<EOF
{
  "CallerReference": "flying-dachshund-$(date +%s)",
  "Origins": {
    "Quantity": 1,
    "Items": [{
      "Id": "s3-origin",
      "DomainName": "${BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com",
      "S3OriginConfig": {"OriginAccessIdentity": ""},
      "OriginAccessControlId": "${OAC_ID}"
    }]
  },
  "DefaultRootObject": "index.html",
  "DefaultCacheBehavior": {
    "TargetOriginId": "s3-origin",
    "ViewerProtocolPolicy": "redirect-to-https",
    "ForwardedValues": {
      "QueryString": true,
      "Cookies": {"Forward": "none"},
      "Headers": {"Quantity": 0}
    },
    "MinTTL": 0,
    "DefaultTTL": 31536000,
    "MaxTTL": 31536000,
    "Compress": true,
    "AllowedMethods": {"Quantity": 2, "Items": ["GET", "HEAD"], "CachedMethods": {"Quantity": 2, "Items": ["GET", "HEAD"]}}
  },
  "CacheBehaviors": {
    "Quantity": 1,
    "Items": [{
      "PathPattern": "/index.html",
      "TargetOriginId": "s3-origin",
      "ViewerProtocolPolicy": "redirect-to-https",
      "ForwardedValues": {
        "QueryString": false,
        "Cookies": {"Forward": "none"},
        "Headers": {"Quantity": 0}
      },
      "MinTTL": 0,
      "DefaultTTL": 0,
      "MaxTTL": 0,
      "Compress": true,
      "AllowedMethods": {"Quantity": 2, "Items": ["GET", "HEAD"], "CachedMethods": {"Quantity": 2, "Items": ["GET", "HEAD"]}}
    }]
  },
  "Comment": "Flying Dachshund Game",
  "Enabled": true,
  "PriceClass": "PriceClass_100"
}
EOF
)" ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"})

DISTRIBUTION_ID=$(echo "$DIST_OUTPUT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['Distribution']['Id'])")
CF_DOMAIN=$(echo "$DIST_OUTPUT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['Distribution']['DomainName'])")

# 6. Attach bucket policy — must come AFTER distribution creation (policy references distribution ARN)
aws s3api put-bucket-policy \
  --bucket "$BUCKET_NAME" \
  --policy "$(cat <<EOF
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "AllowCloudFrontOAC",
    "Effect": "Allow",
    "Principal": {"Service": "cloudfront.amazonaws.com"},
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::${BUCKET_NAME}/*",
    "Condition": {
      "StringEquals": {
        "AWS:SourceArn": "arn:aws:cloudfront::${ACCOUNT_ID}:distribution/${DISTRIBUTION_ID}"
      }
    }
  }]
}
EOF
)" ${PROFILE_ARG[@]+"${PROFILE_ARG[@]}"}

echo ""
echo "Setup complete."
echo "Distribution ID: $DISTRIBUTION_ID"
echo "CloudFront URL:  https://$CF_DOMAIN"
echo ""
echo "Next: update DISTRIBUTION_ID in deploy/config.env, then wait 10-20 min for"
echo "      CloudFront to reach Deployed state before running deploy.sh."
