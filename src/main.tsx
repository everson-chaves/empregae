import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import LimiteDeErro from './components/LimiteDeErro'
import { instalarCapturaGlobal } from './lib/observabilidade'
import './styles/base.css'

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Elemento #root nao encontrado no index.html')

// T10.3 — erro que escapa de todo try/catch também chega ao log central.
instalarCapturaGlobal()

createRoot(raiz).render(
  <StrictMode>
    <LimiteDeErro>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </LimiteDeErro>
  </StrictMode>,
)
