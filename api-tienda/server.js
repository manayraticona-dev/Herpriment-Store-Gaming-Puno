// QUÉ HACE: arma la aplicación: seguridad, sesión, rutas y errores.
// POR QUÉ ASÍ: capas routes -> services -> repositories (ARQ-01), REST con /api/v1 (ARQ-04).
// CÓMO EXPLICARLO: "las rutas reciben, los servicios deciden y solo los repositorios tienen SQL".
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');

const logger = require('./src/logger');
const requestId = require('./src/middlewares/requestId');
const csrf = require('./src/middlewares/csrf');
const errores = require('./src/middlewares/errores');
const { requiereRol } = require('./src/middlewares/auth');
const documento = require('./openapi.json');

if (!process.env.SESSION_SECRET) throw new Error('Falta SESSION_SECRET en .env (use npm run dev)');

const app = express();
app.set('trust proxy', 'loopback'); // para saber la IP real del navegador

// Cabeceras de seguridad: solo se cargan scripts e imágenes propios (contra XSS)
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
    },
  },
}));
app.use(requestId);
app.use(express.json({ limit: '50kb' }));
app.use(session({
  name: 'hs.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true, // los 30 minutos se cuentan desde el último uso
  cookie: {
    httpOnly: true, // el JavaScript de la página no puede leerla
    sameSite: 'strict', // otra página no puede enviarla
    secure: false, // en producción, con HTTPS, va en true
    maxAge: 30 * 60 * 1000,
  },
}));

// En la página de prueba, este código pide el token CSRF y lo agrega solo
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(documento, {
  swaggerOptions: {
    requestInterceptor: async (peticion) => {
      if (peticion.method && peticion.method !== 'GET') {
        const respuesta = await fetch('/api/v1/auth/sesion');
        peticion.headers['X-CSRF-Token'] = (await respuesta.json()).csrfToken;
      }
      return peticion;
    },
  },
}));

app.use('/api/v1', csrf);
app.use('/api/v1/salud', require('./src/routes/salud'));
app.use('/api/v1/auth', require('./src/routes/auth'));
app.use('/api/v1/catalogo', require('./src/routes/catalogo'));
app.use('/api/v1/mi-cuenta', require('./src/routes/miCuenta'));
app.use('/api/v1/productos', require('./src/routes/productos'));
app.use('/api/v1/clientes', require('./src/routes/clientes'));
app.use('/api/v1/ventas', require('./src/routes/ventas'));
app.use('/api/v1/pedidos-web', require('./src/routes/pedidosWeb'));
app.use('/api/v1/garantias', require('./src/routes/garantias')); // F11: cada ruta pide su propio rol
app.use('/api/v1/caja', require('./src/routes/caja')); // F12: abrir y cerrar caja
app.use('/api/v1/usados', require('./src/routes/usados')); // F12: compra de usados
app.use('/api/v1/almacen', require('./src/routes/almacen')); // cada ruta pide su propio rol
app.use('/api/v1/supervisor', require('./src/routes/supervisor'));

const admin = requiereRol('ADMIN');
app.use('/api/v1/admin/usuarios', admin, require('./src/routes/adminUsuarios'));
app.use('/api/v1/admin/productos', admin, require('./src/routes/adminProductos'));
app.use('/api/v1/admin/proveedores', admin, require('./src/routes/adminProveedores'));
app.use('/api/v1/admin/reportes', admin, require('./src/routes/reportes'));
app.use('/api/v1/admin/auditoria', admin, require('./src/routes/auditoria'));
// El taller va al final: sus rutas cuelgan directo de /api/v1
app.use('/api/v1', require('./src/routes/taller'));

app.use('/api', (req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada' }));

// En producción la misma API entrega la web ya compilada (Fase 6)
const web = path.join(__dirname, '..', 'frontend-tienda', 'dist');
if (fs.existsSync(web)) {
  app.use(express.static(web));
  app.get('/{*ruta}', (req, res) => res.sendFile(path.join(web, 'index.html')));
}
app.use(errores);

// Se escucha solo cuando se ejecuta directamente (las pruebas importan "app")
if (require.main === module) {
  const puerto = Number(process.env.PORT) || 3000;
  app.listen(puerto, '127.0.0.1', (error) => {
    if (error) throw error;
    logger.info(`API en http://localhost:${puerto}/api/docs`);
    // Conexiones listas antes de la primera visita (si alguna falla, se abrirá al primer uso)
    require('./src/db').calentar().then((fallos) => fallos && logger.warn(`${fallos} pool(s) no abrieron al calentar`));
  });
}

module.exports = app;
