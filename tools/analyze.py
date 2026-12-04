import requests
import re
import os
import urllib3
urllib3.disable_warnings()

headers = {'User-Agent': 'Mozilla/5.0'}
r = requests.get('https://mebelview.ru/library.js', headers=headers, verify=False)

apis = set(re.findall(r'["\'](/api/[^"\']+)["\']', r.text))
print("=== API ENDPOINTS IN library.js ===")
for a in sorted(apis):
    print(a)

imports = set(re.findall(r'from\s+["\'](\.[^"\']+)["\']|import\s+["\'](\.[^"\']+)["\']', r.text))
flat_imports = set()
for i1, i2 in imports:
    if i1: flat_imports.add(i1)
    if i2: flat_imports.add(i2)

print("\n=== JS IMPORTS IN library.js ===")
for i in sorted(flat_imports):
    print(i)

