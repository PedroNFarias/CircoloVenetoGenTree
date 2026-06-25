# Script para criar uma familia de 4 geracoes no banco de dados
# Executa o schema (tabelas) e depois insere a familia de teste

Write-Host ""
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  Criando Familia de 4 Geracoes no Banco de Dados  " -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host ""

Push-Location backend

# Verifica se existe arquivo .env
if (-not (Test-Path ".env")) {
    Write-Host "✗ Erro: Arquivo .env nao encontrado no diretorio 'backend'" -ForegroundColor Red
    Write-Host "  Crie o arquivo .env com as configuracoes do banco de dados" -ForegroundColor Yellow
    Read-Host "Pressione Enter para sair"
    exit 1
}

Write-Host "[1/2] Aplicando schema do banco de dados..." -ForegroundColor Yellow
npm run db:apply
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Erro ao aplicar o schema!" -ForegroundColor Red
    Pop-Location
    Read-Host "Pressione Enter para sair"
    exit 1
}

Write-Host ""
Write-Host "[2/2] Inserindo familia com 4 geracoes..." -ForegroundColor Yellow
npm run db:seed:4-generations
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Erro ao inserir a familia!" -ForegroundColor Red
    Pop-Location
    Read-Host "Pressione Enter para sair"
    exit 1
}

Pop-Location

Write-Host ""
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "  ✓ Sucesso! Familia de 4 geracoes inserida!      " -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Pessoas criadas:" -ForegroundColor Cyan
Write-Host "  - 8 bisavos: Giuseppe, Rosa, Antonio, Elena, Vittorio, Teresa, Lorenzo, Lucia"
Write-Host "  - 4 avos: Carlo, Maria, Paolo, Giulia"
Write-Host "  - 2 pais: Marco, Sofia"
Write-Host "  - 1 pessoa central: Beatriz (pessoa ideal para buscar)"
Write-Host ""
Write-Host "Acesse o aplicativo e procure por:" -ForegroundColor Cyan
Write-Host '  "Beatriz TesteQuatroGeracoes"' -ForegroundColor Yellow
Write-Host ""

Read-Host "Pressione Enter para sair"
