import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[DemandIQ] component error:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="grid min-h-[60vh] place-items-center px-6">
        <div className="glass max-w-md p-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white/5 text-2xl" aria-hidden="true">
            ⚠️
          </div>
          <p className="text-[15px] font-semibold">কিছু একটা ভুল হয়েছে</p>
          <p className="mt-1 text-[12.5px] text-[var(--muted)]">{this.state.message}</p>
          <button className="btn btn-sm mt-4" onClick={() => window.location.reload()}>
            আবার লোড করুন
          </button>
        </div>
      </div>
    );
  }
}
