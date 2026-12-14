-- Herpriment Store - V001: base de datos y dominios

SET NAMES UTF8;

-- ============================================
-- LA BASE DE DATOS
-- ============================================
-- 'herpriment' es un alias definido en databases.conf.
CREATE DATABASE 'localhost:herpriment'
PAGE_SIZE 16384
DEFAULT CHARACTER SET UTF8;

-- ============================================
-- DOMINIOS
-- ============================================
-- Dinero: nunca negativo.
CREATE DOMAIN D_MONEDA AS DECIMAL(12,2) CHECK (VALUE >= 0);

-- Cantidad que se vende o se compra: minimo 1.
CREATE DOMAIN D_CANTIDAD AS INTEGER CHECK (VALUE > 0);

-- Existencias en tienda: puede ser 0, nunca negativo.
CREATE DOMAIN D_STOCK AS INTEGER DEFAULT 0 NOT NULL CHECK (VALUE >= 0);

-- Fecha y hora con zona horaria; si no se escribe, pone la actual.
CREATE DOMAIN D_FECHA_HORA AS TIMESTAMP WITH TIME ZONE
DEFAULT CURRENT_TIMESTAMP NOT NULL;

-- Verdadero o falso.
CREATE DOMAIN D_BOOLEANO AS BOOLEAN DEFAULT FALSE NOT NULL;

-- Nombre que no puede ser puros espacios.
CREATE DOMAIN D_NOMBRE AS VARCHAR(100) CHECK (TRIM(VALUE) <> '');

-- SIMILAR TO compara el texto con un patron.
-- [0-9]{8} significa "exactamente 8 digitos".
CREATE DOMAIN D_DNI AS CHAR(8) CHECK (VALUE SIMILAR TO '[0-9]{8}');

-- RUC: empieza en 10 o 20 y le siguen 9 digitos.
CREATE DOMAIN D_RUC AS CHAR(11) CHECK (VALUE SIMILAR TO '(10|20)[0-9]{9}');

-- Celular peruano: empieza en 9 y tiene 9 digitos.
CREATE DOMAIN D_TELEFONO AS VARCHAR(9) CHECK (VALUE SIMILAR TO '9[0-9]{8}');

-- Correo: algo@algo.algo  (en LIKE, % es "cualquier texto" y _ "una letra")
CREATE DOMAIN D_EMAIL AS VARCHAR(100) CHECK (VALUE LIKE '%_@_%._%');

-- Listas cerradas: solo se aceptan estos valores.
CREATE DOMAIN D_CATEGORIA AS VARCHAR(12)
CHECK (VALUE IN ('CONSOLA','VIDEOJUEGO','MANDO','ACCESORIO'));

CREATE DOMAIN D_PLATAFORMA AS VARCHAR(12)
CHECK (VALUE IN ('PS5','PS4','XBOX_SERIES','XBOX_ONE','SWITCH','SWITCH_2','PC','VR','MULTI'));

CREATE DOMAIN D_CONDICION AS VARCHAR(6)
CHECK (VALUE IN ('NUEVO','USADO'));

CREATE DOMAIN D_FORMATO AS VARCHAR(7)
CHECK (VALUE IN ('FISICO','DIGITAL'));

CREATE DOMAIN D_ROL AS VARCHAR(8)
CHECK (VALUE IN ('ADMIN','VENDEDOR','TECNICO','CLIENTE'));

CREATE DOMAIN D_METODO_PAGO AS VARCHAR(13)
CHECK (VALUE IN ('EFECTIVO','TARJETA','YAPE_PLIN','TRANSFERENCIA'));

CREATE DOMAIN D_ESTADO_VENTA AS VARCHAR(7)
CHECK (VALUE IN ('EMITIDA','ANULADA'));

CREATE DOMAIN D_ESTADO_PEDIDO AS VARCHAR(10)
CHECK (VALUE IN ('PENDIENTE','CONVERTIDO','CANCELADO'));

CREATE DOMAIN D_ESTADO_ORDEN AS VARCHAR(13)
CHECK (VALUE IN ('RECIBIDO','DIAGNOSTICADO','EN_PROCESO','LISTO','ENTREGADO','CANCELADO'));

-- ============================================
-- TABLA: SCHEMA_VERSION  (anota los scripts ya aplicados)
-- ============================================
CREATE TABLE SCHEMA_VERSION(
VERSION VARCHAR(10) NOT NULL
CONSTRAINT PK_SCHEMA_VERSION PRIMARY KEY,
DESCRIPCION VARCHAR(100) NOT NULL,
FECHA_APLICADA D_FECHA_HORA,
APLICADO_POR VARCHAR(63) DEFAULT CURRENT_USER NOT NULL
);

-- ============================================
-- SECUENCIA
-- ============================================
-- Numera las boletas.
CREATE SEQUENCE SEQ_BOLETA;

-- ============================================
-- EXCEPCIONES
-- ============================================
-- Errores con nombre.
CREATE EXCEPTION E_SIN_USUARIO 'No se sabe que usuario esta haciendo la operacion.';
CREATE EXCEPTION E_ACCESO_DENEGADO 'No tiene permiso para hacer esta operacion.';
CREATE EXCEPTION E_STOCK_INSUFICIENTE 'No hay stock suficiente.';
CREATE EXCEPTION E_PRODUCTO_INACTIVO 'El producto no esta disponible.';
CREATE EXCEPTION E_DESCUENTO_EXCEDE_TOPE 'El descuento supera el 20 por ciento permitido.';
CREATE EXCEPTION E_VENTA_YA_ANULADA 'La venta ya estaba anulada.';
CREATE EXCEPTION E_VENTA_SIN_DETALLE 'No se puede confirmar sin productos.';
CREATE EXCEPTION E_COSTO_SUPERA_PRECIO 'El costo es mayor que el precio de venta.';
CREATE EXCEPTION E_DNI_REQUERIDO 'Debe registrar su DNI antes de pedir.';
CREATE EXCEPTION E_DNI_NO_VERIFICABLE 'Este DNI ya esta registrado en la tienda. Acerquese a caja para activar su cuenta.';
CREATE EXCEPTION E_LIMITE_PEDIDOS 'Ya tiene 3 pedidos pendientes.';
CREATE EXCEPTION E_PEDIDO_NO_PENDIENTE 'El pedido ya no esta pendiente.';
CREATE EXCEPTION E_NO_ES_TECNICO 'El usuario elegido no es un tecnico activo.';
CREATE EXCEPTION E_TRANSICION_INVALIDA 'No se puede pasar a ese estado.';
CREATE EXCEPTION E_RIESGO_NO_ACEPTADO 'El cliente no acepto el riesgo de este servicio.';
CREATE EXCEPTION E_DIAGNOSTICO_REQUERIDO 'Falta registrar el diagnostico.';

-- ============================================
-- ANOTAR ESTA VERSION Y CONFIRMAR
-- ============================================
INSERT INTO SCHEMA_VERSION (VERSION, DESCRIPCION)
VALUES ('V001', 'Base de datos, dominios, secuencia y excepciones');

COMMIT;
