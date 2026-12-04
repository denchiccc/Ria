import os
import shutil
import uuid
import json
import time

STORAGE_DIR = "C:/Users/Den/Documents/RIA/storage"
MODELS_DIR = os.path.join(STORAGE_DIR, "models")
DB_FILE = os.path.join(STORAGE_DIR, "database.json")
BAZIS_AUTOSAVE = "C:/Users/Den/Documents/Bazis/Autosave"

os.makedirs(MODELS_DIR, exist_ok=True)

models = []

# Discover b3d files
if os.path.exists(BAZIS_AUTOSAVE):
    for f in os.listdir(BAZIS_AUTOSAVE):
        if f.lower().endswith(".b3d"):
            source_path = os.path.join(BAZIS_AUTOSAVE, f)
            size = os.path.getsize(source_path)
            
            # Clean title
            title = f[:-4]
            if title.startswith("AutoSave") and "_" in title:
                title = title.split("_", 1)[1]
            title = title.strip()
            
            model_id = str(uuid.uuid4())
            target_model_dir = os.path.join(MODELS_DIR, model_id)
            os.makedirs(target_model_dir, exist_ok=True)
            
            clean_filename = f
            target_file_path = os.path.join(target_model_dir, clean_filename)
            shutil.copy2(source_path, target_file_path)
            
            now_iso = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())
            
            model_record = {
                "id": model_id,
                "title": title,
                "filename": clean_filename,
                "sourceFormat": "b3d",
                "revision": 1,
                "bytes": size,
                "createdAt": now_iso,
                "updatedAt": now_iso,
                "isOwn": True,
                "canManage": True,
                "canDownload": True,
                "inLibrary": True,
                "hasThumbnail": False,
                "priceKopecks": None,
                "ownerName": "Главный Конструктор",
                "isBookmarked": False
            }
            models.append(model_record)
            print(f"Added model: {title} ({size} bytes)")

db_data = {
    "models": models,
    "user": {
        "id": "admin-1",
        "name": "Главный Конструктор",
        "email": "den@bazis.local",
        "role": "constructor",
        "isAdmin": True,
        "approvalStatus": "approved"
    }
}

with open(DB_FILE, "w", encoding="utf-8") as fp:
    json.dump(db_data, fp, ensure_ascii=False, indent=2)

print(f"Initialized database with {len(models)} models at {DB_FILE}")

