// QUÉ HACE: lista una vista por páginas y busca una sola fila.
// POR QUÉ ASÍ: los valores viajan aparte, en los ? (BD-SEG-02); paginación (ARQ-04).
// CÓMO EXPLICARLO: "el texto del SQL es fijo; lo que escribe el usuario nunca se mezcla con él".
const { consultar } = require('../db');

// "vista", "columnas", "orden" y "donde" son textos fijos escritos por nosotros.
// Lo que escribe el usuario va SOLO en "params".
async function listar(pool, { columnas = '*', vista, donde = [], params = [], orden, pag }) {
  const filtro = donde.length ? `WHERE ${donde.join(' AND ')}` : '';
  const [{ total }] = await consultar(pool, `SELECT COUNT(*) AS TOTAL FROM ${vista} ${filtro}`, params);
  const datos = await consultar(
    pool,
    `SELECT ${columnas} FROM ${vista} ${filtro} ORDER BY ${orden} OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`,
    [...params, (pag.pagina - 1) * pag.limite, pag.limite],
  );
  return { datos, pagina: pag.pagina, limite: pag.limite, total: Number(total) };
}

async function uno(pool, sql, params) {
  const [fila] = await consultar(pool, sql, params);
  return fila ?? null;
}

// Junta condiciones opcionales: solo entran las que tienen valor
function filtros(...pares) {
  const usados = pares.filter(([, valor]) => valor !== null && valor !== undefined);
  return { donde: usados.map(([condicion]) => condicion), params: usados.map(([, valor]) => valor) };
}

module.exports = { listar, uno, filtros };
