@echo off
setlocal
cd /d "%~dp0"
node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22 || a===22 && b>=13 ? 0 : 1)"
if errorlevel 1 (
  echo Please install Node.js 24 LTS and reopen this file.
  pause
  exit /b 1
)
if not exist "node_modules\.shadow-installed" (
  call npm ci --ignore-scripts --no-audit
  if errorlevel 1 (
    echo Installation failed. Check your internet connection.
    pause
    exit /b 1
  )
  echo installed>node_modules\.shadow-installed
)
call npm start
pause
