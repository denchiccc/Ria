import os
import re

endpoints = set()
for root, dirs, files in os.walk('app'):
    for f in files:
        if f.endswith('.js'):
            p = os.path.join(root, f)
            with open(p, encoding='utf-8', errors='ignore') as fp:
                t = fp.read()
                matches = re.findall(r'(?:api|fetch|request)\s*\(\s*([`\'\"][^,\)]+[`\'\"])', t)
                for m in matches:
                    if '/api/' in m or 'api' in m:
                        endpoints.add((f, m.strip()))

for f, ep in sorted(endpoints):
    print(f"{f:28} -> {ep}")

