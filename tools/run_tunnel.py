import os
import re
import sys
import subprocess

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORAGE_DIR = os.path.join(BASE_DIR, "storage")
TUNNEL_URL_FILE = os.path.join(STORAGE_DIR, "tunnel_url.txt")
CLOUDFLARED = os.path.join(BASE_DIR, "cloudflared.exe")
URL_RE = re.compile(r"https://[a-zA-Z0-9.-]+\.trycloudflare\.com")


def clear_tunnel_file():
    if os.path.exists(TUNNEL_URL_FILE):
        try:
            os.remove(TUNNEL_URL_FILE)
        except OSError:
            pass


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    os.makedirs(STORAGE_DIR, exist_ok=True)
    clear_tunnel_file()

    if not os.path.exists(CLOUDFLARED):
        print("Не найден cloudflared.exe. Запустите online_cloudflare.bat для скачивания.")
        sys.exit(1)

    proc = subprocess.Popen(
        [CLOUDFLARED, "tunnel", "--url", f"http://localhost:{port}"],
        cwd=BASE_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
    )

    saved_url = None
    try:
        for line in proc.stdout:
            print(line, end="", flush=True)
            if not saved_url:
                m = URL_RE.search(line)
                if m:
                    saved_url = m.group(0).rstrip("/")
                    with open(TUNNEL_URL_FILE, "w", encoding="utf-8") as f:
                        f.write(saved_url)
                    print("\n==========================================================")
                    print(f"  Внешняя ссылка активна: {saved_url}/app.html#library")
                    print("  «Поделиться ссылкой» теперь автоматически использует её.")
                    print("==========================================================\n", flush=True)
        proc.wait()
    except KeyboardInterrupt:
        proc.terminate()
    finally:
        clear_tunnel_file()


if __name__ == "__main__":
    main()

