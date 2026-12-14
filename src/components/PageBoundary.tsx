import { Component, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface Props {
  children: ReactNode;
  title: string;
  retry: string;
}
interface State {
  hasError: boolean;
  message: string;
}

// Small, inline error for one page. The shell and the sidebar stay usable.
class Boundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message ?? '' };
  }

  componentDidCatch(error: Error) {
    console.error('[Smart Restock AI] page error:', error);
  }

  private reset = () => this.setState({ hasError: false, message: '' });

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="glass flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[rgba(240,82,79,0.12)] text-[var(--danger)]" aria-hidden="true">
            <AlertTriangle size={17} strokeWidth={1.9} />
          </span>
          <div>
            <p className="text-[13.5px] font-semibold">{this.props.title}</p>
            {this.state.message ? <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">{this.state.message}</p> : null}
          </div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={this.reset}>
          <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
          {this.props.retry}
        </button>
      </div>
    );
  }
}

export function PageBoundary({ children }: { children: ReactNode }) {
  const { t } = useApp();
  const location = useLocation();
  return (
    <Boundary key={location.pathname} title={t('common.sectionError')} retry={t('common.retry')}>
      {children}
    </Boundary>
  );
}
