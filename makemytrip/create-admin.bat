@echo off
setlocal
set ADMIN_USER_ENABLED=true
set APP_DATA_SEED_ENABLED=true
set ADMIN_BOOTSTRAP_REQUESTED=true

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-backend.ps1"
exit /b %ERRORLEVEL%
