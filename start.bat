@echo off
@chcp 65001 > nul
cd /d "%~dp0"
title MebelView Local

echo ====================================================
echo   Запуск локального приложения МЕБЕЛЬ VIEW
echo ====================================================
echo.
echo Открытие браузера: http://localhost:8080/app.html#library
echo.

start "" "http://localhost:8080/app.html#library"

netstat -ano | findstr /R ":8080 .*LISTENING" > nul
if %errorlevel%==0 (
    echo Сервер уже запущен на порту 8080.
    timeout /t 3 > nul
    exit /b 0
)

echo Для остановки закройте это окно.
echo.
python server.py 8080

pause
