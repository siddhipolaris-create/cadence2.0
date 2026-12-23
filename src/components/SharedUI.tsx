import { useEffect, useState, type ReactNode } from 'react';
import {
  AlarmClock,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { ASSETS } from '../lib/defaults';
import type { ScreenId } from '../types';
import { PWAInstallButton } from './PWAComponents';

export function NebulaBackdrop({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`} aria-hidden="true">
      <img
        src={ASSETS.nebulaBackdrop}
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover opacity-55 dark:opacity-25 scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#F6FAFD]/75 via-[#F6FAFD]/85 to-[#F6FAFD] dark:from-[#0F1416]/80 dark:via-[#0F1416]/90 dark:to-[#0F1416]" />
    </div>
  );
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackLabel,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#E4EDF3] dark:bg-[#23292D] text-[#42474E] dark:text-[#A1AAB2] text-xs font-medium text-center px-2 ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackLabel || 'Image'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-[#006875] dark:bg-[#7BD4E4]' : 'bg-[#CBD5DD] dark:bg-[#3A4349]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#0F1416] shadow-sm transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-[#0F1416]/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#343B40] shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5EDF2] dark:border-[#2C3338] shrink-0">
          <h2 className="font-display text-lg font-semibold text-[#171C1F] dark:text-[#E1E5EA]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <BottomSheet open={open} title={title} onClose={onCancel}>
      <p className="text-sm text-[#42474E] dark:text-[#B8C0C7] leading-relaxed mb-5">{message}</p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm font-medium text-[#171C1F] dark:text-[#E1E5EA] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-xl bg-[#BA1A1A] text-white px-4 py-2 text-sm font-medium hover:opacity-90 cursor-pointer"
        >
          {confirmLabel}
        </button>
      </div>
    </BottomSheet>
  );
}

export function PriorityTag({ priority }: { priority: string }) {
  const styles =
    priority === 'P1'
      ? 'text-[#00477D] dark:text-[#A1C9FF]'
      : priority === 'P2'
      ? 'text-[#006875] dark:text-[#7BD4E4]'
      : priority === 'Fixed'
      ? 'text-[#5A429A] dark:text-[#C5B3FF]'
      : 'text-[#5C666E] dark:text-[#98A2AB]';
  return <span className={`font-mono text-[11px] font-bold tracking-wide uppercase ${styles}`}>{priority}</span>;
}

const PRIMARY_NAV: { id: ScreenId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'life', label: 'Life', icon: LayoutGrid },
  { id: 'today', label: 'Today', icon: CalendarClock },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'finance', label: 'Finance', icon: Wallet },
  { id: 'journal', label: 'Journal', icon: BookOpen },
];

export function CadenceWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] flex items-center justify-center shrink-0">
        <CalendarClock className="w-4 h-4" />
      </div>
      {!compact && (
        <span className="font-display text-xl font-bold tracking-tight text-[#171C1F] dark:text-[#E1E5EA]">
          Cadence
        </span>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const {
    activeScreen,
    setActiveScreen,
    openAlarmPreview,
    settings,
    toggleTheme,
    mode,
    user,
    signInWithGoogle,
    signOutUser,
  } = useCadence();

  return (
    <div className="min-h-screen bg-[#F6FAFD] dark:bg-[#0F1416] text-[#171C1F] dark:text-[#E1E5EA] flex relative">
      {/* Desktop Left Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white/90 dark:bg-[#151A1D]/95 backdrop-blur border-r border-[#DCE5EB] dark:border-[#2C3338] px-4 py-5 z-20">
        <button
          type="button"
          onClick={() => setActiveScreen('life')}
          className="text-left mb-7 px-2 cursor-pointer"
        >
          <CadenceWordmark />
        </button>

        <nav className="flex-1 flex flex-col gap-1" aria-label="Main navigation">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D2F7FF] dark:bg-[#1A3942] text-[#00477D] dark:text-[#A1C9FF]'
                    : 'text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="my-3 border-t border-[#E5EDF2] dark:border-[#2C3338]" />

          <button
            type="button"
            onClick={() => setActiveScreen('reviews')}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeScreen === 'reviews'
                ? 'bg-[#D2F7FF] dark:bg-[#1A3942] text-[#00477D] dark:text-[#A1C9FF]'
                : 'text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span>Reviews</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveScreen('settings')}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeScreen === 'settings'
                ? 'bg-[#D2F7FF] dark:bg-[#1A3942] text-[#00477D] dark:text-[#A1C9FF]'
                : 'text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D]'
            }`}
          >
            <SettingsIcon className="w-4 h-4 shrink-0" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => openAlarmPreview()}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#006875] dark:text-[#7BD4E4] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] transition-colors cursor-pointer"
          >
            <AlarmClock className="w-4 h-4 shrink-0" />
            <span>Preview alarm</span>
          </button>
        </nav>

        <div className="pt-4 border-t border-[#E5EDF2] dark:border-[#2C3338] space-y-2">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {settings.theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </span>
          </button>

          {mode === 'signed_in' && user ? (
            <div className="rounded-xl bg-[#F2F6FA] dark:bg-[#1F2529] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#006875] dark:text-[#7BD4E4]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{user.email || 'Signed in'}</span>
              </div>
              <button
                type="button"
                onClick={signOutUser}
                className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#42474E] dark:text-[#A1AAB2] hover:text-[#BA1A1A] dark:hover:text-[#FFB4AB] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-3 py-2.5 text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in to sync
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 relative z-10 pb-24 lg:pb-10">
        {mode === 'preview' && (
          <div className="bg-[#D2F7FF]/80 dark:bg-[#1A3942]/85 border-b border-[#A6E0EB] dark:border-[#2C5562] px-4 py-2 text-xs text-[#00477D] dark:text-[#D2F7FF] flex items-center justify-between gap-3">
            <span>Preview mode (saved locally in this browser).</span>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="font-semibold underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              Sign in with Google to sync
            </button>
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-5 pb-6">{children}</main>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#151A1D]/95 backdrop-blur border-t border-[#DCE5EB] dark:border-[#2C3338] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        aria-label="Primary navigation"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'text-[#00477D] dark:text-[#A1C9FF]'
                    : 'text-[#5C666E] dark:text-[#98A2AB]'
                }`}
              >
                <div
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active ? 'bg-[#D2F7FF] dark:bg-[#1A3942]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-medium leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
