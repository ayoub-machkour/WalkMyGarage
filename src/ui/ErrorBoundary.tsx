import { Component, type ReactNode } from 'react';
import { STORAGE_KEY } from '../store/persistence';

interface State {
  error: Error | null;
}

/** Last line of defence: offers to reset a plan that keeps crashing the app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  private reset = () => {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash">
        <h2>Something went wrong</h2>
        <p className="muted">{this.state.error.message}</p>
        <div className="row">
          <button className="btn" onClick={() => window.location.reload()}>Reload</button>
          <button className="btn" onClick={this.reset}>Reset to starter plan</button>
        </div>
      </div>
    );
  }
}
