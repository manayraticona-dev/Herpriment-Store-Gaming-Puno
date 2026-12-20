// QUÉ HACE: da formato a dinero y fechas, y guarda las listas de valores del sistema.
export const soles = (n) => `S/ ${Number(n ?? 0).toFixed(2)}`
export const fecha = (f) => (f ? new Date(f).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : '—')
// Una fecha sin hora ("2026-12-30") se arma con T00:00:00 para que no se corra un día por la zona horaria
export const soloFecha = (f) => (f ? new Date(`${f}T00:00:00`).toLocaleDateString('es-PE') : '—')
export const legible = (texto) => String(texto ?? '').replaceAll('_', ' ')

// Textos de la política de la tienda (F11): el de la ventana al cobrar y el de la boleta
export const TEXTO_POLITICA = 'No se aceptan devoluciones. Solo hay garantía de 30 días por falla de fábrica en productos nuevos (no aplica a usados ni digitales).'
export const TEXTO_BOLETA = 'Producto probado en presencia del cliente. No se aceptan devoluciones. Garantía de 30 días solo por falla de fábrica en productos nuevos (no aplica a usados ni digitales).'

export const CATEGORIAS = ['CONSOLA', 'VIDEOJUEGO', 'MANDO', 'ACCESORIO']
export const PLATAFORMAS = ['PS5', 'PS4', 'XBOX_SERIES', 'XBOX_ONE', 'SWITCH', 'SWITCH_2', 'PC', 'VR', 'MULTI']
export const CONDICIONES = ['NUEVO', 'USADO']
export const FORMATOS = ['FISICO', 'DIGITAL']
export const PAGOS = ['EFECTIVO', 'TARJETA', 'YAPE_PLIN', 'TRANSFERENCIA']
export const ESTADOS_ORDEN = ['RECIBIDO', 'DIAGNOSTICADO', 'EN_PROCESO', 'LISTO', 'ENTREGADO', 'CANCELADO']

// Tope de descuento (A3). Es la misma regla que la base; aquí solo avisa antes de enviar.
//   hasta 10% -> LIBRE · de 10% a 20% -> SUPERVISOR · más de 20% -> PROHIBIDO
// Se compara en céntimos enteros para evitar errores de decimales.
export function nivelDescuento(descuento, precio) {
  const d = Math.round(descuento * 100)
  const p = Math.round(precio * 100)
  if (d * 5 > p) return 'PROHIBIDO'
  if (d * 10 > p) return 'SUPERVISOR'
  return 'LIBRE'
}
