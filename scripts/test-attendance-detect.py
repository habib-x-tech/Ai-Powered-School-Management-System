#!/usr/bin/env python3
"""Test recomputing old embeddings + attendance detection."""
import json
import urllib.request
import http.cookiejar
import base64
import sys

BASE = "http://localhost:3000"

# Login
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

# Recompute old embeddings
print("\n=== 2. Recompute old VLM embeddings → face-api ===")
recompute_data = json.dumps({"action": "recompute-embeddings"}).encode()
req = urllib.request.Request(f"{BASE}/api/face", data=recompute_data,
    headers={"Content-Type": "application/json"})
try:
    resp = opener.open(req, timeout=300)  # 5 min timeout
    result = json.loads(resp.read().decode())
    print(json.dumps(result, indent=2))
except Exception as e:
    print(f"Recompute failed: {e}")
    if hasattr(e, 'read'):
        print(f"Body: {e.read().decode()[:500]}")

# Get a class with enrolled students
print("\n=== 3. Find a class with enrolled students ===")
resp = opener.open(f"{BASE}/api/students", timeout=15)
students_data = json.loads(resp.read().decode())
items = students_data.get("items", [])
enrolled_students = [s for s in items if s.get("faceEnrolled")]
print(f"Total students: {len(items)}, Face-enrolled: {len(enrolled_students)}")
if enrolled_students:
    s = enrolled_students[0]
    print(f"Using: {s.get('name', '?')} (classId: {s.get('classId')})")
    class_id = s.get("classId")
    if class_id:
        print(f"\n=== 4. Test attendance detection with classroom photo ===")
        # Use the enrolled student's own photo as a "classroom photo"
        photo_path = f"/home/z/my-project{s.get('photo', '')}" if s.get("photo", "").startswith("/uploads/") else None

        # Try to find any face profile image
        resp = opener.open(f"{BASE}/api/face?studentId={s['id']}", timeout=15)
        profiles = json.loads(resp.read().decode())
        if profiles.get("items"):
            image_url = profiles["items"][0]["imageData"]
            print(f"Using enrolled photo as classroom input: {image_url}")
            photo_path = f"/home/z/my-project{image_url}"

            with open(photo_path, "rb") as f:
                b64 = base64.b64encode(f.read()).decode()
            data_url = f"data:image/jpeg;base64,{b64}"

            detect_data = json.dumps({
                "classId": class_id,
                "method": "photo",
                "action": "detect",
                "imageData": data_url,
                "date": "2026-08-23"
            }).encode()

            req = urllib.request.Request(f"{BASE}/api/attendance", data=detect_data,
                headers={"Content-Type": "application/json"})
            try:
                resp = opener.open(req, timeout=120)
                result = json.loads(resp.read().decode())
                print(json.dumps(result, indent=2)[:1500])
            except Exception as e:
                print(f"Detection failed: {e}")
                if hasattr(e, 'read'):
                    print(f"Body: {e.read().decode()[:500]}")
