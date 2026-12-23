import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, ExternalLink, RotateCcw } from 'lucide-react';
import { FIREBASE_CONSOLE_DATA_URL, type FirestoreErrorInfo } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  firestoreError: FirestoreErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    firestoreError: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    let parsed: FirestoreErrorInfo | null = null;
    try {
      const candidate = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
      if (candidate && typeof candidate.error === 'string' && candidate.operationType) {
        parsed = candidate as FirestoreErrorInfo;
      }
    } catch {
      parsed = null;
    }
    return {
      hasError: true,
      errorMessage: parsed ? parsed.error : error.message || 'An unexpected error occurred.',
      firestoreError: parsed,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '', firestoreError: null });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isQuotaError =
      this.state.errorMessage.toLowerCase().includes('quota') ||
      this.state.errorMessage.toLowerCase().includes('resource-exhausted');
    const isPermissionError =
      this.state.errorMessage.toLowerCase().includes('permission') ||
      this.state.errorMessage.toLowerCase().includes('insufficient');

    return (
      <div className="min-h-screen bg-[#F6FAFD] dark:bg-[#0F1416] text-[#171C1F] dark:text-[#E1E5EA] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#343B40] p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#FFEDE8] dark:bg-[#421B15] text-[#BA1A1A] dark:text-[#FFB4AB] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold">
                {isQuotaError
                  ? 'Firestore quota reached'
                  : isPermissionError
                  ? 'Sync permission issue'
                  : 'Something went wrong'}
              </h1>
              <p className="text-xs text-[#42474E] dark:text-[#A1AAB2]">
                Cadence paused to protect your data.
              </p>
            </div>
          </div>

          <p className="text-sm text-[#42474E] dark:text-[#B8C0C7] leading-relaxed mb-4 break-words">
            {isPermissionError
              ? 'Please make sure you are signed in with a verified Google account that owns this data.'
              : isQuotaError
              ? 'Your free Firestore daily quota may be exhausted. Wait for the reset or upgrade your Firebase plan.'
              : this.state.errorMessage}
          </p>

          {this.state.firestoreError?.path && (
            <div className="mb-4 rounded-xl bg-[#EEF3F7] dark:bg-[#23292D] px-3 py-2 text-xs font-mono text-[#42474E] dark:text-[#A1AAB2] break-all">
              {this.state.firestoreError.operationType.toUpperCase()} · {this.state.firestoreError.path}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2.5 text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
            {(isQuotaError || this.state.firestoreError) && (
              <a
                href={FIREBASE_CONSOLE_DATA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2.5 text-sm font-medium text-[#00477D] dark:text-[#A1C9FF] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] transition-colors"
              >
                Open Firebase console
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }
}
