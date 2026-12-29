import type { CSSProperties } from 'react'
import { useProgress } from '../progress'
import { sceneLeft, STORIES, STORY_IDS } from '../story'
import { BudIcon } from '../ui/Flower'
import { Kite } from '../ui/Kite'
import { CREAM_KITE } from '../ui/kiteColors'
import { Page, Panel, T } from '../ui/kit'
import { showStory } from './open'
import './stories.css'

/** Blank kites for the stories that are still to come. */
const COMING = 3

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
                  <Kite colors={colors} />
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
          {Array.from({ length: COMING }, (_, i) => (
            <span key={i} className="small-kite" style={{ '--i': i } as CSSProperties}>
              <Kite colors={CREAM_KITE} />
              <BudIcon isNext />
            </span>
          ))}
        </div>
      </Panel>
    </Page>
  )
}
