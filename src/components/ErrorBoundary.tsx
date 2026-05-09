import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: unknown) {
    console.error("[App ErrorBoundary]", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 z-[9999] bg-black text-white p-8 overflow-auto font-mono text-xs">
          <h1 className="text-orange-500 text-lg font-black uppercase tracking-[0.4em] mb-4">
            Render Error
          </h1>
          <pre className="whitespace-pre-wrap break-words text-red-400">
            {this.state.error.message}
          </pre>
          <pre className="whitespace-pre-wrap break-words text-white/50 mt-4">
            {this.state.error.stack}
          </pre>
          <button
            onClick={() => this.setState({ error: null })}
            className="mt-6 px-4 py-2 border border-orange-500/50 text-orange-500 uppercase tracking-widest"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
