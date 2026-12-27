import { useEffect, useState } from 'react'
import { ADDRESS } from '../product'
import { garlandOf, useProgress } from '../progress'
import { PlayIcon, ShareIcon } from '../ui/icons'
import { MainButton, Page, Panel, T } from '../ui/kit'
import { FlowerIcon } from '../ui/Flower'
import './card.css'
import { drawCard } from './drawCard'
import { openPage } from './open'

export function CardPage() {
  const hasFlowers = useProgress((progress) => garlandOf(progress.days).length > 0)
  return (
    <Page name="card" title="My card">
      {hasFlowers ? <Card /> : <NoCard />}
    </Page>
  )
}

function NoCard() {
  return (
    <>
      <Panel className="no-card">
        <FlowerIcon />
        <T en="Your card comes with your first flower!" />
      </Panel>
      <MainButton icon={<PlayIcon />} en="Play today’s story" onClick={() => openPage('home')} />
    </>
  )
}

type Picture = { file: File; url: string }

/** The picture to share. It is made here in the browser and only leaves it when they share it. */
function Card() {
  const days = useProgress((progress) => garlandOf(progress.days).length)
  const sentence = useProgress((progress) => progress.said.at(-1))
  const [picture, setPicture] = useState<Picture>()
  const [isSaved, setIsSaved] = useState(false)
  const words = `${days} ${days === 1 ? 'day' : 'days'} of speaking English!`

  useEffect(() => {
    let isOver = false
    let url = ''
    void drawCard(days, sentence).then((blob) => {
      if (isOver) return
      url = URL.createObjectURL(blob)
      setPicture({ url, file: new File([blob], 'talking-tales.png', { type: blob.type }) })
    })
    return () => {
      isOver = true
      URL.revokeObjectURL(url)
    }
  }, [days, sentence])

  async function share({ file, url }: Picture) {
    const post = { files: [file], text: `${words} https://${ADDRESS}` }
    if (navigator.canShare?.(post)) {
      try {
        return await navigator.share(post)
      } catch (problem) {
        // They closed the share window, or tapped again while it was open.
        if (['AbortError', 'InvalidStateError'].includes((problem as Error).name)) return
      }
    }
    Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
    setIsSaved(true)
  }

  return (
    <>
      <div className="place">
        <div className="picture">{picture && <img src={picture.url} alt={words} />}</div>
      </div>
      <MainButton
        icon={<ShareIcon />}
        en={isSaved ? 'Picture saved' : 'Share this picture'}
        disabled={!picture}
        onClick={() => picture && void share(picture)}
      />
    </>
  )
}
