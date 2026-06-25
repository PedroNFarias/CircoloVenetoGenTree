# Script para iniciar o programa completo (Backend + Frontend)
# Executa Backend e Frontend em terminais separados

Write-Host "Iniciando Circolo Veneto Gen Tree..." -ForegroundColor Green
Write-Host ""

# Verifica se os diretórios existem
if (-not (Test-Path "backend")) {
    Write-Host "Erro: Diretório 'backend' não encontrado!" -ForegroundColor Red
    Read-Host "Pressione Enter para sair"
    exit 1
}

if (-not (Test-Path "frontend")) {
    Write-Host "Erro: Diretório 'frontend' não encontrado!" -ForegroundColor Red
    Read-Host "Pressione Enter para sair"
    exit 1
}

Write-Host "Instalando dependências (se necessário)..." -ForegroundColor Yellow

# Verifica e instala dependências do backend
if (-not (Test-Path "backend/node_modules")) {
    Write-Host "Instalando dependências do backend..." -ForegroundColor Cyan
    Push-Location backend
    npm install
    Pop-Location
}

# Verifica e instala dependências do frontend
if (-not (Test-Path "frontend/node_modules")) {
    Write-Host "Instalando dependências do frontend..." -ForegroundColor Cyan
    Push-Location frontend
    npm install
    Pop-Location
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Iniciando Backend e Frontend..." -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Inicia o Backend em um novo terminal PowerShell
Write-Host "Iniciando Backend..." -ForegroundColor Cyan
$backendProcess = Start-Process powershell -ArgumentList "-NoExit -Command `"cd '$($PWD)\backend'; npm run dev`"" -PassThru

# Aguarda um pouco para o backend iniciar
Start-Sleep -Seconds 3

# Inicia o Frontend em um novo terminal PowerShell
Write-Host "Iniciando Frontend..." -ForegroundColor Cyan
$frontendProcess = Start-Process powershell -ArgumentList "-NoExit -Command `"cd '$($PWD)\frontend'; npm start`"" -PassThru

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "✓ Backend iniciado em um terminal separado" -ForegroundColor Green
Write-Host "✓ Frontend iniciado em um terminal separado" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "Acesse o aplicativo em: " -NoNewline
Write-Host "http://localhost:4200" -ForegroundColor Yellow
Write-Host "API Backend em: " -NoNewline
Write-Host "http://localhost:3000" -ForegroundColor Yellow
Write-Host "(ou conforme configurado no .env)" -ForegroundColor Gray
Write-Host ""

# Aguarda até que os processos terminem
Wait-Process -Id $backendProcess.Id, $frontendProcess.Id
