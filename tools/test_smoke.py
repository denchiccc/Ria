"""Smoke test for the local МЕБЕЛЬ VIEW server.

Starts server.py on a spare port, checks that pages, assets and the API
endpoints used by the current frontend answer correctly, then stops it.

Usage:
  python tools/test_smoke.py [--port 8099] [--keep-running]
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
import time

import requests

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVER = os.path.join(BASE_DIR, "server.py")
BASE_URL = "http://127.0.0.1:8099"

failures: list[str] = []


def check(name: str, path: str, method: str = "GET", expected=200, payload=None, verify=None):
    try:
        response = requests.request(method, BASE_URL + path, json=payload, timeout=20)
    except Exception as exc:  # noqa: BLE001 - reported as a failure
        failures.append(f"{name}: {type(exc).__name__} {exc}")
        print(f"  FAIL {name}: {type(exc).__name__}")
        return None
    ok = response.status_code == expected
    data = None
    if ok and response.headers.get("Content-Type", "").startswith("application/json"):
        try:
            data = response.json()
        except ValueError:
            data = None
    if ok and verify:
        message = verify(data if data is not None else response.text)
        if message:
            ok = False
            failures.append(f"{name}: {message}")
    print(f"  {'ok  ' if ok else 'FAIL'} {name:<44} {method:<6} {path[:34]:<34} {response.status_code}")
    return data


def wait_ready(process: subprocess.Popen, timeout: float = 25.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        if process.poll() is not None:
            return False
        try:
            requests.get(BASE_URL + "/api/auth-config", timeout=1)
            return True
        except Exception:  # noqa: BLE001 - server is still starting
            time.sleep(0.4)
    return False


def main() -> int:
    global BASE_URL
    parser = argparse.ArgumentParser(description="Smoke test the local server")
    parser.add_argument("--port", type=int, default=8099)
    parser.add_argument("--keep-running", action="store_true")
    args = parser.parse_args()
    BASE_URL = f"http://127.0.0.1:{args.port}"

    print(f"Starting server.py on port {args.port}…")
    environment = dict(os.environ, PYTHONUNBUFFERED="1")
    process = subprocess.Popen([sys.executable, SERVER, str(args.port)], cwd=BASE_DIR,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=environment)
    try:
        if not wait_ready(process):
            print("Server did not start. Check that the port is free.")
            return 1

        print("Pages and assets:")
        check("app.html", "/app.html")
        check("account.html", "/account.html")
        check("guide.html", "/guide.html")
        check("legal.html", "/legal.html")
        check("terms.html", "/terms.html")
        check("scene-format.js", "/scene-format.js",
              verify=lambda t: None if "SCENE_VERSION" in t else "SCENE_VERSION missing")
        check("cnc-workspace.js", "/cnc-workspace.js")
        check("document-ui.js", "/document-ui.js")
        check("vendor/three.module.js", "/vendor/three.module.js")

        print("Core API:")
        check("auth-config", "/api/auth-config",
              verify=lambda d: None if d.get("passwordResetEnabled") is False else "passwordResetEnabled must be false")
        check("session", "/api/session", verify=lambda d: None if d.get("user") else "no user in session")
        check("server config", "/api/config")
        models = check("models", "/api/models",
                       verify=lambda d: None if isinstance(d.get("models"), list) else "models list missing")
        check("library folders", "/api/library/folders")
        check("cutting stock", "/api/cutting-stock")
        check("document templates", "/api/document-templates")
        check("prices", "/api/prices")
        check("texture library", "/api/texture-library")

        print("Account and new UI endpoints:")
        account = check("account page data", "/api/account",
                        verify=lambda d: None if {"models", "publicLinks", "storageLimit"} <= set(d.get("stats", {}))
                        else "stats incomplete")
        check("account preferences (read)", "/api/account/preferences")
        prefs = check("account preferences (save)", "/api/account/preferences", method="PATCH",
                      payload={"language": "ru"},
                      verify=lambda d: None if d.get("preferences", {}).get("language") == "ru"
                      else "language not saved")
        check("viewer performance", "/api/viewer-performance", method="POST", payload={"entry": "smoke"})
        check("sketch projects", "/api/sketch-projects",
              verify=lambda d: None if d.get("projects") == [] else "projects must be empty")
        check("password reset status", "/api/password-reset",
              verify=lambda d: None if d.get("reset") is None else "reset must be None")

        if models and models.get("models"):
            model_id = models["models"][0]["id"]
            print("Model endpoints:")
            check(f"model {model_id[:8]}", f"/api/models/{model_id}")
            check(f"model {model_id[:8]} components", f"/api/models/{model_id}/components")
            check("unknown model returns 404", "/api/models/does-not-exist", expected=404)
        check("unknown library model returns 404", "/api/library/does-not-exist", method="DELETE", expected=404)

        print()
        if failures:
            print(f"FAILED: {len(failures)} check(s)")
            for item in failures:
                print(f"  - {item}")
            return 1
        print("All smoke checks passed.")
        if account:
            print(f"Account: {account['user'].get('email')} · models={account['stats'].get('models')} "
                  f"· publicLinks={account['stats'].get('publicLinks')}")
        print(f"Saved preferences: {prefs}")
        return 0
    finally:
        if args.keep_running:
            print(f"Server left running on {BASE_URL}")
        else:
            process.terminate()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()


if __name__ == "__main__":
    sys.exit(main())
