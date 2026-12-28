import type { English } from '../languages'
import type { Words } from '../scenes/scene'

type Help = { voice: Words; title: English; what: English }

/** The voice says both, the title and what to do, for a child who can't read yet. */
const help = (voice: string, title: English, what: English): Help => ({ title, what, voice: { voice, told: true, en: title } })

export const TRUST = help('help-trust', 'Please tell a grown-up you trust.', 'You did nothing wrong.')

/**
 * Checked on Dec 28, 2026 with India's Ministry of Women and Child Development and the press office of the government:
 * 112 is police, fire and ambulance. 1098 is for children, free, day and night.
 */
export const NUMBERS = [
  { number: '112', ...help('help-112', 'In danger right now?', 'Please call the police, an ambulance or the fire brigade. Say where you are.') },
  { number: '1098', ...help('help-1098', 'Sad, hurt or afraid?', 'Please call the children’s helpline and say what happened. It is free, day and night.') },
]
