// QUÉ HACE: dice qué tema (colores y estilo) le toca a cada plataforma.
// CÓMO EXPLICARLO: "es un diccionario: plataforma → familia; el CSS hace el resto".
export const TEMA_DE = {
  SWITCH: 'nintendo', SWITCH_2: 'nintendo',
  PS5: 'playstation', PS4: 'playstation',
  XBOX_SERIES: 'xbox', XBOX_ONE: 'xbox',
  VR: 'vr',
  PC: 'pc', MULTI: 'pc',
}

// Tarjetas grandes del inicio y cabecera del catálogo: cada mundo viste distinto a la mascota
export const FAMILIAS = [
  { tema: 'nintendo', nombre: 'Nintendo', lema: 'Diversión para todos', plataformas: ['SWITCH', 'SWITCH_2'], traje: 'estrellas', pose: 'celebra', color: '#d4000f', detalle: '#ffc53d' },
  { tema: 'playstation', nombre: 'PlayStation', lema: 'Historias enormes', plataformas: ['PS5', 'PS4'], traje: 'micro', pose: 'control', color: '#0057b8', detalle: '#ffffff' },
  { tema: 'xbox', nombre: 'Xbox', lema: 'Potencia y aventura', plataformas: ['XBOX_SERIES', 'XBOX_ONE'], traje: 'casco', pose: 'saluda', color: '#107c10', detalle: '#9bf00b' },
  { tema: 'vr', nombre: 'Realidad virtual', lema: 'Juega desde dentro', plataformas: ['VR'], traje: 'visor', pose: 'senala', color: '#5b34c9', detalle: '#ffc53d' },
  { tema: 'pc', nombre: 'PC gamer', lema: 'Arma tu puesto', plataformas: ['PC', 'MULTI'], traje: 'audifonos', pose: 'piensa', color: '#0b6e69', detalle: '#ff9f1c' },
]
