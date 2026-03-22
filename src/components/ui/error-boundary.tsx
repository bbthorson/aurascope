'use client';

import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
          <AlertTriangle className="w-12 h-12 text-accent/60" />
          <div className="space-y-2">
            <h2 className="text-xl font-serif text-foreground">The stars have misaligned</h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              Something unexpected happened. Try refreshing, or head back to your aurascope.
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={this.handleReset}
              className="rounded-full border-border text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
            <Button
              variant="ghost"
              onClick={() => window.location.href = '/aurascope'}
              className="rounded-full text-accent hover:text-accent/80"
            >
              Back to Aurascope
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
