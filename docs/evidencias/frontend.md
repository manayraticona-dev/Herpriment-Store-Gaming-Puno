# Evidencia Fase 6: frontend funcional (14/12/2026)

## Comprobado al construir

| Prueba | Resultado |
|---|---|
| `npm run lint` en `frontend-tienda` | Sin errores |
| `npm run build` | Compila; cada pantalla queda en su propio archivo (`React.lazy`) |
| `GET /api/v1/salud` | `api ok`, `bd ok`, `cifrado true` |
| Inicio y catálogo | Muestran productos reales y ofertas |
| Agregar al carrito | Calcula el total |
| `/checkout` sin sesión | Envía a `/login` |
| Login con usuario inexistente | "Usuario o contraseña incorrectos" (el token CSRF se envía bien) |
| Pantallas de cliente, trabajo y admin | Se dibujan sin errores **con datos falsos en el navegador** |

## Por comprobar con usuarios reales (capturas del estudiante)

- [ ] `f6_registro_pedido.png`: registro, DNI y pedido creado
- [ ] `f6_convertir.png`: el vendedor convierte el pedido en venta
- [ ] `f6_boleta.png`: venta en caja con boleta
- [ ] `f6_taller.png`: orden recibida y diagnosticada
- [ ] `f6_reportes.png`: reportes del admin
- [ ] `f6_auditoria.png`: auditoría con usuario e IP
