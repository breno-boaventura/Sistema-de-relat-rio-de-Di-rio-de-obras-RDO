import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { getQuotaUpgradeUrl } from '../firebase';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const rawMsg = error?.message || 'Erro inesperado no aplicativo.';
    let parsedMsg = rawMsg;
    try {
      const parsed = JSON.parse(rawMsg);
      if (parsed && typeof parsed.error === 'string') {
        parsedMsg = parsed.error;
      }
    } catch {
      // plain string error
    }

    const isQuotaError =
      parsedMsg.includes('Quota exceeded') ||
      parsedMsg.includes('Free daily') ||
      parsedMsg.includes('resource-exhausted');

    return {
      hasError: true,
      message: parsedMsg,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary capturou erro:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white border border-red-200 p-6 shadow-xl text-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <div className="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">Ocorreu um problema na sincronização</h2>
                <p className="text-xs text-slate-500">Seus dados locais continuam protegidos no aparelho.</p>
              </div>
            </div>

            {this.state.isQuotaError ? (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-2">
                <p className="font-semibold">Limite diário gratuito do Firebase atingido.</p>
                <p>
                  A cota gratuita reinicia diariamente à meia-noite (horário do Pacífico). Você pode continuar usando o app localmente ou gerenciar o plano no console:
                </p>
                <a
                  href={getQuotaUpgradeUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block font-bold underline text-blue-800"
                >
                  Abrir Console do Firestore
                </a>
              </div>
            ) : (
              <p className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-700 break-words">
                {this.state.message}
              </p>
            )}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Recarregar Aplicativo</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
