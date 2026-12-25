const Icon = ({ path }: { path: string }) => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d={path} />
  </svg>
)

export const HomeIcon = () => <Icon path="M4 11 L12 4 L20 11 M6.5 10 V19.5 H17.5 V10" />
export const HelpIcon = () => (
  <Icon path="M8.5 9 a3.6 3.6 0 1 1 5.2 3.2 c-1.2.6-1.7 1.2-1.7 2.5 M12 19 v.01" />
)
export const SpeakerIcon = () => (
  <Icon path="M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4Z M15.5 9 a4.5 4.5 0 0 1 0 6 M18.3 6.5 a8 8 0 0 1 0 11" />
)
export const CloseIcon = () => <Icon path="M6 6 L18 18 M18 6 L6 18" />
export const AgainIcon = () => <Icon path="M19 12 a7 7 0 1 1-2.2-5.1 M19.5 3.5 V7.8 H15.2" />
export const NextIcon = () => <Icon path="M9 6 L16 12 L9 18" />
