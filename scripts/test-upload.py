#!/usr/bin/env python3
"""Test the /api/upload endpoint for profile photo upload."""
import json
import urllib.request
import http.cookiejar
import sys
import os

BASE = "http://localhost:3000"

# Login as admin
print("=== 1. Login as admin ===")
cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

login_data = json.dumps({
    "email": "admin@kaliachakmission.edu.in",
    "password": "admin123"
}).encode()
req = urllib.request.Request(f"{BASE}/api/auth", data=login_data,
    headers={"Content-Type": "application/json"})
resp = opener.open(req, timeout=15)
print(f"Login: {resp.status}")

# Find a test image to upload
test_photo = "/home/z/my-project/uploads/face-profiles/cmsqjlum7007btwfu9rwirc1d-1787422320473.jpg"
if not os.path.exists(test_photo):
    print(f"ERROR: Test photo not found: {test_photo}")
    sys.exit(1)

print(f"\n=== 2. Upload photo as profile avatar ===")
print(f"Source: {test_photo}")
print(f"Size: {os.path.getsize(test_photo)} bytes")

# Build multipart/form-data manually
import mimetypes
import uuid

boundary = uuid.uuid4().hex
filename = os.path.basename(test_photo)
with open(test_photo, "rb") as f:
    file_data = f.read()

body = b"".join([
    f"--{boundary}\r\n".encode(),
    f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'.encode(),
    f"Content-Type: image/jpeg\r\n\r\n".encode(),
    file_data,
    b"\r\n",
    f"--{boundary}\r\n".encode(),
    f'Content-Disposition: form-data; name="bucket"\r\n\r\n'.encode(),
    b"avatars\r\n",
    f"--{boundary}--\r\n".encode(),
])

req = urllib.request.Request(
    f"{BASE}/api/upload",
    data=body,
    headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
    method="POST",
)

try:
    resp = opener.open(req, timeout=30)
    result = json.loads(resp.read().decode())
    print(f"\n✅ Upload successful!")
    print(json.dumps(result, indent=2))

    url = result.get("url")
    if url:
        print(f"\n=== 3. Verify the uploaded file is accessible ===")
        resp2 = opener.open(f"{BASE}{url}", timeout=10)
        body2 = resp2.read()
        print(f"GET {url}: HTTP {resp2.status}, Content-Type: {resp2.headers.get('Content-Type')}, Size: {len(body2)} bytes")

        print(f"\n=== 4. Update profile with new photo ===")
        update_data = json.dumps({"photo": url}).encode()
        req3 = urllib.request.Request(f"{BASE}/api/profile", data=update_data,
            headers={"Content-Type": "application/json"}, method="PATCH")
        resp3 = opener.open(req3, timeout=15)
        result3 = json.loads(resp3.read().decode())
        print(f"Profile updated: {resp3.status}")
        print(json.dumps(result3, indent=2)[:300])

        print(f"\n=== 5. Verify /api/auth/me returns new photo ===")
        resp4 = opener.open(f"{BASE}/api/auth/me", timeout=15)
        me = json.loads(resp4.read().decode())
        print(f"user.photo = {me.get('user', {}).get('photo')}")

except urllib.error.HTTPError as e:
    print(f"\n❌ Upload failed: HTTP {e.code}")
    print(f"Body: {e.read().decode()[:500]}")
except Exception as e:
    print(f"\n❌ Error: {e}")
