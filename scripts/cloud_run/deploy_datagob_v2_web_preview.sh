#!/usr/bin/env bash
set -euo pipefail
PROJECT="${PROJECT:-proyectopersonal-480420}"
REGION="${REGION:-us-central1}"
AR_REPOSITORY="${AR_REPOSITORY:-atlas-datagob}"
STABLE_WEB="atlas-datagob-web"
PREVIEW_WEB="atlas-datagob-web-v2-preview"
[[ "$(git branch --show-current)" == "feat/datagob-v2-frontend" ]] || { echo "Wrong branch"; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "Working tree must be clean"; exit 1; }
cd "$(git rev-parse --show-toplevel)"
for cmd in gcloud jq git; do command -v "$cmd" >/dev/null; done
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
snapshot() { gcloud run services describe "$1" --project "$PROJECT" --region "$REGION" --format=json; }
snapshot "$STABLE_WEB" > "$tmp/stable.json"
API_URL="$(jq -er '.spec.template.spec.containers[0].env[] | select(.name=="ATLAS_INTERNAL_API_BASE") | .value | select(startswith("https://"))' "$tmp/stable.json")"
# Resolve the exact existing backend, never deploy or change it.
gcloud run services list --project "$PROJECT" --region "$REGION" --format=json > "$tmp/services.json"
API_SERVICE="$(jq -er --arg url "${API_URL%/}" '.[] | select(.status.url==$url) | .metadata.name' "$tmp/services.json")"
[[ "$API_SERVICE" != "$STABLE_WEB" && "$API_SERVICE" != "$PREVIEW_WEB" ]]
snapshot "$API_SERVICE" > "$tmp/api-before.json"
# New private preview defaults to viewer; updates preserve the existing preview identity. No public access or new IAM grants.
# Existing backend must enforce role authorization; do not use for write tests.
jq -n --arg api "$API_URL" '{"ATLAS_INTERNAL_API_BASE":$api,"ATLAS_WEB_IDENTITY_MODE":"static","ATLAS_WEB_DEMO_USER":"datagob-v2-preview@atlas.local","ATLAS_WEB_DEMO_ROLES":"viewer"}' > "$tmp/env.json"
SA="$(jq -er '.spec.template.spec.serviceAccountName | select(length>0)' "$tmp/stable.json")"
if jq -e --arg name "$PREVIEW_WEB" 'any(.[]; .metadata.name==$name)' "$tmp/services.json" >/dev/null; then
  [[ "${UPDATE_PREVIEW:-false}" == "true" ]] || { echo "Preview exists. Set UPDATE_PREVIEW=true to update only V2."; exit 1; }
  gcloud run services get-iam-policy "$PREVIEW_WEB" --project "$PROJECT" --region "$REGION" --format=json | jq -e '[.bindings[]?.members[]?] | all(. != "allUsers" and . != "allAuthenticatedUsers")' >/dev/null
  snapshot "$PREVIEW_WEB" > "$tmp/preview-before.json"
  jq -e '(.metadata.annotations["run.googleapis.com/invoker-iam-disabled"] // "false") != "true"' "$tmp/preview-before.json" >/dev/null
  # Preserve the existing preview identity exactly; never copy roles from V1.
  jq -e '
    [.spec.template.spec.containers[0].env[]? | select(.name == "ATLAS_WEB_IDENTITY_MODE" or .name == "ATLAS_WEB_DEMO_USER" or .name == "ATLAS_WEB_DEMO_ROLES")]
    | if length == 3 and all(.[]; (.value | type) == "string" and (.value | length) > 0)
      then map({key:.name,value:.value}) | from_entries
      else error("Preview identity incomplete or secret-backed; manual review required")
      end
    | if .ATLAS_WEB_IDENTITY_MODE == "static" then . else error("Non-static preview requires manual review") end
  ' "$tmp/preview-before.json" > "$tmp/identity.json"
  jq -s '.[0] + .[1]' "$tmp/env.json" "$tmp/identity.json" > "$tmp/env-next.json"
  mv "$tmp/env-next.json" "$tmp/env.json"
  SA="$(jq -er '.spec.template.spec.serviceAccountName | select(length>0)' "$tmp/preview-before.json")"
fi
# Retain existing governance-admin endpoint if configured, without changing the service.
GOV_URL="$(jq -r '.spec.template.spec.containers[0].env[]? | select(.name=="ATLAS_INTERNAL_GOVERNANCE_ADMIN_BASE") | .value // empty' "$tmp/stable.json")"
if [[ -n "$GOV_URL" ]]; then
  jq --arg gov "$GOV_URL" '. + {ATLAS_INTERNAL_GOVERNANCE_ADMIN_BASE:$gov}' "$tmp/env.json" > "$tmp/env-next.json"
  mv "$tmp/env-next.json" "$tmp/env.json"
fi
SHA="$(git rev-parse HEAD)"
IMAGE="${REGION}-docker.pkg.dev/${PROJECT}/${AR_REPOSITORY}/atlas-datagob-web:v2-preview-${SHA:0:12}"
gcloud builds submit apps/web --project "$PROJECT" --tag "$IMAGE"
gcloud run deploy "$PREVIEW_WEB" --project "$PROJECT" --region "$REGION" --image "$IMAGE" --service-account "$SA" --no-allow-unauthenticated --env-vars-file "$tmp/env.json"
snapshot "$PREVIEW_WEB" > "$tmp/preview-after.json"
jq -e --slurpfile expected "$tmp/env.json" '
  (.metadata.annotations["run.googleapis.com/invoker-iam-disabled"] // "false") != "true" and
  ([.spec.template.spec.containers[0].env[]? | select(.name == "ATLAS_WEB_IDENTITY_MODE" or .name == "ATLAS_WEB_DEMO_USER" or .name == "ATLAS_WEB_DEMO_ROLES") | {key:.name,value:.value}] | from_entries) ==
  ($expected[0] | with_entries(select(.key == "ATLAS_WEB_IDENTITY_MODE" or .key == "ATLAS_WEB_DEMO_USER" or .key == "ATLAS_WEB_DEMO_ROLES")))
' "$tmp/preview-after.json" >/dev/null
snapshot "$STABLE_WEB" > "$tmp/stable-after.json"
snapshot "$API_SERVICE" > "$tmp/api-after.json"
for svc in stable api; do
  before="$tmp/$svc.json"; [[ "$svc" != api ]] || before="$tmp/api-before.json"
  diff -u <(jq -S '{spec,status:{url:.status.url,revision:.status.latestReadyRevisionName,traffic:.status.traffic}}' "$before") <(jq -S '{spec,status:{url:.status.url,revision:.status.latestReadyRevisionName,traffic:.status.traffic}}' "$tmp/$svc-after.json")
done
gcloud run services describe "$PREVIEW_WEB" --project "$PROJECT" --region "$REGION" --format='value(status.url)'
echo "Preview deployed; stable web and API configurations unchanged. Validate authenticated access and read-only API calls separately."
