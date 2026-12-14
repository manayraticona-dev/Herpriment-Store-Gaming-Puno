// QUÉ HACE: "caja compartida" con el carrito del comprador.
import { createContext, useContext } from 'react'

export const CarritoContext = createContext(null)
export const useCarrito = () => useContext(CarritoContext)
export const MAXIMO = 5
