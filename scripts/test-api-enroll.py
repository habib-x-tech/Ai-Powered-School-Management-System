#!/usr/bin/env python3
"""Test the face enrollment API end-to-end."""
import json
import urllib.request
import http.cookiejar
import base64
import sys

BASE = "http://localhost:3000"

# 1. Login
print("=== 1. Login as admin ===")
cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

login_data = json.dumps({
    "email": "admin@kaliachakmission.edu.in",
    "password": "admin123"
}).encode()

req = urllib.request.Request(f"{BASE}/api/auth", data=login_data,
    headers={"Content-Type": "application/json"})
try:
    resp = opener.open(req, timeout=15)
    body = resp.read().decode()
    print(f"Status: {resp.status}")
    print(f"Response: {body[:200]}")
except Exception as e:
    print(f"Login failed: {e}")
    if hasattr(e, 'read'):
        print(f"Body: {e.read().decode()[:300]}")
    sys.exit(1)

# 2. Get a student
print("\n=== 2. Get a student ID ===")
for endpoint in ["/api/students", "/api/admin/students"]:
    try:
        resp = opener.open(f"{BASE}{endpoint}", timeout=15)
        data = json.loads(resp.read().decode())
        items = data.get("items", data if isinstance(data, list) else [])
        if items:
            student_id = items[0]["id"]
            student_name = items[0].get("name", items[0].get("profile", {}).get("name", "?"))
            print(f"Found student: {student_name} ({student_id}) via {endpoint}")
            break
    except Exception as e:
        print(f"  {endpoint}: {e}")
else:
    print("ERROR: Could not find any student")
    sys.exit(1)

# 3. Get existing face profiles
print(f"\n=== 3. Existing face profiles for {student_id} ===")
resp = opener.open(f"{BASE}/api/face?studentId={student_id}", timeout=15)
profiles = json.loads(resp.read().decode())
print(json.dumps(profiles, indent=2)[:500])

# 4. Enroll face with a real photo
print(f"\n=== 4. Enroll face via API ===")
photo_path = "/home/z/my-project/uploads/face-profiles/cmsqjlum7007btwfu9rwirc1d-1787422320473.jpg"
with open(photo_path, "rb") as f:
    b64 = base64.b64encode(f.read()).decode()
data_url = f"data:image/jpeg;base64,{b64}"

enroll_data = json.dumps({
    "action": "enroll",
    "studentId": student_id,
    "imageData": data_url
}).encode()

req = urllib.request.Request(f"{BASE}/api/face", data=enroll_data,
    headers={"Content-Type": "application/json"})
try:
    resp = opener.open(req, timeout=120)  # 2 min timeout for face-api loading
    body = resp.read().decode()
    print(f"Status: {resp.status}")
    result = json.loads(body)
    print(json.dumps(result, indent=2))
except Exception as e:
    print(f"Enrollment failed: {e}")
    if hasattr(e, 'read'):
        print(f"Body: {e.read().decode()[:500]}")

# 5. Check profiles after enrollment
print(f"\n=== 5. Face profiles after enrollment ===")
resp = opener.open(f"{BASE}/api/face?studentId={student_id}", timeout=15)
profiles = json.loads(resp.read().decode())
print(json.dumps(profiles, indent=2)[:800])
