// The back office's page (item 184, admin.html): its own light app, no 3D and none of the game's stylesheet
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './admin.css'
import '@/ui/kit/pressFeel'
// (in development: a hot update run on up through its importers loads the page again whole, item 1798)
import '@/scene/kit/devReload'
import { AdminApp } from './AdminApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
)
