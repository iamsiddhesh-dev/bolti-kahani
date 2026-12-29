import './ui/story.css'
import './ui/pages.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { watchBackButton } from './pages/goBack'
import { stayAwakeInStories } from './stayAwake'
import { nameTheTab } from './title'

watchBackButton()
nameTheTab()
stayAwakeInStories()
createRoot(document.getElementById('root')!).render(<App />)
