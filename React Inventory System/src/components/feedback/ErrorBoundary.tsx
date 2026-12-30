import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('InventoryPro render error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
            <AlertTriangle className="mx-auto text-red-600" />
            <h1 className="mt-3 font-semibold text-slate-900">The application encountered an error</h1>
            <p className="mt-2 text-sm text-slate-500">Reload the page to continue. Your locally stored data has not been removed.</p>
            <button className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white" onClick={() => location.reload()}>
              Reload application
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
