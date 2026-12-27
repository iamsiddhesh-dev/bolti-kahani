/** Every page that is not a scene of the story. The village stays behind all of them. */
export type PageName = KitePage | PaperPage

/** The boy and his kite are the page. */
type KitePage = 'open' | 'language' | 'home'
/** Sheets of paper that hang over the village. */
type PaperPage = 'howto' | 'flowers' | 'card' | 'settings' | 'mic'

export const isPaper = (page: PageName): page is PaperPage => page !== 'open' && page !== 'language' && page !== 'home'
