import requests
import urllib.parse

# Test uploading a new model
filename = "Тестовая_Тумба.b3d"
fake_b3d_bytes = b"BZ85\x01\x00\x00\xff" + b"\x00" * 1024

headers = {
    "Content-Type": "application/octet-stream",
    "X-Filename": urllib.parse.quote(filename),
    "X-Requested-With": "BazisView"
}

r = requests.post("http://127.0.0.1:3000/api/models", data=fake_b3d_bytes, headers=headers)
print("Upload status:", r.status_code)
print("Response:", r.json())

# Check models count
r_list = requests.get("http://127.0.0.1:3000/api/models")
models = r_list.json().get("models", [])
print(f"Total models now: {len(models)}")
print("Newest model title:", models[0]["title"])

