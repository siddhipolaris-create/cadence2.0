import { X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/PWAComponents';
import { AppShell } from './components/SharedUI';
import { CadenceProvider, useCadence } from './context/CadenceContext';
import { AlarmRingingScreen } from './screens/AlarmRingingScreen';
import { CalendarSettingsScreen } from './screens/CalendarSettingsScreen';
import { DailyJournalScreen } from './screens/DailyJournalScreen';
import { FinanceScreen } from './screens/FinanceScreen';
import { GoalsPrioritiesScreen } from './screens/GoalsPrioritiesScreen';
import { LifeDashboardScreen } from './screens/LifeDashboardScreen';
import { ReviewsHistoryScreen } from './screens/ReviewsHistoryScreen';
import { TodayRoutineScreen } from './screens/TodayRoutineScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

function ToastBanner() {
  const { toast, dismissToast } = useCadence();
  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'bg-[#BA1A1A] text-white'
      : toast.tone === 'success'
      ? 'bg-[#006875] text-white'
      : 'bg-[#171C1F] dark:bg-[#E1E5EA] text-white dark:text-[#171C1F]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[calc(100%-2rem)] rounded-2xl px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-xs font-medium ${toneClass}`}
    >
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss message"
        className="opacity-80 hover:opacity-100 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

function CadenceRouter() {
  const { authReady, activeScreen } = useCadence();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6FAFD] dark:bg-[#0F1416] flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-2xl font-bold text-[#00477D] dark:text-[#A1C9FF]">
            Cadence
          </p>
          <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">Loading workspace…</p>
        </div>
      </div>
    );
  }

  let content = null;
  if (activeScreen === 'welcome') {
    content = <WelcomeScreen />;
  } else if (activeScreen === 'alarm') {
    content = <AlarmRingingScreen />;
  } else {
    content = (
      <AppShell>
        {activeScreen === 'life' && <LifeDashboardScreen />}
        {activeScreen === 'today' && <TodayRoutineScreen />}
        {activeScreen === 'goals' && <GoalsPrioritiesScreen />}
        {activeScreen === 'finance' && <FinanceScreen />}
        {activeScreen === 'journal' && <DailyJournalScreen />}
        {activeScreen === 'reviews' && <ReviewsHistoryScreen />}
        {activeScreen === 'settings' && <CalendarSettingsScreen />}
      </AppShell>
    );
  }

  return (
    <>
      <OfflineIndicator />
      {content}
      <ToastBanner />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CadenceProvider>
        <CadenceRouter />
      </CadenceProvider>
    </ErrorBoundary>
  );
}
