@echo off
rem Herpriment Store - backup, restauracion y mantenimiento en orden.
setlocal
set "AQUI=%~dp0"
set "API=%~dp0..\..\api-tienda"

set "ISC_USER=TIENDA_OWNER"
set /p "ISC_PASSWORD=Clave de TIENDA_OWNER: "
cls

rem Crea la clave de cifrado y la carpeta de la copia (solo la primera vez).
node "%API%\scripts\cifrar-backup.js" preparar "%OneDrive%\herpriment-backups"
if errorlevel 1 goto error

echo.
echo ===== FOTO 1: BACKUP CIFRADO =====
call "%AQUI%backup.bat"
if errorlevel 1 goto error
call "%AQUI%backup.bat" nivel0
if errorlevel 1 goto error
call "%AQUI%backup.bat" nivel1
if errorlevel 1 goto error
echo.
echo Saque la foto f4_backup.png y luego presione una tecla.
pause >nul
cls

echo ===== FOTO 2: RESTAURACION =====
call "%AQUI%restore.bat"
if errorlevel 1 goto error
echo.
echo Saque la foto f4_restauracion.png y luego presione una tecla.
pause >nul
cls

echo ===== FOTO 3: INCREMENTALES =====
call "%AQUI%restore.bat" incremental
if errorlevel 1 goto error
echo.
echo Saque la foto f4_incremental.png y luego presione una tecla.
pause >nul
cls

echo ===== FOTO 4: MANTENIMIENTO =====
call "%AQUI%mantenimiento.bat" archivar
if errorlevel 1 goto error
echo === 5. Memoria cache (2048 paginas de 16 KB = 32 MB)
> "%TEMP%\herp_cache.sql" echo SELECT MON$PAGE_BUFFERS, MON$PAGE_SIZE FROM MON$DATABASE;
"C:\Program Files\Firebird\Firebird_5_0\isql.exe" -b -q -i "%TEMP%\herp_cache.sql" localhost:herpriment
if errorlevel 1 goto error
echo.
echo Saque la foto f4_mantenimiento.png. FASE 4 terminada (falta la replica).
pause >nul
exit /b 0

:error
echo.
echo Algo fallo. Copie el mensaje de arriba y envielo.
pause >nul
exit /b 1
