import requests
import re
import os
import urllib3
from urllib.parse import urljoin, urlparse

urllib3.disable_warnings()
BASE_URL = "https://mebelview.ru/"
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
}

visited = set()
to_visit = set()

SEEDS = [
    "app.html",
    "index.html",
    "favicon.ico",
    "favicon.svg",
    "favicon.png",
    "apple-touch-icon.png",
    # Страницы сервиса, на которые ведут меню и юридические ссылки приложения.
    "account.html",
    "subscription.html",
    "script-shop.html",
    "guide.html",
    "legal.html",
    "terms.html",
    "privacy.html",
    "consent.html",
    "cookies.html",
]

to_visit.update(SEEDS)

output_dir = "C:/Users/Den/Documents/RIA/app"
os.makedirs(output_dir, exist_ok=True)

def normalize_path(path):
    if path.startswith("/"):
        path = path[1:]
    if path.startswith("./"):
        path = path[2:]
    return path.split("?")[0].split("#")[0]

PROTECTED_LOCAL_FILES = {"estimates.html", "estimates.js"}


def save_file(rel_path, content, is_binary=False):
    norm_rel = rel_path.replace("\\", "/").lstrip("/")
    if norm_rel in PROTECTED_LOCAL_FILES:
        print(f"Preserving custom local file: {norm_rel}")
        return
    target = os.path.join(output_dir, rel_path.replace("/", os.sep))
    os.makedirs(os.path.dirname(target), exist_ok=True)
    if is_binary:
        with open(target, "wb") as f:
            f.write(content)
    else:
        normalized = content.replace("\r\n", "\n")
        with open(target, "w", encoding="utf-8", newline="\n") as f:
            f.write(normalized)

session = requests.Session()
session.headers.update(HEADERS)

def download_and_extract(rel_path):
    norm = normalize_path(rel_path)
    if not norm or norm in visited:
        return
    visited.add(norm)
    
    url = urljoin(BASE_URL, norm)
    try:
        r = session.get(url, verify=False, timeout=15)
        if r.status_code != 200:
            print(f"[-] {r.status_code} {norm}")
            return
    except Exception as e:
        print(f"[!] Error fetching {norm}: {e}")
        return

    content_type = r.headers.get("Content-Type", "")
    is_text = "text" in content_type or "javascript" in content_type or "json" in content_type or "svg" in content_type or norm.endswith((".html", ".js", ".mjs", ".css", ".json", ".svg"))

    if is_text:
        if not r.encoding or r.encoding.lower() == "iso-8859-1":
            r.encoding = "utf-8"
        text = r.text
        save_file(norm, text, is_binary=False)
        print(f"[+] Text ({len(text)} b): {norm}")
        
        # Extract imports from JS
        if norm.endswith((".js", ".mjs")):
            # static import/export (including minified without spaces)
            imports = re.findall(r'(?:\bimport|\bfrom)\s*["\']([^"\']+)["\']', text)
            # dynamic import
            dyn_imports = re.findall(r'\bimport\s*\(\s*["\']([^"\']+)["\']\s*\)', text)
            # worker / URL
            workers = re.findall(r'new\s+(?:Worker|URL)\s*\(\s*["\']([^"\']+)["\']', text)
            
            for imp in imports + dyn_imports + workers:
                if imp.startswith(".") or (not imp.startswith("http") and not imp.startswith("data:") and not imp.startswith("blob:")):
                    resolved = urljoin(url, imp)
                    rel = urlparse(resolved).path
                    to_visit.add(normalize_path(rel))
        
        # Extract from HTML
        if norm.endswith(".html"):
            scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', text)
            styles = re.findall(r'<link[^>]+href=["\']([^"\']+)["\']', text)
            importmaps = re.findall(r'<script[^>]+type=["\']importmap["\'][^>]*>(.*?)</script>', text, re.DOTALL)
            for s in scripts + styles:
                if not s.startswith("http") or "mebelview.ru" in s:
                    to_visit.add(normalize_path(urlparse(urljoin(url, s)).path))
            for im in importmaps:
                urls = re.findall(r'["\']([^"\']+\.(?:m?js)[^"\']*)["\']', im)
                for u in urls:
                    to_visit.add(normalize_path(urlparse(urljoin(url, u)).path))
                    
        # Extract from CSS
        if norm.endswith(".css"):
            urls = re.findall(r'url\(["\']?([^"\'\)]+)["\']?\)', text)
            for u in urls:
                if not u.startswith("data:") and not u.startswith("http"):
                    to_visit.add(normalize_path(urlparse(urljoin(url, u)).path))

    else:
        save_file(norm, r.content, is_binary=True)
        print(f"[+] Binary ({len(r.content)} b): {norm}")

print("Starting crawling and asset extraction...")
while to_visit:
    current = to_visit.pop()
    download_and_extract(current)

print(f"Crawling complete! Total assets downloaded: {len(visited)}")

try:
    from apply_local_patches import apply_local_patches
    apply_local_patches()
except Exception as e:
    print(f"Warning: failed to apply local patches automatically: {e}")

