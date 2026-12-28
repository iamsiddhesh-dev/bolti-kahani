/** Every page that is not a scene of the story. The village stays behind all of them. */
export type PageName = KitePage | SpeakPage | PaperPage

/** The boy and his kite are the page. */
type KitePage = 'open' | 'language' | 'home'
/** The boy stands over the words the child says. */
type SpeakPage = 'practice'
/** Sheets of paper that hang over the village. */
type PaperPage = 'stories' | 'howto' | 'flowers' | 'card' | 'settings' | 'mic'

const PAPERS: readonly PageName[] = ['stories', 'howto', 'flowers', 'card', 'settings', 'mic'] satisfies PaperPage[]
export const isPaper = (page: PageName): page is PaperPage => PAPERS.includes(page)
