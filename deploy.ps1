# Quick deploy script - validates, builds (cached), and deploys in one command
# Usage: .\deploy.ps1

Write-Host "=== Validating template ===" -ForegroundColor Cyan
sam validate
if ($LASTEXITCODE -ne 0) {
    Write-Host "Validation failed! Fix the template errors above." -ForegroundColor Red
    exit 1
}

Write-Host "`n=== Building (cached) ===" -ForegroundColor Cyan
sam build --cached
if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed!" -ForegroundColor Red
    exit 1
}

Write-Host "`n=== Deploying ===" -ForegroundColor Cyan
sam deploy --no-confirm-changeset
if ($LASTEXITCODE -ne 0) {
    Write-Host "Deploy failed!" -ForegroundColor Red
    exit 1
}

Write-Host "`n=== Done! ===" -ForegroundColor Green
