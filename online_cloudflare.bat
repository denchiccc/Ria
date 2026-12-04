@echo off
@chcp 65001 >nul
cd /d "%~dp0"
title MebelView Cloudflare Tunnel (Прямая ссылка для клиентов)

echo ==========================================================
echo   MebelView - Прямая ссылка для клиентов (Cloudflare)
echo ==========================================================
echo.
echo Преимущество Cloudflare: ссылка открывается у клиента СРАЗУ,
echo без подтверждения IP-адресов и предупреждений.
echo.

if not exist cloudflared.exe (
    echo Скачиваем утилиту Cloudflare (однократно, ~50 МБ)...
    powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object System.Net.WebClient).DownloadFile('https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe', 'cloudflared.exe')"
    echo Загрузка завершена!
    echo.
)

echo Запуск прямого туннеля для порта 8080...
echo После подключения «Поделиться ссылкой» автоматически использует внешний адрес!
echo.
python tools/run_tunnel.py 8080

pause

