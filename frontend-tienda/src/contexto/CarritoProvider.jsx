// QUÉ HACE: guarda el carrito en localStorage (no es un dato sensible).
// POR QUÉ ASÍ: el precio que se ve es informativo; el real lo pone la base de datos (SEC-02).
// CÓMO EXPLICARLO: "cambiar el precio en el navegador no sirve: solo envío producto y cantidad".
import { useEffect, useState } from 'react'
import { CarritoContext, MAXIMO } from './CarritoContext'

function leer() {
  try {
    return JSON.parse(localStorage.getItem('hs_carrito')) ?? []
  } catch {
    return []
  }
}

export default function CarritoProvider({ children }) {
  const [items, setItems] = useState(leer)

  useEffect(() => localStorage.setItem('hs_carrito', JSON.stringify(items)), [items])

  const cambiar = (idProducto, cantidad) => setItems((actuales) => actuales
    .map((i) => (i.idProducto === idProducto ? { ...i, cantidad: Math.min(Math.max(cantidad, 1), MAXIMO) } : i)))

  const agregar = (p) => setItems((actuales) => (actuales.some((i) => i.idProducto === p.id_producto)
    ? actuales.map((i) => (i.idProducto === p.id_producto ? { ...i, cantidad: Math.min(i.cantidad + 1, MAXIMO) } : i))
    : [...actuales, { idProducto: p.id_producto, nombre: p.nombre, precio: p.precio_final, cantidad: 1 }]))

  const quitar = (idProducto) => setItems((actuales) => actuales.filter((i) => i.idProducto !== idProducto))
  const vaciar = () => setItems([])
  const total = items.reduce((suma, i) => suma + i.precio * i.cantidad, 0)

  return <CarritoContext value={{ items, agregar, cambiar, quitar, vaciar, total }}>{children}</CarritoContext>
}
