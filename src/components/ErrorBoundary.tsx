import React, { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8F4] dark:bg-[#0E111A] px-6 py-12">
          <div className="max-w-md w-full bg-white dark:bg-[#171B28] border border-[#E8E2D6] dark:border-[#262C3F] rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#1A1B26] dark:text-[#F2EDE4]">
              Something interrupted the reading
            </h1>
            <p className="mt-3 text-sm text-[#565869] dark:text-[#A7AEC0] leading-relaxed">
              Please reload the page to return to your daily shloka. Your saved progress remains safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1F4B6E] dark:bg-[#C99A45] text-white dark:text-[#0E111A] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
