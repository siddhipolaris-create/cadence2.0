import { useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  LogIn,
  Sparkles,
} from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { CadenceWordmark, NebulaBackdrop, ToggleSwitch } from '../components/SharedUI';
import { PWAInstallButton } from '../components/PWAComponents';

export function WelcomeScreen() {
  const {
    settings,
    updateSettings,
    signInWithGoogle,
    enterLocalPreview,
    mode,
    setActiveScreen,
    showToast,
  } = useCadence();
  const [signingIn, setSigningIn] = useState(false);

  const handleConnect = async () => {
    setSigningIn(true);
    const ok = await signInWithGoogle();
    setSigningIn(false);
    if (ok) {
      setActiveScreen('life');
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-[#F6FAFD] dark:bg-[#0F1416] text-[#171C1F] dark:text-[#E1E5EA] overflow-hidden">
      <NebulaBackdrop />

      <div className="relative z-10 w-full max-w-2xl mx-auto px-5 sm:px-8 pt-6 pb-10 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 mb-10 sm:mb-14">
          <CadenceWordmark />
          <div className="flex items-center gap-2">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={mode === 'signed_in' ? () => setActiveScreen('life') : enterLocalPreview}
              className="text-sm font-medium text-[#42474E] dark:text-[#A1AAB2] hover:text-[#00477D] dark:hover:text-[#A1C9FF] cursor-pointer px-2 py-1"
            >
              {mode === 'signed_in' ? 'Open dashboard' : 'Preview locally'}
            </button>
          </div>
        </header>

        {/* Hero Copy */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="mb-8 sm:mb-10">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#171C1F] dark:text-[#F0F4F8] mb-4">
              Stay disciplined with alarms that follow your calendar.
            </h1>
            <p className="text-base sm:text-lg text-[#42474E] dark:text-[#B8C0C7] leading-relaxed max-w-xl">
              Sync your routine blocks, goals, finances, and daily journal to one calm workspace backed by Firebase.
            </p>
          </div>

          {/* 3 Setup Cards */}
          <div className="space-y-3 mb-8 sm:mb-10">
            {/* Card 1: Google Account / Calendar Connect */}
            <div className="rounded-2xl bg-white/90 dark:bg-[#1B2023]/90 backdrop-blur border border-[#DCE5EB] dark:border-[#2F363C] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#E3F0FC] dark:bg-[#17304A] text-[#00477D] dark:text-[#A1C9FF] flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-[#171C1F] dark:text-[#E1E5EA]">
                    Google account & sync
                  </h2>
                  <p className="text-xs sm:text-sm text-[#42474E] dark:text-[#A1AAB2] mt-0.5">
                    {mode === 'signed_in'
                      ? 'Connected to your private Firestore workspace.'
                      : 'Sign in with Google to save schedule, goals, finance & journal.'}
                  </p>
                </div>
              </div>
              {mode === 'signed_in' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006875] dark:text-[#7BD4E4] shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  Synced
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={signingIn}
                  className="shrink-0 rounded-xl border border-[#00477D]/25 dark:border-[#A1C9FF]/35 px-3.5 py-2 text-xs font-semibold text-[#00477D] dark:text-[#A1C9FF] hover:bg-[#E3F0FC] dark:hover:bg-[#17304A] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {signingIn ? 'Opening…' : 'Connect'}
                </button>
              )}
            </div>

            {/* Card 2: Alarms & Reminders */}
            <div className="rounded-2xl bg-white/90 dark:bg-[#1B2023]/90 backdrop-blur border border-[#DCE5EB] dark:border-[#2F363C] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#D2F7FF] dark:bg-[#1A3942] text-[#006875] dark:text-[#7BD4E4] flex items-center justify-center shrink-0">
                  <AlarmClock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-[#171C1F] dark:text-[#E1E5EA]">
                    Alarms & strict lock
                  </h2>
                  <p className="text-xs sm:text-sm text-[#42474E] dark:text-[#A1AAB2] mt-0.5">
                    Require intentional check-off before silencing morning blocks.
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.strictLock}
                label="Toggle strict discipline lock"
                onChange={(next) => {
                  void updateSettings({ strictLock: next });
                  showToast(next ? 'Strict check-off enabled.' : 'Flexible alarm mode enabled.');
                }}
              />
            </div>

            {/* Card 3: Daily Quote */}
            <div className="rounded-2xl bg-white/90 dark:bg-[#1B2023]/90 backdrop-blur border border-[#DCE5EB] dark:border-[#2F363C] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EFEAFA] dark:bg-[#2E2546] text-[#5A429A] dark:text-[#C5B3FF] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-[#171C1F] dark:text-[#E1E5EA]">
                    Daily quote anchor
                  </h2>
                  <p className="text-xs sm:text-sm text-[#42474E] dark:text-[#A1AAB2] mt-0.5 italic line-clamp-2">
                    {settings.activeQuoteText}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-medium text-[#5C666E] dark:text-[#98A2AB] shrink-0">
                {settings.quoteTime}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom CTAs */}
        <footer className="flex flex-col sm:flex-row gap-3">
          {mode === 'signed_in' ? (
            <button
              type="button"
              onClick={() => setActiveScreen('today')}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-6 py-3.5 text-sm font-semibold hover:opacity-92 transition-opacity cursor-pointer shadow-sm"
            >
              Start today&apos;s routine
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleConnect}
                disabled={signingIn}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-6 py-3.5 text-sm font-semibold hover:opacity-92 transition-opacity cursor-pointer shadow-sm disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                {signingIn ? 'Signing in…' : 'Sign in with Google'}
              </button>
              <button
                type="button"
                onClick={enterLocalPreview}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/90 dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#343B40] text-[#171C1F] dark:text-[#E1E5EA] px-5 py-3.5 text-sm font-medium hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] transition-colors cursor-pointer"
              >
                Explore preview
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
