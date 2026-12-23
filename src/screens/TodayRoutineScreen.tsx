import { useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellOff,
  Check,
  Edit3,
  Moon,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { BottomSheet, ConfirmDialog, PriorityTag } from '../components/SharedUI';
import { QUOTES } from '../lib/defaults';
import { ROUTINE_PRIORITIES, ROUTINE_STATUSES } from '../lib/validation';
import type { RoutineBlock, RoutinePriority, RoutineStatus } from '../types';

export function TodayRoutineScreen() {
  const {
    settings,
    updateSettings,
    routineBlocks,
    addRoutineBlock,
    updateRoutineBlock,
    deleteRoutineBlock,
    openAlarmPreview,
    triggerManualSync,
    isSyncing,
    showToast,
  } = useCadence();

  const [viewMode, setViewMode] = useState<'routine' | 'calendar'>('routine');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | RoutinePriority>('ALL');
  const [editingBlock, setEditingBlock] = useState<RoutineBlock | null>(null);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [showSleepSheet, setShowSleepSheet] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoutineBlock | null>(null);

  const [blockForm, setBlockForm] = useState({
    title: '',
    timeWindow: '08:00 AM – 09:00 AM',
    notes: '',
    priority: 'P2' as RoutinePriority,
    alarm: true,
    status: 'On time' as RoutineStatus,
  });

  const [sleepForm, setSleepForm] = useState({
    sleepTime: settings.sleepTime,
    sleepDuration: settings.sleepDuration,
  });

  const nextBlock = routineBlocks.find((b) => !b.completed) || routineBlocks[0] || null;
  const filteredBlocks =
    priorityFilter === 'ALL'
      ? routineBlocks
      : routineBlocks.filter((b) => b.priority === priorityFilter);

  const openNewBlockSheet = () => {
    setEditingBlock(null);
    setBlockForm({
      title: '',
      timeWindow: '09:00 AM – 10:00 AM',
      notes: '',
      priority: 'P2',
      alarm: true,
      status: 'On time',
    });
    setShowAddSheet(true);
  };

  const openEditBlockSheet = (blk: RoutineBlock) => {
    setEditingBlock(blk);
    setBlockForm({
      title: blk.title,
      timeWindow: blk.timeWindow,
      notes: blk.notes,
      priority: blk.priority,
      alarm: blk.alarm,
      status: blk.status,
    });
    setShowAddSheet(true);
  };

  const handleSaveBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockForm.title.trim()) {
      showToast('Please enter a block title.', 'error');
      return;
    }
    if (editingBlock) {
      await updateRoutineBlock(editingBlock.id, blockForm);
      showToast('Routine block updated.', 'success');
    } else {
      const nextSort = routineBlocks.reduce((m, b) => Math.max(m, b.sortOrder), 0) + 1;
      await addRoutineBlock({
        ...blockForm,
        completed: false,
        sortOrder: nextSort,
      });
      showToast('Routine block added.', 'success');
    }
    setShowAddSheet(false);
  };

  const handleCyclePriority = async (blk: RoutineBlock) => {
    const order: RoutinePriority[] = ['P1', 'P2', 'P3', 'Fixed'];
    const next = order[(order.indexOf(blk.priority) + 1) % order.length];
    await updateRoutineBlock(blk.id, {
      priority: next,
      status: next === 'Fixed' ? 'Fixed shift' : blk.completed ? 'Completed' : 'On time',
    });
  };

  const handleNewQuote = async () => {
    const currentIdx = QUOTES.findIndex((q) => q.text === settings.activeQuoteText);
    const next = QUOTES[(currentIdx + 1) % QUOTES.length];
    await updateSettings({
      activeQuoteText: next.text,
      activeQuoteAuthor: next.author,
    });
    showToast('Quote refreshed.', 'info');
  };

  const handleSaveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      sleepTime: sleepForm.sleepTime.trim() || '12:30 AM – 8:00 AM',
      sleepDuration: sleepForm.sleepDuration.trim() || '7.5 hours',
    });
    setShowSleepSheet(false);
    showToast('Sleep window saved.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header + Routine / Calendar Switcher */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
            Daily Execution
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            Today&apos;s Routine
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#E8EFF4] dark:bg-[#1B2023] p-1 border border-[#DCE5EB] dark:border-[#2F363C]">
            {(['routine', 'calendar'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setViewMode(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  viewMode === tab
                    ? 'bg-white dark:bg-[#2A3339] text-[#00477D] dark:text-[#A1C9FF] shadow-xs'
                    : 'text-[#42474E] dark:text-[#A1AAB2]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={openNewBlockSheet}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-3.5 py-2 text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add block
          </button>
        </div>
      </header>

      {/* Top Grid: Focus Alarm Card + Daily Quote + Sleep Window */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Up Next Focus & Alarm */}
        <section className="lg:col-span-2 rounded-3xl bg-[#00477D] dark:bg-[#17304A] text-white p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-white/75 uppercase tracking-wider">
                Up Next · {settings.alarmSound} · {settings.leadTime} lead
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold mt-1 leading-snug">
                {nextBlock ? nextBlock.title : 'All blocks completed for today'}
              </h2>
              <p className="font-mono text-xs text-white/80 mt-1">
                {nextBlock ? nextBlock.timeWindow : 'Great discipline!'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAlarmPreview(nextBlock?.id)}
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Test alarm"
            >
              <AlarmClock className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {nextBlock && (
              <button
                type="button"
                onClick={async () => {
                  await updateRoutineBlock(nextBlock.id, {
                    completed: !nextBlock.completed,
                    status: !nextBlock.completed ? 'Completed' : 'Pending',
                  });
                  showToast('Block marked complete.', 'success');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#00477D] px-4 py-2 text-xs font-semibold hover:bg-white/90 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Mark complete
              </button>
            )}
            <button
              type="button"
              onClick={() => showToast('Snoozed by 10 minutes.', 'info')}
              className="rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-medium cursor-pointer"
            >
              Snooze 10m
            </button>
            <button
              type="button"
              onClick={() => openAlarmPreview(nextBlock?.id)}
              className="rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-medium cursor-pointer"
            >
              Test alarm
            </button>
          </div>
        </section>

        {/* Quote & Sleep Stack */}
        <div className="flex flex-col gap-4">
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4 flex-1 flex flex-col justify-between gap-3">
            <p className="font-display text-sm leading-relaxed text-[#171C1F] dark:text-[#E1E5EA] italic">
              {settings.activeQuoteText}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#5C666E] dark:text-[#98A2AB]">{settings.activeQuoteAuthor}</span>
              <button
                type="button"
                onClick={handleNewQuote}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#006875] dark:text-[#7BD4E4] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                New quote
              </button>
            </div>
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#EFEAFA] dark:bg-[#2E2546] text-[#5A429A] dark:text-[#C5B3FF] flex items-center justify-center shrink-0">
                <Moon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
                  Sleep Window
                </p>
                <p className="text-xs font-semibold text-[#171C1F] dark:text-[#E1E5EA] truncate">
                  {settings.sleepTime} · {settings.sleepDuration}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSleepForm({
                  sleepTime: settings.sleepTime,
                  sleepDuration: settings.sleepDuration,
                });
                setShowSleepSheet(true);
              }}
              aria-label="Edit sleep window"
              className="p-2 rounded-lg text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </section>
        </div>
      </div>

      {/* Routine List or Calendar Timeline View */}
      {viewMode === 'routine' ? (
        <section className="space-y-3">
          {/* Priority Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL' as const, label: `All (${routineBlocks.length})` },
              { id: 'P1' as const, label: 'P1 Must' },
              { id: 'P2' as const, label: 'P2 Next' },
              { id: 'P3' as const, label: 'P3 Later' },
              { id: 'Fixed' as const, label: 'Fixed' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPriorityFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  priorityFilter === f.id
                    ? 'bg-[#D2F7FF] dark:bg-[#1A3942] text-[#00477D] dark:text-[#A1C9FF]'
                    : 'bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] text-[#42474E] dark:text-[#A1AAB2]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredBlocks.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-8 text-center">
              <p className="text-sm text-[#42474E] dark:text-[#A1AAB2] mb-3">
                No routine blocks match this filter yet.
              </p>
              <button
                type="button"
                onClick={openNewBlockSheet}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add routine block
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredBlocks.map((blk) => (
                <article
                  key={blk.id}
                  className={`rounded-2xl bg-white dark:bg-[#1B2023] border p-4 flex items-start justify-between gap-3 transition-colors ${
                    blk.completed
                      ? 'border-[#DCE5EB]/70 dark:border-[#2A3136] opacity-75'
                      : 'border-[#DCE5EB] dark:border-[#2F363C]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        void updateRoutineBlock(blk.id, {
                          completed: !blk.completed,
                          status: !blk.completed ? 'Completed' : blk.priority === 'Fixed' ? 'Fixed shift' : 'Pending',
                        })
                      }
                      aria-label={blk.completed ? 'Mark incomplete' : 'Mark complete'}
                      className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        blk.completed
                          ? 'bg-[#006875] dark:bg-[#7BD4E4] border-[#006875] dark:border-[#7BD4E4] text-white dark:text-[#0F1416]'
                          : 'border-[#9BAAB5] dark:border-[#4F5A63] hover:border-[#00477D]'
                      }`}
                    >
                      {blk.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-[#5C666E] dark:text-[#98A2AB]">
                          {blk.timeWindow}
                        </span>
                        <span className="text-[#CBD5DD] dark:text-[#3A4349]">·</span>
                        <button
                          type="button"
                          onClick={() => void handleCyclePriority(blk)}
                          title="Tap to cycle priority"
                          className="cursor-pointer hover:underline"
                        >
                          <PriorityTag priority={blk.priority} />
                        </button>
                      </div>
                      <h3
                        className={`text-sm sm:text-base font-medium mt-0.5 ${
                          blk.completed
                            ? 'line-through text-[#5C666E] dark:text-[#98A2AB]'
                            : 'text-[#171C1F] dark:text-[#E1E5EA]'
                        }`}
                      >
                        {blk.title}
                      </h3>
                      {blk.notes && (
                        <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] mt-1">{blk.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void updateRoutineBlock(blk.id, { alarm: !blk.alarm })}
                      aria-label={blk.alarm ? 'Disable alarm' : 'Enable alarm'}
                      className={`p-2 rounded-lg cursor-pointer ${
                        blk.alarm
                          ? 'text-[#006875] dark:text-[#7BD4E4] hover:bg-[#E7F6F8] dark:hover:bg-[#1A3942]'
                          : 'text-[#98A2AB] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D]'
                      }`}
                    >
                      {blk.alarm ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditBlockSheet(blk)}
                      aria-label="Edit block"
                      className="p-2 rounded-lg text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(blk)}
                      aria-label="Delete block"
                      className="p-2 rounded-lg text-[#5C666E] hover:text-[#BA1A1A] hover:bg-[#FFEDE8] dark:hover:bg-[#421B15] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-3xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Calendar Time-Blocks</h2>
              <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
                Personal routine & work focus synced with your schedule.
              </p>
            </div>
            <button
              type="button"
              onClick={triggerManualSync}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-3 py-2 text-xs font-semibold text-[#00477D] dark:text-[#A1C9FF] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync now
            </button>
          </div>

          <div className="divide-y divide-[#EDF2F6] dark:divide-[#2A3136]">
            {routineBlocks.map((blk) => (
              <div key={blk.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-xs text-[#5C666E] dark:text-[#98A2AB] w-36 shrink-0">
                    {blk.timeWindow}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#171C1F] dark:text-[#E1E5EA] truncate">
                      {blk.title}
                    </p>
                    <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
                      {blk.status} · <PriorityTag priority={blk.priority} />
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#006875] dark:text-[#7BD4E4] shrink-0">
                  {blk.alarm ? 'Alarm on' : 'Silent'}
                </span>
              </div>
            ))}
            {routineBlocks.length === 0 && (
              <p className="py-6 text-center text-sm text-[#5C666E] dark:text-[#98A2AB]">
                Add routine blocks to populate your calendar timeline.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Add / Edit Block Sheet */}
      <BottomSheet
        open={showAddSheet}
        title={editingBlock ? 'Edit routine block' : 'Add routine block'}
        onClose={() => setShowAddSheet(false)}
      >
        <form onSubmit={handleSaveBlock} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Title</span>
            <input
              type="text"
              required
              value={blockForm.title}
              onChange={(e) => setBlockForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="Synexa deep work"
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Time window</span>
            <input
              type="text"
              required
              value={blockForm.timeWindow}
              onChange={(e) => setBlockForm((s) => ({ ...s, timeWindow: e.target.value }))}
              placeholder="9:00 AM – 11:30 AM"
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm font-mono"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Priority</span>
              <select
                value={blockForm.priority}
                onChange={(e) =>
                  setBlockForm((s) => ({ ...s, priority: e.target.value as RoutinePriority }))
                }
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
              >
                {ROUTINE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Status</span>
              <select
                value={blockForm.status}
                onChange={(e) =>
                  setBlockForm((s) => ({ ...s, status: e.target.value as RoutineStatus }))
                }
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
              >
                {ROUTINE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Notes (optional)</span>
            <textarea
              rows={2}
              value={blockForm.notes}
              onChange={(e) => setBlockForm((s) => ({ ...s, notes: e.target.value }))}
              placeholder="Client acquisition, sales, key deliverables"
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={blockForm.alarm}
              onChange={(e) => setBlockForm((s) => ({ ...s, alarm: e.target.checked }))}
              className="w-4 h-4 accent-[#006875]"
            />
            <span>Enable alarm for this block</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddSheet(false)}
              className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer"
            >
              {editingBlock ? 'Save changes' : 'Add block'}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* Sleep Window Sheet */}
      <BottomSheet
        open={showSleepSheet}
        title="Edit Sleep Window"
        onClose={() => setShowSleepSheet(false)}
      >
        <form onSubmit={handleSaveSleep} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Window</span>
            <input
              type="text"
              value={sleepForm.sleepTime}
              onChange={(e) => setSleepForm((s) => ({ ...s, sleepTime: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Duration</span>
            <input
              type="text"
              value={sleepForm.sleepDuration}
              onChange={(e) => setSleepForm((s) => ({ ...s, sleepDuration: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowSleepSheet(false)}
              className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete routine block?"
        message={`Remove "${deleteTarget?.title || ''}" from your schedule?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRoutineBlock(deleteTarget.id);
            showToast('Routine block deleted.', 'info');
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
