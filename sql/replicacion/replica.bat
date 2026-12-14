@echo off
rem Herpriment Store - demo de replica y failover; al final deshace todo.
rem Ejecutar en PowerShell como administrador.
setlocal
set "FB=C:\Program Files\Firebird\Firebird_5_0"
set "DATOS=D:\FirebirdData\herpriment"
set "REPLICA=%DATOS%\HERPRIMENT_REPLICA.FDB"
set "COPIA=%DATOS%\copia_replica.nbk"
set "CONF=%FB%\replication.conf"
set "ORIGINAL=%DATOS%\replication.conf.original"
set "SERVICIO=FirebirdServerDefaultInstance"
set "SQL=%TEMP%\herp_replica.sql"
set "AQUI=%~dp0"

net session >nul 2>&1
if errorlevel 1 goto sin_admin

set "ISC_USER=TIENDA_OWNER"
set /p "ISC_PASSWORD=Clave de TIENDA_OWNER: "
cls

echo 1. Publicando las tablas...
> "%SQL%" echo ALTER DATABASE ENABLE PUBLICATION;
>> "%SQL%" echo ALTER DATABASE INCLUDE ALL TO PUBLICATION;
>> "%SQL%" echo COMMIT;
"%FB%\isql.exe" -b -q -i "%SQL%" localhost:herpriment
if errorlevel 1 goto error

echo 2. Creando la replica...
if exist "%REPLICA%" del "%REPLICA%"
if exist "%COPIA%" del "%COPIA%"
if not exist "%DATOS%\diario" mkdir "%DATOS%\diario"
if not exist "%DATOS%\diario_archivado" mkdir "%DATOS%\diario_archivado"
del /q "%DATOS%\diario\*" "%DATOS%\diario_archivado\*" 2>nul
"%FB%\nbackup.exe" -B 0 herpriment "%COPIA%"
if errorlevel 1 goto error
"%FB%\nbackup.exe" -SEQ -R "%REPLICA%" "%COPIA%"
if errorlevel 1 goto error
del "%COPIA%"
"%FB%\gfix.exe" -replica read_only localhost:herpriment_replica
if errorlevel 1 goto error

echo 3. Configurando y reiniciando Firebird...
if not exist "%ORIGINAL%" copy "%CONF%" "%ORIGINAL%" >nul
if not exist "%ORIGINAL%" goto error
copy /y "%ORIGINAL%" "%CONF%" >nul
echo.>> "%CONF%"
type "%AQUI%replication.conf.fragmento" >> "%CONF%"
call :reiniciar
if errorlevel 1 goto error
cls

echo ===== FOTO 5: REPLICA Y FAILOVER =====
echo --- Inserto en la PRINCIPAL y espero 30 segundos
> "%SQL%" echo INSERT INTO PROVEEDOR (RUC, RAZON_SOCIAL, ACTIVO) VALUES ('20999999999', 'PRUEBA REPLICA', FALSE);
>> "%SQL%" echo COMMIT;
"%FB%\isql.exe" -b -q -i "%SQL%" localhost:herpriment
if errorlevel 1 goto error
timeout /t 30 /nobreak >nul

echo --- La fila en la REPLICA:
> "%SQL%" echo SELECT RUC, RAZON_SOCIAL FROM PROVEEDOR WHERE RUC = '20999999999';
"%FB%\isql.exe" -b -q -i "%SQL%" localhost:herpriment_replica
if errorlevel 1 goto error

echo --- Intento escribir en la replica (DEBE FALLAR, es de solo lectura):
> "%SQL%" echo INSERT INTO PROVEEDOR (RUC, RAZON_SOCIAL, ACTIVO) VALUES ('20888888888', 'DESPUES DEL FAILOVER', FALSE);
>> "%SQL%" echo COMMIT;
"%FB%\isql.exe" -b -q -i "%SQL%" localhost:herpriment_replica

echo --- FAILOVER: la replica pasa a ser una base normal
"%FB%\gfix.exe" -replica none localhost:herpriment_replica
if errorlevel 1 goto error
"%FB%\isql.exe" -b -q -i "%SQL%" localhost:herpriment_replica
if errorlevel 1 goto error
> "%SQL%" echo SELECT RUC, RAZON_SOCIAL FROM PROVEEDOR WHERE RUC IN ('20999999999', '20888888888');
"%FB%\isql.exe" -b -q -i "%SQL%" localhost:herpriment_replica
echo.
echo Saque la foto f4_replica.png y luego presione una tecla.
pause >nul

call :deshacer
rem La replica uso un nivel0 propio: se empieza de nuevo la cadena de incrementales.
call "%AQUI%..\mantenimiento\backup.bat" nivel0
echo LISTO: replica demostrada y todo como estaba.
pause >nul
exit /b 0

rem ---------- Reinicia el servicio de Firebird ----------
:reiniciar
net stop %SERVICIO% >nul
net start %SERVICIO% >nul
if errorlevel 1 exit /b 1
timeout /t 5 /nobreak >nul
exit /b 0

rem ---------- Quita la fila de prueba y la configuracion de replica ----------
:deshacer
rem La fila borrada es la de prueba de arriba, no un dato del negocio.
> "%SQL%" echo DELETE FROM PROVEEDOR WHERE RUC = '20999999999';
>> "%SQL%" echo ALTER DATABASE DISABLE PUBLICATION;
>> "%SQL%" echo COMMIT;
"%FB%\isql.exe" -q -i "%SQL%" localhost:herpriment
if exist "%ORIGINAL%" copy /y "%ORIGINAL%" "%CONF%" >nul
call :reiniciar
exit /b 0

:sin_admin
echo Abra PowerShell como administrador y vuelva a ejecutar.
exit /b 1

:error
echo.
echo Algo fallo. Saque foto del mensaje y envielo. Dejando todo como estaba...
call :deshacer
pause >nul
exit /b 1
