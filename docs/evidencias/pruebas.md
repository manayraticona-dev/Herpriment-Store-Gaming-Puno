# Evidencia de la Fase 8: pruebas y calidad (14/12/2026)

## Unitarias y cobertura (`npm run test:cobertura`)

39 pruebas, 39 pasan.

| Medida | Resultado | Mínimo |
|---|---|---|
| Líneas | 99.84 % | 70 % |
| Ramas | 95.56 % | — |
| Funciones | 100 % | — |

La cobertura se mide sobre `src/services/`, `src/seguridad/` y `src/validar.js`.

## Integración (`npm run test:integracion`, contra Firebird en la laptop)

| Prueba | Criterio | Resultado |
|---|---|---|
| Venta con una línea sin stock: no queda boleta ni cambia el stock | BD-PER-03 (ACID) | Pasa |
| Un usuario no puede ver el pedido de otro (404) | SEC-02 (IDOR) | Pasa |
| `APP_PUBLICA` no puede hacer `SELECT` sobre `PRODUCTO` | BD-SEG-01 | Pasa |
| 5 contraseñas incorrectas: la cuenta responde 423 | SEC-01 | Pasa |

## Lint (`npm run lint`)

`api-tienda` y `frontend-tienda`: sin errores ni avisos, con complejidad máxima 10.
Para cumplirlo se dividieron 7 pantallas en componentes más pequeños.

## OpenAPI

52 endpoints en las rutas y 52 documentados. Se agregó el código 400 en 19 operaciones que lo podían devolver.

## Dependencias (`npm audit --omit=dev --audit-level=high`)

0 vulnerabilidades en las dos carpetas.

## CI en GitHub

Ejecución del primer push a `main` (commit `13e85ce`): **verde** en los dos trabajos, `api` y `web`.

Enlace: https://github.com/manayraticona-dev/Herpriment-Store-Gaming-Puno/actions/runs/49251039859

Captura: `f8_ci.png` (en esta carpeta).
