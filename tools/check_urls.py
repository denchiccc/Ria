import re

with open('app/app.html', encoding='utf-8') as f:
    text = f.read()

urls = set(re.findall(r'https?://[^\s"\'<>]+', text))
for u in sorted(urls):
    print(u)

