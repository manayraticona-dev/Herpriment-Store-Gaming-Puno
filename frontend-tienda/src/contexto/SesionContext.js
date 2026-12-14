// QUÉ HACE: "caja compartida" con el usuario que inició sesión.
import { createContext, useContext } from 'react'

export const SesionContext = createContext(null)
export const useSesion = () => useContext(SesionContext)
