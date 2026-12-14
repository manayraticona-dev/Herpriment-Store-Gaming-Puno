// QUÉ HACE: da formato a dinero y fechas, y guarda las listas de valores del sistema.
export const soles = (n) => `S/ ${Number(n ?? 0).toFixed(2)}`
export const fecha = (f) => (f ? new Date(f).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : '—')
export const legible = (texto) => String(texto ?? '').replaceAll('_', ' ')

export const CATEGORIAS = ['CONSOLA', 'VIDEOJUEGO', 'MANDO', 'ACCESORIO']
export const PLATAFORMAS = ['PS5', 'PS4', 'XBOX_SERIES', 'XBOX_ONE', 'SWITCH', 'SWITCH_2', 'PC', 'VR', 'MULTI']
export const CONDICIONES = ['NUEVO', 'USADO']
export const FORMATOS = ['FISICO', 'DIGITAL']
export const PAGOS = ['EFECTIVO', 'TARJETA', 'YAPE_PLIN', 'TRANSFERENCIA']
export const ESTADOS_ORDEN = ['RECIBIDO', 'DIAGNOSTICADO', 'EN_PROCESO', 'LISTO', 'ENTREGADO', 'CANCELADO']
