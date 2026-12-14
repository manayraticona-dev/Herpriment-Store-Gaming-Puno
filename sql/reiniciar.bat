@echo off
rem Herpriment Store: BORRA la base y la vuelve a crear (solo desarrollo)
setlocal

set "ISQL=C:\Program Files\Firebird\Firebird_5_0\isql.exe"
set "ARCHIVO_BASE=D:\FirebirdData\herpriment\HERPRIMENT_STORE.FDB"
set "CONSULTA=%TEMP%\herpriment_borrar.sql"

if not defined ISC_USER goto sin_credenciales
if not defined ISC_PASSWORD goto sin_credenciales

echo ATENCION: se borraran TODOS los datos de la base herpriment.
set "RESPUESTA="
set /p "RESPUESTA=Escriba BORRAR para continuar: "
if not "%RESPUESTA%"=="BORRAR" goto cancelado

if not exist "%ARCHIVO_BASE%" goto migrar
> "%CONSULTA%" echo DROP DATABASE;
"%ISQL%" -b -q -i "%CONSULTA%" localhost:herpriment
if errorlevel 1 goto error

:migrar
call "%~dp0migrar.bat"
exit /b %errorlevel%

:cancelado
echo Cancelado. No se borro nada.
exit /b 0

:sin_credenciales
echo Faltan las variables ISC_USER e ISC_PASSWORD en esta consola.
exit /b 1

:error
echo No se pudo borrar la base.
exit /b 1
