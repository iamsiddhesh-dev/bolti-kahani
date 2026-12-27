import { PlayIcon } from '../ui/icons'
import { MainButton, MicSteps, Page, Panel } from '../ui/kit'
import { Marigold } from '../ui/Marigold'
import './mic.css'
import { startStory } from './open'

/** Before the story, when the browser may not use the mic: how to turn it on, or go on without. */
export function MicPage() {
  return (
    <Page name="mic" title="The mic is off">
      <Panel>
        <Marigold mic="missed" />
        <MicSteps />
      </Panel>
      <MainButton icon={<PlayIcon />} en="Mic not working? Go on" onClick={() => void startStory()} />
    </Page>
  )
}
