import requests

tests = [
    ('/', 200),
    ('/app.html', 200),
    ('/api/auth-config', 200),
    ('/api/session', 200),
    ('/api/models', 200)
]

for path, expected in tests:
    try:
        r = requests.get('http://127.0.0.1:3000' + path, timeout=3)
        print(f"{path:20} -> Status {r.status_code} (len: {len(r.content)})")
        if path == '/api/session':
            print("   User:", r.json())
        elif path == '/api/models':
            data = r.json()
            models = data.get("models", [])
            print(f"   Models count: {len(models)}")
            if models:
                m = models[0]
                print(f"   First model: {m['title']} (id: {m['id']})")
                
                # Test fetching file for first model
                rf = requests.get(f"http://127.0.0.1:3000/api/models/{m['id']}/file", timeout=3)
                print(f"   Model file stream: Status {rf.status_code} (len: {len(rf.content)})")
    except Exception as e:
        print(f"{path:20} -> Error: {e}")

