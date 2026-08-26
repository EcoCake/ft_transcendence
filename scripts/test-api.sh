
# needs the containers up first: docker compose up --build -d
# mr gepetto testing
# use:
#   ./scripts/test-api.sh                 (goes through caddy at https://localhost/api)
#   BASE_URL=http://localhost:3000/api ./scripts/test-api.sh   (bare backend, no caddy)
#     ^ note: login/me/posts checks that rely on the cookie will fail against plain http,
#       the cookie is secure:true so it only gets sent back over an actual https connection

set -uo pipefail

BASE="${BASE_URL:-https://localhost/api}"
JAR="$(mktemp)"
BODY_FILE="$(mktemp)"
trap 'rm -f "$JAR" "$BODY_FILE"' EXIT

PASS=0
FAIL=0

expect() {
  local label="$1" expected="$2"
  shift 2
  local status
  status=$(curl -sk -o "$BODY_FILE" -w "%{http_code}" "$@")
  if [ "$status" = "$expected" ]; then
    echo "  PASS  $label"
    PASS=$((PASS + 1))
  else
    echo "  FAIL  $label (expected $expected, got $status)"
    echo "        body: $(cat "$BODY_FILE")"
    FAIL=$((FAIL + 1))
  fi
}

# same as expect, but also requires $needle to appear in the response body
expect_contains() {
  local label="$1" expected="$2" needle="$3"
  shift 3
  local status
  status=$(curl -sk -o "$BODY_FILE" -w "%{http_code}" "$@")
  if [ "$status" = "$expected" ] && grep -qF "$needle" "$BODY_FILE"; then
    echo "  PASS  $label"
    PASS=$((PASS + 1))
  else
    echo "  FAIL  $label (status $status, expected $expected, looking for '$needle')"
    echo "        body: $(cat "$BODY_FILE")"
    FAIL=$((FAIL + 1))
  fi
}

# same as expect, but fails if $needle DOES appear (used for the pii leak regression check)
expect_missing() {
  local label="$1" expected="$2" needle="$3"
  shift 3
  local status
  status=$(curl -sk -o "$BODY_FILE" -w "%{http_code}" "$@")
  if [ "$status" = "$expected" ] && ! grep -qF "$needle" "$BODY_FILE"; then
    echo "  PASS  $label"
    PASS=$((PASS + 1))
  else
    echo "  FAIL  $label (status $status, expected $expected, found '$needle' when it shouldn't be there)"
    echo "        body: $(cat "$BODY_FILE")"
    FAIL=$((FAIL + 1))
  fi
}

if ! curl -sk -o /dev/null "$BASE/posts"; then
  echo "cant reach $BASE - is the stack up? try: docker compose up --build -d"
  exit 1
fi

# random suffix so this is safe to run over and over without hitting the unique constraint
SUFFIX=$(date +%s)
USERNAME="apitest_${SUFFIX}"
EMAIL="apitest_${SUFFIX}@example.com"
PASSWORD="password123"

echo "== auth =="
expect "register" 201 -X POST "$BASE/auth/register" -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"

expect "duplicate register rejected" 409 -X POST "$BASE/auth/register" -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"

expect "wrong password rejected" 401 -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"wrongpassword\"}"

expect "login" 201 -c "$JAR" -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"

expect_contains "me returns the logged in user" 200 "\"$USERNAME\"" -b "$JAR" "$BASE/auth/me"
expect "me without a cookie rejected" 401 "$BASE/auth/me"

echo
echo "== posts, logged in =="
expect_contains "create post, author auto-attributed from cookie" 201 "\"$USERNAME\"" \
  -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"automated test post"}'

expect "create post without login rejected" 401 -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"should be rejected"}'

expect "forged authorId in body rejected" 400 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"nice try","authorId":"00000000-0000-0000-0000-000000000000"}'

expect "empty content rejected" 400 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":""}'

expect "whitespace-only content rejected" 400 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"   "}'

expect "more than 5 tags rejected" 400 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"tags","tags":["#a","#b","#c","#d","#e","#f"]}'

expect "photo post missing imageUrl rejected" 400 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"pic","type":"photo"}'

expect "photo post with imageUrl accepted" 201 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"pic","type":"photo","imageUrl":"https://example.com/x.png"}'

expect "link post missing linkUrl rejected" 400 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"link","type":"link"}'

expect "quote post missing quoteAttribution rejected" 400 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"quote","type":"quote"}'

echo
echo "== feed =="
expect "list posts, public, no cookie needed" 200 "$BASE/posts"
expect_missing "feed does not leak author email (pii regression check)" 200 "@example.com" "$BASE/posts"

echo
echo "== logout =="
expect "logout" 201 -b "$JAR" -c "$JAR" -X POST "$BASE/auth/logout"
expect "create post after logout rejected" 401 -b "$JAR" -X POST "$BASE/posts" -H "Content-Type: application/json" \
  -d '{"content":"should be rejected too"}'

echo
echo "================================"
echo "  $PASS passed, $FAIL failed"
echo "================================"
[ "$FAIL" -eq 0 ]
