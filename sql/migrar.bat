@echo off
rem Herpriment Store: aplica las migraciones pendientes
setlocal

set "ISQL=C:\Program Files\Firebird\Firebird_5_0\isql.exe"
set "BASE=localhost:herpriment"
set "ARCHIVO_BASE=D:\FirebirdData\herpriment\HERPRIMENT_STORE.FDB"
set "CARPETA=%~dp0"
set "CONSULTA=%TEMP%\herpriment_consulta.sql"
set "SALIDA=%TEMP%\herpriment_salida.txt"

if not defined ISC_USER goto sin_credenciales
if not defined ISC_PASSWORD goto sin_credenciales

rem Se recorre en orden. Si una version falla, no se sigue con las demas.
for %%V in (V001 V002 V003 V004 V005 V006 V007 V008 V009 V010 V011 V012 V013 V014) do (
    call :aplicar %%V
    if errorlevel 1 goto error
)
echo Migracion terminada.
exit /b 0

rem ---------- Aplica UNA version ----------
:aplicar
set "VERSION=%~1"
set "SCRIPT="
for %%F in ("%CARPETA%%VERSION%__*.sql") do set "SCRIPT=%%~fF"
if not defined SCRIPT goto saltar
if exist "%ARCHIVO_BASE%" goto consultar

rem La base no existe: solo V001 puede crearla.
if not "%VERSION%"=="V001" exit /b 1
echo %VERSION%: creando la base de datos...
"%ISQL%" -b -q -ch UTF8 -i "%SCRIPT%"
exit /b %errorlevel%

:consultar
rem La tabla SCHEMA_VERSION dice si esta version ya se aplico.
> "%CONSULTA%" echo SELECT 'YA_APLICADA' FROM SCHEMA_VERSION WHERE VERSION = '%VERSION%';
"%ISQL%" -b -q -i "%CONSULTA%" "%BASE%" > "%SALIDA%"
if errorlevel 1 goto fallo_consulta
findstr /c:"YA_APLICADA" "%SALIDA%" >nul
if not errorlevel 1 goto ya_aplicada

echo %VERSION%: aplicando...
"%ISQL%" -b -q -ch UTF8 -i "%SCRIPT%" "%BASE%"
exit /b %errorlevel%

:saltar
echo %VERSION%: todavia no existe el archivo, se salta.
exit /b 0

:ya_aplicada
echo %VERSION%: ya estaba aplicada.
exit /b 0

:fallo_consulta
type "%SALIDA%"
exit /b 1

:sin_credenciales
echo Faltan las variables ISC_USER e ISC_PASSWORD en esta consola.
exit /b 1

:error
echo La migracion se detuvo por un error. Revise el mensaje de arriba.
exit /b 1
