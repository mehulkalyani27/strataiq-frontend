import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorPanel } from '../ui/error-panel'

interface ErrorBoundaryProps {
  title?: string
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full min-h-40 items-center justify-center p-6">
          <ErrorPanel
            title={this.props.title ?? 'Unexpected UI error'}
            error={this.state.error}
            onRetry={() => this.setState({ error: null })}
            className="w-full max-w-2xl"
          />
        </div>
      )
    }
    return this.props.children
  }
}
