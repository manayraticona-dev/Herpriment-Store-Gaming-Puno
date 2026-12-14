@echo off
rem Herpriment Store - backup cifrado con segunda copia.
rem USO: backup.bat | backup.bat nivel0 | backup.bat nivel1
rem Las credenciales salen de ISC_USER e ISC_PASSWORD.
setlocal
set "FB=C:\Program Files\Firebird\Firebird_5_0"
set "BACKUPS=D:\FirebirdData\herpriment\backups"
set "API=%~dp0..\..\api-tienda"

if not defined ISC_USER goto sin_credenciales
if not defined ISC_PASSWORD goto sin_credenciales
if not exist "%API%\.env" goto sin_env

rem La fecha y hora van en el nombre del archivo.
for /f %%a in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set "FECHA=%%a"

if /i "%~1"=="nivel0" goto nivel0
if /i "%~1"=="nivel1" goto nivel1

rem -b = hacer backup, -g = no limpiar la base mientras copia.
set "ARCHIVO=%BACKUPS%\full_%FECHA%.fbk"
"%FB%\gbak.exe" -b -g localhost:herpriment "%ARCHIVO%"
if errorlevel 1 goto error
goto cifrar

:nivel0
set "ARCHIVO=%BACKUPS%\nivel0_%FECHA%.nbk"
"%FB%\nbackup.exe" -B 0 herpriment "%ARCHIVO%"
if errorlevel 1 goto error
goto cifrar

:nivel1
set "ARCHIVO=%BACKUPS%\nivel1_%FECHA%.nbk"
"%FB%\nbackup.exe" -B 1 herpriment "%ARCHIVO%"
if errorlevel 1 goto error

:cifrar
rem Cifra, copia a la segunda ubicacion y borra la copia sin cifrar.
node --env-file="%API%\.env" "%API%\scripts\cifrar-backup.js" cifrar "%ARCHIVO%"
if errorlevel 1 goto error
echo Backup terminado.
exit /b 0

:sin_credenciales
echo Faltan las variables ISC_USER e ISC_PASSWORD en esta consola.
exit /b 1

:sin_env
echo Falta api-tienda\.env. Vea docs\backup-restore.md, paso "preparar".
exit /b 1

:error
echo El backup NO se completo. Revise el mensaje de arriba.
exit /b 1
