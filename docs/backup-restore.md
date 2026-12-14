# Respaldo, restauración y mantenimiento

Criterios del PDF: **BD-SEG-05** (respaldos), **BD-SEG-03** (cifrado), **BD-SEG-06** (alta disponibilidad), **BD-PER-04** (memoria), **BD-PER-05** (archivado) y **BD-PER-06** (mantenimiento).

**Atajo:** `sql\mantenimiento\fase4.bat` hace las secciones 2 a 7 y 9 de una vez.

## 1. Qué se respalda

| Tipo | Comando | Frecuencia | Herramienta |
|---|---|---|---|
| Completo | `backup.bat` | Diario | `gbak` |
| Incremental nivel 0 (la base) | `backup.bat nivel0` | Domingo | `nbackup` |
| Incremental nivel 1 (solo lo que cambió desde el nivel 0) | `backup.bat nivel1` | Cada hora | `nbackup` |

Todos se **cifran con AES-256-GCM**, se borra la versión sin cifrar y se guarda una **segunda copia** en `DESTINO_COPIA_BACKUP` (el "fuera del servidor").

## 2. Preparar (una sola vez)

Crea en `api-tienda/.env` una clave al azar y la carpeta de la segunda copia. Aquí se usa OneDrive; puede ser un USB (por ejemplo `E:\herpriment-backups`).

```powershell
node api-tienda\scripts\cifrar-backup.js preparar "$env:OneDrive\herpriment-backups"
```

Guardar una copia de la clave en otro lugar: **sin la clave los backups no se recuperan**.

## 3. Credenciales

Los `.bat` no tienen contraseñas: las leen de dos variables de la consola.

```powershell
$env:ISC_USER = "TIENDA_OWNER"
```

```powershell
$env:ISC_PASSWORD = Read-Host "Clave de TIENDA_OWNER"
```

```powershell
cls
```

### Qué usuario usa cada tarea (probado)

| Tarea | Usuario | Por qué |
|---|---|---|
| Incrementales (`nbackup`) y `gstat` | `BACKUP_OP` o `TIENDA_OWNER` | `BACKUP_OP` tiene el privilegio |
| Completo (`gbak`) | `TIENDA_OWNER` | `BACKUP_OP` no puede leer la secuencia `SEQ_BOLETA` (plan B de la sección 12) |
| Restaurar | `TIENDA_OWNER` | Hay que poder crear una base |
| Sweep, estadísticas y archivado | `TIENDA_OWNER` | `BACKUP_OP` no tiene esos permisos; `SP_ARCHIVAR_AUDITORIA` es solo del dueño |

## 4. Respaldar

```powershell
.\sql\mantenimiento\backup.bat
```

```powershell
.\sql\mantenimiento\backup.bat nivel0
```

```powershell
.\sql\mantenimiento\backup.bat nivel1
```

## 5. Simulacro de restauración

Restaura en `herpriment_restore` (nunca encima de la principal), mide el tiempo y compara las filas de las 16 tablas.

```powershell
.\sql\mantenimiento\restore.bat
```

Volver al momento del último incremental:

```powershell
.\sql\mantenimiento\restore.bat incremental
```

No registrar ventas entre el backup y la comparación: los números saldrían distintos porque la principal siguió cambiando.

## 6. RPO y RTO

- **RPO** (cuántos datos puedo perder como máximo): **1 hora** con el incremental horario; unos **10 a 20 segundos** con la réplica activa (probado: la fila ya estaba a los 30 s) (`sql/replicacion/pasos.md`).
- **RTO** (cuánto tardo en volver a funcionar): el tiempo del simulacro más reiniciar la API. Meta: menos de 5 minutos.

| Medición | Valor |
|---|---|
| Restauración del backup completo | 2 segundos (14/12/2026, 18 544 registros, conteos iguales) |
| Restauración con incrementales | 1 segundo (conteos iguales) |

## 7. Mantenimiento

```powershell
.\sql\mantenimiento\mantenimiento.bat archivar
```

1. `gstat -h`: compara la transacción más vieja con la siguiente. Si la distancia crece, hay una transacción colgada.
2. `gfix -sweep`: limpia las versiones viejas de las filas.
3. `SET STATISTICS`: actualiza las estadísticas de los índices.
4. `archivar` (mensual): mueve la auditoría de más de 12 meses a `AUDITORIA_HISTORICO`. Hoy devuelve 0 porque los datos son recientes.

**Particionamiento:** Firebird no lo tiene y con ~18 000 registros no hace falta; la política es el archivado. Las ventas no se archivan: son registros contables.

## 8. Programar las tareas (documentado, no instalado)

Comandos para el Programador de tareas de Windows (en `cmd`):

```bat
schtasks /create /tn "Herpriment completo" /sc daily /st 23:00 /tr "\"D:\UNIVERSIDAD\IV Semestre\Base de Datos I\UNIDAD II\TRABAJO FINAL BASE DE DATOS I\sql\mantenimiento\backup.bat\""
schtasks /create /tn "Herpriment nivel0" /sc weekly /d SUN /st 01:00 /tr "\"D:\UNIVERSIDAD\IV Semestre\Base de Datos I\UNIDAD II\TRABAJO FINAL BASE DE DATOS I\sql\mantenimiento\backup.bat\" nivel0"
schtasks /create /tn "Herpriment nivel1" /sc hourly /tr "\"D:\UNIVERSIDAD\IV Semestre\Base de Datos I\UNIDAD II\TRABAJO FINAL BASE DE DATOS I\sql\mantenimiento\backup.bat\" nivel1"
schtasks /create /tn "Herpriment mantenimiento" /sc weekly /d SUN /st 03:00 /tr "\"D:\UNIVERSIDAD\IV Semestre\Base de Datos I\UNIDAD II\TRABAJO FINAL BASE DE DATOS I\sql\mantenimiento\mantenimiento.bat\""
```

Para que corran solas, `ISC_USER` e `ISC_PASSWORD` tendrían que existir como variables del usuario de Windows. Es una limitación: en producción la clave iría en un almacén de secretos.

## 9. Memoria caché (BD-PER-04)

`databases.conf` asigna `DefaultDbCachePages = 2048` al alias `herpriment`: 2048 páginas de 16 KB = **32 MB**. La base pesa 8.2 MB, así que cabe entera en memoria. Comprobación en isql:

```sql
SELECT MON$PAGE_BUFFERS, MON$PAGE_SIZE FROM MON$DATABASE;
```

## 10. Cifrado (BD-SEG-03)

- **En tránsito:** `WireCrypt = Required` (Fase 0).
- **En reposo:** backups con AES-256-GCM.
- **Cifrado de la base completa (TDE):** no aplica; en Firebird requiere un plugin de pago. La base queda protegida por los permisos de Windows y los backups cifrados.

## 11. Evidencias

| Captura (`docs/evidencias/`) | Qué demuestra |
|---|---|
| `f4_backup.png` | Backup completo e incrementales cifrados con segunda copia |
| `f4_restauracion.png` | Tiempo medido y conteos iguales |
| `f4_incremental.png` | Recuperación con `nbackup` nivel 0 + nivel 1 |
| `f4_mantenimiento.png` | `gstat`, sweep, estadísticas, archivado y caché |
| `f4_replica.png` | La fila llega a la réplica (solo lectura) y el failover la vuelve escribible |
