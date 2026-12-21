// QUÉ HACE: la política de privacidad de la tienda, corta y en palabras simples (Ley 29733).
// POR QUÉ ASÍ: el cliente acepta el uso de sus datos al registrarse; aquí lee a qué acepta.
// CÓMO EXPLICARLO: "decimos qué datos guardamos, para qué, y que puede pedir eliminarlos: se anonimizan,
//   pero las ventas se conservan porque son documentos contables".
import Mascota from '../../components/Mascota'

export default function Privacidad() {
  return (
    <article className="tarjeta max-w-3xl">
      <div className="flex items-center gap-3">
        <Mascota pose="senala" className="h-24 shrink-0" />
        <h1>Política de privacidad</h1>
      </div>
      <h2>¿Qué datos guardamos?</h2>
      <p className="text-sm">Sus nombres y apellidos, correo, teléfono y DNI. El DNI y el teléfono se piden solo cuando hace su primer pedido o cuando deja un equipo en el taller.</p>
      <h2>¿Para qué los usamos?</h2>
      <p className="text-sm">Para emitir su boleta, atender sus pedidos y reparaciones, avisarle cuando su equipo está listo y atender una garantía. No vendemos ni compartimos sus datos.</p>
      <h2>¿Cuánto tiempo?</h2>
      <p className="text-sm">Mientras tenga su cuenta. Las boletas se conservan siempre, porque son documentos contables.</p>
      <h2>Sus derechos (Ley 29733)</h2>
      <p className="text-sm">Puede pedir ver, corregir o eliminar sus datos. Para eliminarlos entre a <b>Mi cuenta</b> y pulse <b>Eliminar mi cuenta</b>.</p>
      <h2>¿Qué pasa cuando elimina su cuenta?</h2>
      <p className="text-sm">Se <b>anonimiza</b>: su nombre pasa a «ANONIMIZADO», se borran su DNI, teléfono y correo, y su cuenta se desactiva. Sus compras pasadas se quedan en el sistema, pero ya sin ningún dato que lo identifique. Solo puede eliminar su cuenta si no tiene pedidos, reparaciones ni garantías en curso.</p>
      <h2>Contacto</h2>
      <p className="text-sm">Jr. Leoncio Prado 680, Puno. Lunes a sábado, de 9:00 a 20:00.</p>
    </article>
  )
}
