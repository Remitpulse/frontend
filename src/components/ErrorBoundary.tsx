import React, { Component, type ReactNode, type ErrorInfo } from "react";
import { Icon } from "./ui.js";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div role="alert" className="rp-page" style={{ paddingTop: 80 }}>
          <div className="rp-empty">
            <span style={{ color: "var(--red)" }}>
              <Icon name="warning" size={44} />
            </span>
            <h3>Something went wrong</h3>
            <p>
              An unexpected error occurred. Try reloading the page, or click the button below to
              retry.
            </p>
            <button type="button" onClick={this.handleRetry} className="rp-btn rp-btn--primary">
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

