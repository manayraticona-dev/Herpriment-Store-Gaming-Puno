// QUÉ HACE: arranca React y envuelve la app con el router, la sesión y el carrito.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import SesionProvider from './contexto/SesionProvider'
import CarritoProvider from './contexto/CarritoProvider'
import App from './App'
import '@fontsource-variable/inter'
import '@fontsource-variable/fredoka'
import '@fontsource/orbitron/700.css'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SesionProvider>
        <CarritoProvider>
          <App />
        </CarritoProvider>
      </SesionProvider>
    </BrowserRouter>
  </StrictMode>,
)
