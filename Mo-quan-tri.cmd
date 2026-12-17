@echo off
cd /d "%~dp0"
set PORT=4196
set DATA_DIR=
node -e "fetch('http://127.0.0.1:4196/admin').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 goto open
start "Minh Tien" /min node server.cjs
timeout /t 2 /nobreak >nul
:open
start "" http://127.0.0.1:4196/admin

