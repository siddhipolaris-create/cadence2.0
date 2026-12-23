import { useMemo, useState } from 'react';
import {
  Activity,
  AlarmClock,
  ArrowRight,
  Briefcase,
  ClipboardCheck,
  Database,
  Moon,
  Plus,
  Rocket,
  Settings as SettingsIcon,
  Sparkles,
  Sun,
  Wallet,
} from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { BottomSheet } from '../components/SharedUI';
import { formatINR } from '../lib/defaults';
import type { LifePillar } from '../types';

type PillarModalType =
  | 'health'
  | 'synexa'
  | 'hustles'
  | 'spirit'
  | 'finance'
  | null;

export function LifeDashboardScreen() {
  const {
    user,
    mode,
    settings,
    toggleTheme,
    setActiveScreen,
    openAlarmPreview,
    routineBlocks,
    goals,
    pillars,
    updatePillars,
    financeSummary,
    incomes,
    expenses,
    fixedDeposits,
    isEmptyAccount,
    isSeeding,
    loadStarterData,
    showToast,
  } = useCadence();

  const [activeModal, setActiveModal] = useState<PillarModalType>(null);
  const [formState, setFormState] = useState({
    weight: '',
    targetWeight: '',
    workouts: '0',
    leads: '0',
    calls: '0',
    meetings: '0',
    clients: '0',
    yt: '0',
    ig: '0',
    projects: '0',
    temple: '0',
    readingMins: '0',
    journalEntries: '0',
  });

  const completedBlocks = routineBlocks.filter((b) => b.completed).length;
  const totalBlocks = routineBlocks.length;
  const completionPct = totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0;
  const nextTask = routineBlocks.find((b) => !b.completed) || routineBlocks[0];

  const finMetrics = useMemo(() => {
    const decInc = incomes
      .filter((i) => i.date.startsWith('2026-12'))
      .reduce((s, i) => s + i.amount, 0);
    const decExp = expenses
      .filter((e) => e.date.startsWith('2026-12'))
      .reduce((s, e) => s + e.amount, 0);
    const fdTotal = fixedDeposits.reduce((s, f) => s + f.principal, 0);
    const totalReserve = financeSummary.cashSavings + fdTotal;
    return { decInc, decExp, fdTotal, totalReserve, surplus: decInc - decExp };
  }, [incomes, expenses, fixedDeposits, financeSummary.cashSavings]);

  const goalCountsByPillar = useMemo(() => {
    const map: Partial<Record<LifePillar, { done: number; total: number }>> = {};
    goals.forEach((g) => {
      const entry = map[g.pillar] || { done: 0, total: 0 };
      entry.total += 1;
      if (g.completed) entry.done += 1;
      map[g.pillar] = entry;
    });
    return map;
  }, [goals]);

  const openModal = (type: PillarModalType) => {
    setFormState({
      weight: pillars.healthWeight,
      targetWeight: pillars.healthTargetWeight,
      workouts: String(pillars.healthWorkouts),
      leads: String(pillars.synexaLeads),
      calls: String(pillars.synexaCalls),
      meetings: String(pillars.synexaMeetings),
      clients: String(pillars.synexaClients),
      yt: String(pillars.hustlesYt),
      ig: String(pillars.hustlesIg),
      projects: String(pillars.hustlesProjects),
      temple: String(pillars.spiritTemple),
      readingMins: String(pillars.spiritReadingMins),
      journalEntries: String(pillars.spiritJournalEntries),
    });
    setActiveModal(type);
  };

  const handleSavePillar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeModal === 'health') {
      await updatePillars({
        healthWeight: formState.weight.trim(),
        healthTargetWeight: formState.targetWeight.trim(),
        healthWorkouts: Number(formState.workouts) || 0,
      });
    } else if (activeModal === 'synexa') {
      await updatePillars({
        synexaLeads: Number(formState.leads) || 0,
        synexaCalls: Number(formState.calls) || 0,
        synexaMeetings: Number(formState.meetings) || 0,
        synexaClients: Number(formState.clients) || 0,
      });
    } else if (activeModal === 'hustles') {
      await updatePillars({
        hustlesYt: Number(formState.yt) || 0,
        hustlesIg: Number(formState.ig) || 0,
        hustlesProjects: Number(formState.projects) || 0,
      });
    } else if (activeModal === 'spirit') {
      await updatePillars({
        spiritTemple: Number(formState.temple) || 0,
        spiritReadingMins: Number(formState.readingMins) || 0,
        spiritJournalEntries: Number(formState.journalEntries) || 0,
      });
    }
    setActiveModal(null);
    showToast('Pillar stats updated.', 'success');
  };

  const displayName = user?.displayName?.split(' ')[0] || 'Welcome back';
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const pillarCards = [
    {
      key: 'health' as const,
      title: 'Health & Fitness' as LifePillar,
      subtitle: 'Body & daily movement',
      icon: Activity,
      accent: 'bg-[#E1F4EA] dark:bg-[#173528] text-[#17643C] dark:text-[#7CD6A4]',
      stats: [
        { label: 'Weight', value: pillars.healthWeight ? `${pillars.healthWeight} kg` : '—' },
        { label: 'Target', value: pillars.healthTargetWeight ? `${pillars.healthTargetWeight} kg` : '—' },
        { label: 'Workouts', value: String(pillars.healthWorkouts) },
      ],
    },
    {
      key: 'synexa' as const,
      title: 'Synexa Solutions' as LifePillar,
      subtitle: 'Outreach, sales & delivery',
      icon: Briefcase,
      accent: 'bg-[#E3F0FC] dark:bg-[#17304A] text-[#00477D] dark:text-[#A1C9FF]',
      stats: [
        { label: 'Leads', value: String(pillars.synexaLeads) },
        { label: 'Calls', value: String(pillars.synexaCalls) },
        { label: 'Clients', value: String(pillars.synexaClients) },
      ],
    },
    {
      key: 'hustles' as const,
      title: 'Side Hustles & Content' as LifePillar,
      subtitle: 'YouTube, IG & builds',
      icon: Rocket,
      accent: 'bg-[#FFF0E1] dark:bg-[#412A13] text-[#9A4E00] dark:text-[#FFB975]',
      stats: [
        { label: 'YouTube', value: String(pillars.hustlesYt) },
        { label: 'Instagram', value: String(pillars.hustlesIg) },
        { label: 'Projects', value: String(pillars.hustlesProjects) },
      ],
    },
    {
      key: 'spirit' as const,
      title: 'Spirituality & Wellbeing' as LifePillar,
      subtitle: 'Reflection & calm habits',
      icon: Sparkles,
      accent: 'bg-[#EFEAFA] dark:bg-[#2E2546] text-[#5A429A] dark:text-[#C5B3FF]',
      stats: [
        { label: 'Temple', value: String(pillars.spiritTemple) },
        { label: 'Reading', value: `${pillars.spiritReadingMins}m` },
        { label: 'Journal', value: String(pillars.spiritJournalEntries) },
      ],
    },
    {
      key: 'finance' as const,
      title: 'Financial Growth' as LifePillar,
      subtitle: 'Cash, FDs & surplus',
      icon: Wallet,
      accent: 'bg-[#D2F7FF] dark:bg-[#1A3942] text-[#006875] dark:text-[#7BD4E4]',
      stats: [
        { label: 'Reserve', value: formatINR(finMetrics.totalReserve) },
        { label: 'Dec Income', value: formatINR(finMetrics.decInc) },
        { label: 'Dec Surplus', value: formatINR(finMetrics.surplus) },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
            {todayLabel}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            {mode === 'signed_in' ? `Good day, ${displayName}` : 'Life Dashboard'}
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] flex items-center justify-center text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
          >
            {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => openAlarmPreview()}
            aria-label="Preview alarm"
            className="w-9 h-9 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] flex items-center justify-center text-[#006875] dark:text-[#7BD4E4] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
          >
            <AlarmClock className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('reviews')}
            aria-label="Open reviews"
            className="lg:hidden w-9 h-9 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] flex items-center justify-center text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('settings')}
            aria-label="Open settings"
            className="lg:hidden w-9 h-9 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] flex items-center justify-center text-[#42474E] dark:text-[#A1AAB2] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Optional one-click starter data banner for fresh Firestore accounts */}
      {isEmptyAccount && (
        <section className="rounded-2xl bg-[#E8F4FA] dark:bg-[#162C36] border border-[#B8DCEE] dark:border-[#2A4E5E] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#171C1F] dark:text-[#E1E5EA]">
                Your Firebase workspace is ready
              </h2>
              <p className="text-xs text-[#42474E] dark:text-[#B8C0C7] mt-0.5">
                Start fresh by adding blocks and goals, or load the Cadence starter routine, finance plan, journal, and meals in one click.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadStarterData}
            disabled={isSeeding}
            className="shrink-0 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2.5 text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-60"
          >
            {isSeeding ? 'Loading…' : 'Load starter routine & data'}
          </button>
        </section>
      )}

      {/* Today's Overall Progress Card */}
      <section className="rounded-3xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
              Today&apos;s overall progress
            </p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-[#00477D] dark:text-[#A1C9FF]">
                {completionPct}%
              </span>
              <span className="text-sm text-[#42474E] dark:text-[#A1AAB2] tabular-nums">
                {completedBlocks} of {totalBlocks} routine blocks completed
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('today')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2.5 text-sm font-semibold hover:opacity-90 cursor-pointer shrink-0"
          >
            Open Today
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[#E5EDF2] dark:bg-[#2B3338] overflow-hidden mb-4">
          <div
            className="h-full rounded-full bg-[#006875] dark:bg-[#7BD4E4] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        {nextTask ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-[#42474E] dark:text-[#B8C0C7]">
            <div className="truncate">
              <span className="font-medium text-[#171C1F] dark:text-[#E1E5EA]">Next up: </span>
              <span>{nextTask.title}</span>
            </div>
            <span className="font-mono text-xs text-[#5C666E] dark:text-[#98A2AB] shrink-0">
              {nextTask.timeWindow}
            </span>
          </div>
        ) : (
          <p className="text-sm text-[#5C666E] dark:text-[#98A2AB]">
            No routine blocks yet. Open Today to add your schedule.
          </p>
        )}
      </section>

      {/* Five Life Pillars */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg sm:text-xl font-semibold">Five Life Pillars</h2>
          <button
            type="button"
            onClick={() => setActiveScreen('goals')}
            className="text-xs font-semibold text-[#00477D] dark:text-[#A1C9FF] hover:underline cursor-pointer"
          >
            View all goals
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {pillarCards.map((card) => {
            const Icon = card.icon;
            const gCount = goalCountsByPillar[card.title] || { done: 0, total: 0 };
            return (
              <div
                key={card.key}
                className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 flex flex-col justify-between gap-4 hover:border-[#B9CEDB] dark:hover:border-[#424D55] transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#171C1F] dark:text-[#E1E5EA] truncate">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] truncate">
                        {card.subtitle}
                        {gCount.total > 0 ? ` · ${gCount.done}/${gCount.total} goals` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      card.key === 'finance' ? setActiveScreen('finance') : openModal(card.key)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5EB] dark:border-[#343B40] px-2.5 py-1.5 text-xs font-medium text-[#171C1F] dark:text-[#E1E5EA] hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] cursor-pointer shrink-0"
                  >
                    {card.key === 'finance' ? (
                      'Open'
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Log
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#EDF2F6] dark:border-[#2A3136]">
                  {card.stats.map((st) => (
                    <div key={st.label}>
                      <p className="text-[11px] text-[#5C666E] dark:text-[#98A2AB]">{st.label}</p>
                      <p className="font-mono text-sm font-semibold tabular-nums text-[#171C1F] dark:text-[#E1E5EA] mt-0.5 truncate">
                        {st.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Links Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Goals', sub: `${goals.filter((g) => !g.completed).length} active`, screen: 'goals' as const },
          { label: 'Finance', sub: `${formatINR(finMetrics.totalReserve)} saved`, screen: 'finance' as const },
          { label: 'Journal', sub: `Day ${settings.journalDayNum}`, screen: 'journal' as const },
          { label: 'Reviews', sub: 'Weekly & monthly', screen: 'reviews' as const },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setActiveScreen(item.screen)}
            className="text-left rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] px-4 py-3.5 hover:bg-[#F3F8FB] dark:hover:bg-[#23292D] transition-colors cursor-pointer"
          >
            <p className="text-sm font-semibold text-[#171C1F] dark:text-[#E1E5EA]">{item.label}</p>
            <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] mt-0.5 tabular-nums">{item.sub}</p>
          </button>
        ))}
      </section>

      {/* Quick-Log Bottom Sheet */}
      <BottomSheet
        open={activeModal !== null}
        title={
          activeModal === 'health'
            ? 'Log Health & Fitness'
            : activeModal === 'synexa'
            ? 'Log Synexa Solutions'
            : activeModal === 'hustles'
            ? 'Log Side Hustles & Content'
            : 'Log Spirituality & Wellbeing'
        }
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={handleSavePillar} className="space-y-4">
          {activeModal === 'health' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Current weight (kg)</span>
                <input
                  type="text"
                  value={formState.weight}
                  onChange={(e) => setFormState((s) => ({ ...s, weight: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
                  placeholder="68.4"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Target weight (kg)</span>
                <input
                  type="text"
                  value={formState.targetWeight}
                  onChange={(e) => setFormState((s) => ({ ...s, targetWeight: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
                  placeholder="65.0"
                />
              </label>
              <label className="block col-span-2">
                <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Workouts completed</span>
                <input
                  type="number"
                  min={0}
                  value={formState.workouts}
                  onChange={(e) => setFormState((s) => ({ ...s, workouts: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
                />
              </label>
            </div>
          )}

          {activeModal === 'synexa' && (
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'leads', label: 'Leads' },
                { key: 'calls', label: 'Calls' },
                { key: 'meetings', label: 'Meetings' },
                { key: 'clients', label: 'Active clients' },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">{field.label}</span>
                  <input
                    type="number"
                    min={0}
                    value={formState[field.key as keyof typeof formState]}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.key]: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
                  />
                </label>
              ))}
            </div>
          )}

          {activeModal === 'hustles' && (
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'yt', label: 'YouTube' },
                { key: 'ig', label: 'Instagram' },
                { key: 'projects', label: 'Projects' },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">{field.label}</span>
                  <input
                    type="number"
                    min={0}
                    value={formState[field.key as keyof typeof formState]}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.key]: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
                  />
                </label>
              ))}
            </div>
          )}

          {activeModal === 'spirit' && (
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'temple', label: 'Temple visits' },
                { key: 'readingMins', label: 'Reading (min)' },
                { key: 'journalEntries', label: 'Entries' },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">{field.label}</span>
                  <input
                    type="number"
                    min={0}
                    value={formState[field.key as keyof typeof formState]}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.key]: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm tabular-nums"
                  />
                </label>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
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
    </div>
  );
}
