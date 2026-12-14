// QUÉ HACE: botones de modo oscuro y de nieve. Recuerda lo elegido en este navegador.
// CÓMO EXPLICARLO: "pone un atributo en <html> y el CSS cambia según ese atributo".
import { useEffect, useState } from 'react'
import { Moon, Snowflake, Sun } from 'lucide-react'

function useAjuste(nombre, porDefecto) {
  const [valor, setValor] = useState(() => localStorage.getItem(nombre) ?? porDefecto())
  useEffect(() => {
    document.documentElement.dataset[nombre] = valor
    localStorage.setItem(nombre, valor)
  }, [nombre, valor])
  return [valor, setValor]
}

export default function Ajustes() {
  const [modo, setModo] = useAjuste('modo', () => 'claro')
  // En diciembre la nieve empieza encendida
  const [nieve, setNieve] = useAjuste('nieve', () => (new Date().getMonth() === 11 ? 'si' : 'no'))
  const oscuro = modo === 'oscuro'
  return (
    <div className="flex gap-2">
      <button type="button" className="ajuste" aria-pressed={oscuro} aria-label="Modo oscuro" title="Modo oscuro" onClick={() => setModo(oscuro ? 'claro' : 'oscuro')}>
        {oscuro ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      </button>
      <button type="button" className="ajuste" aria-pressed={nieve === 'si'} aria-label="Nieve" title="Nieve" onClick={() => setNieve(nieve === 'si' ? 'no' : 'si')}>
        <Snowflake size={18} aria-hidden="true" />
      </button>
    </div>
  )
}
