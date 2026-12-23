import { useMemo, useState } from 'react';
import { Check, Link2, Plus, Trash2 } from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { BottomSheet, ConfirmDialog, PriorityTag } from '../components/SharedUI';
import { GOAL_PRIORITIES, GOAL_TIMELINES, LIFE_PILLARS, LIMITS } from '../lib/validation';
import { formatMonthDay } from '../lib/defaults';
import type { Goal, GoalMilestone, GoalPriority, GoalTimeline, LifePillar } from '../types';

const TIMELINE_LABELS: Record<GoalTimeline, string> = {
  daily: 'Daily',
  monthly: 'Monthly',
  '3months': '3 Months',
  '1year': '1 Year',
};

export function GoalsPrioritiesScreen() {
  const { goals, addGoal, updateGoal, deleteGoal, showToast } = useCadence();

  const [timeline, setTimeline] = useState<GoalTimeline>('daily');
  const [pillarFilter, setPillarFilter] = useState<'ALL' | LifePillar>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | GoalPriority>('ALL');
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);

  const [form, setForm] = useState({
    title: '',
    timeline: 'daily' as GoalTimeline,
    pillar: 'Synexa Solutions' as LifePillar,
    priority: 'P1' as GoalPriority,
    startDate: '2026-12-23',
    targetDate: '2026-12-31',
    currentValue: '0',
    targetValue: '1',
    unit: 'done',
    notes: '',
    linkedGoalId: '',
    milestonesText: '',
  });

  const summary = useMemo(() => {
    return GOAL_TIMELINES.map((tl) => {
      const list = goals.filter((g) => g.timeline === tl);
      const done = list.filter((g) => g.completed).length;
      return { timeline: tl, label: TIMELINE_LABELS[tl], done, total: list.length };
    });
  }, [goals]);

  const filtered = useMemo(() => {
    return goals.filter((g) => {
      if (g.timeline !== timeline) return false;
      if (pillarFilter !== 'ALL' && g.pillar !== pillarFilter) return false;
      if (priorityFilter !== 'ALL' && g.priority !== priorityFilter) return false;
      return true;
    });
  }, [goals, timeline, pillarFilter, priorityFilter]);

  const parentGoalMap = useMemo(() => {
    const map: Record<string, Goal> = {};
    goals.forEach((g) => {
      map[g.id] = g;
    });
    return map;
  }, [goals]);

  const handleOpenAdd = () => {
    setForm({
      title: '',
      timeline,
      pillar: 'Synexa Solutions',
      priority: 'P1',
      startDate: '2026-12-23',
      targetDate: timeline === 'daily' ? '2026-12-23' : '2026-12-31',
      currentValue: '0',
      targetValue: '1',
      unit: 'done',
      notes: '',
      linkedGoalId: '',
      milestonesText: '',
    });
    setShowAddSheet(true);
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Enter a goal title.', 'error');
      return;
    }
    const milestones: GoalMilestone[] = form.milestonesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, LIMITS.milestones)
      .map((text) => ({ text, done: false }));

    const targetValue = Math.max(1, Number(form.targetValue) || 1);
    const currentValue = Math.max(0, Number(form.currentValue) || 0);

    await addGoal({
      title: form.title.trim(),
      timeline: form.timeline,
      pillar: form.pillar,
      priority: form.priority,
      startDate: form.startDate,
      targetDate: form.targetDate,
      currentValue,
      targetValue,
      unit: form.unit.trim() || 'done',
      notes: form.notes.trim(),
      linkedGoalId: form.linkedGoalId,
      milestones,
      completed: currentValue >= targetValue,
    });
    setShowAddSheet(false);
    setTimeline(form.timeline);
    showToast('Goal added.', 'success');
  };

  const handleToggleMilestone = async (goal: Goal, index: number) => {
    const nextMilestones = goal.milestones.map((m, i) =>
      i === index ? { ...m, done: !m.done } : m
    );
    await updateGoal(goal.id, { milestones: nextMilestones });
  };

  const handleStepProgress = async (goal: Goal) => {
    const step = goal.unit === '₹' ? 5000 : 1;
    const nextVal = Math.min(goal.targetValue, goal.currentValue + step);
    await updateGoal(goal.id, {
      currentValue: nextVal,
      completed: nextVal >= goal.targetValue,
    });
    showToast(`Progress updated (${nextVal}/${goal.targetValue} ${goal.unit}).`, 'success');
  };

  const handleCyclePriority = async (goal: Goal) => {
    const next = GOAL_PRIORITIES[(GOAL_PRIORITIES.indexOf(goal.priority) + 1) % GOAL_PRIORITIES.length];
    await updateGoal(goal.id, { priority: next });
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
            Long-Term Alignment
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            Goals &amp; Priorities
          </h1>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2.5 text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add goal
        </button>
      </header>

      {/* 4-Horizon Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summary.map((item) => {
          const active = timeline === item.timeline;
          const pct = item.total > 0 ? Math.round((item.done / item.total) * 100) : 0;
          return (
            <button
              key={item.timeline}
              type="button"
              onClick={() => setTimeline(item.timeline)}
              className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D2F7FF]/65 dark:bg-[#1A3942] border-[#006875]/40 dark:border-[#7BD4E4]/50'
                  : 'bg-white dark:bg-[#1B2023] border-[#DCE5EB] dark:border-[#2F363C] hover:bg-[#F3F8FB] dark:hover:bg-[#23292D]'
              }`}
            >
              <p className="text-xs font-semibold text-[#42474E] dark:text-[#B8C0C7]">
                {item.label}
              </p>
              <div className="flex items-baseline justify-between mt-1.5">
                <span className="font-mono text-xl font-bold tabular-nums text-[#171C1F] dark:text-[#E1E5EA]">
                  {item.done}/{item.total}
                </span>
                <span className="font-mono text-xs text-[#006875] dark:text-[#7BD4E4] tabular-nums">
                  {pct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#DCE5EB] dark:bg-[#2C3338] mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#006875] dark:bg-[#7BD4E4]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', ...GOAL_PRIORITIES] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                priorityFilter === p
                  ? 'bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B]'
                  : 'bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] text-[#42474E] dark:text-[#A1AAB2]'
              }`}
            >
              {p === 'ALL' ? 'All priorities' : p}
            </button>
          ))}
        </div>

        <select
          value={pillarFilter}
          onChange={(e) => setPillarFilter(e.target.value as 'ALL' | LifePillar)}
          aria-label="Filter by life pillar"
          className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] px-3 py-2 text-xs font-medium"
        >
          <option value="ALL">All pillars</option>
          {LIFE_PILLARS.map((pl) => (
            <option key={pl} value={pl}>
              {pl}
            </option>
          ))}
        </select>
      </div>

      {/* Goal Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-8 text-center">
          <p className="text-sm text-[#42474E] dark:text-[#A1AAB2] mb-3">
            No {TIMELINE_LABELS[timeline].toLowerCase()} goals match these filters.
          </p>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add {TIMELINE_LABELS[timeline].toLowerCase()} goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.currentValue / Math.max(1, goal.targetValue)) * 100)
            );
            const parent = goal.linkedGoalId ? parentGoalMap[goal.linkedGoalId] : null;
            return (
              <article
                key={goal.id}
                className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 flex flex-col gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        void updateGoal(goal.id, {
                          completed: !goal.completed,
                          currentValue: !goal.completed ? goal.targetValue : goal.currentValue,
                        })
                      }
                      aria-label={goal.completed ? 'Mark goal active' : 'Complete goal'}
                      className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        goal.completed
                          ? 'bg-[#006875] dark:bg-[#7BD4E4] border-[#006875] dark:border-[#7BD4E4] text-white dark:text-[#0F1416]'
                          : 'border-[#9BAAB5] dark:border-[#4F5A63]'
                      }`}
                    >
                      {goal.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C666E] dark:text-[#98A2AB]">
                        <button
                          type="button"
                          onClick={() => void handleCyclePriority(goal)}
                          className="cursor-pointer hover:underline"
                          title="Tap to cycle priority"
                        >
                          <PriorityTag priority={goal.priority} />
                        </button>
                        <span>·</span>
                        <span>{goal.pillar}</span>
                        <span>·</span>
                        <span>Due {formatMonthDay(goal.targetDate)}</span>
                      </div>
                      <h3
                        className={`text-base font-semibold mt-0.5 ${
                          goal.completed
                            ? 'line-through text-[#5C666E] dark:text-[#98A2AB]'
                            : 'text-[#171C1F] dark:text-[#E1E5EA]'
                        }`}
                      >
                        {goal.title}
                      </h3>
                      {goal.notes && (
                        <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] mt-1">
                          {goal.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(goal)}
                    aria-label="Delete goal"
                    className="p-1.5 rounded-lg text-[#5C666E] hover:text-[#BA1A1A] hover:bg-[#FFEDE8] dark:hover:bg-[#421B15] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress Bar + Quick Step */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold tabular-nums text-[#171C1F] dark:text-[#E1E5EA]">
                      {goal.unit === '₹'
                        ? `₹${goal.currentValue.toLocaleString('en-IN')} / ₹${goal.targetValue.toLocaleString('en-IN')}`
                        : `${goal.currentValue} / ${goal.targetValue} ${goal.unit}`}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#006875] dark:text-[#7BD4E4] tabular-nums">
                        {pct}%
                      </span>
                      {!goal.completed && (
                        <button
                          type="button"
                          onClick={() => void handleStepProgress(goal)}
                          className="rounded-lg bg-[#E7F6F8] dark:bg-[#1A3942] text-[#006875] dark:text-[#7BD4E4] px-2 py-0.5 text-[11px] font-semibold hover:opacity-85 cursor-pointer"
                        >
                          {goal.unit === '₹' ? '+5k' : '+1'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E5EDF2] dark:bg-[#2C3338] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#006875] dark:bg-[#7BD4E4] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Milestones */}
                {goal.milestones.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#EDF2F6] dark:border-[#2A3136]">
                    {goal.milestones.map((m, i) => (
                      <button
                        key={`${goal.id}-m-${i}`}
                        type="button"
                        onClick={() => void handleToggleMilestone(goal, i)}
                        className="w-full flex items-center gap-2 text-left text-xs py-0.5 cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            m.done
                              ? 'bg-[#006875] dark:bg-[#7BD4E4] border-[#006875] dark:border-[#7BD4E4] text-white dark:text-[#0F1416]'
                              : 'border-[#9BAAB5] dark:border-[#4F5A63]'
                          }`}
                        >
                          {m.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                        <span
                          className={
                            m.done
                              ? 'line-through text-[#5C666E] dark:text-[#98A2AB]'
                              : 'text-[#171C1F] dark:text-[#E1E5EA]'
                          }
                        >
                          {m.text}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {parent && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#00477D] dark:text-[#A1C9FF]">
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Supports: {parent.title}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add Goal Sheet */}
      <BottomSheet
        open={showAddSheet}
        title="Add goal & milestones"
        onClose={() => setShowAddSheet(false)}
      >
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Goal title</span>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="Ship 3 Synexa client sprints"
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Horizon</span>
              <select
                value={form.timeline}
                onChange={(e) => setForm((s) => ({ ...s, timeline: e.target.value as GoalTimeline }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
              >
                {GOAL_TIMELINES.map((tl) => (
                  <option key={tl} value={tl}>
                    {TIMELINE_LABELS[tl]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Priority</span>
              <select
                value={form.priority}
                onChange={(e) => setForm((s) => ({ ...s, priority: e.target.value as GoalPriority }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
              >
                {GOAL_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Life Pillar</span>
            <select
              value={form.pillar}
              onChange={(e) => setForm((s) => ({ ...s, pillar: e.target.value as LifePillar }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            >
              {LIFE_PILLARS.map((pl) => (
                <option key={pl} value={pl}>
                  {pl}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Current</span>
              <input
                type="number"
                min={0}
                value={form.currentValue}
                onChange={(e) => setForm((s) => ({ ...s, currentValue: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Target</span>
              <input
                type="number"
                min={1}
                value={form.targetValue}
                onChange={(e) => setForm((s) => ({ ...s, targetValue: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Unit</span>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm((s) => ({ ...s, unit: e.target.value }))}
                placeholder="days"
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Start date</span>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((s) => ({ ...s, startDate: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Target date</span>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm((s) => ({ ...s, targetDate: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">
              Link to parent goal (optional)
            </span>
            <select
              value={form.linkedGoalId}
              onChange={(e) => setForm((s) => ({ ...s, linkedGoalId: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">
              Milestones (one per line)
            </span>
            <textarea
              rows={3}
              value={form.milestonesText}
              onChange={(e) => setForm((s) => ({ ...s, milestonesText: e.target.value }))}
              placeholder={'Draft outline\nShip v1\nFinal review'}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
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
              Save goal
            </button>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete goal?"
        message={`Remove "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteGoal(deleteTarget.id);
            showToast('Goal deleted.', 'info');
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
