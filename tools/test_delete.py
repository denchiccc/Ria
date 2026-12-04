import requests

r = requests.get('http://127.0.0.1:3000/api/models')
models = r.json()['models']
test_m = next((m for m in models if m['title'] == 'Тестовая_Тумба'), None)
if test_m:
    rd = requests.delete(f"http://127.0.0.1:3000/api/models/{test_m['id']}")
    print("Delete status:", rd.status_code, rd.json())

r_after = requests.get('http://127.0.0.1:3000/api/models')
print("Models count after delete:", len(r_after.json()['models']))

