import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { languageFromPath } from './i18n/index.ts'
import './styles/global.scss'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App language={languageFromPath(window.location.pathname)} />
  </StrictMode>,
)
