import os
import re
import sys
import json
import math
import uuid
import time
import shutil
import socket
import hashlib
import mimetypes
import threading
import subprocess
import urllib.parse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
APP_DIR = os.path.join(BASE_DIR, "app")
STORAGE_DIR = os.path.join(BASE_DIR, "storage")
MODELS_DIR = os.path.join(STORAGE_DIR, "models")
TEXTURES_DIR = os.path.join(STORAGE_DIR, "textures")
TOOLS_DIR = os.path.join(BASE_DIR, "tools")
DB_FILE = os.path.join(STORAGE_DIR, "database.json")
PRICES_FILE = os.path.join(STORAGE_DIR, "prices.json")
TUNNEL_URL_FILE = os.path.join(STORAGE_DIR, "tunnel_url.txt")
DB_LOCK = threading.RLock()
SCENE_LOCK = threading.Lock()
SCENE_JOBS = {}
NODE_EXE = shutil.which("node")

COMPONENT_CATEGORIES = {"hardware", "fasteners", "panels", "profiles", "objects", "review"}
COMPONENT_UNITS = {"шт.", "компл.", "пар", "м", "м²"}
MAX_MANUAL_COMPONENTS = 200
STORAGE_LIMIT_BYTES = 107374182400
INTERNAL_MODEL_FILES = {"scene.bin", "scene.bin.tmp", "scene.meta.json", "scene.meta.json.tmp", "thumbnail.png", "thumbnail.png.tmp"}
TEXTURE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}

os.makedirs(TEXTURES_DIR, exist_ok=True)


def read_scene_version():
    fmt_path = os.path.join(APP_DIR, "scene-format.js")
    if os.path.exists(fmt_path):
        try:
            text = open(fmt_path, "r", encoding="utf-8").read()
            m = re.search(r"SCENE_VERSION\s*=\s*['\"]([^'\"]+)['\"]", text)
            if m:
                return m.group(1)
        except Exception:
            pass
    return "20261124-bent-edge-highlight-v16"


SCENE_VERSION = read_scene_version()

os.makedirs(APP_DIR, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

# Register mime types
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("text/html", ".html")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/png", ".png")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("application/octet-stream", ".b3d")
mimetypes.add_type("application/octet-stream", ".sto")

# Session state
SESSION_ACTIVE = True


def utc_now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())


def get_lan_ips():
    ips = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            primary = s.getsockname()[0]
            if primary and not primary.startswith(("127.", "169.254.")):
                ips.append(primary)
        finally:
            s.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith(("127.", "169.254.")) and ip not in ips:
                ips.append(ip)
    except OSError:
        pass
    return ips


def get_active_tunnel_url():
    if not os.path.exists(TUNNEL_URL_FILE):
        return None
    try:
        url = open(TUNNEL_URL_FILE, "r", encoding="utf-8").read().strip().rstrip("/")
        if url.startswith("https://") or url.startswith("http://"):
            return url
    except OSError:
        pass
    return None


def load_db():
    default_db = {
        "models": [],
        "folders": [],
        "user": {
            "id": "admin-1",
            "name": "Главный Конструктор",
            "email": "admin@mebelview.local",
            "role": "constructor",
            "isAdmin": True,
            "approvalStatus": "approved",
        },
        "shares": {},
        "embeds": {},
        "components": {},
        "sceneNotes": {},
        "cuttingStock": [],
        "cuttingVariants": {},
        "production": {},
        "materials": {},
        "documentTemplates": [],
        "bazisPublishKey": None,
    }
    with DB_LOCK:
        if not os.path.exists(DB_FILE):
            return default_db
        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                for key, value in default_db.items():
                    data.setdefault(key, value)
                return data
        except Exception:
            return default_db


def save_db(db):
    with DB_LOCK:
        tmp_file = DB_FILE + ".tmp"
        with open(tmp_file, "w", encoding="utf-8") as f:
            json.dump(db, f, ensure_ascii=False, indent=2)
        os.replace(tmp_file, DB_FILE)


def load_prices():
    default_prices = {
        "markupPercent": 35,
        "workPerPart": 0,
        "assemblyCost": 0,
        "deliveryCost": 0,
        "companyName": "",
        "items": {},
    }
    with DB_LOCK:
        if not os.path.exists(PRICES_FILE):
            return default_prices
        try:
            with open(PRICES_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                for key, value in default_prices.items():
                    data.setdefault(key, value)
                return data
        except Exception:
            return default_prices


def save_prices(prices):
    with DB_LOCK:
        tmp_file = PRICES_FILE + ".tmp"
        with open(tmp_file, "w", encoding="utf-8") as f:
            json.dump(prices, f, ensure_ascii=False, indent=2)
        os.replace(tmp_file, PRICES_FILE)


def find_model(db, model_id):
    return next((m for m in db.get("models", []) if m.get("id") == model_id), None)


def resolve_public_model(db, token):
    share_info = db.get("shares", {}).get(token)
    model_id = share_info["modelId"] if share_info else token
    return find_model(db, model_id), share_info


def model_file_path(model):
    file_dir = os.path.join(MODELS_DIR, model["id"])
    file_path = os.path.join(file_dir, model["filename"])
    if os.path.exists(file_path):
        return file_path
    if os.path.exists(file_dir):
        candidates = [
            os.path.join(file_dir, name)
            for name in os.listdir(file_dir)
            if name not in INTERNAL_MODEL_FILES and os.path.isfile(os.path.join(file_dir, name))
        ]
        if candidates:
            return candidates[0]
    return None


def scene_cache_paths(model_id):
    model_dir = os.path.join(MODELS_DIR, model_id)
    return (
        os.path.join(model_dir, "scene.bin"),
        os.path.join(model_dir, "scene.meta.json"),
        os.path.join(model_dir, "thumbnail.png"),
    )


def clear_scene_cache(model_id):
    for p in scene_cache_paths(model_id):
        if os.path.exists(p):
            try:
                os.remove(p)
            except OSError:
                pass


def is_scene_cache_valid(model):
    scene_path, meta_path, _ = scene_cache_paths(model["id"])
    if not os.path.exists(scene_path) or not os.path.exists(meta_path):
        return False
    try:
        with open(meta_path, "r", encoding="utf-8") as f:
            meta = json.load(f)
        return (
            meta.get("modelId") == model["id"]
            and meta.get("revision") == model.get("revision", 1)
            and meta.get("sceneVersion") == SCENE_VERSION
            and meta.get("withoutDrawings", False) is False
        )
    except Exception:
        return False


def named_material_color(name=""):
    text = str(name or "").split("\r")[0].split("\n")[0].lower().replace("ё", "е").strip()
    metal = {
        "хром": "#bfc3c6",
        "никель": "#b8b8ae",
        "сталь": "#a9adb0",
        "металл": "#a9adb0",
        "алюминий": "#c5c8ca",
        "металл оцинкованный": "#bbc0c2",
        "нержавеющая сталь": "#b7babc",
    }
    if text in metal:
        return metal[text]
    simple = re.sub(r"^(?:пластмасса|пластик)\s+", "", text)
    simple = re.sub(r"\s+(?:пластмасса|пластик)$", "", simple)
    colors = {
        "черный": "#242424", "черная": "#242424",
        "белый": "#f5f5f5", "белая": "#f5f5f5",
        "серый": "#808080", "серая": "#808080",
        "темно-серый": "#505050", "темно-серая": "#505050",
        "светло-серый": "#bfbfbf", "светло-серая": "#bfbfbf",
        "красный": "#c62828", "красная": "#c62828",
        "синий": "#2456a6", "синяя": "#2456a6",
        "зеленый": "#357544", "зеленая": "#357544",
        "желтый": "#e5bf28", "желтая": "#e5bf28",
        "бежевый": "#d4c6a6", "бежевая": "#d4c6a6",
    }
    return colors.get(simple)


def ensure_model_materials(db, model_id, material_names=None):
    mats_map = db.setdefault("materials", {})
    existing = mats_map.setdefault(model_id, [])
    if not material_names:
        scene_path, meta_path, _ = scene_cache_paths(model_id)
        if os.path.exists(meta_path):
            try:
                meta = json.load(open(meta_path, "r", encoding="utf-8"))
                material_names = meta.get("materialNames") or []
            except Exception:
                material_names = []
        if not material_names and os.path.exists(scene_path):
            try:
                with open(scene_path, "rb") as f:
                    hdr = f.read(16)
                    if len(hdr) == 16 and hdr[:8] == b"MVSCENE1":
                        header_len = int.from_bytes(hdr[8:12], "little")
                        if 0 < header_len <= 32 * 1024 * 1024:
                            payload = json.loads(f.read(header_len).decode("utf-8"))
                            material_names = payload.get("data", {}).get("materialNames") or []
            except Exception:
                material_names = []
    if not material_names:
        return existing
    by_name = {m.get("name"): m for m in existing if m.get("name")}
    changed = False
    for name in material_names:
        if not name or name in by_name:
            continue
        slot = str(len(existing))
        color = named_material_color(name)
        entry = {
            "slot": slot,
            "name": name,
            "hasTexture": False,
            "mode": "color" if color else "texture",
            "scaleWidth": 1000,
            "scaleHeight": 1000,
            "rotation": 0,
            "mapping": "tile",
        }
        if color:
            entry["color"] = color
            entry["colorSource"] = "name"
        existing.append(entry)
        by_name[name] = entry
        changed = True
    if changed:
        save_db(db)
    return existing


def list_texture_library():
    items = []
    if not os.path.exists(TEXTURES_DIR):
        return items
    for root, _, files in os.walk(TEXTURES_DIR):
        for fname in sorted(files):
            ext = os.path.splitext(fname)[1].lower()
            if ext not in TEXTURE_EXTS:
                continue
            full = os.path.join(root, fname)
            rel = os.path.relpath(full, TEXTURES_DIR).replace("\\", "/")
            try:
                size = os.path.getsize(full)
            except OSError:
                continue
            items.append({"name": fname, "path": rel, "size": size})
    items.sort(key=lambda item: item["path"].lower())
    return items


def run_scene_build_sync(model_id, revision, file_path):
    scene_path, meta_path, thumb_path = scene_cache_paths(model_id)
    builder = os.path.join(TOOLS_DIR, "build_scene.mjs")
    key = (model_id, revision)
    try:
        proc = subprocess.Popen(
            [NODE_EXE, builder, file_path, model_id, str(revision), scene_path, meta_path, thumb_path],
            cwd=BASE_DIR,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        for line in proc.stdout:
            line = line.strip()
            if not line:
                continue
            try:
                msg = json.loads(line)
                with SCENE_LOCK:
                    job = SCENE_JOBS.get(key)
                    if job:
                        job["phase"] = "building"
                        job["stage"] = msg.get("stage", "parse")
                        job["progress"] = int(msg.get("progress", 0))
            except Exception:
                pass
        stderr_text = proc.stderr.read() if proc.stderr else ""
        code = proc.wait()
        if code != 0:
            raise RuntimeError(stderr_text.strip() or f"build_scene exited with {code}")

        with DB_LOCK:
            db = load_db()
            m = find_model(db, model_id)
            if m and m.get("revision", 1) == revision:
                if os.path.exists(thumb_path):
                    m["hasThumbnail"] = True
                if os.path.exists(meta_path):
                    try:
                        meta = json.load(open(meta_path, "r", encoding="utf-8"))
                        if meta.get("stats"):
                            m["stats"] = meta["stats"]
                        if meta.get("materialNames"):
                            ensure_model_materials(db, model_id, meta["materialNames"])
                    except Exception:
                        pass
                save_db(db)
        with SCENE_LOCK:
            job = SCENE_JOBS.get(key)
            if job:
                job["phase"] = "done"
                job["progress"] = 100
    except Exception as exc:
        with SCENE_LOCK:
            job = SCENE_JOBS.get(key)
            if job:
                job["phase"] = "error"
                job["error"] = str(exc)[:300]
    finally:
        with SCENE_LOCK:
            job = SCENE_JOBS.get(key)
            if job and job.get("phase") == "done":
                SCENE_JOBS.pop(key, None)


def start_scene_build(model):
    if not NODE_EXE:
        return None
    builder = os.path.join(TOOLS_DIR, "build_scene.mjs")
    if not os.path.exists(builder):
        return None
    model_id = model["id"]
    revision = model.get("revision", 1)
    file_path = model_file_path(model)
    if not file_path:
        return None
    key = (model_id, revision)
    with SCENE_LOCK:
        existing = SCENE_JOBS.get(key)
        if existing and existing.get("phase") in ("queued", "building"):
            return existing
        job = {"phase": "queued", "stage": "parse", "progress": 0, "error": None}
        SCENE_JOBS[key] = job
    t = threading.Thread(target=run_scene_build_sync, args=(model_id, revision, file_path), daemon=True)
    t.start()
    return job


def prebuild_missing_scenes():
    if not NODE_EXE:
        return
    time.sleep(1.0)
    db = load_db()
    for model in db.get("models", []):
        if not is_scene_cache_valid(model):
            file_path = model_file_path(model)
            if file_path:
                key = (model["id"], model.get("revision", 1))
                with SCENE_LOCK:
                    if key not in SCENE_JOBS:
                        SCENE_JOBS[key] = {"phase": "building", "stage": "parse", "progress": 0, "error": None}
                    else:
                        continue
                run_scene_build_sync(model["id"], model.get("revision", 1), file_path)


def parse_price_kopecks(value):
    if value is None or value == "":
        return None
    cleaned = str(value).strip().replace(" ", "").replace(",", ".")
    return int(round(float(cleaned) * 100))


class MebelViewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP_DIR, **kwargs)

    def get_origin(self):
        host = self.headers.get("Host", f"localhost:{self.server.server_port}")
        if self.headers.get("X-Forwarded-Proto") == "https" or "trycloudflare.com" in host:
            return f"https://{host}"
        tunnel_url = get_active_tunnel_url()
        if tunnel_url:
            return tunnel_url
        return f"http://{host}"

    def send_header(self, keyword, value):
        if keyword.lower() == "cache-control":
            self._has_cache_control = True
        super().send_header(keyword, value)

    def end_headers(self):
        if not getattr(self, "_has_cache_control", False):
            self.send_header("Cache-Control", "no-cache")
        self._has_cache_control = False
        super().end_headers()

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def send_binary_file(self, file_path, content_type, filename=None, extra_headers=None):
        size = os.path.getsize(file_path)
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(size))
        if filename:
            encoded_filename = urllib.parse.quote(filename)
            self.send_header("Content-Disposition", f"attachment; filename*=UTF-8''{encoded_filename}")
        for key, value in (extra_headers or {}).items():
            self.send_header(key, str(value))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        with open(file_path, "rb") as f:
            while chunk := f.read(65536):
                self.wfile.write(chunk)

    def send_model_scene(self, model):
        if is_scene_cache_valid(model):
            scene_path, _, _ = scene_cache_paths(model["id"])
            return self.send_binary_file(
                scene_path,
                "application/octet-stream",
                extra_headers={"X-Model-Revision": model.get("revision", 1)},
            )
        job = start_scene_build(model)
        if not job:
            return self.send_json({"error": "Scene builder unavailable"}, 501)
        if job.get("phase") == "error":
            return self.send_json({"error": job.get("error") or "Не удалось подготовить 3D-сцену."}, 503)
        self.send_response(202)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("X-Scene-Phase", job.get("phase", "preparing"))
        self.send_header("X-Scene-Stage", job.get("stage", "parse"))
        self.send_header("X-Scene-Progress", str(job.get("progress", 0)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b'{"preparing":true}')
        return

    def send_model_thumbnail(self, model):
        _, _, thumb_path = scene_cache_paths(model["id"])
        if not os.path.exists(thumb_path):
            return self.send_json({"error": "Миниатюра не найдена."}, 404)
        return self.send_binary_file(thumb_path, "image/png")

    def send_model_file(self, model):
        file_path = model_file_path(model)
        if not file_path:
            return self.send_json({"error": "Файл модели отсутствует."}, 404)
        return self.send_binary_file(
            file_path,
            "application/octet-stream",
            filename=model["filename"],
            extra_headers={"X-Model-Revision": model.get("revision", 1)},
        )

    def read_raw_body(self):
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0:
            return b""
        chunks = []
        remaining = length
        while remaining > 0:
            chunk = self.rfile.read(min(remaining, 65536))
            if not chunk:
                break
            chunks.append(chunk)
            remaining -= len(chunk)
        return b"".join(chunks)

    def read_json_body(self):
        raw = self.read_raw_body()
        if not raw:
            return {}
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else {}
        except Exception:
            return None

    def parse_component_payload(self, body, existing=None):
        if body is None:
            return None, "Некорректный формат данных."
        name = str(body.get("name", existing.get("name", "") if existing else "")).strip()
        if not name:
            return None, "Укажите наименование позиции."
        if len(name) > 200:
            return None, "Наименование не должно превышать 200 символов."

        category = str(body.get("category", existing.get("category", "hardware") if existing else "hardware")).strip()
        if category not in COMPONENT_CATEGORIES:
            return None, "Некорректный раздел комплектующих."

        unit = str(body.get("unit", existing.get("unit", "шт.") if existing else "шт.")).strip()
        if unit not in COMPONENT_UNITS:
            return None, "Некорректная единица измерения."
        if category == "panels" and unit != "шт.":
            return None, "Для панелей выберите единицу «шт.»."

        raw_qty = body.get("quantity", existing.get("quantity", 1) if existing else 1)
        try:
            qty = float(raw_qty)
        except (TypeError, ValueError):
            return None, "Укажите корректное количество."
        if not math.isfinite(qty) or qty < 0.001 or qty > 1000000:
            return None, "Количество должно быть от 0.001 до 1000000."
        if category == "panels" and qty < 1:
            return None, "Количество панелей должно быть не меньше 1."
        qty = round(qty, 3)
        if qty.is_integer():
            qty = int(qty)

        code = str(body.get("code", existing.get("code", "") if existing else "") or "").strip()[:100]
        material = str(body.get("material", existing.get("material", "") if existing else "") or "").strip()[:200]
        note = str(body.get("note", existing.get("note", "") if existing else "") or "").strip()[:500]
        item_id = existing["id"] if existing else (str(body.get("id") or "").strip() or str(uuid.uuid4()))
        revision = (existing.get("revision", 1) + 1) if existing else 1

        return {
            "id": item_id,
            "name": name,
            "code": code,
            "material": material,
            "note": note,
            "category": category,
            "quantity": qty,
            "unit": unit,
            "revision": revision,
        }, None

    def parse_stock_payload(self, body, existing=None):
        if body is None:
            return None, "Некорректный формат данных."
        material_key = str(body.get("materialKey", existing.get("materialKey", "") if existing else "")).strip()
        material = str(body.get("material", existing.get("material", "") if existing else "")).strip()
        if not material_key or not material:
            return None, "Укажите материал заготовки."
        kind = str(body.get("kind", existing.get("kind", "remnant") if existing else "remnant")).strip()
        if kind not in ("sheet", "remnant"):
            return None, "Некорректный тип заготовки."
        grain_axis = "y" if body.get("grainAxis") == "y" else "x"
        try:
            length = float(body.get("length"))
            width = float(body.get("width"))
            quantity = int(body.get("quantity"))
        except (TypeError, ValueError):
            return None, "Укажите корректные размеры и количество."
        if not (math.isfinite(length) and 0 < length <= 100000 and math.isfinite(width) and 0 < width <= 100000):
            return None, "Размеры должны быть от 0.001 до 100000 мм."
        if quantity < 1 or quantity > 100000:
            return None, "Количество должно быть от 1 до 100000."
        reserved = existing.get("reserved", 0) if existing else 0
        if quantity < reserved:
            return None, "Количество не может быть меньше резерва."
        name = str(body.get("name") or "").strip()[:160] or f"{'Лист' if kind == 'sheet' else 'Остаток'} {length:g} × {width:g}"
        return {
            "id": existing["id"] if existing else str(uuid.uuid4()),
            "name": name,
            "materialKey": material_key,
            "material": material,
            "kind": kind,
            "length": length,
            "width": width,
            "quantity": quantity,
            "reserved": reserved,
            "available": quantity - reserved,
            "grainAxis": grain_axis,
            "trim": bool(body.get("trim", False)),
            "version": (existing.get("version", 1) + 1) if existing else 1,
        }, None

    def collect_note_notifications(self, db):
        notifications = []
        notes_map = db.get("sceneNotes", {})
        for model in db.get("models", []):
            for note in notes_map.get(model["id"], []):
                if note.get("source") == "guest":
                    notifications.append({
                        "id": note["id"],
                        "modelId": model["id"],
                        "modelTitle": model.get("title", "Модель"),
                        "body": note.get("body", ""),
                        "createdAt": note.get("createdAtMs", int(time.time() * 1000)),
                        "readAt": note.get("readAt"),
                    })
        unread = sum(1 for item in notifications if item.get("readAt") is None)
        return unread, notifications

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type, X-Requested-With, X-Filename, X-Model-Price, X-Model-Revision, "
            "X-Upload-Id, X-Model-Confirmation, X-Texture-Width, X-Texture-Height, "
            "X-Texture-Rotation, X-Texture-Mapping",
        )
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        parts = [p for p in path.split("/") if p]

        if path in ("/", ""):
            self.path = "/app.html"
            return super().do_GET()

        if path == "/api/auth-config":
            return self.send_json({
                "captcha": {"enabled": False},
                "constructorApprovalRequired": False,
                "emailVerificationRequired": False,
                # Локальная копия не отправляет письма, поэтому восстановление пароля не нужно.
                "passwordResetEnabled": False,
            })

        if path == "/api/session":
            db = load_db()
            user = db.get("user") if SESSION_ACTIVE else None
            if user:
                user = dict(user)
                user["preferences"] = db.get("accountPreferences", {})
            return self.send_json({"user": user})

        if path == "/api/config":
            db = load_db()
            total_bytes = sum(m.get("bytes", 0) for m in db.get("models", []))
            tunnel_url = get_active_tunnel_url()
            port = self.server.server_port
            lan_urls = [f"http://{ip}:{port}/app.html#library" for ip in get_lan_ips()]
            return self.send_json({
                "storageLimit": STORAGE_LIMIT_BYTES,
                "usedBytes": total_bytes,
                "serviceQuota": False,
                "serviceBilling": False,
                "publicUrl": f"{tunnel_url}/app.html#library" if tunnel_url else None,
                "lanUrls": lan_urls,
            })

        if path == "/api/service-quota":
            return self.send_json({"quota": {"mode": "lifetime"}})

        if path == "/api/account/preferences":
            db = load_db()
            return self.send_json({"preferences": db.get("accountPreferences", {})})

        # Личный кабинет (account.html) в локальной копии работает от аккаунта каталога.
        if path == "/api/account":
            if not SESSION_ACTIVE:
                return self.send_json({"error": "Требуется вход в аккаунт."}, 401)
            db = load_db()
            user = dict(db.get("user") or {})
            if not user.get("createdAt"):
                user["createdAt"] = utc_now_iso()
                with DB_LOCK:
                    fresh = load_db()
                    fresh.setdefault("user", {})["createdAt"] = user["createdAt"]
                    save_db(fresh)
            preferences = db.get("accountPreferences", {})
            models = db.get("models", [])
            variants = db.get("cuttingVariants") or {}
            stats = {
                "models": len([m for m in models if m.get("inLibrary", True)]),
                "publicLinks": len(db.get("shares") or {}),
                "estimates": 0,
                "cuttingVariants": sum(len(v) for v in variants.values() if isinstance(v, list)),
                "usedBytes": sum(m.get("bytes", 0) for m in models),
                "storageLimit": STORAGE_LIMIT_BYTES,
            }
            user["preferences"] = preferences
            return self.send_json({"user": user, "preferences": preferences, "stats": stats})

        # Проекты «Эскиза» хранятся на сервере МЕБЕЛЬ VIEW; в локальной копии раздел пуст.
        if path == "/api/sketch-projects":
            return self.send_json({"projects": []})

        # Локальная копия регистрирует аккаунт без подтверждения почты.
        if path == "/api/registration":
            return self.send_json({"registration": None})

        # Сброс пароля доступен только в онлайн-сервисе с отправкой писем.
        if path == "/api/password-reset":
            return self.send_json({"reset": None})

        if path == "/api/service-billing/support/summary":
            return self.send_json({"error": "Локальная копия не ведёт учёт подписок."}, 404)

        if path == "/api/models":
            db = load_db()
            models = db.get("models", [])
            total_bytes = sum(m.get("bytes", 0) for m in models)
            return self.send_json({
                "models": models,
                "folders": db.get("folders", []),
                "usedBytes": total_bytes,
                "storageLimit": STORAGE_LIMIT_BYTES,
            })

        if path == "/api/library/folders":
            db = load_db()
            return self.send_json({"folders": db.get("folders", [])})

        if path == "/api/cutting-stock":
            db = load_db()
            return self.send_json({"items": db.get("cuttingStock", [])})

        if path == "/api/scene-note-notifications":
            db = load_db()
            unread, notifications = self.collect_note_notifications(db)
            return self.send_json({"unread": unread, "notifications": notifications})

        if path == "/api/bazis-publish/key":
            db = load_db()
            key_info = db.get("bazisPublishKey")
            return self.send_json({"createdAt": key_info.get("createdAt") if key_info else None})

        if path == "/api/room-surveys":
            return self.send_json({"surveys": []})

        if path == "/api/document-templates":
            db = load_db()
            return self.send_json({"templates": db.get("documentTemplates", [])})

        if path == "/api/prices":
            return self.send_json({"prices": load_prices()})

        if path == "/api/texture-library":
            return self.send_json({"items": list_texture_library()})

        if path == "/api/texture-library/file":
            qs = urllib.parse.parse_qs(parsed.query)
            rel_path = (qs.get("path") or [""])[0]
            if not rel_path:
                return self.send_json({"error": "Не указан путь к текстуре."}, 400)
            target = os.path.abspath(os.path.join(TEXTURES_DIR, rel_path))
            base = os.path.abspath(TEXTURES_DIR)
            if not (target == base or target.startswith(base + os.sep)) or not os.path.isfile(target):
                return self.send_json({"error": "Текстура не найдена."}, 404)
            ctype, _ = mimetypes.guess_type(target)
            return self.send_binary_file(target, ctype or "application/octet-stream")

        # Model details and sub-resources: /api/models/{id}/...
        if len(parts) >= 3 and parts[0] == "api" and parts[1] == "models":
            model_id = parts[2]
            db = load_db()
            model = find_model(db, model_id)
            if not model:
                return self.send_json({"error": "Модель не найдена."}, 404)

            if len(parts) == 3:
                return self.send_json({"model": model})

            sub = parts[3]
            if len(parts) == 4 and sub in ("file", "download"):
                return self.send_model_file(model)

            if len(parts) == 4 and sub == "scene":
                return self.send_model_scene(model)

            if len(parts) == 4 and sub == "thumbnail":
                return self.send_model_thumbnail(model)

            if len(parts) == 4 and sub == "materials":
                with DB_LOCK:
                    mats = ensure_model_materials(db, model_id)
                return self.send_json({"materials": mats})

            if len(parts) == 6 and sub == "materials" and parts[5] == "texture":
                slot = urllib.parse.unquote(parts[4])
                tex_path = os.path.join(MODELS_DIR, model_id, "materials", slot)
                if not os.path.exists(tex_path):
                    return self.send_json({"error": "Текстура не найдена."}, 404)
                return self.send_binary_file(tex_path, "image/png")

            if len(parts) == 4 and sub == "production":
                return self.send_json({"production": db.get("production", {}).get(model_id, {})})

            if len(parts) == 4 and sub == "components":
                return self.send_json({"items": db.get("components", {}).get(model_id, [])})

            if len(parts) == 4 and sub == "scene-notes":
                return self.send_json({
                    "notes": db.get("sceneNotes", {}).get(model_id, []),
                    "canShare": True,
                    "canCreateGuest": False,
                })

            if len(parts) == 4 and sub == "cutting-variants":
                return self.send_json({"variants": db.get("cuttingVariants", {}).get(model_id, [])})

            if len(parts) == 5 and sub == "cutting-variants":
                variant = next(
                    (v for v in db.get("cuttingVariants", {}).get(model_id, []) if v.get("id") == parts[4]),
                    None,
                )
                if not variant:
                    return self.send_json({"error": "Вариант раскроя не найден."}, 404)
                return self.send_json({"variant": variant})

            if len(parts) == 4 and sub == "public-link":
                shares = db.get("shares", {})
                token = next((t for t, info in shares.items() if info.get("modelId") == model_id), None)
                if token:
                    info = shares[token]
                    no_drawings = info.get("noDrawings", False)
                    return self.send_json({"link": {
                        "url": f"{self.get_origin()}/app.html#share/{token}",
                        "token": token,
                        "noDrawings": no_drawings,
                        "allowDownload": False if no_drawings else info.get("allowDownload", False),
                        "savedBy": info.get("savedBy", 0),
                    }})
                return self.send_json({"link": None})

            if len(parts) == 4 and sub == "embed-link":
                embeds = db.get("embeds", {})
                token = next((t for t, info in embeds.items() if info.get("modelId") == model_id), None)
                if token:
                    return self.send_json({"link": {
                        "url": f"{self.get_origin()}/app.html#share/{token}",
                        "token": token,
                    }})
                return self.send_json({"link": None})

        # Public share routes: /api/public/{token}/...
        if len(parts) >= 3 and parts[0] == "api" and parts[1] == "public":
            token = parts[2]
            db = load_db()
            model, share_info = resolve_public_model(db, token)
            if not model:
                return self.send_json({"error": "Ссылка недействительна или модель была удалена."}, 404)

            if len(parts) == 3:
                public_model = dict(model)
                if share_info:
                    no_drawings = bool(share_info.get("noDrawings", False))
                    public_model["canCreateDrawings"] = not no_drawings
                    if no_drawings or not share_info.get("allowDownload", False):
                        public_model["canDownload"] = False
                return self.send_json({"model": public_model})

            sub = parts[3]
            if len(parts) == 4 and sub == "scene":
                return self.send_model_scene(model)

            if len(parts) == 4 and sub == "thumbnail":
                return self.send_model_thumbnail(model)

            if len(parts) == 4 and sub == "materials":
                with DB_LOCK:
                    mats = ensure_model_materials(db, model["id"])
                return self.send_json({"materials": mats})

            if len(parts) == 6 and sub == "materials" and parts[5] == "texture":
                slot = urllib.parse.unquote(parts[4])
                tex_path = os.path.join(MODELS_DIR, model["id"], "materials", slot)
                if not os.path.exists(tex_path):
                    return self.send_json({"error": "Текстура не найдена."}, 404)
                return self.send_binary_file(tex_path, "image/png")

            if len(parts) == 4 and sub == "production":
                prod = db.get("production", {}).get(model["id"], {})
                return self.send_json({"production": prod if prod.get("visible", True) else {}})

            if len(parts) == 4 and sub == "components":
                return self.send_json({"items": db.get("components", {}).get(model["id"], [])})

            if len(parts) == 4 and sub == "scene-notes":
                notes = [n for n in db.get("sceneNotes", {}).get(model["id"], []) if n.get("shared")]
                return self.send_json({"notes": notes, "canShare": False, "canCreateGuest": False})

            if len(parts) == 4 and sub in ("file", "download"):
                if sub == "download" and share_info and not share_info.get("allowDownload", False):
                    return self.send_json({"error": "Владелец не разрешил скачивание исходного файла по ссылке."}, 403)
                return self.send_model_file(model)

        if path in ("/api/presence", "/api/group"):
            return self.send_json({"ok": True, "members": []})

        if path.startswith("/api/admin/"):
            return self.send_json({"ok": True, "users": [], "online": 1})

        super().do_GET()

    def do_POST(self):
        global SESSION_ACTIVE
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        parts = [p for p in path.split("/") if p]

        if path in ("/api/login", "/api/register"):
            SESSION_ACTIVE = True
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                user = db.get("user")
                if body.get("name"):
                    user["name"] = body["name"]
                if body.get("email"):
                    user["email"] = body["email"]
                save_db(db)
            return self.send_json({"user": user})

        if path == "/api/logout":
            SESSION_ACTIVE = False
            return self.send_json({"ok": True})

        # Настройки аккаунта (сочетания клавиш, язык интерфейса, формат QR)
        # в локальной копии сохраняются в базе каталога.
        if path == "/api/account/preferences":
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                preferences = db.get("accountPreferences")
                if not isinstance(preferences, dict):
                    preferences = {}
                for key in ("shortcuts", "language", "productionQr"):
                    if key in body:
                        preferences[key] = body[key]
                db["accountPreferences"] = preferences
                save_db(db)
            return self.send_json({"preferences": preferences})

        # Телеметрия скорости просмотра: локальная копия её только принимает.
        if path == "/api/viewer-performance":
            return self.send_json({"ok": True})

        if path == "/api/service-billing/support/search":
            return self.send_json({"orders": []})

        if path.startswith("/api/service-billing/"):
            return self.send_json({"error": "Локальная копия не ведёт учёт подписок."}, 404)

        if path.startswith("/api/sketch-projects"):
            return self.send_json({"error": "Проекты «Эскиза» доступны только в онлайн-сервисе."}, 404)

        # Онлайн-сценарии восстановления доступа: в локальной копии не используются.
        if path.startswith("/api/password-reset/") or path.startswith("/api/registration/"):
            return self.send_json({
                "error": "В локальной копии МЕБЕЛЬ VIEW вход выполняется без проверки пароля, поэтому восстановление недоступно."
            }, 400)

        if path == "/api/library/folders":
            body = self.read_json_body() or {}
            name = str(body.get("name") or "").strip()[:80]
            if not name:
                return self.send_json({"error": "Введите название папки."}, 400)
            with DB_LOCK:
                db = load_db()
                folder = {"id": str(uuid.uuid4()), "name": name}
                db.setdefault("folders", []).append(folder)
                save_db(db)
            return self.send_json({"folder": folder}, 201)

        if path == "/api/cutting-stock":
            body = self.read_json_body()
            item, err = self.parse_stock_payload(body)
            if err:
                return self.send_json({"error": err}, 400)
            with DB_LOCK:
                db = load_db()
                db.setdefault("cuttingStock", []).insert(0, item)
                save_db(db)
            return self.send_json({"item": item}, 201)

        if path == "/api/bazis-publish/key":
            token = hashlib.sha256(f"bazis-{time.time()}-{uuid.uuid4()}".encode()).hexdigest()[:32]
            created_at = utc_now_iso()
            with DB_LOCK:
                db = load_db()
                db["bazisPublishKey"] = {"key": token, "createdAt": created_at}
                save_db(db)
            return self.send_json({"createdAt": created_at, "key": token})

        if path == "/api/texture-library":
            raw_name = urllib.parse.unquote(self.headers.get("X-Filename", "texture.png"))
            safe_name = os.path.basename(raw_name.replace("\\", "/")).strip() or "texture.png"
            ext = os.path.splitext(safe_name)[1].lower()
            if ext not in TEXTURE_EXTS:
                safe_name += ".png"
            raw = self.read_raw_body()
            if not raw or len(raw) > 16 * 1024 * 1024:
                return self.send_json({"error": "Некорректный файл текстуры."}, 400)
            os.makedirs(TEXTURES_DIR, exist_ok=True)
            target = os.path.join(TEXTURES_DIR, safe_name)
            tmp_target = target + ".tmp"
            with open(tmp_target, "wb") as f:
                f.write(raw)
            os.replace(tmp_target, target)
            return self.send_json({"ok": True, "item": {"name": safe_name, "path": safe_name, "size": len(raw)}}, 201)

        # Model sub-resources POST
        if len(parts) >= 4 and parts[0] == "api" and parts[1] == "models":
            model_id = parts[2]
            sub = parts[3]

            if len(parts) == 4 and sub == "public-link":
                body = self.read_json_body() or {}
                no_drawings = bool(body.get("noDrawings", False))
                allow_download = False if no_drawings else bool(body.get("allowDownload", False))
                with DB_LOCK:
                    db = load_db()
                    model = find_model(db, model_id)
                    if not model:
                        return self.send_json({"error": "Модель не найдена."}, 404)
                    token = hashlib.sha256(f"{model_id}-{time.time()}".encode()).hexdigest()
                    db.setdefault("shares", {})[token] = {
                        "modelId": model_id,
                        "noDrawings": no_drawings,
                        "allowDownload": allow_download,
                        "savedBy": 0,
                        "createdAt": utc_now_iso(),
                    }
                    save_db(db)
                return self.send_json({"link": {
                    "url": f"{self.get_origin()}/app.html#share/{token}",
                    "token": token,
                    "noDrawings": no_drawings,
                    "allowDownload": allow_download,
                    "savedBy": 0,
                }})

            if len(parts) == 5 and sub == "public-link" and parts[4] == "prepare":
                db = load_db()
                model = find_model(db, model_id)
                if model and not is_scene_cache_valid(model):
                    start_scene_build(model)
                return self.send_json({"ok": True})

            if len(parts) == 4 and sub == "embed-link":
                with DB_LOCK:
                    db = load_db()
                    model = find_model(db, model_id)
                    if not model:
                        return self.send_json({"error": "Модель не найдена."}, 404)
                    embeds = db.setdefault("embeds", {})
                    token = next((t for t, info in embeds.items() if info.get("modelId") == model_id), None)
                    if not token:
                        token = hashlib.sha256(f"embed-{model_id}-{time.time()}".encode()).hexdigest()
                        embeds[token] = {"modelId": model_id, "createdAt": utc_now_iso()}
                        db.setdefault("shares", {})[token] = {
                            "modelId": model_id,
                            "allowDownload": False,
                            "savedBy": 0,
                            "createdAt": utc_now_iso(),
                        }
                        save_db(db)
                return self.send_json({"link": {
                    "url": f"{self.get_origin()}/app.html#share/{token}",
                    "token": token,
                }})

            if len(parts) == 4 and sub == "duplicate":
                with DB_LOCK:
                    db = load_db()
                    source = find_model(db, model_id)
                    if not source:
                        return self.send_json({"error": "Модель не найдена."}, 404)
                    src_path = model_file_path(source)
                    if not src_path or not os.path.exists(src_path):
                        return self.send_json({"error": "Файл модели отсутствует."}, 404)
                    new_id = str(uuid.uuid4())
                    src_dir = os.path.join(MODELS_DIR, model_id)
                    dst_dir = os.path.join(MODELS_DIR, new_id)
                    shutil.copytree(src_dir, dst_dir)
                    # Update scene.meta.json if scene.bin was copied, or clear scene.bin so modelId matches
                    clear_scene_cache(new_id)
                    now_iso = utc_now_iso()
                    copy_model = dict(source)
                    copy_model["id"] = new_id
                    copy_model["title"] = f"{source.get('title', 'Модель')} (копия)"[:160]
                    copy_model["revision"] = 1
                    copy_model["createdAt"] = now_iso
                    copy_model["updatedAt"] = now_iso
                    copy_model["hasThumbnail"] = False
                    db.setdefault("models", []).insert(0, copy_model)
                    if model_id in db.get("components", {}):
                        db["components"][new_id] = [dict(c) for c in db["components"][model_id]]
                    if model_id in db.get("materials", {}):
                        db["materials"][new_id] = [dict(m) for m in db["materials"][model_id]]
                    save_db(db)
                start_scene_build(copy_model)
                return self.send_json({"model": copy_model}, 201)

            if len(parts) == 4 and sub == "thumbnail":
                raw = self.read_raw_body()
                if not raw or len(raw) > 5 * 1024 * 1024:
                    return self.send_json({"error": "Некорректная миниатюра."}, 400)
                with DB_LOCK:
                    db = load_db()
                    model = find_model(db, model_id)
                    if not model:
                        return self.send_json({"error": "Модель не найдена."}, 404)
                    _, _, thumb_path = scene_cache_paths(model_id)
                    os.makedirs(os.path.dirname(thumb_path), exist_ok=True)
                    tmp_thumb = thumb_path + ".tmp"
                    with open(tmp_thumb, "wb") as f:
                        f.write(raw)
                    os.replace(tmp_thumb, thumb_path)
                    model["hasThumbnail"] = True
                    save_db(db)
                return self.send_json({"ok": True, "hasThumbnail": True})

            if len(parts) == 5 and sub == "embed-link" and parts[4] == "prepare":
                return self.send_json({"ok": True})

            if len(parts) == 4 and sub == "components":
                body = self.read_json_body()
                with DB_LOCK:
                    db = load_db()
                    if not find_model(db, model_id):
                        return self.send_json({"error": "Модель не найдена."}, 404)
                    items = db.setdefault("components", {}).setdefault(model_id, [])
                    if len(items) >= MAX_MANUAL_COMPONENTS:
                        return self.send_json({"error": f"Достигнут лимит ручных позиций ({MAX_MANUAL_COMPONENTS})."}, 400)
                    item, err = self.parse_component_payload(body)
                    if err:
                        return self.send_json({"error": err}, 400)
                    if any(existing.get("id") == item["id"] for existing in items):
                        item["id"] = str(uuid.uuid4())
                    items.append(item)
                    save_db(db)
                    return self.send_json({"items": items}, 201)

            if len(parts) == 4 and sub == "cutting-variants":
                body = self.read_json_body() or {}
                name = str(body.get("name") or "").strip()[:120]
                if not name:
                    return self.send_json({"error": "Укажите название варианта раскроя."}, 400)
                data = body.get("data") or {}
                with DB_LOCK:
                    db = load_db()
                    model = find_model(db, model_id)
                    if not model:
                        return self.send_json({"error": "Модель не найдена."}, 404)
                    variant = {
                        "id": str(uuid.uuid4()),
                        "name": name,
                        "status": "draft",
                        "version": 1,
                        "modelRevision": model.get("revision", 1),
                        "blockKey": data.get("blockKey"),
                        "stale": False,
                        "updatedAt": utc_now_iso(),
                        "data": data,
                    }
                    db.setdefault("cuttingVariants", {}).setdefault(model_id, []).insert(0, variant)
                    save_db(db)
                return self.send_json({"variant": variant}, 201)

            if len(parts) == 6 and sub == "cutting-variants" and parts[5] in ("reserve", "release", "apply"):
                vid, action = parts[4], parts[5]
                body = self.read_json_body() or {}
                with DB_LOCK:
                    db = load_db()
                    variants = db.setdefault("cuttingVariants", {}).setdefault(model_id, [])
                    variant = next((v for v in variants if v.get("id") == vid), None)
                    if not variant:
                        return self.send_json({"error": "Вариант раскроя не найден."}, 404)
                    if body.get("version") is not None and variant.get("version") != body.get("version"):
                        return self.send_json({"error": "Вариант раскроя был изменён."}, 409)
                    stock_items = db.setdefault("cuttingStock", [])
                    if action == "reserve":
                        for req in body.get("items") or []:
                            s = next((x for x in stock_items if x["id"] == req.get("id")), None)
                            qty = int(req.get("quantity", 0))
                            if not s or s["available"] < qty:
                                return self.send_json({"error": "Недостаточно заготовок на складе."}, 409)
                        for req in body.get("items") or []:
                            s = next(x for x in stock_items if x["id"] == req.get("id"))
                            qty = int(req.get("quantity", 0))
                            s["reserved"] = s.get("reserved", 0) + qty
                            s["available"] = max(0, s["quantity"] - s["reserved"])
                            s["version"] = s.get("version", 1) + 1
                        variant["reservedItems"] = body.get("items") or []
                        variant["status"] = "reserved"
                    elif action == "release":
                        for req in variant.get("reservedItems") or []:
                            s = next((x for x in stock_items if x["id"] == req.get("id")), None)
                            if s:
                                qty = int(req.get("quantity", 0))
                                s["reserved"] = max(0, s.get("reserved", 0) - qty)
                                s["available"] = max(0, s["quantity"] - s["reserved"])
                                s["version"] = s.get("version", 1) + 1
                        variant["reservedItems"] = []
                        variant["status"] = "draft"
                    elif action == "apply":
                        for req in variant.get("reservedItems") or []:
                            s = next((x for x in stock_items if x["id"] == req.get("id")), None)
                            if s:
                                qty = int(req.get("quantity", 0))
                                s["reserved"] = max(0, s.get("reserved", 0) - qty)
                                s["quantity"] = max(0, s["quantity"] - qty)
                                s["available"] = max(0, s["quantity"] - s["reserved"])
                                s["version"] = s.get("version", 1) + 1
                        for leftover in body.get("leftovers") or []:
                            item, err = self.parse_stock_payload(leftover)
                            if item and not err:
                                stock_items.insert(0, item)
                        variant["reservedItems"] = []
                        variant["status"] = "applied"
                    variant["version"] = variant.get("version", 1) + 1
                    variant["updatedAt"] = utc_now_iso()
                    save_db(db)
                return self.send_json({"variant": variant})

            if len(parts) == 6 and sub == "materials" and parts[5] == "texture":
                slot = urllib.parse.unquote(parts[4])
                raw = self.read_raw_body()
                if not raw:
                    return self.send_json({"error": "Пустой файл текстуры."}, 400)
                mat_dir = os.path.join(MODELS_DIR, model_id, "materials")
                os.makedirs(mat_dir, exist_ok=True)
                with open(os.path.join(mat_dir, slot), "wb") as f:
                    f.write(raw)
                with DB_LOCK:
                    db = load_db()
                    mats = db.setdefault("materials", {}).setdefault(model_id, [])
                    entry = next((m for m in mats if m.get("slot") == slot), None)
                    if not entry:
                        entry = {"slot": slot, "name": slot}
                        mats.append(entry)
                    entry["hasTexture"] = True
                    entry["mode"] = "texture"
                    entry["filename"] = urllib.parse.unquote(self.headers.get("X-Filename", slot))
                    entry["textureVersion"] = entry.get("textureVersion", 0) + 1
                    if self.headers.get("X-Texture-Width"):
                        entry["scaleWidth"] = float(self.headers.get("X-Texture-Width"))
                    if self.headers.get("X-Texture-Height"):
                        entry["scaleHeight"] = float(self.headers.get("X-Texture-Height"))
                    if self.headers.get("X-Texture-Rotation"):
                        entry["rotation"] = int(float(self.headers.get("X-Texture-Rotation")))
                    if self.headers.get("X-Texture-Mapping"):
                        entry["mapping"] = self.headers.get("X-Texture-Mapping")
                    save_db(db)
                return self.send_json({"ok": True, "textureVersion": entry["textureVersion"]})

        # Upload new model: POST /api/models
        if path == "/api/models":
            raw_filename = self.headers.get("X-Filename", "model.b3d")
            filename = urllib.parse.unquote(raw_filename)
            price = self.headers.get("X-Model-Price", None)
            raw = self.read_raw_body()
            if not raw:
                return self.send_json({"error": "Пустой файл."}, 400)

            model_id = str(uuid.uuid4())
            model_dir = os.path.join(MODELS_DIR, model_id)
            os.makedirs(model_dir, exist_ok=True)
            file_path = os.path.join(model_dir, filename)
            with open(file_path, "wb") as f:
                f.write(raw)

            title = filename
            if title.lower().endswith((".b3d", ".sto", ".~sto")):
                title = title.rsplit(".", 1)[0]

            source_fmt = "pro100" if filename.lower().endswith((".sto", ".~sto")) else "b3d"
            now_iso = utc_now_iso()
            new_model = {
                "id": model_id,
                "title": title,
                "filename": filename,
                "sourceFormat": source_fmt,
                "revision": 1,
                "bytes": len(raw),
                "createdAt": now_iso,
                "updatedAt": now_iso,
                "isOwn": True,
                "canManage": True,
                "canDownload": True,
                "canCreateDrawings": True,
                "inLibrary": True,
                "hasThumbnail": False,
                "priceKopecks": parse_price_kopecks(price),
                "ownerName": "Главный Конструктор",
                "isBookmarked": False,
            }

            with DB_LOCK:
                db = load_db()
                db.setdefault("models", []).insert(0, new_model)
                save_db(db)

            start_scene_build(new_model)
            return self.send_json({"model": new_model}, 201)

        if path.startswith("/api/public/") and path.endswith("/save") and len(parts) >= 4:
            token = parts[2]
            db = load_db()
            model, _ = resolve_public_model(db, token)
            return self.send_json({"modelId": model["id"] if model else token})

        if path == "/api/presence":
            return self.send_json({"ok": True})

        return self.send_json({"ok": True})

    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        parts = [p for p in path.split("/") if p]

        # Save prices: PUT /api/prices
        if path == "/api/prices":
            body = self.read_json_body() or {}
            prices = load_prices()
            for num_key in ("markupPercent", "workPerPart", "assemblyCost", "deliveryCost"):
                if num_key in body:
                    try:
                        val = float(body[num_key])
                        if math.isfinite(val) and 0 <= val <= 100000000:
                            prices[num_key] = round(val, 2)
                    except (TypeError, ValueError):
                        pass
            if "companyName" in body:
                prices["companyName"] = str(body["companyName"] or "").strip()[:160]
            if isinstance(body.get("items"), dict):
                cleaned_items = {}
                for k, v in body["items"].items():
                    if not isinstance(k, str) or not k.strip():
                        continue
                    try:
                        val = float(v)
                        if math.isfinite(val) and 0 <= val <= 100000000:
                            cleaned_items[k[:300]] = round(val, 2)
                    except (TypeError, ValueError):
                        pass
                prices["items"] = cleaned_items
            save_prices(prices)
            return self.send_json({"prices": prices})

        # Save document templates: PUT /api/document-templates
        if path == "/api/document-templates":
            body = self.read_json_body() or {}
            raw_list = body.get("templates")
            if not isinstance(raw_list, list):
                return self.send_json({"error": "Некорректный список шаблонов."}, 400)
            cleaned = []
            for entry in raw_list[:50]:
                if isinstance(entry, dict) and isinstance(entry.get("name"), str) and entry["name"].strip() and isinstance(entry.get("settings"), dict):
                    cleaned.append({"name": entry["name"].strip()[:80], "settings": entry["settings"]})
            with DB_LOCK:
                db = load_db()
                db["documentTemplates"] = cleaned
                save_db(db)
            return self.send_json({"templates": cleaned})

        # Update model file: PUT /api/models/{id}/file
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "models" and parts[3] == "file":
            model_id = parts[2]
            raw_filename = self.headers.get("X-Filename", "")
            filename = urllib.parse.unquote(raw_filename) if raw_filename else None
            raw = self.read_raw_body()
            if not raw:
                return self.send_json({"error": "Пустой файл."}, 400)
            with DB_LOCK:
                db = load_db()
                model = find_model(db, model_id)
                if not model:
                    return self.send_json({"error": "Модель не найдена."}, 404)
                target_name = filename or model["filename"]
                model_dir = os.path.join(MODELS_DIR, model_id)
                os.makedirs(model_dir, exist_ok=True)
                old_path = os.path.join(model_dir, model["filename"])
                new_path = os.path.join(model_dir, target_name)
                if old_path != new_path and os.path.exists(old_path):
                    os.remove(old_path)
                with open(new_path, "wb") as f:
                    f.write(raw)
                model["filename"] = target_name
                model["bytes"] = len(raw)
                model["revision"] = model.get("revision", 1) + 1
                model["updatedAt"] = utc_now_iso()
                model["hasThumbnail"] = False
                for v in db.get("cuttingVariants", {}).get(model_id, []):
                    if v.get("modelRevision") != model["revision"]:
                        v["stale"] = True
                clear_scene_cache(model_id)
                save_db(db)
            start_scene_build(model)
            return self.send_json({"model": model})

        # Assign model folder: PUT /api/library/models/{id}/folder
        if len(parts) == 5 and parts[0] == "api" and parts[1] == "library" and parts[2] == "models" and parts[4] == "folder":
            model_id = parts[3]
            body = self.read_json_body() or {}
            folder_id = body.get("folderId") or None
            with DB_LOCK:
                db = load_db()
                model = find_model(db, model_id)
                if not model:
                    return self.send_json({"error": "Модель не найдена."}, 404)
                if folder_id and not any(f.get("id") == folder_id for f in db.get("folders", [])):
                    return self.send_json({"error": "Папка не найдена."}, 404)
                model["folderId"] = folder_id
                save_db(db)
            return self.send_json({"folderId": folder_id})

        # Update cutting stock: PUT /api/cutting-stock/{id}
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "cutting-stock":
            stock_id = parts[2]
            body = self.read_json_body()
            with DB_LOCK:
                db = load_db()
                items = db.setdefault("cuttingStock", [])
                idx = next((i for i, row in enumerate(items) if row.get("id") == stock_id), None)
                if idx is None:
                    return self.send_json({"error": "Заготовка не найдена."}, 404)
                existing = items[idx]
                if body and body.get("version") is not None and existing.get("version") != body.get("version"):
                    return self.send_json({"error": "Запись на складе была изменена."}, 409)
                updated, err = self.parse_stock_payload(body, existing=existing)
                if err:
                    return self.send_json({"error": err}, 400)
                items[idx] = updated
                save_db(db)
            return self.send_json({"item": updated})

        # Update cutting variant: PUT /api/models/{id}/cutting-variants/{vid}
        if len(parts) == 5 and parts[0] == "api" and parts[1] == "models" and parts[3] == "cutting-variants":
            model_id, vid = parts[2], parts[4]
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                variants = db.setdefault("cuttingVariants", {}).setdefault(model_id, [])
                variant = next((v for v in variants if v.get("id") == vid), None)
                if not variant:
                    return self.send_json({"error": "Вариант раскроя не найден."}, 404)
                if body.get("version") is not None and variant.get("version") != body.get("version"):
                    return self.send_json({"error": "Вариант раскроя был изменён."}, 409)
                if body.get("name"):
                    variant["name"] = str(body["name"]).strip()[:120]
                if "data" in body:
                    variant["data"] = body["data"]
                variant["version"] = variant.get("version", 1) + 1
                variant["updatedAt"] = utc_now_iso()
                save_db(db)
            return self.send_json({"variant": variant})

        # Save scene note: PUT /api/models/{id}/scene-notes/{note_id}
        if len(parts) == 5 and parts[0] == "api" and parts[1] == "models" and parts[3] == "scene-notes":
            model_id, note_id = parts[2], parts[4]
            body = self.read_json_body() or {}
            note_text = str(body.get("body") or "").strip()[:1000]
            if not note_text:
                return self.send_json({"error": "Введите текст заметки."}, 400)
            with DB_LOCK:
                db = load_db()
                if not find_model(db, model_id):
                    return self.send_json({"error": "Модель не найдена."}, 404)
                notes = db.setdefault("sceneNotes", {}).setdefault(model_id, [])
                idx = next((i for i, n in enumerate(notes) if n.get("id") == note_id), None)
                now_ms = int(time.time() * 1000)
                if idx is None:
                    note = {
                        "id": note_id,
                        "version": 1,
                        "revision": body.get("revision", 1),
                        "anchor": body.get("anchor"),
                        "body": note_text,
                        "shared": bool(body.get("shared", False)),
                        "canEdit": True,
                        "source": "owner",
                        "createdAtMs": now_ms,
                    }
                    notes.append(note)
                else:
                    existing = notes[idx]
                    if body.get("version") is not None and existing.get("version") != body.get("version"):
                        return self.send_json({"error": "Заметка была изменена."}, 409)
                    existing["revision"] = body.get("revision", existing.get("revision", 1))
                    if body.get("anchor") is not None:
                        existing["anchor"] = body["anchor"]
                    existing["body"] = note_text
                    if "shared" in body:
                        existing["shared"] = bool(body["shared"])
                    existing["version"] = existing.get("version", 1) + 1
                save_db(db)
            return self.send_json({"notes": notes, "canShare": True, "canCreateGuest": False})

        # Mark scene note notification read
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "scene-note-notifications":
            model_id, note_id = parts[2], parts[3]
            with DB_LOCK:
                db = load_db()
                for note in db.get("sceneNotes", {}).get(model_id, []):
                    if note.get("id") == note_id:
                        note["readAt"] = int(time.time() * 1000)
                save_db(db)
            return self.send_json({"ok": True})

        # Save production stage: PUT /api/models/{id}/production
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "models" and parts[3] == "production":
            model_id = parts[2]
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                if not find_model(db, model_id):
                    return self.send_json({"error": "Модель не найдена."}, 404)
                prod = db.setdefault("production", {}).setdefault(model_id, {})
                prod["stage"] = str(body.get("stage") or "").strip()[:120]
                prod["note"] = str(body.get("note") or "").strip()[:2000]
                prod["visible"] = bool(body.get("visible", True))
                prod["version"] = prod.get("version", 0) + 1
                prod["updatedAt"] = utc_now_iso()
                save_db(db)
            return self.send_json({"production": prod})

        return self.send_json({"ok": True})

    def do_PATCH(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        parts = [p for p in path.split("/") if p]

        # Сохранение настроек аккаунта: PATCH /api/account/preferences
        if path == "/api/account/preferences":
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                preferences = db.get("accountPreferences")
                if not isinstance(preferences, dict):
                    preferences = {}
                for key in ("shortcuts", "language", "productionQr"):
                    if key in body:
                        preferences[key] = body[key]
                db["accountPreferences"] = preferences
                save_db(db)
            return self.send_json({"preferences": preferences})

        # Rename folder: PATCH /api/library/folders/{id}
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "library" and parts[2] == "folders":
            folder_id = parts[3]
            body = self.read_json_body() or {}
            name = str(body.get("name") or "").strip()[:80]
            if not name:
                return self.send_json({"error": "Введите название папки."}, 400)
            with DB_LOCK:
                db = load_db()
                folder = next((f for f in db.get("folders", []) if f.get("id") == folder_id), None)
                if not folder:
                    return self.send_json({"error": "Папка не найдена."}, 404)
                folder["name"] = name
                save_db(db)
            return self.send_json({"folder": folder})

        # Rename model: PATCH /api/models/{id}
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "models":
            model_id = parts[2]
            body = self.read_json_body() or {}
            title = str(body.get("title") or "").strip()[:160]
            if not title:
                return self.send_json({"error": "Введите название модели."}, 400)
            with DB_LOCK:
                db = load_db()
                model = find_model(db, model_id)
                if not model:
                    return self.send_json({"error": "Модель не найдена."}, 404)
                model["title"] = title
                model["updatedAt"] = utc_now_iso()
                save_db(db)
            return self.send_json({"model": model})

        # Update model price: PATCH /api/models/{id}/price
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "models" and parts[3] == "price":
            model_id = parts[2]
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                model = find_model(db, model_id)
                if not model:
                    return self.send_json({"error": "Модель не найдена."}, 404)
                model["priceKopecks"] = parse_price_kopecks(body.get("priceRoubles"))
                save_db(db)
            return self.send_json({"model": model})

        # Update material appearance / texture metadata
        if len(parts) == 6 and parts[0] == "api" and parts[1] == "models" and parts[3] == "materials":
            model_id, slot, prop = parts[2], urllib.parse.unquote(parts[4]), parts[5]
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                if not find_model(db, model_id):
                    return self.send_json({"error": "Модель не найдена."}, 404)
                mats = db.setdefault("materials", {}).setdefault(model_id, [])
                entry = next((m for m in mats if m.get("slot") == slot), None)
                if not entry:
                    entry = {"slot": slot, "name": slot}
                    mats.append(entry)
                if prop == "appearance":
                    if "mode" in body:
                        entry["mode"] = body["mode"]
                    if "color" in body:
                        entry["color"] = body["color"]
                elif prop == "texture":
                    for k in ("scaleWidth", "scaleHeight", "rotation", "mapping"):
                        if k in body:
                            entry[k] = body[k]
                save_db(db)
            return self.send_json({"ok": True, "material": entry})

        # Update manual component: PATCH /api/models/{id}/components/{item_id}
        if len(parts) == 5 and parts[0] == "api" and parts[1] == "models" and parts[3] == "components":
            model_id, item_id = parts[2], parts[4]
            body = self.read_json_body()
            if body is None:
                return self.send_json({"error": "Некорректный формат данных."}, 400)
            with DB_LOCK:
                db = load_db()
                if not find_model(db, model_id):
                    return self.send_json({"error": "Модель не найдена."}, 404)
                items = db.setdefault("components", {}).setdefault(model_id, [])
                idx = next((i for i, item in enumerate(items) if item.get("id") == item_id), None)
                if idx is None:
                    return self.send_json({"error": "Позиция не найдена."}, 404)
                existing = items[idx]
                req_rev = body.get("revision")
                if req_rev is not None and existing.get("revision") != req_rev:
                    return self.send_json({"error": "Позиция была изменена. Обновите список."}, 409)
                updated, err = self.parse_component_payload(body, existing=existing)
                if err:
                    return self.send_json({"error": err}, 400)
                items[idx] = updated
                save_db(db)
                return self.send_json({"items": items})

        # Update public link settings: PATCH /api/models/{id}/public-link
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "models" and parts[3] == "public-link":
            model_id = parts[2]
            body = self.read_json_body() or {}
            with DB_LOCK:
                db = load_db()
                shares = db.setdefault("shares", {})
                token = next((t for t, info in shares.items() if info.get("modelId") == model_id), None)
                if not token:
                    return self.send_json({"error": "Ссылка не найдена."}, 404)
                if "noDrawings" in body:
                    shares[token]["noDrawings"] = bool(body["noDrawings"])
                    if shares[token]["noDrawings"]:
                        shares[token]["allowDownload"] = False
                if "allowDownload" in body and not shares[token].get("noDrawings", False):
                    shares[token]["allowDownload"] = bool(body["allowDownload"])
                save_db(db)
            no_drawings = shares[token].get("noDrawings", False)
            return self.send_json({"link": {
                "url": f"{self.get_origin()}/app.html#share/{token}",
                "token": token,
                "noDrawings": no_drawings,
                "allowDownload": False if no_drawings else shares[token].get("allowDownload", False),
                "savedBy": shares[token].get("savedBy", 0),
            }})

        return self.send_json({"ok": True})

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        parts = [p for p in path.split("/") if p]

        # Убрать чужую модель из своей библиотеки: DELETE /api/library/{id}
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "library":
            model_id = parts[2]
            with DB_LOCK:
                db = load_db()
                model = find_model(db, model_id)
                if not model:
                    return self.send_json({"error": "Модель не найдена."}, 404)
                model["inLibrary"] = False
                model["isBookmarked"] = False
                save_db(db)
            return self.send_json({"ok": True})

        if path.startswith("/api/sketch-projects"):
            return self.send_json({"error": "Проекты «Эскиза» доступны только в онлайн-сервисе."}, 404)


        if path == "/api/bazis-publish/key":
            with DB_LOCK:
                db = load_db()
                db["bazisPublishKey"] = None
                save_db(db)
            return self.send_json({"createdAt": None})

        # Delete folder: DELETE /api/library/folders/{id}
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "library" and parts[2] == "folders":
            folder_id = parts[3]
            with DB_LOCK:
                db = load_db()
                db["folders"] = [f for f in db.get("folders", []) if f.get("id") != folder_id]
                for m in db.get("models", []):
                    if m.get("folderId") == folder_id:
                        m.pop("folderId", None)
                save_db(db)
            return self.send_json({"ok": True})

        # Delete cutting stock: DELETE /api/cutting-stock/{id}
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "cutting-stock":
            stock_id = parts[2]
            with DB_LOCK:
                db = load_db()
                items = db.setdefault("cuttingStock", [])
                db["cuttingStock"] = [row for row in items if row.get("id") != stock_id]
                save_db(db)
            return self.send_json({"ok": True})

        # Delete cutting variant: DELETE /api/models/{id}/cutting-variants/{vid}
        if len(parts) == 5 and parts[0] == "api" and parts[1] == "models" and parts[3] == "cutting-variants":
            model_id, vid = parts[2], parts[4]
            with DB_LOCK:
                db = load_db()
                variants = db.setdefault("cuttingVariants", {}).setdefault(model_id, [])
                db["cuttingVariants"][model_id] = [v for v in variants if v.get("id") != vid]
                save_db(db)
            return self.send_json({"ok": True})

        # Delete scene note: DELETE /api/models/{id}/scene-notes/{note_id}[/guest]
        if len(parts) in (5, 6) and parts[0] == "api" and parts[1] == "models" and parts[3] == "scene-notes":
            model_id, note_id = parts[2], parts[4]
            with DB_LOCK:
                db = load_db()
                notes = db.setdefault("sceneNotes", {}).setdefault(model_id, [])
                db["sceneNotes"][model_id] = [n for n in notes if n.get("id") != note_id]
                save_db(db)
            return self.send_json({"notes": db["sceneNotes"][model_id], "canShare": True, "canCreateGuest": False})

        # Delete manual component: DELETE /api/models/{id}/components/{item_id}
        if len(parts) == 5 and parts[0] == "api" and parts[1] == "models" and parts[3] == "components":
            model_id, item_id = parts[2], parts[4]
            body = self.read_json_body()
            with DB_LOCK:
                db = load_db()
                if not find_model(db, model_id):
                    return self.send_json({"error": "Модель не найдена."}, 404)
                items = db.setdefault("components", {}).setdefault(model_id, [])
                idx = next((i for i, item in enumerate(items) if item.get("id") == item_id), None)
                if idx is None:
                    return self.send_json({"error": "Позиция не найдена."}, 404)
                req_rev = body.get("revision") if isinstance(body, dict) else None
                if req_rev is not None and items[idx].get("revision") != req_rev:
                    return self.send_json({"error": "Позиция была изменена. Обновите список."}, 409)
                items.pop(idx)
                save_db(db)
                return self.send_json({"items": items})

        # Revoke public link: DELETE /api/models/{id}/public-link
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "models" and parts[3] == "public-link":
            model_id = parts[2]
            with DB_LOCK:
                db = load_db()
                shares = db.setdefault("shares", {})
                for t in [t for t, info in shares.items() if info.get("modelId") == model_id]:
                    del shares[t]
                save_db(db)
            return self.send_json({"ok": True})

        # Revoke embed link: DELETE /api/models/{id}/embed-link
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "models" and parts[3] == "embed-link":
            model_id = parts[2]
            with DB_LOCK:
                db = load_db()
                embeds = db.setdefault("embeds", {})
                shares = db.setdefault("shares", {})
                for t in [t for t, info in embeds.items() if info.get("modelId") == model_id]:
                    del embeds[t]
                    shares.pop(t, None)
                save_db(db)
            return self.send_json({"ok": True})

        # Delete model: DELETE /api/models/{id}
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "models":
            model_id = parts[2]
            with DB_LOCK:
                db = load_db()
                db["models"] = [m for m in db.get("models", []) if m.get("id") != model_id]
                for key in ("shares", "embeds"):
                    mapping = db.get(key, {})
                    for t in [t for t, info in mapping.items() if info.get("modelId") == model_id]:
                        del mapping[t]
                for key in ("components", "sceneNotes", "cuttingVariants", "production", "materials"):
                    db.get(key, {}).pop(model_id, None)
                save_db(db)

            model_dir = os.path.join(MODELS_DIR, model_id)
            if os.path.exists(model_dir):
                shutil.rmtree(model_dir, ignore_errors=True)

            return self.send_json({"ok": True})

        return self.send_json({"ok": True})


class MebelHTTPServer(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True
    allow_reuse_address = True


def run(port=8080):
    server_address = ("0.0.0.0", port)
    httpd = MebelHTTPServer(server_address, MebelViewHandler)
    threading.Thread(target=prebuild_missing_scenes, daemon=True).start()
    print("=====================================================")
    print("  МЕБЕЛЬ VIEW - Локальное приложение и каталог 3D")
    print(f"  Локальный доступ: http://localhost:{port}/app.html#library")
    print("  Для выхода закройте это окно консоли.")
    print("=====================================================")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер остановлен.")
        httpd.server_close()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    run(port)
