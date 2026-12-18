import { useState } from 'react';
import { Smartphone, Download, CheckCircle2, Wifi, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallBannerProps {
  onOpenAndroidGuide: () => void;
}

export function PWAInstallBanner({ onOpenAndroidGuide }: PWAInstallBannerProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);

  return (
    <div className="bg-slate-900 text-white text-xs px-4 py-2 border-b border-slate-800 print:hidden flex flex-wrap items-center justify-between gap-2">
      {/* Left: App status & offline indicator */}
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5 font-medium text-slate-200">
          <Smartphone className="w-4 h-4 text-emerald-400" />
          <span>App Móvel Android</span>
        </span>

        {/* Offline / Online pill */}
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium text-[11px] ${
            isOnline
              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
              : 'bg-amber-950 text-amber-300 border border-amber-800 animate-pulse'
          }`}
        >
          {isOnline ? (
            <>
              <Wifi className="w-3 h-3 text-emerald-400" />
              Online
            </>
          ) : (
            <>
              <WifiOff className="w-3 h-3 text-amber-400" />
              Offline (Salva local)
            </>
          )}
        </span>

        {isInstalled && (
          <span className="hidden md:inline-flex items-center gap-1 text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Instalado
          </span>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {isInstallable && !dismissed && (
          <button
            onClick={async () => {
              const res = await install();
              if (!res) onOpenAndroidGuide();
            }}
            className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-md shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instalar App</span>
          </button>
        )}

        <button
          onClick={onOpenAndroidGuide}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-medium rounded-md border border-slate-700 transition-colors cursor-pointer text-[11px]"
        >
          <span>Instruções Android</span>
        </button>
      </div>
    </div>
  );
}
