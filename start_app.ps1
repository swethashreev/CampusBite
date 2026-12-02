# Launch CampusBite Backend (FastAPI) and Frontend (Vite React)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting CampusBite Backend on http://127.0.0.1:8000 ..." -ForegroundColor DarkYellow
$backendJob = Start-Process -FilePath "$root\backend\.venv\Scripts\python.exe" `
  -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload" `
  -WorkingDirectory "$root\backend" `
  -PassThru

Write-Host "Starting CampusBite Frontend on http://localhost:5173 ..." -ForegroundColor Green
$frontendJob = Start-Process -FilePath "npm.cmd" `
  -ArgumentList "run", "dev" `
  -WorkingDirectory "$root\frontend" `
  -PassThru

Write-Host "`nCampusBite is running!" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:5173"
Write-Host "  Backend API Docs: http://127.0.0.1:8000/docs"
Write-Host "  Student Demo: 22CS101 / Student@123"
Write-Host "  Admin Demo:   ADMIN001 / Admin@123"
Write-Host "`nPress Ctrl+C or close the spawned windows to stop."
