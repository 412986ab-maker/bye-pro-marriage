#!/usr/bin/env bash
set -Eeuo pipefail

required_commands=(curl jq supabase)
for command_name in "${required_commands[@]}"; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "Missing required command: $command_name" >&2
    exit 1
  fi
done

status_output="$(supabase status -o env || true)"
if [[ -z "$status_output" ]]; then
  echo "Supabase CLI did not return local environment values." >&2
  supabase status -o env >&2 || true
  exit 1
fi
read_env_value() {
  local key="$1"
  printf '%s\n' "$status_output" |
    awk -F= -v target="$key" '$1 == target { sub(/^[^=]*=/, ""); gsub(/^"|"$/, ""); print; exit }'
}

API_URL="$(read_env_value API_URL)"
ANON_KEY="$(read_env_value ANON_KEY)"
PUBLISHABLE_KEY="$(read_env_value PUBLISHABLE_KEY)"
SERVICE_ROLE_KEY="$(read_env_value SERVICE_ROLE_KEY)"

# Supabase CLI 2.x may expose only the legacy ANON_KEY. The current server
# SDK consumes that same local public key via SUPABASE_PUBLISHABLE_KEY.
if [[ -z "$PUBLISHABLE_KEY" ]]; then
  PUBLISHABLE_KEY="$ANON_KEY"
fi

: "${API_URL:?Supabase local API_URL is missing}"
: "${ANON_KEY:?Supabase local ANON_KEY is missing}"
: "${PUBLISHABLE_KEY:?Supabase local publishable key is missing}"
: "${SERVICE_ROLE_KEY:?Supabase local SERVICE_ROLE_KEY is missing}"

temporary_directory="$(mktemp -d)"
functions_pid=""

# Keep integration failures actionable without tracing commands or leaking tokens.
report_integration_failure() {
  local exit_code="$?"
  local failed_line="$1"
  printf 'API integration failed at script line %s (exit %s).\n' "$failed_line" "$exit_code" >&2
  return "$exit_code"
}
trap 'report_integration_failure "$LINENO"' ERR

cleanup() {
  if [[ -n "$functions_pid" ]]; then
    kill "$functions_pid" >/dev/null 2>&1 || true
    wait "$functions_pid" >/dev/null 2>&1 || true
  fi
  rm -rf "$temporary_directory"
}
trap cleanup EXIT

cat > "$temporary_directory/functions.env" <<ENV
APP_ALLOWED_ORIGINS=http://localhost:3000
SUPABASE_URL=$API_URL
SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY
ENV

test_suffix="$(date +%s)-$RANDOM"
test_email="api-v1-$test_suffix@example.invalid"
test_password="Local-Test-$test_suffix-Aa9!"

# Create an email-confirmed local test user with a self-declared nationality.
# Auth metadata is the source for this self-declared value; it is not copied to profile country_code.
test_nationality_code="LY"
admin_response="$(
  curl --silent --show-error --fail-with-body \
    -X POST "$API_URL/auth/v1/admin/users" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg email "$test_email" --arg password "$test_password" --arg nationality "$test_nationality_code" \
      '{email:$email,password:$password,email_confirm:true,user_metadata:{nationality_country_code:$nationality}}')"
)"
test_user_id="$(printf '%s' "$admin_response" | jq -r '.id // empty')"
: "${test_user_id:?Local Auth did not create the API test user}"
auth_nationality_code="$(printf '%s' "$admin_response" | jq -r '.user_metadata.nationality_country_code // empty')"
test "$auth_nationality_code" = "$test_nationality_code"

# Obtain an ordinary user session. Function calls below never use the admin key.
login_response="$(
  curl --silent --show-error --fail-with-body \
    -X POST "$API_URL/auth/v1/token?grant_type=password" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg email "$test_email" --arg password "$test_password" \
      '{email:$email,password:$password}')"
)"
access_token="$(printf '%s' "$login_response" | jq -r '.access_token // empty')"
: "${access_token:?Local Auth did not return a user access token}"

nationality_update_response="$(
  curl --silent --show-error --fail-with-body \
    -X PUT "$API_URL/auth/v1/user" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data '{"data":{"nationality_country_code":"JO"}}'
)"
test "$(printf '%s' "$nationality_update_response" | jq -r '.user_metadata.nationality_country_code // empty')" = "JO"

profile_country_response="$(
  curl --silent --show-error --fail-with-body \
    "$API_URL/rest/v1/user_profiles?select=country_code&account_id=eq.$test_user_id" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY"
)"
printf '%s' "$profile_country_response" | jq -e 'length == 1 and .[0].country_code == null' >/dev/null

supabase functions serve api-v1 --env-file "$temporary_directory/functions.env" \
  >"$temporary_directory/functions.log" 2>&1 &
functions_pid=$!

headers_file="$temporary_directory/response.headers"
body_file="$temporary_directory/response.json"
base_url="$API_URL/functions/v1/api-v1"

http_status="000"
for attempt in $(seq 1 40); do
  http_status="$(
    curl --silent --show-error --max-time 3 \
      -o "$body_file" -D "$headers_file" -w '%{http_code}' \
      "$base_url/me" \
      -H "apikey: $PUBLISHABLE_KEY" \
      -H "Authorization: Bearer $access_token" \
      2>/dev/null || true
  )"
  if [[ "$http_status" == "200" ]]; then
    break
  fi
  sleep 1
done

if [[ "$http_status" != "200" ]]; then
  echo "GET /me expected 200, received $http_status" >&2
  cat "$temporary_directory/functions.log" >&2 || true
  cat "$body_file" >&2 || true
  exit 1
fi

jq -e '.data.account.status == "active"' "$body_file" >/dev/null
member_code="$(jq -er '.data.membership_code | strings | select(test("^MRG-[0-9]{4}-[0-9]{4}$"))' "$body_file")"
test -n "$member_code"

code_status="$(
  curl --silent --show-error \
    -o "$body_file" -D "$headers_file" -w '%{http_code}' \
    "$base_url/me/membership-code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$code_status" = "200"
returned_code="$(jq -er '.data.membership_code' "$body_file")"
test "$returned_code" = "$member_code"

# The profile API is owner-scoped, private by default, and accepts only its field allowlist.
profile_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$profile_status" = "200"
jq -e '.data.profile.profile_status == "draft" and (.data.profile | has("country_code") | not) and (.data.profile | has("city_name") | not) and (.data.profile | has("visibility") | not)' "$body_file" >/dev/null

update_status="$(
  curl --silent --show-error \
    -X PUT -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data '{"display_name":"Member Test"}'
)"
test "$update_status" = "200"
jq -e '.data.profile.display_name == "Member Test" and .data.profile.profile_status == "draft" and (.data.profile | has("country_code") | not) and (.data.profile | has("city_name") | not) and (.data.profile | has("visibility") | not)' "$body_file" >/dev/null

invalid_profile_status="$(
  curl --silent --show-error \
    -X PUT -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data '{"profile_status":"published"}'
)"
test "$invalid_profile_status" = "400"
jq -e '.error.code == "INVALID_PROFILE_FIELDS" and (has("data") | not)' "$body_file" >/dev/null

# Free-form geography and a global visibility switch are rejected.
for legacy_payload in '{"country_code":"LY"}' '{"city_name":"Tripoli"}' '{"visibility":"members"}'; do
  legacy_status="$(
    curl --silent --show-error \
      -X PUT -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
      -H "apikey: $PUBLISHABLE_KEY" \
      -H "Authorization: Bearer $access_token" \
      -H "Content-Type: application/json" \
      --data "$legacy_payload"
  )"
  test "$legacy_status" = "400"
  jq -e '.error.code == "INVALID_PROFILE_FIELDS" and (has("data") | not)' "$body_file" >/dev/null
done

# A second authenticated member must not read or update the first member's row,
# even when calling PostgREST directly instead of the application API.
second_email="api-v1-second-$test_suffix@example.invalid"
second_admin_response="$(
  curl --silent --show-error --fail-with-body \
    -X POST "$API_URL/auth/v1/admin/users" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg email "$second_email" --arg password "$test_password" \
      '{email:$email,password:$password,email_confirm:true}')"
)"
second_user_id="$(printf '%s' "$second_admin_response" | jq -r '.id // empty')"
: "${second_user_id:?Local Auth did not create the second API test user}"

second_login_response="$(
  curl --silent --show-error --fail-with-body \
    -X POST "$API_URL/auth/v1/token?grant_type=password" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg email "$second_email" --arg p "$test_password" \
      '{email:$email,password:$p}')"
)"
second_access_token="$(printf '%s' "$second_login_response" | jq -r '.access_token // empty')"
: "${second_access_token:?Local Auth did not return the second user access token}"

second_code_response="$(
  curl --silent --show-error --fail-with-body \
    "$base_url/me/membership-code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $second_access_token"
)"
second_member_code="$(printf '%s' "$second_code_response" | jq -er '.data.membership_code')"
cross_read_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' \
    "$API_URL/rest/v1/user_profiles?select=account_id&account_id=eq.$test_user_id" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $second_access_token"
)"
test "$cross_read_status" = "200"
jq -e 'length == 0' "$body_file" >/dev/null

cross_update_status="$(
  curl --silent --show-error \
    -X PATCH -o "$body_file" -w '%{http_code}' \
    "$API_URL/rest/v1/user_profiles?account_id=eq.$test_user_id" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $second_access_token" \
    -H "Content-Type: application/json" \
    -H "Prefer: return=representation" \
    --data '{"display_name":"Cross-account attack"}'
)"
test "$cross_update_status" = "200"
jq -e 'length == 0' "$body_file" >/dev/null

owner_profile_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$owner_profile_status" = "200"
jq -e '.data.profile.display_name == "Member Test"' "$body_file" >/dev/null

# Member blocks are owner-scoped: each member can view/remove only their own outgoing block.
block_create_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg target "$second_user_id" '{target_account_id:$target}')"
)"
test "$block_create_status" = "200"
jq -e '.data.blocked_by_you == true and .data.changed == true' "$body_file" >/dev/null

duplicate_block_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg target "$second_user_id" '{target_account_id:$target}')"
)"
test "$duplicate_block_status" = "200"
jq -e '.data.blocked_by_you == true and .data.changed == false' "$body_file" >/dev/null

own_blocks_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$own_blocks_status" = "200"
jq -e --arg code "$second_member_code" '.data.blocks | length == 1 and .[0].target_membership_code == $code' "$body_file" >/dev/null

other_blocks_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $second_access_token"
)"
test "$other_blocks_status" = "200"
jq -e '.data.blocks | length == 0' "$body_file" >/dev/null

reverse_block_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $second_access_token" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg target "$test_user_id" '{target_account_id:$target}')"
)"
test "$reverse_block_status" = "200"
jq -e '.data.blocked_by_you == true and .data.changed == true' "$body_file" >/dev/null

unblock_own_status="$(
  curl --silent --show-error \
    -X DELETE -o "$body_file" -w '%{http_code}' "$base_url/me/blocks/$second_member_code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$unblock_own_status" = "200"
jq -e '.data.blocked_by_you == false and .data.changed == true' "$body_file" >/dev/null

# A member cannot remove the other member's block by guessing the same target.
unauthorized_unblock_status="$(
  curl --silent --show-error \
    -X DELETE -o "$body_file" -w '%{http_code}' "$base_url/me/blocks/$second_member_code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$unauthorized_unblock_status" = "200"
jq -e '.data.blocked_by_you == false and .data.changed == false' "$body_file" >/dev/null

reverse_block_still_exists="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $second_access_token"
)"
test "$reverse_block_still_exists" = "200"
jq -e --arg code "$member_code" '.data.blocks | length == 1 and .[0].target_membership_code == $code' "$body_file" >/dev/null

reverse_unblock_status="$(
  curl --silent --show-error \
    -X DELETE -o "$body_file" -w '%{http_code}' "$base_url/me/blocks/$member_code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $second_access_token"
)"
test "$reverse_unblock_status" = "200"
jq -e '.data.blocked_by_you == false and .data.changed == true' "$body_file" >/dev/null

self_block_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg target "$test_user_id" '{target_account_id:$target}')"
)"
test "$self_block_status" = "400"
jq -e '.error.code == "INVALID_TARGET_ACCOUNT"' "$body_file" >/dev/null

invalid_block_target_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data '{"target_account_id":"not-a-uuid"}'
)"
test "$invalid_block_target_status" = "400"
jq -e '.error.code == "INVALID_TARGET_ACCOUNT"' "$body_file" >/dev/null

# Account status is changed only with the local service-role key. The API itself
# still receives the ordinary member bearer token and must enforce the gate.
set_account_status() {
  local next_status="$1"
  curl --silent --show-error --fail-with-body \
    -X PATCH "$API_URL/rest/v1/user_accounts?id=eq.$test_user_id" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" \
    -H "Prefer: return=minimal" \
    --data "$(jq -n --arg status "$next_status" '{account_status:$status}')" >/dev/null
}

set_account_status restricted
# Restriction does not remove the member's ability to protect themselves by blocking.
restricted_block_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg target "$second_user_id" '{target_account_id:$target}')"
)"
test "$restricted_block_status" = "200"
jq -e '.data.blocked_by_you == true and .data.changed == true' "$body_file" >/dev/null
restricted_unblock_status="$(
  curl --silent --show-error \
    -X DELETE -o "$body_file" -w '%{http_code}' "$base_url/me/blocks/$second_member_code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$restricted_unblock_status" = "200"
jq -e '.data.blocked_by_you == false and .data.changed == true' "$body_file" >/dev/null

restricted_read_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$restricted_read_status" = "200"
restricted_code_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/membership-code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$restricted_code_status" = "200"
jq -e --arg code "$member_code" '.data.membership_code == $code' "$body_file" >/dev/null

restricted_write_status="$(
  curl --silent --show-error \
    -X PUT -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data '{"display_name":"Must Not Change"}'
)"
test "$restricted_write_status" = "403"
jq -e '.error.code == "PROFILE_UPDATE_NOT_ALLOWED"' "$body_file" >/dev/null

set_account_status suspended
suspended_read_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$suspended_read_status" = "200"
suspended_code_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/membership-code" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$suspended_code_status" = "200"
jq -e --arg code "$member_code" '.data.membership_code == $code' "$body_file" >/dev/null

suspended_write_status="$(
  curl --silent --show-error \
    -X PUT -o "$body_file" -w '%{http_code}' "$base_url/me/profile" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data '{"display_name":"Must Still Not Change"}'
)"
test "$suspended_write_status" = "403"
jq -e '.error.code == "PROFILE_UPDATE_NOT_ALLOWED"' "$body_file" >/dev/null

set_account_status closed
closed_read_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$closed_read_status" = "403"
jq -e '.error.code == "ACCOUNT_ACCESS_DISABLED"' "$body_file" >/dev/null

# A closed account must not retain even its own block-management endpoint.
closed_blocks_read_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$closed_blocks_read_status" = "403"
jq -e '.error.code == "ACCOUNT_ACCESS_DISABLED"' "$body_file" >/dev/null

closed_blocks_create_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me/blocks" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    --data "$(jq -n --arg target "$second_user_id" '{target_account_id:$target}')"
)"
test "$closed_blocks_create_status" = "403"
jq -e '.error.code == "ACCOUNT_ACCESS_DISABLED"' "$body_file" >/dev/null

set_account_status active

method_status="$(
  curl --silent --show-error \
    -X POST -o "$body_file" -w '%{http_code}' "$base_url/me" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$method_status" = "405"

missing_token_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me" \
    -H "apikey: $PUBLISHABLE_KEY"
)"
test "$missing_token_status" = "401"

invalid_token_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/me" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer invalid-test-token"
)"
test "$invalid_token_status" = "401"

unknown_status="$(
  curl --silent --show-error \
    -o "$body_file" -w '%{http_code}' "$base_url/owner/console" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token"
)"
test "$unknown_status" = "404"

cors_status="$(
  curl --silent --show-error \
    -X GET -o "$body_file" -D "$headers_file" -w '%{http_code}' \
    "$base_url/me" \
    -H "apikey: $PUBLISHABLE_KEY" \
    -H "Authorization: Bearer $access_token" \
    -H "Origin: https://untrusted.example"
)"
if [[ "$cors_status" != "403" ]]; then
  echo "Rejected CORS origin expected HTTP 403, received $cors_status" >&2
  cat "$headers_file" >&2 || true
  cat "$body_file" >&2 || true
  exit 1
fi
jq -e '.error.code == "ORIGIN_NOT_ALLOWED" and (has("data") | not)' "$body_file" >/dev/null

echo "API integration passed: authenticated account/profile operations, field allowlist, owner-scoped block/create/remove/list, duplicate and invalid block handling, restricted-account block protection, closed-account block denial, token rejection, method handling and CORS."
