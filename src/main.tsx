import { createRoot } from 'react-dom/client'
import { App } from './App'
import { watchBackButton } from './pages/goBack'
import { stayAwakeInStories } from './stayAwake'
import './ui/styles.css'
import './ui/pages.css'

watchBackButton()
stayAwakeInStories()
createRoot(document.getElementById('root')!).render(<App />)
