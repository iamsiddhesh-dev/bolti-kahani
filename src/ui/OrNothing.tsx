import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode; onProblem: () => void }

/** Shows nothing in place of a part that broke, and the rest of the page goes on. A browser without 3D still has all the pages. */
export class OrNothing extends Component<Props, { isBroken: boolean }> {
  state = { isBroken: false }
  static getDerivedStateFromError = () => ({ isBroken: true })
  componentDidCatch() {
    this.props.onProblem()
  }
  render() {
    return this.state.isBroken ? null : this.props.children
  }
}
