import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fonts (English and Bangla), bundled with the app so they work offline
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/noto-sans-bengali/400.css'
import '@fontsource/noto-sans-bengali/600.css'
// Each part loads its own stylesheet while it is on screen:
// the website in site/SiteApp.jsx, the portals in PortalShell.jsx
import App from './App.jsx'
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
