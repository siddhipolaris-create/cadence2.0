import {
  AlarmClock,
  CheckCircle2,
  Database,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Volume2,
} from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { ToggleSwitch } from '../components/SharedUI';
import { PWAInstallButton } from '../components/PWAComponents';
import { playAlarmPreview } from '../lib/defaults';
import { ALARM_SOUNDS, LEAD_TIMES } from '../lib/validation';

const QUOTE_TIMES = ['06:00 AM', '07:00 AM', '08:00 AM', '09:00 AM'];

export function CalendarSettingsScreen() {
  const {
    user,
    mode,
    settings,
    updateSettings,
    toggleTheme,
    signInWithGoogle,
    signOutUser,
    triggerManualSync,
    isSyncing,
    isSeeding,
    loadStarterData,
    openAlarmPreview,
    showToast,
  } = useCadence();

  return (
    <div className="space-y-5 max-w-3xl">
      <header>
        <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
          Preferences &amp; Sync
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
          Calendar &amp; Alarm Settings
        </h1>
      </header>

      {/* Firebase Account & Sync Card */}
      <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">Account &amp; Sync</h2>
            {mode === 'signed_in' && user ? (
              <p className="text-xs text-[#006875] dark:text-[#7BD4E4] inline-flex items-center gap-1.5 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Signed in as {user.email || 'Google user'}
              </p>
            ) : (
              <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] mt-0.5">
                Local preview mode. Sign in with Google to save to Firebase.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {mode === 'signed_in' ? (
              <>
                <button
                  type="button"
                  onClick={triggerManualSync}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EEF3F7] dark:hover:bg-[#23292D]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  Sync now
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-3.5 py-2 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] cursor-pointer hover:bg-[#FFEDE8] dark:hover:bg-[#421B15]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
            )}
          </div>
        </div>

        {mode === 'signed_in' && !settings.seeded && (
          <div className="pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136] flex items-center justify-between gap-3">
            <div className="text-xs text-[#42474E] dark:text-[#B8C0C7]">
              Load Cadence starter routine blocks, goals, finance plan, journal &amp; meals.
            </div>
            <button
              type="button"
              onClick={() => void loadStarterData()}
              disabled={isSeeding}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D2F7FF] dark:bg-[#1A3942] text-[#00477D] dark:text-[#A1C9FF] px-3 py-2 text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" />
              {isSeeding ? 'Loading…' : 'Load starter data'}
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Download as app</p>
            <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
              Install Cadence on your phone or desktop home screen.
            </p>
          </div>
          <PWAInstallButton showAlwaysInSettings />
        </div>
      </section>

      {/* Calendar Sync Toggles */}
      <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-4">
        <h2 className="font-display text-lg font-semibold">Calendar Scopes</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Personal routine</p>
            <p className="text-xs text-[#5C666E]">Morning anchor, exercise, meals &amp; wind-down.</p>
          </div>
          <ToggleSwitch
            checked={settings.syncPersonalRoutine}
            label="Sync personal routine"
            onChange={(v) => void updateSettings({ syncPersonalRoutine: v })}
          />
        </div>
        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136]">
          <div>
            <p className="text-sm font-medium">Work focus blocks</p>
            <p className="text-xs text-[#5C666E]">Synexa deep work and fixed work shift blocks.</p>
          </div>
          <ToggleSwitch
            checked={settings.syncWorkFocus}
            label="Sync work focus blocks"
            onChange={(v) => void updateSettings({ syncWorkFocus: v })}
          />
        </div>
      </section>

      {/* Alarm Settings */}
      <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Alarm &amp; Discipline Rules</h2>
          <button
            type="button"
            onClick={() => openAlarmPreview()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006875] dark:text-[#7BD4E4] hover:underline cursor-pointer"
          >
            <AlarmClock className="w-4 h-4" />
            Test screen
          </button>
        </div>

        {/* Sound Picker */}
        <div>
          <p className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2] mb-2">Alarm sound</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ALARM_SOUNDS.map((sound) => {
              const active = settings.alarmSound === sound;
              return (
                <button
                  key={sound}
                  type="button"
                  onClick={() => {
                    void updateSettings({ alarmSound: sound });
                    playAlarmPreview(sound);
                    showToast(`Selected ${sound}.`, 'info');
                  }}
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#D2F7FF] dark:bg-[#1A3942] border-[#006875]/40 text-[#00477D] dark:text-[#A1C9FF]'
                      : 'bg-[#F6FAFD] dark:bg-[#121619] border-[#DCE5EB] dark:border-[#2F363C] text-[#42474E] dark:text-[#A1AAB2]'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{sound}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Lead Time */}
        <div>
          <p className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2] mb-2">Advance reminder</p>
          <div className="flex flex-wrap gap-2">
            {LEAD_TIMES.map((lt) => (
              <button
                key={lt}
                type="button"
                onClick={() => void updateSettings({ leadTime: lt })}
                className={`rounded-xl px-4 py-2 text-xs font-mono font-semibold border cursor-pointer ${
                  settings.leadTime === lt
                    ? 'bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] border-transparent'
                    : 'bg-[#F6FAFD] dark:bg-[#121619] border-[#DCE5EB] dark:border-[#2F363C]'
                }`}
              >
                {lt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136]">
          <div>
            <p className="text-sm font-medium">Strict discipline lock</p>
            <p className="text-xs text-[#5C666E]">Require check-off before silencing alarms.</p>
          </div>
          <ToggleSwitch
            checked={settings.strictLock}
            label="Strict discipline lock"
            onChange={(v) => void updateSettings({ strictLock: v })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136]">
          <div>
            <p className="text-sm font-medium">Limit snooze to 1× per block</p>
            <p className="text-xs text-[#5C666E]">Prevent repeated morning snoozing.</p>
          </div>
          <ToggleSwitch
            checked={settings.snoozeLimit}
            label="Limit snooze to once"
            onChange={(v) => void updateSettings({ snoozeLimit: v })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136]">
          <div>
            <p className="text-sm font-medium">Daily quote refresh time</p>
            <p className="text-xs text-[#5C666E]">When a fresh motivational quote appears.</p>
          </div>
          <select
            value={settings.quoteTime}
            onChange={(e) => void updateSettings({ quoteTime: e.target.value })}
            className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-xs font-mono font-semibold"
          >
            {QUOTE_TIMES.map((qt) => (
              <option key={qt} value={qt}>
                {qt}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136]">
          <div>
            <p className="text-sm font-medium">Appearance</p>
            <p className="text-xs text-[#5C666E]">Switch between light and dark theme.</p>
          </div>
          <button
            type="button"
            onClick={() => void toggleTheme()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EEF3F7] dark:hover:bg-[#23292D]"
          >
            {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {settings.theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </section>
    </div>
  );
}
