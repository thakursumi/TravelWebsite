import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'Unexpected display error' };
  }

  componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Aurelia ErrorBoundary caught error:', error, info.componentStack);
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <section className="not-found error-recovery" role="alert">
        <span>SOMETHING WENT OFF-ROUTE</span>
        <h1>
          Let’s find our<br />
          <em>bearings again.</em>
        </h1>
        <p>
          We hit an unexpected issue displaying this section. You can try loading it again or return to the homepage.
        </p>
        <div>
          <button type="button" className="button button-dark" onClick={this.handleRetry}>
            <RotateCcw size={15} /> Try again
          </button>
          <a className="text-link" href="/">
            Return home <ArrowRight size={15} />
          </a>
        </div>
      </section>
    );
  }
}
