import type { CSSProperties } from 'react'
import { useProgress } from '../progress'
import { sceneLeft, STORIES, STORY_IDS } from '../story'
import { BudIcon } from '../ui/Flower'
import { Kite, type KitePattern } from '../ui/Kite'
import { CREAM_KITE } from '../ui/kiteColors'
import { Page, Panel, T } from '../ui/kit'
import { showStory } from './open'
import './stories.css'

/** Blank kites for the stories that are still to come. */
const COMING: KitePattern[] = ['frame', 'moon', 'band']

export function StoriesPage() {
  const progress = useProgress()
  return (
    <Page name="stories" title="All stories">
      <Panel>
        <div className="tiles">
          {STORY_IDS.map((id) => {
            const { en, picture, colors } = STORIES[id]
            return (
              <button key={id} className="tile" onClick={() => showStory(id)}>
                <span className="small-kite">
                  <Kite colors={colors} pattern="sun" />
                  <img src={picture} alt="" />
                </span>
                <T en={en} />
                {sceneLeft({ ...progress, picked: id }) && <em><T en="Keep playing" /></em>}
              </button>
            )
          })}
        </div>
      </Panel>
      <Panel title="More stories are coming soon!">
        <div className="coming">
          {COMING.map((pattern, i) => (
            <span key={pattern} className="small-kite" style={{ '--i': i } as CSSProperties}>
              <Kite colors={CREAM_KITE} pattern={pattern} />
              <BudIcon isNext />
            </span>
          ))}
        </div>
      </Panel>
    </Page>
  )
}
