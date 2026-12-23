import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { ImageWithFallback } from '../components/SharedUI';
import { formatINR } from '../lib/defaults';
import type { RoutinePriority } from '../types';

type ReviewTab = 'discipline' | 'weekly' | 'monthly';

export function ReviewsHistoryScreen() {
  const {
    routineBlocks,
    addRoutineBlock,
    updateRoutineBlock,
    deleteRoutineBlock,
    progressPhotos,
    goals,
    financeSummary,
    fixedDeposits,
    reviews,
    saveReview,
    showToast,
  } = useCadence();

  const [tab, setTab] = useState<ReviewTab>('discipline');
  const [checkedDays, setCheckedDays] = useState<boolean[]>([true, true, true, true, true, true, false]);
  const [monthKey, setMonthKey] = useState('2026-12');
  const [newLogTitle, setNewLogTitle] = useState('');
  const [newLogTime, setNewLogTime] = useState('08:00 AM');
  const [newLogPriority, setNewLogPriority] = useState<RoutinePriority>('P2');

  const weeklyRev = reviews.weekly_current || {
    id: 'weekly_current',
    reviewType: 'weekly' as const,
    periodKey: 'Dec 16 – 23',
    wins: '',
    challenges: '',
    nextPriorities: '',
    summary: '',
    financeNotes: '',
    adjustments: '',
  };

  const monthlyRevId = `monthly_${monthKey}`;
  const monthlyRev = reviews[monthlyRevId] || {
    id: monthlyRevId,
    reviewType: 'monthly' as const,
    periodKey: monthKey,
    wins: '',
    challenges: '',
    nextPriorities: '',
    summary: '',
    financeNotes: '',
    adjustments: '',
  };

  const [wForm, setWForm] = useState(weeklyRev);
  const [mForm, setMForm] = useState(monthlyRev);

  useEffect(() => {
    setWForm(weeklyRev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weeklyRev.wins, weeklyRev.challenges, weeklyRev.nextPriorities]);

  useEffect(() => {
    setMForm(monthlyRev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey, monthlyRev.summary, monthlyRev.financeNotes, monthlyRev.adjustments]);

  const metrics = useMemo(() => {
    const completedCount = routineBlocks.filter((b) => b.completed).length;
    const onTimePct =
      routineBlocks.length > 0 ? Math.round((completedCount / routineBlocks.length) * 100) : 0;
    const fdTotal = fixedDeposits.reduce((s, f) => s + f.principal, 0);
    const totalReserve = financeSummary.cashSavings + fdTotal;
    const goalsDone = goals.filter((g) => g.completed).length;
    return { onTimePct, completedCount, totalReserve, goalsDone, streakDays: checkedDays.filter(Boolean).length };
  }, [routineBlocks, fixedDeposits, financeSummary.cashSavings, goals, checkedDays]);

  const handleAddInlineBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogTitle.trim()) return;
    await addRoutineBlock({
      title: newLogTitle.trim(),
      timeWindow: newLogTime.trim() || '08:00 AM',
      notes: '',
      priority: newLogPriority,
      completed: false,
      alarm: true,
      status: 'On time',
      sortOrder: routineBlocks.length + 1,
    });
    setNewLogTitle('');
    showToast('Routine entry added.', 'success');
  };

  const firstPhoto = progressPhotos[0];
  const latestPhoto = progressPhotos.length > 1 ? progressPhotos[progressPhotos.length - 1] : null;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
          Discipline &amp; Reflections
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
          Reviews &amp; History
        </h1>
      </header>

      {/* Sub-tabs */}
      <div className="inline-flex rounded-xl bg-[#E8EFF4] dark:bg-[#1B2023] p-1 border border-[#DCE5EB] dark:border-[#2F363C]">
        {(['discipline', 'weekly', 'monthly'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              tab === t
                ? 'bg-white dark:bg-[#2A3339] text-[#00477D] dark:text-[#A1C9FF] shadow-xs'
                : 'text-[#42474E] dark:text-[#A1AAB2]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'discipline' && (
        <div className="space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4">
              <p className="text-xs text-[#5C666E]">On-time rate</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#006875] dark:text-[#7BD4E4] mt-1">
                {metrics.onTimePct}%
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4">
              <p className="text-xs text-[#5C666E]">Weekly check-ins</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#00477D] dark:text-[#A1C9FF] mt-1">
                {metrics.streakDays} / 7
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4">
              <p className="text-xs text-[#5C666E]">Goals done</p>
              <p className="font-mono text-2xl font-bold tabular-nums mt-1">
                {metrics.goalsDone} / {goals.length}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4">
              <p className="text-xs text-[#5C666E]">Cash + FDs</p>
              <p className="font-mono text-xl font-bold tabular-nums mt-1">
                {formatINR(metrics.totalReserve)}
              </p>
            </div>
          </div>

          {/* 7-day check-in strip */}
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold">7-Day Check-In Strip</h2>
            <div className="grid grid-cols-7 gap-2">
              {days.map((day, idx) => (
                <button
                  key={day}
                  type="button"
                  onClick={() =>
                    setCheckedDays((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                  }
                  className={`flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl border transition-colors cursor-pointer ${
                    checkedDays[idx]
                      ? 'bg-[#D2F7FF] dark:bg-[#1A3942] border-[#006875]/40 text-[#00477D] dark:text-[#A1C9FF]'
                      : 'bg-[#F6FAFD] dark:bg-[#121619] border-[#DCE5EB] dark:border-[#2F363C] text-[#5C666E]'
                  }`}
                >
                  <span className="text-[11px] font-medium">{day}</span>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      checkedDays[idx]
                        ? 'bg-[#006875] dark:bg-[#7BD4E4] text-white dark:text-[#0F1416]'
                        : 'border border-[#9BAAB5]'
                    }`}
                  >
                    {checkedDays[idx] && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Synced Routine Log */}
            <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold">Routine Log</h2>
              <form onSubmit={handleAddInlineBlock} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Quick add block…"
                  value={newLogTitle}
                  onChange={(e) => setNewLogTitle(e.target.value)}
                  className="flex-1 min-w-[140px] rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newLogTime}
                  onChange={(e) => setNewLogTime(e.target.value)}
                  className="w-24 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-2.5 py-2 text-xs font-mono"
                />
                <select
                  value={newLogPriority}
                  onChange={(e) => setNewLogPriority(e.target.value as RoutinePriority)}
                  className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-2 py-2 text-xs"
                >
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                  <option value="P3">P3</option>
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-3 py-2 text-xs font-semibold cursor-pointer"
                  aria-label="Add routine log item"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              <div className="divide-y divide-[#EDF2F6] dark:divide-[#2A3136] max-h-72 overflow-y-auto">
                {routineBlocks.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        void updateRoutineBlock(b.id, {
                          completed: !b.completed,
                          status: !b.completed ? 'Completed' : 'Pending',
                        })
                      }
                      className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          b.completed
                            ? 'bg-[#006875] border-[#006875] text-white'
                            : 'border-[#9BAAB5]'
                        }`}
                      >
                        {b.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span className={`truncate ${b.completed ? 'line-through text-[#5C666E]' : ''}`}>
                        {b.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteRoutineBlock(b.id)}
                      className="text-[#5C666E] hover:text-[#BA1A1A] p-1 cursor-pointer shrink-0"
                      aria-label="Remove entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Progress Timeline */}
            <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold">Progress Comparison</h2>
              {firstPhoto ? (
                <div className="grid grid-cols-2 gap-3">
                  {[firstPhoto, latestPhoto].filter(Boolean).map((p) => (
                    <div key={p!.id} className="rounded-xl overflow-hidden border border-[#DCE5EB] dark:border-[#2F363C]">
                      <div className="aspect-[3/4]">
                        <ImageWithFallback
                          src={p!.src}
                          alt={p!.alt || p!.label}
                          className="w-full h-full object-cover"
                          fallbackLabel={p!.label}
                        />
                      </div>
                      <div className="p-2 text-xs">
                        <p className="font-semibold">{p!.label}</p>
                        <p className="text-[#5C666E]">{p!.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#5C666E] py-6 text-center">
                  Add photos in Journal to compare your progress side by side.
                </p>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'weekly' && (
        <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-4 max-w-3xl">
          <div>
            <h2 className="font-display text-lg font-semibold">Weekly Review</h2>
            <p className="text-xs text-[#5C666E]">{wForm.periodKey}</p>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Wins</span>
            <textarea
              rows={3}
              value={wForm.wins}
              onChange={(e) => setWForm((s) => ({ ...s, wins: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Challenges</span>
            <textarea
              rows={3}
              value={wForm.challenges}
              onChange={(e) => setWForm((s) => ({ ...s, challenges: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Next week priorities</span>
            <textarea
              rows={3}
              value={wForm.nextPriorities}
              onChange={(e) => setWForm((s) => ({ ...s, nextPriorities: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-2.5 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={async () => {
              await saveReview({ ...wForm, id: 'weekly_current', reviewType: 'weekly' });
              showToast('Weekly review saved.', 'success');
            }}
            className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Save weekly review
          </button>
        </section>
      )}

      {tab === 'monthly' && (
        <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-4 max-w-3xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Monthly Review</h2>
              <p className="text-xs text-[#5C666E] tabular-nums">
                Snapshot: {formatINR(metrics.totalReserve)} saved · {metrics.goalsDone}/{goals.length} goals completed
              </p>
            </div>
            <select
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-xs font-semibold"
            >
              <option value="2026-12">Dec 2026</option>
              <option value="2027-01">Jan 2027</option>
              <option value="2027-02">Feb 2027</option>
            </select>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Summary</span>
            <textarea
              rows={3}
              value={mForm.summary}
              onChange={(e) => setMForm((s) => ({ ...s, summary: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Finance notes</span>
            <textarea
              rows={3}
              value={mForm.financeNotes}
              onChange={(e) => setMForm((s) => ({ ...s, financeNotes: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Adjustments for next month</span>
            <textarea
              rows={3}
              value={mForm.adjustments}
              onChange={(e) => setMForm((s) => ({ ...s, adjustments: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-2.5 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={async () => {
              await saveReview({
                ...mForm,
                id: monthlyRevId,
                reviewType: 'monthly',
                periodKey: monthKey,
              });
              showToast('Monthly review saved.', 'success');
            }}
            className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Save monthly review
          </button>
        </section>
      )}
    </div>
  );
}
