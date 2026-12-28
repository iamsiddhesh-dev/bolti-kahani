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
export const KitesIcon = () => (
  <Icon path="M8 3 L13 8 L8 13 L3 8Z M17 8.5 L21 12.5 L17 16.5 L13 12.5Z M8 16 L10.8 18.8 L8 21.6 L5.2 18.8Z" />
)
export const HelpIcon = () => (
  <Icon path="M8.5 9 a3.6 3.6 0 1 1 5.2 3.2 c-1.2.6-1.7 1.2-1.7 2.5 M12 19 v.01" />
)
export const SpeakerIcon = () => (
  <Icon path="M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4Z M15.5 9 a4.5 4.5 0 0 1 0 6 M18.3 6.5 a8 8 0 0 1 0 11" />
)
export const CloseIcon = () => <Icon path="M6 6 L18 18 M18 6 L6 18" />
export const AgainIcon = () => <Icon path="M6.6 7.4 a7.4 7.4 0 1 1-2 5.8 M6.2 3 V7.8 H11" />
export const NextIcon = () => <Icon path="M9 6 L16 12 L9 18" />
export const ShareIcon = () => <Icon path="M12 14.5 V4 M8 7.6 L12 3.8 L16 7.6 M7 11 H5.5 V20 H18.5 V11 H17" />
export const MicIcon = () => (
  <Icon path="M12 4 a2.8 2.8 0 0 1 2.8 2.8 V11 a2.8 2.8 0 0 1-5.6 0 V6.8 A2.8 2.8 0 0 1 12 4 M6 11.5 a6 6 0 0 0 12 0 M12 17.5 V20.5" />
)
export const SettingsIcon = () => (
  <Icon path="M4 7 H11 M17 7 H20 M14 4.4 a2.6 2.6 0 1 0 0 5.2 a2.6 2.6 0 0 0 0-5.2 M4 17 H7 M13 17 H20 M10 14.4 a2.6 2.6 0 1 0 0 5.2 a2.6 2.6 0 0 0 0-5.2" />
)
export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden>
    <path
      d="M7.5 5.2 C7.5 4 8.7 3.4 9.7 4 L19.3 10.4 C20.3 11.1 20.3 12.7 19.3 13.4 L9.7 19.9 C8.7 20.5 7.5 19.9 7.5 18.7Z"
      fill="currentColor"
    />
  </svg>
)
export const CallIcon = () => (
  <Icon path="M6 4 H9.2 L10.8 8.2 L8.7 9.8 a11 11 0 0 0 5.5 5.5 L15.8 13.2 L20 14.8 V18 a2 2 0 0 1-2.2 2 A15.5 15.5 0 0 1 4 6.2 A2 2 0 0 1 6 4Z" />
)
export const PeopleIcon = () => (
  <Icon path="M9 4.5 a3 3 0 1 0 0 6 a3 3 0 0 0 0-6 M3.5 20 V17.5 a5.5 5.5 0 0 1 11 0 V20 M17.2 10.5 a2.2 2.2 0 1 0 0 4.4 a2.2 2.2 0 0 0 0-4.4 M17.5 17.5 a3 3 0 0 1 3 2.5" />
)
export const SunIcon = () => (
  <Icon path="M12 7.8 a4.2 4.2 0 1 0 0 8.4 a4.2 4.2 0 0 0 0-8.4 M12 2.5 V4 M12 20 V21.5 M2.5 12 H4 M20 12 H21.5 M5.3 5.3 L6.3 6.3 M17.7 17.7 L18.7 18.7 M18.7 5.3 L17.7 6.3 M6.3 17.7 L5.3 18.7" />
)
export const MoonIcon = () => <Icon path="M19.5 14.2 A8 8 0 1 1 9.8 4.5 A6.4 6.4 0 0 0 19.5 14.2Z" />
