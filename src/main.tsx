import { createRoot } from 'react-dom/client'
import { App } from './App'
import { watchBackButton } from './pages/goBack'
import './ui/styles.css'
import './ui/pages.css'

watchBackButton()
createRoot(document.getElementById('root')!).render(<App />)
