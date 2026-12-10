import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function ErrorFallback({ message, onReset }: { message: string; onReset: () => void }) {
  const { t } = useLanguage();

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {t.errorBoundary.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {message || t.errorBoundary.fallbackMessage}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
        >
          {t.errorBoundary.reloadWorkspace}
        </button>
      </div>
    </main>
  );
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '',
    };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error captured cleanly by React boundary state without leaking internals
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback
          message={this.state.message}
          onReset={() => this.setState({ hasError: false, message: '' })}
        />
      );
    }

    return this.props.children;
  }
}
