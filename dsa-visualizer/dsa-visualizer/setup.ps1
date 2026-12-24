$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (!(Test-Path .env)) {
    Copy-Item .env.example .env
    Write-Host "Da tao .env. Hay dien DATABASE_URL va NEXTAUTH_SECRET roi chay lai script nay."
    exit 0
}

npm run setup
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Hoan tat. Chay 'npm run dev' va mo http://localhost:3000"
