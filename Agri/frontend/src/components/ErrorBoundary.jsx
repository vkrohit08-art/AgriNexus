import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('AGRI NEXUS UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f0f6e9] p-6 text-[#26382d]">
          <div className="max-w-lg rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
            <h1 className="text-xl font-extrabold text-rose-800">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600">
              AGRI NEXUS encountered an unexpected rendering error.
            </p>
            <pre className="mt-3 overflow-auto rounded-xl bg-rose-50 p-3 text-xs text-rose-900">
              {this.state.error?.message || 'Unknown error'}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-[#21875b] px-4 py-2 text-xs font-bold text-white hover:bg-[#176d49]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
