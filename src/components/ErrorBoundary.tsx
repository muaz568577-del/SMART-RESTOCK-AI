import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { translate } from '../i18n';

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
    const lang = document.documentElement.lang === 'en' ? 'en' : 'bn';
    return (
      <div className="grid min-h-[60vh] place-items-center px-6">
        <div className="glass max-w-md p-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-[12px] bg-white/5 text-[var(--danger)]" aria-hidden="true">
            <AlertTriangle size={22} strokeWidth={1.8} />
          </div>
          <p className="text-[15px] font-semibold">{translate('common.errorTitle', lang)}</p>
          <p className="mt-1 text-[12.5px] text-[var(--muted)]">{this.state.message}</p>
          <button type="button" className="btn btn-primary btn-sm mt-4" onClick={() => window.location.reload()}>
            {translate('common.reload', lang)}
          </button>
        </div>
      </div>
    );
  }
}
