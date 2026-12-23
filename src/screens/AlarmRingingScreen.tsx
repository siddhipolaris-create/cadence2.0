import { useState } from 'react';
import { AlarmClock, Check, Lock, Volume2, X } from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { NebulaBackdrop } from '../components/SharedUI';
import { playAlarmPreview } from '../lib/defaults';

export function AlarmRingingScreen() {
  const {
    settings,
    routineBlocks,
    activeAlarmBlockId,
    updateRoutineBlock,
    closeAlarmPreview,
    showToast,
  } = useCadence();

  const block =
    routineBlocks.find((b) => b.id === activeAlarmBlockId) ||
    routineBlocks.find((b) => !b.completed) ||
    routineBlocks[0] ||
    null;

  const [checkedOff, setCheckedOff] = useState(false);
  const [snoozesLeft, setSnoozesLeft] = useState(settings.snoozeLimit ? 1 : 3);

  const canSilence = !settings.strictLock || checkedOff;

  const handleSilence = async () => {
    if (!canSilence) return;
    if (block) {
      await updateRoutineBlock(block.id, {
        completed: true,
        status: 'On time',
      });
    }
    showToast('Alarm silenced. Block checked off on time.', 'success');
    closeAlarmPreview();
  };

  const handleSnooze = () => {
    if (snoozesLeft <= 0) {
      showToast('No snoozes remaining for this block.', 'error');
      return;
    }
    setSnoozesLeft((n) => n - 1);
    showToast('Snoozed 10 minutes. Stay focused.', 'info');
    closeAlarmPreview();
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-[#F6FAFD] dark:bg-[#0F1416] text-[#171C1F] dark:text-[#E1E5EA] overflow-hidden">
      <NebulaBackdrop />

      <div className="relative z-10 w-full max-w-lg mx-auto px-5 py-6 flex-1 flex flex-col justify-between">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">
            {settings.alarmSound} · {settings.strictLock ? 'Strict lock' : 'Flexible alarm'}
          </div>
          <button
            type="button"
            onClick={closeAlarmPreview}
            aria-label="Close alarm preview"
            className="w-9 h-9 rounded-full bg-white/80 dark:bg-[#1B2023]/80 border border-[#DCE5EB] dark:border-[#343B40] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Center Alarm Focus */}
        <div className="my-8 text-center">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] flex items-center justify-center shadow-lg mb-6">
            <AlarmClock className="w-10 h-10" />
          </div>

          <p className="font-mono text-sm font-semibold text-[#006875] dark:text-[#7BD4E4] mb-2">
            {block ? block.timeWindow : '08:00 AM'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-3">
            {block ? block.title : 'Morning routine anchor'}
          </h1>
          {block?.notes && (
            <p className="text-sm text-[#42474E] dark:text-[#B8C0C7] max-w-sm mx-auto mb-5">
              {block.notes}
            </p>
          )}

          <button
            type="button"
            onClick={() => playAlarmPreview(settings.alarmSound)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white/85 dark:bg-[#1B2023]/85 px-3.5 py-2 text-xs font-semibold text-[#00477D] dark:text-[#A1C9FF] cursor-pointer hover:bg-white dark:hover:bg-[#23292D]"
          >
            <Volume2 className="w-4 h-4" />
            Preview sound
          </button>

          {/* Daily Quote Anchor */}
          <div className="mt-8 rounded-2xl bg-white/85 dark:bg-[#1B2023]/85 backdrop-blur border border-[#DCE5EB] dark:border-[#2F363C] p-4 text-left">
            <p className="font-display text-sm italic leading-relaxed text-[#171C1F] dark:text-[#E1E5EA]">
              {settings.activeQuoteText}
            </p>
            <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] mt-2">
              {settings.activeQuoteAuthor}
            </p>
          </div>
        </div>

        {/* Bottom Check-off & Controls */}
        <div className="space-y-3">
          {settings.strictLock && (
            <button
              type="button"
              onClick={() => setCheckedOff((v) => !v)}
              className={`w-full rounded-2xl border p-4 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                checkedOff
                  ? 'bg-[#E1F4EA] dark:bg-[#173528] border-[#17643C]/30 text-[#17643C] dark:text-[#7CD6A4]'
                  : 'bg-white/90 dark:bg-[#1B2023]/90 border-[#DCE5EB] dark:border-[#343B40] text-[#171C1F] dark:text-[#E1E5EA]'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  checkedOff
                    ? 'bg-[#17643C] dark:bg-[#7CD6A4] border-[#17643C] dark:border-[#7CD6A4] text-white dark:text-[#0F1416]'
                    : 'border-[#9BAAB5]'
                }`}
              >
                {checkedOff ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Lock className="w-3 h-3" />}
              </div>
              <div className="text-sm font-medium">
                I am awake and ready to begin this block
              </div>
            </button>
          )}

          <button
            type="button"
            disabled={!canSilence}
            onClick={handleSilence}
            className="w-full rounded-2xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-6 py-4 text-sm font-semibold transition-opacity hover:opacity-92 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Silence alarm &amp; start
          </button>

          <button
            type="button"
            onClick={handleSnooze}
            disabled={snoozesLeft <= 0}
            className="w-full rounded-2xl border border-[#DCE5EB] dark:border-[#343B40] bg-white/80 dark:bg-[#1B2023]/80 px-6 py-3 text-sm font-medium text-[#42474E] dark:text-[#B8C0C7] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer disabled:opacity-45"
          >
            Snooze 10m ({snoozesLeft} left)
          </button>
        </div>
      </div>
    </div>
  );
}
