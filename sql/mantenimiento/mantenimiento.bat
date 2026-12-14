@echo off
rem Herpriment Store - gstat, sweep, estadisticas y archivado.
rem USO: mantenimiento.bat [archivar]   (como TIENDA_OWNER)
setlocal
set "FB=C:\Program Files\Firebird\Firebird_5_0"
set "AQUI=%~dp0"

if not defined ISC_USER goto sin_credenciales
if not defined ISC_PASSWORD goto sin_credenciales

echo === 1. Transacciones (si la distancia entre Oldest y Next crece, hay algo colgado)
"%FB%\gstat.exe" -h herpriment | findstr /c:"Oldest" /c:"Next transaction"
if errorlevel 1 goto error

echo === 2. Sweep: limpiar versiones viejas de las filas
"%FB%\gfix.exe" -sweep localhost:herpriment
if errorlevel 1 goto error
echo Sweep terminado.

echo === 3. Estadisticas de los indices
"%FB%\isql.exe" -b -q -i "%AQUI%recalcular_estadisticas.sql" localhost:herpriment
if errorlevel 1 goto error

if /i not "%~1"=="archivar" goto fin
echo === 4. Archivar auditoria de mas de 12 meses
> "%TEMP%\herp_archivar.sql" echo EXECUTE PROCEDURE SP_ARCHIVAR_AUDITORIA(12);
>> "%TEMP%\herp_archivar.sql" echo COMMIT;
"%FB%\isql.exe" -b -q -i "%TEMP%\herp_archivar.sql" localhost:herpriment
if errorlevel 1 goto error

:fin
echo Mantenimiento terminado.
exit /b 0

:sin_credenciales
echo Faltan las variables ISC_USER e ISC_PASSWORD en esta consola.
exit /b 1

:error
echo El mantenimiento se detuvo por un error. Revise el mensaje de arriba.
exit /b 1
