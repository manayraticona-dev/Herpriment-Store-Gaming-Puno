// QUÉ HACE: la única función que habla con la API.
// POR QUÉ ASÍ: envía la cookie de sesión y el token CSRF en cada cambio (SEC-02).
// CÓMO EXPLICARLO: "todas las pantallas usan pedir(); si la API responde error, se muestra su mensaje".
let csrfToken = ''

export const ponerToken = (token) => { csrfToken = token }

export async function pedir(ruta, { metodo = 'GET', cuerpo } = {}) {
  const respuesta = await fetch(`/api/v1${ruta}`, {
    method: metodo,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  const datos = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) {
    // Si la sesión venció, se avisa para volver a cargarla
    if (respuesta.status === 401 && !ruta.startsWith('/auth')) window.dispatchEvent(new Event('sesion-vencida'))
    throw new Error(datos.mensaje || 'No se pudo conectar con el servidor')
  }
  return datos
}

// Arma "?a=1&b=2" saltando los filtros vacíos
export function consulta(filtros) {
  const usados = Object.entries(filtros).filter(([, valor]) => valor !== '' && valor !== null && valor !== undefined)
  return usados.length ? `?${new URLSearchParams(usados)}` : ''
}
