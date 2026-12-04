@echo off
@chcp 65001 >nul
title MebelView Online Tunnel

echo ==========================================================
echo   MebelView - Онлайн доступ для клиентов
echo ==========================================================
echo.
echo Внимание: start.bat должен быть запущен!
echo Генерируем защищенную интернет-ссылку...
echo.

npx --yes localtunnel --port 8080

pause
