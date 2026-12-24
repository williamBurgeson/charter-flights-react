import { Component, type ReactNode } from 'react'

type Props = {
  // What to show in place of the children if they fail
  fallback: ReactNode
  children: ReactNode
}

// Keeps a failure in one part of the page from taking the rest down with it. React
// only offers this to class components
export default class ErrorBoundaryComponent extends Component<Props, { hasFailed: boolean }> {
  state = { hasFailed: false }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Part of the page failed', error)
  }

  render() {
    return this.state.hasFailed ? this.props.fallback : this.props.children
  }
}
