@echo off
REM Script para criar uma familia de 4 geracoes no banco de dados
REM Executa o schema (tabelas) e depois insere a familia de teste

setlocal enabledelayedexpansion

echo.
echo =====================================================
echo Criando Familia de 4 Geracoes no Banco de Dados
echo =====================================================
echo.

cd backend

REM Verifica se existe arquivo .env
if not exist ".env" (
    echo Erro: Arquivo .env nao encontrado no diretorio 'backend'
    echo Crie o arquivo .env com as configuracoes do banco de dados
    pause
    exit /b 1
)

echo [1/2] Aplicando schema do banco de dados...
call npm run db:apply
if errorlevel 1 (
    echo Erro ao aplicar o schema!
    pause
    exit /b 1
)

echo.
echo [2/2] Inserindo familia com 4 geracoes...
call npm run db:seed:sample-data.sql
if errorlevel 1 (
    echo Erro ao inserir a familia!
    pause
    exit /b 1
)

echo.
echo =====================================================
echo Sucesso! Familia de 4 geracoes inserida!
echo =====================================================
echo.
echo Pessoas criadas:
echo   - 8 bisavos: Giuseppe, Rosa, Antonio, Elena, Vittorio, Teresa, Lorenzo, Lucia
echo   - 4 avos: Carlo, Maria, Paolo, Giulia
echo   - 2 pais: Marco, Sofia
echo   - 1 pessoa central: Beatriz (pessoa ideal para buscar)
echo.
echo Acesse o aplicativo e procure por: "Beatriz TesteQuatroGeracoes"
echo.
pause
