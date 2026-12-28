import './ui/styles.css'
import './ui/story.css'
import './ui/pages.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { watchBackButton } from './pages/goBack'
import { stayAwakeInStories } from './stayAwake'

watchBackButton()
stayAwakeInStories()
createRoot(document.getElementById('root')!).render(<App />)
