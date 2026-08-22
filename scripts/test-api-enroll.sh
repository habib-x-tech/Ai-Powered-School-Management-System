#!/bin/bash
BASE=http://localhost:3000

echo "=== 1. Login as admin ==="
curl -s -c /tmp/cookies.txt -X POST $BASE/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@kaliachakmission.edu.in","password":"admin123"}' | head -c 200
echo ""

echo ""
echo "=== 2. Get first student ID ==="
STUDENT_ID=$(curl -s -b /tmp/cookies.txt "$BASE/api/students?search=" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    items = d.get('items', d if isinstance(d, list) else [])
    if items:
        print(items[0]['id'])
except Exception as e:
    print('ERR:'+str(e), file=sys.stderr)
" 2>/dev/null)
echo "Student ID: $STUDENT_ID"

if [ -z "$STUDENT_ID" ]; then
  echo "Trying alternate endpoint..."
  STUDENT_ID=$(curl -s -b /tmp/cookies.txt "$BASE/api/admin/students" | python3 -c "
import sys, json
d = json.load(sys.stdin)
items = d.get('items', d if isinstance(d, list) else [])
print(items[0]['id'] if items else '')
" 2>/dev/null)
  echo "Student ID (admin): $STUDENT_ID"
fi

if [ -z "$STUDENT_ID" ]; then
  echo "ERROR: Could not find student ID"
  exit 1
fi

echo ""
echo "=== 3. Get existing face profile count ==="
curl -s -b /tmp/cookies.txt "$BASE/api/face?studentId=$STUDENT_ID" | python3 -m json.tool 2>/dev/null | head -20

echo ""
echo "=== 4. Enroll face via API (using real photo) ==="
PHOTO=/home/z/my-project/uploads/face-profiles/cmsqjlum7007btwfu9rwirc1d-1787422320473.jpg
B64=$(base64 -w 0 "$PHOTO")
DATA_URL="data:image/jpeg;base64,$B64"

# Use python to make the request with proper JSON
python3 << PYEOF
import json, urllib.request

data = json.dumps({
    "action": "enroll",
    "studentId": "$STUDENT_ID",
    "imageData": "data:image/jpeg;base64,$B64"
}).encode()

req = urllib.request.Request(
    "$BASE/api/face",
    data=data,
    headers={"Content-Type": "application/json"},
    method="POST"
)

# Add cookie
import http.cookiejar
cj = http.cookiejar.MozillaCookieJar("/tmp/cookies.txt")
cj.load(ignore_discard=True, ignore_expires=True)
for c in cj:
    req.add_header("Cookie", f"{c.name}={c.value}")

try:
    resp = urllib.request.urlopen(req, timeout=60)
    print("Status:", resp.status)
    body = resp.read().decode()
    print("Response:", body[:500])
except Exception as e:
    print("Error:", e)
    if hasattr(e, 'read'):
        print("Body:", e.read().decode()[:500])
PYEOF

echo ""
echo "=== 5. Check face profiles after enrollment ==="
curl -s -b /tmp/cookies.txt "$BASE/api/face?studentId=$STUDENT_ID" | python3 -m json.tool 2>/dev/null | head -30
