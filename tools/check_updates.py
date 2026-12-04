"""Check the local app/ copy against mebelview.ru and validate it locally.

Three independent checks:
  1. compare - hash every file in app/ against the same path on the site;
  2. refs    - make sure every import/src/href/url() inside app/ resolves locally;
  3. api     - list /api/ endpoints used by the frontend and flag the ones
               server.py does not handle.

Usage:
  python tools/check_updates.py            # all checks (needs network)
  python tools/check_updates.py --local    # checks 2 and 3 only
  python tools/check_updates.py --report out.txt
"""

from __future__ import annotations

import argparse
import hashlib
import os
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE_URL = "https://mebelview.ru/"
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP_DIR = os.path.join(BASE_DIR, "app")
SERVER_FILE = os.path.join(BASE_DIR, "server.py")

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) mebelview-update-check"}


def local_files() -> list[str]:
    found = []
    for root, _dirs, files in os.walk(APP_DIR):
        for name in files:
            found.append(os.path.relpath(os.path.join(root, name), APP_DIR).replace(os.sep, "/"))
    return sorted(found)


def read_bytes(rel: str) -> bytes:
    with open(os.path.join(APP_DIR, rel.replace("/", os.sep)), "rb") as fh:
        return fh.read()


def fetch(rel: str) -> bytes | None:
    try:
        request = urllib.request.Request(BASE_URL + rel, headers=HEADERS)
        with urllib.request.urlopen(request, timeout=30) as resp:
            return resp.read()
    except urllib.error.HTTPError as exc:
        if exc.code != 404:
            print(f"[!] {rel}: HTTP {exc.code}")
        return None
    except Exception as exc:  # noqa: BLE001 - network failures are reported, not raised
        print(f"[!] {rel}: {type(exc).__name__}")
        return None


def digest(data: bytes) -> str:
    return hashlib.sha256(data.replace(b"\r\n", b"\n")).hexdigest()


def compare() -> list[str]:
    files = local_files()

    def check(rel: str):
        remote = fetch(rel)
        local = read_bytes(rel)
        if remote is None:
            return rel, "NOT-ON-SITE", len(local), 0
        status = "SAME" if digest(local) == digest(remote) else "DIFF"
        return rel, status, len(local), len(remote)

    with ThreadPoolExecutor(max_workers=16) as pool:
        results = list(pool.map(check, files))

    same = sum(1 for row in results if row[1] == "SAME")
    changed = [row for row in results if row[1] == "DIFF"]
    absent = [row for row in results if row[1] == "NOT-ON-SITE"]

    report = [f"COMPARE: {len(results)} local files",
              f"  same={same} diff={len(changed)} not-on-site={len(absent)}"]
    for rel, _status, local_len, remote_len in changed:
        report.append(f"  DIFF     {rel:<52} local={local_len:<9} site={remote_len:<9}")
    for rel, _status, local_len, _remote_len in absent:
        report.append(f"  NOT-SITE {rel:<52} local={local_len}")
    return report


REFERENCE_PATTERNS = [
    re.compile(r"""(?:^|[^\w$.])(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?["']([^"']+)["']"""),
    re.compile(r"""\bimport\s*\(\s*["']([^"']+)["']"""),
    re.compile(r"""new\s+(?:Worker|SharedWorker)\s*\(\s*["']([^"']+)["']"""),
    re.compile(r"""\b(?:src|href)\s*=\s*["']([^"'#]+)["']"""),
    re.compile(r"""url\(\s*["']?([^"')]+)["']?\s*\)"""),
]

EXTERNAL_PREFIXES = ("http://", "https://", "//", "data:", "blob:", "mailto:", "tel:", "javascript:")


def resolve_reference(spec: str, from_rel: str) -> str | None:
    """Return the app-relative path a reference points to, None for external/unknown ones."""
    spec = spec.strip()
    if not spec or spec.startswith(EXTERNAL_PREFIXES):
        return None
    spec = spec.split("?")[0].split("#")[0]
    if not spec:
        return None
    if spec.startswith("/"):
        return os.path.normpath(spec.lstrip("/")).replace(os.sep, "/")
    if spec.startswith(("./", "../")):
        base = os.path.dirname(from_rel)
        return os.path.normpath(os.path.join(base, spec)).replace(os.sep, "/")
    return None  # bare specifier handled by an importmap


def importmap_targets() -> dict[str, str]:
    """Collect bare specifier -> local path mappings declared in HTML importmaps."""
    mapping: dict[str, str] = {}
    for rel in local_files():
        if not rel.endswith(".html"):
            continue
        text = read_bytes(rel).decode("utf-8", "replace")
        for block in re.findall(r"""<script[^>]*type=["']importmap["'][^>]*>(.*?)</script>""", text, re.S):
            for key, value in re.findall(r"""["']([^"']+)["']\s*:\s*["']([^"']+)["']""", block):
                if value.startswith(("/", ".")):
                    mapping[key] = value
    return mapping


def check_references() -> list[str]:
    mapping = importmap_targets()
    missing: list[str] = []
    checked = 0

    for rel in local_files():
        if os.path.splitext(rel)[1].lower() not in {".js", ".mjs", ".html", ".css"}:
            continue
        text = read_bytes(rel).decode("utf-8", "replace")
        for pattern in REFERENCE_PATTERNS:
            for spec in pattern.findall(text):
                target = resolve_reference(spec, rel)
                if target is None and spec in mapping:
                    target = resolve_reference(mapping[spec], rel)
                if target is None:
                    continue
                checked += 1
                if not os.path.exists(os.path.join(APP_DIR, target.replace("/", os.sep))):
                    missing.append(f"  MISSING  {rel}: {spec} -> {target}")

    report = [f"REFS: checked={checked} missing={len(set(missing))}"]
    report.extend(sorted(set(missing)))
    return report


API_PATTERN = re.compile(r"""["'`](/api/[A-Za-z0-9_\-/.:{}$]*)["'`]""")
# Route literals may live in quoted strings, comments or docstrings in server.py.
SERVER_PATTERN = re.compile(r"/api/[A-Za-z0-9_\-/{}:]+")


def normalize_endpoint(path: str) -> str:
    path = re.sub(r"\$\{[^}]*\}", ":id", path)
    path = re.sub(r"\{[^}]*\}", ":id", path)
    return path.rstrip("/")


def route_matches(endpoint: str, route: str) -> bool:
    """Compare two /api paths segment by segment, treating :id as a wildcard."""
    left = endpoint.strip("/").split("/")
    right = route.strip("/").split("/")
    if left[0:2] != right[0:2]:
        return False
    for index in range(min(len(left), len(right))):
        if left[index] != right[index] and ":id" not in (left[index], right[index]):
            return False
    return True


def check_api() -> list[str]:
    used: dict[str, set[str]] = {}
    for rel in local_files():
        if not rel.endswith((".js", ".mjs")):
            continue
        text = read_bytes(rel).decode("utf-8", "replace")
        for raw in API_PATTERN.findall(text):
            endpoint = normalize_endpoint(raw)
            if endpoint.count("/") < 2:
                continue
            used.setdefault(endpoint, set()).add(rel)

    try:
        with open(SERVER_FILE, "r", encoding="utf-8") as fh:
            server_text = fh.read()
    except OSError:
        return ["API: server.py not found"]

    known = sorted({normalize_endpoint(item) for item in SERVER_PATTERN.findall(server_text)})

    unknown = []
    for endpoint in sorted(used):
        if any(route_matches(endpoint, route) for route in known):
            continue
        unknown.append(f"  NO-HANDLER {endpoint:<46} {', '.join(sorted(used[endpoint]))}")

    report = [f"API: used={len(used)} server-routes={len(known)} unhandled={len(unknown)}"]
    report.extend(unknown)
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Check local app/ against mebelview.ru")
    parser.add_argument("--local", action="store_true", help="skip the network comparison")
    parser.add_argument("--report", help="write the report to this file")
    args = parser.parse_args()

    lines: list[str] = []
    if not args.local:
        lines.extend(compare())
        lines.append("")
    lines.extend(check_references())
    lines.append("")
    lines.extend(check_api())

    text = "\n".join(lines)
    print(text)
    if args.report:
        with open(args.report, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(text + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())

