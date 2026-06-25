@echo off
REM Script para iniciar o programa completo (Backend + Frontend)
REM Executa Backend em um terminal e Frontend em outro

echo Iniciando Circolo Veneto Gen Tree...
echo.

REM Verifica se os diretórios existem
if not exist "backend" (
    echo Erro: Diretório 'backend' não encontrado!
    pause
    exit /b 1
)

if not exist "frontend" (
    echo Erro: Diretório 'frontend' não encontrado!
    pause
    exit /b 1
)

echo Instalando dependências (se necessário)...
cd backend
if not exist "node_modules" (
    echo Instalando dependências do backend...
    call npm install
)
cd ..

cd frontend
if not exist "node_modules" (
    echo Instalando dependências do frontend...
    call npm install
)
cd ..

echo.
echo ============================================
echo Iniciando Backend e Frontend...
echo ============================================
echo.

REM Inicia o Backend em um novo terminal
start cmd /k "cd backend && npm run dev"

REM Aguarda um pouco para o backend iniciar
timeout /t 3 /nobreak

REM Inicia o Frontend em um novo terminal
start cmd /k "cd frontend && npm start"

echo.
echo ============================================
echo Backend iniciado em um terminal separado
echo Frontend iniciado em um terminal separado
echo ============================================
echo.
echo Acesse o aplicativo em: http://localhost:4200
echo API Backend em: http://localhost:3000 (ou conforme configurado)
echo.
pause
