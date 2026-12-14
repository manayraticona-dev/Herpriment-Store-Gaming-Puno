// QUÉ HACE: botón que pregunta antes de anular o cancelar. Puede pedir el motivo.
export default function ConfirmarAccion({ texto, pregunta, conMotivo = false, alConfirmar }) {
  function pulsar() {
    if (!conMotivo) {
      if (window.confirm(pregunta)) alConfirmar()
      return
    }
    const motivo = window.prompt(pregunta)
    if (motivo?.trim()) alConfirmar(motivo.trim())
  }
  return <button type="button" className="btn-rojo" onClick={pulsar}>{texto}</button>
}
