import { T } from './kit'

/** For a child in real trouble. It stays on screen until the scene ends. */
export function Helpline() {
  return (
    <aside className="helpline">
      <p><T en="Need help? You can call." /></p>
      <p><strong>112</strong> <T en="Help right now" /></p>
      <p><strong>1098</strong> <T en="Children’s helpline" /></p>
    </aside>
  )
}
