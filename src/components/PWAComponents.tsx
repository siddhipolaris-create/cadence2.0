import { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  variant = 'default',
  className = '',
  showAlwaysInSettings = false,
}: {
  variant?: 'default' | 'compact' | 'sidebar';
  className?: string;
  showAlwaysInSettings?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (!showAlwaysInSettings) return null;
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#006875] dark:text-[#7BD4E4]">
        <Smartphone className="w-3.5 h-3.5" />
        Installed on this device
      </span>
    );
  }

  const label = isInstallable
    ? 'Install app'
    : isIOS
    ? 'Install on iPhone'
    : 'Install app';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  // Outside Settings, only render when natively installable or on iOS Safari
  if (!showAlwaysInSettings && !isInstallable && !isIOS) {
    return null;
  }

  const btnClass =
    variant === 'sidebar'
      ? `w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#006875] dark:text-[#7BD4E4] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] transition-colors cursor-pointer ${className}`
      : variant === 'compact'
      ? `inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] px-3 py-1.5 text-xs font-semibold text-[#00477D] dark:text-[#A1C9FF] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] transition-colors cursor-pointer ${className}`
      : `inline-flex items-center justify-center gap-2 rounded-xl bg-[#006875] dark:bg-[#7BD4E4] text-white dark:text-[#0F1416] px-4 py-2 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer ${className}`;

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={btnClass}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="absolute inset-0 bg-[#0F1416]/45 backdrop-blur-[2px]"
            onClick={() => setShowGuide(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Cadence"
            className="relative w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#343B40] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-[#171C1F] dark:text-[#E1E5EA]">
                {isIOS ? 'Install on iPhone / iPad' : 'Install Cadence'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#42474E] dark:text-[#B8C0C7] leading-relaxed mb-5">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#006875] dark:text-[#7BD4E4] mt-0.5">1.</span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1 text-[#171C1F] dark:text-[#E1E5EA]"><Share className="w-3.5 h-3.5" /> Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#006875] dark:text-[#7BD4E4] mt-0.5">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-[#171C1F] dark:text-[#E1E5EA]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#006875] dark:text-[#7BD4E4] mt-0.5">3.</span>
                  <span>Tap <strong className="text-[#171C1F] dark:text-[#E1E5EA]">Add</strong> to launch Cadence like a native app.</span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-[#42474E] dark:text-[#B8C0C7] leading-relaxed mb-5">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#006875] dark:text-[#7BD4E4] mt-0.5">1.</span>
                  <span>
                    Open your browser menu (<strong className="text-[#171C1F] dark:text-[#E1E5EA]">⋮</strong> on Chrome/Android, or the install icon in the address bar on desktop).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-[#006875] dark:text-[#7BD4E4] mt-0.5">2.</span>
                  <span>
                    Tap <strong className="text-[#171C1F] dark:text-[#E1E5EA]">Install app</strong> or <strong className="text-[#171C1F] dark:text-[#E1E5EA]">Add to Home screen</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] py-2.5 text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-full bg-[#9A4E00] text-white px-3.5 py-1.5 text-xs font-medium shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline — cached app ready</span>
    </div>
  );
}
