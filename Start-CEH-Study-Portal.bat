@echo off
title CEH Master Academy Study Portal (Port 4001)
cd /d "%~dp0"

echo ===================================================
echo     CEH MASTER ACADEMY - STUDY PORTAL SERVER
echo ===================================================
echo.
echo Starting dual-stack web server on Port 4001...
echo.
echo Access URLs:
echo   -> http://localhost:4001
echo   -> http://127.0.0.1:4001
echo.
echo Press Ctrl+C in this terminal to stop the server anytime.
echo ===================================================
echo.

python server.py
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Python failed to start or server stopped with an error.
    pause
)
