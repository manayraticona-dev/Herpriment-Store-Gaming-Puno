@echo off
rem Herpriment Store - restaura en la base de prueba y compara filas.
rem USO: restore.bat | restore.bat incremental   (como TIENDA_OWNER)
setlocal
set "FB=C:\Program Files\Firebird\Firebird_5_0"
set "DATOS=D:\FirebirdData\herpriment"
set "BACKUPS=%DATOS%\backups"
set "PRUEBA=%DATOS%\HERPRIMENT_RESTORE_TEST.FDB"
set "AQUI=%~dp0"
set "API=%~dp0..\..\api-tienda"
set "CIFRADOR=%API%\scripts\cifrar-backup.js"

if not defined ISC_USER goto sin_credenciales
if not defined ISC_PASSWORD goto sin_credenciales

for /f %%a in ('powershell -NoProfile -Command "[DateTimeOffset]::Now.ToUnixTimeSeconds()"') do set "INICIO=%%a"

if /i "%~1"=="incremental" goto incremental

rem ---------- Copia completa ----------
rem /o-n ordena de nombre mayor a menor: el primero es el mas nuevo.
set "ULTIMO="
for /f "delims=" %%f in ('dir /b /o-n "%BACKUPS%\full_*.fbk.enc" 2^>nul') do if not defined ULTIMO set "ULTIMO=%%f"
if not defined ULTIMO goto sin_backup
echo Restaurando %ULTIMO%
node --env-file="%API%\.env" "%CIFRADOR%" descifrar "%BACKUPS%\%ULTIMO%" "%BACKUPS%\temporal.fbk"
if errorlevel 1 goto error
rem -rep = crear la base de prueba, o reemplazarla si ya existe.
"%FB%\gbak.exe" -rep "%BACKUPS%\temporal.fbk" localhost:herpriment_restore
if errorlevel 1 goto error
goto tiempo

rem ---------- Incrementales (volver al momento del ultimo nivel1) ----------
:incremental
set "N0="
set "N1="
for /f "delims=" %%f in ('dir /b /o-n "%BACKUPS%\nivel0_*.nbk.enc" 2^>nul') do if not defined N0 set "N0=%%f"
for /f "delims=" %%f in ('dir /b /o-n "%BACKUPS%\nivel1_*.nbk.enc" 2^>nul') do if not defined N1 set "N1=%%f"
if not defined N0 goto sin_backup
if not defined N1 goto sin_backup
echo Restaurando %N0% + %N1%
node --env-file="%API%\.env" "%CIFRADOR%" descifrar "%BACKUPS%\%N0%" "%BACKUPS%\temporal0.nbk"
if errorlevel 1 goto error
node --env-file="%API%\.env" "%CIFRADOR%" descifrar "%BACKUPS%\%N1%" "%BACKUPS%\temporal1.nbk"
if errorlevel 1 goto error
rem nbackup no sobrescribe: se borra la base de PRUEBA anterior.
if exist "%PRUEBA%" del "%PRUEBA%"
if exist "%PRUEBA%" goto error
"%FB%\nbackup.exe" -R "%PRUEBA%" "%BACKUPS%\temporal0.nbk" "%BACKUPS%\temporal1.nbk"
if errorlevel 1 goto error

:tiempo
for /f %%a in ('powershell -NoProfile -Command "[DateTimeOffset]::Now.ToUnixTimeSeconds()"') do set "FIN=%%a"
set /a SEGUNDOS=FIN-INICIO
call :limpiar
echo.
echo TIEMPO DE RESTAURACION: %SEGUNDOS% segundos

rem ---------- Comparar las dos bases ----------
"%FB%\isql.exe" -b -q -i "%AQUI%verificar_restauracion.sql" localhost:herpriment > "%TEMP%\herp_principal.txt"
if errorlevel 1 goto error
"%FB%\isql.exe" -b -q -i "%AQUI%verificar_restauracion.sql" localhost:herpriment_restore > "%TEMP%\herp_restaurada.txt"
if errorlevel 1 goto error
findstr /c:"FILAS;" "%TEMP%\herp_principal.txt" > "%TEMP%\herp_a.txt"
findstr /c:"FILAS;" "%TEMP%\herp_restaurada.txt" > "%TEMP%\herp_b.txt"
echo.
echo Filas en la base restaurada:
type "%TEMP%\herp_b.txt"
echo.
fc "%TEMP%\herp_a.txt" "%TEMP%\herp_b.txt" >nul
if errorlevel 1 goto distintos
echo RESULTADO: los conteos son IGUALES en las dos bases.
exit /b 0

:distintos
echo RESULTADO: DIFERENTES. Filas en la base principal:
type "%TEMP%\herp_a.txt"
exit /b 1

:limpiar
rem Las copias sin cifrar no se quedan en el disco.
if exist "%BACKUPS%\temporal.fbk" del "%BACKUPS%\temporal.fbk"
if exist "%BACKUPS%\temporal0.nbk" del "%BACKUPS%\temporal0.nbk"
if exist "%BACKUPS%\temporal1.nbk" del "%BACKUPS%\temporal1.nbk"
exit /b 0

:sin_credenciales
echo Faltan las variables ISC_USER e ISC_PASSWORD en esta consola.
exit /b 1

:sin_backup
echo No hay backups de ese tipo en %BACKUPS%. Ejecute primero backup.bat.
exit /b 1

:error
call :limpiar
echo La restauracion se detuvo por un error. Revise el mensaje de arriba.
exit /b 1
